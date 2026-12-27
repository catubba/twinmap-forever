// A player's character as the 3D view asks for it (M36-F11): what tells its model apart, in the path itself. Whoever shows
// it asks for characterOf() of how it looks, what it wears and what it is on now: another look, another piece worn or
// another mount is another path, and the app makes the model the first time a path is asked for (main/characters.ts).

import { playerLook, type KeptLook, type PlayerLook } from './player-look'
import type { Going } from './player-moves'

/** The slots of the character window that show on the model, by the game's number. */
export const SLOT = { head: 1, shoulders: 3, shirt: 4, chest: 5, waist: 6, legs: 7, feet: 8, wrists: 9, hands: 10, back: 15, right: 16, left: 17, tabard: 19 } as const
const SHOWN = new Set<number>(Object.values(SLOT))

/** A character to be made: how it looks, and what is in each slot that shows: an item, or, under zero, one of the looks of an item as the wardrobe has it (ItemModifiedAppearance). */
export interface Character extends PlayerLook {
  items: Map<number, number>
  /** On a mount: its look, a row of CreatureDisplayInfo. */
  mount?: number
  /** In a form: its look, and the file of the model the game shows, 0 when it does not tell. Nothing else of the character shows then. */
  form?: Form
}
export interface Form {
  look: number
  file: number
}

/**
 * Its model for the reader of models (models3d.ts). gear: the piece "gear" of a sheet, a list of [slot, item, ...]; a slot
 * left out of it is not worn. shown: the piece "shown", a list of [slot, item, look]: what the wardrobe shows in place of that item.
 */
export function characterPath(look: PlayerLook, gear: unknown, shown?: unknown, mount?: number): string {
  const three = (v: unknown): number[][] => (Array.isArray(v) ? v : []).filter((g): g is number[] => Array.isArray(g) && SHOWN.has(g[0]) && Number.isInteger(g[1]) && g[1] > 0)
  // only for the item it was read with: one put on since shows as itself until it is read again
  const looks = new Map(three(shown).filter((g) => Number.isInteger(g[2]) && g[2]! > 0).map(([slot, item, seen]) => [`${slot} ${item}`, -seen!]))
  return pathOf({ ...look, items: new Map(three(gear).map(([slot, item]) => [slot!, looks.get(`${slot} ${item}`) ?? item!])), ...(mount && { mount }) })
}

/** The path that tells a character; characterAsked reads it back. */
export function pathOf(who: Character): string {
  if (who.form) return `characters/form-${who.form.look}-${who.form.file}`
  const worn = [...who.items].sort((a, b) => a[0] - b[0]).map(([slot, item]) => `${slot}_${item < 0 ? `a${-item}` : item}`)
  return `characters/${who.race}-${who.sex}-${[...who.choices].sort((a, b) => a - b).join('.')}-${worn.join('.')}${who.mount ? `-${who.mount}` : ''}`
}

/**
 * The path of a character's model, from the pieces of its sheet, the look Blizzard gave (player-look.ts) and how it goes
 * now (goingOf, player-moves.ts); null when how it looks is not known, or what it is on or in is not.
 */
export function characterOf(pieces: Record<string, unknown> | undefined, kept?: KeptLook, going: Going = {}): string | null {
  const look = playerLook(pieces?.who, kept)
  if (going.unknown) return null
  if (going.form) return pathOf({ race: 0, sex: 0, choices: [], items: new Map(), form: going.form })
  return look && characterPath(look, pieces?.gear, pieces?.shown, going.mount)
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

/** The character a path of the app's files asks for, or null: "/buildings/characters/7-0-1177.1188-1_7050.16_a162032.bin", with "-2404" on a brown horse; "/buildings/characters/form-892-123682.bin". */
export function characterAsked(path: string): Character | null {
  const form = /^\/buildings\/characters\/form-(\d{1,9})-(\d{1,9})\.bin$/.exec(path)
  if (form) return { race: 0, sex: 0, choices: [], items: new Map(), form: { look: Number(form[1]), file: Number(form[2]) } }
  const m = /^\/buildings\/characters\/(\d{1,3})-([01])-([\d.]{0,400})-([\da_.]{0,300})(?:-(\d{1,9}))?\.bin$/.exec(path)
  if (!m) return null
  const list = (s: string): string[] => s.split('.').filter(Boolean)
  return {
    race: Number(m[1]), sex: m[2] === '1' ? 1 : 0, choices: list(m[3]!).map(Number),
    items: new Map(list(m[4]!).map((s) => s.replace('_a', '_-').split('_').map(Number)).filter(([slot, item]) => SHOWN.has(slot!) && item) as [number, number][]),
    ...(m[5] && { mount: Number(m[5]) }),
  }
}
