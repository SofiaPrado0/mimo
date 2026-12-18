import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type Dispatch,
  type PropsWithChildren,
} from 'react'
import { familyReducer, initialFamily, type FamilyAction } from '@/domain/family'
import type { Family } from '@/domain/models'
import { loadFamily, persistFamily } from '@/data/familyStorage'

interface FamilyStore {
  family: Family
  dispatch: Dispatch<FamilyAction>
  warning: string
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
  const [family, dispatch] = useReducer(familyReducer, initial.data)
  const [warning, setWarning] = useState(
    initial.readable ? '' : 'Não foi possível ler os dados locais. Esta sessão é temporária.',
  )
  useEffect(() => {
    if (!initial.readable || family === initial.data) return
    let current = true
    persistFamily(family)
      .then(() => {
        if (current) setWarning('')
      })
      .catch(() => {
        if (current)
          setWarning('Não foi possível salvar neste aparelho. As mudanças podem se perder.')
      })
    return () => {
      current = false
    }
  }, [family, initial])
  return <Context.Provider value={{ family, dispatch, warning }}>{children}</Context.Provider>
}
