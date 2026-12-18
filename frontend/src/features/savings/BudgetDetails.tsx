import { StyleSheet, View } from 'react-native'
import { Banner } from '@/components/Banner'
import { ProgressBar } from '@/components/ProgressBar'
import { Typography } from '@/components/Typography'
import type { Budget } from '@/domain/savings'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { recommendation } from './guidance'

function BudgetLine({
  label,
  amount,
  bold = false,
}: {
  label: string
  amount: number
  bold?: boolean
}) {
  const { money } = useWorkspace()
  return (
    <View style={styles.line}>
      <Typography variant={bold ? 'amount' : 'caption'} style={styles.label}>
        {label}
      </Typography>
      <Typography variant={bold ? 'amount' : 'label'} fit style={styles.value}>
        {money(amount)}
      </Typography>
    </View>
  )
}

export function BudgetDetails({ budget }: { budget: Budget }) {
  const { money } = useWorkspace()
  const { colors } = useTheme()
  const { past, future, free, usage, allocated, paid, waiting } = budget
  const title = past
    ? 'Resultado do mês'
    : future
      ? 'Média prevista por dia'
      : 'Ainda pode gastar hoje'
  const amount = free < 0 ? -free : past ? free : budget.todayLeft
  const showHint = free < 0 || (!past && !future && budget.todaySpent > budget.perDay)

  return (
    <>
      <View style={styles.banner}>
        <Banner height={100}>
          <Typography variant="label">{free < 0 ? 'Falta para a meta' : title}</Typography>
          <Typography variant="title" fit style={styles.balance}>
            {money(amount)}
          </Typography>
        </Banner>
      </View>
      <View style={styles.group}>
        <BudgetLine
          label={future ? 'Entradas previstas' : 'Entradas recebidas'}
          amount={budget.income}
        />
        <BudgetLine label="Saídas registradas" amount={-budget.spent} />
        <BudgetLine label="Contas ainda previstas" amount={-budget.pending} />
        <BudgetLine label="Meta do mês" amount={-budget.target} />
        <View style={[styles.net, { borderColor: colors.line }]}>
          <BudgetLine
            label={free < 0 ? 'Valor em falta' : 'Livre no mês'}
            amount={Math.abs(free)}
            bold
          />
        </View>
        <ProgressBar fraction={usage} color={free < 0 ? '#ee5c78' : colors.accent} />
        <Typography variant="caption">
          {budget.available > 0
            ? Math.round(usage * 100) + '% do orçamento de gastos usado'
            : 'Sem verba livre para novas despesas'}
        </Typography>
        {allocated > 0 && (
          <Typography variant="caption">
            Contas previstas pagas • {money(Math.min(paid, allocated))} de {money(allocated)}
          </Typography>
        )}
        {waiting > 0 && (
          <Typography variant="caption">
            Entradas futuras de {money(waiting)} ficam fora da sugestão até a data prevista.
          </Typography>
        )}
      </View>
      {showHint && (
        <View style={[styles.note, { backgroundColor: colors.soft }]}>
          <Typography variant="caption" color={colors.ink}>
            {recommendation(budget, money)}
          </Typography>
        </View>
      )}
    </>
  )
}
const styles = StyleSheet.create({
  banner: { borderRadius: 19, overflow: 'hidden' },
  balance: { width: '100%', fontSize: 26 },
  group: { gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { flexShrink: 1 },
  value: { maxWidth: '52%' },
  net: { borderTopWidth: 1.4, paddingTop: 9, paddingBottom: 5 },
  note: { padding: 13, borderRadius: 14 },
})
