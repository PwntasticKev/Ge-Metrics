import { useMemo } from 'react'
import { barrowsRepairRecipes, decantingRecipes, herbCleaningRecipes, MAX_SMITHING_LEVEL, saplingRecipes, moneyMakingRecipes, potionRecipes, processingMethods, rankProcessFlips, unfinishedPotionRecipes, withBudget, type MarketItem, type Market, type ProcessFlip, type ProcessRecipe } from '@ge/engine'
import { useSettings, type Settings } from '../state/settings'

export type ProcessSort = 'perHour' | 'potential' | 'profit' | 'roi'

export interface MethodDef {
  key: string
  title: string
  blurb: string
  requirements?: string | null
  source?: string
  group: 'live' | 'processing'
  sorts: readonly { value: ProcessSort; label: string }[]
  defaultSort: ProcessSort
  /** Optional skill level the recipes depend on, e.g. Smithing for Barrows repair. */
  level?: { label: string; max: number }
  recipes: (market: Market, level?: number | null) => readonly ProcessRecipe[]
}

const MONEY_MAKERS: MethodDef = {
  key: 'money-makers',
  group: 'live',
  title: 'Money makers',
  blurb: `${moneyMakingRecipes.length} OSRS Wiki guides where you buy on the GE and sell on the GE, priced live.`,
  sorts: [
    { value: 'perHour', label: 'GP/hour' },
    { value: 'profit', label: 'Each' },
    { value: 'potential', label: '4h profit' }
  ],
  defaultSort: 'perHour',
  recipes: () => moneyMakingRecipes
}

// Derived recipes (decanting, herbs) depend only on item names, so build them
// once per market.
function perMarket (build: (items: readonly MarketItem[]) => ProcessRecipe[]): (market: Market) => ProcessRecipe[] {
  let last: { market: Market; recipes: ProcessRecipe[] } | null = null
  return market => {
    if (last?.market !== market) last = { market, recipes: build(market.all()) }
    return last.recipes
  }
}

const DECANTING: MethodDef = {
  key: 'decanting',
  group: 'live',
  title: 'Decanting',
  blurb: 'Bob Barter at the GE repours potions into any dose size for free. Every potion, every dose pair.',
  sorts: [
    { value: 'potential', label: '4h profit' },
    { value: 'profit', label: 'Each' },
    { value: 'roi', label: 'ROI' }
  ],
  defaultSort: 'potential',
  recipes: perMarket(decantingRecipes)
}

// Finished potions from the wiki's Herblore recipes, ~2,500 an hour.
const POTION_RECIPES: ProcessRecipe[] = potionRecipes()
const POTIONS: MethodDef = {
  key: 'potions',
  group: 'live',
  title: 'Making potions',
  blurb: 'Unfinished potion + secondary into a finished potion, plus barbarian mixes and extended/divine upgrades. About 2,500 potions an hour.',
  sorts: [
    { value: 'perHour', label: 'GP/hour' },
    { value: 'profit', label: 'Each' },
    { value: 'potential', label: '4h profit' }
  ],
  defaultSort: 'perHour',
  recipes: () => POTION_RECIPES
}

const PER_HOUR_SORTS = [
  { value: 'perHour', label: 'GP/hour' },
  { value: 'profit', label: 'Each' },
  { value: 'potential', label: '4h profit' }
] as const
const PER_4H_SORTS = [
  { value: 'potential', label: '4h profit' },
  { value: 'profit', label: 'Each' },
  { value: 'roi', label: 'ROI' }
] as const

// Same Herblore methods as the website's Recipes page (methodCatalog.js).
const UNFINISHED_POTIONS: MethodDef = {
  key: 'unfinished-potions',
  group: 'live',
  title: 'Unfinished potions',
  blurb: 'Clean herb + vial of water into an unfinished potion.',
  sorts: PER_4H_SORTS,
  defaultSort: 'potential',
  recipes: perMarket(unfinishedPotionRecipes)
}

const HERB_CLEANING: MethodDef = {
  key: 'herb-cleaning',
  group: 'live',
  title: 'Herb cleaning',
  blurb: 'Clean grimy herbs and sell the clean ones.',
  sorts: PER_4H_SORTS,
  defaultSort: 'potential',
  recipes: perMarket(herbCleaningRecipes)
}

/** Herblore methods listed together in the Tools hub. */
export const HERBLORE_METHODS: readonly MethodDef[] = [POTIONS, UNFINISHED_POTIONS, HERB_CLEANING]

// Recipes generated from the item list; their ids carry a prefix.
const DERIVED_BY_PREFIX: readonly [string, MethodDef][] = [
  ['decant:', DECANTING],
  ['unf:', UNFINISHED_POTIONS],
  ['clean:', HERB_CLEANING]
]

// Curated wiki processing methods (sawmill, spells, tanning, ...). Actions per
// hour come from the wiki where it states them.
const PROCESSING_RECIPES: ProcessRecipe[][] = processingMethods.map(m =>
  m.recipes.map(r => ({ ...r, actionsPerHour: m.actionsPerHour, source: m.source }))
)

const PROCESSING: MethodDef[] = processingMethods.map((m, i) => ({
  key: m.key,
  group: 'processing',
  title: m.title,
  blurb: m.description,
  requirements: m.requirements,
  source: m.source,
  sorts: m.actionsPerHour ? PER_HOUR_SORTS : PER_4H_SORTS,
  defaultSort: m.actionsPerHour ? 'perHour' : 'potential',
  recipes: () => PROCESSING_RECIPES[i]
}))

// Ported from the website's Saplings and Barrows repair pages, with the
// item ids corrected (see src/domain/flipping/data).
const SAPLING_RECIPES = saplingRecipes()
const SAPLINGS: MethodDef = {
  key: 'saplings',
  group: 'processing',
  title: 'Saplings',
  blurb: 'Seed + filled plant pot makes a seedling. Water it and it grows into a sapling in a few minutes. Needs a gardening trowel and a watering can.',
  requirements: 'Members; Farming level of the tree to plant the seed',
  source: 'https://oldschool.runescape.wiki/w/Sapling',
  sorts: PER_4H_SORTS,
  defaultSort: 'potential',
  recipes: () => SAPLING_RECIPES
}

const BARROWS_NPC_RECIPES = barrowsRepairRecipes()
let barrowsCache: { level: number; recipes: ProcessRecipe[] } | null = null
const BARROWS_REPAIR: MethodDef = {
  key: 'barrows-repair',
  group: 'processing',
  title: 'Barrows repair',
  blurb: 'Buy fully degraded Barrows pieces, repair them, sell them repaired. Priced at Bob\'s full NPC fee: 60k helm, 90k body, 80k legs, 100k weapon. A POH armour stand charges that × (1 − Smithing level / 200); enter your level to price it there.',
  requirements: 'Members; armour stand repairs need a house with a workshop',
  source: 'https://oldschool.runescape.wiki/w/Barrows_equipment',
  sorts: PER_4H_SORTS,
  defaultSort: 'potential',
  level: { label: 'Smithing', max: MAX_SMITHING_LEVEL },
  recipes: (_market, level) => {
    if (!level) return BARROWS_NPC_RECIPES
    if (barrowsCache?.level !== level) barrowsCache = { level, recipes: barrowsRepairRecipes({ smithingLevel: level }) }
    return barrowsCache.recipes
  }
}

export const METHODS: Record<string, MethodDef> = Object.fromEntries(
  [MONEY_MAKERS, POTIONS, DECANTING, UNFINISHED_POTIONS, HERB_CLEANING, ...PROCESSING, SAPLINGS, BARROWS_REPAIR].map(m => [m.key, m])
)
export const PROCESSING_METHODS: readonly MethodDef[] = [...PROCESSING, SAPLINGS, BARROWS_REPAIR]

const recipeById = new Map<string, ProcessRecipe>(
  [...moneyMakingRecipes, ...POTION_RECIPES, ...PROCESSING_RECIPES.flat(), ...SAPLING_RECIPES, ...BARROWS_NPC_RECIPES].map(r => [r.id, r])
)
export const recipeMeta = (id: string): ProcessRecipe | undefined => recipeById.get(id)

// Finds any processing recipe by id, including decanting and herb recipes
// that are generated from the current item list.
export function findProcessRecipe (id: string, market: Market): ProcessRecipe | undefined {
  const fixed = recipeById.get(id)
  if (fixed) return fixed
  const derived = DERIVED_BY_PREFIX.find(([prefix]) => id.startsWith(prefix))?.[1]
  return derived?.recipes(market).find(r => r.id === id)
}

const MAX_ROWS = 200

// One ranking used by both the method lists and the Tools hub, so the hub's
// "best now" always matches the top of the list.
export function rankMethod (market: Market, method: MethodDef, sortBy: ProcessSort, settings: Settings, query = '', level: number | null = null): ProcessFlip[] {
  const q = query.trim().toLowerCase()
  return withBudget(rankProcessFlips(method.recipes(market, level), market, { sortBy, includeSuspicious: !settings.hideFlukes }), settings.budget, sortBy)
    .filter(f => !settings.hideStale || !f.stale)
    .filter(f => settings.membersItems || recipeMeta(f.id)?.members !== true)
    .filter(f => !q || f.name.toLowerCase().includes(q))
}

export function useRankedProcess (market: Market | null, method: MethodDef, sortBy: ProcessSort, query: string, level: number | null = null): { flips: ProcessFlip[]; total: number } {
  const { settings } = useSettings()
  return useMemo(() => {
    if (!market) return { flips: [], total: 0 }
    const all = rankMethod(market, method, sortBy, settings, query, level)
    return { flips: all.slice(0, MAX_ROWS), total: all.length }
  }, [market, method, sortBy, query, settings, level])
}
