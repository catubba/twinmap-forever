import { expect, test } from 'vitest'
import { gatherLoop, grown, loopSpeed, pruned, shorter } from './gather-loop'
import { YARDS_PER_UNIT, type Point } from './geo'
import { MAX_STOPS } from './route'

const yards = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y) * YARDS_PER_UNIT
/** Places on a circle of so many yards, given out of their order. */
const ring = (count: number, radius: number, step: number): Point[] =>
  Array.from({ length: count }, (_, i) => ((i * step) % count) * ((2 * Math.PI) / count)).map((a) => ({ x: 100 + (radius * Math.cos(a)) / YARDS_PER_UNIT, y: 100 + (radius * Math.sin(a)) / YARDS_PER_UNIT }))
const far = (from: Point, to: Point[], reach: number): Promise<(number | null)[]> => Promise.resolve(to.map((p) => (yards(from, p) <= reach ? yards(from, p) : null)))
const walk = (a: Point, b: Point): Promise<{ points: Point[]; yards: number }> => Promise.resolve({ points: [a, b], yards: yards(a, b) })
const rest = (): Promise<void> => Promise.resolve()

test('a tour loses its crossings, and grows only within its yards', () => {
  const at = ring(9, 300, 4), d = at.map((a) => at.map((b) => yards(a, b))), round = 9 * 600 * Math.sin(Math.PI / 9)
  const long = (t: number[]): number => t.reduce((sum, a, i) => sum + d[a]![t[(i + 1) % t.length]!]!, 0)
  expect(long(at.map((_, i) => i))).toBeGreaterThan(round * 1.5)
  expect(long(shorter(d, at.map((_, i) => i)))).toBeCloseTo(round, 3)
  expect(new Set(grown(d, at.map(() => 1), [0], Infinity)).size).toBe(9)
  expect(pruned(d, at.map(() => 1), shorter(d, at.map((_, i) => i)), round + 1).length, 'the whole ring fits').toBe(9)
  expect(long(grown(d, at.map(() => 1), [0], 900))).toBeLessThanOrEqual(900)
})

test('a loop passes the places in order, starts by the character, and is never longer than asked nor over the stops of a route', async () => {
  const places = ring(40, 590, 7), round = 2 * Math.PI * 590 // all within one search of each other
  const loop = (await gatherLoop({ places, most: round * 1.05, me: places[33], far, walk, rest }))!
  expect(loop.passed).toBe(40)
  expect(loop.stops.length).toBeLessThanOrEqual(MAX_STOPS)
  expect(yards(places[loop.stops[0]!]!, places[33]!), 'the first stop is by the character').toBeLessThan(200)
  const half = (await gatherLoop({ places, most: round / 2, far, walk, rest }))!
  expect(half.yards).toBeLessThanOrEqual(round / 2)
  expect(half.passed).toBeGreaterThan(8)
})

test('places no way leads to are left out, and with too few there is no loop', async () => {
  const land = ring(8, 300, 3), island = ring(4, 100, 1).map((p) => ({ x: p.x + 40, y: p.y }))
  const apart = async (from: Point, to: Point[], reach: number): Promise<(number | null)[]> => (await far(from, to, reach)).map((y, i) => (from.x > 120 === to[i]!.x > 120 ? y : null))
  const loop = (await gatherLoop({ places: [...island, ...land], most: 5000, far: apart, walk, rest }))!
  expect(loop.stops.every((s) => s >= 4)).toBe(true)
  expect(await gatherLoop({ places: land.slice(0, 2), most: 5000, far, walk, rest })).toBeNull()
  expect(await gatherLoop({ places: [], most: 5000, far, walk, rest })).toBeNull()
  expect(await gatherLoop({ places: land, most: 5000, far: async (_, to) => to.map(() => null), walk, rest }), 'no grid').toBeNull()
})

test('the speed is the mount the character is on, or the one its level has', () => {
  expect(loopSpeed(60)).toBe(14)
  expect(loopSpeed(45)).toBeCloseTo(11.2)
  expect(loopSpeed(12)).toBe(7)
  expect(loopSpeed(45, { mount: true, speed: 14 })).toBe(14)
  expect(loopSpeed(60, { mount: false, speed: 7 })).toBe(14)
})
