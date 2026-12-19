import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Backdrop } from '@/components/Banner'
import { Button } from '@/components/Button'
import { AmountField, Field, ErrorMessage } from '@/components/Fields'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { monthLabel } from '@/domain/dates'
import { createId } from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import { calculateBudget, updateBillReserve } from '@/domain/savings'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { recommendation } from './guidance'
import { Piggy } from './SavingsLink'
import { useBudget } from './useBudget'

export function PlanEditor({ onFinish }: { onFinish: () => void }) {
  const { colors } = useTheme()
  const { month, today, entries, money } = useWorkspace()
  const { dispatch } = useFamily()
  const { plan, budget } = useBudget()
  const [id] = useState(() => plan?.id ?? createId())
  const [name, setName] = useState(plan?.name ?? '')
  const [target, setTarget] = useState(plan ? editableAmount(plan.targetCents) : '')
  const [bills, setBills] = useState(budget.pending ? editableAmount(budget.pending) : '')
  const [error, setError] = useState('')
  const targetCents = parseCents(target)
  const pending = bills.trim() ? parseCents(bills) : 0
  const nextPlan = {
    id,
    name: name.trim(),
    targetCents: targetCents ?? 0,
    billsCents: updateBillReserve(budget, pending ?? 0),
  }
  const preview = calculateBudget(month, today, entries, nextPlan)
  const presets = [5, 10, 20].filter((rate) => Math.floor((budget.income * rate) / 100) > 0)
  const confirmLabel = budget.past ? 'Comparar com a meta' : 'Ativar modo economia'
  async function submit() {
    if (!targetCents) return setError('Informe uma meta entre R$ 0,01 e R$ 9.999.999,99.')
    if (pending === null) return setError('Confira o valor das contas que faltam.')
    if (await dispatch({ type: 'setPlan', month, plan: nextPlan })) onFinish()
  }
  return (
    <Sheet title={plan ? 'Editar meta' : 'Modo economia'} onBack={plan ? onFinish : undefined}>
      <View style={[styles.banner, { backgroundColor: colors.soft, borderColor: colors.shadow }]}>
        <View style={styles.decoration}>
          <Backdrop opacity={0.15} />
        </View>
        <Piggy size={53} />
        <View style={styles.label}>
          <Typography variant="display">{monthLabel(month)}</Typography>
          <Typography variant="small">
            Entradas {budget.future ? 'previstas' : 'recebidas'} • {money(budget.income)}
          </Typography>
        </View>
      </View>
      <AmountField
        label="Quanto quer guardar no mês?"
        value={target}
        onChangeText={setTarget}
        compact
      />
      {presets.length > 0 && (
        <View style={styles.presets}>
          {presets.map((rate) => (
            <Button
              key={rate}
              kind="small"
              title={rate + '%'}
              onPress={() => setTarget(editableAmount(Math.floor((budget.income * rate) / 100)))}
            />
          ))}
          <Typography variant="small">das entradas</Typography>
        </View>
      )}
      <Field
        label="Nome da meta (opcional)"
        placeholder="Ex. Viagem em família"
        maxLength={32}
        value={name}
        onChangeText={setName}
      />
      <Field
        label="Contas que ainda vai pagar (R$)"
        keyboardType="decimal-pad"
        value={bills}
        maxLength={14}
        placeholder="0,00"
        onChangeText={setBills}
      />
      <Typography variant="caption">
        Inclua só o que falta lançar, como aluguel e internet. Ao pagar, marque a saída como conta
        prevista.
      </Typography>
      <View style={[styles.preview, { backgroundColor: colors.soft }]}>
        <Typography variant="caption" color={colors.ink} accessibilityLiveRegion="polite">
          {targetCents && pending !== null
            ? recommendation(preview, money)
            : 'O Mimo desconta a meta e as contas antes de calcular a sugestão diária.'}
        </Typography>
      </View>
      <ErrorMessage message={error} />
      <Button title={plan ? 'Salvar meta' : confirmLabel} onPress={submit} />
    </Sheet>
  )
}

const styles = StyleSheet.create({
  decoration: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '48%' },
  banner: {
    minHeight: 83,
    padding: 12,
    borderRadius: 19,
    borderWidth: 1.4,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  label: { flex: 1, gap: 3 },
  presets: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  preview: { borderRadius: 14, padding: 14 },
})
