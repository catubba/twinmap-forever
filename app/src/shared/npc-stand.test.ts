import { expect, test } from 'vitest'
import { NPC_LOOKS } from './npc-looks'
import { npcStanding } from './npc-stand'

test('most NPCs of quests and services have a look, and nearly all of those a height', () => {
  const all = Object.values(NPC_LOOKS)
  expect(all.length).toBeGreaterThanOrEqual(2900)
  expect(all.filter((n) => n.length > 4).length).toBeGreaterThan(2700)
  for (const [look, scale, right, left, ...stands] of all) {
    expect(look).toBeGreaterThan(0)
    expect(scale).toBeGreaterThan(0.1)
    expect(Math.min(right, left)).toBeGreaterThanOrEqual(0)
    for (const s of stands) expect(s.length === 5 && s.every(Number.isFinite)).toBe(true)
  }
})

test('an NPC stands as high and faces as it does at the place nearest to its pin', () => {
  // Tharynn Bouden, by the road of Goldshire
  expect(npcStanding(66, 0, -9495, 84)).toEqual({ look: 1298, scale: 1, held: [0, 0], height: 56.7, facing: 5.97 })
})

test('away from the places known, or in another world, it stands on the ground and faces south', () => {
  expect(npcStanding(66, 0, -9400, 84)).toEqual({ look: 1298, scale: 1, held: [0, 0], facing: Math.PI })
  expect(npcStanding(66, 1, -9495, 84)?.height).toBeUndefined()
})

test('an NPC nobody knows the look of is null', () => {
  expect(npcStanding(999999999, 0, 0, 0)).toBeNull()
})
