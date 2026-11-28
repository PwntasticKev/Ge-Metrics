import { memo, type ReactNode } from 'react'
import type { ItemFlip } from '@ge/engine'
import { useSpikeFlag } from '../api/useThinSpikes'
import { gpShort, signed, stripUncharged } from '../lib/format'
import { TAG_LABELS, type ItemTag } from '../lib/itemTags'
import { useWatchlist } from '../state/watchlist'
import { PriceLine, ProfitFooter } from './DetailLines'
import { FlipRow } from './FlipRow'
import { DetailsLink } from './DetailsLink'
import { LogBuy } from './LogBuy'
import { Sparkline } from './Sparkline'
import { spikeBadges } from './SpikeWarning'

function rowBadges (spike: readonly string[] | undefined, tags: readonly ItemTag[] | undefined): readonly string[] | undefined {
  const all = [...(spike ?? []), ...(tags ?? []).map(t => TAG_LABELS[t])]
  return all.length ? all : undefined
}

export const ItemFlipRow = memo(function ItemFlipRow ({ flip, expanded, onToggle, footer, tags }: { flip: ItemFlip; expanded: boolean; onToggle: (id: number) => void; footer?: ReactNode; tags?: readonly ItemTag[] }) {
  const { isStarred, toggle } = useWatchlist()
  const entry = { kind: 'item', id: flip.id } as const
  const losing = flip.profit <= 0
  const spike = useSpikeFlag(flip.id)
  const limit = flip.limitAssumed ? `${flip.maxQty ?? '?'} per 4h (limit assumed)` : `${flip.maxQty ?? '?'} per 4h`
  return (
    <FlipRow
      icon={flip.icon}
      name={stripUncharged(flip.name)}
      meta={`${losing ? 'No margin right now' : `${limit}, ${signed(flip.potential)}`}${flip.dailyVolume ? `, ${gpShort(flip.dailyVolume)}/day` : ''}`}
      value={signed(flip.profit)}
      valueTone={losing ? 'ink' : 'profit'}
      valueCaption="each"
      badges={rowBadges(spikeBadges(spike), tags)}
      expanded={expanded}
      onToggle={() => onToggle(flip.id)}
    >
      <Sparkline itemId={flip.id} />
      <PriceLine tag="Buy" label="at" price={flip.buyAt} />
      <PriceLine tag="Sell" label="at" price={flip.sellAt} />
      <ProfitFooter tax={flip.tax} profit={flip.profit} starred={isStarred(entry)} onStar={() => toggle(entry)} />
      <DetailsLink itemId={flip.id} />
      <LogBuy itemId={flip.id} name={flip.name} icon={flip.icon} qty={flip.maxQty || 1} price={flip.buyAt} />
      {footer}
    </FlipRow>
  )
})
