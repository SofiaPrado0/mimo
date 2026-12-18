import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

export function ProgressBar({ fraction, color }: { fraction: number; color: string }) {
  const { colors } = useTheme()
  return (
    <View
      style={[styles.track, { borderColor: colors.surfaceEdge, backgroundColor: colors.panel }]}
    >
      <View
        style={[
          styles.fill,
          { backgroundColor: color, width: `${Math.min(100, Math.max(0, fraction * 100))}%` },
        ]}
      />
    </View>
  )
}
const styles = StyleSheet.create({
  track: { height: 10, borderWidth: 1, borderRadius: 9, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8 },
})
