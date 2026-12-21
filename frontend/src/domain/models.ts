import type { CardStyleId } from './cardStyles'
import type { CategoryId, EntryType } from './categories'

export type ThemeId = 'snoopy' | 'kitty' | 'happy' | 'spider' | 'talitah'
export type PaymentMethod = 'pix' | 'cash'
export type MovementType = EntryType | 'transfer'
export const walletId = 'sem_cartao'

export interface Card {
  id: string
  name: string
  styleId: CardStyleId
  openingCents: number
}

interface Movement {
  id: string
  date: string
  description: string
  accountId: string
  amountCents: number
}

export type Transaction = Movement &
  (
    | { categoryId: CategoryId; method?: PaymentMethod; billPlanId?: string; destinationId?: never }
    | { categoryId?: never; method?: never; billPlanId?: never; destinationId: string }
  )

export interface SavingsPlan {
  id: string
  name: string
  targetCents: number
  billsCents: number
}

export interface Ledger {
  openingCents: number
  transactions: Transaction[]
  cards: Card[]
  plans: Partial<Record<string, SavingsPlan>>
}

export interface Profile extends Ledger {
  id: string
  name: string
  themeId: ThemeId
  version?: number
}

export interface UsersState {
  profiles: Profile[]
  activeId: string | null
}

export function createId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
}

export function emptyLedger(): Ledger {
  return { openingCents: 0, transactions: [], cards: [], plans: {} }
}
