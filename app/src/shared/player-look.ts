// How a player's character looks, for the 3D view: its race, its sex, and the choices of its face, its hair and the rest.
// The addon tells race and sex (Sheet.lua, the piece "who"). The choices the game tells no addon: Blizzard gives them,
// through our server (/look), and only when the player asks (main/looks.ts). Until then a character has the starting
// face of its race. What Blizzard gave is kept on this computer and for 30 days at most, as the terms of its API ask;
// then it is gone, and the player may ask again.

import type { PlayerLook } from './character'

export type { PlayerLook }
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

// The starting face by race and sex: of each option a player may choose, the first choice a player may take, and a hair
// style that is not Bald. From the client's tables, build 1.60.1.71619 (ChrCustomizationOption, Choice and Req).
const STARTING: Record<string, number[]> = {
  '1/0': [1, 20, 45, 61, 78934, 5056, 9915, 4126, 56651],
  '1/1': [85, 102, 132, 156, 4150, 4752, 4963, 5059, 15672, 56653],
  '2/0': [353, 384, 403, 415, 78923, 9266, 9825],
  '2/1': [440, 472, 490, 505, 9290, 78943],
  '3/0': [524, 551, 572, 590, 604, 15450, 5532, 15451],
  '3/1': [615, 634, 654, 675, 78950, 5560],
  '4/0': [695, 719, 737, 749, 78908, 8091, 8062, 7610],
  '4/1': [801, 825, 843, 858, 880, 8173, 8071, 8052, 7619],
  '5/0': [913, 920, 6527, 941, 956, 6287, 967, 5330, 45118],
  '5/1': [984, 991, 6524, 1011, 1026, 6275, 1037, 5337, 45122],
  '6/0': [1045, 1074, 1084, 1100, 1107, 7343, 7408, 7425, 7274, 9017],
  '6/1': [1114, 1135, 1143, 1161, 1169, 7429, 7282, 9019],
  '7/0': [1174, 1185, 1200, 1214, 78867, 8765, 6523],
  '7/1': [1235, 1246, 1260, 1276, 1289, 5630, 8795],
  '8/0': [1296, 1315, 1326, 1338, 1352, 8538, 8560, 8435],
  '8/1': [1363, 1382, 1394, 1406, 1420, 8452, 8510],
  '95/0': [60766, 62225, 60817, 62235, 60859, 60872, 60882, 60894, 60901, 62431, 60941, 60875, 63027, 62907, 62861, 63088, 63092],
  '95/1': [60948, 60998, 62335, 61045, 62418, 61086, 61098, 61101, 61119, 61126, 61137, 61146, 62208, 63029, 62903, 62893, 63099, 63103],
}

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
  return races && told !== null ? { race: races[0]!, sex: told, choices: STARTING[`${races[0]}/${told}`]! } : null
}
