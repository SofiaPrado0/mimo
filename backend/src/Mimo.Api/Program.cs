using System.Net;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Diagnostics;
using Mimo.Api.Cache;
using Mimo.Api.Database;
using Mimo.Api.Seguranca;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
if (builder.Environment.IsDevelopment() &&
    string.IsNullOrWhiteSpace(builder.Configuration["Acesso:FamiliaId"]))
{
    builder.Configuration["Acesso:FamiliaId"] = Acesso.FamiliaDesenvolvimento;
}
if (builder.Environment.IsDevelopment() && builder.Configuration["vincular"] is string id)
{
    if (!Guid.TryParse(id, out var familia) || familia == Guid.Empty || Console.IsOutputRedirected)
        throw new InvalidOperationException("Use --vincular com o UUID da família em um terminal interativo.");

    var codigo = RandomNumberGenerator.GetHexString(32);
    builder.Configuration["Acesso:FamiliaId"] = familia.ToString();
    builder.Configuration["Acesso:Codigo"] = codigo;
    Console.WriteLine($"Código privado para conectar o aparelho nesta execução: {codigo}");
}
builder.ConfigurarLimites();
builder.Services.ConfigurarAcesso();
builder.Services.AddSingleton<RevisaoConsultas>();
builder.Services.AddOutputCache(CacheConsultas.Configurar);
builder.Services.AddControllers();

var origens = builder.Configuration.GetSection("Cors:Origens").Get<string[]>() ?? [];
if (builder.Environment.IsDevelopment())
    origens = [.. origens, "http://localhost:8081", "http://127.0.0.1:8081",
        "http://localhost:8082", "http://127.0.0.1:8082",
        "http://localhost:8093", "http://127.0.0.1:8093"];

builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(origens)
    .WithHeaders("Authorization", "Content-Type")
    .WithMethods("GET", "POST", "PUT", "DELETE")));

var app = builder.Build();

app.UseExceptionHandler(handler => handler.Run(async http =>
{
    var erro = http.Features.Get<IExceptionHandlerFeature>()?.Error;
    var status = erro switch
    {
        PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } => 409,
        PostgresException { SqlState: PostgresErrorCodes.CheckViolation
            or PostgresErrorCodes.ForeignKeyViolation or PostgresErrorCodes.NotNullViolation } => 400,
        NpgsqlException or TimeoutException => 503,
        BadHttpRequestException bad => bad.StatusCode,
        _ => 500,
    };
    await Results.Problem(statusCode: status).ExecuteAsync(http);
}));

app.Use(async (http, next) =>
{
    http.Response.OnStarting(() =>
    {
        http.Response.Headers.CacheControl = "no-store";
        http.Response.Headers.XContentTypeOptions = "nosniff";
        return Task.CompletedTask;
    });

    var ip = http.Connection.RemoteIpAddress;
    if (!http.Request.IsHttps &&
        !(app.Environment.IsDevelopment() && ip is not null && IPAddress.IsLoopback(ip)))
    {
        http.Response.StatusCode = StatusCodes.Status400BadRequest;
        return;
    }
    if (http.Request.Query.Any(parametro => parametro.Value.Count != 1))
    {
        http.Response.StatusCode = StatusCodes.Status400BadRequest;
        return;
    }
    await next();
});

app.UseRouting();
app.UseCors();
app.UseRateLimiter();
app.UseRequestTimeouts();
app.UseAuthentication();
app.UseAuthorization();
app.UseOutputCache();

app.MapGet("/", () => Results.Ok(new { name = "Mimo API", status = "online" })).AllowAnonymous();
app.MapControllers();
if (app.Services.GetService<NpgsqlDataSource>() is { } banco)
{
    await SqlMigrations.ApplyAsync(banco, app.Logger);
}
app.Run();

public partial class Program { }
