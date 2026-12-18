import { StyleSheet, View } from 'react-native'
import { Tap } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { Icon } from '@/components/Icon'
import { ProgressBar } from '@/components/ProgressBar'
import { SectionTitle } from '@/components/SectionTitle'
import { Typography } from '@/components/Typography'
import { categories } from '@/domain/categories'
import { categoryTotals } from '@/domain/ledger'
import { SavingsLink } from '@/features/savings/SavingsLink'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { Donut } from './Donut'

export function SummaryScreen() {
  const { entries, money, totals, navigate, open } = useWorkspace()
  const segments = categoryTotals(entries)
  return (
    <>
      <SectionTitle title="Resumo" large />
      <SavingsLink />
      {segments.length ? (
        <>
          <Donut segments={segments} total={money(totals.expenses)} />
          <View>
            <SectionTitle title="Gastos por categoria" sticker="second" />
            {segments.map(({ id, amount, share }) => {
              const { label, color } = categories[id]
              const percent = (Math.round(share * 1000) / 10).toString().replace('.', ',') + '%'
              return (
                <Tap
                  key={id}
                  accessibilityLabel={label + ', ' + percent}
                  style={styles.category}
                  onPress={() => navigate('list', { category: id, type: 'expense' })}
                >
                  <View style={styles.row}>
                    <View style={[styles.dot, { backgroundColor: color }]} />
                    <Typography variant="bold" fit style={styles.label}>
                      {label}
                    </Typography>
                    <Typography variant="small">{percent}</Typography>
                    <View style={styles.spacer} />
                    <Typography variant="label" fit style={styles.amount}>
                      {money(amount)}
                    </Typography>
                    <Icon name="next" size={14} />
                  </View>
                  <ProgressBar fraction={share} color={color} />
                </Tap>
              )
            })}
          </View>
        </>
      ) : (
        <EmptyState
          title="Sem gastos por aqui"
          description="Suas saídas aparecerão aqui, agrupadas por categoria."
          action="Novo lançamento"
          onPress={() => open({ name: 'transaction' })}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  category: { alignItems: 'stretch', gap: 8, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flexShrink: 1 },
  amount: { maxWidth: '41%' },
  dot: { width: 12, height: 12, borderRadius: 7, borderWidth: 1, borderColor: '#302432' },
  spacer: { flex: 1 },
})
