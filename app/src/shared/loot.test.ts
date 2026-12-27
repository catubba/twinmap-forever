import { expect, test } from 'vitest'
import { bossDrops, ITEM, type Questie } from '../main/questie'
import { BOSS_LOOT } from './boss-loot'
import { DUNGEON_PINS } from './dungeon-pins'
import type { ItemFacts } from './items'
import { dropperAt, dropperFor, lootOf, lootRows } from './loot'
import { MORE_BOSS_PINS } from './more-boss-pins'
import { NEW_DUNGEON_PINS } from './new-dungeon-pins'

test('a boss of the map is found in the table by its name, by its fight, or by its creature alone', () => {
  const [, npc, items] = BOSS_LOOT[36]!.find(([name]) => name === 'Edwin VanCleef')!
  expect(lootOf(36, 'Edwin VanCleef')).toEqual({ npc, items: new Map(items.map((i) => (typeof i === 'number' ? [i, 0] : i))) })
  expect(npc).toBe(639)
  expect(lootOf(289, 'Ras Frostwhisper')!.items.has(14487)).toBe(true) // Bonechill Hammer; the table says Ras Frostwhisperer
  expect(lootOf(48, 'Gelihast')!.npc).toBe(6243)
  expect(lootOf(349, 'Noxxion')).toEqual({ npc: 13282, items: new Map() })
  expect(lootOf(36, 'Ras Frostwhisper')).toBeNull() // of another dungeon
  expect(lootOf(230, "Doom'rel")!.items.has(11922)).toBe(true) // Blood-etched Blade, of The Seven
})

test('every boss with a skull in Hyjal Summit and The Barrow Deeps has its loot, and an item of theirs is sent there', () => {
  const pins = MORE_BOSS_PINS.filter(([map]) => map === 2981 || map === 3052)
  expect(pins).toHaveLength(22)
  for (const [map, name] of pins) expect(lootOf(map, name)?.items.size, name).toBeGreaterThanOrEqual(10)
  expect(dropperFor(278202)).toMatchObject({ map: 2981, boss: 'Bandalar, Summit Guardian', place: 'Hyjal Summit' }) // Dreampiercer
  expect(dropperFor(278990)).toMatchObject({ map: 3052, boss: 'Umbrinoth', place: 'The Barrow Deeps' }) // Left Tusk of Umbrinoth
})

test('most bosses on the maps of the dungeons have their loot', () => {
  const pins = [...DUNGEON_PINS, ...NEW_DUNGEON_PINS].flatMap((d) => d.bosses.map(([name]) => ({ map: d.map, name })))
  expect(pins.filter((p) => lootOf(p.map, p.name)).length / pins.length).toBeGreaterThan(0.95)
  expect(BOSS_LOOT[289]!.length).toBeGreaterThanOrEqual(10) // Scholomance, which QuestieDB lacks most of
  for (const [name, npc, items] of Object.values(BOSS_LOOT).flat()) {
    expect(npc > 0 && items.length > 0, name).toBe(true)
    for (const item of items) if (typeof item !== 'number') expect(item[1] > 0 && item[1] <= 100, `${name} ${item}`).toBe(true)
  }
})

test("the boss's own items come first, the rarest at the top, and what ten creatures drop apart", () => {
  // Item 1: this boss and another; 2: twelve creatures; 3: another boss; 4: in the table alone.
  const drops: Record<number, number[]> = { 1: [639, 7], 2: Array.from({ length: 12 }, (_, i) => 639 + i), 3: [7] }
  const db = { ids: { Item: [1, 2, 3] }, get: (_: string, id: number, field: number) => (field === ITEM.npcDrops ? drops[id] : null) } as unknown as Questie
  const told = bossDrops(db, 639, [4, 1])
  expect(told).toEqual({ drops: [1, 2], many: [2] })
  expect(bossDrops(db, 5, [2])).toEqual({ drops: [], many: [2] }) // of the table, and many drop it
  const fact = (name: string, quality: number): ItemFacts[string] => [name, quality, 0, 0, 0, 0, 0, 0]
  const facts: ItemFacts = { 1: fact('Cape', 2), 2: fact('Cloth', 1), 4: fact('Barb', 3) }
  expect(lootRows(new Map([[4, 1.5], [1, 0], [99, 5]]), told, facts)).toEqual({ own: [{ id: 4, name: 'Barb', quality: 3, chance: 1.5 }, { id: 1, name: 'Cape', quality: 2 }], shared: [{ id: 2, name: 'Cloth', quality: 1 }] })
  // Without QuestieDB: the table alone.
  expect(lootRows(new Map([[4, 0]]), { drops: [], many: [] }, facts).own.map((r) => r.id)).toEqual([4])
})

test('an item wanted is sent to the boss that drops it most often, named as on the map, with its dungeon', () => {
  expect(dropperFor(5191)).toEqual({ map: 36, boss: 'Edwin VanCleef', place: 'The Deadmines', chance: 20 }) // Cruel Barb
  expect(dropperFor(14487)).toMatchObject({ map: 289, boss: 'Ras Frostwhisper', place: 'Scholomance' }) // the table says Ras Frostwhisperer
  expect(dropperFor(2589)).toBeNull() // Linen Cloth: no boss's
  expect(dropperAt(14487, [289, 'Ras Frostwhisper'])).toEqual(dropperFor(14487))
  // An item of a boss that only the player's QuestieDB knows of, and one of a raid with no skulls.
  expect(dropperAt(1, [2981, 'Old Gloomlurker'])).toMatchObject({ map: 2981, boss: 'Old Gloomlurker' })
  expect(dropperAt(1, [409, 'Ragnaros'])).toEqual({ map: 409, boss: 'Ragnaros', place: 'Molten Core' })
  // Every boss of the table has a dungeon to say.
  for (const [map, bosses] of Object.entries(BOSS_LOOT)) for (const [boss] of bosses) expect(dropperAt(1, [Number(map), boss]).place, `${map} ${boss}`).not.toBe('')
})
