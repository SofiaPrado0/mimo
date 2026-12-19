using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Resumo)]
public sealed class ResumoController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Obter(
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

        if (string.IsNullOrWhiteSpace(perfilId))
        {
            return BadRequest(new { erro = "Informe o parâmetro perfilId." });
        }

        if (!await PerfilExisteAsync(db, perfilId, cancellationToken))
        {
            return NotFound(new { erro = "Perfil não encontrado." });
        }

        if (!DateOnly.TryParseExact(
                (mes ?? string.Empty) + "-01",
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var referencia
            ))
        {
            return BadRequest(new { erro = "Informe mes no formato AAAA-MM." });
        }

        await using var comando = db.CreateCommand(
            """
            SELECT tipo, id_categoria, SUM(valor_centavos)
            FROM mimo.lancamentos
            WHERE id_perfil = $1 AND mes_referencia = $2
            GROUP BY tipo, id_categoria
            ORDER BY tipo, SUM(valor_centavos) DESC, id_categoria
            """
        );
        comando.Parameters.AddWithValue(perfilId);
        comando.Parameters.AddWithValue(referencia);

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        long entradas = 0;
        long saidas = 0;
        var categorias = new List<CategoriaResumo>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            var tipo = leitor.GetString(0);
            var idCategoria = leitor.GetString(1);
            var valor = leitor.GetInt64(2);
            if (tipo == "entrada")
            {
                entradas += valor;
            }
            else
            {
                saidas += valor;
                categorias.Add(new CategoriaResumo(idCategoria, valor));
            }
        }

        return Ok(new ResumoResponse(
            perfilId,
            referencia.ToString("yyyy-MM", CultureInfo.InvariantCulture),
            entradas,
            saidas,
            entradas - saidas,
            categorias
        ));
    }

    private sealed record CategoriaResumo(string CategoriaId, long ValorCentavos);
    private sealed record ResumoResponse(
        string PerfilId,
        string Mes,
        long EntradasCentavos,
        long SaidasCentavos,
        long SaldoCentavos,
        IReadOnlyList<CategoriaResumo> Categorias
    );
}
