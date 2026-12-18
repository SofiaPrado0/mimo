import { View } from 'react-native'
import { Typography } from '@/components/Typography'
import { themes } from '@/theme/themes'
import type { Profile } from '@/domain/models'

export function Avatar({ profile, size = 38 }: { profile: Profile; size?: number }) {
  const { colors, dark } = themes[profile.themeId]
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? '#ac1731' : colors.banner,
        borderColor: colors.surfaceEdge,
      }}
    >
      <Typography variant="display" color={colors.ink} style={{ fontSize: size * 0.53 }}>
        {Array.from(profile.name)[0].toLocaleUpperCase('pt-BR')}
      </Typography>
    </View>
  )
}
