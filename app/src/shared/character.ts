// A player's character as the 3D view asks for it (M36-F11): what tells its model apart, in the path itself. Whoever shows
// it asks for characterPath() of how it looks and what it wears now: another look or another piece worn is another path,
// and the app makes the model the first time a path is asked for (main/characters.ts).

import { playerLook, type KeptLook, type PlayerLook } from './player-look'

/** The slots of the character window that show on the model, by the game's number. */
export const SLOT = { head: 1, shoulders: 3, shirt: 4, chest: 5, waist: 6, legs: 7, feet: 8, wrists: 9, hands: 10, back: 15, right: 16, left: 17, tabard: 19 } as const
const SHOWN = new Set<number>(Object.values(SLOT))

/** A character to be made: how it looks, and the item in each slot that shows. */
export interface Character extends PlayerLook {
  items: Map<number, number>
}

/** Its model for the reader of models (models3d.ts). gear: the piece "gear" of a sheet, a list of [slot, item, ...]; a slot left out of it (a helm the player hides) is not worn. */
export function characterPath(look: PlayerLook, gear: unknown): string {
  const items = (Array.isArray(gear) ? gear : []).filter((g): g is [number, number] => Array.isArray(g) && SHOWN.has(g[0]) && Number.isInteger(g[1]) && g[1] > 0)
  return `characters/${look.race}-${look.sex}-${[...look.choices].sort((a, b) => a - b).join('.')}-${items.sort((a, b) => a[0] - b[0]).map(([slot, item]) => `${slot}_${item}`).join('.')}`
}

/**
 * The path of a character's model, from the pieces of its sheet and the look Blizzard gave (player-look.ts); null when
 * how it looks is not known. A helm or a cloak the player hides goes from the gear here, slots SLOT.head and SLOT.back,
 * once the addon tells so (M36-F13).
 */
export function characterOf(pieces: Record<string, unknown> | undefined, kept?: KeptLook): string | null {
  const look = playerLook(pieces?.who, kept)
  return look && characterPath(look, pieces?.gear)
}

/** What stands for the player on the 3D view up close: the arrow, the character on it, the character alone. */
export const SHOWS = ['arrow', 'both', 'character'] as const
export type Shows = (typeof SHOWS)[number]
/** Yards from the camera from which the character shows, and within which it is all there: the user's choice in M36-F9. */
const FAR = 70, NEAR = 60

/** How much of the character shows and how much of the arrow, from 0 to 1, so far from the camera; came: how far the character is in coming in, 0 while there is no model of it. Together never less than one of them whole. */
export function sharing(shows: Shows, yards: number, came: number): { character: number; arrow: number } {
  const character = shows === 'arrow' ? 0 : Math.max(0, Math.min(1, (FAR - yards) / (FAR - NEAR))) * Math.max(0, Math.min(1, came))
  return { character, arrow: shows === 'character' ? 1 - character : 1 }
}

/** The character a path of the app's files asks for, or null: "/buildings/characters/7-0-1177.1188-1_7050.bin". */
export function characterAsked(path: string): Character | null {
  const m = /^\/buildings\/characters\/(\d{1,3})-([01])-([\d.]{0,400})-([\d_.]{0,300})\.bin$/.exec(path)
  if (!m) return null
  const list = (s: string): string[] => s.split('.').filter(Boolean)
  return { race: Number(m[1]), sex: m[2] === '1' ? 1 : 0, choices: list(m[3]!).map(Number), items: new Map(list(m[4]!).map((s) => s.split('_').map(Number)).filter(([slot, item]) => SHOWN.has(slot!) && item) as [number, number][]) }
}
