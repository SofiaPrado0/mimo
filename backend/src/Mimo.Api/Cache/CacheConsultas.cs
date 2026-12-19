using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.AspNetCore.OutputCaching;
using Mimo.Api.Seguranca;

namespace Mimo.Api.Cache;

// Uma instância da API atende uma conta familiar. A revisão evita que uma leitura
// iniciada antes de uma gravação volte a servir dados antigos depois do commit.
public sealed class RevisaoConsultas
{
    private long _valor;
    public long Atual => Interlocked.Read(ref _valor);
    public void Avancar() => Interlocked.Increment(ref _valor);
}

[AttributeUsage(AttributeTargets.Method)]
public sealed class InvalidarConsultasAttribute : ActionFilterAttribute
{
    public override void OnActionExecuted(ActionExecutedContext context)
    {
        if (context.Exception is null && context.Result is IStatusCodeActionResult
            { StatusCode: >= 200 and < 300 })
        {
            context.HttpContext.RequestServices.GetRequiredService<RevisaoConsultas>().Avancar();
        }
    }
}

public sealed class CacheConsultas(bool catalogo) : IOutputCachePolicy
{
    public const string Catalogo = "catalogo";
    public const string Privado = "privado";

    public static void Configurar(OutputCacheOptions options)
    {
        options.SizeLimit = 16 * 1024 * 1024;
        options.MaximumBodySize = 256 * 1024;
        options.UseCaseSensitivePaths = true;
        options.AddPolicy(Catalogo, new CacheConsultas(true));
        options.AddPolicy(Privado, new CacheConsultas(false));
    }

    public ValueTask CacheRequestAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var http = context.HttpContext;
        if (!HttpMethods.IsGet(http.Request.Method) || (!catalogo && http.User.Identity?.IsAuthenticated != true))
            return ValueTask.CompletedTask;

        var regras = context.CacheVaryByRules;

        regras.HeaderNames = new[] { "Origin", "Accept" };
        if (!catalogo)
        {
            regras.QueryKeys = "*";
            regras.VaryByValues["familia"] = http.User.FamiliaId().ToString("N");
            regras.VaryByValues["sessao"] = http.User.SessaoId();
            var revisao = http.RequestServices.GetRequiredService<RevisaoConsultas>();
            regras.VaryByValues["revisao"] = revisao.Atual.ToString();
            regras.VaryByValues["dia"] = DateTime.Today.ToString("yyyyMMdd");
        }

        context.EnableOutputCaching = true;
        context.AllowCacheLookup = true;
        context.AllowCacheStorage = true;
        context.AllowLocking = true;
        context.ResponseExpirationTimeSpan = catalogo ? TimeSpan.FromMinutes(10) : TimeSpan.FromSeconds(20);
        return ValueTask.CompletedTask;
    }

    public ValueTask ServeFromCacheAsync(OutputCacheContext context, CancellationToken cancellationToken)
        => ValueTask.CompletedTask;

    public ValueTask ServeResponseAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var response = context.HttpContext.Response;
        if (response.StatusCode != StatusCodes.Status200OK || response.Headers.ContainsKey("Set-Cookie"))
            context.AllowCacheStorage = false;
        return ValueTask.CompletedTask;
    }
}
