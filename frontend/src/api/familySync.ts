import type { CategoryId } from '@/domain/categories'
import type { CardStyleId } from '@/domain/cardStyles'
import {
  emptyLedger,
  type Card,
  type Family,
  type InstallmentPurchase,
  type Profile,
  type SavingsPlan,
  type Transaction,
  type ThemeId,
} from '@/domain/models'
import type { FamilyAction } from '@/domain/family'
import { apiRequest, conectarLocal, paths } from './client'
import { categoryIds } from './categories'
import { createApiProfile, themeIds } from './profiles'

const themeToApi = themeIds
const themeFromApi = Object.fromEntries(
  Object.entries(themeToApi).map(([local, api]) => [api, local]),
) as Record<string, ThemeId>

const styleToApi: Record<CardStyleId, string> = {
  purple: 'roxinho',
  graphite: 'grafite',
  orange: 'laranja',
  blue: 'azul',
  red: 'vermelho',
  green: 'verde',
  pink: 'rosa',
  silver: 'prata',
  navy: 'marinho',
  yellow: 'amarelo',
  gold: 'dourado',
  wine: 'vinho',
  aurora: 'aurora',
  lavender: 'lavanda',
  turquoise: 'turquesa',
  garden: 'jardim',
  black: 'preto',
  white: 'branco',
}
const styleFromApi = Object.fromEntries(
  Object.entries(styleToApi).map(([local, api]) => [api, local]),
) as Record<string, CardStyleId>

const categoryToApi: Record<CategoryId, string> = Object.fromEntries(
  Object.entries(categoryIds).map(([api, local]) => [local, api]),
) as Record<CategoryId, string>
const categoryFromApi = categoryIds

interface ApiProfile {
  id: string
  nome: string
  temaId: string
}

interface ApiCard {
  id: string
  nome: string
  estampaId: string
  tipoCartao: string
  diaFechamento: number | null
  diaVencimento: number | null
}

interface ApiPlan {
  id: string
  perfilId: string
  mes: string
  nome: string
  metaCentavos: number
  reservaContasCentavos: number
}

interface ApiTransaction {
  id: string
  data: string
  descricao: string
  valorCentavos: number
  categoriaId: string
  pagamentoId: string
  metaContasId: string | null
  dataVencimentoFatura: string | null
  compraParceladaId: string | null
  numeroParcela: number | null
  totalParcelas: number | null
  dataCompra: string | null
  valorCompraCentavos: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`A API retornou ${field} inválido.`)
  return value
}

function requiredNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value))
    throw new Error(`A API retornou ${field} inválido.`)
  return value
}

function nullableString(value: unknown, field: string): string | null {
  return value == null ? null : requiredString(value, field)
}

function nullableNumber(value: unknown, field: string): number | null {
  return value == null ? null : requiredNumber(value, field)
}

function parseArray<T>(value: unknown, parse: (item: unknown) => T, label: string): T[] {
  if (!Array.isArray(value)) throw new Error(`A API retornou uma lista de ${label} inválida.`)
  return value.map(parse)
}

function parseProfile(value: unknown): ApiProfile {
  if (!isRecord(value)) throw new Error('A API retornou um perfil inválido.')
  const id = requiredString(value.id, 'ID do perfil')
  const nome = requiredString(value.nome, 'nome do perfil')
  const temaId = requiredString(value.temaId, 'tema do perfil')
  if (!themeFromApi[temaId]) throw new Error(`A API retornou um tema desconhecido: ${temaId}.`)
  return { id, nome, temaId }
}

function parseCard(value: unknown): ApiCard {
  if (!isRecord(value)) throw new Error('A API retornou um cartão inválido.')
  const id = requiredString(value.id, 'ID do cartão')
  const nome = requiredString(value.nome, 'nome do cartão')
  const estampaId = requiredString(value.estampaId, 'estampa do cartão')
  if (!styleFromApi[estampaId])
    throw new Error(`A API retornou uma estampa desconhecida: ${estampaId}.`)
  const tipoCartao =
    value.tipoCartao === undefined ? 'debito' : requiredString(value.tipoCartao, 'tipo do cartão')
  if (!['credito', 'debito'].includes(tipoCartao))
    throw new Error(`A API retornou um tipo de cartão desconhecido: ${tipoCartao}.`)
  const day = (raw: unknown, field: string) => {
    if (raw == null) return null
    const parsed = requiredNumber(raw, field)
    if (parsed < 1 || parsed > 28) throw new Error(`A API retornou ${field} inválido.`)
    return parsed
  }
  const diaFechamento = day(value.diaFechamento, 'fechamento do cartão')
  const diaVencimento = day(value.diaVencimento, 'vencimento do cartão')
  if (
    (tipoCartao === 'credito' && (diaFechamento === null || diaVencimento === null)) ||
    (tipoCartao === 'debito' && (diaFechamento !== null || diaVencimento !== null))
  ) {
    throw new Error('A API retornou uma configuração de fatura inválida.')
  }
  return { id, nome, estampaId, tipoCartao, diaFechamento, diaVencimento }
}

function parsePlan(value: unknown): ApiPlan {
  if (!isRecord(value)) throw new Error('A API retornou uma meta inválida.')
  const plan = {
    id: requiredString(value.id, 'ID da meta'),
    perfilId: requiredString(value.perfilId, 'perfil da meta'),
    mes: requiredString(value.mes, 'mês da meta'),
    nome: requiredString(value.nome, 'nome da meta'),
    metaCentavos: requiredNumber(value.metaCentavos, 'valor da meta'),
    reservaContasCentavos: requiredNumber(value.reservaContasCentavos, 'reserva de contas'),
  }
  if (!/^\d{4}-\d{2}$/.test(plan.mes)) throw new Error('A API retornou um mês de meta inválido.')
  return plan
}

function parseTransaction(value: unknown): ApiTransaction {
  if (!isRecord(value)) throw new Error('A API retornou um lançamento inválido.')
  const transaction = {
    id: requiredString(value.id, 'ID do lançamento'),
    data: requiredString(value.data, 'data do lançamento'),
    descricao: requiredString(value.descricao, 'descrição do lançamento'),
    valorCentavos: requiredNumber(value.valorCentavos, 'valor do lançamento'),
    categoriaId: requiredString(value.categoriaId, 'categoria do lançamento'),
    pagamentoId: requiredString(value.pagamentoId, 'pagamento do lançamento'),
    metaContasId: nullableString(value.metaContasId, 'meta do lançamento'),
    dataVencimentoFatura: nullableString(value.dataVencimentoFatura, 'vencimento da fatura'),
    compraParceladaId: nullableString(value.compraParceladaId, 'ID da compra parcelada'),
    numeroParcela: nullableNumber(value.numeroParcela, 'número da parcela'),
    totalParcelas: nullableNumber(value.totalParcelas, 'total de parcelas'),
    dataCompra: nullableString(value.dataCompra, 'data da compra'),
    valorCompraCentavos: nullableNumber(value.valorCompraCentavos, 'valor total da compra'),
  }
  if (!categoryFromApi[transaction.categoriaId])
    throw new Error(`A API retornou uma categoria desconhecida: ${transaction.categoriaId}.`)
  const grouped = transaction.compraParceladaId !== null
  if (
    grouped !==
    (transaction.numeroParcela !== null &&
      transaction.totalParcelas !== null &&
      transaction.dataCompra !== null &&
      transaction.valorCompraCentavos !== null)
  ) {
    throw new Error('A API retornou dados incompletos de compra parcelada.')
  }
  return transaction
}

function toLocalTransaction(transaction: ApiTransaction): Transaction {
  const categoryId = categoryFromApi[transaction.categoriaId]
  if (!categoryId)
    throw new Error(`A API retornou uma categoria desconhecida: ${transaction.categoriaId}.`)
  return {
    id: transaction.id,
    date: transaction.data,
    description: transaction.descricao,
    amountCents: transaction.valorCentavos,
    categoryId,
    paymentId: transaction.pagamentoId,
    billPlanId: transaction.metaContasId ?? undefined,
    invoiceDueDate: transaction.dataVencimentoFatura ?? undefined,
    installmentGroupId: transaction.compraParceladaId ?? undefined,
    installmentNumber: transaction.numeroParcela ?? undefined,
    installmentCount: transaction.totalParcelas ?? undefined,
    purchaseDate: transaction.dataCompra ?? undefined,
    purchaseTotalCents: transaction.valorCompraCentavos ?? undefined,
  }
}

async function jsonRequest(
  path: string,
  options: RequestInit,
  request: typeof fetch,
  accepted: number[] = [200, 201],
): Promise<unknown> {
  const response = await apiRequest(path, options, request)
  if (!accepted.includes(response.status)) {
    throw new Error(`A API respondeu com HTTP ${response.status} ao acessar ${path.split('?')[0]}.`)
  }
  if (response.status === 204) return undefined
  return response.json()
}

function query(path: string, values: Record<string, string>) {
  return `${path}?${new URLSearchParams(values).toString()}`
}

function cardPayload(profileId: string, card: Card) {
  return {
    perfilId: profileId,
    id: card.id,
    nome: card.name,
    estampaId: styleToApi[card.styleId],
    tipoCartao: card.type === 'credit' ? 'credito' : 'debito',
    diaFechamento: card.type === 'credit' ? (card.closingDay ?? null) : null,
    diaVencimento: card.type === 'credit' ? (card.dueDay ?? null) : null,
  }
}

function purchasePayload(profileId: string, purchase: InstallmentPurchase) {
  return {
    perfilId: profileId,
    id: purchase.id,
    cartaoId: purchase.cardId,
    dataCompra: purchase.date,
    descricao: purchase.description,
    valorTotalCentavos: purchase.totalCents,
    categoriaId: categoryToApi[purchase.categoryId],
    quantidadeParcelas: purchase.count,
  }
}

function planPayload(profileId: string, month: string, plan: SavingsPlan) {
  return {
    perfilId: profileId,
    id: plan.id,
    mes: month,
    nome: plan.name,
    metaCentavos: plan.targetCents,
    reservaContasCentavos: plan.billsCents,
  }
}

function transactionPayload(
  profileId: string,
  transaction: Transaction,
  planIds: Map<string, string>,
) {
  const plan = transaction.billPlanId ? planIds.get(transaction.billPlanId) : undefined
  return {
    perfilId: profileId,
    id: transaction.id,
    data: transaction.date,
    descricao: transaction.description,
    valorCentavos: transaction.amountCents,
    categoriaId: categoryToApi[transaction.categoryId],
    pagamentoId: transaction.paymentId,
    metaContasId: plan,
  }
}

async function listProfiles(request: typeof fetch) {
  const raw = await jsonRequest(paths.perfis, {}, request)
  return parseArray(raw, parseProfile, 'perfis')
}

async function listCards(profileId: string, request: typeof fetch) {
  const raw = await jsonRequest(query(paths.cartoes, { perfilId: profileId }), {}, request)
  return parseArray(raw, parseCard, 'cartões')
}

async function listPlans(profileId: string, request: typeof fetch) {
  const raw = await jsonRequest(query(paths.metas, { perfilId: profileId }), {}, request)
  return parseArray(raw, parsePlan, 'metas')
}

async function listTransactions(profileId: string, request: typeof fetch) {
  const all: ApiTransaction[] = []
  for (let pagina = 1; ; pagina++) {
    const raw = await jsonRequest(
      query(paths.lancamentos, { perfilId: profileId, pagina: String(pagina), limite: '100' }),
      {},
      request,
    )
    const page = parseArray(raw, parseTransaction, 'lançamentos')
    all.push(...page)
    if (page.length < 100) return all
  }
}

async function saveCard(
  profileId: string,
  card: Card,
  exists: boolean,
  request: typeof fetch,
  knownRemoteCard?: ApiCard,
) {
  let cardToSave = card
  if (card.type === undefined) {
    const remoteCard =
      knownRemoteCard ??
      (exists ? (await listCards(profileId, request)).find((candidate) => candidate.id === card.id) : undefined)
    if (remoteCard) {
      cardToSave = {
        ...card,
        type: remoteCard.tipoCartao === 'credito' ? 'credit' : 'debit',
        closingDay: remoteCard.diaFechamento ?? undefined,
        dueDay: remoteCard.diaVencimento ?? undefined,
      }
    }
  }
  const payload = cardPayload(profileId, cardToSave)
  const path = exists
    ? query(`${paths.cartoes}/${encodeURIComponent(card.id)}`, { perfilId: profileId })
    : paths.cartoes
  await jsonRequest(
    path,
    {
      method: exists ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    request,
  )
}

async function savePlan(
  profileId: string,
  month: string,
  plan: SavingsPlan,
  request: typeof fetch,
): Promise<ApiPlan> {
  const raw = await jsonRequest(
    paths.economia,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(planPayload(profileId, month, plan)),
    },
    request,
  )
  return parsePlan(raw)
}

async function saveTransaction(
  profileId: string,
  transaction: Transaction,
  planIds: Map<string, string>,
  exists: boolean,
  request: typeof fetch,
) {
  const payload = transactionPayload(profileId, transaction, planIds)
  const path = exists
    ? query(`${paths.lancamentos}/${encodeURIComponent(transaction.id)}`, { perfilId: profileId })
    : paths.lancamentos
  await jsonRequest(
    path,
    {
      method: exists ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    request,
  )
}

async function saveInstallmentPurchase(
  profileId: string,
  purchase: InstallmentPurchase,
  exists: boolean,
  request: typeof fetch,
) {
  const path = exists
    ? `${paths.comprasParceladas}/${encodeURIComponent(purchase.id)}`
    : paths.comprasParceladas
  await jsonRequest(
    path,
    {
      method: exists ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(purchasePayload(profileId, purchase)),
    },
    request,
  )
}

function purchaseFromRows(rows: Transaction[]): InstallmentPurchase {
  const first = rows.find((row) => row.installmentNumber === 1)
  if (
    !first?.installmentGroupId ||
    !first.purchaseDate ||
    !first.purchaseTotalCents ||
    !first.installmentCount
  ) {
    throw new Error('A API retornou parcelas sem os dados da compra original.')
  }
  return {
    id: first.installmentGroupId,
    cardId: first.paymentId,
    date: first.purchaseDate,
    description: first.description,
    categoryId: first.categoryId,
    totalCents: first.purchaseTotalCents,
    count: first.installmentCount,
  }
}

function installmentGroups(transactions: Transaction[]) {
  const groups = new Map<string, Transaction[]>()
  for (const transaction of transactions) {
    if (!transaction.installmentGroupId) continue
    const rows = groups.get(transaction.installmentGroupId) ?? []
    rows.push(transaction)
    groups.set(transaction.installmentGroupId, rows)
  }
  return groups
}

async function uploadLedger(profile: Profile, request: typeof fetch, removeMissing: boolean) {
  const profileId = profile.id
  const remoteCards = await listCards(profileId, request)
  const remoteCardIds = new Set(remoteCards.map((card) => card.id))
  const localCardIds = new Set(profile.cards.map((card) => card.id))
  const remotePlans = await listPlans(profileId, request)
  const localPlanMonths = new Set(Object.keys(profile.plans))
  const remoteTransactions = await listTransactions(profileId, request)
  const remoteTransactionIds = new Set(remoteTransactions.map((transaction) => transaction.id))
  const localTransactionIds = new Set(profile.transactions.map((transaction) => transaction.id))
  const remoteGroups = installmentGroups(remoteTransactions.map(toLocalTransaction))
  const localGroups = installmentGroups(profile.transactions)

  for (const [groupId, rows] of remoteGroups) {
    const detachedLocally = rows.every((row) => localTransactionIds.has(row.id))
    if (!localGroups.has(groupId) && (removeMissing || detachedLocally)) {
      await jsonRequest(
        query(`${paths.comprasParceladas}/${encodeURIComponent(groupId)}`, {
          perfilId: profileId,
        }),
        { method: 'DELETE' },
        request,
        [204],
      )
      for (const row of rows) remoteTransactionIds.delete(row.id)
    }
  }

  if (removeMissing) {
    for (const transaction of remoteTransactions) {
      if (!transaction.compraParceladaId && !localTransactionIds.has(transaction.id))
        await jsonRequest(
          query(`${paths.lancamentos}/${encodeURIComponent(transaction.id)}`, {
            perfilId: profileId,
          }),
          { method: 'DELETE' },
          request,
          [204],
        )
    }
    for (const card of remoteCards) {
      if (!localCardIds.has(card.id))
        await jsonRequest(
          query(`${paths.cartoes}/${encodeURIComponent(card.id)}`, { perfilId: profileId }),
          { method: 'DELETE' },
          request,
          [204],
        )
    }
    for (const plan of remotePlans) {
      if (!localPlanMonths.has(plan.mes))
        await jsonRequest(
          query(paths.economia, { perfilId: profileId, mes: plan.mes }),
          { method: 'DELETE' },
          request,
          [204],
        )
    }
  }

  for (const card of profile.cards) {
    await saveCard(
      profileId,
      card,
      remoteCardIds.has(card.id),
      request,
      remoteCards.find((remoteCard) => remoteCard.id === card.id),
    )
  }

  const planIds = new Map<string, string>()
  for (const [month, plan] of Object.entries(profile.plans)) {
    if (!plan) continue
    const saved = await savePlan(profileId, month, plan, request)
    planIds.set(plan.id, saved.id)
  }

  for (const [groupId, rows] of localGroups) {
    const purchase = purchaseFromRows(rows)
    if (purchase.cardId === 'none') continue
    const remoteRows = remoteGroups.get(groupId)
    if (!remoteRows) {
      await saveInstallmentPurchase(profileId, purchase, false, request)
      continue
    }
    const remotePurchase = purchaseFromRows(remoteRows)
    if (
      remotePurchase.cardId !== purchase.cardId ||
      remotePurchase.date !== purchase.date ||
      remotePurchase.description !== purchase.description ||
      remotePurchase.categoryId !== purchase.categoryId ||
      remotePurchase.totalCents !== purchase.totalCents ||
      remotePurchase.count !== purchase.count
    ) {
      await saveInstallmentPurchase(profileId, purchase, true, request)
    }
  }

  for (const transaction of profile.transactions) {
    if (transaction.installmentGroupId) continue
    await saveTransaction(
      profileId,
      transaction,
      planIds,
      remoteTransactionIds.has(transaction.id),
      request,
    )
  }
}

function toLocalProfile(
  profile: ApiProfile,
  cards: ApiCard[],
  plans: ApiPlan[],
  transactions: ApiTransaction[],
): Profile {
  const ledger = emptyLedger()
  for (const card of cards) {
    ledger.cards.push({
      id: card.id,
      name: card.nome,
      styleId: styleFromApi[card.estampaId],
      type: card.tipoCartao === 'credito' ? 'credit' : 'debit',
      closingDay: card.diaFechamento ?? undefined,
      dueDay: card.diaVencimento ?? undefined,
    })
  }
  for (const plan of plans) {
    ledger.plans[plan.mes] = {
      id: plan.id,
      name: plan.nome,
      targetCents: plan.metaCentavos,
      billsCents: plan.reservaContasCentavos,
    }
  }
  for (const transaction of transactions) {
    ledger.transactions.push(toLocalTransaction(transaction))
  }
  return {
    ...ledger,
    id: profile.id,
    name: profile.nome,
    themeId: themeFromApi[profile.temaId],
  }
}

async function downloadFamily(request: typeof fetch, activeId: string | null): Promise<Family> {
  const profiles = await listProfiles(request)
  const localProfiles: Profile[] = []
  for (const profile of profiles) {
    const [cards, plans, transactions] = await Promise.all([
      listCards(profile.id, request),
      listPlans(profile.id, request),
      listTransactions(profile.id, request),
    ])
    localProfiles.push(toLocalProfile(profile, cards, plans, transactions))
  }
  return {
    profiles: localProfiles,
    activeId: localProfiles.some((profile) => profile.id === activeId)
      ? activeId
      : (localProfiles[0]?.id ?? null),
  }
}

export async function synchronizeFamily(
  family: Family,
  request: typeof fetch = fetch,
): Promise<Family> {
  await conectarLocal(request)
  const remoteProfiles = await listProfiles(request)
  const remoteById = new Map(remoteProfiles.map((profile) => [profile.id, profile]))

  for (const profile of family.profiles) {
    const remote = remoteById.get(profile.id)
    if (!remote) {
      await createApiProfile(
        { id: profile.id, name: profile.name, themeId: profile.themeId },
        request,
      )
    } else {
      if (remote.nome !== profile.name) {
        await jsonRequest(
          `${paths.perfis}/${encodeURIComponent(profile.id)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome: profile.name }),
          },
          request,
        )
      }
      if (remote.temaId !== themeToApi[profile.themeId]) {
        await jsonRequest(
          `${paths.perfis}/${encodeURIComponent(profile.id)}/tema`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ temaId: themeToApi[profile.themeId] }),
          },
          request,
        )
      }
    }
    await uploadLedger(profile, request, false)
  }

  const downloaded = await downloadFamily(request, family.activeId)
  return {
    ...downloaded,
    profiles: downloaded.profiles.map((remote) => {
      const local = family.profiles.find((profile) => profile.id === remote.id)
      return local ? { ...remote, name: local.name, themeId: local.themeId } : remote
    }),
  }
}

export async function synchronizeProfileAction(
  previous: Family,
  next: Family,
  action: FamilyAction,
  request: typeof fetch = fetch,
) {
  if (
    action.type === 'selectProfile' ||
    action.type === 'addProfile' ||
    action.type === 'replaceFamily'
  ) {
    return
  }

  const oldProfile = previous.profiles.find((profile) => profile.id === previous.activeId)
  const nextProfile = next.profiles.find((profile) => profile.id === next.activeId)
  if (!oldProfile || !nextProfile) return

  switch (action.type) {
    case 'renameProfile':
      await jsonRequest(
        `${paths.perfis}/${encodeURIComponent(nextProfile.id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nome: nextProfile.name }),
        },
        request,
      )
      return
    case 'changeTheme':
      await jsonRequest(
        `${paths.perfis}/${encodeURIComponent(nextProfile.id)}/tema`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ temaId: themeToApi[nextProfile.themeId] }),
        },
        request,
      )
      return
    case 'saveCard': {
      const exists = oldProfile.cards.some((card) => card.id === action.card.id)
      await saveCard(nextProfile.id, action.card, exists, request)
      return
    }
    case 'removeCard':
      await jsonRequest(
        query(`${paths.cartoes}/${encodeURIComponent(action.id)}`, { perfilId: nextProfile.id }),
        { method: 'DELETE' },
        request,
        [204],
      )
      return
    case 'saveTransaction': {
      const exists = oldProfile.transactions.some(
        (transaction) => transaction.id === action.transaction.id,
      )
      const planIds = new Map<string, string>()
      for (const [month, plan] of Object.entries(nextProfile.plans)) {
        if (plan) {
          const remote = await savePlan(nextProfile.id, month, plan, request)
          planIds.set(plan.id, remote.id)
        }
      }
      await saveTransaction(nextProfile.id, action.transaction, planIds, exists, request)
      return
    }
    case 'saveInstallmentPurchase': {
      const exists = oldProfile.transactions.some(
        (transaction) => transaction.installmentGroupId === action.purchase.id,
      )
      await saveInstallmentPurchase(nextProfile.id, action.purchase, exists, request)
      return
    }
    case 'removeInstallmentPurchase':
      await jsonRequest(
        query(`${paths.comprasParceladas}/${encodeURIComponent(action.id)}`, {
          perfilId: nextProfile.id,
        }),
        { method: 'DELETE' },
        request,
        [204],
      )
      return
    case 'removeTransaction':
      await jsonRequest(
        query(`${paths.lancamentos}/${encodeURIComponent(action.id)}`, {
          perfilId: nextProfile.id,
        }),
        { method: 'DELETE' },
        request,
        [204],
      )
      return
    case 'setPlan':
      if (action.plan) {
        await savePlan(nextProfile.id, action.month, action.plan, request)
      } else if (oldProfile.plans[action.month]) {
        await jsonRequest(
          query(paths.economia, { perfilId: nextProfile.id, mes: action.month }),
          { method: 'DELETE' },
          request,
          [204],
        )
      }
      return
    case 'replaceLedger':
      await uploadLedger(nextProfile, request, true)
      return
  }
}
