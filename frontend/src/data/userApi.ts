import type { UsersState } from '@/domain/models'
import type { UserAction } from '@/domain/users'
import {
  decodeProfile,
  decodeSummary,
  encodeCard,
  encodePlan,
  encodeProfile,
  encodeSettings,
  encodeTransaction,
  type ApiProfile,
  type UserSummary,
} from './apiCodec'

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '')
export const connected = Boolean(apiUrl)

async function request<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  version?: number,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(apiUrl + '/usuarios' + path, {
      method,
      signal: controller.signal,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(version !== undefined && { 'If-Match': '"' + version + '"' }),
      },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => null)
      throw new Error(error?.detail ?? 'Falha ao acessar os dados do Mimo.')
    }
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

function selected(users: UsersState) {
  const profile = users.profiles.find((p) => p.id === users.activeId)
  if (!profile) throw new Error('Selecione um usuário.')
  return profile
}

async function getProfile(id: string) {
  return decodeProfile(await request<ApiProfile>('/' + encodeURIComponent(id)))
}

export async function loadRemote(activeId: string | null): Promise<UsersState> {
  const profiles = (await request<UserSummary[]>('')).map(decodeSummary)
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0]
  if (!active) return { activeId: null, profiles }
  const profile = await getProfile(active.id)
  return { activeId: active.id, profiles: profiles.map((p) => (p.id === active.id ? profile : p)) }
}

export async function persistRemote(before: UsersState, after: UsersState, action: UserAction) {
  if (action.type === 'selectProfile') return loadRemote(action.id)
  const profile = selected(after)
  if (action.type === 'addProfile') {
    const created = decodeProfile(await request<ApiProfile>('', 'POST', encodeProfile(profile)))
    return { activeId: created.id, profiles: [...before.profiles, created] }
  }
  const previous = selected(before)
  const base = '/' + encodeURIComponent(previous.id)
  async function mutate(path: string, method: string, data?: unknown) {
    const updated = decodeProfile(
      await request<ApiProfile>(base + path, method, data, previous.version),
    )
    return { ...after, profiles: after.profiles.map((p) => (p.id === updated.id ? updated : p)) }
  }
  switch (action.type) {
    case 'setOpening':
    case 'renameProfile':
    case 'changeTheme':
      return mutate('', 'PUT', encodeSettings(profile))
    case 'saveCard': {
      const edit = previous.cards.some((c) => c.id === action.card.id)
      return mutate(
        edit ? '/cartoes/' + action.card.id : '/cartoes',
        edit ? 'PUT' : 'POST',
        encodeCard(action.card),
      )
    }
    case 'removeCard':
      return mutate('/cartoes/' + action.id, 'DELETE')
    case 'saveTransaction': {
      const edit = previous.transactions.some((t) => t.id === action.transaction.id)
      return mutate(
        edit ? '/lancamentos/' + action.transaction.id : '/lancamentos',
        edit ? 'PUT' : 'POST',
        encodeTransaction(action.transaction),
      )
    }
    case 'removeTransaction':
      return mutate('/lancamentos/' + action.id, 'DELETE')
    case 'setPlan':
      return action.plan
        ? mutate('/metas/' + action.month, 'PUT', encodePlan(action.plan))
        : mutate('/metas/' + action.month, 'DELETE')
    case 'replaceLedger':
      throw new Error('A restauração de exemplos está disponível apenas no modo local.')
  }
}
