import React, { useEffect, useState } from 'react'
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Collapse,
  createStyles,
  Flex,
  Group,
  Image,
  NumberInput,
  Pagination,
  rem,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
  useMantineTheme,
  SegmentedControl
} from '@mantine/core'
import {
  IconChartHistogram,
  IconReceipt,
  IconSearch,
  IconFilter,
  IconFilterOff,
  IconChevronDown,
  IconChevronUp,
  IconHeart,
  IconHeartFilled,
  IconTrash,
  IconTrashFilled
} from '@tabler/icons-react'
import { Link, useLocation } from 'react-router-dom'
import GraphModal from '../../shared/modals/graph-modal.jsx'
import MiniChart from '../charts/MiniChart.jsx'
import { useMediaQuery } from '@mantine/hooks'
import LazyLoad from '../LazyLoad/index.jsx'
import { calculateGETax } from '../../utils/utils.jsx'
import { useSearchState } from '../../hooks/useSearchState.js'
import { useTrashScoring } from '../../hooks/useTrashScoring.js'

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

// Daily traded volume thresholds for the volume filter.
const LOW_DAILY_VOLUME = 1_000
const HIGH_DAILY_VOLUME = 10_000

// Enhanced filter data function with advanced filtering
function filterData (data, filters) {
  const {
    search,
    thirdAge,
    volumeFilter,
    volumeRankFilter,
    riskFilter,
    raidsItems,
    priceMin,
    priceMax,
    profitMin,
    profitMax
  } = filters

  // Precompute volume percentiles for rank filters
  let p10 = 0
  let p90 = 0
  if (volumeRankFilter) {
    const limits = data
      .map((i) => Number(String(i.limit ?? '0').replace(/,/g, '')))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b)
    if (limits.length > 0) {
      const idx10 = Math.max(0, Math.floor(limits.length * 0.10) - 1)
      const idx90 = Math.max(0, Math.floor(limits.length * 0.90) - 1)
      p10 = limits[idx10]
      p90 = limits[idx90]
    }
  }

  return data.filter((item) => {
    // Basic search filter
    if (search) {
      const query = search.toLowerCase().trim()
      const matchesSearch = Object.keys(item).some((key) => {
        const value = item[key]
        if (typeof value === 'string') {
          return value.toLowerCase().includes(query)
        }
        return false
      })
      if (!matchesSearch) return false
    }

    // Third Age filter logic
    const thirdAgeKeywords = [
      '3rd age',
      'third-age',
      '3rd-age'
    ]
    const isThirdAge = thirdAgeKeywords.some(keyword =>
      item.name.toLowerCase().includes(keyword)
    )

    if (thirdAge) {
      // When filter is ON: show ONLY third age items
      if (!isThirdAge) return false
    } else {
      // When filter is OFF: exclude third age items by default
      // (unless user is searching for them specifically - then allow them)
      if (isThirdAge && !search) {
        return false
      }
    }

    // Volume filter: items traded per day (wiki /volumes)
    if (volumeFilter) {
      const daily = Number(item.volume) || 0
      if (volumeFilter === 'low' && daily >= LOW_DAILY_VOLUME) return false
      if (volumeFilter === 'high' && daily < HIGH_DAILY_VOLUME) return false
    }

    // Volume rank filter (top/bottom 10% by limit)
    if (volumeRankFilter) {
      const limit = parseInt(String(item.limit ?? '0').replace(/,/g, ''))
      if (volumeRankFilter === 'highest' && limit < p90) return false
      if (volumeRankFilter === 'lowest' && limit > p10) return false
    }

    // Risk tag filter using row heuristics
    if (riskFilter) {
      const risk = classifyRisk(item)
      const label = (risk?.label || '').toLowerCase()
      if (riskFilter !== '' && label !== riskFilter) return false
    }

    // Raids items filter
    if (raidsItems) {
      const raidsKeywords = [
        'twisted', 'ancestral', 'kodai', 'elder maul', 'dragon claws',
        'dinh', 'justiciar', 'avernic', 'ghrazi', 'sanguinesti',
        'scythe', 'bow of faerdhinen', 'crystal armor', 'blade of saeldor',
        'inquisitor', 'nightmare staff', 'volatile', 'eldritch', 'harmonised',
        'tumeken', 'shadow', 'masori', 'lightbearer', 'torva', 'virtus'
      ]
      const isRaidsItem = raidsKeywords.some(keyword =>
        item.name.toLowerCase().includes(keyword)
      )
      if (!isRaidsItem) return false
    }

    // Price range filters
    if (priceMin > 0 || priceMax > 0) {
      const price = parseInt(String(item.high ?? '0').replace(/,/g, ''))
      if (priceMin > 0 && price < priceMin) return false
      if (priceMax > 0 && price > priceMax) return false
    }

    // Profit range filters
    if (profitMin > 0 || profitMax > 0) {
      const profit = parseInt(String(item.profit ?? '0').replace(/,/g, ''))
      if (profitMin > 0 && profit < profitMin) return false
      if (profitMax > 0 && profit > profitMax) return false
    }

    return true
  })
}

function sortData (data, payload) {
  const { sortBy, reversed } = payload

  if (!sortBy) {
    return filterData(data, payload.filters)
  }

  return filterData(
    [...data].sort((a, b) => {
      const aValue = a[sortBy] || ''
      const bValue = b[sortBy] || ''
      if (reversed) {
        return bValue.localeCompare(aValue)
      }
      return aValue.localeCompare(bValue)
    }),
    payload.filters
  )
}

// Risk classification helper
function classifyRisk (row) {
  // Flags from the shared engine come first.
  if (row.suspicious) return { label: 'Fluke?', color: 'red', reason: 'Margin over 25% of the price: usually a one-off trade, not a real spread.' }
  if (row.stale) return { label: 'Stale', color: 'orange', reason: 'At least one price is over 6 hours old.' }
  // Parse numbers
  const profit = Number(String(row.profit ?? '0').replace(/,/g, ''))
  const high = Number(String(row.high ?? '0').replace(/,/g, ''))
  const low = Number(String(row.low ?? '0').replace(/,/g, ''))
  const limit = Number(String(row.limit ?? '0').replace(/,/g, ''))

  // Heuristics
  if (limit < 10 && profit > 1_000_000) {
    return { label: 'Risky', color: 'red', reason: 'Very low volume and unusually high profit.' }
  }
  if (profit > 2 * (high - low) && (high - low) > 0) {
    return { label: 'Risky', color: 'red', reason: 'Profit much higher than normal price range.' }
  }
  if (profit > 5_000_000) {
    return { label: 'Volatile', color: 'yellow', reason: 'Very high profit, check market history for manipulation.' }
  }
  if (limit < 50 && profit > 500_000) {
    return { label: 'Volatile', color: 'yellow', reason: 'Low volume and high profit.' }
  }
  if (profit > 0 && profit < 200_000 && limit > 100) {
    return { label: 'Safe', color: 'green', reason: 'Profit and volume are in a normal range.' }
  }
  return { label: 'Volatile', color: 'yellow', reason: 'Unusual market pattern or insufficient data.' }
}

export function AllItemsTable ({
  data,
  items,
  favoriteItems = new Set(),
  onToggleFavorite = null,
  showFavoriteColumn = false,
  onToggleTrash = null,
  showTrashColumn = false,
  volumeMap = {},
  defaultVolumeWindow = '1h'
}) {
  const theme = useMantineTheme()
  const location = useLocation()
  const { classes, cx } = useStyles()
  const isMobile = useMediaQuery('(max-width: 768px)')
  const [scrolled, setScrolled] = useState(false)
  const { 
    userTrashItems, 
    toggleTrashVote, 
    hasUserVoted, 
    getTrashPercentage, 
    getTrashCount, 
    isMarkingTrash 
  } = useTrashScoring()
  
  // Smart search state with URL and localStorage persistence
  const { search, setSearch, debouncedSearch } = useSearchState()
  
  // Map data with trash voting information
  const dataWithTrash = React.useMemo(() => {
    return data.map(item => ({
      ...item,
      userVoted: hasUserVoted(item.itemId || item.id),
      trashPercentage: getTrashPercentage(item.itemId || item.id),
      trashCount: getTrashCount(item.itemId || item.id)
    }))
  }, [data, hasUserVoted, getTrashPercentage, getTrashCount])
  
  const [sortedData, setSortedData] = useState(dataWithTrash)
  const [graphModal, setGraphModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [sortBy, setSortBy] = useState(null)
  const [reverseSortDirection, setReverseSortDirection] = useState(false)

  // Volume window toggle
  const [volumeWindow, setVolumeWindow] = useState(defaultVolumeWindow === '24h' ? '24h' : '1h')

  // Filter state
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [thirdAge, setThirdAge] = useState(false)
  const [volumeFilter, setVolumeFilter] = useState('')
  const [volumeRankFilter, setVolumeRankFilter] = useState('')
  const [riskFilter, setRiskFilter] = useState('')
  const [raidsItems, setRaidsItems] = useState(false)
  const [priceMin, setPriceMin] = useState(0)
  const [priceMax, setPriceMax] = useState(0)
  const [profitMin, setProfitMin] = useState(0)
  const [profitMax, setProfitMax] = useState(0)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 30

  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentPageData = sortedData.slice(startIndex, endIndex)

  const filters = {
    search: debouncedSearch, // Use debounced search for filtering
    thirdAge,
    volumeFilter,
    volumeRankFilter,
    riskFilter,
    raidsItems,
    priceMin,
    priceMax,
    profitMin,
    profitMax
  }

  const [showId, setShowId] = useState(false)

  useEffect(() => {
    const storedShowId = localStorage.getItem('showId')
    if (storedShowId) {
      setShowId(JSON.parse(storedShowId))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('showId', JSON.stringify(showId))
  }, [showId])

  // Search persistence is handled by useSearchState hook

  useEffect(() => {
    setSortedData(sortData(dataWithTrash, {
      sortBy,
      reversed: reverseSortDirection,
      filters
    }))
    setCurrentPage(1) // Reset to first page when filters change
  }, [dataWithTrash, sortBy, reverseSortDirection, debouncedSearch, thirdAge, volumeFilter, volumeRankFilter, riskFilter, raidsItems, priceMin, priceMax, profitMin, profitMax])

  const setGraphInfo = (id) => {
    setGraphModal(true)
    setSelectedItem(id)
  }

  const handleSearchChange = (event) => {
    const newValue = event.currentTarget.value
    setSearch(newValue)
  }

  const clearFilters = () => {
    setSearch('')
    setThirdAge(false)
    setVolumeFilter('')
    setVolumeRankFilter('')
    setRiskFilter('')
    setRaidsItems(false)
    setPriceMin(0)
    setPriceMax(0)
    setProfitMin(0)
    setProfitMax(0)
  }

  const activeFiltersCount = [
    thirdAge,
    volumeFilter,
    volumeRankFilter,
    riskFilter,
    raidsItems,
    priceMin > 0,
    priceMax > 0,
    profitMin > 0,
    profitMax > 0
  ].filter(Boolean).length

  const rows = currentPageData.map((row, idx) => {
    const profitValue = Number(String(row.profit ?? '0').replace(/,/g, ''))
    const isFavorite = favoriteItems.has(row.id)
    const risk = classifyRisk(row)
    const vol = volumeMap?.[row.id]
    const buyVol = volumeWindow === '1h' ? vol?.hourlyLowPriceVolume : vol?.lowPriceVolume
    const sellVol = volumeWindow === '1h' ? vol?.hourlyHighPriceVolume : vol?.highPriceVolume
    const isUserTrashVoted = row.userVoted || userTrashItems.some(item => item.itemId === row.id)

    return (
      <tr key={idx} style={{ background: row.background ? theme.colors.gray[7] : '' }}>
        {showId && <td style={{ textAlign: 'center' }}>{row.id}</td>}
        <td colSpan={1} style={{ verticalAlign: 'middle', textAlign: 'center' }}>
          <Image
            className={classes.image}
            fit="contain"
            height={32}
            width={32}
            placeholder={<Text align="center">Not available</Text>}
            src={row.img}
            withPlaceholder
          />
        </td>
        <td colSpan={2} style={{ verticalAlign: 'middle', textAlign: 'left' }}>
          <div>
            <Link to={`/item/${row.id}`} style={{ textDecoration: 'none' }}>
              {row.name} {row.qty ? `(${row.qty})` : null}
            </Link>
            {row.trashPercentage > 0 && (
              <Badge 
                size="xs" 
                color={
                  row.trashPercentage >= 60 ? 'red' : 
                  row.trashPercentage >= 40 ? 'orange' : 
                  row.trashPercentage >= 25 ? 'yellow' : 
                  'gray'
                }
                variant="light"
                ml="xs"
              >
                {Math.round(row.trashPercentage)}% trash
              </Badge>
            )}
            {row.taxFree && <Badge size="xs" color="teal" variant="light" ml="xs" title="No GE tax on this item">Tax-free</Badge>}
            {row.alchFloor && <Badge size="xs" color="grape" variant="light" ml="xs" title="High alch (minus a nature rune) pays back the buy price">Alch floor</Badge>}
          </div>
        </td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{new Intl.NumberFormat().format(row.low)}</td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
                {new Intl.NumberFormat().format(row.high)}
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
                    (-{new Intl.NumberFormat().format(row.tax ?? calculateGETax(row.high || 0, row.id))} tax)
                </Text>
            </div>
        </td>
        <td style={{
          color: profitValue > 0 ? theme.colors.green[7] : theme.colors.red[9],
          fontWeight: 'bold',
          verticalAlign: 'middle',
          textAlign: 'center'
        }}>
          {new Intl.NumberFormat().format(row.profit)}
        </td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
          {Number.isFinite(row.potential) ? new Intl.NumberFormat().format(row.potential) : '-'}
          {Number.isFinite(row.maxQty) && <Text size="xs" color="dimmed">× {new Intl.NumberFormat().format(row.maxQty)}</Text>}
        </td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{row.limit}</td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{buyVol ? new Intl.NumberFormat().format(buyVol) : '-'}</td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{sellVol ? new Intl.NumberFormat().format(sellVol) : '-'}</td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
          <Tooltip label={risk.reason} withArrow position="right">
            <Badge color={risk.color} variant="filled" size="sm">{risk.label}</Badge>
          </Tooltip>
        </td>
        <td style={{ verticalAlign: 'middle', padding: '8px', textAlign: 'center' }}>
          <LazyLoad>
            <MiniChart itemId={row.id} width={120} height={40} currentPrice={row.high} />
          </LazyLoad>
        </td>
        <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
          <Flex gap="xs" justify="center" align="center">
            {showFavoriteColumn && onToggleFavorite && (
              <ActionIcon
                size={isMobile ? 'sm' : 'md'}
                color="red"
                variant={isFavorite ? 'filled' : 'light'}
                onClick={() => onToggleFavorite(row.id)}
              >
                {isFavorite ? <IconHeartFilled size={isMobile ? 14 : 16} /> : <IconHeart size={isMobile ? 14 : 16} />}
              </ActionIcon>
            )}
            {showTrashColumn && (onToggleTrash || toggleTrashVote) && (
              <Tooltip 
                label={isUserTrashVoted ? "Remove from trash (click to unmark)" : "Mark as unreliable/trash (click to vote)"}
                position="top"
                withArrow
              >
                <ActionIcon
                  size={isMobile ? 'sm' : 'md'}
                  color="orange"
                  variant={isUserTrashVoted ? 'filled' : 'light'}
                  onClick={() => onToggleTrash ? onToggleTrash(row.id) : toggleTrashVote(row.id, row.name)}
                >
                  {isUserTrashVoted ? <IconTrashFilled size={isMobile ? 14 : 16} /> : <IconTrash size={isMobile ? 14 : 16} />}
                </ActionIcon>
              </Tooltip>
            )}
            <ActionIcon
              variant="light"
              color="blue"
              onClick={() => setGraphInfo(row.id)}
              size={isMobile ? 'sm' : 'md'}
            >
              <IconChartHistogram size={isMobile ? 14 : 16} />
            </ActionIcon>
          </Flex>
        </td>
      </tr>
    )
  })

  const nameColIndex = showId ? 2 : 1

  return (
    <>
      <GraphModal opened={graphModal} setOpened={setGraphModal} id={selectedItem} items={items}/>

      {/* Show/Hide ID Button */}
      <Group position="right" mb="sm">
        <Button size="xs" variant="light" onClick={() => setShowId((v) => !v)}>
          {showId ? 'Hide ID' : 'Show ID'}
        </Button>
      </Group>

      {/* Search and Filter Controls */}
      <Stack spacing="md" mb="md">
        <Group position="apart">
          <TextInput
            placeholder="Search by any field"
            icon={<IconSearch size="0.9rem" stroke={1.5}/>}
            value={search}
            onChange={handleSearchChange}
            style={{ flex: 1 }}
          />
          <Group spacing="xs">
            <Button
              variant="light"
              leftIcon={filtersOpen ? <IconChevronUp size={16} /> : <IconFilter size={16} />}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              Filters {activeFiltersCount > 0 && <Badge size="xs" ml="xs">{activeFiltersCount}</Badge>}
            </Button>
            {activeFiltersCount > 0 && (
              <Button
                variant="subtle"
                color="red"
                leftIcon={<IconFilterOff size={16} />}
                onClick={clearFilters}
              >
                Clear
              </Button>
            )}
          </Group>
        </Group>

        <Collapse in={filtersOpen}>
          <Card withBorder p="md">
            <Text weight={500} mb="md">Advanced Filters</Text>
            <Group spacing="md" grow>
              <Stack spacing="sm">
                <Text size="sm" weight={500}>Item Categories</Text>
                <Checkbox
                  label="Third Age Items"
                  description="Filter for 3rd age equipment"
                  checked={thirdAge}
                  onChange={(e) => setThirdAge(e.currentTarget.checked)}
                />
                <Checkbox
                  label="Raids Items"
                  description="Items from raids content"
                  checked={raidsItems}
                  onChange={(e) => setRaidsItems(e.currentTarget.checked)}
                />
              </Stack>

              <Stack spacing="sm">
                <Text size="sm" weight={500}>Volume</Text>
                <Select
                  placeholder="Select volume"
                  value={volumeFilter}
                  onChange={(value) => setVolumeFilter(value ?? '')}
                  data={[
                    { value: '', label: 'All Volumes' },
                    { value: 'low', label: 'Low volume (< 1,000 traded/day)' },
                    { value: 'high', label: 'High volume (≥ 10,000 traded/day)' }
                  ]}
                />
                <Select
                  placeholder="Volume rank"
                  value={volumeRankFilter}
                  onChange={(value) => setVolumeRankFilter(value ?? '')}
                  data={[
                    { value: '', label: 'All Ranks' },
                    { value: 'highest', label: 'Highest 10% by limit' },
                    { value: 'lowest', label: 'Lowest 10% by limit' }
                  ]}
                />
              </Stack>

              <Stack spacing="sm">
                <Text size="sm" weight={500}>Risk Tags</Text>
                <Select
                  placeholder="Select risk"
                  value={riskFilter}
                  onChange={(value) => setRiskFilter(value ?? '')}
                  data={[
                    { value: '', label: 'All' },
                    { value: 'safe', label: 'Safe' },
                    { value: 'volatile', label: 'Volatile' },
                    { value: 'risky', label: 'Risky' }
                  ]}
                />
              </Stack>

              <Stack spacing="sm">
                <Text size="sm" weight={500}>Price Range (GP)</Text>
                <Group spacing="xs">
                  <NumberInput
                    placeholder="Min price"
                    value={priceMin}
                    defaultValue={0}
                    onChange={(value) => setPriceMin(value ?? 0)}
                    min={0}
                    formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                    parser={(value) => value ? value.replace(/\$\s?|(,*)/g, '') : '0'}
                  />
                  <NumberInput
                    placeholder="Max price"
                    value={priceMax}
                    defaultValue={0}
                    onChange={(value) => setPriceMax(value ?? 0)}
                    min={0}
                    formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                    parser={(value) => value ? value.replace(/\$\s?|(,*)/g, '') : '0'}
                  />
                </Group>
              </Stack>

              <Stack spacing="sm">
                <Text size="sm" weight={500}>Profit Range (GP)</Text>
                <Group spacing="xs">
                  <NumberInput
                    placeholder="Min profit"
                    value={profitMin}
                    defaultValue={0}
                    onChange={(value) => setProfitMin(value ?? 0)}
                    formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                    parser={(value) => value ? value.replace(/\$\s?|(,*)/g, '') : '0'}
                  />
                  <NumberInput
                    placeholder="Max profit"
                    value={profitMax}
                    defaultValue={0}
                    onChange={(value) => setProfitMax(value ?? 0)}
                    formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                    parser={(value) => value ? value.replace(/\$\s?|(,*)/g, '') : '0'}
                  />
                </Group>
              </Stack>
            </Group>
          </Card>
        </Collapse>
      </Stack>

      {/* Results Summary */}
      <Group mb="md">
        <Text size="sm" color="dimmed">
          Showing {currentPageData.length} of {sortedData.length} items
        </Text>
        {activeFiltersCount > 0 && (
          <Badge variant="light" color="blue">
            {activeFiltersCount} filter{activeFiltersCount !== 1 ? 's' : ''} active
          </Badge>
        )}
        <Group spacing="xs">
          <Text size="sm" color="dimmed">Volume window:</Text>
          <SegmentedControl
            size="xs"
            value={volumeWindow}
            onChange={(v) => setVolumeWindow(v ?? '1h')}
            data={[
              { label: '1h', value: '1h' },
              { label: '24h', value: '24h' }
            ]}
          />
        </Group>
      </Group>

      <ScrollArea>
        <Table sx={{ minWidth: 800 }} verticalSpacing="xs" highlightOnHover
               striped={location.pathname !== '/combination-items'}>
          <thead className={cx(classes.header, classes.scrolled)}>
            <tr>
              {showId && <th style={{ textAlign: 'center' }}>Id</th>}
              <th colSpan={1} style={{ textAlign: 'center' }}>Img</th>
              <th colSpan={2} style={{ textAlign: 'center' }}>Name</th>
              <th style={{ textAlign: 'center' }}>Buy Price</th>
              <th style={{ textAlign: 'center' }}>Sell Price</th>
              <th style={{ textAlign: 'center' }}>Profit each</th>
              <th style={{ textAlign: 'center' }}>
                <Tooltip label="Profit from one 4h buy-limit window, capped by ~1/6 of daily traded volume" withArrow multiline width={220}>
                  <span>4h profit</span>
                </Tooltip>
              </th>
              <th style={{ textAlign: 'center' }}>Buy Limit</th>
              <th style={{ textAlign: 'center' }}>Buy Vol ({volumeWindow})</th>
              <th style={{ textAlign: 'center' }}>Sell Vol ({volumeWindow})</th>
              <th style={{ textAlign: 'center' }}>Risk</th>
              <th style={{ textAlign: 'center' }}>Chart</th>
              <th style={{ textAlign: 'center' }}>Settings</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0
              ? rows.map((row, idx) =>
                React.cloneElement(row, {
                  key: idx,
                  style: { ...row.props.style, textAlign: 'center', verticalAlign: 'middle' },
                  children: React.Children.map(row.props.children, (cell, i) => {
                    // Always left-align the Name column, regardless of ID visibility
                    if (i === nameColIndex) {
                      return cell ? React.cloneElement(cell, { style: { ...cell.props.style, textAlign: 'left', verticalAlign: 'middle' } }) : null
                    }
                    return cell ? React.cloneElement(cell, { style: { ...cell.props.style, textAlign: 'center', verticalAlign: 'middle' } }) : null
                  })
                })
              )
              : (
                <tr>
                  <td colSpan={showId ? 11 : 10} style={{ textAlign: 'center' }}>
                    <Text weight={500} align="center">
                      No items found matching your filters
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

export default AllItemsTable
