import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { familyReducer, initialFamily, type FamilyAction } from '@/domain/family'
import type { Family } from '@/domain/models'
import { loadFamily, persistFamily } from '@/data/familyStorage'
import { conectarLocal, sessionExpiresAt } from '@/api/client'
import { synchronizeFamily, synchronizeProfileAction } from '@/api/familySync'

interface FamilyStore {
  family: Family
  dispatch: (action: FamilyAction) => Promise<boolean>
  synchronizeRemote: (family?: Family) => Promise<boolean>
  warning: string
  dismissWarning: () => void
}

const Context = createContext<FamilyStore | null>(null)

export function useFamily() {
  const store = useContext(Context)
  if (!store) throw new Error('FamilyProvider ausente')
  return store
}

interface StorageStatus {
  data: Family
  readable: boolean
}

export function FamilyProvider({ children }: PropsWithChildren) {
  const [initial, setInitial] = useState<StorageStatus>()
  useEffect(() => {
    let active = true
    loadFamily()
      .then((data) => {
        if (active) setInitial({ data, readable: true })
      })
      .catch(() => {
        if (active) setInitial({ data: initialFamily, readable: false })
      })
    return () => {
      active = false
    }
  }, [])
  if (!initial) return null
  return <LocalFamily initial={initial}>{children}</LocalFamily>
}

function LocalFamily({ initial, children }: PropsWithChildren<{ initial: StorageStatus }>) {
  const [family, reducerDispatch] = useReducer(familyReducer, initial.data)
  const [storageWarning, setStorageWarning] = useState(
    initial.readable ? '' : 'Não foi possível ler os dados locais. Esta sessão é temporária.',
  )
  const [apiWarning, setApiWarning] = useState('')
  const latestFamily = useRef(family)
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    latestFamily.current = family
  }, [family])

  const dispatch = useCallback((action: FamilyAction) => {
    const operation = queue.current
      .then(async () => {
        const current = latestFamily.current
        const next = familyReducer(current, action)
        if (sessionExpiresAt()) await synchronizeProfileAction(current, next, action)
        latestFamily.current = next
        reducerDispatch(action)
        setApiWarning('')
        return true
      })
      .catch((reason: unknown) => {
        setApiWarning(
          reason instanceof Error
            ? reason.message
            : 'Não foi possível salvar as alterações na API.',
        )
        return false
      })
    queue.current = operation.then(() => undefined)
    return operation
  }, [])

  const synchronizeRemote = useCallback((requestedFamily?: Family) => {
    const operation = queue.current
      .then(async () => {
        await conectarLocal()
        const synchronized = await synchronizeFamily(requestedFamily ?? latestFamily.current)
        latestFamily.current = synchronized
        reducerDispatch({ type: 'replaceFamily', family: synchronized })
        setApiWarning('')
        return true
      })
      .catch((reason: unknown) => {
        setApiWarning(
          reason instanceof Error ? reason.message : 'Não foi possível sincronizar com a API.',
        )
        return false
      })
    queue.current = operation.then(() => undefined)
    return operation
  }, [])

  useEffect(() => {
    void synchronizeRemote()
  }, [synchronizeRemote])

  useEffect(() => {
    if (!initial.readable || family === initial.data) return
    let current = true
    persistFamily(family)
      .then(() => {
        if (current) setStorageWarning('')
      })
      .catch(() => {
        if (current)
          setStorageWarning('Não foi possível salvar neste aparelho. As mudanças podem se perder.')
      })
    return () => {
      current = false
    }
  }, [family, initial])
  const warning = apiWarning || storageWarning
  return (
    <Context.Provider
      value={{
        family,
        dispatch,
        synchronizeRemote,
        warning,
        dismissWarning: () => {
          setApiWarning('')
          setStorageWarning('')
        },
      }}
    >
      {children}
    </Context.Provider>
  )
}
