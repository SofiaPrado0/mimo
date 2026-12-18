import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Banner } from '@/components/Banner'
import { CircleButton, Tap } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { Typography } from '@/components/Typography'
import { calendarCells, displayDate, monthName, months, pad, shiftMonth } from '@/domain/dates'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'

interface CalendarProps {
  month: string
  onMonthChange: (month: string) => void
  onDay: (day: string) => void
  selected?: string
}

const week = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export function Calendar({ month, onMonthChange, onDay, selected }: CalendarProps) {
  const { today, profile } = useWorkspace()
  const { colors } = useTheme()
  const [yearMode, setYearMode] = useState(false)
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const marked = new Set(profile.transactions.map((item) => item.date))

  if (yearMode)
    return (
      <View style={styles.calendar}>
        <View style={styles.footer}>
          <CircleButton
            label="Ano anterior"
            icon="prev"
            disabled={year <= 1900}
            onPress={() => setYear(year - 1)}
          />
          <Typography variant="title">{year}</Typography>
          <CircleButton
            label="Próximo ano"
            icon="next"
            disabled={year >= 2199}
            onPress={() => setYear(year + 1)}
          />
        </View>
        <View style={styles.grid}>
          {months.map((name, i) => {
            const value = year + '-' + pad(i + 1)
            return (
              <View key={value} style={styles.monthCell}>
                <Tap
                  style={[
                    styles.month,
                    { backgroundColor: value === month ? colors.accent : colors.soft },
                  ]}
                  onPress={() => {
                    onMonthChange(value)
                    setYearMode(false)
                  }}
                >
                  <Typography variant="label" fit>
                    {name}
                  </Typography>
                </Tap>
              </View>
            )
          })}
        </View>
      </View>
    )

  return (
    <View style={styles.calendar}>
      <Tap
        accessibilityLabel="Escolher mês e ano"
        onPress={() => {
          setYear(Number(month.slice(0, 4)))
          setYearMode(true)
        }}
        style={styles.banner}
      >
        <View style={styles.full}>
          <Banner calendar height={89}>
            <View style={styles.line}>
              <Typography variant="heading" fit style={styles.shrink}>
                {monthName(month)}
              </Typography>
              <Icon name="down" size={17} />
            </View>
            <Typography variant="bold">{month.slice(0, 4)}</Typography>
          </Banner>
        </View>
      </Tap>
      <View style={styles.grid}>
        {week.map((day, i) => (
          <View key={i} style={styles.weekday}>
            <Typography variant="label" color={colors.strong}>
              {day}
            </Typography>
          </View>
        ))}
        {calendarCells(month).map((date, i) => {
          if (!date) return <View key={i} style={styles.cell} />
          const active = date === (selected ?? today)
          const hasEntries = marked.has(date)
          return (
            <View key={date} style={styles.cell}>
              <Tap
                onPress={() => onDay(date)}
                accessibilityLabel={displayDate(date) + (hasEntries ? ', com lançamentos' : '')}
                accessibilityState={{ selected: active }}
                hitSlop={0}
                style={[styles.day, { backgroundColor: active ? colors.button : colors.panel }]}
              >
                <Typography variant="bold" color={active ? colors.buttonInk : colors.ink}>
                  {Number(date.slice(-2))}
                </Typography>
                {hasEntries && (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: active ? colors.buttonInk : colors.strong },
                    ]}
                  />
                )}
              </Tap>
            </View>
          )
        })}
      </View>
      <View style={styles.footer}>
        <View style={styles.line}>
          <View style={[styles.key, { backgroundColor: colors.strong }]} />
          <Typography variant="caption">Dias com lançamentos</Typography>
        </View>
        <View style={styles.line}>
          <CircleButton
            icon="prev"
            label="Mês anterior"
            disabled={month <= '1900-01'}
            onPress={() => onMonthChange(shiftMonth(month, -1))}
          />
          <CircleButton
            icon="next"
            label="Próximo mês"
            disabled={month >= '2199-12'}
            onPress={() => onMonthChange(shiftMonth(month, 1))}
          />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  calendar: { gap: 12 },
  full: { width: '100%' },
  banner: { overflow: 'hidden', borderRadius: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.285%', alignItems: 'center', paddingVertical: 6 },
  cell: { width: '14.285%', padding: 2 },
  day: { borderRadius: 10, height: 41, paddingBottom: 4 },
  key: { height: 6, width: 6, borderRadius: 3 },
  dot: { height: 5, width: 5, borderRadius: 3, position: 'absolute', bottom: 4 },
  monthCell: { width: '33.33%', padding: 4 },
  month: { borderRadius: 13, height: 51, paddingHorizontal: 3 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shrink: { flexShrink: 1 },
})
