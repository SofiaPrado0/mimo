import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { CircleButton, Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { monthLabel, monthName } from '@/domain/dates'
import { Avatar } from '@/features/profiles/Avatar'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'

export function Header() {
  const { width, height } = useWindowDimensions()
  const compact = width < 371
  const { colors, art } = useTheme()
  const { month, today, profile, open } = useWorkspace()
  const year = month.startsWith(today.slice(0, 4)) ? '' : ' ' + month.slice(2, 4)
  const size = compact ? 34 : 37

  return (
    <View style={[styles.row, { height: height < 740 ? 60 : 73, gap: compact ? 5 : 7 }]}>
      <Image source={art.header} resizeMode="stretch" style={styles.art} />
      <View style={styles.logo}>
        <Image
          accessibilityLabel="Mimo"
          source={art.brand}
          resizeMode="contain"
          style={{ width: compact ? 71 : 87, height: 35 }}
        />
      </View>
      <Tap
        accessibilityLabel={'Calendário de ' + monthLabel(month)}
        style={[
          styles.month,
          {
            backgroundColor: colors.surface,
            borderColor: colors.surfaceEdge,
            paddingHorizontal: compact ? 8 : 10,
          },
        ]}
        onPress={() => open({ name: 'calendar' })}
      >
        {!compact && <Icon name="cal" size={16} />}
        <Typography variant="label" style={{ fontSize: compact ? 12 : 13 }} fit>
          {monthName(month) + year}
        </Typography>
        <Icon name="down" size={14} weight={2.6} />
      </Tap>
      <CircleButton
        label="Personalizar"
        icon="paint"
        size={size}
        onPress={() => open({ name: 'theme' })}
      />
      <Tap
        accessibilityLabel={`Perfil de ${profile.name}. Trocar de perfil`}
        onPress={() => open({ name: 'profiles' })}
      >
        <Avatar profile={profile} size={size} />
      </Tap>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 },
  art: { position: 'absolute', width: '100%', height: '100%', top: 0, left: 0 },
  logo: { flex: 1, minWidth: 62 },
  month: {
    flexDirection: 'row',
    gap: 5,
    minHeight: 37,
    borderRadius: 24,
    borderWidth: 1.5,
    flexShrink: 1,
  },
})
