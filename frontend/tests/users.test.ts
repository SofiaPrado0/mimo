import assert from 'node:assert/strict'
import test from 'node:test'
import { mockLedger } from '@/data/mockLedger'
import { usersReducer, initialUsers, type UserAction } from '@/domain/users'
import { emptyLedger, type Profile } from '@/domain/models'

const alice: Profile = { id: 'alice', name: 'Alice', themeId: 'kitty', ...mockLedger('2026-12-18') }
const bruno: Profile = { id: 'bruno', name: 'Bruno', themeId: 'happy', ...emptyLedger() }

function apply(...actions: UserAction[]) {
  return actions.reduce(usersReducer, initialUsers)
}

test('trocar de perfil preserva as metas, os cartões e o tema de cada pessoa', () => {
  const users = apply(
    { type: 'addProfile', profile: alice },
    { type: 'addProfile', profile: bruno },
    { type: 'changeTheme', themeId: 'snoopy' },
    {
      type: 'saveCard',
      card: { id: 'garden', name: 'Flores', styleId: 'garden', openingCents: 0 },
    },
    { type: 'saveTransaction', transaction: alice.transactions[1] },
    {
      type: 'setPlan',
      month: '2026-12',
      plan: { id: 'one', name: 'Viagem', targetCents: 3500, billsCents: 0 },
    },
    { type: 'selectProfile', id: 'alice' },
  )
  assert.equal(users.activeId, alice.id)
  assert.deepEqual(users.profiles[0], alice)
  const other = users.profiles[1]
  assert.equal(other.cards[0].name, 'Flores')
  assert.equal(other.transactions.length, 1)
  assert.equal(other.themeId, 'snoopy')
  assert.equal(other.plans['2026-12']?.targetCents, 3500)
  assert.equal(bruno.cards.length, 0)
})

test('editar não duplica um lançamento e excluir afeta apenas o registro escolhido', () => {
  const original = alice.transactions[0]
  const updated = apply(
    { type: 'addProfile', profile: alice },
    { type: 'saveTransaction', transaction: { ...original, amountCents: 5 } },
  )
  assert.equal(updated.profiles[0].transactions.length, alice.transactions.length)
  assert.equal(updated.profiles[0].transactions[0].amountCents, 5)
  const after = usersReducer(updated, { type: 'removeTransaction', id: original.id })
  assert.deepEqual(after.profiles[0].transactions, alice.transactions.slice(1))
})

test('remover o cartão conserva os lançamentos na conta sem cartão', () => {
  const { profiles } = apply(
    { type: 'addProfile', profile: alice },
    { type: 'removeCard', id: 'purple' },
  )
  assert.equal(profiles[0].cards.length, 1)
  assert.equal(profiles[0].transactions.length, alice.transactions.length)
  assert.equal(profiles[0].transactions[0].accountId, 'sem_cartao')
  assert.equal(alice.transactions[0].accountId, 'purple')
})

test('transferências e saldos iniciais protegem as contas de uma remoção acidental', () => {
  const add: UserAction = { type: 'addProfile', profile: alice }
  const transfer: UserAction = {
    type: 'saveTransaction',
    transaction: {
      id: 't',
      date: '2026-12-18',
      description: 'Transferência',
      amountCents: 123,
      accountId: 'purple',
      destinationId: 'black',
    },
  }
  for (const id of ['purple', 'black'])
    assert.throws(() => apply(add, transfer, { type: 'removeCard', id }), /transferências/)
  assert.throws(
    () =>
      apply(
        add,
        { type: 'saveCard', card: { ...alice.cards[0], openingCents: 1 } },
        { type: 'removeCard', id: 'purple' },
      ),
    /saldo inicial/,
  )
})

test('limpar exemplos afeta só o perfil em uso e preserva seu nome e tema', () => {
  const users = apply(
    { type: 'addProfile', profile: bruno },
    { type: 'addProfile', profile: alice },
    { type: 'replaceLedger', ledger: emptyLedger() },
  )
  assert.deepEqual(users.profiles[0], bruno)
  assert.deepEqual(users.profiles[1], { ...alice, ...emptyLedger() })
})
