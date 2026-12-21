import {
  walletId,
  type Card,
  type Profile,
  type Transaction,
  type UsersState,
} from '@/domain/models'
import { monthOf } from '@/domain/dates'
import type { CategoryId } from '@/domain/categories'

type LegacyTransaction = Pick<
  Transaction,
  'id' | 'description' | 'date' | 'amountCents' | 'billPlanId'
> & {
  categoryId: CategoryId
  paymentId: string
}
type LegacyProfile = Omit<Profile, 'cards' | 'transactions' | 'openingCents'> & {
  cards: Omit<Card, 'openingCents'>[]
  transactions: LegacyTransaction[]
}

export function migrateLocal(raw: string): UsersState {
  const saved: { activeId: string; profiles: LegacyProfile[] } = JSON.parse(raw)
  return {
    activeId: saved.activeId,
    profiles: saved.profiles.map((profile) => ({
      ...profile,
      openingCents: 0,
      cards: profile.cards.map((card) => ({ ...card, openingCents: 0 })),
      transactions: profile.transactions.map(
        ({ paymentId, id, description, date, amountCents, categoryId, billPlanId }) => ({
          id,
          date,
          description,
          amountCents,
          categoryId,
          accountId: profile.cards.some((card) => card.id === paymentId) ? paymentId : walletId,
          method: paymentId === 'pix' || paymentId === 'cash' ? paymentId : undefined,
          billPlanId: profile.plans[monthOf(date)]?.id === billPlanId ? billPlanId : undefined,
        }),
      ),
    })),
  }
}
