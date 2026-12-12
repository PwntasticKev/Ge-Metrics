import {
  Box,
  Center,
  Loader,
  Group,
  Text,
  Badge
} from '@mantine/core'
import { IconClock } from '@tabler/icons-react'
import React, { useState, useEffect, useMemo } from 'react'
import ItemSetsTable from '../../components/Table/item-sets-table.jsx'
import ItemData from '../../utils/item-data.jsx'
import { getRelativeTime } from '../../utils/utils.jsx'
import { COMBINATION_RECIPES, DEFAULT_ROW_SORT, buildCombinationRows, isRecommendable } from '../../utils/flipRows.js'
import RankControls from '../../components/Table/RankControls.jsx'
import { useBudget } from '../../hooks/useBudget.js'
import { useFavorites } from '../../hooks/useFavorites.js'
import GraphModal from '../../shared/modals/graph-modal.jsx'
import PremiumPageWrapper from '../../components/PremiumPageWrapper'

// Enough rows to scan most of the list without paging; charts load as you scroll.
const ROWS_PER_PAGE = 100

// Ticks on its own so the table doesn't re-render every second.
function PriceAge ({ fetchedAt }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])
  return (
    <Badge color="blue" size="lg">
      <Group spacing="xs">
        <IconClock size={14} />
        <span>Prices {getRelativeTime(fetchedAt, now)}</span>
      </Group>
    </Badge>
  )
}

export default function CombinationItems () {
  const { items, mapStatus, priceStatus, pricesUpdatedAt } = ItemData()
  const [sortBy, setSortBy] = useState(DEFAULT_ROW_SORT)
  const [budget, setBudget] = useBudget()
  const [graphInfo, setGraphInfo] = useState({ open: false, item: null })
  const { favoriteItems, toggleFavorite, isLoadingFavorites } = useFavorites()

  const favoriteItemIds = new Set(
    (favoriteItems || [])
      .filter(fav => fav.itemType === 'combination')
      .map(fav => fav.itemId)
  )

  // Shared flipping engine (same as the app): GE item sets both ways + crafted
  // combinations, best direction picked after buy-limit/volume caps.
  const itemSets = useMemo(
    () => (items.length ? buildCombinationRows(COMBINATION_RECIPES, items, { sortBy, budget }) : []),
    [items, sortBy, budget]
  )
  const profitable = useMemo(() => itemSets.filter(isRecommendable).length, [itemSets])
  // Prices painted from the saved copy show their real age.
  const fetchedAt = useMemo(() => new Date(pricesUpdatedAt ?? Date.now()), [pricesUpdatedAt])

  const isLoading = mapStatus === 'loading' || priceStatus === 'loading' || isLoadingFavorites

  return (
    <PremiumPageWrapper>
      <React.Fragment>
        {(mapStatus === 'error' || priceStatus === 'error') && <p>Error fetching data</p>}
        {
          isLoading &&
          <Center maw={400} h={300} mx="auto">
            <Loader/>
          </Center>
        }
        {priceStatus === 'success' && itemSets && itemSets.length > 0 && (
          <Box sx={{ py: 4 }}>
            <Group position="apart" mb="md">
              <div>
                <Text size="xl" weight={700} color="white">Arbitrage Tracker</Text>
                <Text size="sm" color="rgba(255, 255, 255, 0.7)">
                  Buy the parts and combine them into the set, or buy the set and split it into parts, whichever makes more. 4h profit uses the lower of the live profit and yesterday’s average, so one odd trade can’t push a set to the top. It’s capped by buy limit and trade volume.
                </Text>
              </div>
              <Group spacing="md">
                <PriceAge fetchedAt={fetchedAt} />
                <Badge color={profitable > 0 ? 'green' : 'orange'} size="lg">
                  {profitable} profitable of {itemSets.length}
                </Badge>
            </Group>
          </Group>

          <RankControls sortBy={sortBy} onSortChange={setSortBy} budget={budget} onBudgetChange={setBudget} />

          {priceStatus === 'success' && itemSets && itemSets.length > 0 && (
            <ItemSetsTable
              key={`${sortBy}:${budget ?? ''}`}
              data={itemSets}
              pageSize={ROWS_PER_PAGE}
              items={items}
              favoriteItems={favoriteItemIds}
              onToggleFavorite={(itemId) => toggleFavorite(itemId, 'combination')}
              setGraphInfo={(info) => setGraphInfo({ ...info, item: { ...info.item, items } })}
            />
          )}

        </Box>
      )}
      <GraphModal
        opened={graphInfo.open}
        onClose={() => setGraphInfo({ open: false, item: null })}
        item={graphInfo.item}
      />
      </React.Fragment>
    </PremiumPageWrapper>
  )
}
