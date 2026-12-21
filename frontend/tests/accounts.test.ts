import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accountBalances,
  balances,
  categoryTotals,
  filterEntries,
  validateEntry,
  monthlyEntries,
} from '@/domain/ledger'
import { calculateBudget } from '@/domain/savings'
import { emptyLedger, walletId, type Profile, type Transaction } from '@/domain/models'
import { usersReducer } from '@/domain/users'
import { migrateLocal } from '@/data/legacy'
import { encodeProfile, decodeProfile, decodeSummary, encodeSettings } from '@/data/apiCodec'

const today = '2026-06-07'
const profile: Profile = {
  ...emptyLedger(),
  id: 'user',
  name: 'Teste',
  themeId: 'kitty',
  openingCents: 800,
  cards: [
    { id: 'one', name: 'Dia a dia', styleId: 'pink', openingCents: 9201 },
    { id: 'two', name: 'Reserva', styleId: 'silver', openingCents: 0 },
  ],
}
const transfer: Transaction = {
  id: 't',
  date: today,
  description: 'Viagem',
  amountCents: 898,
  accountId: 'one',
  destinationId: 'two',
}
const deposit: Transaction = {
  id: 'i',
  date: '2026-05-11',
  description: 'Freela',
  amountCents: 1045,
  categoryId: 'freelance',
  method: 'pix',
  accountId: 'one',
}
const expense: Transaction = {
  id: 'e',
  date: today,
  description: 'Casa',
  amountCents: 475,
  categoryId: 'home',
  accountId: 'two',
}

test('saldos carregam o histórico entre meses e ignoram movimentos futuros', () => {
  const transactions = [
    deposit,
    expense,
    transfer,
    { ...deposit, id: 'future', date: '2026-06-08' },
  ]
  const current = accountBalances({ ...profile, transactions }, today)
  assert.equal(current.balance, 10571)
  assert.equal(current.accounts.get(walletId), 800)
  assert.equal(current.accounts.get('one'), 9348)
  assert.equal(current.accounts.get('two'), 423)
  assert.equal(accountBalances({ ...profile, transactions }, '2026-06-08').balance, 11616)
  assert.equal(balances(monthlyEntries(transactions, '2026-06')).balance, 570)
})

test('transferência aparece nas duas contas, sem gerar receita, gasto ou mudança no orçamento', () => {
  const items = [expense, transfer]
  assert.deepEqual(balances(items), balances([expense]))
  assert.deepEqual(categoryTotals(items), categoryTotals([expense]))
  assert.deepEqual(
    calculateBudget('2026-06', today, items),
    calculateBudget('2026-06', today, [expense]),
  )
  for (const paymentId of ['one', 'two']) {
    assert.deepEqual(filterEntries(items, profile.cards, { paymentId, type: 'transfer' }), [
      transfer,
    ])
  }
  assert.deepEqual(filterEntries(items, profile.cards, { query: 'reserva', type: 'transfer' }), [
    transfer,
  ])
  assert.deepEqual(filterEntries([deposit], profile.cards, { paymentId: 'pix' }), [deposit])
  assert.deepEqual(filterEntries([deposit], profile.cards, { paymentId: 'one' }), [deposit])
})

test('valida valor, contas distintas e titularidade, inclusive sem API', () => {
  assert.equal(validateEntry(transfer, profile.cards), '')
  for (const invalid of [
    { destinationId: 'one' },
    { destinationId: 'missing' },
    { accountId: 'missing' },
    { amountCents: 0 },
    { amountCents: -1 },
    { amountCents: 0.1 },
  ]) {
    assert.ok(validateEntry({ ...transfer, ...invalid }, profile.cards))
  }
})

test('corrigir e desfazer uma transferência refaz os saldos das contas afetadas', () => {
  const state = { activeId: profile.id, profiles: [{ ...profile, transactions: [transfer] }] }
  const edit = usersReducer(state, {
    type: 'saveTransaction',
    transaction: { ...transfer, accountId: walletId, amountCents: 599 },
  })
  const { accounts, balance } = accountBalances(edit.profiles[0], today)
  assert.equal(balance, 10001)
  assert.equal(accounts.get(walletId), 201)
  assert.equal(accounts.get('one'), 9201)
  assert.equal(accounts.get('two'), 599)
  const undone = usersReducer(edit, { type: 'removeTransaction', id: transfer.id })
  assert.deepEqual(accountBalances(undone.profiles[0], today), accountBalances(profile, today))
})

test('migra registros do aparelho, preservando perfis e distinguindo contas de métodos', () => {
  const raw = JSON.stringify({
    activeId: 'user',
    profiles: [
      {
        ...profile,
        transactions: [
          { ...expense, paymentId: 'two', billPlanId: 'old' },
          { ...deposit, paymentId: 'pix' },
          { ...expense, id: 'deleted-card', paymentId: 'none' },
        ],
      },
    ],
  })
  const { profiles, activeId } = migrateLocal(raw)
  assert.equal(activeId, 'user')
  assert.equal(profiles[0].openingCents, 0)
  assert.equal(profiles[0].cards[0].openingCents, 0)
  assert.equal(profiles[0].transactions[0].accountId, 'two')
  assert.equal(profiles[0].transactions[0].billPlanId, undefined)
  assert.equal(profiles[0].transactions[1].method, 'pix')
  assert.equal(profiles[0].transactions[2].accountId, walletId)
  assert.equal(accountBalances(profiles[0], today).balance, 95)
})

test('o tema Talitah Sampaio é salvo e recuperado no seletor de perfis', () => {
  const settings = encodeSettings({ ...profile, themeId: 'talitah' })
  assert.equal(settings.id_tema, 'talitah_sampaio')
  assert.equal(decodeSummary({ ...settings, id: profile.id }).themeId, 'talitah')
})

test('o contrato da API mantém centavos, temas, contas e códigos do catálogo em português', () => {
  const encoded = encodeProfile({ ...profile, transactions: [expense, transfer, deposit] })
  assert.equal(encoded.id_tema, 'hello_kitty')
  const decoded = decodeProfile({
    ...encoded,
    versao: 0,
    contas: [
      { ...encoded.cartoes[0], saldo_centavos: 9348 },
      { ...encoded.cartoes[1], saldo_centavos: 423 },
      { id: walletId, nome: '', id_estampa: '', saldo_inicial_centavos: 800, saldo_centavos: 800 },
    ],
  })
  assert.deepEqual(encodeProfile(decoded), encoded)
})
