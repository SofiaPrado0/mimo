import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Typography } from '@/components/Typography'
import { shortDay } from '@/domain/dates'
import { isIncome, paymentName } from '@/domain/ledger'
import type { Transaction } from '@/domain/models'
import { useCategories } from '@/state/CategoriesProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { cardStyles } from '@/theme/cardStyles'
import { CategoryBadge } from './CategoryBadge'

export function TransactionRow({ entry }: { entry: Transaction }) {
  const { profile, today, money, hidden, open } = useWorkspace()
  const { colors } = useTheme()
  const { labelFor } = useCategories()
  const compact = useWindowDimensions().width < 365
  const card = profile.cards.find((item) => item.id === entry.paymentId)
  const incoming = isIncome(entry)
  const category = labelFor(entry.categoryId)
  const method = paymentName(entry.paymentId, profile.cards)
  const prefix = incoming && category !== entry.description ? category + ' · ' : ''
  const sign = hidden ? '' : incoming ? '+ ' : '− '
  const value = sign + money(entry.amountCents)
  return (
    <Tap
      accessibilityLabel={entry.description + ', ' + value}
      style={[
        styles.row,
        { borderColor: colors.line },
        compact && { paddingVertical: 7, minHeight: 54 },
      ]}
      onPress={() => open({ name: 'transaction', entry })}
    >
      <CategoryBadge id={entry.categoryId} size={compact ? 36 : 42} />
      <View style={styles.copy}>
        <Typography numberOfLines={1} variant="bold" style={{ fontSize: compact ? 14 : 15 }}>
          {entry.description}
        </Typography>
        <View style={styles.meta}>
          {card && <Image source={cardStyles[card.styleId].image} style={styles.card} />}
          <Typography variant="small" numberOfLines={1} style={styles.method}>
            {prefix}
            {method}
          </Typography>
          <Typography variant="small">
            ·{' '}
            {entry.installmentGroupId
              ? `Parcela ${entry.installmentNumber}/${entry.installmentCount} · ${shortDay(entry.date, today)}`
              : shortDay(entry.date, today)}
          </Typography>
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
    </Tap>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, minHeight: 66, paddingVertical: 9, borderBottomWidth: 1 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  card: { width: 18, height: 11, borderRadius: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  method: { flexShrink: 1 },
  value: { maxWidth: '41%' },
})
