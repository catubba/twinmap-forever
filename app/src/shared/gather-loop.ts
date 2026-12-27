// A gathering loop (M5-F21): from the places in a zone where the ore or the herbs shown may come up, a closed way on foot
// that passes as many of them as it can in the minutes asked, as the stops of a route. The searches on foot are asked one
// at a time and the counting stops for breath, so neither the map nor the other searches wait for it.
import { gathered, YARDS_PER_UNIT, type Point } from './geo'
import { RUN } from './point-label'
import { MAX_STOPS } from './route'

export const LOOP_MINUTES = [5, 10, 15] as const
const CLUSTER = 50 // yards: places this near the middle of a group are one group
const SEEN = 50 // yards from the way at which a place counts as passed
const REACH = 1200 // yards of each search on foot: a group farther than that is reached through those between
const MOST_GROUPS = 200 // as many ends as one search takes (walk.ts)
const STARTS = 24 // groups the loop is tried from, the fullest first
const TRIES = 4 // how many times the length is put right, once the true ways are known

/**
 * Yards a second to count a loop with: the mount's when the character is on one, else that of the mount its level has.
 */
// ponytail: from the level, by the game's rules (60% at 40, 100% at 60): the addon does not tell which mounts it has.
export const loopSpeed = (level: number | undefined, pace?: { speed?: number; mount?: boolean }): number =>
  pace?.mount && pace.speed ? pace.speed : RUN * ((level ?? 0) >= 60 ? 2 : (level ?? 0) >= 40 ? 1.6 : 1)

export interface Loop {
  /** The places to stop at, in order, the one nearest the character first: numbers of the places given. */
  stops: number[]
  yards: number
  /** How many of the places the way passes. */
  passed: number
}
type Tour = number[]
const length = (d: number[][], tour: Tour): number => tour.reduce((sum, a, i) => sum + d[a]![tour[(i + 1) % tour.length]!]!, 0)

/** The tour without its crossings: a piece turned round, or a stop moved, while either makes it shorter. d is the same both ways. */
export function shorter(d: number[][], tour: Tour): Tour {
  const t = [...tour], n = t.length
  for (let again = n > 3; again; ) {
    again = false
    for (let i = 0; i < n - 1; i++)
      for (let j = i + 1; j < n; j++) {
        if (i === 0 && j === n - 1) continue
        const before = d[t[(i + n - 1) % n]!]!, after = d[t[(j + 1) % n]!]!
        if (before[t[j]!]! + after[t[i]!]! < before[t[i]!]! + after[t[j]!]! - 0.01) {
          t.splice(i, j - i + 1, ...t.slice(i, j + 1).reverse())
          again = true
        }
      }
    for (let i = 0; i < n; i++) {
      const s = t[i]!, a = t[(i + n - 1) % n]!, b = t[(i + 1) % n]!, rest = t.filter((g) => g !== s)
      let to = -1, least = d[a]![s]! + d[s]![b]! - d[a]![b]! - 0.01
      rest.forEach((g, k) => {
        const next = rest[(k + 1) % rest.length]!, more = d[g]![s]! + d[s]![next]! - d[g]![next]!
        if (more < least) [least, to] = [more, k + 1]
      })
      if (to < 0) continue
      rest.splice(to, 0, s)
      t.splice(0, n, ...rest)
      again = true
    }
  }
  return t
}

/** From a tour, one group even: each time the group that brings the most places for its yards more, while it stays within most yards. */
export function grown(d: number[][], weights: number[], start: Tour, most: number): Tour {
  let tour = [...start]
  for (;;) {
    const before = tour.length, inTour = new Set(tour)
    for (let yards = length(d, tour); ; ) {
      let pick: { g: number; at: number; more: number; worth: number } | null = null
      for (let g = 0; g < weights.length; g++) {
        if (inTour.has(g)) continue
        for (let i = 0; i < tour.length; i++) {
          const a = tour[i]!, b = tour[(i + 1) % tour.length]!, more = d[a]![g]! + d[g]![b]! - d[a]![b]!, worth = weights[g]! / Math.max(more, 1)
          if (yards + more <= most && (!pick || worth > pick.worth)) pick = { g, at: i + 1, more, worth }
        }
      }
      if (!pick) break
      tour.splice(pick.at, 0, pick.g)
      inTour.add(pick.g)
      yards += pick.more
    }
    if (tour.length === before) return tour
    tour = shorter(d, tour)
  }
}

/** From the other end, for groups that lie in a ring, which one grown out and back never closes: each time without the one that brings the fewest places for its yards. */
export function pruned(d: number[][], weights: number[], whole: Tour, most: number): Tour {
  const tour = [...whole]
  for (let yards = length(d, tour); yards > most && tour.length > 1; yards = length(d, tour)) {
    const n = tour.length, worth = tour.map((g, i) => { const a = tour[(i + n - 1) % n]!, b = tour[(i + 1) % n]!; return weights[g]! / Math.max(d[a]![g]! + d[g]![b]! - d[a]![b]!, 1) })
    tour.splice(worth.indexOf(Math.min(...worth)), 1)
  }
  return shorter(d, tour)
}

/** Yards from a place to a way. */
function off(p: Point, way: Point[]): number {
  let best = Infinity
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]!, dx = way[i]!.x - a.x, dy = way[i]!.y - a.y, long = dx * dx + dy * dy
    const t = long ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / long)) : 0
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t))
  }
  return best * YARDS_PER_UNIT
}

/**
 * places: where something may be gathered, in map units, all on one continent. most: how many yards the loop may be long.
 * me: the character, for the stop to start from. far and walk: the searches on foot of the app; rest: called between two
 * pieces of the counting. null where no loop of three stops can be made.
 */
export async function gatherLoop({ places, most, me, far, walk, rest = () => new Promise((go) => setTimeout(go)) }: {
  places: Point[]
  most: number
  me?: Point
  far: (from: Point, to: Point[], reach: number) => Promise<(number | null)[]>
  walk: (from: Point, to: Point) => Promise<{ points: Point[]; yards: number } | null>
  rest?: () => Promise<unknown>
}): Promise<Loop | null> {
  // The places near each other are one group, its stop the place nearest its middle: somewhere one can stand.
  const numbered = places.map((p, i) => ({ x: p.x, y: p.y, i }))
  let found = gathered(numbered, CLUSTER / YARDS_PER_UNIT)
  for (let near = CLUSTER * 1.25; found.length > MOST_GROUPS; near *= 1.25) found = gathered(numbered, near / YARDS_PER_UNIT)
  const all = found.map((g) => ({ stop: g.of.reduce((a, b) => (Math.hypot(b.x - g.x, b.y - g.y) < Math.hypot(a.x - g.x, a.y - g.y) ? b : a)).i, weight: g.of.length }))
  const ends = all.map((g) => places[g.stop]!)
  const near: (number | null)[][] = []
  for (const end of ends) near.push(await far(end, ends, REACH))
  // The same both ways, the longer of the two; then through the groups between, where that is shorter or the only way.
  const whole = all.map((_, i) => all.map((_, j) => (i === j ? 0 : Math.max(near[i]![j] ?? Infinity, near[j]![i] ?? Infinity))))
  for (let m = 0; m < all.length; m++) for (const row of whole) if (row[m]! < Infinity) for (let j = 0; j < row.length; j++) row[j] = Math.min(row[j]!, row[m]! + whole[m]![j]!)
  // Of the pieces no way joins, the one with the most places: the others stand where one does not get on foot.
  const reached = (i: number): number => whole[i]!.reduce((sum, yards, j) => sum + (yards < Infinity ? all[j]!.weight : 0), 0)
  const main = all.reduce((best, _, i) => (reached(i) > reached(best) ? i : best), 0)
  const kept = all.flatMap((_, i) => (whole[main]?.[i]! < Infinity ? [i] : []))
  if (kept.length < 3) return null
  const d = kept.map((i) => kept.map((j) => whole[i]![j]!)), weights = kept.map((i) => all[i]!.weight)
  const starts = weights.map((_, i) => i).sort((a, b) => weights[b]! - weights[a]!).slice(0, STARTS)
  await rest()
  const everything = grown(d, weights, [0], Infinity)
  await rest()

  // The true way of a leg and the places it passes, each looked for once. No way: straight, as the route draws it.
  type Leg = { yards: number; passes: Set<number> }
  const legs = new Map<string, Promise<Leg>>()
  const leg = (a: number, b: number): Promise<Leg> => {
    const key = `${a} ${b}`, from = places[a]!, to = places[b]!
    if (!legs.has(key)) legs.set(key, walk(from, to).then((way) => {
      const points = way?.points ?? [from, to]
      return { yards: way?.yards ?? Math.hypot(from.x - to.x, from.y - to.y) * YARDS_PER_UNIT, passes: new Set(places.flatMap((p, i) => (off(p, points) <= SEEN ? [i] : []))) }
    }))
    return legs.get(key)!
  }
  /** In as many stops as a route may have: each time without the one that loses the fewest places, as the way mostly passes by it anyway. */
  const thinned = async (tour: Tour): Promise<Tour> => {
    const out = [...tour]
    while (out.length > MAX_STOPS) {
      const n = out.length, times = new Map<number, number>(), own: Leg[] = []
      for (let i = 0; i < n; i++) own.push(await leg(out[i]!, out[(i + 1) % n]!))
      for (const { passes } of own) for (const p of passes) times.set(p, (times.get(p) ?? 0) + 1)
      let least = Infinity, drop = 0
      for (let i = 0; i < n; i++) {
        const one = own[(i + n - 1) % n]!.passes, two = own[i]!.passes, direct = (await leg(out[(i + n - 1) % n]!, out[(i + 1) % n]!)).passes
        let lost = 0
        for (const p of new Set([...one, ...two])) if (!direct.has(p) && times.get(p) === +one.has(p) + +two.has(p)) lost++
        if (lost < least) [least, drop] = [lost, i]
      }
      out.splice(drop, 1)
      await rest()
    }
    return out
  }

  // Fewer stops make a shorter way, and the true ways are not those of the count: tried again longer or shorter until it
  // fills the time without going over it.
  let best: Loop | null = null
  for (let i = 0, asked = most; i < TRIES; i++) {
    let tour: Tour = [], weight = 0
    for (const start of [pruned(d, weights, everything, asked), ...starts.map((g) => [g])]) {
      const t = grown(d, weights, start, asked), w = t.reduce((sum, g) => sum + weights[g]!, 0)
      if (w > weight || (w === weight && length(d, t) < length(d, tour))) [tour, weight] = [t, w]
      await rest()
    }
    if (tour.length < 3) break
    const stops = await thinned(tour.map((g) => all[kept[g]!]!.stop)), passes = new Set<number>()
    let yards = 0
    for (let k = 0; k < stops.length; k++) {
      const l = await leg(stops[k]!, stops[(k + 1) % stops.length]!)
      yards += l.yards
      for (const p of l.passes) passes.add(p)
    }
    if (yards <= most && (!best || passes.size > best.passed)) best = { stops, yards, passed: passes.size }
    // Every group is in it already, or it is as long as asked.
    if (yards <= most && (tour.length === kept.length || yards > most * 0.97)) break
    asked *= (most * 0.99) / yards
  }
  if (!best || !me) return best
  const away = best.stops.map((s) => Math.hypot(places[s]!.x - me.x, places[s]!.y - me.y)), first = away.indexOf(Math.min(...away))
  return { ...best, stops: [...best.stops.slice(first), ...best.stops.slice(0, first)] }
}
