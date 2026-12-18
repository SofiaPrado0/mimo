import assert from 'node:assert/strict'
import test from 'node:test'
import { mockLedger } from '@/data/mockLedger'
import { styleIds } from '@/domain/cardStyles'
import { categoriesFor } from '@/domain/categories'
import {
  calendarCells,
  daysInMonth,
  defaultDay,
  localDate,
  shiftMonth,
  shortDay,
} from '@/domain/dates'
import { balances, categoryTotals, filterEntries, monthlyEntries, total } from '@/domain/ledger'
import { editableAmount, formatCents, parseCents } from '@/domain/money'
import { isNameTaken } from '@/domain/text'

test('converte valores brasileiros em centavos sem perder precisão', () => {
  for (const [text, expected] of [
    ['1.234,56', 123456],
    ['R$ 10,9', 1090],
    ['0.07', 7],
    ['9.999.999,99', 999999999],
    ['3.000', 300000],
  ] as const) {
    assert.equal(parseCents(text), expected)
    assert.equal(parseCents(editableAmount(expected)), expected)
  }
  assert.equal(formatCents(-105001), '-R$ 1.050,01')
})

test('rejeita números inválidos e valores acima do limite do formulário', () => {
  for (const invalid of ['1,2,3', '-1,20', '-50', '1,999', 'texto', '10000000', ''])
    assert.equal(parseCents(invalid), null)
})

test('usa dias locais e considera anos bissextos e viradas de ano', () => {
  assert.equal(localDate(new Date(2025, 0, 1, 0, 10)), '2025-01-01')
  assert.equal(daysInMonth('2024-02'), 29)
  assert.equal(shiftMonth('2025-01', -1), '2024-12')
  assert.equal(shortDay('2024-12-31', '2025-01-01'), 'Ontem')
  assert.equal(defaultDay('2026-02', '2026-01-31'), '2026-02-28')
  assert.equal(calendarCells('2026-02')[0], '2026-02-01')
  assert.equal(calendarCells('2026-01').at(-1), '2026-01-31')
})

test('nomes ignoram acentos, espaços e caixa, preservando edições do próprio perfil', () => {
  const people = [{ name: 'Ána Maria', id: 'one' }]
  assert.equal(isNameTaken(people, ' ana   MARIA '), true)
  assert.equal(isNameTaken(people, 'ana maria', 'one'), false)
})

const { transactions, cards } = mockLedger('2026-12-18')
const december = monthlyEntries(transactions, '2026-12')

test('perfil de exemplo reproduz os totais originais do mês e dos cartões', () => {
  assert.deepEqual(balances(december), { income: 520000, expenses: 235950, balance: 284050 })
  assert.equal(total(december.filter((t) => t.paymentId === 'purple')), 84290)
  assert.equal(total(december.filter((t) => t.paymentId === 'black')), 31760)
  assert.equal(monthlyEntries(transactions, '2026-11').length, 5)
  assert.equal(new Set(styleIds).size, 18)
  assert.equal(categoriesFor('income').length, 9)
})

test('busca e filtros combinam data, descrição, forma de pagamento e categoria', () => {
  assert.equal(
    filterEntries(december, cards, { query: 'CAFE', paymentId: 'purple', date: '2026-12-18' })
      .length,
    1,
  )
  assert.equal(filterEntries(december, cards, { query: 'salario', type: 'expense' }).length, 0)
  assert.equal(filterEntries(december, cards, { category: 'study', query: 'Grafite' }).length, 1)
  assert.equal(filterEntries(december, cards, { type: 'income', paymentId: 'pix' }).length, 2)
})

test('resumo usa somente despesas, com as maiores categorias primeiro', () => {
  const parts = categoryTotals(december)
  assert.equal(parts[0].id, 'home')
  assert.equal(
    parts.reduce((sum, row) => sum + row.amount, 0),
    235950,
  )
  assert.ok(Math.abs(parts.reduce((sum, row) => sum + row.share, 0) - 1) < 1e-8)
  assert.deepEqual(categoryTotals([]), [])
})
