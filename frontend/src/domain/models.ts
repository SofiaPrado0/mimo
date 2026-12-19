import type { CardStyleId } from './cardStyles'
import type { CategoryId } from './categories'

export type ThemeId = 'snoopy' | 'kitty' | 'happy' | 'spider'
export type CardType = 'credit' | 'debit'

export interface Card {
  id: string
  name: string
  styleId: CardStyleId
  type?: CardType
  closingDay?: number
  dueDay?: number
}

export interface Transaction {
  id: string
  date: string
  description: string
  categoryId: CategoryId
  paymentId: string
  amountCents: number
  billPlanId?: string
  invoiceDueDate?: string
  installmentGroupId?: string
  installmentNumber?: number
  installmentCount?: number
  purchaseDate?: string
  purchaseTotalCents?: number
}

export interface InstallmentPurchase {
  id: string
  cardId: string
  date: string
  description: string
  categoryId: CategoryId
  totalCents: number
  count: number
}

export interface SavingsPlan {
  id: string
  name: string
  targetCents: number
  billsCents: number
}

export interface Ledger {
  transactions: Transaction[]
  cards: Card[]
  plans: Partial<Record<string, SavingsPlan>>
}

export interface Profile extends Ledger {
  id: string
  name: string
  themeId: ThemeId
}

export interface Family {
  profiles: Profile[]
  activeId: string | null
}

export function createId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
}

export function emptyLedger(): Ledger {
  return { transactions: [], cards: [], plans: {} }
}
