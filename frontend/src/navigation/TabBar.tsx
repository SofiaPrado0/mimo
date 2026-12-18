import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import type { Tab } from './routes'

const labels: Record<Tab, string> = {
  home: 'Início',
  cards: 'Cartões',
  list: 'Extrato',
  stats: 'Resumo',
}

function TabButton({ id }: { id: Tab }) {
  const { tab, navigate } = useWorkspace()
  const { colors, dark } = useTheme()
  const active = tab === id
  const color = active ? (dark ? colors.strong : colors.ink) : colors.muted
  return (
    <Tap
      accessibilityRole="tab"
      accessibilityLabel={labels[id]}
      accessibilityState={{ selected: active }}
      onPress={() => navigate(id)}
      style={styles.tab}
    >
      <Icon
        name={id}
        size={25}
        color={color}
        fill={active ? (dark ? '#621529' : colors.accent) : 'none'}
      />
      <Typography variant="small" color={color}>
        {labels[id]}
      </Typography>
    </Tap>
  )
}

export function TabBar() {
  const { colors } = useTheme()
  const { open, tab, card, filters } = useWorkspace()
  const compact = useWindowDimensions().height < 700
  function add() {
    open({
      name: 'transaction',
      paymentId: tab === 'cards' ? card?.id : filters.paymentId,
      type: filters.type,
    })
  }
  return (
    <View style={[styles.bar, { backgroundColor: colors.nav, borderColor: colors.outline }]}>
      <TabButton id="home" />
      <TabButton id="cards" />
      <View style={styles.slot}>
        <View
          style={[
            styles.shadow,
            { backgroundColor: colors.buttonShadow, marginTop: compact ? 0 : -38 },
          ]}
        >
          <Tap
            accessibilityLabel="Novo lançamento"
            onPress={add}
            style={[
              styles.add,
              compact && styles.compact,
              { backgroundColor: colors.button, borderColor: colors.buttonEdge },
            ]}
          >
            <Icon name="plus" size={34} weight={2.6} color={colors.buttonInk} />
          </Tap>
        </View>
      </View>
      <TabButton id="list" />
      <TabButton id="stats" />
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1.8,
    height: 70,
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  tab: { flex: 1, gap: 2, height: 62 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shadow: { borderRadius: 32, paddingBottom: 3 },
  compact: { width: 51, height: 51 },
  add: { width: 57, height: 57, borderRadius: 31, borderWidth: 2 },
})
