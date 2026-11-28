/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Market, MarketItem, WikiAverage, WikiMappingEntry, WikiPrice } from '@ge/engine'
import { withMarketTime } from '../marketClock.ts'

// The real engine, loaded by path because `@ge/engine` is a Metro alias.
interface Engine {
  createMarketFromWiki: (data: { mapping: WikiMappingEntry[]; latest: Record<string, WikiPrice>; volumes?: Record<string, number> }, options?: { nowSec?: number }) => Market
  computeItemFlip: (item: MarketItem, options?: { nowSec?: number }) => { ageSec: number | null; stale: boolean } | null
  dailyVolumesFrom: (averages?: Record<string, WikiAverage>) => Record<string, number>
}
const enginePath = '../../../../src/domain/flipping/index.js'
const engine = await import(enginePath) as Engine

const HOUR = 3600
const FETCHED_SEC = 1_795_800_000
const mapping: WikiMappingEntry[] = [{ id: 536, name: 'Dragon bones', limit: 7500 }]
const latest: Record<string, WikiPrice> = { 536: { high: 3800, highTime: FETCHED_SEC - 60, low: 3700, lowTime: FETCHED_SEC - 60 } }

describe('withMarketTime (regression: cached quotes looked fresh)', () => {
  it('ages a quote restored from cache by the wall clock, not the download time', () => {
    const base = engine.createMarketFromWiki({ mapping, latest })
    const coldStart = withMarketTime(base, (FETCHED_SEC + 20 * HOUR) * 1000)
    const flip = engine.computeItemFlip(coldStart.get(536)!, { nowSec: coldStart.nowSec })
    assert.equal(flip?.ageSec, 20 * HOUR + 60)
    assert.equal(flip?.stale, true)
  })
  it('keeps the same lookups, so re-clocking is cheap', () => {
    const base = engine.createMarketFromWiki({ mapping, latest })
    const later = withMarketTime(base, Date.now())
    assert.equal(later.get(536), base.get(536))
    assert.ok(Object.isFrozen(later))
  })
})

describe('daily volume (regression: /volumes is ~1 hour of trades)', () => {
  it('is both sides of the 24h window', () => {
    const day: Record<string, WikiAverage> = { 536: { avgHighPrice: 3797, highPriceVolume: 1_009_896, avgLowPrice: 3740, lowPriceVolume: 1_104_360 } }
    const market = engine.createMarketFromWiki({ mapping, latest, volumes: engine.dailyVolumesFrom(day) })
    assert.equal(market.get(536)?.dailyVolume, 2_114_256)
  })
})
