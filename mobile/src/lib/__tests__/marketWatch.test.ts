/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findIndex, MARKET_INDEXES, summarizeIndex, type WatchItem } from '../marketWatch.ts'
import { foodFilter, herbsFilter, logsFilter, potionsFilter, raidsFilter } from '../marketWatchFilters.ts'

const avg = (high: number, low: number, vol: number) => ({ avgHighPrice: high, avgLowPrice: low, highPriceVolume: vol, lowPriceVolume: vol })
const item = (id: number, name: string, price = 100): WatchItem => ({ id, name, icon: null, high: price, low: price })

describe('market watch filters', () => {
  it('matches the web categories', () => {
    assert.equal(foodFilter({ name: 'Shark' }), true)
    assert.equal(foodFilter({ name: 'Raw shark' }), false)
    assert.equal(potionsFilter({ name: 'Prayer potion(4)' }), true)
    assert.equal(potionsFilter({ name: 'Prayer potion (unf)' }), false)
    assert.equal(herbsFilter({ name: 'Ranarr weed' }), true)
    assert.equal(herbsFilter({ name: 'Grimy ranarr weed' }), false)
    assert.equal(logsFilter({ name: 'Yew logs' }), true)
    assert.equal(logsFilter({ name: 'Log basket' }), false)
    assert.equal(raidsFilter({ name: 'twisted bow' }), true)
  })
  it('has the eight web indexes', () => {
    assert.deepEqual(MARKET_INDEXES.map(i => i.key), ['food', 'potions', 'herbs', 'runes', 'logs', 'metals', 'raids', 'bot-farm'])
    assert.equal(findIndex('nope'), undefined)
  })
})

describe('summarizeIndex', () => {
  const logs = findIndex('logs')!
  const items = [item(1, 'Yew logs', 300), item(2, 'Magic logs', 1000), item(3, 'Oak logs', 50), item(4, 'Shark', 900)]
  const snapshots = {
    hour: { 1: avg(330, 330, 100), 2: avg(950, 950, 100) },
    hourDayAgo: { 1: avg(300, 300, 100), 2: avg(1000, 1000, 100) },
    day: { 1: avg(310, 310, 3000), 2: avg(980, 980, 1000) }
  }

  it('keeps only the category, busiest first, with live prices as fallback', () => {
    const s = summarizeIndex(logs, items, snapshots)
    assert.deepEqual(s.rows.map(r => r.name), ['Yew logs', 'Magic logs', 'Oak logs'])
    assert.equal(s.rows[2].price, 50)
    assert.equal(s.rows[2].change24h, null)
  })

  it('weights the value by trades and the change by value traded', () => {
    const s = summarizeIndex(logs, items, snapshots)
    // trades 6000 @ 330, 2000 @ 950 -> 485
    assert.equal(s.value, (6000 * 330 + 2000 * 950) / 8000)
    // yew +10% on 6000 x 310, magic -5% on 2000 x 980
    const expected = (6000 * 310 * 0.1 + 2000 * 980 * -0.05) / (6000 * 310 + 2000 * 980)
    assert.ok(Math.abs((s.change24h ?? 0) - expected) < 1e-12)
    assert.equal(s.up, 1)
    assert.equal(s.down, 1)
  })

  it('has no change without yesterday', () => {
    const s = summarizeIndex(logs, items, { ...snapshots, hourDayAgo: undefined })
    assert.equal(s.change24h, null)
  })
})
