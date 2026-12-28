// How a player's character looks, for the 3D view: its race, its sex, and the choices of its face, its hair and the rest.
// The addon tells race and sex (Sheet.lua, the piece "who"). The choices the game tells no addon: Blizzard gives them,
// through our server (/look), and only when the player asks (main/looks.ts). Until then a character has the starting
// face of its race. What Blizzard gave is kept on this computer and for 30 days at most, as the terms of its API ask;
// then it is gone, and the player may ask again.

export interface PlayerLook {
  /** The number of the race in the game's ChrRaces. */
  race: number
  /** 0 male, 1 female, as ChrRaceXChrModel has them. */
  sex: 0 | 1
  /** The numbers in ChrCustomizationChoice. An option not among them gets the first choice of the game (main/characters.ts): none at all is the starting face. */
  choices: number[]
}
/** A look as Blizzard gave it, and when, in milliseconds. */
export interface KeptLook {
  look: PlayerLook
  at: number
}
/** By the character's full name, as the sheets. */
export type KeptLooks = Record<string, KeptLook>

/** The regions Blizzard is asked about (whoFrom in server/src/character.ts), as the addon names them. */
export const LOOK_REGIONS = ['EU', 'US']
/** What went wrong with the asking: none by this name or not shared, asked too often, switched off, Blizzard or the server busy, no answer. */
export type LookFailure = 'notFound' | 'tooMany' | 'off' | 'busy' | 'noAnswer'

const DAY = 24 * 3_600_000
export const LOOK_KEPT = 30 * DAY

// The races by the token the game gives: Forever's two Skyborne share it, and share their models.
const RACES: Record<string, number[]> = { Human: [1], Orc: [2], Dwarf: [3], NightElf: [4], Scourge: [5], Tauren: [6], Gnome: [7], Troll: [8], Skyborne: [95, 96] }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNumber = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0

/** A look as the server or the file gives it, checked; null when it is not one. */
export function lookFrom(v: unknown): PlayerLook | null {
  if (!isObject(v)) return null
  const { race, sex, choices } = v
  return isNumber(race) && (sex === 0 || sex === 1) && Array.isArray(choices) && choices.length <= 100 && choices.every(isNumber) ? { race, sex, choices } : null
}

/** The looks as the file gives them, checked, without those that were kept their time. */
export function looksFrom(read: unknown, now: number): KeptLooks {
  const out: KeptLooks = {}
  if (!isObject(read)) return out
  for (const [key, kept] of Object.entries(read)) {
    const look = isObject(kept) ? lookFrom(kept.look) : null, at = isObject(kept) ? kept.at : null
    if (look && typeof at === 'number' && now - at < LOOK_KEPT && at - now < DAY) out[key] = { look, at } // one from the future was kept under another clock: its age is not known
  }
  return out
}

/**
 * The look to draw a character with, from the piece "who" of its sheet and what Blizzard gave of it. Blizzard's goes with
 * the race and the sex the game tells now: with others it is from before a change. Without it, the starting face. null
 * when the race is not known, or the sex is not (an addon from before) and Blizzard gave nothing.
 */
export function playerLook(who: unknown, kept?: KeptLook): PlayerLook | null {
  const { race, sex } = isObject(who) ? who : {}
  const races = typeof race === 'string' && Object.hasOwn(RACES, race) ? RACES[race]! : null
  const told = sex === 2 ? 0 : sex === 3 ? 1 : null // as UnitSex numbers them
  if (kept && (!races || races.includes(kept.look.race)) && (told === null || told === kept.look.sex)) return kept.look
  return races && told !== null ? { race: races[0]!, sex: told, choices: [] } : null
}
