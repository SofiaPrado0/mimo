using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Caching.Memory;

namespace Mimo.Api.Seguranca;

public static class Acesso
{
    public const string Familia = "familia";
    public const string FamiliaDesenvolvimento = "7e4c561a-7b09-4c3a-a27a-3bd4068fe8d2";
    public static readonly TimeSpan Duracao = TimeSpan.FromMinutes(30);

    public static Guid FamiliaId(this ClaimsPrincipal usuario) =>
        Guid.Parse(usuario.FindFirstValue(Familia)!);

    public static string SessaoId(this ClaimsPrincipal usuario) =>
        usuario.FindFirstValue(ClaimTypes.NameIdentifier)!;

    public static void ConfigurarAcesso(this IServiceCollection services)
    {
        services.AddSingleton<Sessoes>();
        services.AddDataProtection().UseEphemeralDataProtectionProvider();
        services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme)
            .AddBearerToken(options => options.BearerTokenExpiration = Duracao);

        services.AddAuthorization(options =>
        {
            options.FallbackPolicy = options.DefaultPolicy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .RequireClaim(ClaimTypes.NameIdentifier)
                .RequireClaim(Familia)
                .RequireAssertion(context =>
                    context.Resource is HttpContext http &&
                    http.RequestServices.GetRequiredService<Sessoes>().Ativa(context.User))
                .Build();
        });
    }
}

public sealed class Sessoes : IDisposable
{
    private readonly MemoryCache _ativas = new(new MemoryCacheOptions { SizeLimit = 128 });

    public ClaimsPrincipal Iniciar(Guid familiaId)
    {
        var sessao = Guid.NewGuid().ToString("N");
        _ativas.Set(sessao, familiaId, new MemoryCacheEntryOptions()
            .SetSize(1).SetAbsoluteExpiration(Acesso.Duracao));

        var identidade = new ClaimsIdentity(BearerTokenDefaults.AuthenticationScheme);
        identidade.AddClaim(new Claim(ClaimTypes.NameIdentifier, sessao));
        identidade.AddClaim(new Claim(Acesso.Familia, familiaId.ToString("N")));
        return new ClaimsPrincipal(identidade);
    }

    public bool Ativa(ClaimsPrincipal usuario) =>
        _ativas.TryGetValue(usuario.SessaoId(), out Guid familia) && familia == usuario.FamiliaId();

    public void Encerrar(ClaimsPrincipal usuario) => _ativas.Remove(usuario.SessaoId());
    public void Dispose() => _ativas.Dispose();
}
