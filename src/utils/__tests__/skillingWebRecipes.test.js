import { describe, expect, it } from 'vitest'
import mapping from '../../domain/flipping/__tests__/fixtures/mappingSubset.json'
import { saplingRecipes } from '../../components/Table/data/sapling-filters.jsx'
import { barrowsRepairRecipes } from '../../components/Table/data/barrows-repair-filters.jsx'

const nameOf = id => mapping[String(id)]

describe('web sapling recipes', () => {
  it('pairs every sapling with its seed and a filled plant pot', () => {
    expect(saplingRecipes).toHaveLength(21)
    for (const r of saplingRecipes) {
      expect(nameOf(r.itemSet)).toMatch(/ sapling$/)
      expect(r.itemsToCreateSet).toContain(5354)
      expect(nameOf(5354)).toBe('Filled plant pot')
      const seed = r.itemsToCreateSet.find(id => id !== 5354)
      expect(nameOf(seed)).toMatch(/seed$|^Acorn$/)
    }
  })

  it('uses the acorn for the oak sapling, not mushroom spore', () => {
    const oak = saplingRecipes.find(r => nameOf(r.itemSet) === 'Oak sapling')
    expect(oak.itemsToCreateSet).toContain(5312)
    expect(oak.itemsToCreateSet).not.toContain(5282)
  })
})

describe('web Barrows repair recipes', () => {
  it('repairs each piece from its own fully degraded version', () => {
    expect(barrowsRepairRecipes).toHaveLength(24)
    for (const r of barrowsRepairRecipes) {
      const repaired = nameOf(r.itemSet)
      expect(nameOf(r.itemsToCreateSet[0])).toBe(`${repaired} 0`)
      expect([60000, 80000, 90000, 100000]).toContain(r.conversionCost)
    }
  })
})

describe('sapling row names', () => {
  it('keep the sapling name without a (set) suffix', async () => {
    const { getItemSetProfit } = await import('../utils.jsx')
    const items = [
      { id: 5370, name: 'Oak sapling', high: 300, low: 280 },
      { id: 5312, name: 'Acorn', high: 100, low: 90 },
      { id: 5354, name: 'Filled plant pot', high: 5, low: 3 }
    ]
    const oak = saplingRecipes.find(r => r.itemSet === 5370)
    expect(getItemSetProfit(oak, items).name).toBe('Oak sapling')
  })
})
