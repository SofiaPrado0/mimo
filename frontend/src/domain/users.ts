import { removalError, validateEntry } from './ledger'
import { walletId } from './models'
import type { Card, UsersState, Ledger, Profile, SavingsPlan, ThemeId, Transaction } from './models'

export const initialUsers: UsersState = { activeId: null, profiles: [] }

export type UserAction =
  | { type: 'addProfile'; profile: Profile }
  | { type: 'selectProfile'; id: string }
  | { type: 'setOpening'; openingCents: number }
  | { type: 'renameProfile'; name: string }
  | { type: 'changeTheme'; themeId: ThemeId }
  | { type: 'saveCard'; card: Card }
  | { type: 'removeCard'; id: string }
  | { type: 'saveTransaction'; transaction: Transaction }
  | { type: 'removeTransaction'; id: string }
  | { type: 'setPlan'; month: string; plan?: SavingsPlan }
  | { type: 'replaceLedger'; ledger: Ledger }

function upsert<T extends { id: string }>(items: T[], entry: T) {
  if (items.some((item) => item.id === entry.id))
    return items.map((item) => (item.id === entry.id ? entry : item))
  return [entry, ...items]
}

type ProfileAction = Exclude<UserAction, { type: 'selectProfile' | 'addProfile' }>

function updateProfile(profile: Profile, action: ProfileAction): Profile {
  switch (action.type) {
    case 'setOpening':
      return { ...profile, openingCents: action.openingCents }
    case 'renameProfile':
      return { ...profile, name: action.name }
    case 'changeTheme':
      return { ...profile, themeId: action.themeId }
    case 'saveCard':
      return { ...profile, cards: upsert(profile.cards, action.card) }
    case 'removeCard': {
      const error = removalError(profile, action.id)
      if (error) throw new Error(error)
      return {
        ...profile,
        cards: profile.cards.filter((card) => card.id !== action.id),
        transactions: profile.transactions.map((t) =>
          t.accountId === action.id ? { ...t, accountId: walletId } : t,
        ),
      }
    }
    case 'saveTransaction': {
      const error = validateEntry(action.transaction, profile.cards)
      if (error) throw new Error(error)
      return { ...profile, transactions: upsert(profile.transactions, action.transaction) }
    }
    case 'removeTransaction':
      return { ...profile, transactions: profile.transactions.filter((t) => t.id !== action.id) }
    case 'setPlan': {
      const plans = { ...profile.plans }
      if (action.plan) plans[action.month] = action.plan
      else delete plans[action.month]
      const transactions = profile.transactions.map((t) =>
        t.billPlanId &&
        t.billPlanId === profile.plans[action.month]?.id &&
        t.billPlanId !== action.plan?.id
          ? { ...t, billPlanId: undefined }
          : t,
      )
      return { ...profile, plans, transactions }
    }
    case 'replaceLedger':
      return { ...profile, ...action.ledger }
  }
}

export function usersReducer(users: UsersState, action: UserAction): UsersState {
  if (action.type === 'addProfile')
    return { activeId: action.profile.id, profiles: [...users.profiles, action.profile] }
  if (action.type === 'selectProfile') {
    if (!users.profiles.some((p) => p.id === action.id)) return users
    return { ...users, activeId: action.id }
  }
  return {
    ...users,
    profiles: users.profiles.map((p) => (p.id === users.activeId ? updateProfile(p, action) : p)),
  }
}
