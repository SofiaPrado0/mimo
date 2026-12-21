import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import type { ReactNode } from 'react'
import { useTheme } from '@/theme/ThemeProvider'
import { Typography } from './Typography'

interface Props {
  title: string
  large?: boolean
  sticker?: 'first' | 'second' | 'none'
  children?: ReactNode
}

export function SectionTitle({ title, children, large, sticker = 'first' }: Props) {
  const compact = useWindowDimensions().width < 365
  const { art, colors, id, portrait } = useTheme()
  return (
    <View style={styles.row}>
      <View style={styles.title}>
        <Typography
          accessibilityRole="header"
          variant={large ? 'title' : 'heading'}
          fit
          style={[styles.label, compact && { fontSize: large ? 21 : 17 }]}
        >
          {title}
        </Typography>
        {sticker !== 'none' && (
          <Image
            source={art[sticker]}
            resizeMode="contain"
            style={[
              styles.sticker,
              portrait && { width: 27, height: 25, borderRadius: 0 },
              compact && { width: 18, height: 18 },
              id === 'happy' && { backgroundColor: colors.banner },
            ]}
          />
        )}
      </View>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  title: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  label: { flexShrink: 1 },
  sticker: { width: 22, height: 22, borderRadius: 11 },
})
