using Mimo.Api.Domain;

namespace Mimo.Api.Tests;

public sealed class ParcelamentoCartaoTests
{
    [Theory]
    [InlineData("2026-12-18", 20, 28, "2026-12-28")]
    [InlineData("2026-12-21", 20, 5, "2027-02-05")]
    [InlineData("2026-12-18", 20, 5, "2027-01-05")]
    [InlineData("2026-12-20", 20, 5, "2027-01-05")]
    public void CalculaPrimeiroVencimentoPelaDataDeFechamento(
        string compra,
        int fechamento,
        int vencimento,
        string esperado
    )
    {
        var data = DateOnly.Parse(compra);
        var resultado = ParcelamentoCartao.PrimeiroVencimento(data, fechamento, vencimento);
        Assert.Equal(DateOnly.Parse(esperado), resultado);
    }

    [Fact]
    public void DistribuiCentavosExtrasNasPrimeirasParcelasSemAlterarOTotal()
    {
        var parcelas = ParcelamentoCartao.DividirValor(10001, 3);

        Assert.Equal(new[] { 3334, 3334, 3333 }, parcelas);
        Assert.Equal(10001, parcelas.Sum());
    }

    [Fact]
    public void RejeitaParcelasSemValorPositivo()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => ParcelamentoCartao.DividirValor(1, 2));
    }
}
