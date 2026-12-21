import { daysInMonth, monthOf } from './dates'
import { isExpense, isIncome, total } from './ledger'
import type { SavingsPlan, Transaction } from './models'

export function calculateBudget(
  month: string,
  today: string,
  entries: Transaction[],
  plan?: SavingsPlan,
) {
  const currentMonth = monthOf(today)
  const past = month < currentMonth
  const future = month > currentMonth
  const relevant = entries.filter((t) => monthOf(t.date) === month)
  const deposits = relevant.filter(isIncome)
  const income = total(deposits.filter((item) => future || item.date <= today))
  const waiting = total(deposits) - income
  const expenses = relevant.filter(isExpense)
  const spent = total(expenses)
  const target = plan?.targetCents ?? 0
  const allocated = plan?.billsCents ?? 0
  const bills = plan ? expenses.filter((t) => t.billPlanId === plan.id) : []
  const paid = total(bills)
  const pending = Math.max(0, allocated - paid)
  const available = income - target - pending
  const free = available - spent
  const paidBeforeToday = total(bills.filter((t) => t.date < today))
  const reservedToday = Math.max(0, allocated - paidBeforeToday)
  const coveredToday = Math.min(reservedToday, total(bills.filter((t) => t.date === today)))
  const todaySpent = total(expenses.filter((t) => t.date === today)) - coveredToday
  const firstDay = future ? 1 : Number(today.slice(-2))
  const remaining = past ? 0 : daysInMonth(month) - firstDay + 1
  const openingBalance = Math.max(0, free + todaySpent)
  const perDay = remaining ? Math.floor(openingBalance / remaining) : 0
  const todayLeft = Math.max(0, perDay - todaySpent)
  const usage = available > 0 ? Math.min(1, spent / available) : spent ? 1 : 0
  return {
    past,
    future,
    income,
    waiting,
    spent,
    target,
    paid,
    allocated,
    pending,
    available,
    free,
    remaining,
    perDay,
    todaySpent,
    todayLeft,
    usage,
  }
}

export type Budget = ReturnType<typeof calculateBudget>

export function updateBillReserve(budget: Budget, pending: number) {
  return pending === budget.pending ? budget.allocated : budget.paid + pending
}

export function simulatePurchase(budget: Budget, purchaseCents: number) {
  const remaining = budget.free - purchaseCents
  const aboveDaily = budget.future ? 0 : Math.max(0, purchaseCents - budget.todayLeft)
  return { remaining, aboveDaily }
}
