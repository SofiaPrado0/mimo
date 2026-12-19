import { useState } from 'react'
import { categories, type CategoryId, type EntryType } from '@/domain/categories'
import { defaultDay, monthOf } from '@/domain/dates'
import { createId, type InstallmentPurchase, type Transaction } from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import type { TransactionRoute } from '@/navigation/routes'
import { useCategories } from '@/state/CategoriesProvider'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'

export function useTransactionForm(route: TransactionRoute) {
  const { profile, month, filters, tab, today, changeMonth, navigate, showCard, close } =
    useWorkspace()
  const { dispatch } = useFamily()
  const { labelFor } = useCategories()
  const { entry } = route
  const [description, setDescription] = useState(entry?.description ?? '')
  const [value, setValue] = useState(
    entry ? editableAmount(entry.purchaseTotalCents ?? entry.amountCents) : '',
  )
  const [date, setDate] = useState(
    entry?.purchaseDate ?? entry?.date ?? filters.date ?? defaultDay(month, today),
  )
  const [category, setCategory] = useState<CategoryId>(
    entry?.categoryId ?? (route.type === 'income' ? 'salary' : (filters.category ?? 'food')),
  )
  const incoming = categories[category].type === 'income'
  const [payment, setPaymentState] = useState(
    entry?.paymentId ?? (incoming ? 'pix' : (route.paymentId ?? 'pix')),
  )
  const [installmentCount, setInstallmentCount] = useState(
    String(entry?.installmentCount ?? 1),
  )
  const [billId, setBillId] = useState(entry?.billPlanId)
  const [error, setError] = useState('')
  const planId = profile.plans[monthOf(date)]?.id
  const card = profile.cards.find((item) => item.id === payment)
  const creditCard = !incoming && card?.type === 'credit'
  const installmentCountNumber = Number(installmentCount)
  const inInstallmentPurchase =
    Boolean(entry?.installmentGroupId) ||
    (creditCard && installmentCountNumber !== 1)
  const draft: Transaction = {
    id: entry?.id ?? 'draft',
    description: description.trim() || (incoming ? labelFor(category) : ''),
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

  function setPayment(next: string) {
    setPaymentState(next)
    if (profile.cards.find((item) => item.id === next)?.type !== 'credit')
      setInstallmentCount('1')
  }

  async function save() {
    if (!draft.amountCents) return setError('Digite um valor entre R$ 0,01 e R$ 9.999.999,99.')
    if (!draft.description) return setError('Preencha a descrição.')
    if (inInstallmentPurchase) {
      if (!creditCard || !card)
        return setError('Compras parceladas precisam de um cartão de crédito configurado.')
      if (
        !Number.isInteger(installmentCountNumber) ||
        installmentCountNumber < 2 ||
        installmentCountNumber > 120
      )
        return setError('Escolha entre 2 e 120 parcelas.')
      if (draft.amountCents < installmentCountNumber)
        return setError('Cada parcela precisa ter pelo menos R$ 0,01.')
      const purchase: InstallmentPurchase = {
        id: entry?.installmentGroupId ?? createId(),
        cardId: card.id,
        date,
        description: draft.description,
        categoryId: category,
        totalCents: draft.amountCents,
        count: installmentCountNumber,
      }
      const saved = await dispatch({ type: 'saveInstallmentPurchase', purchase })
      if (!saved) return
      changeMonth(monthOf(date))
      if (tab === 'cards') showCard(card.id)
      else if (tab === 'stats') navigate('home')
      return
    }
    const saved = await dispatch({
      type: 'saveTransaction',
      transaction: { ...draft, id: entry?.id ?? createId() },
    })
    if (!saved) return
    changeMonth(monthOf(date))
    if (tab === 'cards') {
      if (profile.cards.some((card) => card.id === payment)) {
        showCard(payment)
      } else navigate('home')
    } else if (tab === 'stats' && incoming) navigate('home')
    else if (tab === 'list' && filters.date === date) navigate('list', { date })
  }

  async function remove() {
    if (
      entry &&
      !(await dispatch(
        entry.installmentGroupId
          ? { type: 'removeInstallmentPurchase', id: entry.installmentGroupId }
          : { type: 'removeTransaction', id: entry.id },
      ))
    )
      return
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
    creditCard,
    installmentCount,
    setInstallmentCount,
    inInstallmentPurchase,
    error,
    switchType,
    save,
    remove,
    toggleBill: () => setBillId(billId === planId ? undefined : planId),
  }
}
