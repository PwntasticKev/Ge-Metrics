// All Items tags, same rules as the website (src/utils/flipRows.js). Pure.
//   taxFree: on the wiki's GE tax exemption list, so the whole margin is kept.
//   alchFloor: high alch minus a nature rune (its instant-buy price) pays back
//   at least the buy price, so a flip that won't sell can't lose more than time.

export type ItemTag = 'taxFree' | 'alchFloor'

export const TAG_LABELS: Readonly<Record<ItemTag, string>> = { taxFree: 'Tax-free', alchFloor: 'Alch floor' }
export const TAG_FILTER_LABELS: Readonly<Record<ItemTag, string>> = { taxFree: 'Tax-free only', alchFloor: 'Alch floor only' }
export const ITEM_TAGS: readonly ItemTag[] = ['taxFree', 'alchFloor']

export interface TagItem {
  id: number
  low: number | null
  highalch: number | null
}

export interface TagContext {
  exemptIds: ReadonlySet<number>
  /** Nature rune instant-buy (high) price, or null when unknown. */
  natureRunePrice: number | null
}

export function isAlchFloor (item: TagItem, natureRunePrice: number | null): boolean {
  if (natureRunePrice === null || !Number.isFinite(natureRunePrice)) return false
  if (!(item.highalch && item.highalch > 0) || !(item.low && item.low > 0)) return false
  return item.highalch - natureRunePrice >= item.low
}

export function itemTags (item: TagItem, ctx: TagContext): ItemTag[] {
  return ITEM_TAGS.filter(tag => (tag === 'taxFree' ? ctx.exemptIds.has(item.id) : isAlchFloor(item, ctx.natureRunePrice)))
}

/** True when the item has every wanted tag; no wanted tags keeps everything. */
export function hasTags (tags: readonly ItemTag[], wanted: readonly ItemTag[]): boolean {
  return wanted.every(tag => tags.includes(tag))
}

export function toggleTag (wanted: readonly ItemTag[], tag: ItemTag): ItemTag[] {
  return wanted.includes(tag) ? wanted.filter(t => t !== tag) : [...wanted, tag]
}
