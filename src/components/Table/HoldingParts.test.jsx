import { describe, expect, it } from 'vitest'
import { holdingVerdict } from './HoldingParts.jsx'

describe('holdingVerdict', () => {
  const base = { partsNet: 12_000, setNet: 10_000, gain: 2_000, best: 'parts' }
  it('says when splitting pays more', () => expect(holdingVerdict(base)).toBe('Splitting makes 2K more than selling the set'))
  it('says when the set pays more', () => expect(holdingVerdict({ ...base, best: 'set' })).toBe('Selling the set makes 2K more than splitting'))
  it('handles a set with no sell price', () => expect(holdingVerdict({ ...base, setNet: null, gain: null })).toBe('Parts make 12K after tax'))
})
