import { useMemo } from 'react'
import { buildRecipes, computeItemFlip, craftedRecipes, GE_TAX_EXEMPT_IDS, NATURE_RUNE_ID, rankItemFlips, rankSetFlips, withBudget, type ItemFlip, type Market, type SetFlip, type SortMetric } from '@ge/engine'
import { useSettings } from '../state/settings'
import { hasTags, itemTags, type ItemTag } from './itemTags'

export const RECIPES = buildRecipes(craftedRecipes)

export type SetKind = 'all' | 'ge-set' | 'combine'

// Items list is capped: thousands of rows is slow and nobody scrolls that far.
const MAX_ITEM_ROWS = 300

export function useRankedSets (market: Market | null, sortBy: SortMetric, kind: SetKind, query = ''): SetFlip[] {
  const { settings } = useSettings()
  return useMemo(() => {
    if (!market) return []
    // Budget goes into the ranking so combine-vs-split is chosen on what you can afford.
    return withBudget(rankSetFlips(RECIPES, market, { sortBy, includeSuspicious: !settings.hideFlukes, budget: settings.budget }), settings.budget, sortBy)
      .filter(f => kind === 'all' || f.kind === kind)
      .filter(f => !settings.hideStale || !f.stale)
      .filter(f => settings.membersItems || !market.get(f.setId)?.members)
      .filter(f => !query.trim() || f.name.toLowerCase().includes(query.trim().toLowerCase()))
  }, [market, sortBy, kind, query, settings.hideFlukes, settings.hideStale, settings.membersItems, settings.budget])
}

/** Tags for any item in this market (nature rune priced at its instant-buy). */
export function tagsFor (market: Market): (id: number) => ItemTag[] {
  const natureRunePrice = market.get(NATURE_RUNE_ID)?.high ?? null
  const ctx = { exemptIds: GE_TAX_EXEMPT_IDS, natureRunePrice }
  return id => {
    const item = market.get(id)
    return item ? itemTags(item, ctx) : []
  }
}

const NO_TAGS = (): ItemTag[] => []

export interface RankedItems {
  flips: ItemFlip[]
  total: number
  tagsOf: (id: number) => ItemTag[]
}

// `wanted` tags narrow the list (search results too) only when turned on.
export function useRankedItems (market: Market | null, sortBy: SortMetric, query: string, wanted: readonly ItemTag[] = []): RankedItems {
  const { settings } = useSettings()
  return useMemo(() => {
    if (!market) return { flips: [], total: 0, tagsOf: NO_TAGS }
    const tagsOf = tagsFor(market)
    const tagged = (f: ItemFlip) => !wanted.length || hasTags(tagsOf(f.id), wanted)
    const q = query.trim().toLowerCase()
    // Searching is a price lookup: show every match, losing or not, and
    // ignore the browse filters so an item you hold is never hidden.
    if (q) {
      const matches = market.all()
        .filter(item => item.name.toLowerCase().includes(q))
        .map(item => computeItemFlip(item, { nowSec: market.nowSec }))
        .filter((f): f is ItemFlip => f !== null)
        .filter(tagged)
        .sort((a, b) => (b[sortBy] ?? -Infinity) - (a[sortBy] ?? -Infinity))
      return { flips: matches.slice(0, MAX_ITEM_ROWS), total: matches.length, tagsOf }
    }
    const all = withBudget(rankItemFlips(market, { sortBy, includeSuspicious: !settings.hideFlukes }), settings.budget, sortBy)
      .filter(f => !settings.hideStale || !f.stale)
      .filter(f => settings.membersItems || !f.members)
      .filter(tagged)
    return { flips: all.slice(0, MAX_ITEM_ROWS), total: all.length, tagsOf }
  }, [market, sortBy, query, wanted, settings.hideFlukes, settings.hideStale, settings.membersItems, settings.budget])
}
