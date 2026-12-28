import { expect, test } from 'vitest'
import { worldOfUnits } from './geo'
import type { GameMap } from './maps'
import { exitsOf, ZONE_EXITS } from './zone-exits'

const zone = (id: number, name: string, continent: number): GameMap => ({ id, name, parent: 0, level: 'zone', continent, rect: null, area: 0 }) as unknown as GameMap

test('the exits of a continent stand where they are, named after both zones in the language of the game', () => {
  const maps = [zone(1429, 'Wald von Elwynn', 0), zone(1436, 'Westfall', 0), zone(1411, 'Durotar', 1), zone(1454, 'Orgrimmar', 1)]
  const found = exitsOf(maps, 0)
  expect(found.map((e) => e.name)).toEqual(['Wald von Elwynn / Westfall'])
  const [, north, west] = ZONE_EXITS.find(([ids]) => ids.join() === '1429,1436')!, at = worldOfUnits(found[0]!)
  expect(at[0]).toBeCloseTo(north)
  expect(at[1]).toBeCloseTo(west)
  expect(exitsOf(maps, 1).map((e) => e.name)).toEqual(['Durotar / Orgrimmar'])
})

test('no two signs stand on one another, and each is between zones that differ', () => {
  for (const [i, [ids, north, west]] of ZONE_EXITS.entries()) {
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThan(1)
    expect(ZONE_EXITS.findIndex(([others, n, w]) => others[0] === ids[0] && Math.hypot(n - north, w - west) < 60)).toBe(i)
  }
})
