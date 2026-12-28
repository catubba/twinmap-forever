import { expect, test } from 'vitest'
import { pricesOf, type PriceTables } from './item-price'
import type { Row } from './wdc5'

const row = (id: number, cells: Record<number, number | number[]>): Row => {
  const at = (field: number, i = 0): number => [cells[field] ?? 0].flat()[i] ?? 0
  return { id, parent: undefined, int: at, float: at, text: () => '' }
}
const rows = (all: Record<number, number[]>): Map<number, Row> => new Map(Object.entries(all).map(([id, cells]) => [Number(id), row(Number(id), { ...cells })]))
// A few rows of the game's tables, 28 December 2026.
const TABLES: PriceTables = {
  shield: rows({ 1: [1.3], 2: [1.6] }), quality: rows({ 3: [1.25], 4: [1.5], 5: [2] }), weapon: rows({ 1: [1], 4: [1.25] }),
  armor: rows({ 5: [1, 1.25, 1.5, 1.75], 10: [0.5, 0.63, 0.75, 0.88] }), base: rows({ 55: [55, 50509, 126272], 63: [63, 76777, 191942] }), shares: new Map([[0, 0.25], [2, 0.2], [4, 0.2]]),
}
const item = (sell: number, buy: number, per: number, random: number, flags: number, level: number, slot: number, quality: number): Row => row(1, { 22: sell, 23: buy, 24: per, 25: 1, 26: random, 27: [0, flags], 50: level, 65: slot, 66: quality })

test('an item whose row does not say its price is its own is priced from its level, quality, slot and stuff', () => {
  // Theramore Handwraps, cloth: the merchant asked 52499, the row says 39374. Guerrilla's Jagged Mace: 288690.
  expect(pricesOf(item(7874, 39374, 1, 1.0394, 0x2004, 55, 10, 4), 4, 1, TABLES)).toEqual({ buy: 52499, sell: 10499 })
  expect(pricesOf(item(0, 0, 1, 1.0027, 0x2004, 63, 21, 3), 2, 4, TABLES)).toEqual({ buy: 288690, sell: 57738 })
  // A robe counts as a chest, plate more than cloth, a shield by a table of its own.
  expect(pricesOf(item(0, 0, 1, 1, 0, 55, 20, 3), 4, 1, TABLES).buy).toBe(Math.floor(50509 * 1.5))
  expect(pricesOf(item(0, 0, 1, 1, 0, 55, 5, 3), 4, 4, TABLES).buy).toBe(Math.floor(50509 * 1.75 * 1.5))
  expect(pricesOf(item(0, 0, 1, 1, 0, 55, 14, 3), 4, 6, TABLES).buy).toBe(Math.floor(50509 * 1.6 * 1.5))
})

test('the price of the row holds where it is its own, for what is not worn, for a look alone and without the tables', () => {
  const own = { sell: 100, buy: 500 }
  expect(pricesOf(item(100, 500, 1, 1, 0x6004, 55, 10, 4), 4, 1, TABLES)).toEqual(own)
  expect(pricesOf(item(100, 500, 5, 1, 0, 55, 0, 1), 0, 8, TABLES)).toEqual(own)
  expect(pricesOf(item(100, 500, 1, 1, 0, 55, 10, 4), 4, 5, TABLES)).toEqual(own)
  expect(pricesOf(item(100, 500, 1, 1, 0, 55, 10, 4), 4, 1, null)).toEqual(own)
  expect(pricesOf(item(100, 500, 1, 1, 0, 999, 10, 4), 4, 1, TABLES), 'a level the table has not').toEqual(own)
})
