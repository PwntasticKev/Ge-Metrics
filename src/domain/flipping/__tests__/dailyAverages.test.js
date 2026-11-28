import { describe, expect, it, vi } from 'vitest'
import { dailyVolumesFrom, fetchFreshestDay, lastCompleteDayStart } from '../dailyAverages.js'

const NOV_25 = 1_795_651_200
const NOV_26 = NOV_25 + 86_400
const NOV_27 = NOV_26 + 86_400
const NOW = NOV_27 + 86_400 + 17 * 3600 // 28 Nov, 17:00 UTC
const day = (timestamp, rows = { 536: { highPriceVolume: 1, lowPriceVolume: 2 } }) => ({ timestamp, data: rows })

describe('lastCompleteDayStart', () => {
  it('is yesterday at 00:00 UTC', () => expect(lastCompleteDayStart(NOW)).toBe(NOV_27))
})

describe('fetchFreshestDay', () => {
  it('regression: skips a default /24h that lags by days', async () => {
    const fetchDay = vi.fn(async t => (t === null ? day(NOV_25) : t === NOV_27 ? day(NOV_27, {}) : day(t)))
    const body = await fetchFreshestDay(fetchDay, NOW)
    expect(body.timestamp).toBe(NOV_26)
    expect(fetchDay.mock.calls.map(([t]) => t)).toEqual([null, NOV_27, NOV_26])
  })
  it('uses the default when it is already the newest day', async () => {
    const fetchDay = vi.fn(async t => day(t ?? NOV_27))
    expect((await fetchFreshestDay(fetchDay, NOW)).timestamp).toBe(NOV_27)
    expect(fetchDay).toHaveBeenCalledTimes(1)
  })
  it('falls back to the default when the dated requests fail', async () => {
    const fetchDay = vi.fn(async t => { if (t !== null) throw new Error('404'); return day(NOV_25) })
    expect((await fetchFreshestDay(fetchDay, NOW)).timestamp).toBe(NOV_25)
  })
})

describe('dailyVolumesFrom', () => {
  it('adds both sides of the day', () => {
    expect(dailyVolumesFrom({ 536: { highPriceVolume: 1_009_896, lowPriceVolume: 1_104_360 }, 1: { highPriceVolume: null, lowPriceVolume: 3 } }))
      .toEqual({ 536: 2_114_256, 1: 3 })
  })
})
