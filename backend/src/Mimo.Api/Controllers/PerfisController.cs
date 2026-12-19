using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Perfis)]
public sealed class PerfisController(NpgsqlDataSource? banco = null) : DatabaseControllerBase(banco)
{
    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken)
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        await using var comando = db.CreateCommand(
            """
            SELECT id, nome, id_tema
            FROM mimo.perfis
            WHERE id_familia = $1
            ORDER BY criado_em, id
            """
        );
        comando.Parameters.AddWithValue(FamiliaId);
        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);

        var perfis = new List<PerfilResponse>();
        while (await leitor.ReadAsync(cancellationToken))
        {
            perfis.Add(new PerfilResponse(
                leitor.GetString(0),
                leitor.GetString(1),
                leitor.GetString(2)
            ));
        }

        return Ok(perfis);
    }

    [HttpPost]
    [InvalidarConsultas]
    public async Task<IActionResult> Criar(
        [FromBody] CriarPerfilRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!await TemaExisteAsync(db, request.TemaId, cancellationToken))
        {
            return BadRequest(new { erro = "O tema informado não existe." });
        }

        await using var conexao = await db.OpenConnectionAsync(cancellationToken);
        await using var transacao = await conexao.BeginTransactionAsync(cancellationToken);

        var idFamilia = FamiliaId;
        await using (var criarFamilia = new NpgsqlCommand(
            """
            INSERT INTO mimo.familias (id, nome, criado_em, atualizado_em)
            VALUES ($1, 'Mimo', NOW(), NOW())
            ON CONFLICT (id) DO NOTHING
            """,
            conexao,
            transacao
        ))
        {
            criarFamilia.Parameters.AddWithValue(idFamilia);
            await criarFamilia.ExecuteNonQueryAsync(cancellationToken);
        }

        var idPerfil = string.IsNullOrWhiteSpace(request.Id) ? Guid.NewGuid().ToString("N") : request.Id;
        await using (var criarPerfil = new NpgsqlCommand(
            """
            INSERT INTO mimo.perfis (id, id_familia, nome, id_tema, criado_em, atualizado_em)
            VALUES ($1, $2, $3, $4, NOW(), NOW())
            RETURNING id, nome, id_tema
            """,
            conexao,
            transacao
        ))
        {
            criarPerfil.Parameters.AddWithValue(idPerfil);
            criarPerfil.Parameters.AddWithValue(idFamilia);
            criarPerfil.Parameters.AddWithValue(request.Nome.Trim());
            criarPerfil.Parameters.AddWithValue(request.TemaId);

            await using var leitor = await criarPerfil.ExecuteReaderAsync(cancellationToken);
            await leitor.ReadAsync(cancellationToken);
            var perfil = new PerfilResponse(leitor.GetString(0), leitor.GetString(1), leitor.GetString(2));
            await leitor.CloseAsync();
            await transacao.CommitAsync(cancellationToken);
            return Created(Rotas.Perfis, perfil);
        }
    }

    [HttpPut("{id}/tema")]
    [InvalidarConsultas]
    public async Task<IActionResult> AlterarTema(
        string id,
        [FromBody] AlterarTemaRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        if (!await TemaExisteAsync(db, request.TemaId, cancellationToken))
        {
            return BadRequest(new { erro = "O tema informado não existe." });
        }

        await using var comando = db.CreateCommand(
            """
            UPDATE mimo.perfis
            SET id_tema = $1, atualizado_em = NOW()
            WHERE id = $2 AND id_familia = $3
            RETURNING id, nome, id_tema
            """
        );
        comando.Parameters.AddWithValue(request.TemaId);
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(FamiliaId);

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        if (!await leitor.ReadAsync(cancellationToken))
        {
            return NotFound();
        }

        return Ok(new PerfilResponse(leitor.GetString(0), leitor.GetString(1), leitor.GetString(2)));
    }

    [HttpPut("{id}")]
    [InvalidarConsultas]
    public async Task<IActionResult> Renomear(
        string id,
        [FromBody] RenomearPerfilRequest request,
        CancellationToken cancellationToken
    )
    {
        var db = Banco;
        if (db is null)
        {
            return BancoNaoConfigurado();
        }

        await using var comando = db.CreateCommand(
            """
            UPDATE mimo.perfis
            SET nome = $1, atualizado_em = NOW()
            WHERE id = $2 AND id_familia = $3
            RETURNING id, nome, id_tema
            """
        );
        comando.Parameters.AddWithValue(request.Nome.Trim());
        comando.Parameters.AddWithValue(id);
        comando.Parameters.AddWithValue(FamiliaId);

        await using var leitor = await comando.ExecuteReaderAsync(cancellationToken);
        if (!await leitor.ReadAsync(cancellationToken))
        {
            return NotFound();
        }

        return Ok(new PerfilResponse(leitor.GetString(0), leitor.GetString(1), leitor.GetString(2)));
    }

    private sealed record PerfilResponse(string Id, string Nome, string TemaId);

    public sealed record CriarPerfilRequest(
        [Required, StringLength(28, MinimumLength = 1)] string Nome,
        [Required, StringLength(50, MinimumLength = 1)] string TemaId,
        [StringLength(80, MinimumLength = 1)] string? Id = null
    );

    public sealed record AlterarTemaRequest(
        [Required, StringLength(50, MinimumLength = 1)] string TemaId
    );

    public sealed record RenomearPerfilRequest(
        [Required, StringLength(28, MinimumLength = 1)] string Nome
    );
}
