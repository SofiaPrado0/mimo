import { FlatList, StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { Field } from '@/components/Fields'
import { SectionTitle } from '@/components/SectionTitle'
import { Select, type Choice } from '@/components/Select'
import { walletId, type MovementType } from '@/domain/models'
import { Typography } from '@/components/Typography'
import { categories } from '@/domain/categories'
import { displayDate } from '@/domain/dates'
import { filterEntries } from '@/domain/ledger'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { TransactionRow } from './TransactionRow'

const types: Choice<MovementType | ''>[] = [
  { value: '', label: 'Todos' },
  { value: 'income', label: 'Entradas' },
  { value: 'expense', label: 'Saídas' },
  { value: 'transfer', label: 'Transferências' },
]

function TransactionFilters() {
  const { profile, filters, setFilters } = useWorkspace()
  const label = filters.category
    ? categories[filters.category].label
    : filters.date
      ? displayDate(filters.date)
      : ''
  const payments = [
    { value: '', label: 'Todas as contas' },
    ...profile.cards.map((c) => ({ value: c.id, label: c.name })),
    { value: 'pix', label: 'Pix' },
    { value: 'cash', label: 'Dinheiro' },
    { value: walletId, label: 'Sem cartão' },
  ]
  return (
    <View style={styles.filters}>
      <SectionTitle title="Extrato" large>
        {!!label && (
          <Button
            title={label}
            after="close"
            kind="small"
            onPress={() => setFilters({ ...filters, date: undefined, category: undefined })}
          />
        )}
      </SectionTitle>
      <Typography variant="caption">Toque em um lançamento para editar ou excluir.</Typography>
      <Field
        icon="search"
        placeholder="Buscar lançamento"
        value={filters.query ?? ''}
        onChangeText={(query) => setFilters({ ...filters, query })}
      />
      <View style={styles.row}>
        <View style={styles.type}>
          <Select<MovementType | ''>
            compact
            label="Tipo"
            selected={filters.type ?? ''}
            options={types}
            onChange={(type) =>
              setFilters({ ...filters, type: type || undefined, category: undefined })
            }
          />
        </View>
        <View style={styles.payment}>
          <Select
            compact
            label="Conta ou forma"
            selected={filters.paymentId ?? ''}
            options={payments}
            onChange={(paymentId) => setFilters({ ...filters, paymentId: paymentId || undefined })}
          />
        </View>
      </View>
    </View>
  )
}

export function TransactionsScreen() {
  const { entries, filters, profile, setFilters, open } = useWorkspace()
  const matches = filterEntries(entries, profile.cards, filters)
  const filtered = Object.values(filters).some(Boolean)
  return (
    <FlatList
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
      data={matches}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={<TransactionFilters />}
      renderItem={({ item }) => <TransactionRow entry={item} accountId={filters.paymentId} />}
      ListEmptyComponent={
        filtered ? (
          <EmptyState
            compact
            title="Sem resultados"
            description="Tente outro nome ou remova os filtros."
            action="Limpar filtros"
            onPress={() => setFilters({})}
          />
        ) : (
          <EmptyState
            title="Extrato vazio"
            description="Registre sua primeira movimentação do mês."
            action="Novo lançamento"
            onPress={() => open({ name: 'transaction' })}
          />
        )
      }
    />
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24 },
  filters: { gap: 12, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 9 },
  type: { flex: 2.6 },
  payment: { flex: 3 },
})
