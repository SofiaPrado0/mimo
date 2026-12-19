export const paths = {
  vincular: '/api/auth/vincular',
  vincularLocal: '/api/auth/local',
  logout: '/api/auth/logout',
  perfis: '/api/perfis',
  cartoes: '/api/cartoes',
  lancamentos: '/api/lancamentos',
  comprasParceladas: '/api/compras-parceladas',
  resumo: '/api/resumo',
  economia: '/api/economia',
  metas: '/api/economia/metas',
  simular: '/api/economia/simular',
  categorias: '/api/categorias',
  temas: '/api/temas',
} as const

const apiUrl = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5050').replace(/\/+$/, '')
const publicRoutes = new Set<string>([
  paths.categorias,
  paths.temas,
  paths.vincular,
  paths.vincularLocal,
])

// A credencial só vive na memória do processo. Nunca salvar no AsyncStorage.
let session: { token: string; until: number } | undefined

export function sessionExpiresAt() {
  if (session && session.until <= Date.now()) session = undefined
  return session?.until
}

export async function conectarLocal(request: typeof fetch = fetch) {
  const until = sessionExpiresAt()
  if (until) return until

  const response = await apiRequest(paths.vincularLocal, { method: 'POST' }, request)
  if (response.status === 404)
    throw new Error('A conexão automática só está disponível com a API local em modo Development.')
  if (!response.ok)
    throw new Error(`Não foi possível conectar à API local (HTTP ${response.status}).`)

  const dados: unknown = await response.json()
  if (
    typeof dados !== 'object' ||
    dados === null ||
    !('accessToken' in dados) ||
    typeof dados.accessToken !== 'string' ||
    !('expiresIn' in dados) ||
    typeof dados.expiresIn !== 'number' ||
    !Number.isFinite(dados.expiresIn) ||
    dados.expiresIn <= 0
  ) {
    throw new Error('A API retornou uma sessão inválida.')
  }
  session = { token: dados.accessToken, until: Date.now() + dados.expiresIn * 1000 }
  return session.until
}

export async function apiRequest(
  path: string,
  options: RequestInit = {},
  request: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(apiUrl)
  if (
    url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  ) {
    throw new Error('Use HTTPS para acessar a API fora deste computador.')
  }

  const headers = new Headers(options.headers)
  const route = path.split('?')[0]
  const privado = !publicRoutes.has(route)
  const atual = session
  if (privado) {
    if (!sessionExpiresAt() || !atual) throw new Error('Conecte o aparelho à API.')
    headers.set('Authorization', 'Bearer ' + atual.token)
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  try {
    const response = await request(apiUrl + path, {
      ...options,
      headers,
      signal: controller.signal,
      redirect: 'error',
      credentials: 'omit',
    })
    if (privado && session === atual && [401, 403].includes(response.status)) session = undefined
    return response
  } finally {
    clearTimeout(timeout)
  }
}

export async function vincular(codigo: string, request: typeof fetch = fetch) {
  const resposta = await apiRequest(
    paths.vincular,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: codigo.trim() }),
    },
    request,
  )
  if (resposta.status === 429) throw new Error('Muitas tentativas. Aguarde um minuto.')
  if (resposta.status === 503) throw new Error('Configure o vínculo no servidor do Mimo.')
  if (!resposta.ok) throw new Error('Não foi possível conectar. Confira o código.')
  const dados = await resposta.json()
  if (
    !dados?.accessToken ||
    typeof dados.accessToken !== 'string' ||
    !Number.isFinite(dados.expiresIn) ||
    dados.expiresIn <= 0
  ) {
    throw new Error('A API retornou uma sessão inválida.')
  }
  session = { token: dados.accessToken, until: Date.now() + dados.expiresIn * 1000 }
  return session.until
}

export async function desvincular(request: typeof fetch = fetch) {
  const atual = session
  try {
    if (sessionExpiresAt()) {
      const resposta = await apiRequest(paths.logout, { method: 'POST' }, request)
      if (![204, 401, 403].includes(resposta.status))
        throw new Error('Sessão encerrada só no aparelho.')
    }
  } finally {
    if (session === atual) session = undefined
  }
}
