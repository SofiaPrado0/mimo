using System.Reflection;
using System.Text;
using Npgsql;

namespace Mimo.Api.Database;

public static class SqlMigrations
{
    private const string ResourcePrefix = "Mimo.Api.Database.Migrations.";
    private const long LockId = 4_832_190_276;

    public static async Task ApplyAsync(
        NpgsqlDataSource dataSource,
        ILogger logger,
        CancellationToken cancellationToken = default
    )
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using (var acquireLock = new NpgsqlCommand(
            "SELECT pg_advisory_lock($1)",
            connection
        ))
        {
            acquireLock.Parameters.AddWithValue(LockId);
            await acquireLock.ExecuteScalarAsync(cancellationToken);
        }

        try
        {
            await using (var createHistory = new NpgsqlCommand(
                """
                CREATE TABLE IF NOT EXISTS mimo.schema_migrations (
                    id text PRIMARY KEY,
                    applied_at timestamptz NOT NULL DEFAULT clock_timestamp()
                )
                """,
                connection
            ))
            {
                await createHistory.ExecuteNonQueryAsync(cancellationToken);
            }

            var migrations = Assembly.GetExecutingAssembly()
                .GetManifestResourceNames()
                .Where(name => name.StartsWith(ResourcePrefix, StringComparison.Ordinal))
                .Order(StringComparer.Ordinal)
                .ToArray();

            foreach (var resourceName in migrations)
            {
                var id = resourceName[ResourcePrefix.Length..];
                await using var check = new NpgsqlCommand(
                    "SELECT EXISTS (SELECT 1 FROM mimo.schema_migrations WHERE id = $1)",
                    connection
                );
                check.Parameters.AddWithValue(id);
                if ((bool)(await check.ExecuteScalarAsync(cancellationToken))!)
                {
                    continue;
                }

                await using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(resourceName)
                    ?? throw new InvalidOperationException($"Migration resource not found: {resourceName}.");
                using var reader = new StreamReader(stream, Encoding.UTF8);
                var sql = await reader.ReadToEndAsync(cancellationToken);

                await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
                await using (var apply = new NpgsqlCommand(sql, connection, transaction))
                {
                    await apply.ExecuteNonQueryAsync(cancellationToken);
                }
                await using (var record = new NpgsqlCommand(
                    "INSERT INTO mimo.schema_migrations (id) VALUES ($1)",
                    connection,
                    transaction
                ))
                {
                    record.Parameters.AddWithValue(id);
                    await record.ExecuteNonQueryAsync(cancellationToken);
                }
                await transaction.CommitAsync(cancellationToken);
                logger.LogInformation("Applied database migration {MigrationId}", id);
            }
        }
        finally
        {
            await using var releaseLock = new NpgsqlCommand(
                "SELECT pg_advisory_unlock($1)",
                connection
            );
            releaseLock.Parameters.AddWithValue(LockId);
            await releaseLock.ExecuteNonQueryAsync(CancellationToken.None);
        }
    }
}
