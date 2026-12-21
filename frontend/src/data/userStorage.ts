import AsyncStorage from '@react-native-async-storage/async-storage'
import type { UsersState } from '@/domain/models'
import { initialUsers, usersReducer, type UserAction } from '@/domain/users'
import { migrateLocal } from './legacy'
import { connected, loadRemote, persistRemote } from './userApi'

const key = '@mimo/users/v2'
const activeKey = '@mimo/remote-user/v1'

export async function loadLocal(): Promise<UsersState> {
  const raw = await AsyncStorage.getItem(key)
  if (raw) return JSON.parse(raw)
  const legacy = await AsyncStorage.getItem('@mimo/local-family/v1')
  return legacy ? migrateLocal(legacy) : initialUsers
}

export async function loadUsers() {
  const users = connected
    ? await loadRemote(await AsyncStorage.getItem(activeKey))
    : await loadLocal()
  if (users.profiles.length && !users.profiles.some((p) => p.id === users.activeId))
    throw new Error('O usuário salvo está indisponível.')
  return users
}

export async function saveUsers(users: UsersState, action: UserAction) {
  const next = usersReducer(users, action)
  if (!connected) {
    await AsyncStorage.setItem(key, JSON.stringify(next))
    return next
  }
  const saved = await persistRemote(users, next, action)
  if (saved.activeId && saved.activeId !== users.activeId)
    await AsyncStorage.setItem(activeKey, saved.activeId).catch(() => undefined)
  return saved
}
