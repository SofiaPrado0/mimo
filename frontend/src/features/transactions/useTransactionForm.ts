import { useState } from 'react'
import { categories, type CategoryId, type EntryType } from '@/domain/categories'
import { defaultDay, monthOf } from '@/domain/dates'
import { createId, type Transaction } from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import type { TransactionRoute } from '@/navigation/routes'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'

export function useTransactionForm(route: TransactionRoute) {
  const { profile, month, filters, tab, today, changeMonth, navigate, showCard, close } =
    useWorkspace()
  const { dispatch } = useFamily()
  const { entry } = route
  const [description, setDescription] = useState(entry?.description ?? '')
  const [value, setValue] = useState(entry ? editableAmount(entry.amountCents) : '')
  const [date, setDate] = useState(entry?.date ?? filters.date ?? defaultDay(month, today))
  const [category, setCategory] = useState<CategoryId>(
    entry?.categoryId ?? (route.type === 'income' ? 'salary' : (filters.category ?? 'food')),
  )
  const incoming = categories[category].type === 'income'
  const [payment, setPayment] = useState(
    entry?.paymentId ?? (incoming ? 'pix' : (route.paymentId ?? 'pix')),
  )
  const [billId, setBillId] = useState(entry?.billPlanId)
  const [error, setError] = useState('')
  const planId = profile.plans[monthOf(date)]?.id
  const draft: Transaction = {
    id: entry?.id ?? 'draft',
    description: description.trim() || (incoming ? categories[category].label : ''),
    amountCents: parseCents(value) ?? 0,
    date,
    categoryId: category,
    paymentId: payment,
    billPlanId: !incoming && planId === billId ? billId : undefined,
  }

  function switchType(next: EntryType) {
    if (next === categories[category].type) return
    setCategory(next === 'income' ? 'salary' : 'food')
    setPayment(next === 'income' ? 'pix' : (route.paymentId ?? 'pix'))
    setBillId(undefined)
    setError('')
  }

  function save() {
    if (!draft.amountCents) return setError('Digite um valor entre R$ 0,01 e R$ 9.999.999,99.')
    if (!draft.description) return setError('Preencha a descrição.')
    dispatch({ type: 'saveTransaction', transaction: { ...draft, id: entry?.id ?? createId() } })
    changeMonth(monthOf(date))
    if (tab === 'cards') {
      if (profile.cards.some((card) => card.id === payment)) {
        showCard(payment)
      } else navigate('home')
    } else if (tab === 'stats' && incoming) navigate('home')
    else if (tab === 'list' && filters.date === date) navigate('list', { date })
  }

  function remove() {
    if (entry) dispatch({ type: 'removeTransaction', id: entry.id })
    close()
  }

  return {
    draft,
    incoming,
    description,
    setDescription,
    value,
    setValue,
    date,
    setDate,
    category,
    setCategory,
    payment,
    setPayment,
    error,
    switchType,
    save,
    remove,
    toggleBill: () => setBillId(billId === planId ? undefined : planId),
  }
}
