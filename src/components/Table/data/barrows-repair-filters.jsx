// Barrows repair recipes for the web tables, built from the engine's checked
// data (src/domain/flipping/data/barrowsPieces.js). conversionCost is the full
// NPC repair fee for a fully degraded ("0") piece.
import { barrowsRepairRecipes as engineBarrowsRepairRecipes } from '../../../domain/flipping/skillingRecipes.js'

export const barrowsRepairRecipes = engineBarrowsRepairRecipes().map(r => Object.freeze({
  itemSet: r.outputs[0].id,
  itemsToCreateSet: Object.freeze(r.inputs.map(i => i.id)),
  conversionCost: r.coinCost
}))
