import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useAverages } from '../../api/useAverages'
import { useMarket } from '../../api/useMarket'
import { useHourSnapshot } from '../../api/useScanner'
import { DetailsLink } from '../../components/DetailsLink'
import { FlipListScreen } from '../../components/FlipListScreen'
import { FlipRow } from '../../components/FlipRow'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Sparkline } from '../../components/Sparkline'
import { changeText, gpPrice, stripUncharged } from '../../lib/format'
import { findIndex, MARKET_INDEXES, summarizeIndex, type IndexDef, type IndexRow, type IndexSummary } from '../../lib/marketWatch'
import { useNow } from '../../lib/useNow'
import { useTheme } from '../../theme/ThemeProvider'

const SNAPSHOT_TICK_MS = 5 * 60_000

// Same cached snapshots as the scanner and market mood: /1h, /24h and the
// same hour yesterday (one extra /1h request an hour at most).
function useSummaries (defs: readonly IndexDef[]) {
  const market = useMarket()
  const { h1, h24 } = useAverages()
  const now = useNow(SNAPSHOT_TICK_MS)
  const dayAgo = useHourSnapshot(24, now)
  const summaries = useMemo(() => {
    if (!market.market) return []
    const items = market.market.all()
    return defs.map(def => summarizeIndex(def, items, { hour: h1, hourDayAgo: dayAgo, day: h24 }))
  }, [market.market, defs, h1, h24, dayAgo])
  return { market, summaries, hasChange: Boolean(h1 && dayAgo) }
}

const changeOrDash = (change: number | null) => (change === null ? '–' : changeText(change))

function IndexList () {
  const { market, summaries, hasChange } = useSummaries(MARKET_INDEXES)
  const { palette } = useTheme()
  const byKey = new Map(MARKET_INDEXES.map(d => [d.key, d]))
  return (
    <FlipListScreen<IndexSummary>
      market={market}
      header={<ScreenHeader inset={false} meta={hasChange ? '24h change' : 'Loading 24h change'} />}
      data={summaries}
      keyOf={s => s.key}
      extraData={hasChange}
      renderRow={s => {
        const def = byKey.get(s.key)
        return (
          <FlipRow
            icon={def?.icon ?? null}
            name={def?.title ?? s.key}
            meta={`${s.rows.length} items, ${s.up} up, ${s.down} down`}
            value={changeOrDash(s.change24h)}
            valueTone="ink"
            valueCaption={s.value === null ? 'index' : `avg ${gpPrice(Math.round(s.value))}`}
            expanded={false}
            onToggle={() => router.push({ pathname: '/tools/market-watch', params: { index: s.key } })}
          />
        )
      }}
      empty={{ title: 'No indexes', body: 'Pull down to refresh.' }}
      footer={<Text style={[styles.note, { color: palette.muted }]}>Each index is its items&apos; average price weighted by trades, and their 24h change weighted by value traded. Same categories as the website&apos;s Market watch.</Text>}
    />
  )
}

function IndexDetail ({ def }: { def: IndexDef }) {
  const defs = useMemo(() => [def], [def])
  const { market, summaries } = useSummaries(defs)
  const { palette } = useTheme()
  const [openId, setOpenId] = useState<number | null>(null)
  const onToggle = useCallback((id: number) => setOpenId(prev => (prev === id ? null : id)), [])
  const summary = summaries[0]
  const meta = summary ? `${changeOrDash(summary.change24h)} 24h, avg ${gpPrice(summary.value === null ? null : Math.round(summary.value))}` : undefined
  return (
    <FlipListScreen<IndexRow>
      market={market}
      header={<ScreenHeader inset={false} meta={meta} />}
      data={summary?.rows ?? []}
      keyOf={r => String(r.id)}
      extraData={openId}
      renderRow={r => (
        <FlipRow
          icon={r.icon}
          name={stripUncharged(r.name)}
          meta={`${gpPrice(r.price === null ? null : Math.round(r.price))}${r.dayTrades ? `, ${r.dayTrades.toLocaleString('en-US')} traded today` : ''}`}
          value={changeOrDash(r.change24h)}
          valueTone="ink"
          valueCaption="24h"
          expanded={openId === r.id}
          onToggle={() => onToggle(r.id)}
        >
          <Sparkline itemId={r.id} />
          <DetailsLink itemId={r.id} />
        </FlipRow>
      )}
      empty={{ title: 'No items in this index', body: 'Pull down to refresh.' }}
      footer={<Text style={[styles.note, { color: palette.muted }]}>{def.blurb}</Text>}
    />
  )
}

export default function MarketWatchScreen () {
  const { index } = useLocalSearchParams<{ index?: string }>()
  const def = findIndex(index)
  return (
    <>
      <Stack.Screen options={{ title: def ? def.title : 'Market watch' }} />
      {def ? <IndexDetail key={def.key} def={def} /> : <IndexList />}
    </>
  )
}

const styles = StyleSheet.create({
  note: { fontSize: 12.5, textAlign: 'center', padding: 20, lineHeight: 18 }
})
