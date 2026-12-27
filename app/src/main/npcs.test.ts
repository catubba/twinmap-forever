import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it, test } from 'vitest'
import { frameAt, type PropHead } from '../shared/props'
import { readTable } from '../shared/wdc5'
import { gameFolderFrom, openClientFiles, registryInstallPath } from './client-files'
import { sentKeys } from './keys'
import { lookTables, npcAsked, npcFile, npcMaker } from './npcs'
import { makeModel, packed, piecesOf } from './props'
import { servedFile } from './tiles'

// A model of two parts, a triangle each: part 0 on the first bone, part 401 on the second, both painted with the picture of kind 1.
function model(): { file: Buffer; skin: Buffer } {
  const md = Buffer.alloc(700), skin = Buffer.alloc(400)
  const array = (at: number, count: number, from: number): void => void (md.writeUInt32LE(count, at), md.writeUInt32LE(from, at + 4))
  array(60, 6, 304); array(80, 1, 600); array(112, 1, 616); array(128, 1, 620); array(136, 1, 624)
  for (let v = 0; v < 6; v++) {
    const a = 304 + v * 48
    ;[v % 3, v > 2 ? 1 : 0, v % 3 === 1 ? 1 : 0].forEach((n, i) => md.writeFloatLE(n, a + i * 4))
    md[a + 12] = 255
    md[a + 16] = v > 2 ? 1 : 0
    md.writeFloatLE(1, a + 28)
  }
  md.writeUInt32LE(1, 600)
  const list = (at: number, count: number, from: number): void => void (skin.writeUInt32LE(count, at), skin.writeUInt32LE(from, at + 4))
  list(4, 6, 60); list(12, 6, 80); list(28, 2, 100); list(36, 2, 200)
  for (let i = 0; i < 6; i++) ((skin.writeUInt16LE(i, 60 + i * 2)), skin.writeUInt16LE(i, 80 + i * 2))
  for (const [i, part] of [0, 401].entries()) {
    const s = 100 + i * 48, b = 200 + i * 24
    skin.writeUInt16LE(part, s); skin.writeUInt16LE(i * 3, s + 8); skin.writeUInt16LE(3, s + 10)
    skin.writeUInt16LE(i, b + 4); skin.writeUInt16LE(0xffff, b + 8); skin.writeUInt16LE(0xffff, b + 20)
  }
  const chunk = (tag: string, data: Buffer): Buffer => { const h = Buffer.alloc(8); h.write(tag, 'latin1'); h.writeUInt32LE(data.length, 4); return Buffer.concat([h, data]) }
  const sfid = Buffer.alloc(4); sfid.writeUInt32LE(7)
  return { file: Buffer.concat([chunk('MD21', md), chunk('SFID', sfid)]), skin }
}
const { file, skin } = model(), read = (id: number): Buffer | null => (id === 7 ? skin : null)
const texture = (id: number) => (id === 50 ? { kind: 'dxt1' as const, width: 4, height: 4, levels: 1 } : null)
const ones = [1, 0, 0, 0, 1, 0, 0, 0, 1]

describe('a model dressed as a person', () => {
  it('as its file has it, has every part, and no picture where the game puts its own', () => {
    expect(makeModel(file, read, texture)!.head.pieces.map((p) => [p.points, p.texture, p.kind])).toEqual([[3, 0, 'none'], [3, 0, 'none']])
  })

  it('has the parts shown, with the picture given, and tells of those without one', () => {
    const left: string[] = []
    expect(piecesOf(file, read, texture, { pictures: { 1: 50 }, shown: (part) => part === 401 }).map((p) => p.piece.texture)).toEqual([50])
    expect(piecesOf(file, read, texture, { pictures: {} }, (why) => left.push(why))).toEqual([])
    expect(left).toEqual(['part 0: no picture of kind 1', 'part 401: no picture of kind 1'])
  })

  it('has the parts it has while it stands, whatever another of its moves hides: the trunk of a treant', () => {
    const { file, skin } = model(), md = Buffer.concat([file.subarray(8, 708), Buffer.alloc(300)]), array = (at: number, count: number, from: number): void => void (md.writeUInt32LE(count, at), md.writeUInt32LE(from, at + 4))
    // two moves, 0 (standing) and 1; one weight, with a key in each move or in the second alone: 0, hidden
    array(28, 2, 700); md.writeUInt16LE(1, 764)
    array(88, 1, 830); array(144, 1, 850); array(842, 2, 860); array(868, 1, 880)
    skin.writeUInt16LE(0, 200 + 20)
    const parts = (): number => piecesOf(Buffer.concat([Buffer.from('MD21'), Buffer.from(Uint32Array.of(md.length).buffer), md, file.subarray(708)]), (id) => (id === 7 ? skin : null), texture, { pictures: { 1: 50 } }).length
    expect(parts()).toBe(2)
    array(860, 1, 880)
    expect(parts()).toBe(1)
  })

  it('goes with its bones through a move, then to its place; a ghost shows less', () => {
    const [body, glove] = piecesOf(file, read, texture, { pictures: { 1: 50 }, bones: 'own', opacity: 0.5 }), [hung] = piecesOf(file, read, texture, { pictures: { 1: 50 }, bones: 7, place: [...ones, 0, 0, 1] })
    // a model with bones of its own goes with those of the same names
    expect(piecesOf(file, read, texture, { pictures: { 1: 50 }, bones: [4, 9] })[1]!.skin!.slice(0, 8)).toEqual([9, 4, 4, 4, 255, 0, 0, 0])
    expect([body!.skin!.slice(0, 8), glove!.skin!.slice(0, 8), hung!.skin!.slice(0, 8)]).toEqual([[0, 0, 0, 0, 255, 0, 0, 0], [1, 0, 0, 0, 255, 0, 0, 0], [7, 0, 0, 0, 255, 0, 0, 0]])
    expect(hung!.data.slice(8, 11)).toEqual([-0, 2, -1]) // on its hook, a yard up
    // twice as large; the glove 5 up with its bone, then 6
    const twice = (up: number): number[] => [2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 2 * up], frames = [5, 6].map((up) => [twice(0), twice(up)])
    const { head, body: made } = packed([body!, glove!], false, [{ id: 0, ms: 2000, frames }])
    expect(head).toMatchObject({ low: 0, tall: 12, tree: false, bones: 2, moves: [{ id: 0, ms: 2000, frames: 2 }] })
    expect(body!.piece.opacity).toBe(0.5)
    // the last of the file: the second frame, the glove, its three rows, which take x east, y up, z south (12 is 6 up, twice as large)
    expect([...new Float16Array(made.buffer.slice(made.byteOffset + made.length - 24, made.byteOffset + made.length))].map((n) => n + 0)).toEqual([2, 0, 0, 0, 0, 2, 0, 12, 0, 0, 2, 0])
    // of each piece: 3 points of 32 bytes and their 8 of bones, 3 indices to a multiple of 4; then 2 frames of 2 bones
    const start = 4 + Math.ceil(made.readUInt32LE(0) / 4) * 4
    expect(made.length - start).toBe(2 * (3 * 40 + 8) + 2 * 2 * 24)
  })

  it('is between two frames of a move, which goes round', () => {
    const move = { id: 0, ms: 2000, frames: 4 }
    expect([0, 250, 1750, 2000, 6500].map((at) => frameAt(move, at))).toEqual([[0, 1, 0], [0, 1, 0.5], [3, 0, 0.5], [0, 1, 0], [1, 2, 0]])
  })
})

test('an NPC is asked for by its number, and kept by its look and what it holds', () => {
  expect(npcAsked('/buildings/npcs/240.bin')).toBe(240)
  for (const path of ['/buildings/npcs/x.bin', '/buildings/npcs/../240.bin', '/buildings/240.bin']) expect(npcAsked(path), path).toBeNull()
  expect(servedFile('/b', '/buildings/npcs/240.bin')).toMatch(/buildings[\\/]npcs[\\/]\d+[\\/]1985-3361-0\.bin$/)
  expect(npcFile('/b', 999999)).toBeNull() // nobody knows its look
  expect(servedFile('/b', '/buildings/npcs/999999.bin')).toBeNull()
})

const game = gameFolderFrom([registryInstallPath()])
test.skipIf(!game)('the real game gives a person, one whose bones are in a file of their own, a creature and a ghost', () => {
  const folder = mkdtempSync(join(tmpdir(), 'npcs-')), files = openClientFiles(game!, sentKeys(game!))
  try {
    const make = npcMaker(() => files, folder, () => lookTables((id) => { const b = files.read(id, true); return b && readTable(b, (k) => files.opens(k)) }))
    // Marshal Dughan, Jazzik the goblin, Overlord Mok'Morokk the ogre, the Ancient Equine Spirit
    const heads = [240, 3498, 4500, 14566].map((npc) => {
      expect(make(npc), String(npc)).toBe(true)
      const b = inflateSync(readFileSync(npcFile(folder, npc)!))
      return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as PropHead
    })
    expect(heads.map((h) => Math.round(h.tall * 2) / 2)).toMatchInlineSnapshot(`
      [
        2,
        1.5,
        4,
        3,
      ]
    `)
    for (const h of heads) {
      expect(Math.abs(h.low)).toBeLessThan(0.3)
      expect(h.moves![0]).toMatchObject({ id: 0 })
      expect(h.moves![0]!.frames).toBeGreaterThan(20)
      for (const p of h.pieces) expect(existsSync(join(folder, 'buildings', 'tex', `${p.texture}.json`))).toBe(true)
    }
    expect(heads[3]!.pieces.every((p) => p.opacity < 0.5)).toBe(true)
    expect(make(999999)).toBe(false)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
