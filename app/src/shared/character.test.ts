import { expect, test } from 'vitest'
import { characterAsked, characterOf, sharing, SHOWS, SLOT } from './character'

test('the model of a character is of its sheet and of the look Blizzard gave; none when how it looks is not known', () => {
  const who = { race: 'Human', sex: 3 }, gear = [[5, 16730, 1], [2, 18404], [1, 16731]]
  expect(characterOf({ who, gear })).toBe('characters/1-1--1_16731.5_16730') // the necklace does not show
  expect(characterOf({ who, gear }, { look: { race: 1, sex: 1, choices: [30, 4] }, at: 0 })).toBe('characters/1-1-4.30-1_16731.5_16730')
  expect(characterAsked(`/buildings/${characterOf({ who, gear })}.bin`)?.items.get(SLOT.head)).toBe(16731)
  expect(characterOf({ who })).toBe('characters/1-1--')
  for (const pieces of [undefined, {}, { who: { race: 'Human' }, gear }, { who: { race: 'Ogre', sex: 2 }, gear }]) expect(characterOf(pieces)).toBe(null)
})

test('near or far, made or not, there is always an arrow or a character', () => {
  for (const shows of SHOWS) for (let yards = 0; yards < 400; yards += 0.5) for (const came of [0, 0.3, 1, 7]) {
    const { character, arrow } = sharing(shows, yards, came)
    expect(character + arrow).toBeGreaterThanOrEqual(1)
    if (!came || shows === 'arrow' || yards >= 350) expect([character, arrow]).toEqual([0, 1])
  }
  expect(sharing('both', 320, 1)).toEqual({ character: 1, arrow: 1 })
  expect(sharing('character', 320, 1)).toEqual({ character: 1, arrow: 0 })
  expect(sharing('character', 335, 1)).toEqual({ character: 0.5, arrow: 0.5 })
})
