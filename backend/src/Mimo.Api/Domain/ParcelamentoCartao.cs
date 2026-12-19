namespace Mimo.Api.Domain;

public static class ParcelamentoCartao
{
    public static DateOnly PrimeiroVencimento(
        DateOnly dataCompra,
        int diaFechamento,
        int diaVencimento
    )
    {
        if (diaFechamento is < 1 or > 28)
            throw new ArgumentOutOfRangeException(nameof(diaFechamento));
        if (diaVencimento is < 1 or > 28)
            throw new ArgumentOutOfRangeException(nameof(diaVencimento));

        var primeiroDiaDoMes = new DateOnly(dataCompra.Year, dataCompra.Month, 1);
        var mesFechamento = primeiroDiaDoMes.AddMonths(dataCompra.Day > diaFechamento ? 1 : 0);
        var mesVencimento = mesFechamento.AddMonths(diaVencimento <= diaFechamento ? 1 : 0);
        return new DateOnly(mesVencimento.Year, mesVencimento.Month, diaVencimento);
    }

    public static int[] DividirValor(int valorTotalCentavos, int quantidadeParcelas)
    {
        if (valorTotalCentavos < 1)
            throw new ArgumentOutOfRangeException(nameof(valorTotalCentavos));
        if (quantidadeParcelas < 1 || quantidadeParcelas > valorTotalCentavos)
            throw new ArgumentOutOfRangeException(nameof(quantidadeParcelas));

        var valorBase = valorTotalCentavos / quantidadeParcelas;
        var centavosExtras = valorTotalCentavos % quantidadeParcelas;
        return Enumerable.Range(0, quantidadeParcelas)
            .Select(indice => valorBase + (indice < centavosExtras ? 1 : 0))
            .ToArray();
    }
}
