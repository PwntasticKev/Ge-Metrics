// Types for the shared JS flipping engine (../src/domain/flipping),
// resolved by Metro as `@ge/engine` (see metro.config.js).

declare module '@ge/engine' {
  export interface MarketItem {
    readonly id: number
    readonly name: string
    readonly icon: string | null
    readonly members: boolean
    readonly limit: number | null
    readonly highalch: number | null
    readonly high: number | null
    readonly low: number | null
    readonly highTime: number | null
    readonly lowTime: number | null
    readonly dailyVolume: number | null
    readonly avgHigh?: number | null
    readonly avgLow?: number | null
  }

  export interface Market {
    readonly nowSec: number
    get(id: number): MarketItem | null
    all(): MarketItem[]
  }

  export interface WikiMappingEntry {
    id: number
    name: string
    icon?: string
    members?: boolean
    limit?: number
    highalch?: number
  }

  export interface WikiPrice {
    high: number | null
    highTime: number | null
    low: number | null
    lowTime: number | null
  }

  export type SortMetric = 'potential' | 'profit' | 'roi'

  export interface ItemFlip {
    readonly id: number
    readonly name: string
    readonly icon: string | null
    readonly members: boolean
    readonly buyAt: number
    readonly sellAt: number
    readonly tax: number
    readonly profit: number
    readonly roi: number
    readonly limit: number
    readonly limitAssumed: boolean
    readonly dailyVolume: number | null
    readonly maxQty: number | null
    readonly potential: number | null
    readonly ageSec: number | null
    readonly stale: boolean
    readonly suspicious: boolean
  }

  export interface FlipLine {
    readonly id: number
    readonly name: string
    readonly icon: string | null
    readonly qty: number
    readonly price: number
    readonly total: number
  }

  export interface HoldingPart {
    readonly id: number
    readonly name: string
    readonly icon: string | null
    readonly qty: number
    readonly price: number
    readonly tax: number
    readonly net: number
  }

  /** Already holding the set: sell it whole or split it and sell the parts. */
  export interface SetHolding {
    readonly parts: readonly HoldingPart[]
    readonly partsNet: number
    readonly setPrice: number | null
    readonly setNet: number | null
    readonly best: 'set' | 'parts'
    readonly gain: number | null
  }

  export interface SetFlip {
    readonly id: string
    readonly kind: 'ge-set' | 'combine'
    readonly setId: number
    readonly name: string
    readonly variant: string | null
    readonly icon: string | null
    readonly direction: 'combine' | 'split'
    readonly buy: readonly FlipLine[]
    readonly sell: readonly FlipLine[]
    readonly conversionCost: number
    readonly cost: number
    readonly revenue: number
    readonly tax: number
    readonly profit: number
    // Profit at the last full day's average prices; null when unknown.
    readonly typicalProfit: number | null
    // The lower of profit and typicalProfit; potential is based on it.
    readonly safeProfit: number
    readonly roi: number
    readonly maxSets: number | null
    readonly potential: number | null
    readonly ageSec: number | null
    readonly stale: boolean
    readonly suspicious: boolean
    readonly holding: SetHolding | null
  }

  export interface Recipe {
    readonly id: string
    readonly kind: 'ge-set' | 'combine'
    readonly setId: number
    readonly parts: readonly { id: number; qty: number }[]
    readonly conversionCost: number
    readonly reversible: boolean
    readonly variant?: string
  }

  export interface RankOptions {
    minProfit?: number
    sortBy?: SortMetric
    includeSuspicious?: boolean
    staleAfterSec?: number
  }

  export interface LegacyRecipe {
    name: string
    itemSet: number
    itemsToCreateSet: number[]
    qty?: { id: number; qty: number }
    conversionCost?: number
  }

  export interface ProcessRecipe {
    id: string
    method: string
    name?: string
    inputs: { id: number; qty: number }[]
    outputs: { id: number; qty: number }[]
    coinCost?: number
    coinRevenue?: number
    actionsPerHour?: number | null
    skill?: string | null
    members?: boolean
    location?: string | null
    source?: string
  }

  export interface ProcessFlip {
    readonly id: string
    readonly method: string
    readonly name: string
    readonly icon: string | null
    readonly buy: readonly FlipLine[]
    readonly sell: readonly FlipLine[]
    readonly coinCost: number
    readonly coinRevenue: number
    readonly cost: number
    readonly revenue: number
    readonly tax: number
    readonly profit: number
    readonly roi: number
    readonly maxActions: number | null
    readonly potential: number | null
    readonly perHour: number | null
    readonly buyQuote: 'low' | 'high'
    readonly ageSec: number | null
    readonly stale: boolean
    readonly suspicious: boolean
  }

  // buyQuote: 'low' = patient buy offers (default), 'high' = buy instantly.
  export function computeProcessFlip (recipe: ProcessRecipe, market: Market, options?: { staleAfterSec?: number; actionsPerHour?: number | null; buyQuote?: 'low' | 'high' }): ProcessFlip | null
  export function rankProcessFlips (recipes: readonly ProcessRecipe[], market: Market, options?: Omit<RankOptions, 'sortBy'> & { sortBy?: SortMetric | 'perHour'; buyQuote?: 'low' | 'high' }): ProcessFlip[]
  export const NATURE_RUNE_ID: number
  export const HIGH_ALCH_CASTS_PER_HOUR: number
  export function highAlchRecipes (items: readonly MarketItem[]): ProcessRecipe[]
  export function decantingRecipes (items: readonly MarketItem[]): ProcessRecipe[]
  export function herbCleaningRecipes (items: readonly MarketItem[]): ProcessRecipe[]
  export function unfinishedPotionRecipes (items: readonly MarketItem[]): ProcessRecipe[]
  export const POTIONS_PER_HOUR: number
  export function potionRecipes (): ProcessRecipe[]
  export const moneyMakingRecipes: ProcessRecipe[]
  export interface ProcessingMethod {
    key: string
    title: string
    description: string
    requirements: string | null
    actionsPerHour: number | null
    source: string
    recipes: ProcessRecipe[]
  }
  export const processingMethods: ProcessingMethod[]
  export const FILLED_PLANT_POT_ID: number
  export const MAX_SMITHING_LEVEL: number
  export const BARROWS_REPAIR_COST: Readonly<Record<'helm' | 'body' | 'legs' | 'weapon', number>>
  /** NPC repair fee, or the POH armour stand fee (× (1 − level / 200)) when a Smithing level is given. */
  export function barrowsRepairCost (slot: string, smithingLevel?: number | null): number | null
  export function saplingRecipes (): ProcessRecipe[]
  export function barrowsRepairRecipes (options?: { smithingLevel?: number | null }): ProcessRecipe[]
  export interface HerbBoxHerb { readonly id: number; readonly name: string; readonly weight: number }
  export const HERB_BOX: { readonly points: number; readonly perDay: number; readonly rolls: number; readonly source: string; readonly herbs: readonly HerbBoxHerb[] }
  export interface HerbBoxValue {
    /** Expected coins from one box, after GE tax. */
    readonly value: number
    readonly herbs: readonly { id: number; name: string; icon: string | null; net: number; expectedQty: number; value: number }[]
  }
  export function herbBoxValue (market: Market): HerbBoxValue | null
  export function withBudget<T extends { profit: number; potential: number | null }> (flips: T[], budget: number | null, sortBy?: string): T[]

  export function geTax (sellPrice: number, itemId?: number): number
  /** Items on the wiki's GE tax exemption list. */
  export const GE_TAX_EXEMPT_IDS: ReadonlySet<number>
  export function createMarketFromWiki (
    data: { mapping: WikiMappingEntry[]; latest: Record<string, WikiPrice>; volumes?: Record<string, number> },
    options?: { nowSec?: number }
  ): Market
  export function computeItemFlip (item: MarketItem, options?: { nowSec?: number; staleAfterSec?: number }): ItemFlip | null
  export function rankItemFlips (market: Market, options?: RankOptions): ItemFlip[]
  // Picks combine or split by `pickBy` after buy-limit, volume and budget caps.
  export function computeSetFlip (recipe: Recipe, market: Market, options?: { staleAfterSec?: number; pickBy?: SortMetric; budget?: number | null; minProfit?: number; includeSuspicious?: boolean }): SetFlip | null
  export function computeSetFlipOptions (recipe: Recipe, market: Market, options?: { staleAfterSec?: number }): SetFlip[] | null
  export function setHolding (recipe: Recipe, market: Market): SetHolding | null
  export function rankSetFlips (recipes: readonly Recipe[], market: Market, options?: RankOptions & { budget?: number | null }): SetFlip[]
  export function buildRecipes (legacyRecipes?: LegacyRecipe[]): Recipe[]
  export const craftedRecipes: LegacyRecipe[]

  export interface WikiAverage {
    avgHighPrice: number | null
    highPriceVolume: number
    avgLowPrice: number | null
    lowPriceVolume: number
  }

  export interface WikiAveragesBody {
    timestamp: number | null
    data: Record<string, WikiAverage>
  }
  export const DAY_SEC: number
  export function lastCompleteDayStart (nowSec: number): number
  /** Newest non-empty /24h window: the default one or a recent dated day. */
  export function fetchFreshestDay (fetchDay: (timestamp: number | null) => Promise<WikiAveragesBody>, nowSec: number): Promise<WikiAveragesBody>
  /** Items traded per day: highPriceVolume + lowPriceVolume. */
  export function dailyVolumesFrom (averages?: Record<string, WikiAverage>): Record<string, number>

  export interface PickOptions {
    h1?: Record<string, WikiAverage>
    h24?: Record<string, WikiAverage>
    budget?: number | null
  }

  export interface BuyPick {
    readonly id: number
    readonly name: string
    readonly icon: string | null
    readonly members: boolean
    readonly buyAt: number
    readonly sellAt: number
    readonly tax: number
    /** Margin per item after tax; for quick flips the smaller of live and last-hour margin. */
    readonly profit: number
    readonly roi: number
    readonly maxQty: number
    readonly potential: number
    readonly cost: number
    /** Trades per day on the thinner side (buys or sells). */
    readonly dayVolume: number
    /** Quick flips: margin at live prices, before the last-hour check. */
    readonly liveProfit?: number
    /** Overnight flips: last hour's price vs the day's average. */
    readonly trend?: number
    /** Dips: how far the buy price sits under the day's typical low (0.1 = 10%). */
    readonly drop?: number
  }

  export function rankQuickFlips (market: Market, options?: PickOptions): BuyPick[]
  export function rankOvernightFlips (market: Market, options?: PickOptions & { hours?: number }): BuyPick[]
  export function rankDips (market: Market, options?: PickOptions): BuyPick[]
  export const MEMBERS_SLOTS: number
  export const F2P_SLOTS: number
  export const PLAN_POOL_SIZE: number
  /** Splits a cash stack across picks for the most total profit, one pick per GE slot. */
  export function planCashStack (picks: readonly BuyPick[], options: { cash: number; slots?: number }): BuyPick[]
}
