import { expect, test } from 'vitest'
import { addonRoutesFrom, type Asked } from './addon-route'
import type { GameMap } from './maps'
import { noRoute, routeFrom, routeNews, type Route } from './route'

// A point sent to the game takes the route out of it and keeps it, not sent (route.ts, unsent).
function unsent(route: Route): Route {
  if (route.cleared) return noRoute()
  if (!route.sent && !route.resend) return route
  const { t: _t, resend: _resend, ...rest } = route
  return { ...rest, sent: false }
}
import { hearAddonChanges, mayClearStale, REPLACE_WITHIN, settled, staleRoute, syncWatch, watchGameRoute, pollGameRoute, syncPoll, type SyncLook } from './route-sync'

const zone = { id: 1443, name: 'Desolace', parent: 0, level: 'zone', continent: 1, rect: { minX: 0, maxX: 1000, minY: 0, maxY: 1000 }, area: 12 } as GameMap
const maps = [zone]
const a = { map: 1443, x: 68.5, y: 8.9, title: 'Strange Alliance' }
const b = { map: 1443, x: 66.5, y: 37.5, title: 'Bodyguard for Hire' }
const c = { map: 1443, x: 70.2, y: 47, title: 'Crystal in the Mountains' }

function game() {
  let route = noRoute(), done: Asked = {}, n = 100
  const play = (row: object, now = 1000, id = 'Questmeister'): Route => {
    const next = hearAddonChanges(route, done, addonRoutesFrom({ all: [{ id, n: ++n, ...row }] }), maps, [], now)
    // Every screen reads what the app keeps.
    route = routeFrom(JSON.stringify(next.route))
    done = next.done
    return route
  }
  return {
    play,
    get route() { return route },
    set route(to: Route) { route = to },
    send() { route = { ...settled(route), sent: true, t: 50 } }
  }
}

test('a route the player sent is replaced in the game by the route its addon sets next', () => {
  const g = game()
  expect(g.play({ stops: [a], least: 1 }).resend).toBeUndefined()
  g.send()
  const to = g.play({ stops: [b, c], next: 2 })
  expect(to).toMatchObject({ owner: 'Questmeister', sent: false, resend: true, next: 1 })
  expect(routeNews(to, maps, 60)).toMatchObject({ t: 60, at: 2, stops: [{ name: b.title }, { name: c.title }] })
  expect(g.play({ stops: [c], least: 1 }).resend, 'another replacement before the first was written').toBe(true)
})

test('routes the player never sent, cleared, or replaced with a point stay out of the game', () => {
  const never = game()
  never.play({ stops: [a], least: 1 })
  expect(never.play({ stops: [b], least: 1 }).resend).toBeUndefined()

  const cleared = game()
  cleared.play({ stops: [a], least: 1 })
  cleared.send()
  cleared.route = noRoute()
  expect(cleared.play({ stops: [b], least: 1 }).resend).toBeUndefined()

  const pin = game()
  pin.play({ stops: [a], least: 1 })
  pin.send()
  pin.route = routeFrom(JSON.stringify(unsent(pin.route)))
  expect(pin.play({ stops: [b], least: 1 }).resend).toBeUndefined()

  const waiting = game()
  waiting.play({ stops: [a], least: 1 })
  waiting.send()
  waiting.play({ stops: [b], least: 1 })
  expect(unsent(waiting.route).resend, 'a point sent while the replacement waits cancels it').toBeUndefined()

  const own: Route = { ...never.route, owner: undefined }
  delete own.owner
  never.route = { ...own, sent: true, t: 70 }
  expect(never.play({ stops: [c], least: 1 })).toEqual(never.route)
})

test('an addon clearing its route clears the game, and a route sent at once after it replaces the old one', () => {
  const g = game()
  g.play({ stops: [a], least: 1 })
  g.send()
  const cleared = g.play({ none: true }, 1000)
  expect(cleared).toEqual({ stops: [], next: 0, sent: false, cleared: { owner: 'Questmeister', at: 1000 } })
  expect(staleRoute(cleared, 50), 'waits for a possible replacement').toBe(false)
  expect(g.play({ stops: [a], least: 1 }, 2000).resend).toBe(true)

  const alone = game()
  alone.play({ stops: [a], least: 1 })
  alone.send()
  alone.play({ none: true }, 1000)
  // The clocks of screens are not compared: while the clear still waits, a route of the same addon replaces it, whatever the time said.
  expect(alone.play({ stops: [b], least: 1 }, 1000 + REPLACE_WITHIN + 1).resend).toBe(true)
  expect(staleRoute(noRoute(), 50), 'an empty route may be the player ending or clearing it: the game keeps its route, as before').toBe(false)

  const expired = game()
  expired.play({ stops: [a], least: 1 })
  expired.send()
  expired.route = settled(expired.play({ none: true }, 1000))
  expect(expired.route).toEqual(noRoute())
  expect(expired.play({ stops: [b], least: 1 }, 1500).resend).toBeUndefined()

  const other = game()
  other.play({ stops: [a], least: 1 })
  other.send()
  other.play({ none: true }, 1000)
  expect(other.play({ stops: [b], least: 1 }, 1500, 'Other').resend).toBeUndefined()
})

test('steps on the same route keep it in the game, and a step back sends it again', () => {
  const g = game()
  g.play({ stops: [a, b, c], next: 1 })
  g.send()
  expect(g.play({ stops: [a, b, c], set: 101, next: 2 })).toMatchObject({ sent: true, t: 50, next: 1 })
  expect(g.play({ stops: [a, b, c], set: 101, next: 1 })).toMatchObject({ sent: false, resend: true, next: 0 })
})

test('a route in the game that is not the app route is taken away, without touching a newer send', () => {
  const g = game()
  const unsentRoute = g.play({ stops: [b], least: 1 })
  g.send()
  const sent = g.route
  expect(staleRoute(null, 50), 'startup: nothing known').toBe(false)
  expect(staleRoute(sent, 50)).toBe(false)
  expect(staleRoute(sent, null)).toBe(false)
  expect(staleRoute(unsentRoute, 50)).toBe(true)
  expect(staleRoute(sent, 40)).toBe(true)
  expect(mayClearStale(unsentRoute, 50, { t: 50 })).toBe(true)
  expect(mayClearStale(noRoute(), 50, { t: 50 })).toBe(false)
  expect(mayClearStale(sent, 40, { t: 50 }), 'the app route is on its way').toBe(false)
  expect(mayClearStale(noRoute(), 50, undefined), 'already taken away').toBe(false)
  expect(mayClearStale({ ...unsentRoute, resend: true }, 50, { t: 50 })).toBe(false)
  expect(mayClearStale(null, 50, { t: 50 })).toBe(false)
  expect(staleRoute({ ...unsentRoute, loop: true, again: true }, 50), 'a gathering loop starts over by itself').toBe(false)
})

test('a route the player edited stays in the game, as it did before; one an addon left behind does not', () => {
  const edited: Route = { stops: [{ name: b.title, continent: 1, at: { x: 2, y: 2 }, pin: null }], next: 0, sent: false }
  expect(staleRoute(edited, 50)).toBe(false)
  expect(mayClearStale(edited, 50, { t: 50 })).toBe(false)
  const addon: Route = { ...edited, owner: 'Questmeister' }
  expect(staleRoute(addon, 50)).toBe(true)
  expect(staleRoute({ ...edited, sent: true, t: 40 }, 50), 'sent under another number').toBe(true)
})

test('the main side takes a leftover route from the game even while it looks many times a second', () => {
  const leftover: Route = { stops: [{ name: b.title, continent: 1, at: { x: 2, y: 2 }, pin: null }], next: 0, sent: false, owner: 'Questmeister' }
  const look = (now: number, more: Partial<SyncLook> = {}): SyncLook => ({ now, route: leftover, gameT: 1798669609375, outgoing: { t: 1798669609375 }, ready: true, pending: false, ...more })
  let w = syncWatch()
  const actions: unknown[] = []
  // Looks every 50 ms, as the main loop does, each with fresh objects, for 5 s: nothing yet.
  for (let now = 0; now < 5000; now += 50) {
    const next = watchGameRoute(w, look(now))
    w = next.watch
    if (next.action) actions.push([now, next.action])
  }
  expect(actions).toEqual([])
  for (let now = 5000; now <= 7000; now += 50) {
    const next = watchGameRoute(w, look(now))
    w = next.watch
    if (next.action) actions.push([now, next.action])
  }
  expect(actions).toEqual([[6000, 'clear-stale']])
  // Taken away: the outbox no longer holds a route, and nothing is sent again.
  for (let now = 7050; now < 20000; now += 50) {
    const next = watchGameRoute(w, look(now, { outgoing: undefined, gameT: null }))
    w = next.watch
    expect(next.action).toBeNull()
  }
})

test('the main side waits while the state is not known, and starts the wait again when it changes', () => {
  const leftover: Route = { stops: [{ name: b.title, continent: 1, at: { x: 2, y: 2 }, pin: null }], next: 0, sent: false, owner: 'Questmeister' }
  const look = (now: number, more: Partial<SyncLook> = {}): SyncLook => ({ now, route: leftover, gameT: 7, outgoing: { t: 7 }, ready: true, pending: false, ...more })
  let w = syncWatch()
  for (let now = 0; now < 20000; now += 50) {
    const next = watchGameRoute(w, look(now, { ready: now > 10000 }))
    w = next.watch
    if (now < 16050) expect(next.action).toBeNull()
    if (now === 16050) expect(next.action).toBe('clear-stale')
  }
  w = syncWatch()
  for (let now = 0; now < 9000; now += 50) expect(watchGameRoute(w, look(now, { pending: true })).action).toBeNull()
  // A route written for the game a moment ago is given time to arrive.
  w = syncWatch()
  w = watchGameRoute(w, look(0, { outgoing: { t: 6 } })).watch
  let acted: number | null = null
  for (let now = 50; now < 12000; now += 50) {
    const next = watchGameRoute(w, look(now, { outgoing: now < 3000 ? { t: 6 } : { t: 7 } }))
    w = next.watch
    if (next.action && acted === null) acted = now
  }
  expect(acted).toBe(9000)
})

test('the main side clears a route an addon cleared, after the moment for its next route', () => {
  const cleared: Route = { stops: [], next: 0, sent: false, cleared: { owner: 'Questmeister', at: 1000 } }
  let w = syncWatch()
  const actions: unknown[] = []
  for (let now = 2000; now < 12000; now += 50) {
    const next = watchGameRoute(w, { now, route: cleared, gameT: 50, outgoing: { t: 50 }, ready: true, pending: false })
    w = next.watch
    if (next.action) actions.push([now, next.action])
  }
  expect(actions).toEqual([[8000, 'clear-cleared']])
})

test('the main loop reads the outbox about once a second, and only when there is something to act on', () => {
  const leftover: Route = { stops: [{ name: b.title, continent: 1, at: { x: 2, y: 2 }, pin: null }], next: 0, sent: false, owner: 'Questmeister' }
  const matching: Route = { ...leftover, sent: true, t: 7 }
  const poll = syncPoll()
  const write = { at: -Infinity }
  let reads = 0
  let outgoing: unknown = { t: 7 }
  let route: Route = matching
  let ready = false
  const actions: unknown[] = []
  const run = (from: number, to: number): void => {
    for (let now = from; now < to; now += 50) {
      const next = pollGameRoute(poll, { now, route, gameT: 7, ready, pending: false }, () => { reads++; return outgoing }, write)
      if (next.action) {
        actions.push([now, next.action])
        outgoing = undefined
      }
    }
  }
  run(0, 3000)
  ready = true
  run(3000, 6000)
  expect(reads, 'not connected, then the game has the app route').toBe(0)

  route = leftover
  run(6000, 7000)
  expect(reads).toBe(1)
  run(7000, 12000)
  expect(reads).toBe(6)
  expect(actions).toEqual([])
  run(12000, 13000)
  expect(actions).toEqual([[12000, 'clear-stale']])

  // Already cleared: the game stops reporting the route too.
  const cleared: Route = { stops: [], next: 0, sent: false, cleared: { owner: 'Questmeister', at: 13000 } }
  route = cleared
  outgoing = { t: 8 }
  write.at = 13200
  run(13000, 20000)
  expect(actions).toEqual([[12000, 'clear-stale']])
  run(20000, 21000)
  // The write at 13.2 s needs 6 s; the first look after that is at 20 s.
  expect(actions).toEqual([[12000, 'clear-stale'], [20000, 'clear-cleared']])
})

test('a route written while a mismatch waits gets its full time to arrive', () => {
  const leftover: Route = { stops: [{ name: b.title, continent: 1, at: { x: 2, y: 2 }, pin: null }], next: 0, sent: false, owner: 'Questmeister' }
  const poll = syncPoll()
  const write = { at: -Infinity }
  let acted: number | null = null
  for (let now = 0; now < 15000; now += 50) {
    if (now === 3000) write.at = now
    const gameT = now < 3000 ? 6 : 7
    const next = pollGameRoute(poll, { now, route: leftover, gameT: 6, ready: true, pending: false }, () => ({ t: gameT }), write)
    if (next.action && acted === null) acted = now
  }
  expect(acted).toBe(9000)
})
