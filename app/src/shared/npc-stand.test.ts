import { expect, test } from 'vitest'
import { NPC_LOOKS } from './npc-looks'
import { NPC_MOST, npcsShown, npcStanding } from './npc-stand'

test('the NPCs of quests and services have a look, and most of them a height', () => {
  const all = Object.values(NPC_LOOKS)
  expect(all.length).toBeGreaterThanOrEqual(3600)
  expect(all.filter((n) => n.length > 4).length).toBeGreaterThan(2700)
  for (const [look, scale, right, left, ...stands] of all) {
    expect(look).toBeGreaterThan(0)
    expect(scale).toBeGreaterThanOrEqual(0.1) // a book is the smallest
    expect(Math.min(right, left)).toBeGreaterThanOrEqual(0)
    for (const s of stands) expect((s.length === 5 || (s.length === 6 && s[5] === 1)) && s.every(Number.isFinite)).toBe(true)
  }
})

test('an NPC stands as high and faces as it does at the place nearest to its pin', () => {
  // Tharynn Bouden, by the road of Goldshire
  expect(npcStanding(66, 0, -9495, 84)).toEqual({ look: 1298, scale: 1, held: [0, 0], height: 56.7, facing: 5.97 })
})

test('the scale is what goes over the size of the look, which the model has already', () => {
  // Cairne Bloodhoof: 1.62 in all, his look is 1.2; Talvash del Kissel: 1.09 and 0.95
  expect([NPC_LOOKS[3057]![1], NPC_LOOKS[6826]![1]]).toEqual([1.35, 1.15])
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

test('an NPC new in Forever has its look; one in the open stands on the ground, one with a roof over it is told', () => {
  // Felflick at Mount Hyjal, half the size of his look
  expect(NPC_LOOKS[263757]!.slice(0, 4)).toEqual([143840, 0.5, 0, 0])
  const fresh = Object.entries(NPC_LOOKS).filter(([id]) => +id >= 200000).map(([, n]) => n)
  expect(fresh.length).toBeGreaterThan(600)
  expect(fresh.filter((n) => n.length === 4).length).toBeGreaterThan(250)
  const [id, [, , , , s]] = Object.entries(NPC_LOOKS).find(([id, n]) => +id >= 200000 && n[4]?.[5] === 1)!
  expect(npcStanding(+id, s![0], s![1], s![2])).toMatchObject({ roof: true })
})

test('the nearest NPCs are drawn, coming in as the camera nears them', () => {
  const camera = { x: 0, y: 0, z: 0 }, at = (x: number) => ({ x, y: 0, z: 0 }), all = [at(400), at(335), at(20), at(350)]
  expect([...npcsShown(all, camera)]).toEqual([[all[2], 1], [all[1], 0.5]])
  const crowd = Array.from({ length: 120 }, (_, i) => at(120 - i)), shown = npcsShown(crowd, camera)
  expect(shown.size).toBe(NPC_MOST)
  expect(shown.has(crowd[119]!) && !shown.has(crowd[0]!)).toBe(true)
})

test('an NPC nobody knows the look of is null', () => {
  expect(npcStanding(999999999, 0, 0, 0)).toBeNull()
})
