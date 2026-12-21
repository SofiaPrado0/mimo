import type { Card, Transaction, MovementType } from '@/domain/models'

export type Tab = 'home' | 'cards' | 'list' | 'stats'

export type TransactionRoute = {
  name: 'transaction'
  entry?: Transaction
  type?: MovementType
  paymentId?: string
}

export type SheetRoute =
  | TransactionRoute
  | { name: 'balances' }
  | { name: 'profiles' }
  | { name: 'theme' }
  | { name: 'calendar' }
  | { name: 'card'; card?: Card }
  | { name: 'savings' }
