/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { holdingVerdict } from '../holding.ts'

const base = { parts: [], partsNet: 12_000, setPrice: 10_200, setNet: 10_000, gain: 2_000, best: 'parts' } as const

describe('holdingVerdict', () => {
  it('says when splitting pays more', () => assert.match(holdingVerdict(base), /^Splitting makes 2(\.00)?K more than selling the set$/))
  it('says when the set pays more', () => assert.match(holdingVerdict({ ...base, best: 'set' }), /^Selling the set makes/))
  it('handles a set with no sell price', () => assert.match(holdingVerdict({ ...base, setNet: null, gain: null }), /^Parts make 12/))
})
