import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import { fetchCategories, type ApiCategory } from '@/api/categories'
import { categories, type CategoryId, type EntryType } from '@/domain/categories'

interface CategoryStore {
  items: ApiCategory[]
  labelFor: (id: CategoryId) => string
  source: 'api' | 'local' | 'loading'
}

const localCategories = (Object.keys(categories) as CategoryId[]).map((id) => ({
  id,
  label: categories[id].label,
  type: categories[id].type,
}))

const Context = createContext<CategoryStore | null>(null)

export function CategoriesProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<ApiCategory[]>(localCategories)
  const [source, setSource] = useState<CategoryStore['source']>('loading')

  useEffect(() => {
    let active = true
    fetchCategories()
      .then((loaded) => {
        if (active) {
          setItems(loaded)
          setSource('api')
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSource('local')
          console.warn(
            'Não foi possível carregar categorias da API; usando categorias locais.',
            error,
          )
        }
      })
    return () => {
      active = false
    }
  }, [])

  const store: CategoryStore = {
    items,
    source,
    labelFor: (id) => items.find((item) => item.id === id)?.label ?? categories[id].label,
  }

  return <Context.Provider value={store}>{children}</Context.Provider>
}

export function useCategories() {
  const store = useContext(Context)
  if (!store) throw new Error('CategoriesProvider ausente')
  return store
}

export function categoriesOfType(items: ApiCategory[], type: EntryType) {
  return items.filter((item) => item.type === type)
}
