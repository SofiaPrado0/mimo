import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { AmountField, ErrorMessage } from '@/components/Fields'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { walletId } from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import { useUsers } from '@/state/UsersProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'

export function BalancesSheet() {
  const { profile, money, current, open, close } = useWorkspace()
  const { dispatch, saving } = useUsers()
  const { colors } = useTheme()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(
    profile.openingCents ? editableAmount(profile.openingCents) : '',
  )
  const [error, setError] = useState('')

  async function save() {
    const openingCents = value.trim() ? parseCents(value) : 0
    if (openingCents === null) return setError('Confira o valor do saldo inicial.')
    if (await dispatch({ type: 'setOpening', openingCents })) setEditing(false)
  }

  if (editing)
    return (
      <Sheet title="Saldo inicial" onBack={() => setEditing(false)}>
        <AmountField label="Sem cartão" value={value} onChangeText={setValue} />
        <Typography variant="caption">
          Informe quanto já tinha fora dos cartões antes do primeiro lançamento. Esse valor entra no
          saldo atual e fica fora das receitas do mês.
        </Typography>
        <ErrorMessage message={error} />
        <Button title="Salvar saldo inicial" disabled={saving} onPress={save} />
      </Sheet>
    )

  return (
    <Sheet title="Meus saldos">
      <View style={styles.row}>
        <Typography variant="display">Saldo de hoje</Typography>
        <Typography variant="amount">{money(current.balance)}</Typography>
      </View>
      <Typography variant="caption">
        O saldo soma os valores iniciais e todos os lançamentos até hoje. Toque em uma conta para
        editar seu saldo inicial.
      </Typography>
      {[
        { id: walletId, name: 'Sem cartão', openingCents: profile.openingCents },
        ...profile.cards,
      ].map((item) => (
        <Tap
          key={item.id}
          style={[styles.row, styles.account, { backgroundColor: colors.soft }]}
          onPress={() => {
            if (item.id === walletId) setEditing(true)
            else open({ name: 'card', card: profile.cards.find((c) => c.id === item.id) })
          }}
        >
          <View style={styles.name}>
            <Typography variant="bold" fit>
              {item.name}
            </Typography>
            <Typography variant="small" fit>
              Inicial • {money(item.openingCents)}
            </Typography>
          </View>
          <Typography variant="amount" fit>
            {money(current.accounts.get(item.id) ?? 0)}
          </Typography>
          <Icon name="edit" size={16} />
        </Tap>
      ))}
      <Button kind="secondary" title="Voltar ao início" onPress={close} />
    </Sheet>
  )
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  name: { flex: 1, gap: 4 },
  account: { borderRadius: 16, padding: 14 },
})
