// Nightmare Zone herb box calculator. Pure; the box price comes from the
// engine's herbBoxValue (7 grimy herb rolls at live sell prices, after tax).

export const DEFAULT_POINTS_PER_HOUR = 100_000
export const DEFAULT_HOURS = 2
export const MAX_HOURS = 24

export interface NmzInput {
  pointsPerHour: number
  hours: number
  /** Expected coins from one herb box, or null while prices load. */
  boxValue: number | null
  pointsPerBox: number
  boxesPerDay: number
}

export interface NmzPlan {
  points: number
  boxes: number
  /** Points left once the day's boxes are bought (spend them elsewhere). */
  spare: number
  /** Hours of points needed to buy the day's full limit. */
  hoursForLimit: number
  gp: number | null
  gpPerPoint: number | null
}

const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

export function nmzPlan ({ pointsPerHour, hours, boxValue, pointsPerBox, boxesPerDay }: NmzInput): NmzPlan {
  const rate = nonNegative(pointsPerHour)
  const points = Math.floor(rate * Math.min(nonNegative(hours), MAX_HOURS))
  const boxes = Math.min(Math.floor(points / pointsPerBox), boxesPerDay)
  return {
    points,
    boxes,
    spare: points - boxes * pointsPerBox,
    hoursForLimit: rate > 0 ? (pointsPerBox * boxesPerDay) / rate : Infinity,
    gp: boxValue === null ? null : Math.floor(boxes * boxValue),
    gpPerPoint: boxValue === null ? null : boxValue / pointsPerBox
  }
}
