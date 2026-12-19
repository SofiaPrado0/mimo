using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Categorias)]
public sealed class CategoriasController(NpgsqlDataSource? banco = null) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    [OutputCache(PolicyName = CacheConsultas.Catalogo)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken)
    {
        if (banco is null)
        {
            return Problem(
                statusCode: StatusCodes.Status503ServiceUnavailable,
                title: "Banco de dados não configurado",
                detail: "Configure a connection string 'Mimo' para consultar as categorias."
            );
        }

        const string sql = """
            SELECT id, nome, tipo
            FROM mimo.categorias
            ORDER BY tipo, ordem
            """;

        await using var comando = banco.CreateCommand(sql);
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);

        var categorias = new List<CategoriaResponse>();

        while (await leitor.ReadAsync(cancellationToken))
        {
            categorias.Add(new CategoriaResponse(
                leitor.GetString(0),
                leitor.GetString(1),
                leitor.GetString(2)
            ));
        }

        return Ok(categorias);
    }

    private sealed record CategoriaResponse(string Id, string Nome, string Tipo);
}
