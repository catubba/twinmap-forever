// Keeps the route in the game the same as the one the player sent. An addon may replace or clear
// a route; only a route the player had sent to the game carries on to its replacement.
import { hearAddons, type AddonRoute, type Asked } from './addon-route'
import type { GameMap } from './maps'
import { noRoute, type Route } from './route'

/** ClearRoute() and a new Route() this close together are one replacement, as Questmeister starts a route on purpose. */
export const REPLACE_WITHIN = 6000
/** How long a mismatch is left before the game's route is taken away: sends and the game's answers take a few seconds. */
export const STALE_AFTER = 6000

/** The same without any request to send it to the game again. */
export function settled(route: Route): Route {
  if (!route.resend && !route.cleared) return route
  if (!route.stops.length) return noRoute()
  const { resend: _resend, cleared: _cleared, ...rest } = route
  return rest
}

export function replacementForGame(before: Route, after: Route, asked: AddonRoute, now: number): Route {
  if (after === before) return after
  const following = before.sent || before.resend === true
  if (!after.stops.length) {
    if (!asked.stops && before.owner && following) return { stops: [], next: 0, sent: false, cleared: { owner: before.owner, at: now } }
    return after
  }
  if (after.sent || !after.owner) return after
  if (before.stops.length && before.owner === after.owner && following) return { ...after, resend: true }
  const cleared = before.cleared
  // Whether the clear is still waiting is decided by the main side, which ends it: no clock of a screen is compared.
  if (!before.stops.length && cleared && cleared.owner === after.owner)
    return { ...after, resend: true }
  return after
}

/** What the addons asked, with the mark that keeps a replacement going to the game, whichever screen heard it first. */
export function hearAddonChanges(route: Route, done: Asked, asked: AddonRoute[], maps: GameMap[], off: string[], now: number): { route: Route; done: Asked } {
  let current = { route, done }
  for (const a of asked) {
    const before = current.route
    const next = hearAddons(before, current.done, [a], maps, off)
    current = { route: replacementForGame(before, next.route, a, now), done: next.done }
  }
  return current
}

/**
 * Whether a route the game holds was left behind by an addon change: the app's route is an addon's and was not sent,
 * or it was sent under another number. A route the player made or edited keeps the game's route, as it always did,
 * until the player sends, clears it, or sends a point. Unfinished changes wait for their own handling.
 */
export function staleRoute(route: Route | null, gameT: number | null | undefined): boolean {
  if (!route || gameT == null) return false
  if (route.resend || route.cleared || route.again) return false
  if (route.sent && route.stops.length > 0) return route.t !== gameT
  return !!route.owner && route.stops.length > 0
}

/** Whether the game's route may be taken away now. outgoing: the route last written for the game. */
export function mayClearStale(route: Route | null, gameT: number | null, outgoing: unknown): boolean {
  if (!staleRoute(route, gameT)) return false
  if (typeof outgoing !== 'object' || !outgoing) return false // already taken away
  const t = (outgoing as { t?: unknown }).t
  // A newer route that is the app's own may still be on its way to the game.
  if (route?.sent && route.t === t) return false
  return true
}

/** What the app's main side knows each time it looks. */
export interface SyncLook {
  now: number
  /** The route the app keeps; null when none was ever kept. */
  route: Route | null
  gameT: number | null
  outgoing: unknown
  /** Connected, not paused, the character known and its kept route in sight, no character change still to tell the game. */
  ready: boolean
  /** Addon route requests not yet taken into the kept route. */
  pending: boolean
}

export interface SyncWatch {
  key: string
  since: number
  /** When a route or a point was last written for the game, as seen here. */
  wrote: string
  wroteAt: number
}

export const syncWatch = (): SyncWatch => ({ key: '', since: 0, wrote: '', wroteAt: -Infinity })

export type SyncAction = 'clear-stale' | 'clear-cleared' | null

/**
 * One look, from the main side, at whether the game holds a route the app no longer has. The wait is counted from the
 * first look that saw this same mismatch, so looks that keep coming change nothing. Gives the next watch and what to do.
 */
export function watchGameRoute(w: SyncWatch, look: SyncLook): { watch: SyncWatch; action: SyncAction } {
  const wrote = JSON.stringify(look.outgoing ?? null)
  const watch = wrote === w.wrote ? { ...w } : { ...w, wrote, wroteAt: look.now }
  const idle = { watch: { ...watch, key: '', since: 0 }, action: null }
  const route = look.route
  if (!look.ready || !route || look.pending) return idle
  let key = '', wait = STALE_AFTER, action: SyncAction = null
  if (route.cleared && !route.stops.length) {
    key = 'cleared ' + JSON.stringify(route.cleared)
    wait = REPLACE_WITHIN
    action = 'clear-cleared'
  } else if (look.gameT != null && mayClearStale(route, look.gameT, look.outgoing)) {
    key = 'stale ' + look.gameT + ' ' + JSON.stringify([route.owner ?? '', route.sent, route.t ?? null, route.stops.map((s) => [s.name, s.continent, s.at.x, s.at.y])])
    action = 'clear-stale'
  }
  if (!action) return idle
  const since = watch.key === key ? watch.since : look.now
  if (look.now - since < wait || look.now - watch.wroteAt < STALE_AFTER) return { watch: { ...watch, key, since }, action: null }
  return { watch: { ...watch, key: '', since: 0 }, action }
}

/** The main loop runs every 50 ms; this check reads a file, so it looks about once a second. */
export const SYNC_EVERY = 1000

export interface SyncPoll {
  watch: SyncWatch
  at: number
}

export const syncPoll = (): SyncPoll => ({ watch: syncWatch(), at: -Infinity })

/**
 * One turn of the main loop. Looks at most once a second, and reads the outbox only when the route kept and the route
 * the game reports could need a change. Waits are counted from timestamps, so looking less often delays a clear by about
 * a second at most and never makes it earlier. lastWrite: the number and time of the last route written by this run.
 */
export function pollGameRoute(
  poll: SyncPoll,
  look: Omit<SyncLook, 'outgoing'>,
  readOutgoing: () => unknown,
  lastWrite?: { at: number }
): { ran: boolean; outgoing: unknown; action: SyncAction } {
  const now = look.now
  if (now >= poll.at && now - poll.at < SYNC_EVERY) return { ran: false, outgoing: undefined, action: null }
  poll.at = now
  const route = look.route
  const wanted = look.ready && !look.pending && !!route &&
    ((!!route.cleared && !route.stops.length) || staleRoute(route, look.gameT))
  if (!wanted) {
    poll.watch = { ...poll.watch, key: '', since: 0 }
    return { ran: true, outgoing: undefined, action: null }
  }
  const outgoing = readOutgoing()
  let watch = poll.watch
  const wrote = JSON.stringify(outgoing ?? null)
  if (lastWrite) {
    // The time of the write itself is known without reading the file on every turn.
    watch = { ...watch, wrote, wroteAt: lastWrite.at }
  }
  const next = watchGameRoute(watch, { ...look, outgoing })
  poll.watch = next.watch
  return { ran: true, outgoing, action: next.action }
}
