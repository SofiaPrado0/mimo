import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { TalitahBanner } from '@/components/TalitahArtwork'
import { Typography } from '@/components/Typography'
import { useTheme } from '@/theme/ThemeProvider'
import type { Theme } from '@/theme/themes'

interface Props {
  theme: Theme
  height: number
  onPress: () => void
}

export function ThemeTile({ theme, height, onPress }: Props) {
  const compact = useWindowDimensions().width < 365
  const current = useTheme()
  const selected = current.id === theme.id
  const { colors, art, title, portrait } = theme
  return (
    <Tap
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.outer,
        portrait && { width: '100%' },
        { borderColor: selected ? colors.accent : 'transparent' },
      ]}
    >
      <View style={[styles.tile, { backgroundColor: colors.paper, borderColor: colors.outline }]}>
        <View style={[styles.art, { height, backgroundColor: colors.banner }]}>
          {portrait ? (
            <>
              <TalitahBanner />
              <View style={styles.caption}>
                <Typography
                  fit
                  color={colors.strong}
                  style={{ fontFamily: theme.headingFont, fontSize: compact ? 16 : 20 }}
                >
                  {title}
                </Typography>
                <Typography fit variant="small" color={colors.ink}>
                  Sampaio Girls
                </Typography>
              </View>
            </>
          ) : (
            <>
              <Image source={art.banner} resizeMode="stretch" style={styles.banner} />
              <Image
                source={art.mascot}
                resizeMode="contain"
                style={{ height: height * 0.96, width: height * 1.31 }}
              />
            </>
          )}
          {selected && (
            <View
              style={[styles.tick, { borderColor: colors.ink, backgroundColor: colors.surface }]}
            >
              <Icon name="check" color={colors.ink} size={15} weight={2.8} />
            </View>
          )}
        </View>
        {!portrait && (
          <Typography
            variant="label"
            center
            fit
            color={colors.ink}
            style={[styles.name, compact && { fontSize: 12 }]}
          >
            {title}
          </Typography>
        )}
      </View>
    </Tap>
  )
}

const styles = StyleSheet.create({
  outer: { width: '49%', padding: 2, borderRadius: 21, borderWidth: 2.5 },
  tile: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    width: '100%',
  },
  art: { alignItems: 'center', justifyContent: 'flex-end' },
  banner: { position: 'absolute', width: '100%', height: '100%' },
  caption: {
    alignSelf: 'flex-start',
    marginLeft: '5%',
    height: '100%',
    width: '46%',
    justifyContent: 'center',
  },
  tick: {
    position: 'absolute',
    width: 22,
    height: 22,
    top: 6,
    right: 6,
    borderRadius: 12,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { paddingHorizontal: 4, marginVertical: 6 },
})
