import { describe, it, expect } from 'vitest'
import { createMarket, computeSetFlip, setHolding } from '../index.js'

const NOW = 1_800_000_000
const fresh = { highTime: NOW - 60, lowTime: NOW - 120 }
const item = (id, name, low, high, extra = {}) => ({ id, name, low, high, limit: 100, volume: 6000, ...fresh, ...extra })
const recipe = { id: 'ge:1', kind: 'ge-set', setId: 1, parts: [{ id: 2, qty: 1 }, { id: 3, qty: 2 }], conversionCost: 0, reversible: true }

describe('setHolding', () => {
  it('prices each part to sell after splitting a set you hold', () => {
    const market = createMarket([item(1, 'Set', 9000, 10_000), item(2, 'Helm', 2000, 5100), item(3, 'Gauntlet', 1000, 2600)], { nowSec: NOW })
    const holding = setHolding(recipe, market)
    expect(holding.parts.map(p => [p.name, p.qty, p.price, p.tax, p.net])).toEqual([
      ['Helm', 1, 5100, 102, 4998],
      ['Gauntlet', 2, 2600, 52, 2548]
    ])
    expect(holding.partsNet).toBe(4998 + 2548 * 2)
    expect(holding.setPrice).toBe(10_000)
    expect(holding.setNet).toBe(10_000 - 200)
    expect(holding.best).toBe('parts')
    expect(holding.gain).toBe(4998 + 2548 * 2 - 9800)
  })

  it('says keep it whole when the set sells for more', () => {
    const market = createMarket([item(1, 'Set', 9000, 10_000), item(2, 'Helm', 2000, 2100), item(3, 'Gauntlet', 1000, 1100)], { nowSec: NOW })
    const holding = setHolding(recipe, market)
    expect(holding.best).toBe('set')
    expect(holding.gain).toBe(9800 - (2058 + 1078 * 2))
  })

  it('is null for one-way crafted combinations and unpriced parts', () => {
    const market = createMarket([item(1, 'Set', 9000, 10_000), item(2, 'Helm', 2000, null), item(3, 'Gauntlet', 1000, 1100)], { nowSec: NOW })
    expect(setHolding({ ...recipe, reversible: false }, market)).toBeNull()
    expect(setHolding(recipe, market)).toBeNull()
  })

  it('rides along on every set flip', () => {
    const market = createMarket([item(1, 'Set', 9000, 10_000), item(2, 'Helm', 2000, 2100), item(3, 'Gauntlet', 1000, 1100)], { nowSec: NOW })
    expect(computeSetFlip(recipe, market).holding.best).toBe('set')
  })
})
