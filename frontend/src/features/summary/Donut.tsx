import { StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Backdrop } from '@/components/Banner'
import { Typography } from '@/components/Typography'
import { categories } from '@/domain/categories'
import type { categoryTotals } from '@/domain/ledger'
import { useTheme } from '@/theme/ThemeProvider'

interface Props {
  segments: ReturnType<typeof categoryTotals>
  total: string
}

const radius = 81
const circumference = 2 * Math.PI * radius

export function Donut({ segments, total }: Props) {
  const { colors, id } = useTheme()
  const size = useWindowDimensions().width < 365 ? 163 : 188
  const arcs = segments
    .map((segment, index) => {
      const share = segments.slice(0, index + 1).reduce((sum, part) => sum + part.share, 0)
      return { id: segment.id, stroke: categories[segment.id].color, length: share * circumference }
    })
    .reverse()

  return (
    <View style={[styles.artwork, { height: size }]}>
      <View
        style={[
          styles.frame,
          { height: size * 0.9, backgroundColor: id === 'happy' ? colors.cover : 'transparent' },
        ]}
      >
        <Backdrop chart />
      </View>
      <Svg width={size} height={size} viewBox="0 0 190 190" style={styles.chart}>
        {arcs.map((arc) => (
          <Circle
            key={arc.id}
            cx={95}
            cy={95}
            r={radius}
            fill="none"
            stroke={arc.stroke}
            strokeWidth={26}
            strokeDasharray={[arc.length, circumference]}
            transform="rotate(-90 95 95)"
          />
        ))}
        <Circle cx={95} cy={95} r={94} fill="none" stroke={colors.outline} strokeWidth={2} />
        <Circle
          cx={95}
          cy={95}
          r={68}
          fill={colors.paper}
          stroke={colors.outline}
          strokeWidth={2}
        />
      </Svg>
      <View style={[styles.label, { width: size * 0.65 }]}>
        <Typography variant="small" center>
          Total de saídas
        </Typography>
        <Typography variant="amount" center fit style={styles.total}>
          {total}
        </Typography>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  artwork: { alignItems: 'center', justifyContent: 'center' },
  chart: { position: 'relative' },
  frame: { position: 'absolute', width: '100%', borderRadius: 26, overflow: 'hidden' },
  label: { position: 'absolute', gap: 3 },
  total: { fontSize: 18 },
})
