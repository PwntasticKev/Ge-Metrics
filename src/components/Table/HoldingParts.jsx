import { Button, Flex, Image, Popover, Stack, Text } from '@mantine/core'

const formatGp = new Intl.NumberFormat()
// Three significant figures, like the app: 210,700 -> 211K.
const shortGp = gp => gp >= 1_000_000 ? `${+(gp / 1_000_000).toPrecision(3)}M` : gp >= 1_000 ? `${+(gp / 1_000).toPrecision(3)}K` : `${gp}`

export function holdingVerdict (holding) {
  if (holding.setNet === null || holding.gain === null) return `Parts make ${shortGp(holding.partsNet)} after tax`
  if (holding.gain === 0) return 'Same either way after tax'
  return holding.best === 'parts'
    ? `Splitting makes ${shortGp(holding.gain)} more than selling the set`
    : `Selling the set makes ${shortGp(holding.gain)} more than splitting`
}

// Already own the set? What each part sells for after exchanging it at the GE clerk.
export default function HoldingParts ({ holding }) {
  if (!holding) return null
  return (
    <Popover width={300} position="bottom-start" shadow="md" withinPortal>
      <Popover.Target>
        <Button variant="subtle" compact size="xs" px={0}>If you hold the set</Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack spacing={6}>
          <Text size="sm" weight={500}>Split it and sell each part at</Text>
          {holding.parts.map(part => (
            <Flex key={part.id} align="center" gap="xs">
              <Image src={part.img} width={20} height={20} fit="contain" alt="" />
              <Text size="sm" style={{ flex: 1 }}>{part.qty > 1 ? `${part.qty} × ` : ''}{part.name}</Text>
              <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatGp.format(part.price)}</Text>
            </Flex>
          ))}
          <Text size="xs" color="dimmed">
            Parts {formatGp.format(holding.partsNet)} after tax{holding.setNet !== null ? `, set ${formatGp.format(holding.setNet)}` : ''}
          </Text>
          <Text size="sm" color={holding.best === 'parts' ? 'green' : 'dimmed'}>{holdingVerdict(holding)}</Text>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
