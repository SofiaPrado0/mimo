using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Mimo.Api.Controllers;
using Mimo.Api.Seguranca;

namespace Mimo.Api.Tests;

public sealed class ApiControllersTests
{
    [Theory]
    [InlineData("/api/categorias")]
    [InlineData("/api/temas")]
    [InlineData("/api/perfis")]
    [InlineData("/api/cartoes?perfilId=perfil-teste")]
    [InlineData("/api/cartoes/cartao-teste/faturas?perfilId=perfil-teste&mes=2026-12")]
    [InlineData("/api/compras-parceladas")]
    [InlineData("/api/lancamentos?perfilId=perfil-teste")]
    [InlineData("/api/resumo?perfilId=perfil-teste&mes=2026-12")]
    [InlineData("/api/economia?perfilId=perfil-teste&mes=2026-12")]
    [InlineData("/api/economia/metas?perfilId=perfil-teste")]
    public async Task Get_SemConnectionString_RetornaServiceUnavailable(string url)
    {
        await using var factory = new MimoApiFactory();
        using var client = await factory.VincularAsync();
        var response = await client.GetAsync(url);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/perfis")]
    [InlineData("POST", "/api/perfis")]
    [InlineData("PUT", "/api/perfis/abc/tema")]
    [InlineData("PUT", "/api/perfis/abc")]
    [InlineData("GET", "/api/cartoes?perfilId=a")]
    [InlineData("GET", "/api/cartoes/abc/faturas?perfilId=a&mes=2026-12")]
    [InlineData("POST", "/api/cartoes")]
    [InlineData("PUT", "/api/cartoes/abc?perfilId=a")]
    [InlineData("DELETE", "/api/cartoes/abc?perfilId=a")]
    [InlineData("GET", "/api/lancamentos?perfilId=a")]
    [InlineData("POST", "/api/lancamentos")]
    [InlineData("POST", "/api/compras-parceladas")]
    [InlineData("PUT", "/api/compras-parceladas/abc")]
    [InlineData("DELETE", "/api/compras-parceladas/abc?perfilId=a")]
    [InlineData("PUT", "/api/lancamentos/abc")]
    [InlineData("DELETE", "/api/lancamentos/abc?perfilId=a")]
    [InlineData("GET", "/api/resumo?perfilId=a&mes=2026-12")]
    [InlineData("GET", "/api/economia?perfilId=a&mes=2026-12")]
    [InlineData("POST", "/api/economia")]
    [InlineData("DELETE", "/api/economia?perfilId=a&mes=2026-12")]
    [InlineData("POST", "/api/economia/simular")]
    public async Task DadosPrivadosExigemSessaoAntesDeConsultarBanco(string metodo, string url)
    {
        await using var factory = new MimoApiFactory();
        using var client = factory.CreateClient();
        using var pedido = new HttpRequestMessage(new HttpMethod(metodo), url);
        var resposta = await client.SendAsync(pedido);
        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
        Assert.True(resposta.Headers.CacheControl?.NoStore);
    }

    [Fact]
    public async Task EncerrarSessaoRevogaToken()
    {
        await using var factory = new MimoApiFactory();
        using var client = await factory.VincularAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/perfis")).StatusCode);
    }

    [Fact]
    public async Task ConexaoLocalAutomaticaFicaDesabilitadaForaDeDevelopment()
    {
        await using var factory = new MimoApiFactory();
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync("/api/auth/local", null)).StatusCode);
    }

    [Fact]
    public async Task ConexaoLocalEmDevelopmentRetornaSessaoSemCodigo()
    {
        using var sessoes = new Sessoes();
        var configuracao = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Acesso:FamiliaId"] = Guid.NewGuid().ToString(),
            })
            .Build();
        var controller = new AuthController(configuracao, new TestHostEnvironment(), sessoes);
        var contexto = new DefaultHttpContext();
        contexto.Connection.RemoteIpAddress = IPAddress.Loopback;
        controller.ControllerContext = new ControllerContext { HttpContext = contexto };

        Assert.IsType<SignInResult>(controller.VincularLocal());
    }

    [Fact]
    public async Task LimitaTentativasDeVinculo()
    {
        await using var factory = new MimoApiFactory();
        using var client = factory.CreateClient();
        for (int i = 0; i < 6; i++)
        {
            var resposta = await client.PostAsJsonAsync("/api/auth/vincular", new { codigo = "invalido" });
            Assert.Equal(i < 5 ? HttpStatusCode.Unauthorized : HttpStatusCode.TooManyRequests, resposta.StatusCode);
        }
    }

    [Fact]
    public async Task RecusaPaginaMuitoGrandeEValorInvalido()
    {
        await using var factory = new MimoApiFactory();
        using var client = await factory.VincularAsync();
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.GetAsync("/api/lancamentos?perfilId=a&limite=101")).StatusCode);
        var resposta = await client.PostAsJsonAsync("/api/lancamentos",
            new { perfilId = "a", data = "2026-12-18", descricao = "A", valorCentavos = 0,
                categoriaId = "mercado", pagamentoId = "pix" });
        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
    }
}

internal sealed class TestHostEnvironment : IHostEnvironment
{
    public string EnvironmentName { get; set; } = Environments.Development;
    public string ApplicationName { get; set; } = "Mimo.Api.Tests";
    public string ContentRootPath { get; set; } = string.Empty;
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
}

internal sealed class MimoApiFactory : WebApplicationFactory<Program>
{
    public MimoApiFactory() => ClientOptions.BaseAddress = new Uri("https://localhost");

    private readonly string _codigo = Guid.NewGuid().ToString("N");
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureLogging(logging => logging.ClearProviders());
        builder.ConfigureServices(services =>
        {
            services.AddSingleton<ContadorConsultas>();
            services.AddControllers().AddApplicationPart(typeof(ConsultaTesteController).Assembly);
        });
        builder.ConfigureAppConfiguration((_, configuration) =>
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Mimo"] = string.Empty,
                ["Acesso:Codigo"] = _codigo,
                ["Acesso:FamiliaId"] = Guid.NewGuid().ToString(),
            }));
    }

    public async Task<HttpClient> VincularAsync()
    {
        var client = CreateClient();
        var resposta = await client.PostAsJsonAsync("/api/auth/vincular", new { codigo = _codigo });
        resposta.EnsureSuccessStatusCode();
        var token = await resposta.Content.ReadFromJsonAsync<Token>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token!.AccessToken);
        return client;
    }

    private sealed record Token(string AccessToken);
}
