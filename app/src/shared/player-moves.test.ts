import { expect, test } from 'vitest'
import { characterOf } from './character'
import { addFix, paceAt, type Fix } from './glide'
import { BACK, FLOAT, goingOf, moveFor, placeOf, rateOf, RUN, STAND, SWIM, WALK, type Pace } from './player-moves'
import { firstRow, frameAt, type Move } from './props'

const north = (speed: number): Pace => ({ speed, to: 0 })

test('the move follows the pace: still, walking, running, backwards, in the water', () => {
  for (const [speed, move] of [[0, STAND], [0.5, STAND], [2.5, WALK], [7, RUN], [14, RUN]] as const) expect(moveFor(north(speed), 0, false, STAND), String(speed)).toBe(move)
  expect(moveFor(north(4.5), 180, false, STAND)).toBe(BACK)
  expect(moveFor(north(4.5), 350, false, RUN)).toBe(RUN) // round north
  expect(moveFor({ speed: 7, to: 90 }, 0, false, STAND)).toBe(RUN) // sideways: as it goes ahead
  expect([moveFor(north(0), 0, true, STAND), moveFor(north(4.7), 0, true, FLOAT), moveFor(north(4.7), 180, true, SWIM)]).toEqual([FLOAT, SWIM, SWIM])
})

test('a pace at the edge between two moves does not change them back and forth', () => {
  const walk = (paces: number[], from: number): number[] => paces.map((speed) => (from = moveFor(north(speed), 0, false, from)))
  expect(walk([4.1, 3.9, 4.2, 3.8, 4.5, 4.1, 3.8, 3.5], WALK)).toEqual([WALK, WALK, WALK, WALK, RUN, RUN, RUN, WALK])
  expect(walk([1, 1.3, 0.9, 0.6, 0.3, 0.9], STAND)).toEqual([STAND, WALK, WALK, WALK, STAND, STAND])
})

test('a model without a move does the nearest it has', () => {
  const has = (...ids: number[]): Move[] => ids.map((id) => ({ id, ms: 1000, frames: 10 }))
  expect(placeOf(has(0, 4, 5, 13, 41, 42), SWIM)).toBe(5)
  expect(placeOf(has(0, 4, 5), SWIM)).toBe(2)
  expect(placeOf(has(0, 4, 5), BACK)).toBe(1)
  expect(placeOf(has(0, 5), WALK)).toBe(1)
  expect(placeOf(has(0), RUN)).toBe(0)
})

test('the feet go round as fast as the ground goes by, one twice as large half as often', () => {
  const run: Move = { id: RUN, ms: 667, frames: 10, speed: 7 }
  expect(rateOf(run, 7, 1)).toBe(1)
  expect(rateOf(run, 7, 2)).toBe(0.5)
  expect(rateOf({ ...run, speed: undefined }, 8, 1)).toBe(1) // a wolf, whose model does not say
  expect(rateOf(run, 100, 1)).toBe(2)
  expect(rateOf({ id: STAND, ms: 1000, frames: 10 }, 7, 2)).toBe(1)
})

test('a move after another is read from its own first row', () => {
  const moves: Move[] = [{ id: 0, ms: 1000, frames: 10 }, { id: 5, ms: 500, frames: 4 }]
  expect(firstRow(moves, 1)).toBe(10)
  expect(frameAt(moves[1]!, 437.5, firstRow(moves, 1))).toEqual([13, 10, 0.5]) // the last goes back to its own first
})

// A run of 7 a second told every quarter of a second, after a stand of 3 seconds, then a stop.
const run = (step: number): Fix[] => [0, 3250, 3500, 3750, 4000, 4250].reduce<Fix[]>((way, at, i) => addFix(way, { at, x: Math.round((i * 1.75) / step) * step, y: 0 }), [])

test('the arrow has a pace only while it goes, and the steps of a wide map do not show in it', () => {
  const pace = (way: Fix[], at: number): number => paceAt(way, at, 400).x
  expect([pace([], 0), pace(run(0.01), 1000), pace(run(0.01), 2990), pace(run(0.01), 4260)]).toEqual([0, 0, 0, 0])
  for (const at of [3010, 3300, 3600, 4000, 4240]) {
    expect(pace(run(0.01), at)).toBeCloseTo(7, 1)
    expect(Math.abs(pace(run(1), at) - 7), String(at)).toBeLessThan(2.5) // from one place to the next, 4 and 8
  }
  expect(paceAt(run(1), 3300, 0).x).toBe(8)
})

test('what it is on or in: the mount, the form as the game shows it, else the arrow alone', () => {
  expect(goingOf(undefined)).toEqual({})
  expect(goingOf({ x: 1, y: 1, speed: 7 })).toEqual({})
  expect(goingOf({ mount: true, ride: 2404 })).toEqual({ mount: 2404 })
  expect(goingOf({ mount: true })).toEqual({ unknown: true }) // an addon from before, or a mount the game does not tell
  expect(goingOf({ taxi: true, mount: true, ride: 2404 })).toEqual({ unknown: true })
  expect(goingOf({ form: [1, 0, 123682] })).toEqual({ form: { look: 892, file: 123682 } })
  expect(goingOf({ form: [1, 0, 0] }, 'Tauren')).toEqual({ form: { look: 8571, file: 0 } })
  expect(goingOf({ form: [1, 29405, 7] })).toEqual({ form: { look: 29405, file: 7 } }) // the game says which
  for (const form of [[1], [16, 0, 8527347], [99, 0, 5]] as [number, number?, number?][]) expect(goingOf({ form }), String(form)).toEqual({ unknown: true })
  expect(goingOf({ form: [17] })).toEqual({}) // a warrior's stance
})

test('the model asked for: on foot, on a mount, in a form, none when it is not known what it is on', () => {
  const pieces = { who: { race: 'Human', sex: 2 }, gear: [[1, 7050], [16, 15109]], shown: [[1, 7050, 158758], [16, 99, 5]] }
  // the wardrobe's look only of the item it was read with: the weapon was changed since
  expect(characterOf(pieces)).toBe('characters/1-0--1_a158758.16_15109')
  expect(characterOf(pieces, undefined, { mount: 2404 })).toBe('characters/1-0--1_a158758.16_15109-2404')
  expect(characterOf(pieces, undefined, { form: { look: 892, file: 0 } })).toBe('characters/form-892-0')
  expect(characterOf(pieces, undefined, { unknown: true })).toBeNull()
  expect(characterOf(undefined, undefined, { mount: 2404 })).toBeNull()
})
