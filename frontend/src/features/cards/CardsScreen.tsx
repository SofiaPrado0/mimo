import { StyleSheet, View } from 'react-native'
import { Button, CircleButton } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { SectionTitle } from '@/components/SectionTitle'
import { Typography } from '@/components/Typography'
import { monthName } from '@/domain/dates'
import { balances, involves } from '@/domain/ledger'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { BankCard } from './BankCard'

export function CardsScreen() {
  const { profile, month, card, entries, open, selectCard, money, current } = useWorkspace()
  const cards = profile.cards
  const newCard = () => open({ name: 'card' })
  if (!card)
    return (
      <>
        <SectionTitle title="Meus cartões" large />
        <EmptyState
          title="Qual se parece com o seu?"
          description="Escolha uma imagem, dê um apelido e informe o saldo inicial se quiser."
          action="Escolher cartão"
          onPress={newCard}
        />
      </>
    )
  const index = cards.indexOf(card)
  const movements = entries.filter((t) => involves(t, card.id))
  const { income, expenses } = balances(movements)
  const amount = money(current.accounts.get(card.id) ?? 0)
  function move(by: number) {
    selectCard(cards[(index + by + cards.length) % cards.length].id)
  }
  return (
    <>
      <SectionTitle title="Meus cartões" large>
        <Button icon="plus" title="Novo cartão" kind="small" onPress={newCard} />
      </SectionTitle>
      <View style={styles.group}>
        <Typography variant="label">Saldo de hoje</Typography>
        <BankCard styleId={card.styleId} large name={card.name} amount={amount} />
        {cards.length > 1 && (
          <View style={styles.navigation}>
            <CircleButton icon="prev" size={34} label="Cartão anterior" onPress={() => move(-1)} />
            <Typography variant="caption">
              {index + 1} de {cards.length}
            </Typography>
            <CircleButton icon="next" size={34} label="Próximo cartão" onPress={() => move(1)} />
          </View>
        )}
      </View>
      <View style={styles.group}>
        <SectionTitle title={card.name} sticker="none">
          <Button
            icon="edit"
            title="Editar cartão"
            kind="link"
            onPress={() => open({ name: 'card', card })}
          />
        </SectionTitle>
        <View style={styles.row}>
          <Typography variant="caption">Entradas em {monthName(month).toLowerCase()}</Typography>
          <Typography variant="amount" fit style={styles.amount}>
            {money(income)}
          </Typography>
        </View>
        <View style={styles.row}>
          <Typography variant="caption">Saídas em {monthName(month).toLowerCase()}</Typography>
          <Typography variant="amount" fit style={styles.amount}>
            {money(expenses)}
          </Typography>
        </View>
      </View>
      <Button
        title="Novo lançamento"
        icon="plus"
        onPress={() => open({ name: 'transaction', paymentId: card.id })}
      />
      <Button
        title="Transferir"
        icon="transfer"
        kind="secondary"
        onPress={() => open({ name: 'transaction', type: 'transfer', paymentId: card.id })}
      />
      <View style={styles.group}>
        <View style={styles.row}>
          <Typography variant="display">Movimentações do mês</Typography>
          <Typography variant="caption">
            {movements.length} {movements.length === 1 ? 'registro' : 'registros'}
          </Typography>
        </View>
        {!movements.length && (
          <Typography variant="caption">
            Nenhuma movimentação neste cartão no mês selecionado.
          </Typography>
        )}
        {movements.map((entry) => (
          <TransactionRow key={entry.id} entry={entry} accountId={card.id} />
        ))}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  amount: { maxWidth: '52%' },
})
