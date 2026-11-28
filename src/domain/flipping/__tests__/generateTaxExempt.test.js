import { describe, it, expect } from 'vitest'
import { parseExemptLinks, resolveExemptItems } from '../../../../scripts/generate-tax-exempt.js'

describe('parseExemptLinks', () => {
  const text = `==Tax==\nstuff [[Not this]]\n===Exempt from tax===\n* [[Old school bond]]s\n* [[Games necklace|Games necklace(8)]]\n==Next==\n[[Also not]]`
  it('reads only the exemption section and keeps shown names', () => {
    expect(parseExemptLinks(text)).toEqual([
      { page: 'Old school bond', shown: null },
      { page: 'Games necklace', shown: 'Games necklace(8)' }
    ])
  })
  it('fails loudly if the section disappears', () => {
    expect(() => parseExemptLinks('nothing here')).toThrow(/Exempt from tax/)
  })
})

describe('resolveExemptItems', () => {
  const mapping = [
    { id: 13190, name: 'Old school bond' },
    { id: 3853, name: 'Games necklace(8)' },
    { id: 3008, name: 'Energy potion(4)' },
    { id: 3010, name: 'Energy potion(3)' },
    { id: 3012, name: 'Energy potion(2)' },
    { id: 3014, name: 'Energy potion(1)' },
    { id: 3016, name: 'Super energy(4)' }
  ]
  it('expands a potion page link to every dose (regression: energy potions were dropped)', () => {
    const { items, unresolved } = resolveExemptItems([{ page: 'Energy potion', shown: null }], mapping)
    expect([...items.keys()].sort()).toEqual([3008, 3010, 3012, 3014])
    expect(unresolved).toEqual([])
  })
  it('prefers the exact shown name over dose expansion', () => {
    const { items } = resolveExemptItems([{ page: 'Games necklace', shown: 'Games necklace(8)' }, { page: 'Old school bond', shown: null }], mapping)
    expect([...items.keys()]).toEqual([3853, 13190])
  })
  it('reports links that match nothing', () => {
    expect(resolveExemptItems([{ page: 'Nope', shown: null }], mapping).unresolved).toEqual(['Nope'])
  })
})
