import { createContext, useContext, type PropsWithChildren } from 'react'
import type { ThemeId } from '@/domain/models'
import { themes } from './themes'

const ThemeContext = createContext(themes.kitty)

export function ThemeProvider({ id, children }: PropsWithChildren<{ id: ThemeId }>) {
  return <ThemeContext.Provider value={themes[id]}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
