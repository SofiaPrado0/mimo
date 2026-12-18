import type { MoneyFormatter } from '@/domain/money'
import { simulatePurchase, type Budget } from '@/domain/savings'

export function dailySummary(budget: Budget, money: MoneyFormatter) {
  if (budget.free < 0) return `Faltam ${money(-budget.free)} para a meta`
  if (budget.past) return `Saldo além da meta • ${money(budget.free)}`
  if (budget.future) return `${money(budget.perDay)} por dia no plano`
  return `${money(budget.todayLeft)} disponíveis hoje`
}

export function recommendation(budget: Budget, money: MoneyFormatter) {
  const { free, target, past, future, todayLeft, perDay, todaySpent, income } = budget
  if (!income) return 'Registre uma entrada para calcular o orçamento. Você já pode definir a meta.'
  if (free < 0) {
    const possible = free + target
    const next =
      possible > 0
        ? `Com os valores atuais, dá para guardar até ${money(possible)}.`
        : 'Confira as contas previstas e as saídas do mês.'
    return `Faltam ${money(-free)} para cobrir a meta e as contas. ${next}`
  }
  if (past) return `Depois da meta e das contas previstas, sobraram ${money(free)}.`
  if (future) return `Com os lançamentos previstos, a média será de ${money(perDay)} por dia.`
  if (todaySpent > perDay)
    return `Você passou da sugestão de hoje em ${money(todaySpent - perDay)}. A média será recalculada amanhã.`
  return `Você tem ${money(todayLeft)} para hoje e ${money(free)} livres até o fim do mês.`
}

export function purchaseFeedback(budget: Budget, value: number | null, money: MoneyFormatter) {
  if (!value) return 'Informe um valor válido, como 35,90.'
  const { remaining, aboveDaily } = simulatePurchase(budget, value)
  if (remaining < 0)
    return `Com a compra, faltariam ${money(-remaining)} para cobrir a meta e as contas.`
  if (aboveDaily > 0)
    return `Cabe no mês, mas passa da sugestão de hoje em ${money(aboveDaily)}. Sobrariam ${money(remaining)} no mês.`
  return `Cabe no plano! Você ainda teria ${money(remaining)} livres no mês, além da meta.`
}
