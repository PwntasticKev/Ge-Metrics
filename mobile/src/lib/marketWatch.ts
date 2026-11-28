// Market watch: eight category indexes, like the website's Market watch page.
// Each index is its items' trade-weighted average price now, and the
// value-weighted 24h change of the items (same weighting as the scanner's
// GE index). Built from the bulk /1h, /24h and same-hour-yesterday /1h
// snapshots the app already caches, so it costs no extra requests. Pure.
import { balancedMid, changeRatio, midOf, tradesOf, type Averages } from './scanMath.ts'
import {
  botFarmFilter, foodFilter, herbsFilter, logsFilter, oresAndBarsFilter, potionsFilter, raidsFilter, runesFilter, type Named
} from './marketWatchFilters.ts'

export interface IndexDef {
  key: string
  title: string
  blurb: string
  icon: string
  filter: (item: Named) => boolean
}

export const MARKET_INDEXES: readonly IndexDef[] = [
  { key: 'food', title: 'Food', blurb: 'Popular cooked fish, pies, potatoes and other consumables.', icon: 'Shark.png', filter: foodFilter },
  { key: 'potions', title: 'Potions', blurb: 'Common combat and utility potions, every dose.', icon: 'Prayer potion(4).png', filter: potionsFilter },
  { key: 'herbs', title: 'Herbs', blurb: 'Clean herbs used in Herblore.', icon: 'Ranarr weed.png', filter: herbsFilter },
  { key: 'runes', title: 'Runes', blurb: 'Elemental and catalytic runes.', icon: 'Nature rune.png', filter: runesFilter },
  { key: 'logs', title: 'Logs', blurb: 'Logs used in Fletching, Firemaking and Construction.', icon: 'Yew logs.png', filter: logsFilter },
  { key: 'metals', title: 'Metals', blurb: 'Ores and bars.', icon: 'Runite bar.png', filter: oresAndBarsFilter },
  { key: 'raids', title: 'Raids', blurb: 'Major uniques from the Chambers of Xeric, Theatre of Blood and Tombs of Amascut.', icon: 'Twisted bow.png', filter: raidsFilter },
  { key: 'bot-farm', title: 'Bot farm', blurb: 'Heavily botted resources. Sharp drops often follow new bot farms; rises often follow ban waves.', icon: "Zulrah's scales 5.png", filter: botFarmFilter }
]

export const findIndex = (key: string | undefined): IndexDef | undefined => MARKET_INDEXES.find(i => i.key === key)

export interface WatchItem extends Named {
  id: number
  icon: string | null
  high: number | null
  low: number | null
}

export interface WatchSnapshots {
  /** /1h now. */
  hour: Averages | undefined
  /** /1h for the same hour yesterday. */
  hourDayAgo: Averages | undefined
  /** /24h now (trade counts). */
  day: Averages | undefined
}

export interface IndexRow {
  id: number
  name: string
  icon: string | null
  /** Last hour's mid when both sides traded, else the live high/low mid. */
  price: number | null
  change24h: number | null
  dayTrades: number
}

export interface IndexSummary {
  key: string
  /** Trade-weighted average price of the items, now. */
  value: number | null
  /** Value-weighted 24h change of the items that have one. */
  change24h: number | null
  up: number
  down: number
  rows: IndexRow[]
}

const livePrice = (item: WatchItem): number | null =>
  item.high && item.low ? (item.high + item.low) / 2 : (item.high ?? item.low ?? null)

export function indexRow (item: WatchItem, s: WatchSnapshots): IndexRow {
  const key = String(item.id)
  const now = balancedMid(s.hour?.[key])
  const day = s.day?.[key]
  return {
    id: item.id,
    name: item.name,
    icon: item.icon,
    price: now ?? livePrice(item),
    change24h: changeRatio(balancedMid(s.hourDayAgo?.[key]), now),
    dayTrades: day ? tradesOf(day) : 0
  }
}

/** Moves smaller than this count as flat in the up/down counts. */
export const FLAT_BAND = 0.01

// Rows sorted by trades so the items that move the index come first.
export function summarizeIndex (def: IndexDef, items: readonly WatchItem[], s: WatchSnapshots): IndexSummary {
  const rows = items.filter(def.filter).map(item => indexRow(item, s)).sort((a, b) => b.dayTrades - a.dayTrades)
  let tradeSum = 0
  let priceSum = 0
  let valueSum = 0
  let changeSum = 0
  for (const r of rows) {
    if (r.price !== null && r.dayTrades > 0) {
      tradeSum += r.dayTrades
      priceSum += r.dayTrades * r.price
    }
    const dayMid = midOf(s.day?.[String(r.id)]) ?? r.price
    if (r.change24h !== null && dayMid) {
      const value = r.dayTrades * dayMid
      valueSum += value
      changeSum += value * r.change24h
    }
  }
  return {
    key: def.key,
    value: tradeSum > 0 ? priceSum / tradeSum : null,
    change24h: valueSum > 0 ? changeSum / valueSum : null,
    up: rows.filter(r => (r.change24h ?? 0) > FLAT_BAND).length,
    down: rows.filter(r => (r.change24h ?? 0) < -FLAT_BAND).length,
    rows
  }
}
