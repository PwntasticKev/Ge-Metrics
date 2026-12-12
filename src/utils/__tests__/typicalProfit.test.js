import { describe, expect, it } from 'vitest'
import { COMBINATION_RECIPES, buildCombinationRows, isRecommendable } from '../flipRows.js'

const NOW = 1_800_000_000
const item = (id, name, low, high, extra = {}) => ({ id, name, icon: `${name}.png`, low, high, limit: 10, volume: 600_000, highTime: NOW - 60, lowTime: NOW - 60, ...extra })
const recipe = { id: 'ge:1', kind: 'ge-set', setId: 1, parts: [{ id: 2, qty: 1 }, { id: 3, qty: 2 }], conversionCost: 0, reversible: true }
const build = (items, options = {}, r = recipe) => buildCombinationRows([r], items, { nowSec: NOW, ...options })[0]
const day = (avgLow, avgHigh) => ({ avgLow, avgHigh })

describe('typical profit (yesterday\'s average prices)', () => {
  it('works out profit at the averages and bases the 4h estimate on the lower one', () => {
    const row = build([
      item(1, 'Set', 9_000, 10_000, day(9_000, 9_500)),
      item(2, 'Top', 3_000, 3_100, day(3_000, 3_100)),
      item(3, 'Legs', 3_000, 3_100, day(3_000, 3_100))
    ])
    // Live: 10,000 - 9,000 - 200 tax. Typical: 9,500 - 9,000 - 190 tax.
    expect(row).toMatchObject({ direction: 'combine', profit: 800, typicalProfit: 310, maxQty: 5, potential: 1_550 })
    expect(build([
      item(1, 'Set', 9_000, 10_000, day(9_000, 12_000)),
      item(2, 'Top', 3_000, 3_100, day(3_000, 3_100)),
      item(3, 'Legs', 3_000, 3_100, day(3_000, 3_100))
    ]).potential).toBe(4_000) // never better than live
  })

  it('does not recommend a flip that loses money at average prices', () => {
    const row = build([
      item(1, 'Set', 9_500, 10_000, day(9_000, 9_100)),
      item(2, 'Top', 3_000, 3_100, day(3_000, 3_010)),
      item(3, 'Legs', 3_000, 3_100, day(3_000, 3_010))
    ])
    expect(row.profit).toBe(800)
    expect(row.typicalProfit).toBeLessThan(0)
    expect(isRecommendable(row)).toBe(false)
  })

  it('picks the direction that also works at average prices, however it is ranked', () => {
    const items = [
      item(1, 'Set', 10_000, 10_700, day(10_300, 10_700)),
      item(2, 'Top', 3_300, 3_700, day(3_300, 3_450)),
      item(3, 'Legs', 3_300, 3_700, day(3_300, 3_450))
    ]
    for (const sortBy of ['potential', 'profit', 'roi']) {
      expect(build(items, { sortBy }).direction).toBe('combine')
    }
  })

  it('keeps the cash cap consistent with the lower profit', () => {
    const row = build([
      item(1, 'Set', 9_000, 10_000, day(9_000, 9_500)),
      item(2, 'Top', 3_000, 3_100, day(3_000, 3_100)),
      item(3, 'Legs', 3_000, 3_100, day(3_000, 3_100))
    ], { budget: 18_000 })
    expect(row).toMatchObject({ maxQty: 2, potential: 620 })
  })

  it('falls back to live prices when an average is missing', () => {
    const row = build([item(1, 'Set', 9_000, 10_000), item(2, 'Top', 3_000, 3_100), item(3, 'Legs', 3_000, 3_100)])
    expect(row).toMatchObject({ typicalProfit: null, potential: 4_000 })
    expect(isRecommendable(row)).toBe(true)
  })
})

describe('big margins', () => {
  const items = avg => [
    item(1, 'Set', 9_000, 15_000, avg ? day(9_000, 14_000) : {}),
    item(2, 'Top', 3_000, 3_010, day(3_000, 3_010)),
    item(3, 'Legs', 3_000, 3_010, day(3_000, 3_010))
  ]
  it('are trusted for GE sets when yesterday\'s prices also made money', () => {
    expect(build(items(true)).suspicious).toBe(false)
    expect(build(items(false)).suspicious).toBe(true)
  })
  it('stay flagged for crafted recipes', () => {
    expect(build(items(true), {}, { ...recipe, kind: 'combine', reversible: false }).suspicious).toBe(true)
  })
})

describe('what a row shows', () => {
  it('lists everything you buy and everything you sell, with totals', () => {
    const row = build([
      item(1, 'Set', 9_000, 9_100),
      item(2, 'Top', 3_000, 3_700),
      item(3, 'Legs', 3_000, 3_700)
    ])
    expect(row.direction).toBe('split')
    expect(row.items.map(i => [i.name, i.low])).toEqual([['Set', 9_000]])
    expect(row.sellItems.map(i => [i.name, i.qty, i.price])).toEqual([['Top', undefined, 3_700], ['Legs', 2, 3_700]])
    expect(row.cost).toBe(9_000)
  })

  it('counts an NPC fee in the cost', () => {
    const row = build([item(1, 'Set', 9_000, 12_000), item(2, 'Top', 3_000, 3_100), item(3, 'Legs', 3_000, 3_100)], {}, { ...recipe, kind: 'combine', reversible: false, conversionCost: 500 })
    expect(row).toMatchObject({ cost: 9_500, fee: 500 })
  })
})

it('leaves out chance drops listed as recipes (a squid beak is a 1/512 roll)', () => {
  expect(COMBINATION_RECIPES.some(r => r.setId === 31572)).toBe(false)
})
