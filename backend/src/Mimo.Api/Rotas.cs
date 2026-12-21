using Mimo.Api.Dados;

namespace Mimo.Api;

public static class Rotas
{
    public static void MapUsuarios(this WebApplication app)
    {
        var usuarios = app.MapGroup("/usuarios");
        usuarios.MapGet("/", (Banco banco, CancellationToken ct) => banco.Listar(ct));
        usuarios.MapPost("/", (NovoUsuario dados, Banco banco, CancellationToken ct) => banco.Criar(dados, ct));

        var usuario = usuarios.MapGroup("/{usuario}");
        usuario.MapGet("/", (string usuario, Banco banco, CancellationToken ct) => banco.Consultar(usuario, ct));
        usuario.MapPut("/", (string usuario, EditarUsuario dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.Editar(dados)));

        usuario.MapPost("/cartoes", (string usuario, Cartao dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.SalvarCartao(dados)));
        usuario.MapPut("/cartoes/{id}", (string usuario, string id, Cartao dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.SalvarCartao(dados, id)));
        usuario.MapDelete("/cartoes/{id}", (string usuario, string id, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.ExcluirCartao(id)));

        usuario.MapPut("/metas/{mes}", (string usuario, string mes, Meta dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.SalvarMeta(mes, dados)));
        usuario.MapDelete("/metas/{mes}", (string usuario, string mes, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.ExcluirMeta(mes)));

        usuario.MapPost("/lancamentos", (string usuario, Lancamento dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.SalvarLancamento(dados)));
        usuario.MapPut("/lancamentos/{id}", (string usuario, string id, Lancamento dados, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.SalvarLancamento(dados, id)));
        usuario.MapDelete("/lancamentos/{id}", (string usuario, string id, Banco banco, HttpContext http) =>
            banco.Alterar(usuario, http, u => u.ExcluirLancamento(id)));
    }
}
