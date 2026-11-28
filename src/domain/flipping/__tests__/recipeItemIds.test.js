// Item ids in the recipe data must point at the items they claim to.
// fixtures/mappingNames.json is { id: name } from the wiki prices /mapping
// (2026-11-28) for every id the data files reference. Refresh it when the
// data adds ids: filter /mapping to those ids and save { id: name }.
import { describe, expect, it } from 'vitest'
import names from './fixtures/mappingNames.json'
import taxExemptSource from '../data/taxExempt.js?raw'
import geItemSets from '../data/geItemSets.js'
import wikiCombinations from '../data/wikiCombinations.js'
import wikiPotions from '../data/wikiPotions.js'
import taxExempt from '../data/taxExempt.js'
import { itemRecipes } from '../data/craftedRecipes.js'

const nameOf = id => names[id]
const norm = s => s.toLowerCase().replace(/\s+/g, ' ').trim()

const mismatches = (rows, idOf) => rows
  .filter(row => nameOf(idOf(row)) && norm(nameOf(idOf(row))) !== norm(row.name))
  .map(row => `${row.name} -> ${idOf(row)} (${nameOf(idOf(row))})`)

describe('recipe item ids match /mapping names', () => {
  it('GE item sets', () => expect(mismatches(geItemSets, s => s.setId)).toEqual([]))
  it('wiki combinations', () => expect(mismatches(wikiCombinations, s => s.setId)).toEqual([]))
  it('wiki potions (single output named after the recipe)', () =>
    expect(mismatches(wikiPotions.filter(r => r.outputs.length === 1), r => r.outputs[0].id)).toEqual([]))
  it('tax exempt ids', () => {
    const rows = [...taxExemptSource.matchAll(/^\s*(\d+), \/\/ (.+)$/gm)].map(([, id, name]) => ({ id: Number(id), name }))
    expect(rows).toHaveLength(taxExempt.length)
    expect(mismatches(rows, r => r.id)).toEqual([])
  })
})

// Hand-maintained, so pin what each one makes and what it is made from.
const CRAFTED = {
  'Pirate Hat': ['Hat eyepatch', "Pirate's hat", 'Right eye patch'],
  // Regression: pointed at Hat eyepatch (8928) instead of Pirate hat & patch.
  'Pirate hat & patch': ['Pirate hat & patch', 'Big pirate hat', 'Right eye patch'],
  // Regression: listed the chausses twice, charging for a second pair.
  Sunfire: ['Sunfire fanatic armour set', 'Sunfire fanatic helm', 'Sunfire fanatic cuirass', 'Sunfire fanatic chausses'],
  voidwaker: ['Voidwaker', 'Voidwaker hilt', 'Voidwaker gem', 'Voidwaker blade']
}

describe('crafted recipes', () => {
  it('every id is a GE item', () => {
    const ids = itemRecipes.flatMap(r => [r.itemSet, ...r.itemsToCreateSet, ...(r.qty?.id ? [r.qty.id] : [])])
    expect(ids.filter(id => !nameOf(id))).toEqual([])
  })
  it.each(Object.entries(CRAFTED))('%s makes the right item from the right parts', (key, [output, ...parts]) => {
    const recipe = itemRecipes.find(r => r.name === key)
    expect(nameOf(recipe.itemSet)).toBe(output)
    expect(recipe.itemsToCreateSet.map(nameOf)).toEqual(parts)
  })
  it('no recipe repeats a part by accident (use qty for counts)', () => {
    const repeated = itemRecipes.filter(r => new Set(r.itemsToCreateSet).size !== r.itemsToCreateSet.length).map(r => r.name)
    expect(repeated).toEqual([])
  })
})
