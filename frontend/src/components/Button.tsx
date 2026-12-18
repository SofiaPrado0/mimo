import type { ReactNode } from 'react'
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
  type PressableProps,
} from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { Icon, type IconName } from './Icon'
import { Typography } from './Typography'

type TapProps = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}

export function Tap({ children, style, disabled, ...props }: TapProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={3}
      disabled={disabled}
      style={({ pressed }) => [styles.tap, style, { opacity: disabled ? 0.48 : pressed ? 0.7 : 1 }]}
      {...props}
    >
      {children}
    </Pressable>
  )
}

interface ButtonProps {
  title: string
  onPress: () => void
  icon?: IconName
  after?: IconName
  kind?: 'primary' | 'small' | 'link' | 'danger' | 'secondary'
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon,
  after,
  disabled,
  style,
}: ButtonProps) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  const outlined = kind === 'small' || kind === 'secondary'
  const textColors = {
    primary: colors.buttonInk,
    small: colors.ink,
    secondary: colors.ink,
    danger: colors.danger,
    link: colors.strong,
  }
  const color = textColors[kind]
  const size = primary ? 19 : 16
  const label = (
    <Tap
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        primary && [
          styles.primary,
          { backgroundColor: colors.button, borderColor: colors.buttonEdge },
        ],
        outlined && [
          styles.secondary,
          { borderColor: colors.surfaceEdge, backgroundColor: colors.soft },
        ],
        kind === 'small' && styles.small,
        !primary && style,
      ]}
    >
      {icon && <Icon name={icon} size={size} color={color} />}
      <Typography
        variant="label"
        center
        color={color}
        style={{ flexShrink: 1, fontSize: primary ? 16 : kind === 'small' ? 13 : 14 }}
      >
        {title}
      </Typography>
      {after && <Icon name={after} size={size} weight={2.4} color={color} />}
    </Tap>
  )
  if (!primary) return label
  return <View style={[styles.edge, { backgroundColor: colors.buttonShadow }, style]}>{label}</View>
}

export function CircleButton({
  icon,
  label,
  onPress,
  size = 36,
  disabled,
}: {
  icon: IconName
  label: string
  onPress: () => void
  size?: number
  disabled?: boolean
}) {
  const { colors } = useTheme()
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      hitSlop={5}
      style={[
        styles.circle,
        {
          backgroundColor: colors.surface,
          borderColor: colors.surfaceEdge,
          width: size,
          height: size,
        },
      ]}
    >
      <Icon name={icon} size={icon === 'paint' ? 23 : 17} />
    </Tap>
  )
}

const styles = StyleSheet.create({
  tap: { alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 36, flexDirection: 'row', gap: 4 },
  primary: {
    minHeight: 49,
    borderWidth: 2,
    borderRadius: 16,
    paddingVertical: 9,
    paddingHorizontal: 15,
    gap: 8,
  },
  edge: { borderRadius: 17, paddingBottom: 3 },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.4,
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  small: { minHeight: 36, borderRadius: 19, paddingHorizontal: 11 },
  circle: { borderWidth: 1.45, borderRadius: 25 },
})
