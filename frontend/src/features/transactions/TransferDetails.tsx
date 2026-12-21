import { StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { Typography } from '@/components/Typography'
import { accountBalances, accountName } from '@/domain/ledger'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { AccountChoices } from './AccountChoices'
import type { useTransactionForm } from './useTransactionForm'

export function TransferDetails({ form }: { form: ReturnType<typeof useTransactionForm> }) {
  const { profile, open, money } = useWorkspace()
  const { colors } = useTheme()
  if (!profile.cards.length)
    return (
      <>
        <Typography>Adicione um cartão para transferir entre ele e o saldo sem cartão.</Typography>
        <Button title="Adicionar cartão" kind="secondary" onPress={() => open({ name: 'card' })} />
      </>
    )
  const rest = profile.transactions.filter((entry) => entry.id !== form.draft.id)
  const before = accountBalances({ ...profile, transactions: rest }, form.date)
  const remaining = (before.accounts.get(form.account) ?? 0) - form.draft.amountCents
  return (
    <>
      <AccountChoices label="Origem" selected={form.account} onChange={form.changeAccount} />
      <AccountChoices
        label="Destino"
        selected={form.destination}
        onChange={form.setDestination}
        exclude={form.account}
      />
      <View style={[styles.note, { backgroundColor: colors.soft }]}>
        {!!form.destination && (
          <View style={styles.row}>
            <View style={styles.detail}>
              <Typography variant="bold" fit>
                {accountName(form.account, profile.cards)} →{' '}
                {accountName(form.destination, profile.cards)}
              </Typography>
              <Typography variant="label">{money(form.draft.amountCents)}</Typography>
            </View>
            <Button
              title="Inverter"
              kind="small"
              onPress={() => form.changeAccount(form.destination)}
            />
          </View>
        )}
        {form.destination && remaining < 0 && form.draft.amountCents > 0 ? (
          <Typography variant="label" color={colors.danger}>
            A origem ficará com saldo negativo de {money(-remaining)} na data escolhida.
          </Typography>
        ) : (
          <Typography variant="caption" color={colors.ink}>
            A transferência mantém o saldo total e fica fora das receitas e despesas.
          </Typography>
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  note: { gap: 8, padding: 12, borderRadius: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detail: { flex: 1, gap: 2 },
})
