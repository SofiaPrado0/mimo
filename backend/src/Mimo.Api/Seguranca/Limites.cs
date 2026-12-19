using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.Timeouts;
using Npgsql;

namespace Mimo.Api.Seguranca;

public static class Limites
{
    public static void ConfigurarLimites(this WebApplicationBuilder builder)
    {
        builder.WebHost.ConfigureKestrel(server =>
        {
            server.AddServerHeader = false;
            server.Limits.MaxRequestBodySize = 32 * 1024;
        });

        builder.Services.AddRequestTimeouts(options =>
            options.DefaultPolicy = new RequestTimeoutPolicy { Timeout = TimeSpan.FromSeconds(12) });

        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
                PartitionedRateLimiter.Create<HttpContext, string>(_ =>
                    RateLimitPartition.GetConcurrencyLimiter("api", _ =>
                        new ConcurrencyLimiterOptions { PermitLimit = 24, QueueLimit = 0 })),
                PartitionedRateLimiter.Create<HttpContext, string>(http => PorIp(http, 120)));
            options.AddPolicy("vinculo", http => PorIp(http, 5));
        });

        var conexao = builder.Configuration.GetConnectionString("Mimo");
        if (!string.IsNullOrWhiteSpace(conexao))
        {
            var opcoes = new NpgsqlConnectionStringBuilder(conexao)
            {
                Pooling = true,
                MaxPoolSize = 16,
                Timeout = 3,
                CommandTimeout = 6,
                IncludeErrorDetail = false,
                LogParameters = false,
            };
            builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(opcoes.ConnectionString));
        }
    }

    private static RateLimitPartition<string> PorIp(HttpContext http, int limite) =>
        RateLimitPartition.GetFixedWindowLimiter(
            http.Connection.RemoteIpAddress?.ToString() ?? "local",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = limite,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            });
}
