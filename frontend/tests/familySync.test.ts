import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paths, desvincular, vincular } from '@/api/client'
import { synchronizeFamily, synchronizeProfileAction } from '@/api/familySync'
import type { Family } from '@/domain/models'

test('migra e reabre perfis, cartões, metas e lançamentos sem duplicar registros', async () => {
  const database = {
    profiles: [] as { id: string; nome: string; temaId: string }[],
    cards: [] as { id: string; perfilId: string; nome: string; estampaId: string }[],
    plans: [] as {
      id: string
      perfilId: string
      mes: string
      nome: string
      metaCentavos: number
      reservaContasCentavos: number
    }[],
    transactions: [] as {
      id: string
      perfilId: string
      data: string
      descricao: string
      valorCentavos: number
      categoriaId: string
      tipo: string
      pagamentoId: string
      metaContasId: string | null
    }[],
  }

  const request: typeof fetch = async (url, init) => {
    const parsedUrl = new URL(String(url))
    const path = parsedUrl.pathname
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}

    if (path === paths.vincular) {
      return Response.json({ accessToken: 'token-teste', expiresIn: 1800 })
    }
    if (path === paths.logout) return new Response(null, { status: 204 })
    if (path === paths.perfis && method === 'GET') return Response.json(database.profiles)
    if (path === paths.perfis && method === 'POST') {
      database.profiles.push(body as (typeof database.profiles)[number])
      return Response.json(database.profiles.at(-1), { status: 201 })
    }
    if (path.startsWith(paths.perfis + '/') && method === 'PUT') {
      const id = decodeURIComponent(path.slice(paths.perfis.length + 1).split('/')[0])
      const profile = database.profiles.find((item) => item.id === id)
      if (!profile) return Response.json({}, { status: 404 })
      if (path.endsWith('/tema')) profile.temaId = String(body.temaId)
      else profile.nome = String(body.nome)
      return Response.json(profile)
    }
    if (path === paths.cartoes && method === 'GET') {
      return Response.json(
        database.cards
          .filter((item) => item.perfilId === parsedUrl.searchParams.get('perfilId'))
          .map(({ id, nome, estampaId }) => ({ id, nome, estampaId })),
      )
    }
    if (path === paths.cartoes && method === 'POST') {
      database.cards.push(body as (typeof database.cards)[number])
      return Response.json(body, { status: 201 })
    }
    if (path.startsWith(paths.cartoes + '/') && method === 'PUT') {
      const id = decodeURIComponent(path.slice(paths.cartoes.length + 1))
      const index = database.cards.findIndex((item) => item.id === id)
      database.cards[index] = body as (typeof database.cards)[number]
      return Response.json(body)
    }
    if (path === paths.metas && method === 'GET') {
      return Response.json(
        database.plans.filter((item) => item.perfilId === parsedUrl.searchParams.get('perfilId')),
      )
    }
    if (path === paths.economia && method === 'POST') {
      const plan = body as (typeof database.plans)[number]
      const index = database.plans.findIndex(
        (item) => item.perfilId === plan.perfilId && item.mes === plan.mes,
      )
      if (index < 0) database.plans.push(plan)
      else database.plans[index] = { ...plan, id: database.plans[index].id }
      const saved = database.plans.find(
        (item) => item.perfilId === plan.perfilId && item.mes === plan.mes,
      )
      return Response.json(saved, { status: index < 0 ? 201 : 200 })
    }
    if (path === paths.lancamentos && method === 'GET') {
      return Response.json(
        database.transactions
          .filter((item) => item.perfilId === parsedUrl.searchParams.get('perfilId'))
          .map(({ perfilId: _perfilId, tipo: _tipo, ...item }) => item),
      )
    }
    if (path === paths.lancamentos && method === 'POST') {
      database.transactions.push({
        ...(body as Omit<(typeof database.transactions)[number], 'tipo'>),
        tipo: 'saida',
        metaContasId: body.metaContasId ?? null,
      })
      return Response.json(body, { status: 201 })
    }
    if (path.startsWith(paths.lancamentos + '/') && method === 'DELETE') {
      const id = decodeURIComponent(path.slice(paths.lancamentos.length + 1))
      database.transactions = database.transactions.filter((item) => item.id !== id)
      return new Response(null, { status: 204 })
    }
    if (path.startsWith(paths.lancamentos + '/') && method === 'PUT') {
      const id = decodeURIComponent(path.slice(paths.lancamentos.length + 1))
      const index = database.transactions.findIndex((item) => item.id === id)
      database.transactions[index] = {
        ...(body as Omit<(typeof database.transactions)[number], 'tipo'>),
        tipo: 'saida',
        metaContasId: body.metaContasId ?? null,
      }
      return Response.json(body)
    }
    throw new Error(`Rota inesperada: ${method} ${path}`)
  }

  await vincular('codigo-teste', request)
  try {
    const family: Family = {
      activeId: 'perfil-local',
      profiles: [
        {
          id: 'perfil-local',
          name: 'Sofia',
          themeId: 'kitty',
          cards: [{ id: 'cartao-local', name: 'Roxinho', styleId: 'purple' }],
          plans: {
            '2026-12': {
              id: 'meta-local',
              name: 'Viagem',
              targetCents: 50000,
              billsCents: 12000,
            },
          },
          transactions: [
            {
              id: 'lancamento-local',
              date: '2026-12-18',
              description: 'Mercado',
              amountCents: 3590,
              categoryId: 'food',
              paymentId: 'cartao-local',
              billPlanId: 'meta-local',
            },
          ],
        },
      ],
    }

    const first = await synchronizeFamily(family, request)
    const second = await synchronizeFamily(family, request)

    assert.equal(database.profiles.length, 1)
    assert.equal(database.cards.length, 1)
    assert.equal(database.plans.length, 1)
    assert.equal(database.transactions.length, 1)
    assert.deepEqual(first, second)
    assert.equal(database.cards[0].estampaId, 'roxinho')
    assert.equal(database.transactions[0].categoriaId, 'alimentacao')
    assert.equal(database.transactions[0].metaContasId, 'meta-local')
    assert.equal(first.profiles[0].cards[0].styleId, 'purple')
    assert.equal(first.profiles[0].transactions[0].paymentId, 'cartao-local')
    assert.equal(first.profiles[0].transactions[0].billPlanId, 'meta-local')

    const changedTransaction = { ...family.profiles[0].transactions[0], amountCents: 4000 }
    await synchronizeProfileAction(
      family,
      {
        ...family,
        profiles: [{ ...family.profiles[0], transactions: [changedTransaction] }],
      },
      { type: 'saveTransaction', transaction: changedTransaction },
      request,
    )
    assert.equal(database.transactions[0].valorCentavos, 4000)

    await synchronizeProfileAction(
      family,
      { ...family, profiles: [{ ...family.profiles[0], transactions: [] }] },
      { type: 'removeTransaction', id: 'lancamento-local' },
      request,
    )
    assert.equal(database.transactions.length, 0)
  } finally {
    await desvincular(request)
  }
})
