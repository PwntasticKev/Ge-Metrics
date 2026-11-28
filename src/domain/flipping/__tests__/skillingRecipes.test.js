import { describe, it, expect } from 'vitest'
import mappingSubset from './fixtures/mappingSubset.json'
import barrowsPieces from '../data/barrowsPieces.js'
import saplings from '../data/saplings.js'
import {
  BARROWS_REPAIR_COST, FILLED_PLANT_POT_ID, HERB_BOX, barrowsRepairCost, barrowsRepairRecipes,
  computeProcessFlip, createMarket, herbBoxValue, saplingRecipes
} from '../index.js'

// mappingSubset.json: id -> name for every id below, copied from the wiki
// prices API /mapping on 2026-11-28.
const nameOf = id => mappingSubset[String(id)]
const NOW = 1_800_000_000

describe('sapling data', () => {
  it('every id exists in /mapping under the expected name', () => {
    expect(nameOf(FILLED_PLANT_POT_ID)).toBe('Filled plant pot')
    for (const s of saplings) {
      expect(nameOf(s.saplingId)).toBe(s.name)
      expect(nameOf(s.seedId)).toBe(s.seed)
    }
  })

  it('includes the newer Varlamore trees', () => {
    expect(saplings.map(s => s.name)).toEqual(expect.arrayContaining(['Camphor sapling', 'Ironwood sapling', 'Rosewood sapling']))
  })

  it('builds seed + filled plant pot recipes', () => {
    const oak = saplingRecipes().find(r => r.name === 'Oak sapling')
    expect(oak.inputs).toEqual([{ id: 5312, qty: 1 }, { id: FILLED_PLANT_POT_ID, qty: 1 }])
    expect(oak.outputs).toEqual([{ id: 5370, qty: 1 }])
  })
})

describe('barrows repair', () => {
  it('every id exists in /mapping and the broken piece is the repaired name + " 0"', () => {
    expect(barrowsPieces).toHaveLength(24)
    for (const p of barrowsPieces) {
      expect(nameOf(p.repairedId)).toBe(p.name)
      expect(nameOf(p.brokenId)).toBe(`${p.name} 0`)
      expect(BARROWS_REPAIR_COST[p.slot]).toBeGreaterThan(0)
    }
  })

  it('each set costs 330k at an NPC', () => {
    const recipes = barrowsRepairRecipes()
    const dharok = recipes.filter(r => r.name.startsWith("Dharok's"))
    expect(dharok.reduce((sum, r) => sum + r.coinCost, 0)).toBe(330_000)
  })

  it('applies the armour stand discount: cost x (1 - Smithing / 200)', () => {
    expect(barrowsRepairCost('weapon')).toBe(100_000)
    expect(barrowsRepairCost('weapon', 99)).toBe(50_500)
    expect(barrowsRepairCost('helm', 1)).toBe(59_700)
    expect(barrowsRepairCost('helm', 120)).toBe(barrowsRepairCost('helm', 99))
    expect(barrowsRepairCost('helm', 0)).toBe(60_000)
    expect(barrowsRepairCost('cape', 50)).toBeNull()
    const set99 = barrowsRepairRecipes({ smithingLevel: 99 }).filter(r => r.name.startsWith("Dharok's"))
    expect(set99.reduce((sum, r) => sum + r.coinCost, 0)).toBe(166_650)
  })

  it('prices a repair through the process engine', () => {
    const market = createMarket([
      { id: 4884, name: "Dharok's helm 0", low: 1_000_000, high: 1_010_000, limit: 15, volume: 600, highTime: NOW, lowTime: NOW },
      { id: 4716, name: "Dharok's helm", low: 1_150_000, high: 1_200_000, limit: 15, volume: 600, highTime: NOW, lowTime: NOW }
    ], { nowSec: NOW })
    const helm = barrowsRepairRecipes().find(r => r.id === 'barrows:4716')
    // 1.2M - 24k tax - 1M - 60k repair
    expect(computeProcessFlip(helm, market).profit).toBe(116_000)
  })
})

describe('herb box', () => {
  it('weights add up to 128 and every herb is a real grimy herb', () => {
    expect(HERB_BOX.herbs.reduce((s, h) => s + h.weight, 0)).toBe(128)
    for (const h of HERB_BOX.herbs) expect(nameOf(h.id)).toBe(h.name)
    expect(HERB_BOX).toMatchObject({ points: 9500, perDay: 15, rolls: 7 })
  })

  it('values a box as 7 rolls of the herb table after tax', () => {
    const market = createMarket(HERB_BOX.herbs.map(h => ({ id: h.id, name: h.name, high: 1000, low: 900 })), { nowSec: NOW })
    // 1000 - 20 tax, 7 herbs
    expect(herbBoxValue(market).value).toBe(6860)
  })

  it('is null until every herb has a price', () => {
    expect(herbBoxValue(createMarket([], { nowSec: NOW }))).toBeNull()
  })
})
