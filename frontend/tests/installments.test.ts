import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createInstallments, firstInvoiceDueDate } from '@/domain/installments'

test('determina o vencimento usando fechamento e passa corretamente o ano', () => {
  assert.equal(firstInvoiceDueDate('2026-12-20', 20, 5), '2027-01-05')
  assert.equal(firstInvoiceDueDate('2026-12-21', 20, 28), '2027-01-28')
  assert.equal(firstInvoiceDueDate('2026-12-18', 20, 28), '2026-12-28')
})

test('cria parcelas mensais com valor exato e mantém o primeiro vencimento da fatura', () => {
  const rows = createInstallments(
    {
      id: 'compra-1',
      cardId: 'cartao-1',
      date: '2026-12-21',
      description: 'Notebook',
      categoryId: 'shopping',
      totalCents: 10001,
      count: 3,
    },
    { id: 'cartao-1', name: 'Crédito', styleId: 'purple', type: 'credit', closingDay: 20, dueDay: 5 },
  )

  assert.deepEqual(
    rows.map((row) => [row.id, row.date, row.amountCents, row.installmentNumber]),
    [
      ['compra-1-1', '2027-02-05', 3334, 1],
      ['compra-1-2', '2027-03-05', 3334, 2],
      ['compra-1-3', '2027-04-05', 3333, 3],
    ],
  )
  assert.equal(rows.reduce((sum, row) => sum + row.amountCents, 0), 10001)
})
