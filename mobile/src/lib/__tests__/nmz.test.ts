/// <reference types="node" />
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { nmzPlan } from '../nmz.ts'

const base = { pointsPerBox: 9500, boxesPerDay: 15, boxValue: 20_000 }

describe('nmzPlan', () => {
  it('buys as many boxes as the points allow', () => {
    const plan = nmzPlan({ ...base, pointsPerHour: 50_000, hours: 1 })
    assert.equal(plan.points, 50_000)
    assert.equal(plan.boxes, 5)
    assert.equal(plan.spare, 2_500)
    assert.equal(plan.gp, 100_000)
  })
  it('caps at 15 boxes a day', () => {
    const plan = nmzPlan({ ...base, pointsPerHour: 100_000, hours: 4 })
    assert.equal(plan.boxes, 15)
    assert.equal(plan.spare, 400_000 - 142_500)
    assert.equal(plan.gp, 300_000)
    assert.equal(plan.hoursForLimit, 1.425)
  })
  it('handles missing prices and bad input', () => {
    const plan = nmzPlan({ ...base, boxValue: null, pointsPerHour: -5, hours: Number.NaN })
    assert.deepEqual(plan, { points: 0, boxes: 0, spare: 0, hoursForLimit: Infinity, gp: null, gpPerPoint: null })
  })
  it('caps hours at a day', () => {
    assert.equal(nmzPlan({ ...base, pointsPerHour: 1000, hours: 100 }).points, 24_000)
  })
})
