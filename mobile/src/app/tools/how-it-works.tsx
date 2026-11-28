import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../../theme/ThemeProvider'
import { space } from '../../theme/tokens'

// Short FAQ for the no-account app, kept to what the shared engine
// (src/domain/flipping) actually computes. Update when the engine changes.
const ENTRIES: readonly { q: string; a: string }[] = [
  {
    q: 'Where do prices come from?',
    a: 'The OSRS Wiki real-time prices API, refreshed every minute. Nothing is stored on a server and there is no account: your watchlist, alerts and trades stay on this phone.'
  },
  {
    q: 'How is profit worked out?',
    a: 'You buy at the instant-sell price (the low) with a patient offer, and sell at the instant-buy price (the high). Profit each = sell price - buy price - GE tax. For recipes it is everything sold, minus everything bought, minus any coin fee, minus tax on each item sold.'
  },
  {
    q: 'How is GE tax counted?',
    a: '2% of the sell price per item, rounded down and capped at 5M per item. Items selling under 50 gp pay none, and neither do the items on the wiki\'s exemption list (bonds, teleport tablets, low-level food and more). Those are tagged tax-free on Items. Coins from High Alchemy are never taxed.'
  },
  {
    q: 'What does 4h profit mean?',
    a: 'Profit each times how many you can realistically trade in one 4-hour buy limit window: the item\'s buy limit, or about a sixth of its daily volume if that is smaller. Items with no known limit are assumed to have a limit of 8. With a cash stack set, it is also capped by what you can afford.'
  },
  {
    q: 'How is GP/hour worked out?',
    a: 'Only for methods with a known action rate (from the wiki): profit each times actions per hour, but never more than the 4h buy limit and volume caps allow spread over 4 hours.'
  },
  {
    q: 'What makes a price stale?',
    a: 'A price is stale when the oldest quote it uses is more than 6 hours old. Old quotes rarely still hold, so stale rows are hidden unless you turn that off in Settings.'
  },
  {
    q: 'What is a fluke trade?',
    a: 'A margin over 25% of the buy price is almost always one odd trade, not a real gap, so those rows are hidden by default. Recipes are only flagged when one of their own quotes has a spread that wide, or an instant-buy price below the instant-sell price.'
  },
  {
    q: 'What is a thin-volume spike?',
    a: 'A sharp price move on very few trades in the last hour. It is more likely a few traders pushing the price than real news and tends to snap back, so those items are badged and kept out of Buy now.'
  }
]

export default function HowItWorksScreen () {
  const { palette } = useTheme()
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.list}>
      {ENTRIES.map(e => (
        <View key={e.q} style={[styles.card, { backgroundColor: palette.card, borderColor: palette.rule }]}>
          <Text style={[styles.q, { color: palette.ink }]} accessibilityRole="header">{e.q}</Text>
          <Text style={[styles.a, { color: palette.muted }]}>{e.a}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md, paddingBottom: 120 },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: 4 },
  q: { fontSize: 15, fontWeight: '600' },
  a: { fontSize: 13.5, lineHeight: 19 }
})
