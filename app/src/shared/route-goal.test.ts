import { expect, test } from 'vitest'
import type { Route, Stop } from './route'
import { followWatch, planGoalOf, watchFollow, type FollowWatch } from './route-goal'

const stop = (name: string, x: number, y: number): Stop => ({ name, continent: 1, at: { x, y }, pin: { m: 1443, x, y } })
const first = { pin: { m: 1443, x: 35.7, y: 92.2 }, continent: 1 as const, at: { x: 108.29, y: 145.34 }, name: 'First stop' }
const oldPin = { pin: { m: 1443, x: 50.4, y: 49.5 }, continent: 1 as const, at: { x: 100, y: 120 }, name: 'A point followed before' }
const addon: Route = { stops: [stop('First stop', 35.7, 92.2)], next: 0, sent: false, owner: 'QuestAddon' }
const noStops = (): Route => ({ stops: [], next: 0, sent: false })

test('an addon route not sent to the game is the goal, over a point followed from before', () => {
  expect(planGoalOf(addon, first, oldPin, false)).toBe(first)
})

test('a point the player chose to follow after the addon route came wins', () => {
  expect(planGoalOf(addon, first, oldPin, true)).toBe(oldPin)
})

test('a sent addon route is the goal too', () => {
  expect(planGoalOf({ ...addon, sent: true, t: 1 }, first, oldPin, false)).toBe(first)
  expect(planGoalOf({ ...addon, sent: true, t: 1 }, first, oldPin, true)).toBe(first)
})

test('a route the player made keeps the old rule', () => {
  const mine: Route = { stops: addon.stops, next: 0, sent: false }
  expect(planGoalOf(mine, first, oldPin, false)).toBe(oldPin)
  expect(planGoalOf({ ...mine, sent: true, t: 1 }, first, oldPin, false)).toBe(first)
  expect(planGoalOf(mine, first, null, false)).toBe(first)
  expect(planGoalOf(noStops(), null, oldPin, false)).toBe(oldPin)
})

const SETTLE = 45_000
const ROUTE = 'QuestAddon 1443:35.7:92.2'
const PIN = '1443:50.4:49.5'
const run = (steps: [number, boolean, boolean, string, string][]): FollowWatch => steps.reduce((w, [now, live, told, follow, route]) => watchFollow(w, now, live, told, follow, route, SETTLE), followWatch())

test('startup: the route is back before the link is live, the old pin arrives later: not chosen', () => {
  const w = run([
    [0, false, false, '', ROUTE],
    [1000, true, false, '', ROUTE],
    [3000, true, true, PIN, ROUTE],
  ])
  expect(w.chosenSince).toBe(false)
})

test('link drop: the pin arriving again after the link is back is not chosen', () => {
  const w = run([
    [0, true, true, PIN, ROUTE],
    [10_000, false, false, '', ROUTE],
    [12_000, true, false, '', ROUTE],
    [14_000, true, true, PIN, ROUTE],
  ])
  expect(w.chosenSince).toBe(false)
})

test('a pin chosen while the link is live and the follow state known counts', () => {
  const w = run([
    [0, true, true, '', ROUTE],
    [5000, true, true, PIN, ROUTE],
  ])
  expect(w.chosenSince).toBe(true)
})

test('a genuine first pin, with no follow section ever told, counts once the link has settled', () => {
  const before = run([
    [0, true, false, '', ROUTE],
    [10_000, true, false, '', ROUTE],
    [12_000, true, true, PIN, ROUTE],
  ])
  expect(before.chosenSince).toBe(false)
  const after = run([
    [0, true, false, '', ROUTE],
    [50_000, true, false, '', ROUTE],
    [60_000, true, true, PIN, ROUTE],
  ])
  expect(after.chosenSince).toBe(true)
})

test('a new addon route resets the choice', () => {
  const w = run([
    [0, true, true, '', ROUTE],
    [5000, true, true, PIN, ROUTE],
    [6000, true, true, PIN, 'QuestAddon 1417:62.4:33.8'],
  ])
  expect(w.chosenSince).toBe(false)
})
