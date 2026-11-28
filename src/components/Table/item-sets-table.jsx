import { useEffect, useState } from 'react'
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
  Tooltip,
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
import { Link, useLocation } from 'react-router-dom'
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
  const Icon = sorted ? (reversed ? IconChevronUp : IconChevronDown) : IconSelector
  return (
        <th className={classes.th}>
            <UnstyledButton onClick={onSort} className={classes.control}>
                <Group position="apart">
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

function filterData (data, search) {
  const query = search.toLowerCase().trim()
  return data.filter((item) =>
    item && Object.keys(item).some((key) => {
      const value = item[key]
      if (typeof value === 'string') {
        return value.toLowerCase().includes(query)
      }
      return false
    })
  )
}

function sortData (data, payload) {
  const { sortBy, reversed, search } = payload

  if (!sortBy) {
    return filterData(data, search)
  }

  return filterData(
    [...data].sort((a, b) => {
      let aValue = a[sortBy]
      let bValue = b[sortBy]

      // Handle profit specifically for numeric sorting
      if (sortBy === 'profit' || sortBy === 'sellPrice' || sortBy === 'potential') {
        aValue = parseFloat(String(aValue ?? '').replace(/,/g, ''))
        bValue = parseFloat(String(bValue ?? '').replace(/,/g, ''))
        // Unknown values (no 4h estimate) always sort last.
        aValue = Number.isFinite(aValue) ? aValue : (reversed ? -Infinity : Infinity)
        bValue = Number.isFinite(bValue) ? bValue : (reversed ? -Infinity : Infinity)
        if (aValue === bValue) return 0
      }

      // Handle numeric comparisons
      if (reversed) {
        return bValue - aValue // Descending
      }
      return aValue - bValue // Ascending
    }),
    search
  )
}

export function ItemSetsTable ({ data, favoriteItems, onToggleFavorite, setGraphInfo, items, sellPriceLabel = 'Sell Price' }) {
  const theme = useMantineTheme()
  const location = useLocation()
  // Rows from the shared engine carry a 4h estimate (buy limit and volume capped).
  const showPotential = data.some(row => row && 'potential' in row)
  const isMobile = useMediaQuery('(max-width: 768px)')

  const { classes, cx } = useStyles()
  
  // Smart search state with URL and localStorage persistence
  const { search, setSearch, debouncedSearch } = useSearchState()
  const [sortedData, setSortedData] = useState(data)
  const [sortBy, setSortBy] = useState(null)
  const [reverseSortDirection, setReverseSortDirection] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 30

  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentPageData = sortedData.slice(startIndex, endIndex)

  useEffect(() => {
    // Keep the search term intact when new data is grabbed  
    setSortedData(sortData(data, { sortBy, reversed: reverseSortDirection, search: debouncedSearch }))
  }, [data, sortBy, reverseSortDirection, debouncedSearch])

  const setSorting = (field) => {
    const reversed = field === sortBy ? !reverseSortDirection : field !== 'profit'
    setReverseSortDirection(reversed)
    setSortBy(field)
    setSortedData(sortData(sortedData, { sortBy: field, reversed, search: debouncedSearch }))
  }

  const handleSearchChange = (event) => {
    const { value } = event.currentTarget
    const searchValue = value || ''
    setSearch(searchValue)
    // Immediate sorting will be handled by the useEffect with debounced search
  }

  const shouldResetField = () => {
    setSearch('')
  }

  const rows = currentPageData
    .filter(row => row && typeof row.profit !== 'undefined' && Array.isArray(row.items))
    .map((row, idx) => {
      const profitValue = Number(String(row.profit).replace(/,/g, ''))
      const isFavorite = favoriteItems.has(row.id)
      return (
              <tr key={idx}>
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
                    {row.items.filter(Boolean).map((item, idx) => (
                        <Flex key={idx}>
                            <Tooltip label={
                                item.qty
                                  ? `${item.name} (${item.qty})`
                                  : item.name
                            } position="left">
                                <div>
                                <Image 
                                    fit="contain" 
                                    width={25} 
                                    height={25} 
                                    src={item.img}
                                    style={{ 
                                        marginRight: '8px',
                                        imageRendering: 'pixelated',
                                        objectFit: 'contain'
                                    }}
                                />
                                </div>
                            </Tooltip>
                            <div>
                              {new Intl.NumberFormat().format(item.low)}
                              {item.qty > 1 && (
                                <Text component="span" size="xs" color="dimmed" style={{ marginLeft: '4px' }}>({item.qty})</Text>
                              )}
                            </div>
                        </Flex>
                    ))}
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
                  color: profitValue > 0 ? theme.colors.green[7] : theme.colors.red[9],
                  fontWeight: 'bold',
                  verticalAlign: 'middle'
                }}>
                    {new Intl.NumberFormat().format(row?.profit) ?? 'N/A'}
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
                placeholder="Search by any field"
                mb="md"
                icon={<IconSearch size="0.9rem" stroke={1.5}/>}
                value={search}
                onChange={handleSearchChange}
                onClick={shouldResetField}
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
                            <td colSpan={data && data.length > 0 && data[0] ? Object.keys(data[0]).length : 1}>
                                <Text weight={500} align="center">
                                    Nothing found
                                </Text>
                            </td>
                        </tr>
                        )}
                    </tbody>
                </Table>
                <Pagination
                    total={Math.ceil(sortedData.length / itemsPerPage)}
                    value={currentPage}
                    onChange={(value) => setCurrentPage(value ?? 1)}
                    gutter="md"
                    mt="md"
                    mb="md"
                />
            </ScrollArea>
        </>
  )
}

export default ItemSetsTable
