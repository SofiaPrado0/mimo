using Microsoft.AspNetCore.Mvc;
using Mimo.Api.Seguranca;
using Npgsql;

namespace Mimo.Api.Controllers;

public abstract class DatabaseControllerBase(NpgsqlDataSource? banco) : ControllerBase
{
    protected NpgsqlDataSource? Banco { get; } = banco;
    protected Guid FamiliaId => User.FamiliaId();

    protected ObjectResult BancoNaoConfigurado() =>
        Problem(
            statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "Banco de dados não configurado",
            detail: "Configure a connection string 'Mimo' para usar este endpoint."
        );

    protected async Task<bool> PerfilExisteAsync(
        NpgsqlDataSource banco,
        string idPerfil,
        CancellationToken cancellationToken
    )
    {
        await using var comando = banco.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM mimo.perfis WHERE id = $1 AND id_familia = $2)"
        );
        comando.Parameters.AddWithValue(idPerfil);
        comando.Parameters.AddWithValue(FamiliaId);
        return (bool)(await comando.ExecuteScalarAsync(cancellationToken))!;
    }

    protected async Task<bool> TemaExisteAsync(
        NpgsqlDataSource banco,
        string idTema,
        CancellationToken cancellationToken
    )
    {
        await using var comando = banco.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM mimo.temas WHERE id = $1)"
        );
        comando.Parameters.AddWithValue(idTema);
        return (bool)(await comando.ExecuteScalarAsync(cancellationToken))!;
    }
}
