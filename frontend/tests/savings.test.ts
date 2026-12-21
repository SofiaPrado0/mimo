import assert from 'node:assert/strict'
import test from 'node:test'
import type { SavingsPlan, Transaction } from '@/domain/models'
import { calculateBudget, simulatePurchase, updateBillReserve } from '@/domain/savings'

const today = '2026-02-19'
const plan: SavingsPlan = { id: 'plan', name: 'Viagem', targetCents: 20000, billsCents: 10000 }
const salary: Transaction = {
  id: 'salary',
  date: '2026-02-03',
  description: 'Salário',
  amountCents: 100000,
  categoryId: 'salary',
  accountId: 'sem_cartao',
  method: 'pix',
}
const bill: Transaction = {
  id: 'bill',
  date: today,
  description: 'Luz',
  amountCents: 10000,
  categoryId: 'home',
  accountId: 'sem_cartao',
  method: 'pix',
  billPlanId: plan.id,
}
const coffee: Transaction = {
  id: 'cafe',
  date: today,
  description: 'Café',
  amountCents: 2000,
  categoryId: 'food',
  accountId: 'sem_cartao',
  method: 'cash',
}
const budget = (...items: Transaction[]) =>
  calculateBudget('2026-02', today, [salary, ...items], plan)

test('divide o valor livre pelos dias restantes incluindo hoje', () => {
  const result = budget()
  assert.equal(result.free, 70000)
  assert.equal(result.remaining, 10)
  assert.equal(result.todayLeft, 7000)
})

test('pagamentos previstos integrais ou parciais não descontam a mesma conta duas vezes', () => {
  const partial = budget({ ...bill, amountCents: 4000 })
  assert.equal(partial.pending, 6000)
  assert.equal(partial.free, 70000)
  assert.equal(budget(bill).todayLeft, 7000)
  assert.equal(budget(bill, coffee).todayLeft, 5000)
  assert.equal(budget(bill, coffee).free, 68000)
})

test('conta acima da previsão consome apenas o excedente na sugestão do dia', () => {
  const overshoot = budget({ ...bill, amountCents: 12000 })
  assert.equal(overshoot.todaySpent, 2000)
  assert.equal(overshoot.todayLeft, 5000)
  assert.equal(updateBillReserve(overshoot, 0), 10000)
  assert.equal(updateBillReserve(overshoot, 6000), 18000)
})

test('ignora receita futura no mês corrente e recalcula a sugestão no dia seguinte', () => {
  const pending = budget({ ...salary, id: 'second', date: '2026-02-28' })
  assert.equal(pending.waiting, 100000)
  assert.equal(pending.free, 70000)
  const tomorrow = calculateBudget('2026-02', '2026-02-20', [salary, coffee], plan)
  assert.equal(tomorrow.todayLeft, 7555)
  assert.equal(tomorrow.remaining, 9)
})

test('simulações informam déficit ou excesso diário sem alterar o orçamento', () => {
  const result = budget(bill, coffee)
  const snapshot = { ...result }
  assert.deepEqual(simulatePurchase(result, 6000), { remaining: 62000, aboveDaily: 1000 })
  assert.equal(simulatePurchase(result, 70000).remaining, -2000)
  assert.deepEqual(result, snapshot)
})

test('nunca sugere gastos negativos e não reutiliza a reserva de uma meta antiga', () => {
  assert.equal(budget({ ...bill, billPlanId: 'old' }).pending, 10000)
  const result = budget({ ...coffee, amountCents: 100000 })
  assert.equal(result.todayLeft, 0)
  assert.equal(result.free, -30000)
})

test('separa resultados passados, projeções e o último dia do mês', () => {
  const last = calculateBudget('2026-02', '2026-02-28', [salary], plan)
  const past = calculateBudget('2026-02', '2026-03-01', [salary], plan)
  const future = calculateBudget('2026-02', '2026-01-20', [salary], plan)
  assert.equal(last.remaining, 1)
  assert.equal(last.todayLeft, 70000)
  assert.equal(past.remaining, 0)
  assert.equal(past.perDay, 0)
  assert.equal(future.remaining, 28)
  assert.equal(future.perDay, 2500)
})
