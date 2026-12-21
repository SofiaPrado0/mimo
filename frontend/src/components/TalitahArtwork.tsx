import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { illustrations, talitahDetails } from '@/theme/illustrations'

const art = illustrations.talitah
const portraitRatio = 608 / 809
const badgeRatio = 690 / 644
const trim = 96 / 1800

export function TalitahBanner({ calendar = false }: { calendar?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={calendar ? art.calendar : art.banner}
        resizeMode={calendar ? 'cover' : 'stretch'}
        style={styles.banner}
      />
      {!calendar && <Image source={art.mascot} resizeMode="contain" style={styles.portrait} />}
    </View>
  )
}

export function TalitahWallpaper({ frameWidth }: { frameWidth: number }) {
  const { width, height } = useWindowDimensions()
  const side = (width - frameWidth) / 2 - width * trim
  const badgeWidth = Math.min(side * 0.93, height * 0.6)
  const photoWidth = Math.min(side - 12, height * 0.72 * portraitRatio)

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={art.wallpaper} resizeMode="stretch" style={styles.banner} />
      {side >= 120 && (
        <>
          <Image
            source={talitahDetails.badge}
            resizeMode="contain"
            style={{
              position: 'absolute',
              left: width * trim + (side - badgeWidth) / 2,
              top: (height - badgeWidth / badgeRatio) / 2,
              width: badgeWidth,
              height: badgeWidth / badgeRatio,
            }}
          />
          <Image
            source={art.mascot}
            resizeMode="contain"
            style={{
              position: 'absolute',
              right: width * trim,
              bottom: height * 0.08,
              width: photoWidth,
              height: photoWidth / portraitRatio,
            }}
          />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  banner: { width: '100%', height: '100%' },
  portrait: { position: 'absolute', top: 0, right: '1%', width: '46%', height: '142%' },
})
