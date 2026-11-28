// Saplings, Barrows repair and the Nightmare Zone herb box, as engine data.
// Sapling and repair recipes are ProcessRecipes, so rankProcessFlips prices them
// like every other method.

import barrowsPieces from './data/barrowsPieces.js'
import herbBox from './data/herbBox.js'
import saplings from './data/saplings.js'
import { geTax } from './geTax.js'

export const FILLED_PLANT_POT_ID = 5354

// Seed + filled plant pot makes a seedling; watered, it grows into the sapling
// (a few minutes). Needs a gardening trowel and a watering can.
export function saplingRecipes (list = saplings) {
  return list.map(s => Object.freeze({
    id: `sapling:${s.saplingId}`,
    method: 'saplings',
    name: s.name,
    inputs: [{ id: s.seedId, qty: 1 }, { id: FILLED_PLANT_POT_ID, qty: 1 }],
    outputs: [{ id: s.saplingId, qty: 1 }],
    coinCost: 0,
    members: true
  }))
}

// Full NPC repair fee (Bob in Lumbridge and the other repairers) for a fully
// degraded piece, per the OSRS Wiki's Barrows equipment page.
export const BARROWS_REPAIR_COST = Object.freeze({ helm: 60_000, body: 90_000, legs: 80_000, weapon: 100_000 })
export const MAX_SMITHING_LEVEL = 99

// A POH armour stand charges NPC cost × (1 − Smithing level / 200).
export function barrowsRepairCost (slot, smithingLevel = null) {
  const base = BARROWS_REPAIR_COST[slot]
  if (!base) return null
  if (!Number.isInteger(smithingLevel) || smithingLevel < 1) return base
  const level = Math.min(smithingLevel, MAX_SMITHING_LEVEL)
  return Math.floor(base * (1 - level / 200))
}

// smithingLevel: null = NPC full price; a level = POH armour stand price.
export function barrowsRepairRecipes ({ smithingLevel = null } = {}, list = barrowsPieces) {
  return list.map(p => Object.freeze({
    id: `barrows:${p.repairedId}`,
    method: 'barrows-repair',
    name: p.name,
    inputs: [{ id: p.brokenId, qty: 1 }],
    outputs: [{ id: p.repairedId, qty: 1 }],
    coinCost: barrowsRepairCost(p.slot, smithingLevel),
    members: true
  }))
}

export const HERB_BOX = herbBox

// Expected coins from one herb box: each roll is one grimy herb, sold at its
// instant-sell (high) price after GE tax. Null until every herb has a price.
export function herbBoxValue (market, box = herbBox) {
  const totalWeight = box.herbs.reduce((sum, h) => sum + h.weight, 0)
  const herbs = box.herbs.map(h => {
    const item = market.get(h.id)
    const net = item?.high ? item.high - geTax(item.high, h.id) : null
    const expectedQty = box.rolls * h.weight / totalWeight
    return Object.freeze({ id: h.id, name: item?.name ?? h.name, icon: item?.icon ?? null, net, expectedQty, value: net === null ? null : net * expectedQty })
  })
  if (herbs.some(h => h.value === null)) return null
  return Object.freeze({ value: Math.floor(herbs.reduce((sum, h) => sum + h.value, 0)), herbs: Object.freeze(herbs) })
}
