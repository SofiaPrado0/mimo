using System.Globalization;
using Npgsql;

namespace Mimo.Api.Dados;

public sealed partial class DadosUsuario(NpgsqlConnection conexao, string usuario, CancellationToken ct)
{
    private async Task Executar(string sql, params (string nome, object? valor)[] campos)
    {
        await using var comando = new NpgsqlCommand(sql, conexao);
        comando.Parameters.AddWithValue("usuario", usuario);
        foreach (var (nome, valor) in campos)
            comando.Parameters.AddWithValue(nome, valor ?? DBNull.Value);
        if (await comando.ExecuteNonQueryAsync(ct) != 1)
            throw new ErroDaOperacao(404, "Registro não encontrado para este usuário.");
    }

    public async Task<IResult> Ler(int status = 200)
    {
        await using var comando = new NpgsqlCommand("SELECT mimo.dados_usuario(@usuario)", conexao);
        comando.Parameters.AddWithValue("usuario", usuario);
        var json = await comando.ExecuteScalarAsync(ct) as string
            ?? throw new ErroDaOperacao(404, "Usuário não encontrado.");
        return Results.Content(json, "application/json", statusCode: status);
    }

    public async Task AvancarVersao(long versao)
    {
        const string sql = """
            UPDATE mimo.usuarios SET versao = versao + 1
            WHERE id = @usuario AND versao = @versao
            """;
        await using var comando = new NpgsqlCommand(sql, conexao);
        comando.Parameters.AddWithValue("usuario", usuario);
        comando.Parameters.AddWithValue("versao", versao);
        if (await comando.ExecuteNonQueryAsync(ct) == 0)
            throw new ErroDaOperacao(412, "Os dados mudaram. Reabra o usuário antes de tentar novamente.");
    }

    public async Task Criar(NovoUsuario novo)
    {
        await Executar("INSERT INTO mimo.usuarios (id, nome, id_tema) VALUES (@usuario, @nome, @tema)",
            ("nome", novo.Nome.Trim()), ("tema", novo.IdTema));
        await SaldoInicial("sem_cartao", novo.SaldoInicialCentavos);
        foreach (var cartao in (novo.Cartoes ?? []).Reverse())
            await SalvarCartao(cartao ?? throw new ErroDaOperacao(400, "Cartão inválido."));
        foreach (var (mes, meta) in novo.Metas ?? [])
            await SalvarMeta(mes, meta ?? throw new ErroDaOperacao(400, "Meta inválida."));
        foreach (var item in (novo.Lancamentos ?? []).Reverse())
            await SalvarLancamento(item ?? throw new ErroDaOperacao(400, "Lançamento inválido."));
    }

    public async Task Editar(EditarUsuario dados)
    {
        await Executar("UPDATE mimo.usuarios SET nome = @nome, id_tema = @tema WHERE id = @usuario",
            ("nome", dados.Nome.Trim()), ("tema", dados.IdTema));
        await SaldoInicial("sem_cartao", dados.SaldoInicialCentavos);
    }

    private Task SaldoInicial(string conta, int valor) =>
        Executar("""
            UPDATE mimo.contas SET saldo_inicial_centavos = @valor
            WHERE id_usuario = @usuario AND id = @conta
            """, ("conta", conta), ("valor", valor));

    public async Task SalvarCartao(Cartao cartao, string? id = null)
    {
        ConferirId(cartao.Id, id);
        var sql = id is null
            ? "INSERT INTO mimo.cartoes (id_usuario, id, nome, id_estampa) VALUES (@usuario, @id, @nome, @estampa)"
            : "UPDATE mimo.cartoes SET nome = @nome, id_estampa = @estampa WHERE id_usuario = @usuario AND id = @id";
        await Executar(sql, ("id", cartao.Id), ("nome", cartao.Nome.Trim()), ("estampa", cartao.IdEstampa));
        await SaldoInicial(cartao.Id, cartao.SaldoInicialCentavos);
    }

    public async Task ExcluirCartao(string id)
    {
        await using var comando = new NpgsqlCommand("""
            SELECT saldo_inicial_centavos FROM mimo.contas
            WHERE id_usuario = @usuario AND id_cartao = @id FOR UPDATE
            """, conexao);
        comando.Parameters.AddWithValue("usuario", usuario);
        comando.Parameters.AddWithValue("id", id);
        if (await comando.ExecuteScalarAsync(ct) is int saldo && saldo != 0)
            throw new ErroDaOperacao(409, "O cartão ainda tem um saldo inicial.");
        await using var realocar = new NpgsqlCommand("""
            UPDATE mimo.lancamentos SET id_conta = 'sem_cartao'
            WHERE id_usuario = @usuario AND id_conta = @id AND tipo IN ('entrada', 'saida')
            """, conexao);
        realocar.Parameters.AddWithValue("usuario", usuario);
        realocar.Parameters.AddWithValue("id", id);
        await realocar.ExecuteNonQueryAsync(ct);
        await Executar("DELETE FROM mimo.cartoes WHERE id_usuario = @usuario AND id = @id", ("id", id));
    }

    private static DateOnly InicioDoMes(string mes) =>
        DateOnly.TryParseExact(mes + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var data)
            ? data : throw new ErroDaOperacao(400, "Informe o mês no formato AAAA-MM.");

    public Task SalvarMeta(string mes, Meta meta) =>
        Executar("""
            INSERT INTO mimo.metas_economia (id_usuario, id, mes_referencia, nome, meta_centavos, reserva_contas_centavos)
            VALUES (@usuario, @id, @mes, @nome, @valor, @reserva)
            ON CONFLICT (id_usuario, mes_referencia) DO UPDATE
            SET nome = excluded.nome, meta_centavos = excluded.meta_centavos,
                reserva_contas_centavos = excluded.reserva_contas_centavos
            WHERE mimo.metas_economia.id = excluded.id
            """, ("id", meta.Id), ("mes", InicioDoMes(mes)), ("nome", meta.Nome.Trim()),
            ("valor", meta.MetaCentavos), ("reserva", meta.ReservaContasCentavos));

    public Task ExcluirMeta(string mes) =>
        Executar("DELETE FROM mimo.metas_economia WHERE id_usuario = @usuario AND mes_referencia = @mes",
            ("mes", InicioDoMes(mes)));

    private static void ConferirId(string informado, string? esperado)
    {
        if (esperado is not null && esperado != informado)
            throw new ErroDaOperacao(400, "O identificador não corresponde ao registro em edição.");
    }
}
