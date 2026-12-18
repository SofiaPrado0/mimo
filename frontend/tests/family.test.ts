import assert from 'node:assert/strict'
import test from 'node:test'
import { mockLedger } from '@/data/mockLedger'
import { familyReducer, initialFamily, type FamilyAction } from '@/domain/family'
import { emptyLedger, type Profile } from '@/domain/models'

const alice: Profile = { id: 'alice', name: 'Alice', themeId: 'kitty', ...mockLedger('2026-12-18') }
const bruno: Profile = { id: 'bruno', name: 'Bruno', themeId: 'happy', ...emptyLedger() }

function apply(...actions: FamilyAction[]) {
  return actions.reduce(familyReducer, initialFamily)
}

test('trocar de perfil preserva as metas, os cartões e o tema de cada pessoa', () => {
  const family = apply(
    { type: 'addProfile', profile: alice },
    { type: 'addProfile', profile: bruno },
    { type: 'changeTheme', themeId: 'snoopy' },
    { type: 'saveCard', card: { id: 'garden', name: 'Flores', styleId: 'garden' } },
    { type: 'saveTransaction', transaction: alice.transactions[1] },
    {
      type: 'setPlan',
      month: '2026-12',
      plan: { id: 'one', name: 'Viagem', targetCents: 3500, billsCents: 0 },
    },
    { type: 'selectProfile', id: 'alice' },
  )
  assert.equal(family.activeId, alice.id)
  assert.deepEqual(family.profiles[0], alice)
  const other = family.profiles[1]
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
  const after = familyReducer(updated, { type: 'removeTransaction', id: original.id })
  assert.deepEqual(after.profiles[0].transactions, alice.transactions.slice(1))
})

test('remover o cartão conserva os gastos, agora sem vínculo', () => {
  const { profiles } = apply(
    { type: 'addProfile', profile: alice },
    { type: 'removeCard', id: 'purple' },
  )
  assert.equal(profiles[0].cards.length, 1)
  assert.equal(profiles[0].transactions.length, alice.transactions.length)
  assert.equal(profiles[0].transactions[0].paymentId, 'none')
  assert.equal(alice.transactions[0].paymentId, 'purple')
})

test('limpar exemplos afeta só o perfil em uso e preserva seu nome e tema', () => {
  const family = apply(
    { type: 'addProfile', profile: bruno },
    { type: 'addProfile', profile: alice },
    { type: 'replaceLedger', ledger: emptyLedger() },
  )
  assert.deepEqual(family.profiles[0], bruno)
  assert.deepEqual(family.profiles[1], { ...alice, ...emptyLedger() })
})
