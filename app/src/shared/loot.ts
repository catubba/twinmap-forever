// What a boss drops, for its panel (renderer/src/BossPanel.svelte): the table of the app (boss-loot.ts), which everyone has, and
// what the player's own QuestieDB adds. Logic only.
import { BOSS_LOOT } from './boss-loot'
import { DUNGEON_PINS } from './dungeon-pins'
import { creaturesOf, nameOfBoss } from './inside'
import type { ItemFacts } from './items'
import { MORE_BOSS_PINS } from './more-boss-pins'
import { NEW_DUNGEON_PINS } from './new-dungeon-pins'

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

// The raids whose bosses have no skull on the map: their names, for what is wanted from them.
const RAIDS: Record<number, string> = { 249: "Onyxia's Lair", 309: "Zul'Gurub", 409: 'Molten Core', 469: 'Blackwing Lair', 509: "Ruins of Ahn'Qiraj", 531: "Ahn'Qiraj Temple", 533: 'Naxxramas' }

/** A boss that drops an item wanted (M10-F20): its map, its name as the map has it, its dungeon or wing, all in English; the chance in percent where it is known. */
export interface Dropper { map: number; boss: string; place: string; chance?: number }

const PINS = [...DUNGEON_PINS, ...NEW_DUNGEON_PINS]
/** Where a boss of the table, or of a panel, is: the name its skull has, and its dungeon, the wing where there are several. */
function dropperOf(map: number, name: string, chance = 0): Dropper {
  const names = [nameOfBoss(name), ...creaturesOf(name)], here = PINS.filter((d) => d.map === map)
  const called = (boss: string): boolean => names.includes(nameOfBoss(boss))
  const wing = here.find((d) => d.bosses.some(([boss]) => called(boss)))
  const boss = wing?.bosses.find(([b]) => called(b))?.[0] ?? MORE_BOSS_PINS.find(([m, b]) => m === map && called(b))?.[1] ?? name
  return { map, boss, place: (wing ?? here[0])?.name ?? RAIDS[map] ?? '', ...(chance && { chance }) }
}

let byItem: Map<number, [map: number, boss: string, chance: number]> | undefined
/** The boss to go to for an item: the one that drops it most often, by the table. Null for an item no boss of it drops. */
export function dropperFor(item: number): Dropper | null {
  if (!byItem) {
    byItem = new Map()
    for (const [map, bosses] of Object.entries(BOSS_LOOT))
      for (const [boss, , items] of bosses)
        for (const i of items) {
          const [id, chance] = typeof i === 'number' ? [i, 0] : i, had = byItem.get(id)
          if (!had || chance > had[2]) byItem.set(id, [Number(map), boss, chance])
        }
  }
  const found = byItem.get(item)
  return found ? dropperOf(...found) : null
}

/** The boss an item on a list was put there from, with the chance the table gives it there. */
export const dropperAt = (item: number, [map, boss]: [number, string]): Dropper => dropperOf(map, boss, lootOf(map, boss)?.items.get(item))
