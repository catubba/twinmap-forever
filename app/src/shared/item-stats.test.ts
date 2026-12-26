import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { expect, test } from 'vitest'
import { gameFolderFrom, openClientFiles, registryInstallPath } from '../main/client-files'
import { sentKeys } from '../main/keys'
import { keyOfLink, linkOfKey } from './ah'
import { itemLines, statLines, type StatTables } from './item-stats'
import { gameItemRows } from './items'
import { askable } from './tips'
import type { Row } from './wdc5'

const row = (id: number, values: Record<number, number | number[]>): Row => {
  const at = (f: number, k = 0): number => ((v) => (Array.isArray(v) ? (v[k] ?? 0) : k ? 0 : (v ?? 0)))(values[f])
  return { id, parent: undefined, int: at, float: at, text: () => '' }
}
const words = new Map(Object.entries({
  INVTYPE_WEAPON: 'One-Hand', INVTYPE_2HWEAPON: 'Two-Hand', INVTYPE_CLOAK: 'Back', DAMAGE_TEMPLATE: '%s - %s Damage', DPS_TEMPLATE: '(%s damage per second)', SPEED: 'Speed', ARMOR_TEMPLATE: '%s Armor',
  ITEM_MOD_AGILITY: '%c%s Agility', ITEM_MOD_STAMINA: '%c%s Stamina', ITEM_MIN_LEVEL: 'Requires Level %d', TOOLTIP_ITEM_STAT_ATTACK_POWER_INCREASE: 'Equip: +%1$d Attack Power.',
  TOOLTIP_ITEM_STAT_HIT_PERCENT_INCREASE: 'Equip: Improves your chance to hit by %1$.1f%%.', TOOLTIP_ITEM_STAT_SPELL_POWER_INCREASE: 'Equip: Up to %1$d.',
  TOOLTIP_ITEM_STAT_SPELL_HEALING_INCREASE_DAMAGE_INCREASE: 'Equip: Healing %1$d, damage %2$d.',
}))
const tables: StatTables = {
  words, subclass: new Map([['2 7', 'Sword'], ['2 10', 'Staff'], ['2 19', 'Wand']]), effects: new Set([9]),
  points: new Map([[24, row(24, { 5: [16, 12, 9, 7, 5] })]]),
  oneHand: new Map([[24, row(24, { 1: [0, 0, 0, 10] })]]), twoHand: new Map([[24, row(24, { 1: [0, 0, 0, 20] })]]),
  armor: { total: new Map(), quality: new Map(), shield: new Map(), location: new Map() },
}
// Quality 3, item level 24, asked level 19; kinds of stats none unless said.
const item = (id: number, slot: number, more: Record<number, number | number[]>): Row => row(id, { 50: 24, 64: 19, 65: slot, 66: 3, 16: Array(10).fill(-1), ...more })
const texts = (r: ReturnType<typeof statLines>): string[] => r!.lines.map((l) => l.filter((_, i) => i % 2 === 0).join(' | '))

test('a weapon: its damage by its level and quality, the least down and the most to the nearest, then what it gives', () => {
  const sword = statLines(item(1, 13, { 6: 0.6, 46: 2800, 15: [15000, 10000], 16: [38, 31] }), 2, 7, tables)!
  expect(texts(sword)).toEqual(['One-Hand | Sword', '19 - 36 Damage | Speed 2.80', '(9.8 damage per second)', 'Requires Level 19', 'Equip: +11 Attack Power.', 'Equip: Improves your chance to hit by 0.7%.'])
  expect(sword.more).toBe(false)
})

test('a weapon for casters does less, and gives spell power; one for healers healing and damage', () => {
  const staff = (flags: number): string[] => texts(statLines(item(2, 17, { 6: 0.4, 46: 3000, 27: [0, 0, 0, 0, flags] }), 2, 10, tables))
  expect(staff(0x100).slice(1)).toEqual(['35 - 53 Damage | Speed 3.00', '(14.7 damage per second)', 'Requires Level 19', 'Equip: Up to 32.'])
  expect(staff(0x500).at(-1)).toBe('Equip: Healing 60, damage 20.')
})

test('what is not worked out is said to be more: a wand, an effect, an unknown stat, a green with no stats', () => {
  expect(texts(statLines(item(3, 26, { 6: 0.6, 46: 1500 }), 2, 19, tables))).toEqual([' | Wand', 'Requires Level 19'])
  expect(statLines(item(3, 26, { 6: 0.6, 46: 1500 }), 2, 19, tables)!.more).toBe(true)
  const cloak = (id: number, kind: number): boolean => statLines(item(id, 16, { 15: [7500], 16: [kind] }), 4, 1, tables)!.more
  expect([cloak(4, 3), cloak(9, 3), cloak(4, 999), cloak(4, -1)]).toEqual([false, true, true, true])
  expect(statLines(item(5, 0, {}), 0, 0, tables)).toBeNull()
})

test('the link of a kind on sale leads back to it, and is one the game may be asked', () => {
  const link = linkOfKey('15212:1200.7')!
  expect(link).toBe('item:15212::::::::::::2:1200:7')
  expect([keyOfLink(15212, link), linkOfKey('5191')]).toEqual(['15212:1200.7', undefined])
  expect([link, 'item:5191', 'item:', 'item:5|h', 'spell:709', 7].map(askable)).toEqual([true, true, false, false, false, false])
})

// Against the player's game, where there is one: what the game's own tooltips say of these (design/tips/check.ts has them all).
const real = gameFolderFrom([process.env.WOW_FOLDER ?? null, registryInstallPath()])
test.skipIf(!real)('the items of the game, in its own words', () => {
  const adb = join(real!, '_forever_', 'Cache', 'ADB', 'enUS', 'DBCache.bin'), files = openClientFiles(real!, sentKeys(real!), 'enUS')
  const made = itemLines(files, gameItemRows(files, existsSync(adb) ? [readFileSync(adb)] : [])!)!
  const of = (id: number): string[] => made.lines[id]!.map((l) => l.filter((_, i) => i % 2 === 0).join(' | '))
  expect(of(5191)).toEqual(['One-Hand | Sword', '30 - 57 Damage | Speed 2.80', '(15.5 damage per second)', 'Requires Level 19', 'Equip: +12 Attack Power.'])
  expect(of(5193)).toEqual(['Back | Cloth', '21 Armor', '+5 Agility', '+3 Stamina', 'Requires Level 19'])
  expect([made.more.includes(5191), made.more.includes(872)]).toEqual([false, true])
  expect(Object.keys(made.lines).length).toBeGreaterThan(5000)
}, 60_000)
