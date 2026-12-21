import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { useTheme } from '@/theme/ThemeProvider'

const shapes = {
  transfer: <Path d="M3 8h17m-5-5 5 5-5 5M21 16H4m5-5-5 5 5 5" />,
  cal: (
    <>
      <Rect x="3" y="5" width="18" height="16" rx="4" />
      <Path d="M7.5 3v4m9-4v4M3 10h18M8 14h.1m4 0h.1m4 0h.1M8 17.5h.1m4 0h.1" />
    </>
  ),
  down: (
    <>
      <Path d="m6 9 6 6 6-6" />
    </>
  ),
  next: (
    <>
      <Path d="m9 5 7 7-7 7" />
    </>
  ),
  prev: (
    <>
      <Path d="m15 5-7 7 7 7" />
    </>
  ),
  paint: (
    <>
      <Path
        fill="#fffdf8"
        d="M21.8 11.3c0-5-4.6-9-10.2-9C5.5 2.3 1 7.1 2.1 13c1 5.7 7 9.7 11.7 8.3 2.8-.8 1.4-3 .7-4.7-.8-2.1.8-3.3 3-2.9 2.7.5 4.3.2 4.3-2.4Z"
      />
      <G strokeWidth=".7">
        <Circle cx="6.6" cy="12.7" r="1.5" fill="#6ad1ab" />
        <Circle cx="8.1" cy="7.8" r="1.5" fill="#ff839f" />
        <Circle cx="13.1" cy="6.5" r="1.5" fill="#ffdc59" />
        <Circle cx="17.2" cy="9.3" r="1.5" fill="#b498eb" />
      </G>
      <Circle cx="10.4" cy="16.7" r="1.35" fill="currentColor" stroke="none" />
    </>
  ),
  eye: (
    <>
      <Path d="M1.8 12S5.3 4.9 12 4.9 22.2 12 22.2 12 18.7 19.1 12 19.1 1.8 12 1.8 12Z" />
      <Circle cx="12" cy="12" r="3.2" />
    </>
  ),
  hidden: (
    <>
      <Path d="m3 3 18 18M9.5 5.4C17 3.6 22 12 22 12s-.7 1.5-2.5 3.2M6 6.9C3.5 8.5 2 12 2 12s4 7.2 10 7.2c2 0 3.7-.7 5-1.4M10 10a3 3 0 0 0 4 4" />
    </>
  ),
  income: (
    <>
      <Path d="M5 19 19 5M5 7v12h12" />
    </>
  ),
  expense: (
    <>
      <Path d="M5 19 19 5M7 5h12v12" />
    </>
  ),
  home: (
    <>
      <Path d="m2.6 10.7 8-7.4q1.4-1.3 2.8 0l8 7.4q1.4 1.7-1.2 2.2v5.7c0 1.7-1.2 2.7-2.8 2.7H6.6c-1.6 0-2.8-1-2.8-2.7v-5.7q-2.6-.5-1.2-2.2Z" />
      <Path fill="white" strokeWidth="1.5" d="M12 12.2c-1.7-2.5-6 .2 0 4.3 6-4.1 1.7-6.8 0-4.3Z" />
    </>
  ),
  cards: (
    <>
      <Rect x="2" y="4.2" width="20" height="15.6" rx="3.5" />
      <Path d="M2 9.5h20M6 15.2h4" />
    </>
  ),
  list: (
    <>
      <Path d="M4.5 4.6q0-2.5 2.5-2.5h10q2.5 0 2.5 2.5v16.9l-3.7-2.1-3.8 2.2-3.8-2.2-3.7 2.1Z" />
      <Path d="M8.5 7h7m-7 4h7m-7 4h3" />
    </>
  ),
  stats: (
    <>
      <Path d="M10.3 2.3a9.8 9.8 0 1 0 11.4 11.4H10.3Z" />
      <Path d="M14 2.2v7.9h7.8A10 10 0 0 0 14 2.2Z" />
    </>
  ),
  plus: (
    <>
      <Path d="M4 12h16M12 4v16" />
    </>
  ),
  close: (
    <>
      <Path d="m5 5 14 14M5 19 19 5" />
    </>
  ),
  check: (
    <>
      <Path d="m4 12 5 5L20 6" />
    </>
  ),
  edit: (
    <>
      <Path d="m4 15 12-12q1.4-1.3 3 0l2 2q1.3 1.4-.2 3L9 20l-6 1Zm10-10 5 5" />
    </>
  ),
  search: (
    <>
      <Circle cx="10.5" cy="10.5" r="7.5" />
      <Path d="m16 16 5 5" />
    </>
  ),
  pix: (
    <>
      <Path d="m9.5 3-7 7q-2 2 0 4l7 7q2.5 2 5 0l7-7q2-2 0-4l-7-7q-2.5-2-5 0Z" fill="#9be0d0" />
      <Path d="M5 7.5h2.5l4.5 4.4 4.5-4.4H19M5 16.5h2.5l4.5-4.4 4.5 4.4H19" />
    </>
  ),
  cash: (
    <>
      <Rect x="1.7" y="5" width="20.6" height="14" rx="2" fill="#a9e2b7" />
      <Circle cx="12" cy="12" r="3.3" fill="white" />
      <Path d="M5 12h.1m13.8 0h.1" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="7.5" r="4.3" />
      <Path d="M3.5 21c0-8 17-8 17 0Z" />
    </>
  ),
  share: (
    <>
      <Path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
    </>
  ),
}

export type IconName = keyof typeof shapes

interface IconProps {
  name: IconName
  size?: number
  color?: string
  fill?: string
  weight?: number
}

export function Icon({ name, size = 21, color, fill = 'none', weight = 2 }: IconProps) {
  const { colors, dark } = useTheme()
  const outlined = name === 'pix' || name === 'cash' || name === 'paint'
  const stroke = color ?? (dark && outlined ? '#332332' : colors.ink)
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke={stroke}
      color={stroke}
      fill={fill}
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </Svg>
  )
}
