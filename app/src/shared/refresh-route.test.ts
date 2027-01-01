import { expect, test } from 'vitest'
import { activeGoalOf, hideGuideLine, journeyDrawnOn, routeMarkOf, watchChosenPin } from './refresh-route'
import { addStop, noRoute, unsent, type Route, type Stop } from './route'

const stop: Stop = { name: 'First stop', continent: 1, at: { x: 10, y: 10 }, pin: { m: 1443, x: 20, y: 20 } }
const point = { m: 1443, x: 40, y: 40, name: 'Pin' }
const pinGoal = { continent: 1 as const, at: { x: 20, y: 20 } }
const route: Route = { stops: [stop], next: 0, sent: false }

test('the sent point ends when the game lets it go, another point is followed, or another route comes', () => {
  const chosen = { pin: point, route: routeMarkOf(route), seen: false }
  expect(watchChosenPin(chosen, route, true, false), 'the game has not answered yet').toBe(chosen)
  const seen = watchChosenPin(chosen, route, true, true)!
  expect(seen.seen).toBe(true)
  expect(watchChosenPin(seen, route, false, false), 'link lost').toBe(seen)
  expect(watchChosenPin(seen, route, true, false)).toBeNull()
  expect(watchChosenPin(seen, { ...route, sent: true, t: 2 }, true, true)).toBeNull()
  expect(watchChosenPin(chosen, { ...route, stops: [{ ...stop, pin: { m: 1443, x: 1, y: 1 } }] }, true, false)).toBeNull()
  expect(routeMarkOf(noRoute())).toBe('')
  expect(routeMarkOf({ ...route, next: 1, sent: true }), 'the place on the route and the send do not change the mark').toBe(routeMarkOf(route))
})

test('the blue guide line gives way only to an active route, and stays to the same goal while no journey is drawn', () => {
  const sent = { ...route, sent: true, t: 1 }
  expect(activeGoalOf(route, null)).toBeNull()
  expect(activeGoalOf(sent, pinGoal)).toBe(stop)
  expect(activeGoalOf({ ...sent, next: 1 }, null)).toBeNull()
  expect(activeGoalOf(route, pinGoal)).toBe(pinGoal)

  expect(hideGuideLine(null, pinGoal, false)).toBe(false)
  expect(hideGuideLine(stop, pinGoal, false)).toBe(true)
  expect(hideGuideLine(stop, pinGoal, true)).toBe(true)
  expect(hideGuideLine(stop, stop, false)).toBe(false)
  expect(hideGuideLine(stop, stop, true)).toBe(true)
})

test('a journey counts as drawn only when one of its lines is on the continent shown', () => {
  const p = (continent: 0 | 1, x: number) => ({ continent, at: { x, y: 0 } })
  const colours = { flight: '#33ff59' }
  const none = () => 0
  expect(journeyDrawnOn(1, 1, null, null, null, none, colours)).toBe(false)
  expect(journeyDrawnOn(1, 1, stop, [], null, none, colours)).toBe(false)
  expect(journeyDrawnOn(1, 1, stop, [{ mode: 'portal', points: [p(1, 0), p(1, 1)] }], null, none, colours)).toBe(false)
  expect(journeyDrawnOn(1, 1, stop, [{ mode: 'flight', points: [p(1, 0), p(0, 1)] }], null, none, colours)).toBe(false)
  expect(journeyDrawnOn(1, 1, stop, [{ mode: 'flight', points: [p(1, 0), p(1, 1)] }], null, none, colours)).toBe(true)
  expect(journeyDrawnOn(1, 1, stop, null, { continent: 1, points: [] }, () => 2, colours)).toBe(true)
  expect(journeyDrawnOn(0, 1, stop, null, { continent: 1, points: [] }, () => 2, colours)).toBe(false)
})

test('a route taken out of the game by a point sent there stays in Next stop, not sent, and can be sent again', () => {
  const five = ['a', 'b', 'c', 'd', 'e'].reduce((r, name, i) => addStop(r, { ...stop, name, at: { x: i, y: 0 } }), noRoute())
  const sent: Route = { ...five, next: 2, sent: true, t: 42 }
  const kept = unsent(sent)
  expect(kept.stops).toBe(sent.stops)
  expect(kept.next).toBe(2)
  expect(kept.sent).toBe(false)
  expect(kept.t).toBeUndefined()
  const already: Route = { ...five, sent: false }
  expect(unsent(already)).toBe(already)
})
