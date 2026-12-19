using System.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Cache;

namespace Mimo.Api.Tests;

public sealed class CacheTests
{
    [Fact]
    public async Task AgrupaLeiturasSeparaPerfilMesESessaoEInvalidaAoGravar()
    {
        await using var factory = new MimoApiFactory();
        using var client = await factory.VincularAsync();
        const string url = "/teste/cache?perfilId=ana&mes=2026-12";
        var leituras = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => client.GetStringAsync(url)));
        Assert.All(leituras, resultado => Assert.Equal("1", resultado));
        Assert.Equal("2", await client.GetStringAsync("/teste/cache?perfilId=ana&mes=2026-11"));
        Assert.Equal("3", await client.GetStringAsync("/teste/cache?perfilId=bia&mes=2026-12"));

        using var outro = await factory.VincularAsync();
        Assert.Equal("4", await outro.GetStringAsync(url));
        using var anonimo = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonimo.GetAsync(url)).StatusCode);
        Assert.Equal("1", await client.GetStringAsync(url));

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/teste/cache", null)).StatusCode);
        Assert.Equal("5", await client.GetStringAsync(url));
        Assert.Equal("6", await outro.GetStringAsync(url));
        await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task FalhasNaoEntramNoCache()
    {
        await using var factory = new MimoApiFactory();
        using var client = await factory.VincularAsync();
        Assert.Equal(HttpStatusCode.ServiceUnavailable,
            (await client.GetAsync("/teste/cache?falha=true")).StatusCode);
        Assert.Equal("2", await client.GetStringAsync("/teste/cache?falha=true"));
    }
}

public sealed class ContadorConsultas
{
    private int _valor;
    public int Proximo() => Interlocked.Increment(ref _valor);
}

// Registrado apenas pelo servidor de teste, sem depender de uma conexão PostgreSQL.
[ApiController]
[Route("teste/cache")]
public sealed class ConsultaTesteController(ContadorConsultas contador) : ControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = CacheConsultas.Privado)]
    public async Task<IActionResult> Listar([FromQuery] bool falha = false)
    {
        var numero = contador.Proximo();
        await Task.Delay(50, HttpContext.RequestAborted);
        return falha && numero == 1 ? StatusCode(503) : Ok(numero);
    }

    [HttpPost]
    [InvalidarConsultas]
    public IActionResult Salvar() => NoContent();
}
