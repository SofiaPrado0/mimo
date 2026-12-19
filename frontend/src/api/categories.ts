import { categories, type CategoryId, type EntryType } from '@/domain/categories'
import { apiRequest, paths } from './client'

export interface ApiCategory {
  id: CategoryId
  label: string
  type: EntryType
}

export const categoryIds: Record<string, CategoryId> = {
  salario: 'salary',
  freelance: 'freelance',
  vendas: 'sales',
  reembolso: 'refund',
  beneficios: 'benefits',
  rendimentos: 'returns',
  bonus: 'bonus',
  presentes: 'gift',
  outras_entradas: 'otherIn',
  alimentacao: 'food',
  mercado: 'market',
  transporte: 'ride',
  lazer: 'fun',
  compras: 'shopping',
  moradia: 'home',
  saude: 'care',
  estudos: 'study',
  outras_saidas: 'other',
}

const entryTypes: Record<string, EntryType> = {
  entrada: 'income',
  saida: 'expense',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseApiCategories(value: unknown): ApiCategory[] {
  if (!Array.isArray(value)) throw new Error('A API retornou uma lista de categorias inválida.')

  const parsed: ApiCategory[] = []
  for (const item of value) {
    if (!isRecord(item)) {
      throw new Error('A API retornou uma categoria inválida.')
    }

    const id = typeof item.id === 'string' ? categoryIds[item.id] : undefined
    const label = item.nome
    const type = typeof item.tipo === 'string' ? entryTypes[item.tipo] : undefined
    if (!id) continue
    if (typeof label !== 'string' || !type || type !== categories[id].type) {
      throw new Error(`A categoria "${item.id}" retornada pela API é inválida.`)
    }
    parsed.push({ id, label, type })
  }

  if (parsed.length === 0) throw new Error('A API não retornou categorias compatíveis com o app.')
  return parsed
}

export async function fetchCategories(request: typeof fetch = fetch): Promise<ApiCategory[]> {
  const response = await apiRequest(paths.categorias, {}, request)
  if (!response.ok) throw new Error(`A API de categorias respondeu com HTTP ${response.status}.`)
  return parseApiCategories(await response.json())
}
