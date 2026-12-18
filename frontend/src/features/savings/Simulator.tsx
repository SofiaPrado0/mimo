import { useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { AmountField } from '@/components/Fields'
import { Typography } from '@/components/Typography'
import { parseCents } from '@/domain/money'
import type { Budget } from '@/domain/savings'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { purchaseFeedback } from './guidance'

export function Simulator({ budget }: { budget: Budget }) {
  const { money } = useWorkspace()
  const { colors } = useTheme()
  const [purchase, setPurchase] = useState('')
  const result = purchase.trim()
    ? purchaseFeedback(budget, parseCents(purchase), money)
    : 'Digite um valor para testar sem lançar a despesa.'
  return (
    <View style={[styles.simulator, { backgroundColor: colors.soft }]}>
      <Typography variant="display">Essa compra cabe?</Typography>
      <AmountField
        compact
        accessibilityLabel="Valor da compra simulada"
        value={purchase}
        onChangeText={setPurchase}
      />
      <Typography variant="caption" color={colors.ink} accessibilityLiveRegion="polite">
        {result}
      </Typography>
    </View>
  )
}

const styles = StyleSheet.create({ simulator: { borderRadius: 17, padding: 15, gap: 6 } })
