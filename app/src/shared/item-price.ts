// What a merchant asks for an item and gives for it. The row of an item (ItemSparse) has both, but they are the game's
// own only where the row says so (OWN_PRICE): of the others, many of them new on Forever, the game works the price out from
// the item's level, quality, slot and stuff, and what the row has is an old number, or none. Checked on 28 December 2026
// on 477 prices merchants asked in the game: all as here, 17 of them not as the row has them; and what they give on Wowhead.
import { readTable, type Row } from './wdc5'

const [SHIELD_FILE, QUALITY_FILE, ARMOR_FILE, WEAPON_FILE, BASE_FILE, CLASS_FILE] = [1121227, 1121228, 1121229, 1121230, 1121231, 1140189]
const SELL = 22, BUY = 23, PER_BUY = 24, VARIANCE = 25, RANDOM = 26, FLAGS = 27, ITEM_LEVEL = 50, SLOT = 65, QUALITY = 66
const OWN_PRICE = 0x4000 // of the second number of the flags
// The game's inventory types: what is priced as a weapon by the level, the row of ImportPriceWeapon of each, and what is
// priced by its stuff (a robe as a chest).
const AS_WEAPON = [13, 15, 17, 21, 22, 26]
const WEAPON_ROW: Record<number, number> = { 21: 1, 22: 2, 13: 3, 17: 4, 15: 5, 26: 5, 28: 5 }
const WORN = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 16, 20, 23]
const CHEST = 5, SHIELD = 14, ROBE = 20
const WEAPON = 2, ARMOR = 4, COSMETIC = 5 // classes, and the armour that is only a look: that has the price of its row

type Rows = Map<number, Row>
export type PriceTables = Record<'shield' | 'quality' | 'armor' | 'weapon' | 'base', Rows> & { shares: Map<number, number> }

/** The game's tables of prices; null when one is missing or damaged, and every item then keeps the prices of its row. */
export function priceTables(files: { read(id: number, skipHidden?: boolean): Buffer | null; opens(keyName: string): boolean }): PriceTables | null {
  try {
    const read = [SHIELD_FILE, QUALITY_FILE, ARMOR_FILE, WEAPON_FILE, BASE_FILE, CLASS_FILE].map((id) => files.read(id, true))
    if (read.some((b) => !b)) return null
    const [shield, quality, armor, weapon, base, classes] = read.map((b) => readTable(b!, (k) => files.opens(k)).rows)
    const byId = (rows: Row[]): Rows => new Map(rows.map((r) => [r.id, r]))
    // The share of what is asked that a merchant gives, by the item's class: a quarter, a fifth of weapons and armour.
    return { shield: byId(shield!), quality: byId(quality!), armor: byId(armor!), weapon: byId(weapon!), base: byId(base!), shares: new Map(classes!.map((r) => [r.int(1), r.float(2)])) }
  } catch {
    return null
  }
}

/** What the slot and the stuff of an item count for; undefined for what the game does not price by them. */
function partOf(slot: number, sub: number, tables: PriceTables): number | undefined {
  // Cloth and what is of no stuff, leather, mail, plate.
  if (WORN.includes(slot)) return sub > 4 ? 1 : tables.armor.get(slot === ROBE ? CHEST : slot)?.float(Math.max(0, sub - 1))
  if (slot === SHIELD) return tables.shield.get(2)?.float(0)
  return slot in WEAPON_ROW ? tables.weapon.get(WEAPON_ROW[slot]!)?.float(0) : undefined
}

/** In copper: what a merchant gives for one, and asks for a lot (PER_BUY of them). */
export function pricesOf(r: Row, cls: number, sub: number, tables: PriceTables | null): { sell: number; buy: number } {
  const own = { sell: Math.max(0, r.int(SELL)), buy: Math.max(0, r.int(BUY)) }
  if (!tables || r.int(FLAGS, 1) & OWN_PRICE || !(cls === WEAPON || (cls === ARMOR && sub !== COSMETIC))) return own
  const slot = r.int(SLOT), part = partOf(slot, sub, tables)
  const quality = tables.quality.get(r.int(QUALITY) + 1)?.float(0), base = tables.base.get(r.int(ITEM_LEVEL))?.float(AS_WEAPON.includes(slot) ? 2 : 1), share = tables.shares.get(cls)
  if (part === undefined || quality === undefined || base === undefined || share === undefined) return own
  const buy = Math.floor(r.float(VARIANCE) * part * base * quality * r.float(RANDOM))
  return { sell: Math.floor((buy * share) / Math.max(1, r.int(PER_BUY))), buy }
}
