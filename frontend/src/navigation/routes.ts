import type { EntryType } from '@/domain/categories'
import type { Card, Transaction } from '@/domain/models'

export type Tab = 'home' | 'cards' | 'list' | 'stats'

export type TransactionRoute = {
  name: 'transaction'
  entry?: Transaction
  type?: EntryType
  paymentId?: string
}

export type SheetRoute =
  | TransactionRoute
  | { name: 'profiles' }
  | { name: 'theme' }
  | { name: 'calendar' }
  | { name: 'card'; card?: Card }
  | { name: 'savings' }
