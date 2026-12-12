// The wiki's /24h averages and the daily volume derived from them.
//
// /24h without a timestamp is served from a CDN cache and can lag by days
// (2026-11-28: it returned the window starting 25 Nov while 26 Nov was
// already published). Windows are UTC-day aligned, so we also ask for the
// most recent complete days directly and keep whichever is newest.
//
// /volumes is not a daily volume any more (it now tracks ~1 hour of trades),
// so daily volume comes from /24h: highPriceVolume + lowPriceVolume.

export const DAY_SEC = 86_400
// How many recent complete days to try when the default window is older.
export const DAY_LOOKBACK = 2

const hasRows = body => Boolean(body?.data) && Object.keys(body.data).length > 0

// Start (UTC seconds) of the most recent complete day before nowSec.
export function lastCompleteDayStart (nowSec) {
  return Math.floor(nowSec / DAY_SEC) * DAY_SEC - DAY_SEC
}

// fetchDay(timestamp | null) -> { timestamp, data } (null = the default /24h).
// Returns the newest non-empty window; never older than the default.
export async function fetchFreshestDay (fetchDay, nowSec) {
  const fallback = await fetchDay(null)
  const newest = lastCompleteDayStart(nowSec)
  for (let i = 0; i < DAY_LOOKBACK; i++) {
    const timestamp = newest - i * DAY_SEC
    if (Number.isFinite(fallback?.timestamp) && timestamp <= fallback.timestamp) break
    try {
      const body = await fetchDay(timestamp)
      if (hasRows(body)) return body
    } catch {
      // A missing day is normal right after midnight; keep the default.
    }
  }
  return fallback
}

// { [id]: { avgHighPrice, avgLowPrice } } -> { [id]: { avgHigh, avgLow } }
export function dayPricesFrom (averages = {}) {
  const price = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null)
  return Object.fromEntries(Object.entries(averages ?? {}).map(([id, a]) => [id, { avgHigh: price(a?.avgHighPrice), avgLow: price(a?.avgLowPrice) }]))
}

// { [id]: { highPriceVolume, lowPriceVolume } } -> { [id]: items traded that day }
export function dailyVolumesFrom (averages = {}) {
  const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0)
  return Object.fromEntries(Object.entries(averages ?? {}).map(([id, a]) => [id, count(a?.highPriceVolume) + count(a?.lowPriceVolume)]))
}
