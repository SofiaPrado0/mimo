using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Mimo.Api.Seguranca;

namespace Mimo.Api.Controllers;

[ApiController]
[Route(Rotas.Auth)]
public sealed class AuthController(
    IConfiguration configuration,
    IHostEnvironment environment,
    Sessoes sessoes
) : ControllerBase
{
    public sealed record Vinculo([Required, StringLength(128)] string Codigo);

    [HttpPost("vincular")]
    [AllowAnonymous]
    [EnableRateLimiting("vinculo")]
    public IActionResult Vincular(Vinculo pedido)
    {
        var codigo = configuration["Acesso:Codigo"];
        if (string.IsNullOrWhiteSpace(codigo) || codigo.Length is < 32 or > 128 ||
            !Guid.TryParse(configuration["Acesso:FamiliaId"], out var familia) || familia == Guid.Empty)
            return Problem(statusCode: 503, title: "Vínculo ainda não configurado no servidor.");

        if (!CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(codigo), Encoding.UTF8.GetBytes(pedido.Codigo)))
            return Unauthorized();

        return SignIn(sessoes.Iniciar(familia), BearerTokenDefaults.AuthenticationScheme);
    }

    [HttpPost("local")]
    [AllowAnonymous]
    public IActionResult VincularLocal()
    {
        var ip = HttpContext.Connection.RemoteIpAddress;
        if (!environment.IsDevelopment() || ip is null || !IPAddress.IsLoopback(ip))
        {
            return NotFound();
        }

        if (!Guid.TryParse(configuration["Acesso:FamiliaId"], out var familia) || familia == Guid.Empty)
        {
            return Problem(statusCode: 503, title: "Identificador local da família inválido.");
        }

        return SignIn(sessoes.Iniciar(familia), BearerTokenDefaults.AuthenticationScheme);
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        sessoes.Encerrar(User);
        return NoContent();
    }
}
