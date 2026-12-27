// How an NPC looks and stands in the 3D view (M36), from the table of npc-looks.ts. The pins say who (FixedPin.who,
// QuestPin.who) and where; the height and the way it faces are those of the place nearest to the pin.
import { NPC_LOOKS } from './npc-looks'

/** Yards between a pin and a place of the table for them to be the same place. */
const NEAR = 15
/** Where nobody knows which way it faces: south, to whoever looks at the map. */
const SOUTH = Math.PI

export interface Standing {
  /** A row of the game's CreatureDisplayInfo, and how much larger than it the NPC is. */
  look: number
  scale: number
  /** The items in its right and left hand, 0 for none. */
  held: [right: number, left: number]
  /** The height of its feet in the game's yards; missing where it is not known: it stands on the ground. */
  height?: number
  /** Radians from north, by west, as the game counts them. */
  facing: number
}

/** An NPC at a place of a world, in the game's yards (north, west); null for one whose look nobody knows. */
export function npcStanding(npc: number, world: number, north: number, west: number): Standing | null {
  const known = NPC_LOOKS[npc]
  if (!known) return null
  const [look, scale, right, left, ...stands] = known
  let nearest = NEAR, height: number | undefined, facing = SOUTH
  for (const [w, n, e, h, f] of stands) {
    const far = Math.hypot(n - north, e - west)
    if (w === world && far <= nearest) [nearest, height, facing] = [far, h, f]
  }
  return { look, scale, held: [right, left], ...(height !== undefined && { height }), facing }
}
