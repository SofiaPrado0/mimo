import { StyleSheet, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Select } from '@/components/Select'
import { Typography } from '@/components/Typography'
import { categories, categoriesFor, type CategoryId } from '@/domain/categories'
import type { MovementType } from '@/domain/models'
import { useTheme } from '@/theme/ThemeProvider'
import { CategoryBadge } from './CategoryBadge'

interface ChoiceProps<T> {
  selected: T
  onChange: (value: T) => void
}

export function TypeSwitch({ selected, onChange }: ChoiceProps<MovementType>) {
  const { colors } = useTheme()
  const options: MovementType[] = ['expense', 'income', 'transfer']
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
          {type !== 'transfer' && <Icon name={type} size={16} />}
          <Typography variant="label" fit>
            {type === 'transfer' ? 'Transferir' : type === 'income' ? 'Entrada' : 'Saída'}
          </Typography>
        </Tap>
      ))}
    </View>
  )
}

export function ExpenseCategory({ selected, onChange }: ChoiceProps<CategoryId>) {
  const options = categoriesFor('expense').map((id) => ({ value: id, label: categories[id].label }))
  return <Select label="Categoria" selected={selected} onChange={onChange} options={options} />
}

export function IncomeCategories({ selected, onChange }: ChoiceProps<CategoryId>) {
  const { colors } = useTheme()
  return (
    <View style={styles.group}>
      <Typography variant="label">Categoria da entrada</Typography>
      <View style={styles.grid}>
        {categoriesFor('income').map((id) => (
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
                {categories[id].label}
              </Typography>
            </Tap>
          </View>
        ))}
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
})
