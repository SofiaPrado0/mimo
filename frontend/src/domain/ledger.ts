import { categories, categoriesFor, type CategoryId, type EntryType } from './categories'
import { monthOf } from './dates'
import type { Card, Transaction } from './models'
import { normalize } from './text'

export interface Filters {
  type?: EntryType
  category?: CategoryId
  paymentId?: string
  date?: string
  query?: string
}

export function isIncome(item: Transaction) {
  return categories[item.categoryId].type === 'income'
}

export function total(items: Transaction[]) {
  return items.reduce((sum, item) => sum + item.amountCents, 0)
}

export function monthlyEntries(transactions: Transaction[], month: string) {
  return transactions
    .filter((t) => monthOf(t.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function balances(items: Transaction[]) {
  const income = total(items.filter(isIncome))
  const expenses = total(items.filter((t) => !isIncome(t)))
  return { income, expenses, balance: income - expenses }
}

export function paymentName(paymentId: string, cards: Card[]) {
  if (paymentId === 'pix') return 'Pix'
  if (paymentId === 'cash') return 'Dinheiro'
  return cards.find((c) => c.id === paymentId)?.name ?? 'Sem cartão'
}

export function filterEntries(items: Transaction[], cards: Card[], filters: Filters) {
  const query = normalize(filters.query ?? '')
  return items.filter((item) => {
    const category = categories[item.categoryId]
    if (filters.type && category.type !== filters.type) return false
    if (filters.category && item.categoryId !== filters.category) return false
    if (filters.paymentId && item.paymentId !== filters.paymentId) return false
    if (filters.date && item.date !== filters.date) return false
    if (!query) return true
    return normalize(
      [item.description, category.label, paymentName(item.paymentId, cards)].join(' '),
    ).includes(query)
  })
}

export function categoryTotals(items: Transaction[]) {
  const amounts = categoriesFor('expense')
    .map((id) => ({
      id,
      amount: total(items.filter((t) => t.categoryId === id)),
    }))
    .filter((group) => group.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  const sum = amounts.reduce((acc, group) => acc + group.amount, 0)
  return amounts.map((group) => ({ ...group, share: group.amount / sum }))
}
