import type { SetHolding } from '@ge/engine'
import { gpShort } from './format.ts'

/** One line on whether to split a set you hold or sell it whole. */
export function holdingVerdict (holding: SetHolding): string {
  if (holding.setNet === null || holding.gain === null) return `Parts make ${gpShort(holding.partsNet)} after tax`
  if (holding.gain === 0) return 'Same either way after tax'
  return holding.best === 'parts'
    ? `Splitting makes ${gpShort(holding.gain)} more than selling the set`
    : `Selling the set makes ${gpShort(holding.gain)} more than splitting`
}
