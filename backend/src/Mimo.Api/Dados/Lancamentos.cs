namespace Mimo.Api.Dados;

public sealed partial class DadosUsuario
{
    private const string Inserir = """
        INSERT INTO mimo.lancamentos (
            id_usuario, id, data_lancamento, descricao, valor_centavos, tipo, id_categoria,
            forma_pagamento, id_conta, id_conta_destino, id_meta_contas
        ) VALUES (
            @usuario, @id, @data, @descricao, @valor, @tipo, @categoria, @forma, @conta, @destino, @meta
        )
        """;

    private const string Atualizar = """
        UPDATE mimo.lancamentos SET
            data_lancamento = @data, descricao = @descricao, valor_centavos = @valor,
            tipo = @tipo, id_categoria = @categoria, forma_pagamento = @forma,
            id_conta = @conta, id_conta_destino = @destino, id_meta_contas = @meta
        WHERE id_usuario = @usuario AND id = @id
        """;

    public Task SalvarLancamento(Lancamento item, string? id = null)
    {
        ConferirId(item.Id, id);
        return Executar(id is null ? Inserir : Atualizar,
            ("id", item.Id), ("data", item.DataLancamento), ("descricao", item.Descricao.Trim()),
            ("valor", item.ValorCentavos), ("tipo", item.Tipo), ("categoria", item.IdCategoria),
            ("forma", item.FormaPagamento), ("conta", item.IdConta), ("destino", item.IdContaDestino),
            ("meta", item.IdMetaContas));
    }

    public Task ExcluirLancamento(string id) =>
        Executar("DELETE FROM mimo.lancamentos WHERE id_usuario = @usuario AND id = @id", ("id", id));
}
