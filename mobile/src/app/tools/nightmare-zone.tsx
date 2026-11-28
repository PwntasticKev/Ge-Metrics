import { HERB_BOX, herbBoxValue } from '@ge/engine'
import { useMemo, useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useMarket } from '../../api/useMarket'
import { ItemIcon } from '../../components/ItemIcon'
import { ErrorState, LoadingState } from '../../components/ListStates'
import { NumberField, toInt } from '../../components/NumberField'
import { gpFull, gpPrice, qty } from '../../lib/format'
import { DEFAULT_HOURS, DEFAULT_POINTS_PER_HOUR, nmzPlan } from '../../lib/nmz'
import { useTheme } from '../../theme/ThemeProvider'
import { space } from '../../theme/tokens'

function Line ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const { palette } = useTheme()
  return (
    <View style={styles.line}>
      <Text style={[styles.lineLabel, { color: palette.muted }]}>{label}</Text>
      <Text style={[styles.lineValue, { color: strong ? palette.profit : palette.ink }, strong && styles.strong]}>{value}</Text>
    </View>
  )
}

export default function NightmareZoneScreen () {
  const market = useMarket()
  const { palette } = useTheme()
  const [rateText, setRateText] = useState(String(DEFAULT_POINTS_PER_HOUR))
  const [hoursText, setHoursText] = useState(String(DEFAULT_HOURS))
  const box = useMemo(() => (market.market ? herbBoxValue(market.market) : null), [market.market])
  const plan = nmzPlan({
    pointsPerHour: toInt(rateText) ?? 0,
    hours: toInt(hoursText) ?? 0,
    boxValue: box?.value ?? null,
    pointsPerBox: HERB_BOX.points,
    boxesPerDay: HERB_BOX.perDay
  })

  if (market.isLoading) return <LoadingState />
  if (!market.market) return <ErrorState message={market.error?.message ?? 'Could not load prices'} onRetry={market.refresh} />

  const card = [styles.card, { backgroundColor: palette.card, borderColor: palette.rule }]
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={styles.list}>
      <Text style={[styles.intro, { color: palette.muted }]}>
        Herb boxes cost {HERB_BOX.points.toLocaleString('en-US')} points at Dom Onion, {HERB_BOX.perDay} a day. Each holds {HERB_BOX.rolls} grimy herbs, priced here at live sell prices after GE tax.
      </Text>

      <View style={card}>
        <NumberField label="Points/hr" value={rateText} onChange={setRateText} />
        <NumberField label="Hours" value={hoursText} onChange={setHoursText} />
      </View>

      <View style={card}>
        <Line label="Points earned" value={plan.points.toLocaleString('en-US')} />
        <Line label="Herb boxes" value={`${plan.boxes} of ${HERB_BOX.perDay}`} />
        <Line label="Box value" value={box ? gpFull(box.value) : 'Herb prices missing'} />
        <Line label="Points left over" value={plan.spare.toLocaleString('en-US')} />
        <Line label="Herb box profit" value={plan.gp === null ? '–' : gpFull(plan.gp)} strong />
        <Text style={[styles.small, { color: palette.muted }]}>
          {Number.isFinite(plan.hoursForLimit) ? `${qty(Math.round(plan.hoursForLimit * 10) / 10)} hours of points buys the daily limit.` : 'Enter your points per hour.'}
          {plan.gpPerPoint !== null ? ` About ${plan.gpPerPoint.toFixed(2)} gp a point.` : ''}
        </Text>
      </View>

      {box ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: palette.ink }]}>Expected herbs per box</Text>
          {box.herbs.map(h => (
            <View key={h.id} style={styles.herb}>
              <ItemIcon icon={h.icon} size={28} />
              <Text style={[styles.herbName, { color: palette.ink }]} numberOfLines={1}>{h.name}</Text>
              <Text style={[styles.herbQty, { color: palette.muted }]}>{h.expectedQty.toFixed(2)} × {gpPrice(h.net)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <Pressable onPress={() => Linking.openURL(HERB_BOX.source)} accessibilityRole="link" style={styles.source}>
        <Text style={{ color: palette.brand, fontSize: 13, fontWeight: '600' }}>Herb box on the OSRS Wiki</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md, paddingBottom: 120 },
  intro: { fontSize: 13, lineHeight: 18 },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.sm },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  lineLabel: { fontSize: 14 },
  lineValue: { fontSize: 14, fontVariant: ['tabular-nums'] },
  strong: { fontSize: 16, fontWeight: '700' },
  small: { fontSize: 12.5, lineHeight: 17 },
  herb: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  herbName: { flex: 1, fontSize: 14 },
  herbQty: { fontSize: 13, fontVariant: ['tabular-nums'] },
  source: { alignItems: 'center', padding: space.md }
})
