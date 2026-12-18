import { Image, StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { Backdrop } from './Banner'
import { Button } from './Button'
import { Typography } from './Typography'

interface Props {
  title: string
  description: string
  action: string
  onPress: () => void
  compact?: boolean
}

export function EmptyState({ title, description, action, onPress, compact }: Props) {
  const { art, colors } = useTheme()
  return (
    <View style={styles.content}>
      {!compact && (
        <View style={[styles.art, { backgroundColor: colors.cover }]}>
          <Backdrop />
          <Image source={art.mascot} style={styles.mascot} resizeMode="contain" />
        </View>
      )}
      {!!title && (
        <Typography variant="display" center>
          {title}
        </Typography>
      )}
      <Typography center variant="caption" style={styles.description}>
        {description}
      </Typography>
      <Button title={action} icon="plus" kind="small" onPress={onPress} />
    </View>
  )
}
const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 11, paddingVertical: 16 },
  art: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 140,
    width: '95%',
    overflow: 'hidden',
    borderRadius: 24,
    marginBottom: 5,
  },
  mascot: { width: 166, height: 121 },
  description: { maxWidth: 260, fontSize: 14 },
})
