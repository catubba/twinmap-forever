import { expect, test } from 'vitest'
import { characterAsked, characterPath } from './character'
import { LOOK_KEPT, lookFrom, looksFrom, playerLook, type KeptLook } from './player-look'

const LOOK = { race: 7, sex: 0 as const, choices: [1177, 1213] }, NOW = 1_800_000_000_000, KEPT: KeptLook = { look: LOOK, at: NOW }

test('a look is taken only whole, and with nothing else of what came', () => {
  expect(lookFrom({ ...LOOK, name: 'Castor' })).toEqual(LOOK)
  for (const bad of [null, [], 'x', {}, { ...LOOK, race: 0 }, { ...LOOK, sex: 2 }, { ...LOOK, choices: 'x' }, { ...LOOK, choices: [1, null] }, { ...LOOK, choices: Array(101).fill(1) }]) expect(lookFrom(bad)).toBeNull()
})

test('a look is kept 30 days and no more, and one from the future not at all', () => {
  const read = { a: KEPT, b: { look: LOOK, at: 'x' }, c: { look: null, at: NOW }, d: 7 }
  expect(looksFrom(read, NOW + LOOK_KEPT - 1)).toEqual({ a: KEPT })
  expect(looksFrom(read, NOW + LOOK_KEPT)).toEqual({})
  expect(looksFrom(read, NOW - 2 * 24 * 3_600_000)).toEqual({})
  expect(looksFrom(null, NOW)).toEqual({})
})

test('every race a player has gets a starting face for each sex', () => {
  for (const race of ['Human', 'Orc', 'Dwarf', 'NightElf', 'Scourge', 'Tauren', 'Gnome', 'Troll', 'Skyborne']) for (const sex of [2, 3]) {
    const look = playerLook({ race, sex })
    expect(look, race).toEqual({ race: expect.any(Number), sex: sex - 2, choices: [] })
    expect(characterAsked(`/buildings/${characterPath(look!, [])}.bin`)).toEqual({ ...look, items: new Map() })
  }
})

test("Blizzard's look is drawn while race and sex are still those the game tells", () => {
  expect(playerLook({ race: 'Gnome', sex: 2 }, KEPT)).toBe(LOOK)
  expect(playerLook({ race: 'Gnome', sex: 3 }, KEPT)).toEqual(playerLook({ race: 'Gnome', sex: 3 })) // changed since
  expect(playerLook({ race: 'Orc', sex: 2 }, KEPT)).toEqual(playerLook({ race: 'Orc', sex: 2 }))
  expect(playerLook({ race: 'Gnome' }, KEPT)).toBe(LOOK) // an addon from before does not tell the sex
  expect(playerLook({ race: 'Skyborne', sex: 2 }, { look: { ...LOOK, race: 96 }, at: NOW })?.race).toBe(96)
  expect(playerLook({ race: 'Gnome' })).toBeNull()
  expect(playerLook({ race: 'Vulpera', sex: 2 })).toBeNull()
  expect(playerLook(undefined)).toBeNull()
})
