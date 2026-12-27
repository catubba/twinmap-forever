// How far the 3D view shows people, the NPCs (npc-stand.ts) and the player's own character (character.ts) alike: the
// user's choice in the real game, at Astranaar seen whole (design/ROADMAP.md, M36-F8). Before, the NPCs came in at 100
// yards and the character at 70: nearer than the map is mostly looked at from, so nobody was seen.

/** Yards from the camera from which they show, and within which they are all there. */
const FAR = 350, NEAR = 320
/** Yards past which they get no smaller on the view: from farther they would be a dot under their pin. */
const HOLD = 150
/** Yards within which they move on a view that is otherwise still: farther away it would not be told, and the view would be drawn for nothing. */
export const MOVE_WITHIN = 100

/** How much of somebody shows so far from the camera, from 0 to 1. */
export const shownAt = (yards: number): number => Math.max(0, Math.min(1, (FAR - yards) / (FAR - NEAR)))
/** How many times larger than near the camera somebody is drawn so far from it. */
export const grownAt = (yards: number): number => Math.max(1, yards / HOLD)
