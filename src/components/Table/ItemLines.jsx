import { Flex, Image, Text } from '@mantine/core'

const formatGp = new Intl.NumberFormat()
const needsQty = qty => Number.isFinite(qty) && qty !== 1

// One line per item: icon, quantity, name and unit price, all readable without
// hovering. `total` (optional) adds a sum under two or more lines.
export default function ItemLines ({ label, lines, total = null, fee = 0 }) {
  const showTotal = Number.isFinite(total) && (lines.length > 1 || fee > 0 || lines.some(l => needsQty(l.qty)))
  return (
    <div style={{ minWidth: 260 }}>
      {label && <Text size="xs" color="dimmed">{label}</Text>}
      {lines.map((line, index) => (
        <Flex key={`${line.id}-${index}`} align="center" gap={8} py={2}>
          <Image src={line.img} alt="" width={22} height={22} fit="contain" style={{ flex: 'none' }} />
          <Text size="sm" style={{ flex: 1, lineHeight: 1.25 }}>
            {needsQty(line.qty) && <Text span color="dimmed">{`${formatGp.format(line.qty)} ×`}</Text>}
            {needsQty(line.qty) && ' '}
            <span>{line.name}</span>
          </Text>
          <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatGp.format(line.price)}</Text>
        </Flex>
      ))}
      {fee > 0 && <SumLine label="Fee" value={fee} />}
      {showTotal && <SumLine label="Total" value={total} strong />}
    </div>
  )
}

function SumLine ({ label, value, strong = false }) {
  return (
    <Flex justify="space-between" py={2} pl={30}>
      <Text size="sm" color="dimmed">{label}</Text>
      <Text size="sm" weight={strong ? 600 : 400} style={{ fontVariantNumeric: 'tabular-nums' }}>{formatGp.format(value)}</Text>
    </Flex>
  )
}
