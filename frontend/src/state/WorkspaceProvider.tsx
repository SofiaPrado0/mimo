import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react'
import { monthOf } from '@/domain/dates'
import { accountBalances, balances, monthlyEntries, type Filters } from '@/domain/ledger'
import type { Profile } from '@/domain/models'
import { formatCents, hideAmount } from '@/domain/money'
import type { SheetRoute, Tab } from '@/navigation/routes'
import { useToday } from './useToday'

interface Options {
  profile: Profile
  createProfile: () => void
}

function useWorkspaceState({ profile, createProfile }: Options) {
  const today = useToday()
  const [chosenMonth, setChosenMonth] = useState<string>()
  const month = chosenMonth ?? monthOf(today)
  const [tab, setTab] = useState<Tab>('home')
  const [sheet, open] = useState<SheetRoute | null>(null)
  const [hidden, setHidden] = useState(false)
  const [selectedCardId, selectCard] = useState<string>()
  const [filters, setFilters] = useState<Filters>({})
  const entries = useMemo(
    () => monthlyEntries(profile.transactions, month),
    [profile.transactions, month],
  )
  const current = useMemo(() => accountBalances(profile, today), [profile, today])
  const totals = useMemo(() => balances(entries), [entries])
  const card = profile.cards.find((item) => item.id === selectedCardId) ?? profile.cards[0]

  function close() {
    open(null)
  }

  function navigate(next: Tab, options: Filters = {}) {
    setFilters(options)
    setTab(next)
    close()
  }

  function changeMonth(next: string) {
    setChosenMonth(next === monthOf(today) ? undefined : next)
    setFilters({})
    close()
  }

  function showCard(id: string) {
    selectCard(id)
    navigate('cards')
  }

  return {
    profile,
    createProfile,
    today,
    month,
    tab,
    entries,
    totals,
    current,
    filters,
    card,
    sheet,
    hidden,
    money: hidden ? hideAmount : formatCents,
    toggleAmounts: () => setHidden(!hidden),
    setFilters,
    selectCard,
    showCard,
    navigate,
    changeMonth,
    open,
    close,
  }
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null)

export function WorkspaceProvider({ children, ...options }: PropsWithChildren<Options>) {
  const store = useWorkspaceState(options)
  return <WorkspaceContext.Provider value={store}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error('WorkspaceProvider ausente')
  return workspace
}
