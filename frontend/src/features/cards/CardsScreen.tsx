import { StyleSheet, View } from 'react-native'
import { Button, CircleButton } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { SectionTitle } from '@/components/SectionTitle'
import { Typography } from '@/components/Typography'
import { displayDate, monthName } from '@/domain/dates'
import { total } from '@/domain/ledger'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { BankCard } from './BankCard'

export function CardsScreen() {
  const { profile, month, card, entries, open, selectCard, money } = useWorkspace()
  const cards = profile.cards
  const newCard = () => open({ name: 'card' })
  if (!card)
    return (
      <>
        <SectionTitle title="Meus cartões" large />
        <EmptyState
          title="Qual se parece com o seu?"
          description="Escolha uma imagem para identificar suas compras. Você só precisa dar um apelido ao cartão."
          action="Escolher cartão"
          onPress={newCard}
        />
      </>
    )
  const index = cards.indexOf(card)
  const purchases = entries.filter((t) => t.paymentId === card.id)
  const invoiceEntries = profile.transactions.filter(
    (transaction) =>
      transaction.paymentId === card.id && transaction.invoiceDueDate?.slice(0, 7) === month,
  )
  const amount = money(total(purchases))
  const invoiceAmount = money(total(invoiceEntries))
  const invoiceDueDate =
    invoiceEntries[0]?.invoiceDueDate ??
    (card.type === 'credit' && card.dueDay ? `${month}-${String(card.dueDay).padStart(2, '0')}` : '')
  function move(by: number) {
    selectCard(cards[(index + by + cards.length) % cards.length].id)
  }
  return (
    <>
      <SectionTitle title="Meus cartões" large>
        <Button icon="plus" title="Novo cartão" kind="small" onPress={newCard} />
      </SectionTitle>
      <View style={styles.group}>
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
          <Typography variant="caption">Gastos em {monthName(month).toLowerCase()}</Typography>
          <Typography variant="amount" fit style={styles.amount}>
            {amount}
          </Typography>
        </View>
      </View>
      {card.type === 'credit' && (
        <View style={styles.group}>
          <SectionTitle title={`Fatura · ${monthName(month)}`} sticker="none" />
          <View style={styles.row}>
            <Typography variant="caption">
              {invoiceDueDate ? `Vence em ${displayDate(invoiceDueDate)}` : 'Vencimento não configurado'}
            </Typography>
            <Typography variant="amount" fit style={styles.amount}>
              {invoiceAmount}
            </Typography>
          </View>
          <Typography variant="caption">
            O total considera as compras com vencimento neste mês. O pagamento da fatura será
            integrado às contas bancárias em outra etapa.
          </Typography>
        </View>
      )}
      <Button
        title="Registrar gasto"
        icon="plus"
        onPress={() => open({ name: 'transaction', paymentId: card.id })}
      />
      <View style={styles.group}>
        <View style={styles.row}>
          <Typography variant="display">Compras do mês</Typography>
          <Typography variant="caption">
            {purchases.length} {purchases.length === 1 ? 'compra' : 'compras'}
          </Typography>
        </View>
        {!purchases.length && (
          <Typography variant="caption">Nenhuma compra neste cartão no mês selecionado.</Typography>
        )}
        {purchases.map((entry) => (
          <TransactionRow key={entry.id} entry={entry} />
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
