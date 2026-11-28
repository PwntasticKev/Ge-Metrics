import type { Market } from '@ge/engine'

/**
 * The market with its clock set to `nowMs`. Quote ages and stale flags are
 * measured against this clock, so it must be the wall clock: prices restored
 * from the on-disk cache, or kept after a failed refresh, keep ageing instead
 * of looking as fresh as when they were downloaded. Lookups are shared with
 * `base` (they don't depend on the clock), so ticking is cheap.
 */
export function withMarketTime (base: Market, nowMs: number): Market {
  return Object.freeze({ nowSec: Math.floor(nowMs / 1000), get: base.get, all: base.all })
}
