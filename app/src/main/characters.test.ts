import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it, test } from 'vitest'
import { decodeDxtCutout } from '../shared/blp'
import { characterAsked, characterPath, pathOf, type Character } from '../shared/character'
import type { PropHead } from '../shared/props'
import { readTable } from '../shared/wdc5'
import { bodyFile, characterFile, characterMaker, lay, playerTables } from './characters'
import { gameFolderFrom, openClientFiles, registryInstallPath } from './client-files'
import { dxt1Levels } from './dxt'
import { sentKeys } from './keys'
import { faceBones, lookTables, npcFile, npcMaker } from './npcs'
import { servedFile } from './tiles'

const dot = (...rgba: number[]) => ({ width: 1, height: 1, rgba: Uint8Array.from(rgba) })

describe('the picture of a body', () => {
  it('has each layer in its box alone, by its transparency', () => {
    const canvas = new Uint8Array(4 * 4 * 4).fill(100)
    lay(canvas, 4, dot(200, 0, 0, 255), [2, 0, 2, 2])
    expect([[...canvas.slice(8, 12)], canvas[0], canvas[2 * 16 + 8]]).toEqual([[200, 0, 0, 255], 100, 100])
    lay(canvas, 4, dot(0, 0, 0, 0), [0, 0, 4, 4])
    expect(canvas[8]).toBe(200)
    lay(canvas, 4, dot(0, 0, 0, 51), [0, 0, 4, 4])
    expect(canvas[8]).toBe(160)
  })

  it('is mixed as the game says: copied, multiplied, overlaid, screened', () => {
    const mixed = (blend: number, alpha = 255): number[] => {
      const canvas = Uint8Array.from([51, 204, 0, 255])
      lay(canvas, 1, dot(102, 102, 102, alpha), [0, 0, 1, 1], blend)
      return [...canvas.slice(0, 3)]
    }
    expect(mixed(1, 0)).toEqual([102, 102, 102]) // whatever its transparency
    expect(mixed(15, 0)).toEqual([51, 204, 0])
    expect(mixed(4)).toEqual([20, 82, 0])
    expect(mixed(6)).toEqual([41, 194, 0])
    expect(mixed(7)).toEqual([133, 224, 102])
  })

  it('is packed as DXT1 near to what it was, down to one pixel', () => {
    const size = 16, rgba = Uint8Array.from({ length: size * size * 4 }, (_, i) => (i % 4 === 3 ? 255 : 40 + ((i >> 2) % size) * 8 + (i % 4) * 20)), { bytes, levels } = dxt1Levels(rgba, size, size)
    expect([levels, bytes.readUInt32LE(0), bytes.readUInt32LE(4), bytes.readUInt32LE(12)]).toEqual([5, 5, 16, 128])
    const back = decodeDxtCutout(bytes.subarray(16, 16 + 128), size, size, 0, false)
    expect(Math.max(...rgba.map((n, i) => Math.abs(n - back[i]!)))).toBeLessThan(12)
    expect(dxt1Levels(new Uint8Array(4 * 2 * 4).fill(255), 4, 2).levels).toBe(3)
  })
})

describe('a character asked for', () => {
  const look = { race: 7, sex: 0 as const, choices: [1188, 1177] }

  it('is told by its look and what shows of what it wears', () => {
    const path = characterPath(look, [[16, 15109], [2, 12039], [1, 7050, 30, 30, 'x'], [5, 0], 'no'])
    expect(path).toBe('characters/7-0-1177.1188-1_7050.16_15109')
    expect(characterAsked(`/buildings/${path}.bin`)).toEqual({ race: 7, sex: 0, choices: [1177, 1188], items: new Map([[1, 7050], [16, 15109]]) })
    expect(characterAsked(`/buildings/${characterPath({ race: 95, sex: 1, choices: [] }, undefined)}.bin`)).toEqual({ race: 95, sex: 1, choices: [], items: new Map() })
    // a look of the wardrobe in place of an item, a mount, a form
    const rides: Character = { ...look, choices: [1177, 1188], items: new Map([[1, -158758], [16, 15109]]), mount: 2404 }, cat: Character = { race: 0, sex: 0, choices: [], items: new Map(), form: { look: 892, file: 123682 } }
    expect(pathOf(rides)).toBe('characters/7-0-1177.1188-1_a158758.16_15109-2404')
    for (const who of [rides, cat]) expect(characterAsked(`/buildings/${pathOf(who)}.bin`)).toEqual(who)
    for (const no of ['/buildings/characters/form-892.bin', '/buildings/characters/7-0---.bin', '/buildings/characters/7-2--.bin', '/buildings/characters/../7-0--.bin', '/buildings/characters/7-0-1.bin', '/characters/7-0--.bin']) expect(characterAsked(no), no).toBeNull()
  })

  it('has a file of its own for each, and the picture of its body beside it', () => {
    const file = (gear: unknown): string => servedFile('/b', `/buildings/${characterPath(look, gear)}.bin`)!
    expect(file([[1, 7050]])).toMatch(/npcs[\\/]\d+[\\/]characters[\\/][1-9]\d{8}\.bin$/)
    expect(file([[1, 7050]])).toBe(file([[11, 2043], [1, 7050]])) // a ring does not show
    expect(file([[1, 7050]])).not.toBe(file([]))
    expect(servedFile('/b', '/buildings/tex/123456789.bin')).toMatch(/characters[\\/]123456789\.tex$/)
    expect(servedFile('/b', '/buildings/tex/99999999.bin')).toMatch(/tex[\\/]99999999\.bin$/)
    expect(bodyFile('/b', 5)).toBeNull()
  })
})

test('a face moves some bones, and two together both', () => {
  const chunk = (tag: string, data: Buffer): Buffer => { const h = Buffer.alloc(8); h.write(tag, 'latin1'); h.writeUInt32LE(data.length, 4); return Buffer.concat([h, data]) }
  const face = (bone: number, up: number): Buffer => Buffer.concat([Buffer.alloc(4), chunk('BIDA', Buffer.from(new Uint16Array([bone]).buffer)), chunk('BOMT', Buffer.from(new Float32Array([2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, up, 1]).buffer))])
  const moved = faceBones(face(3, 5))
  expect([...moved]).toEqual([[3, [2, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 5]]])
  expect(faceBones(face(3, 1), moved).get(3)).toEqual([4, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 6])
  expect(faceBones(Buffer.alloc(4)).size).toBe(0)
})

const game = gameFolderFrom([registryInstallPath()])
test.skipIf(!game)('the real game gives characters of its peoples, dressed or not, and keeps the last ones', () => {
  const folder = mkdtempSync(join(tmpdir(), 'characters-')), files = openClientFiles(game!, sentKeys(game!)), table = (id: number) => { const b = files.read(id, true); return b && readTable(b, (k) => files.opens(k)) }
  try {
    const looks = lookTables(table), players = playerTables(table), make = characterMaker(() => files, folder, () => looks, () => players)
    const read = (who: Character): PropHead => {
      expect(make(who), pathOf(who)).toBe(true)
      const b = inflateSync(readFileSync(characterFile(folder, who)))
      return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as PropHead
    }
    const bare = (race: number, sex: 0 | 1): Character => ({ race, sex, choices: [], items: new Map() })
    // a robe, a helm, shoulders, a cloak and a staff on a skyborne woman, whose brows are in a model of their own
    const dressed: Character = { ...bare(95, 1), items: new Map([[1, 16686], [3, 16689], [5, 16688], [15, 13386], [16, 13161]]) }
    const naked = read(bare(95, 1)), robed = read(dressed)
    expect(robed.pieces.length).toBeGreaterThan(naked.pieces.length)
    for (const head of [naked, robed]) {
      expect(Math.abs(head.low)).toBeLessThan(0.1)
      expect(head.moves![0]).toMatchObject({ id: 0 })
      // its own body among its pictures, there to be asked for
      const body = head.pieces.find((p) => bodyFile(folder, p.texture))!
      expect([body.kind, existsSync(servedFile(folder, `/buildings/tex/${body.texture}.bin`)!)]).toEqual(['dxt1', true])
    }
    for (const [race, sex] of [[1, 0], [6, 1], [8, 0]] as const) expect(read(bare(race, sex)).tall, String(race)).toBeGreaterThan(1.5)
    // all it does on the map, standing first; and the same from what the wardrobe says it is seen in
    const moves = robed.moves!
    expect(moves.map((m) => m.id)).toEqual([0, 4, 5, 13, 41, 42])
    expect([moves[0]!.speed, moves[1]!.speed, moves[2]!.speed]).toEqual([undefined, 2.5, 7])
    const seen = [...looks.shown].find(([, [item, look]]) => item === 16688 && look === looks.held.get(16688))![0]
    expect(read({ ...dressed, items: new Map([...dressed.items, [5, -seen]]) })).toMatchObject({ tall: robed.tall, bones: robed.bones })
    // on a horse: taller, with the horse's gallop; in a form, that creature alone, and only the one the game shows
    const rides = read({ ...dressed, mount: 2404 }), cat: Character = { race: 0, sex: 0, choices: [], items: new Map(), form: { look: 892, file: 123682 } }
    expect(rides.tall).toBeGreaterThan(robed.tall + 0.8)
    expect(rides.moves!.map((m) => [m.id, m.ms])).toEqual([[0, 4000], [4, 800], [5, 800], [13, 800], [41, 2667], [42, 1333]])
    expect(read(cat).tall).toBeLessThan(1.6)
    expect([make({ ...cat, form: { look: 892, file: 5 } }), make({ ...dressed, mount: 143889 }), make({ ...dressed, mount: 999999999 })]).toEqual([false, false, false])
    // nine made, eight kept, each with its picture but the form; and the NPCs beside them stay
    read(bare(2, 0))
    const kept = readdirSync(join(characterFile(folder, dressed), '..')).map((f) => f.split('.')[1])
    expect([kept.filter((f) => f === 'bin').length, kept.filter((f) => f === 'tex').length]).toEqual([8, 7])
    expect(npcMaker(() => files, folder, () => looks)(240) && existsSync(npcFile(folder, 240)!) && existsSync(characterFile(folder, bare(8, 0)))).toBe(true)
    expect(make(bare(999, 0))).toBe(false)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}, 30_000)
