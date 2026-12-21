import type { ThemeId } from '@/domain/models'
import { illustrations, talitahDetails } from './illustrations'

const base = {
  ink: '#331e29',
  muted: '#76515e',
  accent: '#ff8dad',
  strong: '#b41b41',
  paper: '#fffcfc',
  banner: '#ffd4e1',
  panel: '#fff0f5',
  soft: '#ffe5ee',
  shadow: '#f293af',
  background: '#ffe6ee',
  line: '#ecdde0',
  green: '#117456',
  peach: '#ffafb9',
  surface: '#ffffff',
  cover: '#ffe5ee',
  danger: '#ac183e',
}

type Palette = typeof base

function makeTheme(id: ThemeId, title: string, palette: Partial<Palette>) {
  const colors = { ...base, ...palette }
  const dark = id === 'spider'
  const portrait = id === 'talitah'
  return {
    id,
    title,
    art: illustrations[id],
    dark,
    portrait,
    savingsIcon: portrait ? talitahDetails.purse : require('../../assets/brand/piggy.png'),
    titleFont: portrait ? 'DMSerifDisplay' : 'Fredoka',
    headingFont: portrait ? 'DMSerifItalic' : 'Fredoka',
    balanceHeight: portrait ? { small: 119, regular: 143 } : { small: 100, regular: 113 },
    colors: {
      ...colors,
      outline: dark ? '#9d2535' : colors.ink,
      button: dark ? '#d71931' : portrait ? colors.strong : colors.accent,
      buttonInk: dark || portrait ? '#ffffff' : colors.ink,
      buttonEdge: dark ? '#ff4955' : colors.ink,
      buttonShadow: dark ? '#7c1423' : colors.ink,
      surfaceEdge: dark ? '#974154' : colors.ink,
      nav: dark ? '#18121b' : colors.surface,
    },
  }
}

export const themes = {
  snoopy: makeTheme('snoopy', 'Agenda do Snoopy', {
    ink: '#372633',
    muted: '#785f6a',
    paper: '#fffdfc',
    background: '#fff6fa',
    banner: '#ffcddd',
    panel: '#fff2f6',
    accent: '#ff94b5',
    strong: '#ae2857',
    cover: '#fff6fa',
  }),
  kitty: makeTheme('kitty', 'Hello Kitty', {}),
  happy: makeTheme('happy', 'Happy', {
    ink: '#15304c',
    muted: '#496580',
    accent: '#7bd3f8',
    strong: '#146595',
    paper: '#fcfeff',
    banner: '#b5e6ff',
    panel: '#e7f7ff',
    soft: '#d8effe',
    shadow: '#82c6ea',
    background: '#cceeff',
    line: '#d4e4ef',
    green: '#137353',
    cover: '#ace2ff',
  }),
  spider: makeTheme('spider', 'Homem-Aranha', {
    ink: '#fff8f6',
    muted: '#cdc0c5',
    accent: '#ff414d',
    strong: '#ff8087',
    paper: '#100e13',
    surface: '#1d1921',
    banner: '#711027',
    panel: '#24161e',
    soft: '#392029',
    shadow: '#7d1424',
    background: '#09090e',
    line: '#54343e',
    green: '#72e6bf',
    peach: '#ff6673',
    cover: '#150f18',
    danger: '#ff8995',
  }),
  talitah: makeTheme('talitah', 'Talitah Sampaio', {
    ink: '#491624',
    muted: '#795043',
    accent: '#ffa9a5',
    strong: '#ac0b29',
    paper: '#fff9ef',
    banner: '#ffebce',
    panel: '#fff8ed',
    soft: '#fae5d9',
    shadow: '#d89b78',
    background: '#f8e6d1',
    line: '#e6cbbb',
    green: '#186347',
    peach: '#f79b92',
    surface: '#fffcf6',
    cover: '#fff0df',
    danger: '#a70d26',
  }),
} satisfies Record<ThemeId, ReturnType<typeof makeTheme>>

export type Theme = ReturnType<typeof makeTheme>
export const themeList = Object.values(themes)
