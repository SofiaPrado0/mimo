import { Image, StyleSheet, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Typography } from '@/components/Typography'
import type { CardStyleId } from '@/domain/cardStyles'
import { cardStyles } from '@/theme/cardStyles'
import { useTheme } from '@/theme/ThemeProvider'

interface Props {
  styleId: CardStyleId
  name?: string
  amount?: string
  large?: boolean
  onPress?: () => void
}

export function BankCard({ styleId, name, amount, large = false, onPress }: Props) {
  const style = cardStyles[styleId]
  const { dark } = useTheme()
  const label = name || style.name
  const content = (
    <View
      style={[
        styles.card,
        {
          borderRadius: large ? 23 : 15,
          borderColor: dark ? '#544453' : '#332330',
          padding: large ? 19 : 11,
        },
      ]}
    >
      <Image source={style.image} style={styles.art} resizeMode="stretch" />
      <Typography
        variant="bold"
        numberOfLines={1}
        color={style.text}
        style={{ fontSize: large ? 19 : 13 }}
      >
        {label}
      </Typography>
      {amount && (
        <Typography variant="display" color={style.text} fit style={{ fontSize: large ? 29 : 18 }}>
          {amount}
        </Typography>
      )}
    </View>
  )
  if (onPress)
    return (
      <Tap accessibilityLabel={label} onPress={onPress} style={styles.outer}>
        {content}
      </Tap>
    )
  return <View style={styles.outer}>{content}</View>
}

const styles = StyleSheet.create({
  outer: { width: '100%' },
  art: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  card: {
    aspectRatio: 200 / 118,
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    borderWidth: 1.7,
    borderBottomWidth: 3,
  },
})
