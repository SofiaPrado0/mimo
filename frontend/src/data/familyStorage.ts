import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Family } from '@/domain/models'
import { initialFamily } from '@/domain/family'

const key = '@mimo/local-family/v1'

export async function loadFamily(): Promise<Family> {
  const raw = await AsyncStorage.getItem(key)
  if (raw === null) return initialFamily
  const data: Family = JSON.parse(raw)
  const active = data.profiles.find((p) => p.id === data.activeId)
  if (!active) throw new Error('O perfil salvo está indisponível.')
  return data
}

let writing = Promise.resolve()

export function persistFamily(family: Family) {
  const next = writing.then(() => AsyncStorage.setItem(key, JSON.stringify(family)))
  writing = next.catch(() => undefined)
  return next
}
