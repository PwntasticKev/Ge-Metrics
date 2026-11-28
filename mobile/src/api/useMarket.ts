import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createMarketFromWiki, dailyVolumesFrom, type Market } from '@ge/engine'
import { useNow } from '../lib/useNow'
import { withMarketTime } from './marketClock'
import { PERSISTED_GC_TIME_MS } from './queryCache'
import { dayAveragesQuery } from './useAverages'
import { fetchLatest, fetchMapping } from './wiki'

const PRICE_REFRESH_MS = 60_000
const MAPPING_STALE_MS = 6 * 60 * 60 * 1000
// Quote ages tick with the wall clock, not with downloads.
const CLOCK_TICK_MS = 60_000

export interface MarketState {
  market: Market | null
  isLoading: boolean
  error: Error | null
  updatedAt: number | null
  refresh: () => void
  isRefreshing: boolean
}

export function useMarket (): MarketState {
  const mapping = useQuery({ queryKey: ['mapping'], queryFn: fetchMapping, staleTime: MAPPING_STALE_MS, gcTime: PERSISTED_GC_TIME_MS })
  const latest = useQuery({ queryKey: ['latest'], queryFn: fetchLatest, refetchInterval: PRICE_REFRESH_MS, staleTime: PRICE_REFRESH_MS / 2, gcTime: PERSISTED_GC_TIME_MS })
  // Daily volume = both sides of the wiki's 24h window (/volumes is no
  // longer a daily figure).
  const day = useQuery(dayAveragesQuery)
  const volumes = useMemo(() => (day.data ? dailyVolumesFrom(day.data) : undefined), [day.data])
  const now = useNow(CLOCK_TICK_MS)

  const base = useMemo(() => {
    if (!mapping.data || !latest.data) return null
    return createMarketFromWiki({ mapping: mapping.data, latest: latest.data, volumes })
  }, [mapping.data, latest.data, volumes])
  // Re-clock on each tick and on each download, so a restored cache or a
  // failed refresh shows its real age.
  const market = useMemo(() => (base ? withMarketTime(base, Math.max(now, latest.dataUpdatedAt)) : null), [base, now, latest.dataUpdatedAt])

  return {
    market,
    isLoading: !market && (mapping.isLoading || latest.isLoading),
    error: (mapping.error ?? latest.error ?? null) as Error | null,
    updatedAt: latest.dataUpdatedAt || null,
    isRefreshing: latest.isRefetching,
    refresh: () => {
      latest.refetch()
      day.refetch()
    }
  }
}
