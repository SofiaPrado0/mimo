using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using NpgsqlTypes;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Cartoes)]
public sealed class CartoesController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Listar(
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

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        await using var comando = db.CreateCommand(
            """
            SELECT id, nome, id_estampa, tipo_cartao, dia_fechamento, dia_vencimento
            FROM mimo.cartoes
            WHERE id_perfil = $1
            ORDER BY criado_em, id
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);

        var cartoes = new List<CartaoResponse>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            cartoes.Add(new CartaoResponse(
                leitor.GetString(0),
                leitor.GetString(1),
                leitor.GetString(2),
                leitor.GetString(3),
                leitor.IsDBNull(4) ? null : leitor.GetInt16(4),
                leitor.IsDBNull(5) ? null : leitor.GetInt16(5)
            ));
        }

        return Ok(cartoes);
    }

    [HttpPost]
    [InvalidarConsultas]
    public async Task<IActionResult> Criar(
        [FromBody] CriarCartaoRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!await PerfilExisteAsync(db, request.PerfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        if (request.Nome.Count(char.IsDigit) > 6 ||
            request.Id is "pix" or "dinheiro" or "sem_cartao" or "cash" or "none")
            return BadRequest(new { erro = "Apelido ou identificador de cartão inválido." });

        if (ValidarTipoCartao(request) is { } erroTipo)
            return erroTipo;

        await using (var verificarEstampa = db.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM mimo.estampas_cartao WHERE id = $1)"
        ))
        {
            verificarEstampa.Parameters.AddWithValue(request.EstampaId);
            if (!(bool)(await verificarEstampa.ExecuteScalarAsync(cancellationToken))!)
            {
                return BadRequest(new { erro = "A estampa informada não existe." });
            }
        }

        var id = string.IsNullOrWhiteSpace(request.Id) ? Guid.NewGuid().ToString("N") : request.Id;
        await using var comando = db.CreateCommand(
            """
            INSERT INTO mimo.cartoes
                (id_perfil, id, nome, id_estampa, tipo_cartao, dia_fechamento, dia_vencimento,
                 criado_em, atualizado_em)
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING id, nome, id_estampa, tipo_cartao, dia_fechamento, dia_vencimento
            """
        );
        comando.Parameters.AddWithValue(request.PerfilId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(request.Nome.Trim());
        comando.Parameters.AddWithValue(request.EstampaId);
        comando.Parameters.AddWithValue(request.TipoCartao);
        AdicionarDia(comando, request.DiaFechamento);
        AdicionarDia(comando, request.DiaVencimento);

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        await leitor.ReadAsync(cancellationToken);
        return Created(
            $"{Rotas.Cartoes}?perfilId={Uri.EscapeDataString(request.PerfilId)}",
            LerCartao(leitor)
        );
    }

    [HttpPut("{id}")]
    [InvalidarConsultas]
    public async Task<IActionResult> Atualizar(
        string id,
        [FromQuery] string? perfilId,
        [FromBody] CriarCartaoRequest request,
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

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        if (request.Nome.Count(char.IsDigit) > 6 ||
            id is "pix" or "dinheiro" or "sem_cartao" or "cash" or "none")
            return BadRequest(new { erro = "Apelido ou identificador de cartão inválido." });

        if (ValidarTipoCartao(request) is { } erroTipo)
            return erroTipo;

        if (request.TipoCartao == "debito")
        {
            await using var faturaFutura = db.CreateCommand(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM mimo.lancamentos l
                    JOIN mimo.cartoes c ON c.id_perfil = l.id_perfil AND c.id = l.id_cartao
                    WHERE l.id_perfil = $1 AND l.id_cartao = $2
                      AND c.tipo_cartao = 'credito'
                      AND l.data_vencimento_fatura >= CURRENT_DATE
                )
                """
            );
            faturaFutura.Parameters.AddWithValue(perfilId);
            faturaFutura.Parameters.AddWithValue(id);
            if ((bool)(await faturaFutura.ExecuteScalarAsync(cancellationToken))!)
                return BadRequest(new { erro = "Este cartão tem faturas futuras. Mantenha-o como crédito até quitar as compras." });
        }

        await using (var verificarEstampa = db.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM mimo.estampas_cartao WHERE id = $1)"
        ))
        {
            verificarEstampa.Parameters.AddWithValue(request.EstampaId);
            if (!(bool)(await verificarEstampa.ExecuteScalarAsync(cancellationToken))!)
            {
                return BadRequest(new { erro = "A estampa informada não existe." });
            }
        }

        await using var conexao = await db.OpenConnectionAsync(cancellationToken);
        await using var transacao = await conexao.BeginTransactionAsync(cancellationToken);
        await using var comando = new NpgsqlCommand(
            """
            UPDATE mimo.cartoes
            SET nome = $1, id_estampa = $2, tipo_cartao = $3, dia_fechamento = $4,
                dia_vencimento = $5, atualizado_em = NOW()
            WHERE id_perfil = $6 AND id = $7
            RETURNING id, nome, id_estampa, tipo_cartao, dia_fechamento, dia_vencimento
            """,
            conexao,
            transacao
        );
        comando.Parameters.AddWithValue(request.Nome.Trim());
        comando.Parameters.AddWithValue(request.EstampaId);
        comando.Parameters.AddWithValue(request.TipoCartao);
        AdicionarDia(comando, request.DiaFechamento);
        AdicionarDia(comando, request.DiaVencimento);
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(id);

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        if (!await leitor.ReadAsync(cancellationToken))
        {
            return NotFound(new { erro = "Cartão não encontrado para este perfil." });
        }

        var cartao = LerCartao(leitor);
        await leitor.DisposeAsync();

        await using (var atualizarFaturas = new NpgsqlCommand(
            """
            UPDATE mimo.lancamentos AS l
            SET data_vencimento_fatura = CASE
                WHEN $1 = 'credito' AND l.data_vencimento_fatura IS NULL THEN (
                    date_trunc('month', l.data_lancamento)::date
                    + make_interval(
                        months =>
                            CASE WHEN EXTRACT(day FROM l.data_lancamento)::int > $2 THEN 1 ELSE 0 END
                            + CASE WHEN $3 <= $2 THEN 1 ELSE 0 END,
                        days => $3 - 1
                    )
                )::date
                WHEN $1 = 'debito' AND l.data_vencimento_fatura < CURRENT_DATE THEN NULL
                ELSE l.data_vencimento_fatura
            END
            WHERE l.id_perfil = $4 AND l.id_cartao = $5
              AND l.id_compra_parcelada IS NULL
            """,
            conexao,
            transacao
        ))
        {
            atualizarFaturas.Parameters.AddWithValue(request.TipoCartao);
            AdicionarDia(atualizarFaturas, request.DiaFechamento);
            AdicionarDia(atualizarFaturas, request.DiaVencimento);
            atualizarFaturas.Parameters.AddWithValue(perfilId);
            atualizarFaturas.Parameters.AddWithValue(id);
            await atualizarFaturas.ExecuteNonQueryAsync(cancellationToken);
        }

        await transacao.CommitAsync(cancellationToken);
        return Ok(cartao);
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

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        await using var conexao = await db.OpenConnectionAsync(cancellationToken);
        await using var transacao = await conexao.BeginTransactionAsync(cancellationToken);
        await using (var desvincularParcelas = new NpgsqlCommand(
            """
            UPDATE mimo.lancamentos
            SET id_compra_parcelada = NULL, numero_parcela = NULL, total_parcelas = NULL
            WHERE id_perfil = $1 AND id_cartao = $2 AND id_compra_parcelada IS NOT NULL
            """,
            conexao,
            transacao
        ))
        {
            desvincularParcelas.Parameters.AddWithValue(perfilId);
            desvincularParcelas.Parameters.AddWithValue(id);
            await desvincularParcelas.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var removerCompras = new NpgsqlCommand(
            "DELETE FROM mimo.compras_parceladas WHERE id_perfil = $1 AND id_cartao = $2",
            conexao,
            transacao
        ))
        {
            removerCompras.Parameters.AddWithValue(perfilId);
            removerCompras.Parameters.AddWithValue(id);
            await removerCompras.ExecuteNonQueryAsync(cancellationToken);
        }

        await using var comando = new NpgsqlCommand(
            "DELETE FROM mimo.cartoes WHERE id_perfil = $1 AND id = $2 RETURNING id",
            conexao,
            transacao
        );
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(id);

        if (await comando.ExecuteScalarAsync(cancellationToken) is null)
            return NotFound(new { erro = "Cartão não encontrado para este perfil." });
        await transacao.CommitAsync(cancellationToken);
        return NoContent();
    }

    [HttpGet("{id}/faturas")]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> ConsultarFatura(
        string id,
        [FromQuery] string? perfilId,
        [FromQuery] string? mes,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
            return BancoNaoConfigurado();
        if (string.IsNullOrWhiteSpace(perfilId) || string.IsNullOrWhiteSpace(mes))
            return BadRequest(new { erro = "Informe perfilId e mes no formato AAAA-MM." });
        if (!DateOnly.TryParseExact(
                mes + "-01",
                "yyyy-MM-dd",
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None,
                out var inicioMes))
            return BadRequest(new { erro = "O parâmetro mes deve estar no formato AAAA-MM." });
        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
            return NotFound(new { erro = "Perfil não encontrado." });

        await using var comando = db.CreateCommand(
            """
            SELECT c.tipo_cartao, c.dia_fechamento, c.dia_vencimento,
                   l.id, l.data_lancamento, l.data_vencimento_fatura, l.descricao,
                   l.valor_centavos, l.id_categoria
            FROM mimo.cartoes c
            LEFT JOIN mimo.lancamentos l
                ON l.id_perfil = c.id_perfil AND l.id_cartao = c.id
                AND l.data_vencimento_fatura >= $3
                AND l.data_vencimento_fatura < $3 + INTERVAL '1 month'
            WHERE c.id_perfil = $1 AND c.id = $2
            ORDER BY l.data_vencimento_fatura, l.data_lancamento, l.id
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(inicioMes);
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        if (!await leitor.ReadAsync(cancellationToken))
            return NotFound(new { erro = "Cartão não encontrado para este perfil." });
        if (leitor.GetString(0) != "credito")
            return BadRequest(new { erro = "Faturas estão disponíveis apenas para cartões de crédito." });

        var parcelas = new List<FaturaLancamento>();
        DateOnly? vencimento = null;
        do
        {
            if (leitor.IsDBNull(3))
                continue;
            vencimento ??= leitor.GetFieldValue<DateOnly>(5);
            parcelas.Add(new FaturaLancamento(
                leitor.GetString(3),
                leitor.GetFieldValue<DateOnly>(4),
                leitor.GetFieldValue<DateOnly>(5),
                leitor.GetString(6),
                leitor.GetInt32(7),
                leitor.GetString(8)
            ));
        }
        while (await leitor.ReadAsync(cancellationToken));

        return Ok(new FaturaResponse(
            id,
            mes,
            vencimento,
            parcelas.Sum(parcela => (long)parcela.ValorCentavos),
            parcelas
        ));
    }

    private IActionResult? ValidarTipoCartao(CriarCartaoRequest request)
    {
        var creditoValido = request.TipoCartao == "credito"
            && request.DiaFechamento is >= 1 and <= 28
            && request.DiaVencimento is >= 1 and <= 28;
        var debitoValido = request.TipoCartao == "debito"
            && request.DiaFechamento is null
            && request.DiaVencimento is null;
        return creditoValido || debitoValido
            ? null
            : BadRequest(new { erro = "Cartões de crédito precisam de fechamento e vencimento entre os dias 1 e 28; débito não usa esses dias." });
    }

    private static void AdicionarDia(NpgsqlCommand comando, short? dia) =>
        comando.Parameters.Add(new NpgsqlParameter
        {
            NpgsqlDbType = NpgsqlDbType.Smallint,
            Value = dia.HasValue ? dia.Value : DBNull.Value,
        });

    private static CartaoResponse LerCartao(NpgsqlDataReader leitor) =>
        new(
            leitor.GetString(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetString(3),
            leitor.IsDBNull(4) ? null : leitor.GetInt16(4),
            leitor.IsDBNull(5) ? null : leitor.GetInt16(5)
        );

    private sealed record CartaoResponse(
        string Id,
        string Nome,
        string EstampaId,
        string TipoCartao,
        short? DiaFechamento,
        short? DiaVencimento
    );
    private sealed record FaturaLancamento(
        string Id,
        DateOnly Data,
        DateOnly DataVencimento,
        string Descricao,
        int ValorCentavos,
        string CategoriaId
    );
    private sealed record FaturaResponse(
        string CartaoId,
        string Mes,
        DateOnly? Vencimento,
        long TotalCentavos,
        IReadOnlyList<FaturaLancamento> Lancamentos
    );

    public sealed record CriarCartaoRequest(
        [Required, StringLength(80, MinimumLength = 1)] string PerfilId,
        [Required, StringLength(22, MinimumLength = 1)] string Nome,
        [Required, StringLength(80, MinimumLength = 1)] string EstampaId,
        [StringLength(80, MinimumLength = 1)] string? Id = null,
        [Required, StringLength(7)] string TipoCartao = "debito",
        [Range(1, 28)] short? DiaFechamento = null,
        [Range(1, 28)] short? DiaVencimento = null
    );
}
