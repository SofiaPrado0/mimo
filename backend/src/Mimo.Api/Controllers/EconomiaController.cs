using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Economia)]
public sealed class EconomiaController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet("metas")]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> ListarMetas(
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
            return BadRequest(new { erro = "Informe perfilId." });
        }

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        await using var comando = db.CreateCommand(
            """
            SELECT id, mes_referencia, nome, meta_centavos, reserva_contas_centavos
            FROM mimo.metas_economia
            WHERE id_perfil = $1
            ORDER BY mes_referencia, id
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);

        var metas = new List<MetaResponse>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            metas.Add(new MetaResponse(
                leitor.GetString(0),
                perfilId,
                leitor.GetFieldValue<DateOnly>(1).ToString("yyyy-MM", CultureInfo.InvariantCulture),
                leitor.GetString(2),
                leitor.GetInt32(3),
                leitor.GetInt64(4)
            ));
        }

        return Ok(metas);
    }

    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Consultar(
        [FromQuery] string? perfilId,
        [FromQuery] string? mes,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!TentarLerParametros(perfilId, mes, out var erro, out var mesReferencia))
        {
            return BadRequest(new { erro });
        }

        if (!await PerfilExisteAsync(db, perfilId!, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        var orcamento = await CalcularAsync(db, perfilId!, mesReferencia, cancellationToken);
        return Ok(orcamento);
    }

    [HttpPost]
    [InvalidarConsultas]
    public async Task<IActionResult> Salvar(
        [FromBody] SalvarMetaRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!TentarLerParametros(request.PerfilId, request.Mes, out var erro, out var mesReferencia))
        {
            return BadRequest(new { erro });
        }

        if (!await PerfilExisteAsync(db, request.PerfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        await using var conexao = await db.OpenConnectionAsync(cancellationToken);
        await using var transacao = await conexao.BeginTransactionAsync(cancellationToken);

        string? idExistente;
        await using (var buscar = new NpgsqlCommand(
            """
            SELECT id FROM mimo.metas_economia
            WHERE id_perfil = $1 AND mes_referencia = $2
            LIMIT 1
            """,
            conexao,
            transacao
        ))
        {
            buscar.Parameters.AddWithValue(request.PerfilId);
            buscar.Parameters.AddWithValue(mesReferencia);
            idExistente = await buscar.ExecuteScalarAsync(cancellationToken) as string;
        }

        var id = idExistente
            ?? (string.IsNullOrWhiteSpace(request.Id) ? Guid.NewGuid().ToString("N") : request.Id);
        var novo = idExistente is null;
        var sql = novo
            ? """
              INSERT INTO mimo.metas_economia
                  (id_perfil, id, mes_referencia, nome, meta_centavos, reserva_contas_centavos, criado_em, atualizado_em)
              VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
              """
            : """
              UPDATE mimo.metas_economia
              SET nome = $4, meta_centavos = $5, reserva_contas_centavos = $6, atualizado_em = NOW()
              WHERE id_perfil = $1 AND id = $2 AND mes_referencia = $3
              """;

        await using (var salvar = new NpgsqlCommand(sql, conexao, transacao))
        {
            salvar.Parameters.AddWithValue(request.PerfilId);
            salvar.Parameters.AddWithValue(id);
            salvar.Parameters.AddWithValue(mesReferencia);
            salvar.Parameters.AddWithValue(request.Nome.Trim());
            salvar.Parameters.AddWithValue(request.MetaCentavos);
            salvar.Parameters.AddWithValue(request.ReservaContasCentavos);
            await salvar.ExecuteNonQueryAsync(cancellationToken);
        }

        await transacao.CommitAsync(cancellationToken);
        var meta = new MetaResponse(
            id,
            request.PerfilId,
            mesReferencia.ToString("yyyy-MM", CultureInfo.InvariantCulture),
            request.Nome.Trim(),
            request.MetaCentavos,
            request.ReservaContasCentavos
        );

        return novo
            ? Created(
                $"{Rotas.Economia}?perfilId={Uri.EscapeDataString(request.PerfilId)}&mes={request.Mes}",
                meta
            )
            : Ok(meta);
    }

    [HttpDelete]
    [InvalidarConsultas]
    public async Task<IActionResult> Excluir(
        [FromQuery] string? perfilId,
        [FromQuery] string? mes,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!TentarLerParametros(perfilId, mes, out var erro, out var mesReferencia))
        {
            return BadRequest(new { erro });
        }

        if (!await PerfilExisteAsync(db, perfilId!, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        await using var comando = db.CreateCommand(
            "DELETE FROM mimo.metas_economia WHERE id_perfil = $1 AND mes_referencia = $2 RETURNING id"
        );
        comando.Parameters.AddWithValue(perfilId!);
        comando.Parameters.AddWithValue(mesReferencia);

        return await comando.ExecuteScalarAsync(cancellationToken) is null
            ? NotFound(new { erro = "Meta não encontrada para este perfil e mês." })
            : NoContent();
    }

    [HttpPost("simular")]
    public async Task<IActionResult> Simular(
        [FromBody] SimularCompraRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!TentarLerParametros(request.PerfilId, request.Mes, out var erro, out var mesReferencia))
        {
            return BadRequest(new { erro });
        }

        if (request.CompraCentavos < 0)
        {
            return BadRequest(new { erro = "O valor da compra não pode ser negativo." });
        }

        if (!await PerfilExisteAsync(db, request.PerfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        var orcamento = await CalcularAsync(db, request.PerfilId, mesReferencia, cancellationToken);
        var acimaDoDiario = orcamento.Futuro
            ? 0
            : Math.Max(0, request.CompraCentavos - orcamento.LimiteHojeCentavos);

        return Ok(new SimulacaoResponse(
            orcamento.LivreCentavos - request.CompraCentavos,
            acimaDoDiario
        ));
    }

    private async Task<OrcamentoResponse> CalcularAsync(
        NpgsqlDataSource db,
        string perfilId,
        DateOnly mes,
        CancellationToken cancellationToken
    )
    {
        // A função agrega o mês no PostgreSQL, sem carregar o extrato em memória.
        await using var comando = db.CreateCommand(
            """
            SELECT o.id_meta, m.nome, o.entradas_centavos::bigint, o.entradas_futuras_centavos::bigint,
                   o.gastos_centavos::bigint, o.meta_centavos::bigint, o.reserva_contas_centavos::bigint,
                   o.contas_pagas_centavos::bigint, o.contas_pendentes_centavos::bigint,
                   o.disponivel_centavos::bigint, o.livre_centavos::bigint, o.dias_restantes::int,
                   o.sugestao_diaria_centavos::bigint, o.gasto_hoje_centavos::bigint,
                   o.restante_hoje_centavos::bigint, o.proporcao_utilizada::float8
            FROM mimo.orcamento($1, $2, $3) o
            LEFT JOIN mimo.metas_economia m ON m.id_perfil = $1 AND m.id = o.id_meta
            """
        );
        var hoje = DateOnly.FromDateTime(DateTime.Today);
        var mesAtual = new DateOnly(hoje.Year, hoje.Month, 1);
        var referencia = mes.ToString("yyyy-MM", CultureInfo.InvariantCulture);
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(mes);
        comando.Parameters.AddWithValue(hoje);

        await using var r = await comando.ExecuteReaderAsync(cancellationToken);
        if (!await r.ReadAsync(cancellationToken))
            throw new InvalidOperationException("O orçamento não retornou o mês consultado.");

        var valorMeta = r.IsDBNull(5) ? 0 : r.GetInt64(5);
        var reserva = r.IsDBNull(6) ? 0 : r.GetInt64(6);
        var meta = r.IsDBNull(0) ? null : new MetaResponse(
            r.GetString(0), perfilId, referencia, r.GetString(1), valorMeta, reserva
        );
        return new OrcamentoResponse(
            perfilId, referencia, meta, mes < mesAtual, mes > mesAtual,
            r.GetInt64(2), r.GetInt64(3), r.GetInt64(4), valorMeta, r.GetInt64(7),
            reserva, r.GetInt64(8), r.GetInt64(9), r.GetInt64(10), r.GetInt32(11),
            r.GetInt64(12), r.GetInt64(13), r.GetInt64(14), r.GetDouble(15)
        );
    }

    private static bool TentarLerParametros(
        string? perfilId,
        string? mes,
        out string erro,
        out DateOnly referencia
    )
    {
        if (string.IsNullOrWhiteSpace(perfilId))
        {
            erro = "Informe perfilId.";
            referencia = default;
            return false;
        }

        if (!DateOnly.TryParseExact(
                (mes ?? string.Empty) + "-01",
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out referencia
            ))
        {
            erro = "Informe mes no formato AAAA-MM.";
            return false;
        }

        erro = string.Empty;
        return true;
    }

    private sealed record OrcamentoResponse(
        string PerfilId,
        string Mes,
        MetaResponse? Meta,
        bool Passado,
        bool Futuro,
        long ReceitaCentavos,
        long AguardandoCentavos,
        long GastoCentavos,
        long MetaCentavos,
        long ContasPagasCentavos,
        long ReservaContasCentavos,
        long ContasPendentesCentavos,
        long DisponivelCentavos,
        long LivreCentavos,
        int DiasRestantes,
        long LimiteDiarioCentavos,
        long GastoHojeCentavos,
        long LimiteHojeCentavos,
        double Uso
    );

    private sealed record MetaResponse(
        string Id,
        string PerfilId,
        string Mes,
        string Nome,
        long MetaCentavos,
        long ReservaContasCentavos
    );

    private sealed record SimulacaoResponse(long RestanteCentavos, long AcimaDoDiarioCentavos);

    public sealed record SalvarMetaRequest(
        [Required, StringLength(80, MinimumLength = 1)] string PerfilId,
        [Required, RegularExpression(@"^\d{4}-\d{2}$")] string Mes,
        [Required(AllowEmptyStrings = true), StringLength(32)] string Nome,
        [Range(1, 999_999_999)] int MetaCentavos,
        [Range(typeof(long), "0", "9223372036854775807")] long ReservaContasCentavos,
        [StringLength(80, MinimumLength = 1)] string? Id = null
    );

    public sealed record SimularCompraRequest(
        [Required, StringLength(80, MinimumLength = 1)] string PerfilId,
        [Required, RegularExpression(@"^\d{4}-\d{2}$")] string Mes,
        [Range(0, 999_999_999)] int CompraCentavos
    );
}
