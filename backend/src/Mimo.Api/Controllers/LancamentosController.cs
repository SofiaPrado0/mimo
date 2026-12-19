using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Mimo.Api.Domain;
using Npgsql;
using NpgsqlTypes;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Lancamentos)]
public sealed class LancamentosController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Listar(
        [FromQuery] string? perfilId,
        [FromQuery] string? mes,
        CancellationToken cancellationToken,
        [FromQuery, Range(1, 10000)] int pagina = 1,
        [FromQuery, Range(1, 100)] int limite = 50
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (string.IsNullOrWhiteSpace(perfilId))
        {
            return BadRequest(new { erro = "Informe o parâmetro perfilId." });
        }

        DateOnly? referencia = null;
        if (mes is not null)
        {
            if (!DateOnly.TryParseExact(
                    mes + "-01",
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var data
                ))
            {
                return BadRequest(new { erro = "O parâmetro mes deve estar no formato AAAA-MM." });
            }

            referencia = data;
        }

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        var sql = """
            SELECT l.id, l.data_lancamento, l.descricao, l.valor_centavos, l.id_categoria, l.tipo,
                   CASE
                       WHEN l.id_cartao IS NOT NULL THEN l.id_cartao
                       WHEN l.id_pagamento = 'dinheiro' THEN 'cash'
                       WHEN l.id_pagamento = 'sem_cartao' THEN 'none'
                       ELSE l.id_pagamento
                   END AS pagamento,
                   l.id_meta_contas, l.data_vencimento_fatura, l.id_compra_parcelada,
                   l.numero_parcela, l.total_parcelas, p.data_compra, p.valor_total_centavos
            FROM mimo.lancamentos l
            LEFT JOIN mimo.compras_parceladas p
                ON p.id_perfil = l.id_perfil AND p.id = l.id_compra_parcelada
            WHERE l.id_perfil = $1
            """;

        if (referencia.HasValue)
        {
            sql += " AND l.mes_referencia = $4";
        }

        sql += " ORDER BY l.data_lancamento DESC, l.criado_em DESC, l.id LIMIT $2 OFFSET $3";

        await using var comando = db.CreateCommand(sql);
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(limite);
        comando.Parameters.AddWithValue((pagina - 1) * limite);
        if (referencia.HasValue)
        {
            comando.Parameters.AddWithValue(referencia.Value);
        }

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        var lancamentos = new List<LancamentoResponse>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            lancamentos.Add(new LancamentoResponse(
                leitor.GetString(0),
                leitor.GetFieldValue<DateOnly>(1),
                leitor.GetString(2),
                leitor.GetInt32(3),
                leitor.GetString(4),
                leitor.GetString(5),
                leitor.GetString(6),
                leitor.IsDBNull(7) ? null : leitor.GetString(7),
                leitor.IsDBNull(8) ? null : leitor.GetFieldValue<DateOnly>(8),
                leitor.IsDBNull(9) ? null : leitor.GetString(9),
                leitor.IsDBNull(10) ? null : leitor.GetInt16(10),
                leitor.IsDBNull(11) ? null : leitor.GetInt16(11),
                leitor.IsDBNull(12) ? null : leitor.GetFieldValue<DateOnly>(12),
                leitor.IsDBNull(13) ? null : leitor.GetInt32(13)
            ));
        }

        return Ok(lancamentos);
    }

    [HttpPost]
    [InvalidarConsultas]
    public async Task<IActionResult> Criar(
        [FromBody] LancamentoRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        var validacao = await ValidarAsync(db, request, cancellationToken);
        if (validacao.Erro is not null)
        {
            return validacao.Erro;
        }

        var id = string.IsNullOrWhiteSpace(request.Id) ? Guid.NewGuid().ToString("N") : request.Id;
        await using var comando = db.CreateCommand(
            """
            INSERT INTO mimo.lancamentos
                (id_perfil, id, data_lancamento, descricao, valor_centavos, id_categoria,
                 tipo, forma_pagamento, id_cartao, id_meta_contas, data_vencimento_fatura)
            SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
            WHERE EXISTS (SELECT 1 FROM mimo.perfis WHERE id = $1 AND id_familia = $12)
            RETURNING id
            """
        );
        AdicionarParametros(comando, request, id, validacao.Tipo!, validacao.FormaPagamento,
            validacao.IdCartao, validacao.VencimentoFatura);
        if (await comando.ExecuteScalarAsync(cancellationToken) is null)
            return NotFound();

        return Created(
            $"{Rotas.Lancamentos}?perfilId={Uri.EscapeDataString(request.PerfilId)}&mes={request.Data:yyyy-MM}",
            CriarResponse(request, id, validacao.Tipo!, validacao.VencimentoFatura)
        );
    }

    [HttpPut("{id}")]
    [InvalidarConsultas]
    public async Task<IActionResult> Atualizar(
        string id,
        [FromQuery] string? perfilId,
        [FromBody] LancamentoRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (string.IsNullOrWhiteSpace(perfilId) || perfilId != request.PerfilId)
        {
            return BadRequest(new { erro = "Informe o mesmo perfilId na URL e no corpo." });
        }

        await using (var parcela = db.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM mimo.lancamentos WHERE id_perfil = $1 AND id = $2 AND id_compra_parcelada IS NOT NULL)"
        ))
        {
            parcela.Parameters.AddWithValue(perfilId);
            parcela.Parameters.AddWithValue(id);
            if ((bool)(await parcela.ExecuteScalarAsync(cancellationToken))!)
                return BadRequest(new { erro = "Edite ou remova a compra parcelada completa." });
        }

        var validacao = await ValidarAsync(db, request, cancellationToken);
        if (validacao.Erro is not null)
        {
            return validacao.Erro;
        }

        await using var comando = db.CreateCommand(
            """
            UPDATE mimo.lancamentos
            SET data_lancamento = $3, descricao = $4, valor_centavos = $5, id_categoria = $6,
                tipo = $7, forma_pagamento = $8, id_cartao = $9, id_meta_contas = $10,
                data_vencimento_fatura = $11
            WHERE id_perfil = $1 AND id = $2
              AND EXISTS (SELECT 1 FROM mimo.perfis WHERE id = $1 AND id_familia = $12)
            RETURNING id
            """
        );
        AdicionarParametros(comando, request, id, validacao.Tipo!, validacao.FormaPagamento,
            validacao.IdCartao, validacao.VencimentoFatura);

        if (await comando.ExecuteScalarAsync(cancellationToken) is null)
        {
            return NotFound(new { erro = "Lançamento não encontrado para este perfil." });
        }

        return Ok(CriarResponse(request, id, validacao.Tipo!, validacao.VencimentoFatura));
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
        {
            return BancoNaoConfigurado();
        }

        if (string.IsNullOrWhiteSpace(perfilId))
        {
            return BadRequest(new { erro = "Informe o parâmetro perfilId." });
        }

        await using (var grupo = db.CreateCommand(
            """
            DELETE FROM mimo.compras_parceladas compra
            WHERE compra.id_perfil = $1
              AND compra.id = (
                  SELECT lancamento.id_compra_parcelada
                  FROM mimo.lancamentos lancamento
                  JOIN mimo.perfis perfil ON perfil.id = lancamento.id_perfil
                  WHERE lancamento.id_perfil = $1 AND lancamento.id = $2
                    AND perfil.id_familia = $3
              )
            RETURNING compra.id
            """
        ))
        {
            grupo.Parameters.AddWithValue(perfilId);
            grupo.Parameters.AddWithValue(id);
            grupo.Parameters.AddWithValue(FamiliaId);
            if (await grupo.ExecuteScalarAsync(cancellationToken) is not null)
                return NoContent();
        }

        await using var comando = db.CreateCommand(
            """
            DELETE FROM mimo.lancamentos l
            USING mimo.perfis p
            WHERE l.id_perfil = $1 AND l.id = $2 AND p.id = l.id_perfil AND p.id_familia = $3
            RETURNING l.id
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(FamiliaId);

        return await comando.ExecuteScalarAsync(cancellationToken) is null
            ? NotFound(new { erro = "Lançamento não encontrado para este perfil." })
            : NoContent();
    }

    private async Task<(string? Tipo, string? FormaPagamento, string? IdCartao,
        DateOnly? VencimentoFatura, IActionResult? Erro)>
        ValidarAsync(NpgsqlDataSource db, LancamentoRequest request, CancellationToken cancellationToken)
    {
        if (request.Data.Year is < 1900 or > 2199)
            return (null, null, null, null, BadRequest(new { erro = "Data fora do intervalo permitido." }));

        if (!await PerfilExisteAsync(db, request.PerfilId, cancellationToken))
        {
            return (null, null, null, null, NotFound(new { erro = "Perfil não encontrado." }));
        }

        await using var categoria = db.CreateCommand(
            "SELECT tipo FROM mimo.categorias WHERE id = $1"
        );
        categoria.Parameters.AddWithValue(request.CategoriaId);
        var tipo = await categoria.ExecuteScalarAsync(cancellationToken) as string;
        if (tipo is null)
        {
            return (null, null, null, null, BadRequest(new { erro = "A categoria informada não existe." }));
        }

        if (tipo == "entrada" && request.PagamentoId is not ("pix" or "cash" or "dinheiro"))
            return (null, null, null, null, BadRequest(new { erro = "Use Pix ou dinheiro para entradas." }));

        if (request.MetaContasId is not null)
        {
            if (tipo != "saida")
            {
                return (null, null, null, null, BadRequest(new { erro = "Uma entrada não pode vincular conta prevista." }));
            }

            await using var meta = db.CreateCommand(
                """
                SELECT EXISTS (
                    SELECT 1 FROM mimo.metas_economia
                    WHERE id_perfil = $1 AND id = $2 AND mes_referencia = $3
                )
                """
            );
            meta.Parameters.AddWithValue(request.PerfilId);
            meta.Parameters.AddWithValue(request.MetaContasId);
            meta.Parameters.AddWithValue(new DateOnly(request.Data.Year, request.Data.Month, 1));
            if (!(bool)(await meta.ExecuteScalarAsync(cancellationToken))!)
            {
                return (null, null, null, null, BadRequest(new { erro = "A meta vinculada não existe para este perfil e mês." }));
            }
        }

        string? formaPagamento = null;
        string? idCartao = null;
        DateOnly? vencimentoFatura = null;
        if (request.PagamentoId == "pix")
        {
            formaPagamento = "pix";
        }
        else if (request.PagamentoId is "cash" or "dinheiro")
        {
            formaPagamento = "dinheiro";
        }
        else if (request.PagamentoId is not ("none" or "sem_cartao"))
        {
            await using var cartao = db.CreateCommand(
                """
                SELECT tipo_cartao, dia_fechamento, dia_vencimento
                FROM mimo.cartoes WHERE id_perfil = $1 AND id = $2
                """
            );
            cartao.Parameters.AddWithValue(request.PerfilId);
            cartao.Parameters.AddWithValue(request.PagamentoId);
            await using var leitor = await cartao.ExecuteReaderAsync(cancellationToken);
            if (!await leitor.ReadAsync(cancellationToken))
            {
                return (null, null, null, null, BadRequest(new { erro = "O cartão informado não pertence ao perfil." }));
            }
            idCartao = request.PagamentoId;
            if (leitor.GetString(0) == "credito")
            {
                vencimentoFatura = ParcelamentoCartao.PrimeiroVencimento(
                    request.Data,
                    leitor.GetInt16(1),
                    leitor.GetInt16(2)
                );
            }
        }

        return (tipo, formaPagamento, idCartao, vencimentoFatura, null);
    }

    private void AdicionarParametros(
        NpgsqlCommand comando,
        LancamentoRequest request,
        string id,
        string tipo,
        string? formaPagamento,
        string? idCartao,
        DateOnly? vencimentoFatura
    )
    {
        comando.Parameters.AddWithValue(request.PerfilId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(request.Data);
        comando.Parameters.AddWithValue(request.Descricao.Trim());
        comando.Parameters.AddWithValue(request.ValorCentavos);
        comando.Parameters.AddWithValue(request.CategoriaId);
        comando.Parameters.AddWithValue(tipo);
        comando.Parameters.Add(new NpgsqlParameter
        {
            NpgsqlDbType = NpgsqlDbType.Text,
            Value = formaPagamento ?? (object)DBNull.Value,
        });
        comando.Parameters.Add(new NpgsqlParameter
        {
            NpgsqlDbType = NpgsqlDbType.Text,
            Value = idCartao ?? (object)DBNull.Value,
        });
        comando.Parameters.Add(new NpgsqlParameter
        {
            NpgsqlDbType = NpgsqlDbType.Text,
            Value = request.MetaContasId ?? (object)DBNull.Value,
        });
        comando.Parameters.Add(new NpgsqlParameter
        {
            NpgsqlDbType = NpgsqlDbType.Date,
            Value = vencimentoFatura.HasValue ? vencimentoFatura.Value : DBNull.Value,
        });
        comando.Parameters.AddWithValue(FamiliaId);
    }

    private static LancamentoResponse CriarResponse(
        LancamentoRequest request,
        string id,
        string tipo,
        DateOnly? vencimentoFatura
    ) =>
        new(
            id,
            request.Data,
            request.Descricao.Trim(),
            request.ValorCentavos,
            request.CategoriaId,
            tipo,
            request.PagamentoId,
            request.MetaContasId,
            vencimentoFatura
        );

    private sealed record LancamentoResponse(
        string Id,
        DateOnly Data,
        string Descricao,
        int ValorCentavos,
        string CategoriaId,
        string Tipo,
        string PagamentoId,
        string? MetaContasId,
        DateOnly? DataVencimentoFatura,
        string? CompraParceladaId = null,
        short? NumeroParcela = null,
        short? TotalParcelas = null,
        DateOnly? DataCompra = null,
        int? ValorCompraCentavos = null
    );

    public sealed record LancamentoRequest(
        [Required, StringLength(80, MinimumLength = 1)] string PerfilId,
        DateOnly Data,
        [Required, StringLength(60, MinimumLength = 1)] string Descricao,
        [Range(1, 999_999_999)] int ValorCentavos,
        [Required, StringLength(80, MinimumLength = 1)] string CategoriaId,
        [Required, StringLength(80, MinimumLength = 1)] string PagamentoId,
        [StringLength(80, MinimumLength = 1)] string? MetaContasId = null,
        [StringLength(80, MinimumLength = 1)] string? Id = null
    );
}
