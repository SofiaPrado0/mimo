import { categories, categoriesFor, type CategoryId } from './categories'
import { monthOf } from './dates'
import { walletId, type Card, type Ledger, type MovementType, type Transaction } from './models'
import { maxAmountCents } from './money'
import { normalize } from './text'

export interface Filters {
  type?: MovementType
  category?: CategoryId
  paymentId?: string
  date?: string
  query?: string
}

export function movementType(item: Transaction): MovementType {
  return item.categoryId === undefined ? 'transfer' : categories[item.categoryId].type
}

export function isIncome(item: Transaction) {
  return movementType(item) === 'income'
}

export function isExpense(item: Transaction) {
  return movementType(item) === 'expense'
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
  const expenses = total(items.filter(isExpense))
  return { income, expenses, balance: income - expenses }
}

export function accountBalances(ledger: Ledger, through: string) {
  const accounts = new Map([[walletId, ledger.openingCents]])
  for (const card of ledger.cards) accounts.set(card.id, card.openingCents)
  function apply(id: string, delta: number) {
    const value = accounts.get(id)
    if (value === undefined) throw new Error('Conta indisponível para este usuário.')
    accounts.set(id, value + delta)
  }
  for (const item of ledger.transactions) {
    if (item.date > through) continue
    apply(item.accountId, isIncome(item) ? item.amountCents : -item.amountCents)
    if (item.destinationId) apply(item.destinationId, item.amountCents)
  }
  const balance = Array.from(accounts.values()).reduce((sum, amount) => sum + amount, 0)
  return { accounts, balance }
}

export function validateEntry(item: Transaction, cards: Card[]) {
  const exists = (id: string) => id === walletId || cards.some((c) => c.id === id)
  if (
    !Number.isInteger(item.amountCents) ||
    item.amountCents < 1 ||
    item.amountCents > maxAmountCents
  )
    return 'Digite um valor entre R$ 0,01 e R$ 9.999.999,99.'
  if (!item.description.trim()) return 'Preencha a descrição.'
  if (!exists(item.accountId)) return 'Escolha uma conta deste usuário.'
  if (item.categoryId === undefined) {
    if (!exists(item.destinationId)) return 'Escolha um destino deste usuário.'
    if (item.destinationId === item.accountId) return 'Escolha uma origem e um destino diferentes.'
  }
  return ''
}

export function involves(item: Transaction, accountId: string) {
  return item.accountId === accountId || item.destinationId === accountId
}

export function removalError(ledger: Ledger, id: string) {
  if (ledger.transactions.some((t) => t.destinationId && involves(t, id)))
    return 'Este cartão participa de transferências. Confira a origem e o destino delas antes de removê-lo.'
  if (ledger.cards.find((card) => card.id === id)?.openingCents)
    return 'Zere e salve o saldo inicial antes de remover o cartão.'
  return ''
}

export function accountName(id: string, cards: Card[]) {
  return cards.find((c) => c.id === id)?.name ?? 'Sem cartão'
}

export function paymentLabel(item: Transaction, cards: Card[]) {
  const account = accountName(item.accountId, cards)
  if (item.destinationId) return account + ' → ' + accountName(item.destinationId, cards)
  if (!item.method) return account
  const method = item.method === 'pix' ? 'Pix' : 'Dinheiro'
  return item.accountId === walletId ? method : method + ' · ' + account
}

export function filterEntries(items: Transaction[], cards: Card[], filters: Filters) {
  const query = normalize(filters.query ?? '')
  return items.filter((item) => {
    if (filters.type && movementType(item) !== filters.type) return false
    if (filters.category && item.categoryId !== filters.category) return false
    if (
      filters.paymentId &&
      !involves(item, filters.paymentId) &&
      item.method !== filters.paymentId
    )
      return false
    if (filters.date && item.date !== filters.date) return false
    if (!query) return true
    const category = item.categoryId ? categories[item.categoryId].label : 'Transferência'
    return normalize([item.description, category, paymentLabel(item, cards)].join(' ')).includes(
      query,
    )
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
