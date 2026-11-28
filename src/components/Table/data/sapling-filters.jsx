// Sapling recipes for the web tables, built from the engine's checked data
// (src/domain/flipping/data/saplings.js). Each sapling takes its seed plus a
// filled plant pot.
import { saplingRecipes as engineSaplingRecipes } from '../../../domain/flipping/skillingRecipes.js'

export const saplingRecipes = engineSaplingRecipes().map(r => Object.freeze({
  itemSet: r.outputs[0].id,
  itemsToCreateSet: Object.freeze(r.inputs.map(i => i.id)),
  labelAsSet: false
}))
