import type { CardStyleId } from './cardStyles'
import type { CategoryId } from './categories'

export type ThemeId = 'snoopy' | 'kitty' | 'happy' | 'spider'

export interface Card {
  id: string
  name: string
  styleId: CardStyleId
}

export interface Transaction {
  id: string
  date: string
  description: string
  categoryId: CategoryId
  paymentId: string
  amountCents: number
  billPlanId?: string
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
