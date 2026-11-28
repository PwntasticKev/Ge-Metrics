/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gpFull, gpShort, signed } from '../format.ts'

describe('gpShort', () => {
  it('keeps the existing M and B shapes', () => {
    assert.equal(gpShort(1_234_567_890), '1.23B')
    assert.equal(gpShort(53_300_000), '53.3M')
    assert.equal(gpShort(6_660_000), '6.66M')
    assert.equal(gpShort(1_050_000), '1.05M')
    assert.equal(gpShort(981_000), '981K')
    assert.equal(gpShort(950), '950')
  })
  it('regression: thousands keep three significant figures (1,450 was "1K")', () => {
    assert.equal(gpShort(1_450), '1.45K')
    assert.equal(gpShort(1_050), '1.05K')
    assert.equal(gpShort(12_345), '12.3K')
    assert.equal(gpShort(10_000), '10K')
  })
  it('regression: rolls over to the next unit instead of "1000K" / "1000M"', () => {
    assert.equal(gpShort(999_999), '1M')
    assert.equal(gpShort(999_600_000), '1B')
    assert.equal(gpShort(9_999), '10K')
  })
  it('signs negatives, but never "-0"', () => {
    assert.equal(gpShort(-1_450), '-1.45K')
    assert.equal(gpShort(-0.4), '0')
    assert.equal(signed(-2_500_000), '-2.5M')
    assert.equal(signed(1_450), '+1.45K')
    assert.equal(gpShort(null), '–')
  })
})

describe('gpFull', () => {
  it('is exact with separators and never "-0"', () => {
    assert.equal(gpFull(1_234_567), '1,234,567')
    assert.equal(gpFull(-1_234.4), '-1,234')
    assert.equal(gpFull(-0.4), '0')
  })
})
