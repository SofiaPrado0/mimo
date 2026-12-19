using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Temas)]
public sealed class TemasController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet]
    [AllowAnonymous]
    [OutputCache(PolicyName = CacheConsultas.Catalogo)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken)
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        await using var comando = db.CreateCommand(
            "SELECT id, nome, ordem FROM mimo.temas ORDER BY ordem, id"
        );
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);

        var temas = new List<TemaResponse>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            temas.Add(new TemaResponse(
                leitor.GetString(0),
                leitor.GetString(1),
                leitor.GetInt16(2)
            ));
        }

        return Ok(temas);
    }

    private sealed record TemaResponse(string Id, string Nome, short Ordem);
}
