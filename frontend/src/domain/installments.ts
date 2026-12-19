import { monthOf, pad, shiftMonth } from './dates'
import type { Card, InstallmentPurchase, Transaction } from './models'

export function firstInvoiceDueDate(date: string, closingDay: number, dueDay: number) {
  if (
    !Number.isInteger(closingDay) ||
    closingDay < 1 ||
    closingDay > 28 ||
    !Number.isInteger(dueDay) ||
    dueDay < 1 ||
    dueDay > 28
  ) {
    throw new Error('Configure fechamento e vencimento do cartão entre os dias 1 e 28.')
  }
  const closeMonth = shiftMonth(monthOf(date), Number(date.slice(-2)) > closingDay ? 1 : 0)
  const dueMonth = shiftMonth(closeMonth, dueDay <= closingDay ? 1 : 0)
  return `${dueMonth}-${pad(dueDay)}`
}

export function createInstallments(purchase: InstallmentPurchase, card: Card): Transaction[] {
  const closingDay = card.closingDay
  const dueDay = card.dueDay
  if (card.type !== 'credit' || closingDay === undefined || dueDay === undefined) {
    throw new Error('Selecione um cartão de crédito com fatura configurada.')
  }
  if (
    !Number.isSafeInteger(purchase.totalCents) ||
    purchase.totalCents > 999_999_999 ||
    !Number.isInteger(purchase.count) ||
    purchase.totalCents < purchase.count ||
    purchase.count < 2 ||
    purchase.count > 120
  ) {
    throw new Error('Informe um total e uma quantidade de parcelas válidos.')
  }

  const dueDate = firstInvoiceDueDate(purchase.date, closingDay, dueDay)
  const baseCents = Math.floor(purchase.totalCents / purchase.count)
  const extraCents = purchase.totalCents % purchase.count
  const dueDates = Array.from({ length: purchase.count }, (_, index) => {
    const month = shiftMonth(monthOf(dueDate), index)
    return `${month}-${pad(dueDay)}`
  })
  if (Number(dueDates[dueDates.length - 1].slice(0, 4)) > 2199)
    throw new Error('As parcelas ultrapassam o período permitido.')
  return Array.from({ length: purchase.count }, (_, index) => {
    const number = index + 1
    const invoiceDueDate = dueDates[index]
    return {
      id: `${purchase.id}-${number}`,
      date: invoiceDueDate,
      description: purchase.description,
      categoryId: purchase.categoryId,
      paymentId: purchase.cardId,
      amountCents: baseCents + (index < extraCents ? 1 : 0),
      invoiceDueDate,
      installmentGroupId: purchase.id,
      installmentNumber: number,
      installmentCount: purchase.count,
      purchaseDate: purchase.date,
      purchaseTotalCents: purchase.totalCents,
    }
  })
}
