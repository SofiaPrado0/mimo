import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paths, desvincular } from '@/api/client'
import { synchronizeFamily, synchronizeProfileAction } from '@/api/familySync'
import { createInstallments } from '@/domain/installments'
import type { Family } from '@/domain/models'

test('sincroniza uma compra parcelada como grupo e remove todas as parcelas juntas', async () => {
  const rows: Record<string, unknown>[] = []
  let profileSaved = false
  let cardSaved = false
  let updatedCardType: unknown
  const request: typeof fetch = async (url, init) => {
    const parsedUrl = new URL(String(url))
    const path = parsedUrl.pathname
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
    if (path === paths.vincularLocal)
      return Response.json({ accessToken: 'token-local', expiresIn: 1800 })
    if (path === paths.perfis && method === 'POST') {
      profileSaved = true
      return Response.json({ id: 'profile-1', nome: 'Sofia', temaId: 'hello_kitty' }, { status: 201 })
    }
    if (path === paths.perfis && method === 'GET')
      return Response.json(
        profileSaved ? [{ id: 'profile-1', nome: 'Sofia', temaId: 'hello_kitty' }] : [],
      )
    if (path === paths.cartoes && method === 'GET')
      return Response.json(
        cardSaved
          ? [
              {
                id: 'card-1',
                nome: 'Crédito',
                estampaId: 'roxinho',
                tipoCartao: 'credito',
                diaFechamento: 20,
                diaVencimento: 5,
              },
            ]
          : [],
      )
    if (path === paths.cartoes && method === 'POST') {
      cardSaved = true
      return Response.json(body, { status: 201 })
    }
    if (path === `${paths.cartoes}/card-1` && method === 'PUT') {
      updatedCardType = body.tipoCartao
      return Response.json(body)
    }
    if (path === paths.metas) return Response.json([])
    if (path === paths.lancamentos && method === 'POST') {
      rows.push({
        ...body,
        dataVencimentoFatura: null,
        compraParceladaId: null,
        numeroParcela: null,
        totalParcelas: null,
        dataCompra: null,
        valorCompraCentavos: null,
      })
      return Response.json(body, { status: 201 })
    }
    if (path === paths.lancamentos) return Response.json(rows)
    if (path === paths.comprasParceladas && method === 'POST') {
      const purchase = {
        id: String(body.id),
        cardId: String(body.cartaoId),
        date: String(body.dataCompra),
        description: String(body.descricao),
        categoryId: 'shopping' as const,
        totalCents: Number(body.valorTotalCentavos),
        count: Number(body.quantidadeParcelas),
      }
      const card = {
        id: 'card-1',
        name: 'Crédito',
        styleId: 'purple' as const,
        type: 'credit' as const,
        closingDay: 20,
        dueDay: 5,
      }
      rows.push(
        ...createInstallments(purchase, card).map((transaction) => ({
          id: transaction.id,
          data: transaction.date,
          descricao: transaction.description,
          valorCentavos: transaction.amountCents,
          categoriaId: 'compras',
          pagamentoId: transaction.paymentId,
          metaContasId: null,
          dataVencimentoFatura: transaction.invoiceDueDate,
          compraParceladaId: transaction.installmentGroupId,
          numeroParcela: transaction.installmentNumber,
          totalParcelas: transaction.installmentCount,
          dataCompra: transaction.purchaseDate,
          valorCompraCentavos: transaction.purchaseTotalCents,
        })),
      )
      return Response.json({}, { status: 201 })
    }
    if (path.startsWith(paths.comprasParceladas + '/') && method === 'DELETE') {
      const id = decodeURIComponent(path.slice(paths.comprasParceladas.length + 1))
      for (let index = rows.length - 1; index >= 0; index--) {
        if (rows[index].compraParceladaId === id) rows.splice(index, 1)
      }
      return new Response(null, { status: 204 })
    }
    if (path === paths.logout) return new Response(null, { status: 204 })
    throw new Error(`Rota inesperada: ${method} ${path}`)
  }

  const purchase = {
    id: 'purchase-1',
    cardId: 'card-1',
    date: '2026-12-21',
    description: 'Notebook',
    categoryId: 'shopping' as const,
    totalCents: 10001,
    count: 3,
  }
  const card = {
    id: 'card-1',
    name: 'Crédito',
    styleId: 'purple' as const,
    type: 'credit' as const,
    closingDay: 20,
    dueDay: 5,
  }
  const family: Family = {
    activeId: 'profile-1',
    profiles: [
      {
        id: 'profile-1',
        name: 'Sofia',
        themeId: 'kitty',
        cards: [card],
        plans: {},
        transactions: createInstallments(purchase, card),
      },
    ],
  }

  try {
    const result = await synchronizeFamily(family, request)
    assert.equal(rows.length, 3)
    assert.deepEqual(
      result.profiles[0].transactions.map((transaction) => transaction.amountCents),
      [3334, 3334, 3333],
    )
    assert.ok(
      result.profiles[0].transactions.every((transaction) => transaction.purchaseDate === purchase.date),
    )
    await synchronizeProfileAction(
      family,
      { ...family, profiles: [{ ...family.profiles[0], transactions: [] }] },
      { type: 'removeInstallmentPurchase', id: purchase.id },
      request,
    )
    assert.equal(rows.length, 0)

    const restored = await synchronizeFamily(
      {
        ...family,
        profiles: [{ ...family.profiles[0], cards: [{ id: 'card-1', name: 'Crédito', styleId: 'purple' }] }],
      },
      request,
    )
    assert.equal(updatedCardType, 'credito')
    const unlinkedTransactions = restored.profiles[0].transactions.map(
      ({
        installmentGroupId,
        installmentNumber,
        installmentCount,
        purchaseDate,
        purchaseTotalCents,
        ...transaction
      }) => ({ ...transaction, paymentId: 'none' }),
    )
    await synchronizeFamily(
      {
        ...family,
        profiles: [{ ...restored.profiles[0], cards: [], transactions: unlinkedTransactions }],
      },
      request,
    )
    assert.equal(rows.length, 3)
    assert.ok(rows.every((row) => row.compraParceladaId === null && row.pagamentoId === 'none'))
  } finally {
    await desvincular(request)
  }
})
