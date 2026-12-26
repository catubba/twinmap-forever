// What a boss drops, for its panel (renderer/src/BossPanel.svelte): the table of the app (boss-loot.ts), which everyone has, and
// what the player's own QuestieDB adds. Logic only.
import { BOSS_LOOT } from './boss-loot'
import { creaturesOf, nameOfBoss } from './inside'
import type { ItemFacts } from './items'

/** An item that this many creatures or more drop is not a boss's own. */
export const MANY = 10

/** A boss clicked on the map: the number of its map, its English name, its name and its dungeon's as shown. */
export interface Boss { map: number; name: string; shown: string; place: string }
/** What QuestieDB says of a boss: what it drops, and which of those items and of the ones asked about many others drop too. */
export interface BossDrops { drops: number[]; many: number[] }
export interface LootRow { id: number; name: string; quality: number; chance?: number }

// The bosses on the map that the table lacks: the number of the creature, to ask QuestieDB for them.
const CREATURES: Record<string, number> = {
  'Baron Aquanis': 12876, Noxxion: 13282, Pusillin: 14354, 'Arcanic Enigma': 246016, 'Highland Horror': 260808, 'Lordaeron Captain': 255699, Magmatus: 261316,
  Titanosaur: 253201, Cinder: 261974, 'Direhorn Matriarch': 262127, Thunderhoof: 261812, Venomridge: 261813, Bolt: 262081, Snowtalon: 262297, Vitrix: 272561, Nanaya: 261809, 'King Op': 261993,
  'Bandalar, Summit Guardian': 249790, 'Old Gloomlurker': 250070, 'Ancient of Decay': 250076, 'Gharalis the Abyssal': 250075,
}

/** The creature of a boss and the items the table gives it, with their chances in percent (0: not known). Null for a boss nothing is known of. */
export function lootOf(map: number, name: string): { npc: number; items: Map<number, number> } | null {
  const wanted = nameOfBoss(name), of = BOSS_LOOT[map] ?? []
  // The table may call a boss by its fight: Geilhast is Gelihast on the map.
  const found = of.find(([boss]) => nameOfBoss(boss) === wanted) ?? of.find(([boss]) => creaturesOf(boss).includes(wanted))
  if (found) return { npc: found[1], items: new Map(found[2].map((item) => (typeof item === 'number' ? [item, 0] : item))) }
  const npc = CREATURES[name]
  return npc ? { npc, items: new Map() } : null
}

/** The rows of the panel, the rarest first: the boss's own, and what many others drop too. An item this game does not have is left out. */
export function lootRows(items: Map<number, number>, told: BossDrops, facts: ItemFacts): { own: LootRow[]; shared: LootRow[] } {
  const many = new Set(told.many), rows = [...new Set([...items.keys(), ...told.drops])].flatMap((id): LootRow[] => {
    const fact = facts[id], chance = items.get(id)
    return fact ? [{ id, name: fact[0], quality: fact[1], ...(chance && { chance }) }] : []
  })
  rows.sort((a, b) => b.quality - a.quality || a.name.localeCompare(b.name))
  return { own: rows.filter((r) => !many.has(r.id)), shared: rows.filter((r) => many.has(r.id)) }
}
