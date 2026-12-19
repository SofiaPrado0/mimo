import { FlatList, StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { Field } from '@/components/Fields'
import { SectionTitle } from '@/components/SectionTitle'
import { Select, type Choice } from '@/components/Select'
import { type EntryType } from '@/domain/categories'
import { displayDate } from '@/domain/dates'
import { filterEntries } from '@/domain/ledger'
import { useCategories } from '@/state/CategoriesProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { TransactionRow } from './TransactionRow'

const types: Choice<EntryType | ''>[] = [
  { value: '', label: 'Todos' },
  { value: 'income', label: 'Entradas' },
  { value: 'expense', label: 'Saídas' },
]

function TransactionFilters() {
  const { profile, filters, setFilters } = useWorkspace()
  const { labelFor } = useCategories()
  const label = filters.category
    ? labelFor(filters.category)
    : filters.date
      ? displayDate(filters.date)
      : ''
  const payments = [
    { value: '', label: 'Todas as formas' },
    ...profile.cards.map((c) => ({ value: c.id, label: c.name })),
    { value: 'pix', label: 'Pix' },
    { value: 'cash', label: 'Dinheiro' },
    { value: 'none', label: 'Sem cartão' },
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
      <Field
        icon="search"
        placeholder="Buscar lançamento"
        value={filters.query ?? ''}
        onChangeText={(query) => setFilters({ ...filters, query })}
      />
      <View style={styles.row}>
        <View style={styles.type}>
          <Select<EntryType | ''>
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
            label="Forma de pagamento"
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
      renderItem={({ item }) => <TransactionRow entry={item} />}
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
  type: { flex: 2 },
  payment: { flex: 3 },
})
