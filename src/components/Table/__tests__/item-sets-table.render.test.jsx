import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { MemoryRouter } from 'react-router-dom'
import ItemSetsTable from '../item-sets-table.jsx'

vi.mock('../../charts/MiniChart.jsx', () => ({ default: () => null }))

const row = (id, name, extra = {}) => ({
  id, name, img: 'x.png', sellPrice: 1_000, tax: 20, profit: 100, potential: 1_000, maxQty: 10, cost: 880,
  items: [{ id: id * 10, name: `${name} helm`, img: 'h.png', low: 400 }, { id: id * 10 + 1, name: `${name} shard`, img: 's.png', low: 2, qty: 240 }],
  ...extra
})
const show = (data, props = {}) => render(
  <MantineProvider><MemoryRouter>
    <ItemSetsTable data={data} items={[]} favoriteItems={new Set()} onToggleFavorite={() => {}} setGraphInfo={() => {}} {...props} />
  </MemoryRouter></MantineProvider>
)
const names = () => screen.getAllByRole('link').map(a => a.textContent.trim())

beforeEach(() => {
  window.matchMedia = query => ({ matches: false, media: query, addEventListener () {}, removeEventListener () {}, addListener () {}, removeListener () {} })
  window.ResizeObserver = class { observe () {} unobserve () {} disconnect () {} }
  localStorage.clear()
  window.history.replaceState({}, '', '/')
})
afterEach(cleanup)

describe('ItemSetsTable', () => {
  it('shows every part name, quantity and the total without hovering', () => {
    show([row(1, 'Torag')])
    expect(screen.getByText('Torag helm')).toBeTruthy()
    expect(screen.getByText('Torag shard')).toBeTruthy()
    expect(screen.getByText('240 ×')).toBeTruthy()
    expect(screen.getByText('880')).toBeTruthy()
  })

  it('shows the parts a split sells', () => {
    show([row(1, 'Cannon', { direction: 'split', sellItems: [{ id: 5, name: 'Cannon barrels', img: 'b.png', price: 700 }] })])
    expect(screen.getByText('Cannon barrels')).toBeTruthy()
    expect(screen.getByText('700')).toBeTruthy()
  })

  it('finds a set by the name of one of its parts', async () => {
    show([row(1, 'Torag'), row(2, 'Dharok')])
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'dharok shard' } })
    await waitFor(() => expect(names()).toEqual(['Dharok']))
  })

  it('keeps the search when the box is clicked', () => {
    show([row(1, 'Torag')])
    const box = screen.getByRole('textbox', { name: 'Search' })
    fireEvent.change(box, { target: { value: 'torag' } })
    fireEvent.click(box)
    expect(box.value).toBe('torag')
  })

  it('sorts highest profit first on the first click, flagged rows last', () => {
    show([row(1, 'Low', { profit: 1 }), row(2, 'High', { profit: 900 }), row(3, 'Fluke', { profit: 9_999, suspicious: true })])
    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: /^Profit/ }))
    expect(names()).toEqual(['High', 'Low', 'Fluke'])
  })

  it('goes back to page one when a search shrinks the list', async () => {
    show(Array.from({ length: 5 }, (_, i) => row(i + 1, `Set${i + 1}`)), { pageSize: 2 })
    fireEvent.click(screen.getByRole('button', { name: '3' }))
    expect(names()).toEqual(['Set5'])
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'set1' } })
    await waitFor(() => expect(names()).toEqual(['Set1']))
  })

  it('shows yesterday\'s profit when known', () => {
    show([row(1, 'Torag', { typicalProfit: -50 })])
    expect(screen.getByText('-50 yesterday')).toBeTruthy()
  })
})
