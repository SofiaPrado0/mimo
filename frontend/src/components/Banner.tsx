import type { PropsWithChildren } from 'react'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { TalitahBanner } from './TalitahArtwork'

export function Backdrop({ chart = false, opacity = 1 }: { chart?: boolean; opacity?: number }) {
  const { art } = useTheme()
  return (
    <Image
      source={chart ? art.chart : art.scene}
      resizeMode="stretch"
      style={[styles.background, { opacity }]}
    />
  )
}

export function Banner({
  calendar = false,
  children,
  height = 104,
}: PropsWithChildren<{ calendar?: boolean; height?: number }>) {
  const { portrait, art, colors } = useTheme()
  const width = useWindowDimensions().width
  const mascotHeight = Math.min(height, (width - 36) * 0.31)
  return (
    <View style={[styles.banner, { height, backgroundColor: colors.banner }]}>
      {portrait ? (
        <TalitahBanner calendar={calendar} />
      ) : (
        <>
          <Image source={art.banner} resizeMode="stretch" style={styles.background} />
          <Image
            source={calendar ? art.calendar : art.mascot}
            resizeMode="contain"
            style={[styles.mascot, { height: mascotHeight, width: mascotHeight * 1.36 }]}
          />
        </>
      )}
      <View style={[styles.content, portrait && { width: '48%' }]}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: { justifyContent: 'center', overflow: 'hidden' },
  background: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  mascot: { position: 'absolute', bottom: 0, right: '2%' },
  content: { marginLeft: '4.5%', width: '54%', gap: 4, alignItems: 'flex-start' },
})
