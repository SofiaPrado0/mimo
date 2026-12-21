import { Text, type TextProps } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

const variants = {
  title: { fontSize: 25, letterSpacing: -0.45 },
  heading: { fontSize: 21, letterSpacing: -0.3 },
  display: { fontSize: 18 },
  body: { fontFamily: 'Nunito', fontSize: 15 },
  bold: { fontFamily: 'NunitoBold', fontSize: 15 },
  label: { fontFamily: 'NunitoHeavy', fontSize: 14 },
  caption: { fontFamily: 'Nunito', fontSize: 13 },
  small: { fontFamily: 'NunitoBold', fontSize: 12 },
  amount: { fontFamily: 'NunitoHeavy', fontSize: 16, letterSpacing: -0.35 },
}

interface Props extends TextProps {
  variant?: keyof typeof variants
  color?: string
  fit?: boolean
  center?: boolean
}

export function Typography({
  variant = 'body',
  color,
  fit = false,
  center = false,
  style,
  ...rest
}: Props) {
  const { colors, titleFont, headingFont } = useTheme()
  const defaultColor = variant === 'caption' || variant === 'small' ? colors.muted : colors.ink
  return (
    <Text
      maxFontSizeMultiplier={1.5}
      adjustsFontSizeToFit={fit}
      numberOfLines={fit ? 1 : undefined}
      minimumFontScale={0.68}
      style={[
        variants[variant],
        variant === 'title' && { fontFamily: titleFont },
        (variant === 'heading' || variant === 'display') && { fontFamily: headingFont },
        { color: color ?? defaultColor, includeFontPadding: false },
        center && { textAlign: 'center' },
        style,
      ]}
      {...rest}
    />
  )
}
