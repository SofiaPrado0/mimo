import type { Card, Family, Ledger, Profile, SavingsPlan, ThemeId, Transaction } from './models'

export const initialFamily: Family = { activeId: null, profiles: [] }

export type FamilyAction =
  | { type: 'addProfile'; profile: Profile }
  | { type: 'selectProfile'; id: string }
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

type ProfileAction = Exclude<FamilyAction, { type: 'selectProfile' | 'addProfile' }>

function updateProfile(profile: Profile, action: ProfileAction): Profile {
  switch (action.type) {
    case 'renameProfile':
      return { ...profile, name: action.name }
    case 'changeTheme':
      return { ...profile, themeId: action.themeId }
    case 'saveCard':
      return { ...profile, cards: upsert(profile.cards, action.card) }
    case 'removeCard':
      return {
        ...profile,
        cards: profile.cards.filter((card) => card.id !== action.id),
        transactions: profile.transactions.map((t) =>
          t.paymentId === action.id ? { ...t, paymentId: 'none' } : t,
        ),
      }
    case 'saveTransaction':
      return { ...profile, transactions: upsert(profile.transactions, action.transaction) }
    case 'removeTransaction':
      return { ...profile, transactions: profile.transactions.filter((t) => t.id !== action.id) }
    case 'setPlan': {
      const plans = { ...profile.plans }
      if (action.plan) plans[action.month] = action.plan
      else delete plans[action.month]
      return { ...profile, plans }
    }
    case 'replaceLedger':
      return { ...profile, ...action.ledger }
  }
}

export function familyReducer(family: Family, action: FamilyAction): Family {
  if (action.type === 'addProfile')
    return { activeId: action.profile.id, profiles: [...family.profiles, action.profile] }
  if (action.type === 'selectProfile') {
    if (!family.profiles.some((p) => p.id === action.id)) return family
    return { ...family, activeId: action.id }
  }
  return {
    ...family,
    profiles: family.profiles.map((p) => (p.id === family.activeId ? updateProfile(p, action) : p)),
  }
}
