import { Image, StyleSheet, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Select } from '@/components/Select'
import { Typography } from '@/components/Typography'
import { type CategoryId, type EntryType } from '@/domain/categories'
import { paymentName } from '@/domain/ledger'
import { categoriesOfType, useCategories } from '@/state/CategoriesProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { cardStyles } from '@/theme/cardStyles'
import { useTheme } from '@/theme/ThemeProvider'
import { CategoryBadge } from './CategoryBadge'

interface ChoiceProps<T> {
  selected: T
  onChange: (value: T) => void
}

export function TypeSwitch({ selected, onChange }: ChoiceProps<EntryType>) {
  const { colors } = useTheme()
  const options: EntryType[] = ['expense', 'income']
  return (
    <View style={[styles.switch, { backgroundColor: colors.soft }]}>
      {options.map((type) => (
        <Tap
          key={type}
          accessibilityState={{ selected: selected === type }}
          onPress={() => onChange(type)}
          style={[
            styles.tab,
            selected === type && {
              backgroundColor: colors.surface,
              borderColor: colors.surfaceEdge,
            },
          ]}
        >
          <Icon name={type} size={18} />
          <Typography variant="label">{type === 'income' ? 'Entrada' : 'Saída'}</Typography>
        </Tap>
      ))}
    </View>
  )
}

export function ExpenseCategory({ selected, onChange }: ChoiceProps<CategoryId>) {
  const { colors } = useTheme()
  const { items, source } = useCategories()
  const options = categoriesOfType(items, 'expense').map(({ id, label }) => ({
    value: id,
    label,
  }))
  return (
    <View style={styles.group}>
      <Select label="Categoria" selected={selected} onChange={onChange} options={options} />
      {source === 'local' && (
        <Typography variant="caption" color={colors.muted}>
          API indisponível; usando categorias locais.
        </Typography>
      )}
    </View>
  )
}

export function IncomeCategories({ selected, onChange }: ChoiceProps<CategoryId>) {
  const { colors } = useTheme()
  const { items, source } = useCategories()
  return (
    <View style={styles.group}>
      <Typography variant="label">Categoria da entrada</Typography>
      <View style={styles.grid}>
        {categoriesOfType(items, 'income').map(({ id, label }) => (
          <View key={id} style={styles.cell}>
            <Tap
              accessibilityState={{ selected: selected === id }}
              onPress={() => onChange(id)}
              style={[
                styles.option,
                {
                  backgroundColor: selected === id ? colors.soft : colors.surface,
                  borderColor: selected === id ? colors.surfaceEdge : colors.line,
                },
              ]}
            >
              <CategoryBadge id={id} size={26} />
              <Typography variant="small" color={colors.ink} fit>
                {label}
              </Typography>
            </Tap>
          </View>
        ))}
      </View>
      {source === 'local' && (
        <Typography variant="caption" color={colors.muted}>
          API indisponível; usando categorias locais.
        </Typography>
      )}
    </View>
  )
}

export function PaymentOptions({
  selected,
  onChange,
  incoming,
}: ChoiceProps<string> & { incoming: boolean }) {
  const { colors } = useTheme()
  const {
    profile: { cards },
  } = useWorkspace()
  const payments = ['pix', 'cash', ...(!incoming ? cards.map((card) => card.id) : [])]
  if (selected === 'none') payments.push('none')
  return (
    <View style={styles.group}>
      <Typography variant="label">{incoming ? 'Como recebeu?' : 'Como pagou?'}</Typography>
      <View style={styles.grid}>
        {payments.map((id) => {
          const card = cards.find((c) => c.id === id)
          const label = paymentName(id, cards)
          return (
            <View key={id} style={styles.cell}>
              <Tap
                accessibilityLabel={label}
                accessibilityState={{ selected: selected === id }}
                onPress={() => onChange(id)}
                style={[
                  styles.option,
                  {
                    backgroundColor: selected === id ? colors.soft : colors.surface,
                    borderColor: selected === id ? colors.surfaceEdge : colors.line,
                  },
                ]}
              >
                {card ? (
                  <Image source={cardStyles[card.styleId].image} style={styles.card} />
                ) : (
                  <Icon name={id === 'pix' || id === 'cash' ? id : 'cards'} />
                )}
                <Typography fit color={colors.ink} variant="small">
                  {label}
                </Typography>
              </Tap>
            </View>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', borderRadius: 16, padding: 4, gap: 5 },
  tab: {
    height: 39,
    borderRadius: 13,
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1.45,
    borderColor: 'transparent',
  },
  group: { gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 7 },
  cell: { width: '33.333%', paddingHorizontal: 4 },
  option: { minHeight: 59, gap: 3, borderWidth: 1.5, borderRadius: 13, padding: 5 },
  card: { width: 32, height: 19, borderRadius: 4 },
})
