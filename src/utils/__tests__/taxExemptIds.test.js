// Regression: legacy web profit paths called calculateGETax(price) without the
// item id, so tax-exempt items (bonds, energy potions, tablets...) showed a
// 2% tax they never pay.
import { describe, expect, test, vi } from 'vitest'
import { allItems, calculateGETax } from '../utils.jsx'
import { processPotionData } from '../potion-calculation.js'

const BOND = 13190

describe('tax-exempt items on legacy web paths', () => {
  test('calculateGETax honours exempt ids, including string ids from routes/JSON', () => {
    expect(calculateGETax(10_000_000, BOND)).toBe(0)
    expect(calculateGETax(10_000_000, String(BOND))).toBe(0)
    expect(calculateGETax(10_000_000, 4151)).toBe(200_000)
  })

  test('All Items profit for a bond is untaxed', () => {
    const rows = allItems([{ id: BOND, name: 'Old school bond', icon: 'Old school bond.png' }], { [BOND]: { high: 10_500_000, low: 10_300_000 } })
    expect(rows[0].profit).toBe(new Intl.NumberFormat().format(200_000))
  })

  test('energy potion (4) decant revenue is untaxed', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const mapping = [
      { id: 3008, name: 'Energy potion(4)' },
      { id: 3010, name: 'Energy potion(3)' }
    ]
    const prices = { 3008: { high: 1000, low: 900 }, 3010: { high: 800, low: 700 } }
    const [family] = processPotionData(mapping, prices, {})
    const fromThree = family.combinations.find(c => c.dose === '3')
    // (3) -> (4): buy 4/3 of a (3) at 700, sell the (4) at 1000 with no tax.
    expect(fromThree.profitPerPotion).toBeCloseTo(1000 - 700 * 4 / 3, 5)
  })
})
