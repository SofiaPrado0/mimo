using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;
using Npgsql;

namespace Mimo.Api.Tests;

public class BancoFactAttribute : FactAttribute
{
    public BancoFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("MIMO_TEST_CONNECTION")))
            Skip = "Defina MIMO_TEST_CONNECTION com uma base de testes já migrada.";
    }
}

public class FluxoFinanceiroTests : IAsyncLifetime
{
    private readonly string conexao = Environment.GetEnvironmentVariable("MIMO_TEST_CONNECTION")!;
    private readonly string id = Guid.NewGuid().ToString("N");
    private readonly string outro = Guid.NewGuid().ToString("N");
    private readonly DateOnly data = new(2024, 2, 29);
    private WebApplicationFactory<Program> app = null!;
    private HttpClient client = null!;
    private string Url => "/usuarios/" + id;

    public async Task InitializeAsync()
    {
        app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Mimo", conexao));
        client = app.CreateClient();
        var novo = new NovoUsuario(id, id[..20], "happy", 5000,
            [new("a", "Principal", "grafite", 10000), new("b", "Reserva", "rosa")]);
        var resposta = await client.PostAsJsonAsync("/usuarios", novo, Json);
        Assert.Equal(HttpStatusCode.Created, resposta.StatusCode);
    }

    public async Task DisposeAsync()
    {
        client.Dispose();
        await app.DisposeAsync();
        await using var db = NpgsqlDataSource.Create(conexao);
        await using var limpar = db.CreateCommand("DELETE FROM mimo.usuarios WHERE id IN (@id, @outro)");
        limpar.Parameters.AddWithValue("id", id);
        limpar.Parameters.AddWithValue("outro", outro);
        await limpar.ExecuteNonQueryAsync();
    }

    private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    private async Task<JsonElement> Enviar(HttpMethod verbo, string caminho, int versao, object? dados = null,
        HttpStatusCode esperado = HttpStatusCode.OK)
    {
        using var request = new HttpRequestMessage(verbo, Url + caminho);
        request.Headers.IfMatch.ParseAdd($"\"{versao}\"");
        if (dados != null) request.Content = JsonContent.Create(dados, options: Json);
        using var response = await client.SendAsync(request);
        var texto = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == esperado, $"{response.StatusCode} {texto}");
        return JsonSerializer.Deserialize<JsonElement>(texto);
    }

    private static int Saldo(JsonElement dados, string conta) =>
        dados.GetProperty("contas").EnumerateArray()
            .Single(c => c.GetProperty("id").GetString() == conta)
            .GetProperty("saldo_centavos").GetInt32();

    [BancoFact]
    public async Task TrocarTemaParaTalitahSampaioPreservaSaldos()
    {
        await Enviar(HttpMethod.Put, "", 0, new EditarUsuario(id[..20], "talitah_sampaio", 5000));
        var leitura = await client.GetFromJsonAsync<JsonElement>(Url);
        Assert.Equal("talitah_sampaio", leitura.GetProperty("id_tema").GetString());
        Assert.Equal(5000, Saldo(leitura, "sem_cartao"));
        Assert.Equal(10000, Saldo(leitura, "a"));
    }

    [BancoFact]
    public async Task CorrigirEExcluirEntradaESaidaRecalculaSaldosSemDuplicar()
    {
        var receita = new Lancamento("r", data, "Freela", 19005, "entrada", "a", IdCategoria: "freelance", FormaPagamento: "pix");
        var gasto = new Lancamento("g", data, "Ônibus", 520, "saida", "sem_cartao", IdCategoria: "transporte");
        await Enviar(HttpMethod.Post, "/lancamentos", 0, receita);
        await Enviar(HttpMethod.Post, "/lancamentos", 1, gasto);
        await Enviar(HttpMethod.Put, "/lancamentos/r", 2, receita with { ValorCentavos = 13001, IdConta = "b" });
        await Enviar(HttpMethod.Put, "/lancamentos/g", 3, gasto with { ValorCentavos = 395, IdConta = "a" });
        var leitura = await client.GetFromJsonAsync<JsonElement>(Url);
        Assert.Equal(2, leitura.GetProperty("lancamentos").GetArrayLength());
        Assert.Equal(9605, Saldo(leitura, "a"));
        Assert.Equal(13001, Saldo(leitura, "b"));
        Assert.Equal(27606, leitura.GetProperty("saldo_centavos").GetInt32());
        await Enviar(HttpMethod.Delete, "/lancamentos/g", 4);
        var final = await Enviar(HttpMethod.Delete, "/lancamentos/r", 5);
        Assert.Equal(0, final.GetProperty("lancamentos").GetArrayLength());
        Assert.Equal(15000, final.GetProperty("saldo_centavos").GetInt32());
    }

    [BancoFact]
    public async Task TransferenciaTemDuasPontasENaoEntraNoOrcamento()
    {
        var transferencia = new Lancamento("t", data, "Organização", 3207, "transferencia", "a", "b");
        var dados = await Enviar(HttpMethod.Post, "/lancamentos", 0, transferencia);
        Assert.Equal(1, dados.GetProperty("lancamentos").GetArrayLength());
        Assert.Equal(6793, Saldo(dados, "a"));
        Assert.Equal(3207, Saldo(dados, "b"));
        Assert.Equal(15000, dados.GetProperty("saldo_centavos").GetInt32());

        await using var db = NpgsqlDataSource.Create(conexao);
        await using var cmd = db.CreateCommand("""
            SELECT count(*) = 2 AND sum(valor_centavos) = 0 AND
                (SELECT entradas_centavos = 0 AND gastos_centavos = 0 FROM mimo.orcamento(@id, @data)) AND
                (SELECT saldo_centavos = 0 FROM mimo.resumo_mensal WHERE id_usuario = @id) AND
                (SELECT sum(compras) = 0 FROM mimo.gastos_mensais_por_cartao WHERE id_usuario = @id)
            FROM mimo.movimentos WHERE id_usuario = @id
            """);
        cmd.Parameters.AddWithValue("id", id);
        cmd.Parameters.AddWithValue("data", data);
        Assert.Equal(true, await cmd.ExecuteScalarAsync());

        var correcao = transferencia with { IdConta = "sem_cartao", ValorCentavos = 974 };
        var atualizado = await Enviar(HttpMethod.Put, "/lancamentos/t", 1, correcao);
        Assert.Equal(10000, Saldo(atualizado, "a"));
        Assert.Equal(974, Saldo(atualizado, "b"));
        Assert.Equal(4026, Saldo(atualizado, "sem_cartao"));
        await Enviar(HttpMethod.Delete, "/cartoes/b", 2, esperado: HttpStatusCode.BadRequest);
        var removido = await Enviar(HttpMethod.Delete, "/lancamentos/t", 2);
        Assert.Equal(5000, Saldo(removido, "sem_cartao"));
        Assert.Equal(0, Saldo(removido, "b"));
    }

    [BancoFact]
    public async Task ImpedeMovimentosInvalidosEntreUsuariosEAlteracoesDesatualizadas()
    {
        var novo = new NovoUsuario(outro, outro[..20], "snoopy", Cartoes: [new("privado", "Meu", "preto")]);
        (await client.PostAsJsonAsync("/usuarios", novo, Json)).EnsureSuccessStatusCode();
        var t = new Lancamento("t", data, "Teste", 100, "transferencia", "a", "b");
        foreach (var invalido in new[] {
            t with { IdContaDestino = "privado" }, t with { IdConta = "privado" },
            t with { IdContaDestino = "a" }, t with { IdContaDestino = null },
            t with { ValorCentavos = 0 }, t with { ValorCentavos = -10 },
            t with { IdCategoria = "lazer" }, t with { Tipo = "entrada", IdContaDestino = null, IdCategoria = "lazer" }
        })
            await Enviar(HttpMethod.Post, "/lancamentos", 0, invalido, HttpStatusCode.BadRequest);

        await Enviar(HttpMethod.Put, "/lancamentos/t", 0, t, HttpStatusCode.NotFound);
        await Enviar(HttpMethod.Post, "/lancamentos", 0, t);
        await Enviar(HttpMethod.Delete, "/lancamentos/t", 0, esperado: HttpStatusCode.PreconditionFailed);
        var leitura = await client.GetFromJsonAsync<JsonElement>("/usuarios/" + outro);
        Assert.Equal(0, leitura.GetProperty("saldo_centavos").GetInt32());
        Assert.Equal(0, leitura.GetProperty("lancamentos").GetArrayLength());
        Assert.Equal(1, (await client.GetFromJsonAsync<JsonElement>(Url)).GetProperty("versao").GetInt32());
    }

    [BancoFact]
    public async Task RemoverCartaoMantemValoresEProtegeTransferencias()
    {
        var renda = new Lancamento("r", data, "Freela", 8000, "entrada", "b", IdCategoria: "freelance");
        var gasto = new Lancamento("g", data, "Livro", 2500, "saida", "b", IdCategoria: "estudos");
        var troca = new Lancamento("t", data, "Movimento", 1700, "transferencia", "b", "a");
        await Enviar(HttpMethod.Post, "/lancamentos", 0, renda);
        await Enviar(HttpMethod.Post, "/lancamentos", 1, gasto);
        await Enviar(HttpMethod.Post, "/lancamentos", 2, troca);
        await Enviar(HttpMethod.Delete, "/cartoes/b", 3, esperado: HttpStatusCode.BadRequest);
        await Enviar(HttpMethod.Delete, "/cartoes/a", 3, esperado: HttpStatusCode.Conflict);
        var antes = await Enviar(HttpMethod.Delete, "/lancamentos/t", 3);
        Assert.Equal(5500, Saldo(antes, "b"));
        var depois = await Enviar(HttpMethod.Delete, "/cartoes/b", 4);
        Assert.Equal(2, depois.GetProperty("lancamentos").GetArrayLength());
        Assert.Equal(10500, Saldo(depois, "sem_cartao"));
        Assert.Equal(20500, depois.GetProperty("saldo_centavos").GetInt32());
    }

    [BancoFact]
    public async Task ImportacaoEAtomicaEMetasPreservamHistorico()
    {
        var futuro = new Lancamento("f", new DateOnly(2199, 12, 31), "Salário", 250000, "entrada", "a", IdCategoria: "salario");
        var invalido = new NovoUsuario(outro, outro[..20], "happy", Lancamentos: [futuro]);
        var falha = await client.PostAsJsonAsync("/usuarios", invalido, Json);
        Assert.Equal(HttpStatusCode.BadRequest, falha.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/usuarios/" + outro)).StatusCode);
        var dados = await Enviar(HttpMethod.Post, "/lancamentos", 0, futuro);
        Assert.Equal(15000, dados.GetProperty("saldo_centavos").GetInt32());
        await Enviar(HttpMethod.Put, "/metas/2024-02", 1, new Meta("meta", "Casa", 1000, 5000));
        var conta = new Lancamento("p", data, "Luz", 2900, "saida", "a", IdCategoria: "moradia", IdMetaContas: "meta");
        await Enviar(HttpMethod.Post, "/lancamentos", 2, conta);
        var final = await Enviar(HttpMethod.Delete, "/metas/2024-02", 3);
        Assert.Equal(12100, final.GetProperty("saldo_centavos").GetInt32());
        Assert.Equal(2, final.GetProperty("lancamentos").GetArrayLength());
        Assert.DoesNotContain("id_meta_contas", final.GetRawText());
    }
}
