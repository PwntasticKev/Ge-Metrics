import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { SetFlip, SetHolding } from '@ge/engine'
import { gpFull, signed, shortSetName } from '../lib/format'
import { holdingVerdict } from '../lib/holding'
import { useTheme } from '../theme/ThemeProvider'
import { useWatchlist } from '../state/watchlist'
import { PriceLine, ProfitFooter } from './DetailLines'
import { FlipRow } from './FlipRow'
import { Sparkline } from './Sparkline'

function partLabel (name: string, setName: string): string {
  // "Torva full helm" in the Torva set reads better as "full helm".
  const prefix = shortSetName(setName)
  return name.startsWith(`${prefix} `) ? name.slice(prefix.length + 1) : name
}

// Already own the set? Each part's sell price after exchanging it at the GE clerk.
function HoldingParts ({ holding, setName }: { holding: SetHolding; setName: string }) {
  const { palette } = useTheme()
  return (
    <View style={[styles.holding, { borderTopColor: palette.rule }]}>
      <Text style={[styles.heading, { color: palette.ink }]}>If you hold the set</Text>
      {holding.parts.map(part => (
        <PriceLine key={`h${part.id}`} tag="Sell" icon={part.icon} label={(part.qty > 1 ? `${part.qty} × ` : '') + partLabel(part.name, setName)} price={part.price} />
      ))}
      <Text style={[styles.verdict, { color: holding.best === 'parts' ? palette.profit : palette.muted }]}>{holdingVerdict(holding)}</Text>
    </View>
  )
}

export const SetFlipRow = memo(function SetFlipRow ({ flip, expanded, onToggle }: { flip: SetFlip; expanded: boolean; onToggle: (id: string) => void }) {
  const { isStarred, toggle } = useWatchlist()
  const name = shortSetName(flip.name) + (flip.variant ? ` (${flip.variant})` : '')
  const meta = flip.maxSets === null ? 'Buy limit unknown' : `${flip.maxSets} per 4h, ${signed(flip.potential)}`
  const entry = { kind: 'set', id: flip.id } as const
  return (
    <FlipRow
      icon={flip.icon}
      name={name}
      meta={flip.direction === 'split' ? `Split. ${meta}` : meta}
      value={signed(flip.profit)}
      // Sell price on the collapsed row, for when you already hold the set.
      valueCaption={`Sell ${gpFull(flip.revenue)}`}
      expanded={expanded}
      onToggle={() => onToggle(flip.id)}
    >
      <Sparkline itemId={flip.setId} />
      {flip.buy.map(line => (
        <PriceLine key={`b${line.id}`} tag="Buy" icon={line.icon} label={flip.direction === 'split' ? 'Set' : (line.qty > 1 ? `${line.qty} × ` : '') + partLabel(line.name, flip.name)} price={line.price} />
      ))}
      {flip.sell.map((line, i) => (
        <PriceLine key={`s${line.id}`} tag="Sell" icon={line.icon} divider={i === 0} label={flip.direction === 'combine' ? 'Set' : (line.qty > 1 ? `${line.qty} × ` : '') + partLabel(line.name, flip.name)} price={line.price} />
      ))}
      <ProfitFooter tax={flip.tax + flip.conversionCost} profit={flip.profit} starred={isStarred(entry)} onStar={() => toggle(entry)} />
      {flip.direction === 'combine' && flip.holding ? <HoldingParts holding={flip.holding} setName={flip.name} /> : null}
    </FlipRow>
  )
})

const styles = StyleSheet.create({
  holding: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 8 },
  heading: { fontSize: 13, fontWeight: '500', marginBottom: 2 },
  verdict: { fontSize: 13, paddingTop: 4 }
})
