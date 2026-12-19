import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { monthLabel } from '@/domain/dates'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { BudgetDetails } from './BudgetDetails'
import { PlanEditor } from './PlanEditor'
import { Simulator } from './Simulator'
import { useBudget } from './useBudget'

export function SavingsSheet() {
  const { month, close, navigate, open, money } = useWorkspace()
  const { dispatch } = useFamily()
  const { plan, budget } = useBudget()
  const [view, setView] = useState<'details' | 'edit' | 'stop'>('details')
  const [expanded, setExpanded] = useState(false)
  const period = monthLabel(month).toLowerCase()
  const details = () => setView('details')
  const current = !budget.future && !budget.past

  if (!plan || view === 'edit') return <PlanEditor onFinish={details} />
  if (view === 'stop')
    return (
      <ConfirmSheet
        title="Desativar o modo?"
        message={`Isso remove a meta e a previsão de contas de ${period} deste perfil. Os lançamentos serão mantidos.`}
        action="Desativar neste mês"
        onCancel={details}
        onConfirm={async () => {
          if (await dispatch({ type: 'setPlan', month })) close()
        }}
      />
    )

  return (
    <Sheet title="Modo economia">
      <View style={styles.heading}>
        <View style={styles.name}>
          <Typography variant="display" numberOfLines={2}>
            {plan.name || 'Minha meta'}
          </Typography>
          <Typography variant="caption">{period}</Typography>
        </View>
        <Button title="Editar" icon="edit" kind="link" onPress={() => setView('edit')} />
      </View>
      <BudgetDetails budget={budget} />
      {!budget.past && <Simulator budget={budget} />}
      {!budget.income && (
        <Button
          title="Registrar uma entrada"
          icon="plus"
          onPress={() => open({ name: 'transaction', type: 'income' })}
        />
      )}
      {budget.spent > 0 && (
        <Button
          title="Conferir saídas do mês"
          kind="link"
          after="next"
          onPress={() => navigate('list', { type: 'expense' })}
        />
      )}
      <View style={styles.method}>
        <Button
          kind="link"
          title="Como o Mimo calcula?"
          icon={expanded ? 'down' : 'next'}
          onPress={() => setExpanded(!expanded)}
        />
        {expanded && (
          <>
            <Typography variant="caption">
              O valor livre é a soma das entradas menos as saídas, as contas pendentes e a meta
              deste mês.
            </Typography>
            {current && (
              <Typography variant="caption">
                O Mimo divide o valor livre no início do dia pelos dias restantes do mês, incluindo
                hoje. Depois desconta os gastos de hoje que ficaram fora das contas previstas.
              </Typography>
            )}
            {current && (
              <Typography variant="caption">
                Referência de hoje • {money(budget.perDay)}
                {'\n'}Já usado hoje • {money(budget.todaySpent)}
              </Typography>
            )}
            {budget.future && (
              <Typography variant="caption">
                A média usa todos os lançamentos previstos no mês e o número de dias dele.
              </Typography>
            )}
            <Typography variant="caption">
              A meta vale apenas para este mês. O Mimo ajuda a planejar e não movimenta dinheiro.
            </Typography>
          </>
        )}
      </View>
      <Button title="Desativar modo economia" kind="danger" onPress={() => setView('stop')} />
    </Sheet>
  )
}
const styles = StyleSheet.create({
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
  method: { alignItems: 'flex-start', gap: 7 },
})
