/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { hasTags, isAlchFloor, itemTags, toggleTag, type ItemTag } from '../itemTags.ts'

const ctx = { exemptIds: new Set([13190]), natureRunePrice: 100 }
const rune = { id: 4131, low: 11_500, highalch: 12_000 }

describe('item tags', () => {
  it('alch floor when high alch minus a nature rune covers the buy price', () => {
    assert.equal(isAlchFloor(rune, 100), true)
    assert.equal(isAlchFloor({ ...rune, low: 11_900 }, 100), true)
    assert.equal(isAlchFloor({ ...rune, low: 11_950 }, 100), false)
  })
  it('no alch floor without a nature rune price, alch value or buy price', () => {
    assert.equal(isAlchFloor(rune, null), false)
    assert.equal(isAlchFloor({ ...rune, highalch: null }, 100), false)
    assert.equal(isAlchFloor({ ...rune, low: null }, 100), false)
  })
  it('tags tax-free items from the exemption list', () => {
    assert.deepEqual(itemTags({ id: 13190, low: 5_000_000, highalch: null }, ctx), ['taxFree'])
    assert.deepEqual(itemTags(rune, ctx), ['alchFloor'])
    assert.deepEqual(itemTags({ id: 1, low: 10, highalch: null }, ctx), [])
  })
  it('filters only when tags are wanted, and needs all of them', () => {
    assert.equal(hasTags([], []), true)
    assert.equal(hasTags(['taxFree'], ['taxFree']), true)
    assert.equal(hasTags(['taxFree'], ['taxFree', 'alchFloor']), false)
  })
  it('toggles without changing the input', () => {
    const wanted: readonly ItemTag[] = ['taxFree']
    assert.deepEqual(toggleTag(wanted, 'alchFloor'), ['taxFree', 'alchFloor'])
    assert.deepEqual(toggleTag(wanted, 'taxFree'), [])
    assert.deepEqual(wanted, ['taxFree'])
  })
})
