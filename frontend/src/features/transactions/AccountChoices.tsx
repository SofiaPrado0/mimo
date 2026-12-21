import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { accountName } from '@/domain/ledger'
import { walletId, type PaymentMethod } from '@/domain/models'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { cardStyles } from '@/theme/cardStyles'
import { useTheme } from '@/theme/ThemeProvider'

interface Props {
  label: string
  selected: string
  onChange: (value: string) => void
  exclude?: string
}

export function AccountChoices({ label, selected, onChange, exclude }: Props) {
  const { colors } = useTheme()
  const { profile, current, money } = useWorkspace()
  const compact = useWindowDimensions().width < 365
  const accounts = [walletId, ...profile.cards.map((c) => c.id)].filter((id) => id !== exclude)
  return (
    <View style={styles.group}>
      <Typography variant="label">{label}</Typography>
      <View style={styles.grid}>
        {accounts.map((id) => {
          const card = profile.cards.find((c) => c.id === id)
          const name = accountName(id, profile.cards)
          const active = id === selected
          return (
            <View style={[styles.cell, (compact || name.length > 12) && styles.wide]} key={id}>
              <Tap
                accessibilityLabel={label + ', ' + name}
                accessibilityState={{ selected: active }}
                onPress={() => onChange(id)}
                style={[
                  styles.account,
                  {
                    backgroundColor: active ? colors.soft : colors.surface,
                    borderColor: active ? colors.strong : colors.line,
                  },
                ]}
              >
                {card ? (
                  <Image source={cardStyles[card.styleId].image} style={styles.card} />
                ) : (
                  <Icon name="cash" size={22} />
                )}
                <View style={styles.detail}>
                  <Typography fit variant="label">
                    {name}
                  </Typography>
                  <Typography fit variant="small">
                    {money(current.accounts.get(id) ?? 0)}
                  </Typography>
                </View>
                {active && <Icon name="check" size={14} color={colors.strong} />}
              </Tap>
            </View>
          )
        })}
      </View>
    </View>
  )
}

const methods = [
  [undefined, 'Sem indicar'],
  ['pix', 'Pix'],
  ['cash', 'Dinheiro'],
] as const

export function MethodChoices({
  incoming,
  selected,
  onChange,
}: {
  incoming: boolean
  selected?: PaymentMethod
  onChange: (value?: PaymentMethod) => void
}) {
  const { colors } = useTheme()
  return (
    <View style={styles.group}>
      <Typography variant="label">
        {incoming ? 'Forma de recebimento' : 'Forma de pagamento'}
      </Typography>
      <View style={styles.methods}>
        {methods.map(([value, label]) => (
          <Tap
            key={label}
            accessibilityState={{ selected: selected === value }}
            onPress={() => onChange(value)}
            style={[
              styles.method,
              {
                borderColor: selected === value ? colors.strong : colors.line,
                backgroundColor: selected === value ? colors.soft : colors.surface,
              },
            ]}
          >
            <Typography variant="small" color={colors.ink} fit>
              {label}
            </Typography>
          </Tap>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 },
  wide: { width: '100%' },
  cell: { width: '50%', paddingHorizontal: 4 },
  account: {
    gap: 6,
    flexDirection: 'row',
    padding: 8,
    minHeight: 59,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  card: { width: 32, height: 19, borderRadius: 4 },
  detail: { flex: 1, gap: 3 },
  methods: { flexDirection: 'row', gap: 6 },
  method: { borderWidth: 1.4, borderRadius: 12, minHeight: 40, flex: 1, paddingHorizontal: 4 },
})
