// How the player's character goes on the 3D view (M36-F13): what it is on or in, from what the addon tells with the
// position (Moves.lua), and which of the game's moves it makes, from how fast the arrow goes. The game hides the speed
// in a fight, and the position it always tells: measured in the game, half a second of it tells a walk from a run
// (design/ROADMAP.md, M36-F13). What each shows is the user's choice there.
import type { Form } from './character'
import type { Position } from './game'
import type { Move } from './props'

/** What a character is on or in. */
export interface Going {
  /** The look of its mount, a row of CreatureDisplayInfo. */
  mount?: number
  form?: Form
  /** On something the app cannot show: the arrow alone stands for it. */
  unknown?: true
}

// The forms by the game's number (SpellShapeshiftForm): the look of each, and that of a tauren where it has its own. The
// client's table has the first alone; the others are the server's, as CMaNGOS has them.
// ponytail: the ghost wolf (16) is left out, all white without the effects of its model; so are the forms no player has.
const FORMS: Record<number, [look: number, tauren: number]> = { 1: [892, 8571], 3: [918, 918], 4: [2428, 2428], 5: [2281, 2289], 8: [2281, 2289], 31: [15374, 15375] }
// Those in which the character looks as ever: a warrior's stances, the shadow of a priest, a rogue's stealth.
const AS_EVER = new Set([17, 18, 19, 28, 30])

/** What the character is on or in, as the position tells. race: the game's word for its race. */
export function goingOf(pos: Position | undefined, race?: unknown): Going {
  if (pos?.taxi) return { unknown: true }
  if (pos?.mount) return pos.ride ? { mount: pos.ride } : { unknown: true }
  const [id, look, file] = Array.isArray(pos?.form) ? pos.form : []
  if (!id || AS_EVER.has(id)) return {}
  // the game has not told yet what it shows: a moment after the change
  if (look === undefined || file === undefined) return { unknown: true }
  const known = look || FORMS[id]?.[race === 'Tauren' ? 1 : 0]
  return known ? { form: { look: known, file } } : { unknown: true }
}

/** The game's numbers of the moves. */
export const STAND = 0, WALK = 4, RUN = 5, BACK = 13, FLOAT = 41, SWIM = 42

/** How the arrow goes at a moment: yards a second, and where to, in degrees clockwise from north. */
export interface Pace {
  speed: number
  to: number
}
/** One that stays where it is. */
export const RESTS: Pace = { speed: 0, to: 0 }

// Yards a second from which it goes, and from which it runs: a walk is 2.5, one backwards 4.5, a run 7. Once at it, it
// goes on until the pace is past by as much again: a pace at the edge would have it change at every step.
const GOES = 0.8, RUNS = 4, PAST = 0.4
// From standing it runs at once only when the pace is plainly a run: of the first step of a walk a wide map makes one twice as long.
const RUNS_AT_ONCE = 5.5
/** Degrees off the way it faces from which it goes backwards. */
const BACKWARDS = 120

/** The move for a pace. facing: in degrees clockwise from north. now: the move it is at. */
export function moveFor({ speed, to }: Pace, facing: number, swims: boolean, now: number): number {
  const goes = speed > GOES + (now === STAND || now === FLOAT ? PAST : -PAST)
  if (swims) return goes ? SWIM : FLOAT
  if (!goes) return STAND
  if (Math.abs(((((to - facing) % 360) + 540) % 360) - 180) > BACKWARDS) return BACK
  return speed > (now === STAND ? RUNS_AT_ONCE : RUNS + (now === RUN ? -PAST : PAST)) ? RUN : WALK
}

// What a model without a move does in its place.
const INSTEAD: Record<number, number> = { [SWIM]: RUN, [FLOAT]: STAND, [BACK]: WALK, [WALK]: RUN, [RUN]: WALK }
/** The place of a move among those of a model, or of the one nearest to it: how it stands at the least. */
export function placeOf(moves: Move[], move: number): number {
  for (let id = move, tries = 0; tries < 3; tries++, id = INSTEAD[id] ?? STAND) {
    const at = moves.findIndex((m) => m.id === id)
    if (at >= 0) return at
  }
  return 0
}

// The pace of a move whose model does not say (a wolf's), and how much slower or faster than made one may go.
const MADE_FOR: Record<number, number> = { [WALK]: 2.5, [BACK]: 2.5, [RUN]: 8, [SWIM]: 4.7 }
const SLOWEST = 0.3, FASTEST = 2
/** How fast a move goes round, of as made, for the feet to stay where they are put: so many times its size, it takes as many times longer steps. */
export function rateOf({ id, speed = MADE_FOR[id] ?? 0 }: Move, pace: number, size: number): number {
  return speed ? Math.max(SLOWEST, Math.min(FASTEST, pace / (speed * size))) : 1
}
