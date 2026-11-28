import { useCallback, useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import type { ItemFlip, SortMetric } from '@ge/engine'
import { useMarket } from '../api/useMarket'
import { FlipListScreen } from '../components/FlipListScreen'
import { ItemFlipRow } from '../components/ItemFlipRow'
import { ScreenHeader } from '../components/ScreenHeader'
import { Tabs, Toggles } from '../components/Tabs'
import { useRankedItems } from '../lib/ranking'
import { gpShort } from '../lib/format'
import { ITEM_TAGS, TAG_FILTER_LABELS, toggleTag, type ItemTag } from '../lib/itemTags'
import { useSettings } from '../state/settings'
import { useTheme } from '../theme/ThemeProvider'

const SORTS = [
  { value: 'potential', label: '4h profit' },
  { value: 'profit', label: 'Each' },
  { value: 'roi', label: 'ROI' }
] as const

const TAG_OPTIONS = ITEM_TAGS.map(tag => ({ value: tag, label: TAG_FILTER_LABELS[tag] }))

function headerMeta (total: number, query: string, budget: number | null, tagged: boolean): string {
  const count = total.toLocaleString('en-US')
  if (query.trim()) return `${count} ${total === 1 ? 'match' : 'matches'}`
  return `${count} profitable${tagged ? ' tagged' : ''}${budget ? ` with ${gpShort(budget)}` : ''}`
}

export default function ItemsScreen () {
  const market = useMarket()
  const { palette } = useTheme()
  const { settings } = useSettings()
  const [sortBy, setSortBy] = useState<SortMetric>('potential')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)
  const [tags, setTags] = useState<readonly ItemTag[]>([])
  const { flips, total, tagsOf } = useRankedItems(market.market, sortBy, query, tags)
  const onTag = useCallback((tag: ItemTag) => setTags(prev => toggleTag(prev, tag)), [])
  const onToggle = useCallback((id: number) => setOpenId(prev => (prev === id ? null : id)), [])

  return (
    <FlipListScreen<ItemFlip>
      market={market}
      header={
        <ScreenHeader
          title="Items"
          meta={market.market ? headerMeta(total, query, settings.budget, tags.length > 0) : undefined}
          search={{ value: query, onChange: setQuery, placeholder: 'Search items' }}
        >
          <Tabs options={SORTS} value={sortBy} onChange={setSortBy} />
          <Toggles options={TAG_OPTIONS} value={tags} onToggle={onTag} />
        </ScreenHeader>
      }
      data={flips}
      keyOf={f => String(f.id)}
      extraData={`${openId}:${tags.join(',')}`}
      renderRow={f => <ItemFlipRow flip={f} tags={tagsOf(f.id)} expanded={openId === f.id} onToggle={onToggle} />}
      empty={{ title: query ? 'No matching items' : tags.length ? 'No tagged items right now' : 'No profitable items right now', body: query ? 'Try a shorter search.' : tags.length ? 'Turn a tag filter off to see more.' : 'Pull down to refresh.' }}
      footer={total > flips.length
        ? <Text style={[styles.more, { color: palette.muted }]}>Showing the top {flips.length} of {total.toLocaleString('en-US')}. Search to find the rest.</Text>
        : null}
    />
  )
}

const styles = StyleSheet.create({
  more: { textAlign: 'center', fontSize: 13, padding: 20 }
})
