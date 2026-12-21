import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { Banner } from '@/components/Banner'
import { Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import type { EntryType } from '@/domain/categories'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'

function TotalButton({ type }: { type: EntryType }) {
  const { colors } = useTheme()
  const { totals, money, navigate } = useWorkspace()
  const compact = useWindowDimensions().width < 368
  const incoming = type === 'income'
  const size = compact ? 25 : 29
  const label = incoming ? 'Entradas' : 'Saídas'
  return (
    <Tap
      accessibilityLabel={label}
      onPress={() => navigate('list', { type })}
      style={[styles.total, { gap: compact ? 6 : 9, paddingLeft: compact ? 9 : 13 }]}
    >
      <View
        style={[
          styles.icon,
          { width: size, height: size, backgroundColor: incoming ? '#8de1ba' : colors.peach },
        ]}
      >
        <Icon name={type} size={19} color="#251929" />
      </View>
      <View style={styles.column}>
        <Typography variant="small" color={colors.ink}>
          {label}
        </Typography>
        <Typography variant="amount" fit style={{ fontSize: compact ? 14 : 16 }}>
          {money(incoming ? totals.income : totals.expenses)}
        </Typography>
      </View>
    </Tap>
  )
}

export function BalanceCard() {
  const { totals, current, money, hidden, toggleAmounts, open } = useWorkspace()
  const { colors, portrait, balanceHeight } = useTheme()
  const { width, height } = useWindowDimensions()
  const small = width < 365 || height < 720
  const balance = money(current.balance)
  const normalSize = small ? 26 : 31
  const balanceSize = portrait
    ? Math.min(normalSize, Math.floor((Math.min(width, 380) - 36) / balance.length))
    : normalSize
  return (
    <View style={[styles.shadow, { backgroundColor: colors.shadow }]}>
      <View
        style={[styles.surface, { borderColor: colors.outline, backgroundColor: colors.panel }]}
      >
        <Banner height={small ? balanceHeight.small : balanceHeight.regular}>
          <Tap
            accessibilityLabel={hidden ? 'Mostrar valores' : 'Ocultar valores'}
            onPress={toggleAmounts}
            style={[styles.eye, portrait && small && { gap: 5 }]}
          >
            <Typography variant="bold" fit>
              Saldo de hoje
            </Typography>
            <Icon name={hidden ? 'hidden' : 'eye'} size={19} />
          </Tap>
          <Typography variant="title" fit style={[styles.balance, { fontSize: balanceSize }]}>
            {balance}
          </Typography>
          <Tap style={styles.link} onPress={() => open({ name: 'balances' })}>
            <Typography variant="label" color={colors.ink}>
              Ver saldos
            </Typography>
            <Icon name="next" size={14} />
          </Tap>
        </Banner>
        <View style={[styles.month, { borderColor: colors.outline, backgroundColor: colors.soft }]}>
          <Typography variant="caption" color={colors.ink}>
            Resultado do mês
          </Typography>
          <Typography variant="label" fit>
            {money(totals.balance)}
          </Typography>
        </View>
        <View style={[styles.summary, { borderColor: colors.outline, minHeight: small ? 54 : 66 }]}>
          <TotalButton type="income" />
          <View style={[styles.divider, { backgroundColor: colors.muted }]} />
          <TotalButton type="expense" />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  shadow: { borderRadius: 25, paddingBottom: 4 },
  surface: { overflow: 'hidden', borderRadius: 24, borderWidth: 2 },
  eye: { flexDirection: 'row', gap: 9, minHeight: 26 },
  link: { flexDirection: 'row', gap: 4, minHeight: 24 },
  month: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderTopWidth: 1.5,
  },
  balance: { letterSpacing: -0.9, width: '100%' },
  summary: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1.5 },
  divider: { height: '58%', width: 1, opacity: 0.65 },
  total: { flex: 1, flexDirection: 'row', justifyContent: 'flex-start', alignSelf: 'stretch' },
  column: { flex: 1, gap: 1, paddingRight: 4 },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1.3,
    borderColor: '#291c22',
  },
})
