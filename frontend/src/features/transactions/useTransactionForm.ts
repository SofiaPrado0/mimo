import { useState } from 'react'
import { categories, type CategoryId } from '@/domain/categories'
import { defaultDay, monthOf } from '@/domain/dates'
import { movementType, validateEntry } from '@/domain/ledger'
import {
  createId,
  walletId,
  type MovementType,
  type PaymentMethod,
  type Transaction,
} from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import type { TransactionRoute } from '@/navigation/routes'
import { useUsers } from '@/state/UsersProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'

export function useTransactionForm(route: TransactionRoute) {
  const { profile, month, filters, tab, today, changeMonth, navigate, showCard, close, card } =
    useWorkspace()
  const { dispatch, saving } = useUsers()
  const { entry } = route
  const [id] = useState(() => entry?.id ?? createId())
  const [type, setType] = useState<MovementType>(
    entry ? movementType(entry) : (route.type ?? 'expense'),
  )
  const incoming = type === 'income'
  const transfer = type === 'transfer'
  const [description, setDescription] = useState(entry?.description ?? '')
  const [value, setValue] = useState(entry ? editableAmount(entry.amountCents) : '')
  const [date, setDate] = useState(entry?.date ?? filters.date ?? defaultDay(month, today))
  const [category, setCategory] = useState<CategoryId>(
    entry?.categoryId ?? (incoming ? 'salary' : (filters.category ?? 'food')),
  )
  const [account, setAccount] = useState(
    entry?.accountId ?? profile.cards.find((c) => c.id === route.paymentId)?.id ?? walletId,
  )
  const [method, setMethod] = useState<PaymentMethod | undefined>(
    entry
      ? entry.method
      : route.paymentId === 'cash' || route.paymentId === 'pix'
        ? route.paymentId
        : undefined,
  )
  const [destination, setDestination] = useState(entry?.destinationId ?? '')
  const [billId, setBillId] = useState(entry?.billPlanId)
  const [error, setError] = useState('')
  const planId = profile.plans[monthOf(date)]?.id
  const base = {
    id,
    date,
    accountId: account,
    amountCents: parseCents(value) ?? 0,
    description:
      description.trim() ||
      (transfer ? 'Transferência' : incoming ? categories[category].label : ''),
  }
  const draft: Transaction = transfer
    ? { ...base, destinationId: destination }
    : {
        ...base,
        categoryId: category,
        method,
        billPlanId: !incoming && planId === billId ? billId : undefined,
      }

  function switchType(next: MovementType) {
    if (next === type) return
    setType(next)
    setCategory(next === 'income' ? 'salary' : 'food')
    setBillId(undefined)
    setError('')
  }

  function changeAccount(next: string) {
    if (next === destination) setDestination(account)
    setAccount(next)
  }

  async function save() {
    const issue = validateEntry(draft, profile.cards)
    if (issue) return setError(issue)
    setError('')
    if (!(await dispatch({ type: 'saveTransaction', transaction: draft }))) return
    changeMonth(monthOf(date))
    if (tab === 'cards') {
      const selectedId = transfer && card?.id === destination ? destination : account
      if (selectedId !== walletId) showCard(selectedId)
      else if (transfer) showCard(destination)
      else navigate('home')
    } else if (tab === 'stats' && (incoming || transfer)) navigate('home')
    else if (tab === 'list' && filters.date === date) navigate('list', { date })
  }

  async function remove() {
    if (entry && (await dispatch({ type: 'removeTransaction', id: entry.id }))) close()
  }

  return {
    draft,
    type,
    transfer,
    incoming,
    description,
    setDescription,
    value,
    setValue,
    date,
    setDate,
    category,
    setCategory,
    account,
    changeAccount,
    method,
    setMethod,
    destination,
    setDestination,
    error,
    switchType,
    save,
    saving,
    remove,
    toggleBill: () => setBillId(billId === planId ? undefined : planId),
  }
}
