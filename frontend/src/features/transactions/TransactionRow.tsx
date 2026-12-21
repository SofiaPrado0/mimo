import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { Tap } from '@/components/Button'
import { Typography } from '@/components/Typography'
import { categories } from '@/domain/categories'
import { shortDay } from '@/domain/dates'
import { isIncome, paymentLabel } from '@/domain/ledger'
import type { Transaction } from '@/domain/models'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { cardStyles } from '@/theme/cardStyles'
import { CategoryBadge } from './CategoryBadge'

export function TransactionRow({ entry, accountId }: { entry: Transaction; accountId?: string }) {
  const { profile, today, money, hidden, open } = useWorkspace()
  const { colors } = useTheme()
  const compact = useWindowDimensions().width < 365
  const card = !entry.destinationId && profile.cards.find((item) => item.id === entry.accountId)
  const incoming = isIncome(entry) || (!!accountId && entry.destinationId === accountId)
  const category = entry.categoryId ? categories[entry.categoryId].label : ''
  const method = paymentLabel(entry, profile.cards)
  const prefix = category && incoming && category !== entry.description ? category + ' · ' : ''
  const sign = hidden || (entry.destinationId && !accountId) ? '' : incoming ? '+ ' : '− '
  const value = sign + money(entry.amountCents)
  return (
    <Tap
      accessibilityLabel={'Editar ' + entry.description + ', ' + method + ', ' + value}
      style={[
        styles.row,
        { borderColor: colors.line },
        compact && { paddingVertical: 7, minHeight: 54 },
      ]}
      onPress={() => open({ name: 'transaction', entry })}
    >
      {entry.categoryId ? (
        <CategoryBadge id={entry.categoryId} size={compact ? 36 : 42} />
      ) : (
        <View style={[styles.transfer, { backgroundColor: colors.soft }]}>
          <Icon name="transfer" size={21} />
        </View>
      )}
      <View style={styles.copy}>
        <Typography numberOfLines={1} variant="bold" style={{ fontSize: compact ? 14 : 15 }}>
          {entry.description}
        </Typography>
        <View style={styles.meta}>
          {card && <Image source={cardStyles[card.styleId].image} style={styles.card} />}
          <Typography
            variant="small"
            numberOfLines={entry.destinationId ? 2 : 1}
            style={styles.method}
          >
            {prefix}
            {method}
          </Typography>
          <Typography variant="small">· {shortDay(entry.date, today)}</Typography>
        </View>
      </View>
      <Typography
        variant="amount"
        color={incoming ? colors.green : colors.ink}
        fit
        style={[styles.value, { fontSize: compact ? 13 : 15 }]}
      >
        {value}
      </Typography>
      <Icon name="edit" size={15} color={colors.muted} />
    </Tap>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 7, minHeight: 66, paddingVertical: 9, borderBottomWidth: 1 },
  transfer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  card: { width: 18, height: 11, borderRadius: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  method: { flexShrink: 1 },
  value: { maxWidth: '41%' },
})
