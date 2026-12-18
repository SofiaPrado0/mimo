import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'
import { Typography } from '@/components/Typography'
import { monthName } from '@/domain/dates'
import { total } from '@/domain/ledger'
import { BankCard } from '@/features/cards/BankCard'
import { SavingsLink } from '@/features/savings/SavingsLink'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { cardStyles } from '@/theme/cardStyles'
import { useTheme } from '@/theme/ThemeProvider'
import { BalanceCard } from './BalanceCard'

function NewCardButton({ empty }: { empty: boolean }) {
  const { colors } = useTheme()
  const { open } = useWorkspace()
  return (
    <Tap
      style={[
        styles.newCard,
        {
          backgroundColor: colors.soft,
          borderColor: colors.strong,
          flexDirection: empty ? 'row' : 'column',
        },
      ]}
      onPress={() => open({ name: 'card' })}
    >
      {empty ? (
        <View style={styles.stack}>
          <Image source={cardStyles.purple.image} style={[styles.sample, styles.purple]} />
          <Image source={cardStyles.garden.image} style={[styles.sample, styles.garden]} />
        </View>
      ) : (
        <Icon name="plus" color={colors.strong} />
      )}
      <Typography variant="label" center color={colors.strong}>
        Escolher cartão
      </Typography>
    </Tap>
  )
}

export function HomeScreen() {
  const { entries, month, profile, money, showCard, navigate, open } = useWorkspace()
  const { cards } = profile
  const { height } = useWindowDimensions()
  const compact = height < 700
  const recent = entries.slice(0, height > 919 ? 4 : height > 788 ? 3 : compact ? 1 : 2)
  return (
    <>
      <BalanceCard />
      <SavingsLink />
      <View style={{ gap: compact ? 4 : 9 }}>
        <SectionTitle title="Meus cartões">
          <Button title="Ver todos" after="next" kind="link" onPress={() => navigate('cards')} />
        </SectionTitle>
        <View style={styles.cards}>
          {cards.slice(0, 2).map((card) => (
            <View key={card.id} style={styles.half}>
              <BankCard
                styleId={card.styleId}
                name={card.name}
                amount={money(total(entries.filter((t) => t.paymentId === card.id)))}
                onPress={() => showCard(card.id)}
              />
            </View>
          ))}
          {cards.length < 2 && <NewCardButton empty={!cards.length} />}
        </View>
      </View>
      <View>
        <SectionTitle title="Últimos lançamentos" sticker="second">
          <Button title="Ver todos" after="next" kind="link" onPress={() => navigate('list')} />
        </SectionTitle>
        {recent.length ? (
          recent.map((item) => <TransactionRow entry={item} key={item.id} />)
        ) : (
          <EmptyState
            compact
            title=""
            description={`Registre a primeira entrada ou saída de ${monthName(month).toLowerCase()}.`}
            action="Novo lançamento"
            onPress={() => open({ name: 'transaction' })}
          />
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  cards: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, minWidth: 0 },
  newCard: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 80,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 17,
    gap: 8,
  },
  stack: { width: 63, height: 42 },
  sample: {
    width: 49,
    height: 31,
    borderRadius: 5,
    position: 'absolute',
    borderColor: '#331e29',
    borderWidth: 1.4,
  },
  purple: { left: 1, top: 3, transform: [{ rotate: '-13deg' }] },
  garden: { left: 12, top: 9, transform: [{ rotate: '10deg' }] },
})
