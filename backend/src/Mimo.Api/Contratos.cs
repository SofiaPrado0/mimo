namespace Mimo.Api;

public record NovoUsuario(
    string Id, string Nome, string IdTema, int SaldoInicialCentavos = 0,
    Cartao[]? Cartoes = null, Lancamento[]? Lancamentos = null,
    Dictionary<string, Meta>? Metas = null);

public record EditarUsuario(string Nome, string IdTema, int SaldoInicialCentavos);

public record Cartao(string Id, string Nome, string IdEstampa, int SaldoInicialCentavos = 0);

public record Meta(string Id, string Nome, int MetaCentavos, long ReservaContasCentavos);

public record Lancamento(
    string Id, DateOnly DataLancamento, string Descricao, int ValorCentavos, string Tipo,
    string IdConta, string? IdContaDestino = null, string? IdCategoria = null,
    string? FormaPagamento = null, string? IdMetaContas = null);
