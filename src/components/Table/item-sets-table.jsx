import { useMemo, useState } from 'react'
import {
  Badge,
  Center,
  createStyles,
  Flex,
  Group,
  Image,
  Pagination,
  rem,
  ScrollArea,
  Table,
  Text,
  TextInput,
  UnstyledButton,
  useMantineTheme,
  Button,
  ActionIcon
} from '@mantine/core'
import {
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSelector,
  IconChartHistogram,
  IconHeartFilled,
  IconHeart
} from '@tabler/icons-react'
import MiniChart from '../charts/MiniChart.jsx'
import HoldingParts from './HoldingParts.jsx'
import ItemLines from './ItemLines.jsx'
import { Link } from 'react-router-dom'
import { useMediaQuery } from '@mantine/hooks'
import { calculateGETax } from '../../utils/utils.jsx'
import { useSearchState } from '../../hooks/useSearchState.js'

const useStyles = createStyles((theme) => ({
  th: {
    padding: '0 !important'
  },

  control: {
    width: '100%',
    padding: `${theme.spacing.xs} ${theme.spacing.md}`,
    transition: 'background-color 0.2s ease-out',

    '&:hover': {
      backgroundColor: theme.colorScheme === 'dark' ? theme.colors.dark[6] : theme.colors.gray[0]
    }
  },

  icon: {
    width: rem(21),
    height: rem(21),
    borderRadius: rem(21)
  },

  header: {
    position: 'sticky',
    top: 0,
    backgroundColor: theme.colorScheme === 'dark' ? theme.colors.dark[7] : theme.white,
    transition: 'box-shadow 150ms ease',
    zIndex: 2,

    '&::after': {
      content: '""',
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      borderBottom: `${rem(1)} solid ${
                theme.colorScheme === 'dark' ? theme.colors.dark[3] : theme.colors.gray[2]
            }`
    }
  },

  scrolled: {
    boxShadow: theme.shadows.sm
  },

  image: {
    maxWidth: '40%',

    [theme.fn.smallerThan('sm')]: {
      maxWidth: '100%'
    }
  }
}))

function Th ({ children, reversed, sorted, onSort }) {
  const { classes } = useStyles()
  const Icon = sorted ? (reversed ? IconChevronDown : IconChevronUp) : IconSelector
  return (
        <th className={classes.th}>
            <UnstyledButton onClick={onSort} className={classes.control}>
                <Group position="apart" noWrap spacing="xs">
                    <Text fz="sm">
                        {children}
                    </Text>
                    <Center className={classes.icon}>
                        <Icon size="0.9rem" stroke={1.5}/>
                    </Center>
                </Group>
            </UnstyledButton>
        </th>
  )
}

// Matches the row's own text and the names of everything bought or sold.
function filterData (data, search) {
  const query = search.toLowerCase().trim()
  const matches = value => typeof value === 'string' && value.toLowerCase().includes(query)
  return data.filter(row => row && (
    Object.values(row).some(matches) ||
    [...(row.items ?? []), ...(row.sellItems ?? [])].some(part => matches(part?.name))
  ))
}

const toNumber = value => parseFloat(String(value ?? '').replace(/,/g, ''))
const isFlagged = row => Boolean(row.stale || row.suspicious)

function sortData (data, { sortBy, reversed, search }) {
  const rows = filterData(data, search)
  if (!sortBy) return rows
  return [...rows].sort((a, b) => {
    // Prices we don't trust never top the list.
    if (isFlagged(a) !== isFlagged(b)) return isFlagged(a) ? 1 : -1
    const aValue = toNumber(a[sortBy])
    const bValue = toNumber(b[sortBy])
    // Unknown values (no 4h estimate) always sort last.
    if (!Number.isFinite(aValue) || !Number.isFinite(bValue)) return Number.isFinite(bValue) - Number.isFinite(aValue)
    return reversed ? bValue - aValue : aValue - bValue
  })
}

export function ItemSetsTable ({ data, favoriteItems, onToggleFavorite, setGraphInfo, items, sellPriceLabel = 'Sell Price', pageSize = 30 }) {
  const theme = useMantineTheme()
  // Rows from the shared engine carry a 4h estimate (buy limit and volume capped).
  const showPotential = data.some(row => row && 'potential' in row)
  const isMobile = useMediaQuery('(max-width: 768px)')

  const { classes, cx } = useStyles()
  
  // Smart search state with URL and localStorage persistence
  const { search, setSearch, debouncedSearch } = useSearchState()
  const [sortBy, setSortBy] = useState(null)
  const [reverseSortDirection, setReverseSortDirection] = useState(false)
  const sortedData = useMemo(
    () => sortData(data, { sortBy, reversed: reverseSortDirection, search: debouncedSearch })
      .filter(row => typeof row.profit !== 'undefined' && Array.isArray(row.items)),
    [data, sortBy, reverseSortDirection, debouncedSearch]
  )

  // A new search or sort starts at page one; a price refresh keeps your page.
  const view = `${debouncedSearch}|${sortBy}|${reverseSortDirection}`
  const [pageState, setPageState] = useState({ view, page: 1 })
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize))
  const currentPage = pageState.view === view ? Math.min(pageState.page, totalPages) : 1
  const currentPageData = sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  // First click on a column sorts highest first.
  const setSorting = (field) => {
    setReverseSortDirection(field === sortBy ? !reverseSortDirection : true)
    setSortBy(field)
  }

  const rows = currentPageData
    .map((row, idx) => {
      const profitValue = Number(String(row.profit).replace(/,/g, ''))
      const isFavorite = favoriteItems.has(row.id)
      return (
              <tr key={`${row.id}-${idx}`}>
                  {/* <td>{row.id}</td> */}
                <td colSpan={1} style={{ verticalAlign: 'middle' }}>

                    <Image
                        className={classes.image}
                        fit="contain"
                        height={32}
                        width={32}
                        placeholder={
                            <Text align="center">Not available</Text>
                        }
                        src={row.img}
                        withPlaceholder
                    />

                </td>

                <td style={{ verticalAlign: 'middle' }}>
                    <div>
                    <Link to={`/item/${row.id}`} style={{ textDecoration: 'none' }}>
                        {row.name} {row.qty ? `(${row.qty})` : null}
                    </Link>
                    {row.stale && <Badge size="xs" color="orange" variant="light" ml="xs">Stale price</Badge>}
                    {row.suspicious && <Badge size="xs" color="red" variant="light" ml="xs">Fluke?</Badge>}
                    {row.how && <Text size="xs" color="dimmed">{row.how}</Text>}
                    {row.direction === 'combine' && <HoldingParts holding={row.holding} />}
                    </div>
                </td>
                <td colSpan={2} style={{ verticalAlign: 'middle' }}>
                    <ItemLines
                      label={row.direction === 'split' ? 'Buy' : null}
                      lines={row.items.filter(Boolean).map(item => ({ ...item, price: item.low }))}
                      total={row.cost}
                      fee={row.fee}
                    />
                    {row.direction === 'split' && row.sellItems?.length > 0 && (
                      <ItemLines label="Sell" lines={row.sellItems} />
                    )}
                </td>

                <td style={{ verticalAlign: 'middle' }}>
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                        {new Intl.NumberFormat().format(row.sellPrice)}
                        <Text 
                            size="xs" 
                            color="red" 
                            style={{ 
                                position: 'absolute', 
                                top: '100%', 
                                left: '50%', 
                                transform: 'translateX(-50%)', 
                                whiteSpace: 'nowrap',
                                fontSize: '9px',
                                pointerEvents: 'none'
                            }}
                        >
                            (-{new Intl.NumberFormat().format(row.tax ?? calculateGETax(row.sellPrice || 0, row.id))} tax)
                        </Text>
                    </div>
                </td>
                <td style={{
                  color: profitValue > 0 ? theme.colors.green[theme.colorScheme === 'dark' ? 5 : 7] : theme.colors.red[theme.colorScheme === 'dark' ? 5 : 9],
                  fontWeight: 'bold',
                  verticalAlign: 'middle'
                }}>
                    {new Intl.NumberFormat().format(row?.profit) ?? 'N/A'}
                    {Number.isFinite(row.roi) && <Text size="xs" color="dimmed" weight={400}>{(row.roi * 100).toFixed(1)}% ROI</Text>}
                    {Number.isFinite(row.typicalProfit) && (
                      <Text size="xs" weight={400} color={row.typicalProfit > 0 ? 'dimmed' : 'red'}>{`${new Intl.NumberFormat().format(row.typicalProfit)} yesterday`}</Text>
                    )}
                </td>
                {showPotential && (
                  <td style={{ verticalAlign: 'middle' }}>
                    {Number.isFinite(row.potential) ? new Intl.NumberFormat().format(row.potential) : '-'}
                    {Number.isFinite(row.maxQty) && (
                      <Text size="xs" color="dimmed">× {new Intl.NumberFormat().format(row.maxQty)}</Text>
                    )}
                  </td>
                )}
                <td style={{ verticalAlign: 'middle', padding: '8px' }}>
                  <MiniChart itemId={row.id} width={120} height={40} currentPrice={'chartPrice' in row ? row.chartPrice : row.sellPrice} />
                </td>
                <td style={{ verticalAlign: 'middle' }}>
                  <Flex gap="xs">
                    <ActionIcon
                      size={isMobile ? 'sm' : 'md'}
                      color="red"
                      variant={isFavorite ? 'filled' : 'light'}
                      onClick={() => onToggleFavorite(row.id)}
                    >
                      {isFavorite ? <IconHeartFilled size={isMobile ? 14 : 16} /> : <IconHeart size={isMobile ? 14 : 16} />}
                    </ActionIcon>
                    <ActionIcon
                      variant="light"
                      color="blue"
                      onClick={() => setGraphInfo({ open: true, item: { id: row.id, items } })}
                      size={isMobile ? 'sm' : 'md'}
                    >
                      <IconChartHistogram size={isMobile ? 14 : 16} />
                    </ActionIcon>
                  </Flex>
                </td>
            </tr>
      )
    })

  return (
        <>
            <TextInput
                placeholder="Search by set or part name"
                aria-label="Search"
                mb="md"
                icon={<IconSearch size="0.9rem" stroke={1.5}/>}
                value={search}
                onChange={event => setSearch(event.currentTarget.value)}
            />
            <ScrollArea>

                <Table sx={{ minWidth: 800 }} verticalSpacing="xs" highlightOnHover>

                    <thead className={cx(classes.header, classes.scrolled)}>
                    <tr>
                        {/* <Th>Id</Th> */}
                        <th colSpan={1}>Img</th>
                        <th>
                            Name
                        </th>
                        <th colSpan={2}>Items</th>
                        <Th
                            sorted={sortBy === 'sellPrice'}
                            reversed={reverseSortDirection}
                            onSort={() => setSorting('sellPrice')}
                        >
                            {sellPriceLabel}
                        </Th>
                        <Th
                            sorted={sortBy === 'profit'}
                            reversed={reverseSortDirection}
                            onSort={() => setSorting('profit')}
                        >
                            Profit
                        </Th>
                        {showPotential && (
                          <Th
                              sorted={sortBy === 'potential'}
                              reversed={reverseSortDirection}
                              onSort={() => setSorting('potential')}
                          >
                              4h profit
                          </Th>
                        )}
                        <th>Chart</th>
                        <th>Settings</th>
                    </tr>
                    </thead>
                    <tbody>
                    {rows.length > 0
                      ? (
                          rows
                        )
                      : (
                        <tr>
                            <td colSpan={showPotential ? 9 : 8}>
                                <Text weight={500} align="center">
                                    Nothing found
                                </Text>
                            </td>
                        </tr>
                        )}
                    </tbody>
                </Table>
                <Pagination
                    total={totalPages}
                    value={currentPage}
                    onChange={(value) => setPageState({ view, page: value ?? 1 })}
                    gutter="md"
                    mt="md"
                    mb="md"
                />
            </ScrollArea>
        </>
  )
}

export default ItemSetsTable
