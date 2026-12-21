import type { PropsWithChildren } from 'react'
import { Image, Platform, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTheme } from '@/theme/ThemeProvider'
import { useUsers } from '@/state/UsersProvider'
import { TalitahWallpaper } from './TalitahArtwork'
import { Typography } from './Typography'
import { useFrameLayout } from './useFrameLayout'

export function Frame({ children }: PropsWithChildren) {
  const { id, art, colors, dark } = useTheme()
  const { warning } = useUsers()
  const { wide, frame } = useFrameLayout()
  const web = Platform.OS === 'web'
  const gingham = web && wide && (id === 'kitty' || id === 'snoopy')
  return (
    <View style={[styles.root, { backgroundColor: colors.background }, gingham && styles.gingham]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {wide && id === 'talitah' && <TalitahWallpaper frameWidth={frame.maxWidth} />}
      {wide && id !== 'talitah' && (
        <Image
          source={art.wallpaper}
          style={styles.wallpaper}
          resizeMode={web ? (id === 'kitty' ? 'contain' : 'cover') : 'stretch'}
        />
      )}
      <SafeAreaView
        style={[
          styles.surface,
          { backgroundColor: colors.paper, borderColor: colors.outline },
          wide && frame,
          wide && [styles.wide, { boxShadow: `5px 7px 0 ${colors.shadow}, 0 12px 64px #57304e22` }],
        ]}
      >
        {!!warning && (
          <Typography center variant="caption" style={styles.warning}>
            {warning}
          </Typography>
        )}
        {children}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  surface: { flex: 1, width: '100%', overflow: 'hidden' },
  wide: { borderRadius: 35, borderWidth: 2 },
  gingham: {
    backgroundColor: '#fff8f8',
    backgroundImage:
      'linear-gradient(90deg, #ff99b02e 50%, transparent 50%), linear-gradient(#ff99b02e 50%, transparent 50%)',
    backgroundSize: '50px 50px',
  },
  wallpaper: { position: 'absolute', width: '100%', height: '100%' },
  warning: { backgroundColor: '#fff1af', padding: 6, color: '#442723' },
})
