// A route another addon set through TwinmapAPI.v1: the section "addonroute" of the strip, and how it meets the route the
// player already has. An addon replaces only a route it set, or an empty one: a route the player made stays.
import { unitsOfPlace } from './geo'
import type { GameMap } from './maps'
import { whereIs } from './now'
import { MAX_STOPS, noRoute, type Route, type Stop } from './route'

const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const ID = /^[^:/\\<>"|?*]{1,80}$/
const TITLE = 60

export interface AddonStop {
  map: number
  x: number
  y: number
  title: string
}

/** One addon's last word on the route: a new list, a new next, a step on, or none. */
export interface AddonRoute {
  id: string
  stops?: AddonStop[]
  /** The stop to walk to, counted from 1, as the game counts it. Past the last: the route is complete. */
  next?: number
  advance?: true
  none?: true
}

const stopOf = (v: unknown): AddonStop | null => {
  if (!table(v) || !number(v.map) || !number(v.x) || !number(v.y) || typeof v.title !== 'string') return null
  const title = v.title.trim().slice(0, TITLE)
  if (!title || v.x < 0 || v.x > 100 || v.y < 0 || v.y > 100) return null
  return { map: v.map, x: v.x, y: v.y, title }
}

/** The section "addonroute": one entry for each addon that spoke, checked. */
export function addonRoutesFrom(section: unknown): AddonRoute[] {
  const seen = new Set<string>()
  return list(table(section) ? section.all : undefined).flatMap((row): AddonRoute[] => {
    if (!table(row) || typeof row.id !== 'string' || !ID.test(row.id) || seen.has(row.id)) return []
    seen.add(row.id)
    if (row.none === true) return [{ id: row.id, none: true }]
    if (row.advance === true && row.stops === undefined) return [{ id: row.id, advance: true }]
    const next = number(row.next) ? Math.max(1, Math.floor(row.next)) : undefined
    if (row.stops === undefined) return next !== undefined ? [{ id: row.id, next }] : []
    const stops = list(row.stops).map(stopOf).filter((s): s is AddonStop => s !== null).slice(0, MAX_STOPS)
    return stops.length ? [{ id: row.id, stops, ...(next !== undefined && { next }) }] : []
  })
}

const asStop = (maps: GameMap[], stop: AddonStop): Stop | null => {
  const found = whereIs(maps, stop)
  if (!found) return null
  return { name: stop.title, continent: found.continent, at: found.at, pin: { m: stop.map, x: stop.x, y: stop.y } }
}

const stopsOf = (maps: GameMap[], stops: AddonStop[]): Stop[] => stops.map((s) => asStop(maps, s)).filter((s): s is Stop => s !== null)

const sameStops = (a: Stop[], b: Stop[]): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * The route after what the addons asked. A player route (no owner) is left as it is. An addon may set, move or clear only
 * the route it owns, or an empty one. turnedOff: addons the player turned off in Settings, whose asks are not taken.
 */
export function applyAddonRoute(route: Route, asked: AddonRoute[], maps: GameMap[], turnedOff: string[] = []): Route {
  if (!maps.length) return route
  const off = new Set(turnedOff)
  const of = (id: string): AddonRoute | undefined => asked.find((a) => a.id === id && !off.has(a.id))

  if (route.owner) {
    const mine = of(route.owner)
    if (!mine) return route
    if (mine.none) return noRoute()
    if (mine.stops) {
      const stops = stopsOf(maps, mine.stops)
      if (!stops.length) return route
      const next = Math.max(0, Math.min((mine.next ?? 1) - 1, stops.length))
      if (sameStops(route.stops, stops) && route.next === next) return route
      return { stops, next, sent: false, owner: route.owner }
    }
    if (mine.advance) {
      if (route.next >= route.stops.length) return route
      return { ...route, next: route.next + 1 }
    }
    if (mine.next !== undefined) {
      const next = Math.max(0, Math.min(mine.next - 1, route.stops.length))
      return next === route.next ? route : { ...route, next }
    }
    return route
  }

  if (route.stops.length) return route

  for (const mine of asked) {
    if (off.has(mine.id) || !mine.stops) continue
    const stops = stopsOf(maps, mine.stops)
    if (!stops.length) continue
    const next = Math.max(0, Math.min((mine.next ?? 1) - 1, stops.length))
    return { stops, next, sent: false, owner: mine.id }
  }
  return route
}

/** A stop of an addon route as Twinmap draws it, for tests that have a zone's rectangle. */
export const stopOn = (zone: GameMap, x: number, y: number, title: string): Stop | null =>
  zone.rect && zone.continent !== null ? { name: title, continent: zone.continent, at: unitsOfPlace(zone.rect, x, y), pin: { m: zone.id, x, y } } : null
