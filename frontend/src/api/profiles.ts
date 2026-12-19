import type { Profile, ThemeId } from '@/domain/models'
import { apiRequest, paths } from './client'

type ProfileData = Pick<Profile, 'id' | 'name' | 'themeId'>

export const themeIds: Record<ThemeId, string> = {
  snoopy: 'snoopy',
  kitty: 'hello_kitty',
  happy: 'happy',
  spider: 'homem_aranha',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function apiError(status: number) {
  if (status === 400) return 'O servidor recusou os dados do perfil ou o tema selecionado.'
  if (status === 401 || status === 403)
    return 'A conexão com a API expirou. Conecte o aparelho novamente.'
  if (status === 409) return 'Este perfil já existe no banco de dados.'
  return `Não foi possível salvar o perfil na API (HTTP ${status}).`
}

async function postProfile(profile: ProfileData, request: typeof fetch) {
  const temaId = themeIds[profile.themeId]
  const response = await apiRequest(
    paths.perfis,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: profile.id, nome: profile.name, temaId }),
    },
    request,
  )

  if (!response.ok) throw new Error(apiError(response.status))

  const result: unknown = await response.json()
  if (
    !isRecord(result) ||
    result.id !== profile.id ||
    result.nome !== profile.name ||
    result.temaId !== temaId
  ) {
    throw new Error('A API retornou um perfil diferente do solicitado.')
  }
}

export async function createApiProfile(profile: ProfileData, request: typeof fetch = fetch) {
  await postProfile(profile, request)
}
