// One active route: when the player sends the route, or a point, to the game, every screen plans its
// journey afresh, and the point sent is the goal until the game lets it go or another route comes.
import { YARDS_PER_UNIT, type Point } from './geo'
import type { Continent } from './maps'
import type { WayLeg } from './journey'
import { ARRIVE, type Route } from './route'

/** The player sent a route, or this very point, to the game. */
export type RefreshPin = { m: number; x: number; y: number; name: string }
export type RefreshNotice = 'route' | { kind: 'pin'; pin: RefreshPin; route: string }

export interface ChosenPin {
  pin: RefreshPin
  /** The route the app had when the point was sent. */
  route: string
  /** The game has told that it follows this point. */
  seen: boolean
}

/** Which stops the route has, whatever its place on them and whether the game has it. */
export function routeMarkOf(route: Route): string {
  return route.stops.length ? JSON.stringify(route.stops.map((s) => [s.pin?.m ?? s.continent, s.pin?.x ?? s.at.x, s.pin?.y ?? s.at.y])) : ''
}

export interface GoalPlace {
  continent: Continent
  at: Point
}

export const nearPlace = (a: GoalPlace | null | undefined, b: GoalPlace | null | undefined): boolean =>
  !!a && !!b && a.continent === b.continent && Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) * YARDS_PER_UNIT < ARRIVE

/** The point sent is over once another route comes, a route is sent, or the game followed it and then let it go or follows another. */
export function watchChosenPin(chosen: ChosenPin | null, route: Route, live: boolean, follows: boolean): ChosenPin | null {
  if (!chosen) return null
  if ((route.sent && route.next < route.stops.length) || routeMarkOf(route) !== chosen.route) return null
  if (!live) return chosen
  if (follows) return chosen.seen ? chosen : { ...chosen, seen: true }
  if (chosen.seen) return null
  return chosen
}

/** The goal of the one active route: the next stop of the route the game has, or the point the player sent. */
export function activeGoalOf(route: Route, chosen: GoalPlace | null): GoalPlace | null {
  const stop = route.sent ? route.stops[route.next] : undefined
  return stop ?? chosen
}

/** Another addon or guide leads elsewhere: hide its blue line from the character while one route is active.
 *  With no journey line drawn, the blue line stays when it leads to the same place as the active goal. */
export function hideGuideLine(active: GoalPlace | null, guide: GoalPlace | null | undefined, journeyDrawn: boolean): boolean {
  if (!active) return false
  return journeyDrawn || !nearPlace(active, guide)
}

export function journeyDrawnOn(
  continent: Continent,
  here: Continent | null | undefined,
  goal: GoalPlace | null,
  ahead: readonly WayLeg[] | null,
  walked: { continent: Continent; points: Point[] } | null,
  remaining: (walked: { continent: Continent; points: Point[] }) => number,
  colours: Readonly<Partial<Record<string, string>>>
): boolean {
  const later = (ahead ?? []).some((leg, i) => {
    if (leg.mode === 'walk') return i > 0 && leg.points.length > 1 && leg.points[0]!.continent === continent && leg.points.at(-1)!.continent === continent
    if (!colours[leg.mode]) return false
    let run = 0
    for (const p of leg.points) {
      run = p.continent === continent ? run + 1 : 0
      if (run > 1) return true
    }
    return false
  })
  return later || (!!goal && !!walked && here === continent && walked.continent === continent && remaining(walked) > 1)
}
