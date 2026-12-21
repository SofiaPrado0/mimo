using Npgsql;

namespace Mimo.Api.Dados;

public sealed class Banco(NpgsqlDataSource fonte)
{
    public async Task<IResult> Listar(CancellationToken ct)
    {
        const string sql = """
            SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'id_tema', id_tema)
                ORDER BY criado_em, id), '[]'::jsonb)
            FROM mimo.usuarios
            """;
        await using var comando = fonte.CreateCommand(sql);
        return Results.Content((string?)await comando.ExecuteScalarAsync(ct), "application/json");
    }

    public async Task<IResult> Consultar(string id, CancellationToken ct)
    {
        await using var conexao = await fonte.OpenConnectionAsync(ct);
        return await new DadosUsuario(conexao, id, ct).Ler();
    }

    public async Task<IResult> Criar(NovoUsuario usuario, CancellationToken ct)
    {
        await using var conexao = await fonte.OpenConnectionAsync(ct);
        await using var transacao = await conexao.BeginTransactionAsync(ct);
        var dados = new DadosUsuario(conexao, usuario.Id, ct);
        await dados.Criar(usuario);
        var resposta = await dados.Ler(201);
        await transacao.CommitAsync(ct);
        return resposta;
    }

    public async Task<IResult> Alterar(string id, HttpContext contexto, Func<DadosUsuario, Task> alterar)
    {
        var ct = contexto.RequestAborted;
        var versao = contexto.Request.Headers.IfMatch.ToString().Trim('"');
        if (!long.TryParse(versao, out var esperada) || esperada < 0)
            throw new ErroDaOperacao(428, "Informe a versão do usuário no cabeçalho If-Match.");

        await using var conexao = await fonte.OpenConnectionAsync(ct);
        await using var transacao = await conexao.BeginTransactionAsync(ct);
        var dados = new DadosUsuario(conexao, id, ct);
        await dados.AvancarVersao(esperada);
        await alterar(dados);
        var resposta = await dados.Ler();
        await transacao.CommitAsync(ct);
        return resposta;
    }
}
