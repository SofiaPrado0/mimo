using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Mimo.Api.Cache;
using Mimo.Api.Domain;
using Npgsql;
using NpgsqlTypes;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.ComprasParceladas)]
public sealed class ComprasParceladasController(NpgsqlDataSource? banco = null)
    : DatabaseControllerBase(banco)
{
    [HttpPost]
    [InvalidarConsultas]
    public async Task<IActionResult> Criar(
        [FromBody] CompraParceladaRequest request,
        CancellationToken cancellationToken
    ) => await SalvarAsync(request, null, cancellationToken);

    [HttpPut("{id}")]
    [InvalidarConsultas]
    public async Task<IActionResult> Atualizar(
        string id,
        [FromBody] CompraParceladaRequest request,
        CancellationToken cancellationToken
    )
    {
        if (request.Id != id)
            return BadRequest(new { erro = "O ID da URL e do corpo deve ser igual." });
        return await SalvarAsync(request, id, cancellationToken);
    }

    [HttpDelete("{id}")]
    [InvalidarConsultas]
    public async Task<IActionResult> Excluir(
        string id,
        [FromQuery] string? perfilId,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
            return BancoNaoConfigurado();
        if (string.IsNullOrWhiteSpace(perfilId))
            return BadRequest(new { erro = "Informe o parâmetro perfilId." });

        await using var comando = db.CreateCommand(
            """
            DELETE FROM mimo.compras_parceladas compra
            USING mimo.perfis perfil
            WHERE compra.id_perfil = $1 AND compra.id = $2
              AND perfil.id = compra.id_perfil AND perfil.id_familia = $3
            RETURNING compra.id
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(FamiliaId);
        return await comando.ExecuteScalarAsync(cancellationToken) is null
            ? NotFound(new { erro = "Compra parcelada não encontrada para este perfil." })
            : NoContent();
    }

    private async Task<IActionResult> SalvarAsync(
        CompraParceladaRequest request,
        string? idAtualizar,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
            return BancoNaoConfigurado();
        if (request.DataCompra.Year is < 1900 or > 2199)
            return BadRequest(new { erro = "Data fora do intervalo permitido." });
        if (request.ValorTotalCentavos < request.QuantidadeParcelas)
            return BadRequest(new { erro = "Cada parcela precisa ter pelo menos um centavo." });
        if (!await PerfilExisteAsync(db, request.PerfilId, cancellationToken))
            return NotFound(new { erro = "Perfil não encontrado." });

        string? tipoCategoria;
        await using (var categoria = db.CreateCommand(
            "SELECT tipo FROM mimo.categorias WHERE id = $1"
        ))
        {
            categoria.Parameters.AddWithValue(request.CategoriaId);
            tipoCategoria = await categoria.ExecuteScalarAsync(cancellationToken) as string;
        }
        if (tipoCategoria != "saida")
            return BadRequest(new { erro = "A categoria da compra deve ser uma despesa existente." });

        short fechamento;
        short vencimento;
        await using (var cartao = db.CreateCommand(
            """
            SELECT tipo_cartao, dia_fechamento, dia_vencimento
            FROM mimo.cartoes
            WHERE id_perfil = $1 AND id = $2
            """
        ))
        {
            cartao.Parameters.AddWithValue(request.PerfilId);
            cartao.Parameters.AddWithValue(request.CartaoId);
            await using var leitor = await cartao.ExecuteReaderAsync(cancellationToken);
            if (!await leitor.ReadAsync(cancellationToken))
                return BadRequest(new { erro = "O cartão informado não pertence ao perfil." });
            if (leitor.GetString(0) != "credito")
                return BadRequest(new { erro = "Parcelas só podem ser registradas em cartão de crédito." });
            fechamento = leitor.GetInt16(1);
            vencimento = leitor.GetInt16(2);
        }

        var id = idAtualizar ?? (string.IsNullOrWhiteSpace(request.Id)
            ? Guid.NewGuid().ToString("N")
            : request.Id);
        var vencimentoInicial = ParcelamentoCartao.PrimeiroVencimento(
            request.DataCompra,
            fechamento,
            vencimento
        );
        var vencimentos = Enumerable.Range(0, request.QuantidadeParcelas)
            .Select(indice => vencimentoInicial.AddMonths(indice))
            .ToArray();
        if (vencimentos[^1].Year > 2199)
            return BadRequest(new { erro = "As parcelas ultrapassam o período permitido." });

        await using var conexao = await db.OpenConnectionAsync(cancellationToken);
        await using var transacao = await conexao.BeginTransactionAsync(cancellationToken);
        if (idAtualizar is not null)
        {
            await using var remover = new NpgsqlCommand(
                """
                DELETE FROM mimo.compras_parceladas compra
                USING mimo.perfis perfil
                WHERE compra.id_perfil = $1 AND compra.id = $2
                  AND perfil.id = compra.id_perfil AND perfil.id_familia = $3
                RETURNING compra.id
                """,
                conexao,
                transacao
            );
            remover.Parameters.AddWithValue(request.PerfilId);
            remover.Parameters.AddWithValue(idAtualizar);
            remover.Parameters.AddWithValue(FamiliaId);
            if (await remover.ExecuteScalarAsync(cancellationToken) is null)
                return NotFound(new { erro = "Compra parcelada não encontrada para este perfil." });
        }

        await using (var inserirCompra = new NpgsqlCommand(
            """
            INSERT INTO mimo.compras_parceladas
                (id_perfil, id, id_cartao, data_compra, descricao, valor_total_centavos,
                 id_categoria, quantidade_parcelas)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            """,
            conexao,
            transacao
        ))
        {
            inserirCompra.Parameters.AddWithValue(request.PerfilId);
            inserirCompra.Parameters.AddWithValue(id);
            inserirCompra.Parameters.AddWithValue(request.CartaoId);
            inserirCompra.Parameters.AddWithValue(request.DataCompra);
            inserirCompra.Parameters.AddWithValue(request.Descricao.Trim());
            inserirCompra.Parameters.AddWithValue(request.ValorTotalCentavos);
            inserirCompra.Parameters.AddWithValue(request.CategoriaId);
            inserirCompra.Parameters.AddWithValue(request.QuantidadeParcelas);
            await inserirCompra.ExecuteNonQueryAsync(cancellationToken);
        }

        var valores = ParcelamentoCartao.DividirValor(
            request.ValorTotalCentavos,
            request.QuantidadeParcelas
        );
        var parcelas = new List<ParcelaResponse>(request.QuantidadeParcelas);
        for (var indice = 0; indice < request.QuantidadeParcelas; indice++)
        {
            var numero = indice + 1;
            var idParcela = $"{id}-{numero.ToString(CultureInfo.InvariantCulture)}";
            var dataVencimento = vencimentos[indice];
            await using var inserirParcela = new NpgsqlCommand(
                """
                INSERT INTO mimo.lancamentos
                    (id_perfil, id, data_lancamento, descricao, valor_centavos, id_categoria,
                     tipo, id_cartao, data_vencimento_fatura, id_compra_parcelada,
                     numero_parcela, total_parcelas)
                VALUES ($1, $2, $3, $4, $5, $6, 'saida', $7, $8, $9, $10, $11)
                """,
                conexao,
                transacao
            );
            inserirParcela.Parameters.AddWithValue(request.PerfilId);
            inserirParcela.Parameters.AddWithValue(idParcela);
            inserirParcela.Parameters.AddWithValue(dataVencimento);
            inserirParcela.Parameters.AddWithValue(request.Descricao.Trim());
            inserirParcela.Parameters.AddWithValue(valores[indice]);
            inserirParcela.Parameters.AddWithValue(request.CategoriaId);
            inserirParcela.Parameters.AddWithValue(request.CartaoId);
            inserirParcela.Parameters.Add(new NpgsqlParameter
            {
                NpgsqlDbType = NpgsqlDbType.Date,
                Value = dataVencimento,
            });
            inserirParcela.Parameters.AddWithValue(id);
            inserirParcela.Parameters.AddWithValue(numero);
            inserirParcela.Parameters.AddWithValue(request.QuantidadeParcelas);
            await inserirParcela.ExecuteNonQueryAsync(cancellationToken);

            parcelas.Add(new ParcelaResponse(
                idParcela,
                dataVencimento,
                request.Descricao.Trim(),
                valores[indice],
                request.CategoriaId,
                request.CartaoId,
                id,
                (short)numero,
                request.QuantidadeParcelas,
                request.DataCompra,
                request.ValorTotalCentavos
            ));
        }

        await transacao.CommitAsync(cancellationToken);
        var response = new CompraParceladaResponse(
            id,
            request.PerfilId,
            request.CartaoId,
            request.DataCompra,
            request.Descricao.Trim(),
            request.ValorTotalCentavos,
            request.CategoriaId,
            request.QuantidadeParcelas,
            parcelas
        );
        return idAtualizar is null
            ? Created($"{Rotas.ComprasParceladas}/{Uri.EscapeDataString(id)}", response)
            : Ok(response);
    }

    public sealed record CompraParceladaRequest(
        [Required, StringLength(80, MinimumLength = 1)] string PerfilId,
        [StringLength(76, MinimumLength = 1)] string? Id,
        [Required, StringLength(80, MinimumLength = 1)] string CartaoId,
        DateOnly DataCompra,
        [Required, StringLength(60, MinimumLength = 1)] string Descricao,
        [Range(2, 999_999_999)] int ValorTotalCentavos,
        [Required, StringLength(80, MinimumLength = 1)] string CategoriaId,
        [Range(2, 120)] short QuantidadeParcelas
    );

    private sealed record CompraParceladaResponse(
        string Id,
        string PerfilId,
        string CartaoId,
        DateOnly DataCompra,
        string Descricao,
        int ValorTotalCentavos,
        string CategoriaId,
        short QuantidadeParcelas,
        IReadOnlyList<ParcelaResponse> Parcelas
    );

    private sealed record ParcelaResponse(
        string Id,
        DateOnly Data,
        string Descricao,
        int ValorCentavos,
        string CategoriaId,
        string PagamentoId,
        string CompraParceladaId,
        short NumeroParcela,
        short TotalParcelas,
        DateOnly DataCompra,
        int ValorCompraCentavos
    );
}
