// What the game's tooltip says of an item in numbers (its damage, armour and stats), worked out from the player's own game as the
// game does, for an item no character of theirs has had yet (M10-F21): the addon copies the tooltips of the others (tips.ts).
// ItemSparse does not hold "+5 Agility" but which share of the points of its level an item gives to each stat: RandPropPoints has
// the points, by item level, quality and place on the body; a weapon's damage and an armour's points come from tables of theirs.
// The words are the game's own (GlobalStrings), in its language. Checked against tooltips of the game (design/tips/check.ts).
import type { ItemRows } from './items'
import type { TipLine } from './tips'
import { readTable, type Row, type Table } from './wdc5'

const GLOBAL_STRINGS = 1394440, POINTS = 1310245, SUBCLASS = 1261604
const ONE_HAND = 1277743, TWO_HAND = 1277738, EFFECTS = 3177687
const ARMOR_TOTAL = 1283022, ARMOR_QUALITY = 1283021, ARMOR_SHIELD = 1277741, ARMOR_LOCATION = 1284818
// ItemSparse: the spread of a weapon's damage, the shares and kinds of its stats, its time between blows, its flags.
const SPREAD = 6, SHARES = 15, KINDS = 16, FLAGS = 27, DELAY = 46, ITEM_LEVEL = 50, LEVEL = 64, SLOT = 65, QUALITY = 66
const GREEN = '00ff00', WEAPON = 2, ARMOR = 4, SHIELD = 6

// Which column of RandPropPoints counts for a place on the body (the game's inventory type); -1: none.
const COLUMN = [-1, 0, 2, 1, -1, 0, 1, 0, 1, 2, 1, 2, 1, 3, 2, 4, 2, 0, -1, -1, 0, 3, 3, 2, -1, 4, 4, -1, 2]
const PLACES: Record<number, string> = {
  1: 'INVTYPE_HEAD', 2: 'INVTYPE_NECK', 3: 'INVTYPE_SHOULDER', 5: 'INVTYPE_CHEST', 6: 'INVTYPE_WAIST', 7: 'INVTYPE_LEGS', 8: 'INVTYPE_FEET', 9: 'INVTYPE_WRIST', 10: 'INVTYPE_HAND', 11: 'INVTYPE_FINGER', 12: 'INVTYPE_TRINKET',
  13: 'INVTYPE_WEAPON', 14: 'INVTYPE_SHIELD', 15: 'INVTYPE_RANGED', 16: 'INVTYPE_CLOAK', 17: 'INVTYPE_2HWEAPON', 20: 'INVTYPE_ROBE', 21: 'INVTYPE_WEAPONMAINHAND', 22: 'INVTYPE_WEAPONOFFHAND', 23: 'INVTYPE_HOLDABLE', 25: 'INVTYPE_THROWN', 26: 'INVTYPE_RANGEDRIGHT', 28: 'INVTYPE_RELIC',
}
// White lines, "+5 Agility"; then the green ones, "Equip: ...", with how many points make one of what is written (a hit rating of 10
// is 1%). A kind not here is left out, and the item said to have more.
const WHITE: Record<number, string> = { 3: 'ITEM_MOD_AGILITY', 4: 'ITEM_MOD_STRENGTH', 5: 'ITEM_MOD_INTELLECT', 6: 'ITEM_MOD_SPIRIT', 7: 'ITEM_MOD_STAMINA' }
const EQUIP: Record<number, [words: string, per?: number]> = {
  12: ['DEFENSE'], 13: ['DODGE_PCT', 12], 14: ['PARRY_PCT', 15], 15: ['BLOCK_CHANCE', 5], 31: ['HIT_PERCENT', 10], 32: ['CRIT_PERCENT', 14], 38: ['ATTACK_POWER'], 39: ['RANGED_ATTACK_POWER'], 43: ['MANA_REGEN'], 45: ['SPELL_POWER'], 46: ['HEALTH_REGEN'],
  84: ['HOLY_DAMAGE'], 85: ['FIRE_DAMAGE'], 86: ['NATURE_DAMAGE'], 87: ['FROST_DAMAGE'], 88: ['SHADOW_DAMAGE'], 89: ['ARCANE_DAMAGE'],
}
const HEALING = 41, SPELL_DAMAGE = 42, SPELL_POWER = 45
// What part of its table's damage a weapon has: bows, guns and crossbows, thrown ones, and those for casters, that give spell power
// instead. Wands (19) have a table that was not found: no damage is said of them.
const RANGED = [2, 3, 18], THROWN = 16, WAND = 19, CASTER = 1 << 8, HEALER = 1 << 10
const RESIST: Record<number, number> = { 51: 2, 52: 4, 53: 1, 54: 5, 55: 3, 56: 6 } // the kind of stat, and the school of magic
const EXTRA_ARMOR = 50

/** The file of the lines, made beside items.json (tiles-worker.ts). format: a file of another one is made again, and items.json with it (2: the prices of item-price.ts). */
export const ITEM_LINES_FILE = 'item-lines.json'
export const ITEM_LINES_FORMAT = 2
export interface ItemLines {
  format: number
  /** By the item's number, what is worn alone. */
  lines: Record<string, TipLine[]>
  /** The items whose own tooltip says more than their lines here. */
  more: number[]
}

export interface StatTables {
  words: Map<string, string>
  points: Map<number, Row>
  oneHand: Map<number, Row>
  twoHand: Map<number, Row>
  effects: Set<number> // the items with an effect of their own ("Use:", "Chance on hit:"), whose words are not worked out
  armor: { total: Map<number, Row>; quality: Map<number, Row>; shield: Map<number, Row>; location: Map<number, Row> }
  subclass: Map<string, string>
}

type Files = { read(id: number, skipHidden?: boolean): Buffer | null; opens(keyName: string): boolean }

/** The tables the numbers come from; null where the game lacks one. */
export function statTables(files: Files): StatTables | null {
  const read = (id: number, texts: number[] = []): Table | null => {
    const b = files.read(id, true)
    return b && readTable(b, (keyName) => files.opens(keyName), texts)
  }
  const by = (id: number): Map<number, Row> => new Map(read(id)?.rows.map((r) => [r.id, r]) ?? [])
  const words = new Map<string, string>()
  for (const r of read(GLOBAL_STRINGS, [0, 1])?.rows ?? [])
    try {
      words.set(r.text(0), r.text(1))
    } catch {
      // a row cut short
    }
  const subclass = new Map<string, string>()
  for (const r of read(SUBCLASS, [0, 1])?.rows ?? [])
    try {
      subclass.set(`${r.int(3)} ${r.int(4)}`, r.text(0))
    } catch {
      // the same
    }
  const tables: StatTables = {
    words, subclass, points: by(POINTS),
    oneHand: by(ONE_HAND), twoHand: by(TWO_HAND), effects: new Set(read(EFFECTS)?.rows.map((r) => r.parent ?? 0)),
    armor: { total: by(ARMOR_TOTAL), quality: by(ARMOR_QUALITY), shield: by(ARMOR_SHIELD), location: by(ARMOR_LOCATION) },
  }
  return words.size && tables.points.size && tables.oneHand.size && tables.armor.total.size ? tables : null
}

/** A text of the game with its places filled: "%s - %s Damage", "%c%s Agility" (%c the sign), "Requires Level %d". */
const filled = (text: string, ...values: (string | number)[]): string => text.replace(/%(?:\d\$)?(?:\.1f|[csd])/g, () => String(values.shift() ?? '')).replace(/%%/g, '%')

/** An item's lines, as the game's tooltip has them after its name, and whether it has more that is not here (an effect, a stat not
 *  known); null for one that is not worn. cls, sub: of the table Item. */
export function statLines(r: Row, cls: number, sub: number, tables: StatTables): { lines: TipLine[]; more: boolean } | null {
  const slot = r.int(SLOT), level = r.int(ITEM_LEVEL), quality = r.int(QUALITY), word = (key: string): string => tables.words.get(key) ?? ''
  if (!PLACES[slot] || (cls !== WEAPON && cls !== ARMOR)) return null
  const lines: TipLine[] = [], stats = new Map<number, number>()
  let more = tables.effects.has(r.id)
  const kind = sub === 0 && cls === ARMOR ? '' : (tables.subclass.get(`${cls} ${sub}`) ?? '')
  lines.push(kind ? [word(PLACES[slot]!), '', kind, ''] : [word(PLACES[slot]!), ''])
  const pointsOf = (column: number): number => tables.points.get(level)?.float(quality >= 4 ? 4 : quality === 3 ? 5 : 6, column) ?? 0
  const column = COLUMN[slot] ?? -1, points = column < 0 ? 0 : pointsOf(column)
  let extra = 0
  for (let k = 0; k < 10; k++) {
    const of = r.int(KINDS, k), n = Math.round((points * r.int(SHARES, k)) / 10000)
    if (of < 0 || !n) continue
    if (of === EXTRA_ARMOR) extra += n
    else stats.set(of, (stats.get(of) ?? 0) + n)
  }
  if (cls === WEAPON && r.int(DELAY) > 0) {
    if (sub === WAND) more = true
    else {
      const one = slot === 13 || slot === 21 || slot === 22, flags = r.int(FLAGS, 4), caster = (one || slot === 17) && (flags & CASTER) !== 0
      const part = RANGED.includes(sub) ? 0.6 : sub === THROWN ? 0.6925 : caster ? (one ? 2 / 3 : 0.7425) : 1
      const seconds = r.int(DELAY) / 1000, all = (tables[one ? 'oneHand' : 'twoHand'].get(level)?.float(1, quality) ?? 0) * part * seconds, spread = r.float(SPREAD) / 2
      if (all > 0) {
        const low = Math.floor(all * (1 - spread)), high = Math.round(all * (1 + spread))
        lines.push([filled(word('DAMAGE_TEMPLATE'), low, high), '', `${word('SPEED')} ${seconds.toFixed(2)}`, ''], [filled(word('DPS_TEMPLATE'), ((low + high) / 2 / seconds).toFixed(1)), ''])
      }
      // A caster's weapon gives twice the points of its level as spell power, unless it gives the power of one school.
      if (caster && ![84, 85, 86, 87, 88, 89].some((s) => stats.has(s))) {
        const p = pointsOf(0)
        if (flags & HEALER) for (const [of, times] of [[HEALING, 3.75], [SPELL_DAMAGE, 1.25]] as const) stats.set(of, (stats.get(of) ?? 0) + Math.round(p * times))
        else stats.set(SPELL_POWER, (stats.get(SPELL_POWER) ?? 0) + Math.round(p * 2))
      }
    }
  }
  if (cls === ARMOR) {
    let armor = 0
    if (sub === SHIELD) armor = tables.armor.shield.get(level)?.float(0, quality) ?? 0
    else if (sub >= 1 && sub <= 4) armor = (tables.armor.total.get(level)?.float(sub) ?? 0) * (tables.armor.quality.get(level)?.float(0, quality) ?? 0) * (tables.armor.location.get(slot === 20 ? 5 : slot)?.float(sub - 1) ?? 0)
    const whole = Math.round(armor) + extra
    if (whole > 0) lines.push([filled(word('ARMOR_TEMPLATE'), whole), ''])
  }
  const green: TipLine[] = [], healing = stats.get(HEALING) ?? 0, magic = stats.get(SPELL_DAMAGE) ?? 0
  if (healing > 0 && magic > 0) green.push([filled(word('TOOLTIP_ITEM_STAT_SPELL_HEALING_INCREASE_DAMAGE_INCREASE'), healing, magic), GREEN])
  else for (const [n, name] of [[healing, 'SPELL_HEALING'], [magic, 'SPELL_DAMAGE']] as const) if (n > 0) green.push([filled(word(`TOOLTIP_ITEM_STAT_${name}_INCREASE`), n), GREEN])
  for (const [of, n] of stats) {
    const sign = n < 0 ? '-' : '+', equip = EQUIP[of]
    if (WHITE[of]) lines.push([filled(word(WHITE[of]!), sign, Math.abs(n)), ''])
    else if (RESIST[of]) lines.push([filled(word('ITEM_RESIST_SINGLE'), sign, Math.abs(n), word(`SPELL_SCHOOL${RESIST[of]}_CAP`)), ''])
    else if (equip && n > 0) green.push([filled(word(`TOOLTIP_ITEM_STAT_${equip[0]}_INCREASE`), equip[1] ? (n / equip[1]).toFixed(1) : n), GREEN])
    else if (of !== HEALING && of !== SPELL_DAMAGE) more = true
  }
  // One of green or better quality with nothing to give: its stats are of its suffix ("of the Bear"), or somewhere not known.
  if (!stats.size && !extra && quality >= 2) more = true
  if (r.int(LEVEL) > 1) lines.push([filled(word('ITEM_MIN_LEVEL'), r.int(LEVEL)), ''])
  return { lines: [...lines, ...green], more }
}

/** The lines of every item of the game; null without the tables. */
export function itemLines(files: Files, { rows, kind }: ItemRows): ItemLines | null {
  const tables = statTables(files)
  if (!tables) return null
  const out: ItemLines = { format: ITEM_LINES_FORMAT, lines: {}, more: [] }
  for (const [id, r] of rows)
    try {
      const got = statLines(r, ...(kind.get(id) ?? ([-1, 0] as const)), tables)
      if (got) out.lines[id] = got.lines
      if (got?.more ?? tables.effects.has(id)) out.more.push(id)
    } catch {
      // A row cut short: the item goes without its lines.
    }
  return out
}
