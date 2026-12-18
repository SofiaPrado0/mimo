import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Backdrop } from '@/components/Banner'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { dailySummary } from './guidance'
import { useBudget } from './useBudget'

export function Piggy({ size = 43 }: { size?: number }) {
  return (
    <Image
      source={require('../../../assets/brand/piggy.png')}
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  )
}

export function SavingsLink() {
  const { width, height } = useWindowDimensions()
  const compact = height < 700
  const { colors, dark, id } = useTheme()
  const { open, money, hidden } = useWorkspace()
  const { budget, plan } = useBudget()
  const goalHint = width < 380 ? 'Defina sua meta mensal' : 'Defina sua meta e planeje os gastos'
  const hint = budget.past ? 'Compare o mês com a meta' : goalHint
  const summary = hidden ? 'Modo economia ativo' : dailySummary(budget, money)
  return (
    <Tap
      accessibilityLabel="Modo economia"
      onPress={() => open({ name: 'savings' })}
      style={[
        styles.link,
        compact && styles.compact,
        { backgroundColor: dark ? '#29141f' : colors.soft, borderColor: colors.shadow },
      ]}
    >
      {id === 'kitty' ? (
        <View style={styles.decoration}>
          <Backdrop opacity={0.12} />
        </View>
      ) : (
        <Backdrop opacity={dark ? 0.8 : 0.25} />
      )}
      <Piggy size={compact ? 35 : 43} />
      <View style={styles.copy}>
        <Typography variant="display" fit>
          {plan?.name || 'Modo economia'}
        </Typography>
        <Typography variant="small" color={plan && budget.free < 0 ? colors.strong : colors.muted}>
          {plan ? summary : hint}
        </Typography>
      </View>
      <View style={styles.next}>
        {!plan && (
          <Typography variant="label" color={colors.strong}>
            {budget.past ? 'Simular' : 'Ativar'}
          </Typography>
        )}
        <Icon name="next" size={15} color={colors.strong} weight={2.6} />
      </View>
    </Tap>
  )
}

const styles = StyleSheet.create({
  link: {
    minHeight: 70,
    borderRadius: 19,
    borderWidth: 1.5,
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    overflow: 'hidden',
    gap: 9,
  },
  compact: { minHeight: 55, paddingVertical: 5, paddingHorizontal: 9, gap: 6 },
  decoration: { position: 'absolute', top: 0, bottom: 0, width: '58%', right: 0 },
  copy: { flex: 1, gap: 2 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 1 },
})
