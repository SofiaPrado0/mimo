import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { Icon, type IconName } from './Icon'
import { Typography } from './Typography'

type FieldProps = TextInputProps & { label?: string; icon?: IconName }

export function Field({ label, icon, style, ...props }: FieldProps) {
  const { colors, dark } = useTheme()
  return (
    <View style={styles.group}>
      {label && <Typography variant="label">{label}</Typography>}
      <View
        style={[
          styles.field,
          { borderColor: icon ? colors.surfaceEdge : colors.line, backgroundColor: colors.surface },
        ]}
      >
        {icon && <Icon name={icon} color={colors.muted} size={21} />}
        <TextInput
          accessibilityLabel={label ?? props.placeholder}
          placeholderTextColor={colors.muted + 'cb'}
          keyboardAppearance={dark ? 'dark' : 'light'}
          selectionColor={colors.strong}
          style={[styles.input, { color: colors.ink }, style]}
          {...props}
        />
      </View>
    </View>
  )
}

interface AmountProps {
  label?: string
  accessibilityLabel?: string
  value: string
  onChangeText: (value: string) => void
  compact?: boolean
}

export function AmountField({
  label,
  value,
  onChangeText,
  compact,
  accessibilityLabel,
}: AmountProps) {
  const { colors, dark } = useTheme()
  return (
    <View style={styles.group}>
      {label && <Typography variant="label">{label}</Typography>}
      <View style={[styles.money, { borderColor: colors.ink }]}>
        <Typography variant="title" style={{ fontSize: compact ? 24 : 29 }}>
          R$
        </Typography>
        <TextInput
          value={value}
          keyboardType="decimal-pad"
          maxLength={14}
          placeholder="0,00"
          keyboardAppearance={dark ? 'dark' : 'light'}
          accessibilityLabel={accessibilityLabel ?? label ?? 'Valor em reais'}
          onChangeText={onChangeText}
          placeholderTextColor={colors.muted + 'af'}
          selectionColor={colors.strong}
          style={[styles.input, { color: colors.ink, fontSize: compact ? 23 : 27 }]}
        />
      </View>
    </View>
  )
}

export function ErrorMessage({ message }: { message: string }) {
  const { colors } = useTheme()
  if (!message) return null
  return (
    <Typography accessibilityRole="alert" variant="bold" color={colors.danger}>
      {message}
    </Typography>
  )
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  field: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1.4,
    paddingHorizontal: 13,
    gap: 9,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontFamily: 'Nunito',
    paddingVertical: 9,
    minHeight: 46,
    paddingHorizontal: 0,
  },
  money: { flexDirection: 'row', gap: 9, borderBottomWidth: 1.2, alignItems: 'center' },
})
