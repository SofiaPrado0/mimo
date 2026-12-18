import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { Tap } from './Button'
import { Icon } from './Icon'
import { Typography } from './Typography'

export interface Choice<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  label: string
  options: Choice<T>[]
  selected: T
  onChange: (value: T) => void
  compact?: boolean
}

export function Select<T extends string>({
  label,
  options,
  selected,
  onChange,
  compact,
}: Props<T>) {
  const { colors } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const current = options.find((o) => o.value === selected)
  return (
    <View style={styles.container}>
      {!compact && <Typography variant="label">{label}</Typography>}
      <Tap
        accessibilityLabel={label + ', ' + current?.label}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
        style={[
          styles.trigger,
          {
            minHeight: compact ? 42 : 48,
            backgroundColor: colors.surface,
            borderColor: expanded ? colors.strong : colors.line,
          },
        ]}
      >
        <Typography variant="bold" numberOfLines={1} style={styles.text}>
          {current?.label}
        </Typography>
        <Icon name="down" size={17} />
      </Tap>
      {expanded && (
        <View style={[styles.list, { borderColor: colors.line }]}>
          {options.map((option) => (
            <Tap
              key={option.value}
              accessibilityState={{ selected: option.value === selected }}
              style={[
                styles.option,
                { backgroundColor: option.value === selected ? colors.soft : colors.surface },
              ]}
              onPress={() => {
                onChange(option.value)
                setExpanded(false)
              }}
            >
              <Typography variant="bold" style={styles.text}>
                {option.label}
              </Typography>
              {option.value === selected && <Icon name="check" size={15} />}
            </Tap>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  trigger: {
    paddingHorizontal: 12,
    gap: 4,
    borderRadius: 14,
    borderWidth: 1.4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  text: { flexShrink: 1 },
  list: { borderWidth: 1.2, borderRadius: 12, overflow: 'hidden' },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
})
