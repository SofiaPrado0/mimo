import { StyleSheet, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { monthOf } from '@/domain/dates'
import type { Transaction } from '@/domain/models'
import { calculateBudget } from '@/domain/savings'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'

interface Props {
  draft: Transaction
  onToggle: () => void
}

export function ExpenseImpact({ draft, onToggle }: Props) {
  const { profile, today, money } = useWorkspace()
  const { colors } = useTheme()
  const month = monthOf(draft.date)
  const plan = profile.plans[month]
  if (!plan) return null
  const rest = profile.transactions.filter((t) => t.id !== draft.id)
  const before = calculateBudget(month, today, rest, plan)
  const after = calculateBudget(month, today, [...rest, draft], plan)
  const checked = draft.billPlanId === plan.id
  const sameDay = draft.date === today
  function feedback() {
    if (after.free < 0) return `Faltariam ${money(-after.free)} para a meta e as contas.`
    if (sameDay && after.todaySpent > after.perDay)
      return `Acima da sugestão de hoje. Restam ${money(after.free)} livres no mês.`
    const daily = sameDay ? ` • ${money(after.todayLeft)} para hoje` : ''
    return `${money(after.free)} livres no mês${daily}.`
  }
  return (
    <View style={styles.group}>
      {(before.pending > 0 || checked) && (
        <Tap
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          onPress={onToggle}
          style={styles.choice}
        >
          <View
            style={[
              styles.check,
              {
                backgroundColor: checked ? colors.button : colors.surface,
                borderColor: colors.surfaceEdge,
              },
            ]}
          >
            {checked && <Icon name="check" size={16} color={colors.buttonInk} weight={3} />}
          </View>
          <Typography variant="caption" color={colors.ink} style={styles.label}>
            Conta prevista na meta ({money(before.pending)} pendentes)
          </Typography>
        </Tap>
      )}
      <View style={[styles.note, { backgroundColor: colors.soft }]}>
        <Typography variant="label" color={colors.strong}>
          Modo economia
        </Typography>
        <Typography variant="caption" color={colors.ink}>
          {feedback()}
        </Typography>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  choice: { flexDirection: 'row', justifyContent: 'flex-start', gap: 8, minHeight: 30 },
  check: {
    width: 21,
    height: 21,
    borderWidth: 1.4,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
  note: { borderRadius: 15, padding: 12, gap: 3 },
})
