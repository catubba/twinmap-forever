import { expect, test } from 'vitest'
import { NPC_LOOKS } from './npc-looks'
import { NPC_MOST, npcsShown, npcStanding } from './npc-stand'

test('most NPCs of quests and services have a look, and nearly all of those a height', () => {
  const all = Object.values(NPC_LOOKS)
  expect(all.length).toBeGreaterThanOrEqual(2900)
  expect(all.filter((n) => n.length > 4).length).toBeGreaterThan(2700)
  for (const [look, scale, right, left, ...stands] of all) {
    expect(look).toBeGreaterThan(0)
    expect(scale).toBeGreaterThan(0.1)
    expect(Math.min(right, left)).toBeGreaterThanOrEqual(0)
    for (const s of stands) expect((s.length === 5 || (s.length === 6 && s[5] === 1)) && s.every(Number.isFinite)).toBe(true)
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

test('who is under a roof is told, who is in the open or in Ironforge is not', () => {
  // Innkeeper Farley in the inn of Goldshire; Bailey Stonemantle in the bank of Ironforge, which the 3D view draws open
  const at = (npc: number) => { const [, , , , s] = NPC_LOOKS[npc]!; return npcStanding(npc, s![0], s![1], s![2])! }
  expect(at(295).roof).toBe(true)
  expect(at(2461).roof).toBeUndefined()
  expect(at(66).roof).toBeUndefined()
})

test('the nearest NPCs are drawn, coming in as the camera nears them', () => {
  const camera = { x: 0, y: 0, z: 0 }, at = (x: number) => ({ x, y: 0, z: 0 }), all = [at(120), at(95), at(20), at(100)]
  expect([...npcsShown(all, camera)]).toEqual([[all[2], 1], [all[1], 0.5]])
  const crowd = Array.from({ length: 75 }, (_, i) => at(75 - i)), shown = npcsShown(crowd, camera)
  expect(shown.size).toBe(NPC_MOST)
  expect(shown.has(crowd[74]!) && !shown.has(crowd[0]!)).toBe(true)
})

test('an NPC nobody knows the look of is null', () => {
  expect(npcStanding(999999999, 0, 0, 0)).toBeNull()
})
