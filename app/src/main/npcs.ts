// The NPCs of quests and services as they look in the game, for the 3D view (M36-F4; the prototype and its measures:
// design/ROADMAP.md, M36-F1): each made from the player's own game files the first time the view asks for it.
//
// What the game has: a look (a row of CreatureDisplayInfo) is a model and its pictures. For a creature that is all. A
// person is the model of its people with every hair, sleeve and boot in it as parts (geosets), of which its look says
// those to draw: what was chosen of the face and hair (Chr... tables) and what is worn (ItemDisplayInfo). Skin and
// clothes are painted on one picture, made for that look; hair, eyes, jewels and the cloak have their own. The helm, the
// shoulders and what is held are models of their own, hung on the bones.
//
// What is kept: the NPC at rest, its points put once and for all where the first moment of its standing animation has
// them, as one still model in the same file as a tree (props.ts, PropHead), its feet at the origin, facing north. Its
// flames and glows (particles) are left out.
//   buildings/npcs/<format>/<look>-<right>-<left>.bin    an NPC, deflated; .none where there is nothing to draw
//   buildings/tex/                                      its pictures, shared with the buildings (buildings.ts)
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { NPC_LOOKS } from '../shared/npc-looks'
import type { Row, Table } from '../shared/wdc5'
import { BUILDINGS_FOLDER, textureKeeper, type Texture } from './buildings'
import type { ClientFiles } from './client-files'
import { chunks, inBuilding, mul, packed, piecesOf, type M, type MadePiece } from './props'
import { keep } from './tiles'

/** Another number when the models are made otherwise: those of the others are thrown away. */
const FORMAT = 1
const folderOf = (base: string): string => join(base, BUILDINGS_FOLDER, 'npcs')

/** Where the model of an NPC is kept, by its number; null for one whose look nobody knows. */
export function npcFile(base: string, npc: number): string | null {
  const known = NPC_LOOKS[npc]
  return known ? join(folderOf(base), String(FORMAT), `${known[0]}-${known[2]}-${known[3]}.bin`) : null
}

/** The number of the NPC whose model a path asks for, or null: "/buildings/npcs/240.bin". */
export const npcAsked = (path: string): number | null => {
  const m = /^\/buildings\/npcs\/(\d{1,7})\.bin$/.exec(path)
  return m ? Number(m[1]) : null
}

const SHIELD = 14 // where an item is worn, in Item

/** What the tables of the game say of looks. */
export type Looks = ReturnType<typeof lookTables>

/**
 * Reads the tables that tell looks: about half a second. The columns carry no names: found by reading the real ones
 * (build 1.60.1.71619, design/npc-models/). read: a table by its file.
 */
export function lookTables(read: (file: number) => Table | null) {
  const rows = (file: number): Row[] => read(file)?.rows ?? []
  const byId = (file: number): Map<number, Row> => new Map(rows(file).map((r) => [r.id, r]))
  // Of the long tables the numbers alone, by a key: their rows, half a million, would take 200 MB.
  const by = <T>(file: number, key: (r: Row) => number | undefined, take: (r: Row) => T): Map<number, T[]> => {
    const out = new Map<number, T[]>()
    for (const r of rows(file)) {
      const k = key(r) ?? 0, list = out.get(k)
      if (list) list.push(take(r))
      else out.set(k, [take(r)])
    }
    return out
  }
  const one = <T>(file: number, take: (r: Row) => T): Map<number, T> => new Map(rows(file).map((r) => [r.id, take(r)]))
  // which kind of picture of the model (as its file numbers them) each thing chosen is painted on, by the people's layout
  const layoutOf = new Map(rows(3384313).map((r) => [r.id, r.int(5)])) // ChrModel
  const layouts = new Map(rows(3490304).map((r) => [r.int(0) * 2 + r.int(2), layoutOf.get(r.int(1)) ?? 0])) // ChrRaceXChrModel, by people and sex
  const kinds = new Map(rows(3548976).map((r) => [(r.parent ?? 0) * 1000 + r.int(7), r.int(0)])) // ChrModelTextureLayer
  // what an item held looks like: its first look (ItemModifiedAppearance), and that one's row of ItemDisplayInfo (ItemAppearance)
  const appearance = one(982462, (r) => r.int(1)), held = new Map<number, number>(), order = new Map<number, number>()
  for (const r of rows(982457)) {
    const item = r.int(1), at = r.int(2)
    if (at >= (order.get(item) ?? Infinity)) continue
    order.set(item, at)
    held.set(item, appearance.get(r.int(3)) ?? 0)
  }
  return {
    look: byId(1108759), // CreatureDisplayInfo
    model: byId(1365368), // CreatureModelData
    person: byId(1264997), // CreatureDisplayInfoExtra
    worn: by(1340661, (r) => r.parent, (r): [place: number, item: number] => [r.int(1), r.int(0)]), // NPCModelItemSlotDisplayInfo, by person
    chosen: by(3692043, (r) => r.parent, (r) => r.int(1)), // CreatureDisplayInfoOption, by person: its choices
    elements: by(3512765, (r) => r.int(0), (r): [and: number, part: number, paint: number] => [r.int(1), r.int(2), r.int(4)]), // ChrCustomizationElement, by choice
    part: one(3456171, (r): [group: number, part: number] => [r.int(0), r.int(1)]), // ChrCustomizationGeoset
    painted: one(3459652, (r): [target: number, material: number] => [r.int(0), r.int(1)]), // ChrCustomizationMaterial
    pictures: by(982459, (r) => r.int(2), (r) => r.id), // TextureFileData, by material
    pictureFor: one(1278239, (r) => r.int(0)), // ComponentTextureFileData: for which sex
    itemLook: byId(1266429), // ItemDisplayInfo
    models: by(1337833, (r) => r.int(4), (r) => r.id), // ModelFileData, by resource
    modelFor: one(1349053, (r): [sex: number, people: number, side: number] => [r.int(0), r.int(2), r.int(3)]), // ComponentModelFileData
    helm: by(2821752, (r) => r.parent, (r): [people: number, group: number] => [r.int(0), r.int(1)]), // HelmetGeosetData, by helm: the parts it hides
    held,
    shields: new Set(rows(841626).filter((r) => r.int(3) === SHIELD).map((r) => r.id)), // Item
    kindOf: (people: number, sex: number, target: number): number => kinds.get((layouts.get(people * 2 + sex) ?? 0) * 1000 + target) ?? 0,
  }
}

// Where the hooks of a model are, by the number the game gives them.
const HOOK = { forearm: 0, right: 1, left: 2, rightShoulder: 5, leftShoulder: 6, head: 11 }
const STANDING = 0, FIST = 15 // two animations: at rest, and the fingers closed on what is held
const ONE: M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
const shift = (x: number, y: number, z: number): M => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]

function chunksOf(b: Buffer): Record<string, Buffer | undefined> {
  const out: Record<string, Buffer | undefined> = {}
  for (const c of chunks(b)) out[c.tag] = c.data
  return out
}

/** The bones of a model at rest and its hooks: in the model's own file, or in a file of bones (.skel) it names, or in that one's parent. */
function skeleton(f: Buffer, read: (id: number) => Buffer | null, holds: [right: boolean, left: boolean]): { bones: M[]; hook: (id: number) => M | null } | null {
  const model = chunksOf(f), md = model.MD21
  if (!md) return null
  let bones = md, moves = md, hooks = md, atBones = 44, atMoves = 28, atHooks = 240
  if (model.SKID) {
    const own = read(model.SKID.readUInt32LE(0)), first = own && chunksOf(own), up = first?.SKPD?.readUInt32LE(8), parent = up ? read(up) : null
    const s = parent ? chunksOf(parent) : first
    if (!s?.SKB1 || !s.SKS1) return null
    ;((bones = s.SKB1), (moves = s.SKS1), (hooks = s.SKA1 ?? Buffer.alloc(8)))
    ;((atBones = 0), (atMoves = 8), (atHooks = 0))
  }
  const sequences = moves.readUInt32LE(atMoves), os = moves.readUInt32LE(atMoves + 4)
  const sequence = (id: number): number => {
    for (let i = 0; i < sequences; i++) if (moves.readUInt16LE(os + i * 64) === id && moves.readUInt16LE(os + i * 64 + 2) === 0) return i
    return -1
  }
  const standing = sequence(STANDING), fist = sequence(FIST)
  // Where the first key of a track is, in an animation; null for none, and for one in a file of its own (.anim: no look has its rest there).
  const first = (track: number, move: number, size: number): number | null => {
    const always = bones.readUInt16LE(track + 2) !== 0xffff, k = always ? 0 : move
    if (k < 0 || k >= bones.readUInt32LE(track + 12) || (!always && !(moves.readUInt32LE(os + k * 64 + 12) & 0x20))) return null
    const list = bones.readUInt32LE(track + 16) + k * 8, at = bones.readUInt32LE(list + 4)
    return bones.readUInt32LE(list) && at + size <= bones.length ? at : null
  }
  const f32 = (at: number): number => bones.readFloatLE(at)
  const turned = (at: number): number => {
    const v = bones.readInt16LE(at)
    return (v < 0 ? v + 32768 : v - 32767) / 32767
  }
  const made: M[] = [], hand: number[] = [] // of each bone, the hand whose fingers it is of: 1 right, 2 left, 0 none
  for (let b = 0, count = bones.readUInt32LE(atBones), ob = bones.readUInt32LE(atBones + 4); b < count; b++) {
    const o = ob + b * 88, key = bones.readInt32LE(o), up = bones.readInt16LE(o + 8), x = f32(o + 76), y = f32(o + 80), z = f32(o + 84)
    hand[b] = key >= 8 && key <= 12 ? 1 : key >= 13 && key <= 17 ? 2 : up >= 0 ? hand[up]! : 0
    const move = hand[b] && holds[hand[b]! - 1] && fist >= 0 ? fist : standing
    const t = first(o + 16, move, 12), r = first(o + 36, move, 8), s = first(o + 56, move, 12)
    let m = shift(x + (t === null ? 0 : f32(t)), y + (t === null ? 0 : f32(t + 4)), z + (t === null ? 0 : f32(t + 8)))
    if (r !== null) m = mul(m, inBuilding(0, 0, 0, turned(r), turned(r + 2), turned(r + 4), turned(r + 6), 1))
    if (s !== null) m = mul(m, [f32(s), 0, 0, 0, f32(s + 4), 0, 0, 0, f32(s + 8), 0, 0, 0])
    m = mul(m, shift(-x, -y, -z))
    made.push(up >= 0 ? mul(made[up]!, m) : m)
  }
  const hook = (id: number): M | null => {
    for (let i = 0, count = hooks.readUInt32LE(atHooks), o = hooks.readUInt32LE(atHooks + 4); i < count; i++, o += 40)
      if (hooks.readUInt32LE(o) === id) return mul(made[hooks.readUInt16LE(o + 4)] ?? ONE, shift(hooks.readFloatLE(o + 8), hooks.readFloatLE(o + 12), hooks.readFloatLE(o + 16)))
    return null
  }
  return { bones: made, hook }
}

/**
 * The parts drawn of a creature: the game names none for any look here. Of each group (an ogre's gloves, a boy's boots)
 * the first, which is 1 where the model has it.
 */
function ofCreature(f: Buffer, read: (id: number) => Buffer | null): (part: number) => boolean {
  const skins = chunksOf(f).SFID, skin = skins && read(skins.readUInt32LE(0)), first = new Map<number, number>()
  for (let i = 0; skin && i < skin.readUInt32LE(28); i++) {
    const part = skin.readUInt16LE(skin.readUInt32LE(32) + i * 48), group = Math.floor(part / 100)
    if (part) first.set(group, Math.min(first.get(group) ?? part, part))
  }
  return (part) => part === 0 || first.get(Math.floor(part / 100)) === part
}

// The parts of a person with nothing worn and nothing chosen, by group: bare arms, legs and feet, ears and face whole, no beard, no cloak.
const BARE: [group: number, part: number][] = [[0, 1], [4, 1], [5, 1], [7, 2], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1], [15, 1], [18, 1], [20, 1], [22, 1], [23, 1], [32, 2], [33, 1], [51, 1]]
// The places something is worn in, as NPCModelItemSlotDisplayInfo numbers them.
const HEAD = 0, SHOULDERS = 1, SHIRT = 2, CHEST = 3, WAIST = 4, LEGS = 5, FEET = 6, HANDS = 8, TABARD = 9, BACK = 10
// Which group of parts each of them changes: the place, which of the item's numbers says the part, the group. A later one covers an earlier one.
const WEARS: [place: number, number: number, group: number][] = [[SHIRT, 0, 8], [SHIRT, 1, 10], [CHEST, 0, 8], [CHEST, 1, 10], [CHEST, 2, 13], [CHEST, 3, 22], [WAIST, 0, 18], [LEGS, 0, 11], [LEGS, 1, 9], [LEGS, 2, 13], [FEET, 0, 5], [HANDS, 0, 4], [HANDS, 1, 23], [TABARD, 0, 12], [BACK, 0, 15]]

/**
 * An NPC as one still model: a look, with the items held in its right and left hand. null for a look the game does not
 * have, or with nothing to draw. left: told of what is left out of it, for the trials.
 */
export function makeNpc(look: number, held: [right: number, left: number], t: Looks, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left?: (why: string) => void): { body: Buffer } | null {
  const row = t.look.get(look), model = row && t.model.get(row.int(1)), f = model ? read(model.int(2)) : null
  if (!row || !f) return null
  const person = t.person.get(row.int(7)), people = person?.int(1) ?? 0, sex = person?.int(2) ?? row.int(21)
  const rest = skeleton(f, read, [held[0] > 0, held[1] > 0])
  // the look's own size, and how much of it shows: a ghost is see-through
  const size = row.float(4) || 1, whole: M = [size, 0, 0, 0, size, 0, 0, 0, size, 0, 0, 0], opacity = row.int(5) / 255 || 1

  const pictureOf = (material: number): number => {
    const all = t.pictures.get(material) ?? []
    return all.find((id) => [sex, 2, 3].includes(t.pictureFor.get(id) ?? sex)) ?? all[0] ?? 0
  }
  const pictures: Record<number, number> = {}, parts = new Map(BARE), worn = new Map<number, Row>()
  if (person) {
    pictures[1] = pictureOf(person.int(6)) || pictureOf(person.int(5)) // the skin with the clothes on it, the large one first
    const chosen = new Set(t.chosen.get(person.id))
    for (const choice of chosen)
      for (const [and, partId, paintId] of t.elements.get(choice) ?? []) {
        if (and && !chosen.has(and)) continue // only together with another choice
        const part = t.part.get(partId), paint = t.painted.get(paintId), kind = paint ? t.kindOf(people, sex, paint[0]) : 0
        if (part) parts.set(...part)
        if (paint && kind > 1) pictures[kind] ??= pictureOf(paint[1])
      }
    for (const [place, id] of t.worn.get(person.id) ?? []) {
      const item = t.itemLook.get(id)
      if (item) worn.set(place, item)
    }
    for (const [place, number, group] of WEARS) {
      const part = worn.get(place)?.int(13, number)
      if (part) parts.set(group, 1 + part)
    }
    if (worn.has(FEET)) parts.set(20, 1 + (worn.get(FEET)!.int(13, 1) || 1)) // the bare feet go
    // a robe hides the boots and the trousers under it, and the front of a tabard
    if (parts.get(13) === 2) {
      for (const group of [5, 9, 11]) parts.set(group, 0)
      if (worn.has(TABARD)) parts.set(12, 1)
    }
    if (worn.has(BACK)) pictures[2] = pictureOf(worn.get(BACK)!.int(11, 0))
    for (const [of, group] of t.helm.get(worn.get(HEAD)?.int(15, sex) ?? -1) ?? []) if (of === people) parts.set(group, group === 0 ? 1 : 0)
  } else for (let k = 0; k < 4; k++) if (row.int(27, k)) pictures[11 + k] = row.int(27, k)

  const shown = person
    ? (id: number): boolean => id === 0 || (id < 100 ? id === parts.get(0) : id % 100 !== 0 && parts.get(Math.floor(id / 100)) === id % 100)
    : ofCreature(f, read)
  const made = piecesOf(f, read, texture, { shown, pictures, place: whole, opacity, ...(rest && { bones: rest.bones }) }, left)

  // what is a model of its own, hung on a hook
  const hang = (what: string, item: Row | undefined, number: number, at: number, side = -1): void => {
    const resource = item?.int(10, number)
    if (!item || !resource) return
    // the one for these people, this sex and this side; what is for all of them where there is none
    const fits = (t.models.get(resource) ?? []).filter((id) => {
      const [ofSex, ofPeople, ofSide] = t.modelFor.get(id) ?? [2, 0, -1]
      return (ofSide < 0 || side < 0 || ofSide === side) && (ofSex >= 2 || ofSex === sex) && (!ofPeople || ofPeople === people)
    })
    const id = fits.find((id) => t.modelFor.get(id)?.[1] === people) ?? fits[0], thing = id ? read(id) : null, hook = rest?.hook(at)
    if (!thing || !hook) return left?.(`${what}: ${thing ? 'no hook' : 'no model'}`)
    made.push(...piecesOf(thing, read, texture, { pictures: { 2: pictureOf(item.int(11, number)) }, place: mul(whole, hook), opacity }, (why) => left?.(`${what}: ${why}`)))
  }
  hang('helm', worn.get(HEAD), 0, HOOK.head)
  hang('left shoulder', worn.get(SHOULDERS), 0, HOOK.leftShoulder, 0)
  hang('right shoulder', worn.get(SHOULDERS), 1, HOOK.rightShoulder, 1)
  held.forEach((item, k) => {
    if (!item) return
    const as = t.itemLook.get(t.held.get(item) ?? 0)
    if (!as) left?.('held: no look')
    // a shield hangs on the forearm
    hang('held', as, 0, k === 0 ? HOOK.right : t.shields.has(item) ? HOOK.forearm : HOOK.left)
  })
  return made.length ? { body: packed(joined(made), false).body } : null
}

/** The pieces of one picture drawn one way as one piece: each is a draw of its own for the graphics card. */
function joined(pieces: MadePiece[]): MadePiece[] {
  const out = new Map<string, MadePiece>()
  for (const p of pieces) {
    const { texture, blend, flags, opacity } = p.piece, key = [texture, blend, flags, opacity].join(), to = out.get(key)
    // the points are numbered with 16 bits in the file
    if (!to || to.piece.points + p.piece.points > 65535) {
      out.set(to ? `${key} ${out.size}` : key, p)
      continue
    }
    for (const v of p.data) to.data.push(v)
    for (const i of p.idx) to.idx.push(i + to.piece.points)
    to.piece.points += p.piece.points
    to.piece.indices += p.piece.indices
  }
  return [...out.values()]
}

/**
 * A maker of the models of NPCs for one build: whether the model of an NPC is there, made now if it was not. files: the
 * game's archive, opened when first needed. looks: its tables, read when first needed.
 */
export function npcMaker(files: () => ClientFiles, folder: string, looks: () => Looks): (npc: number) => boolean {
  const read = (id: number): Buffer | null => {
    try {
      return id ? files().read(id) : null
    } catch {
      return null // damaged, or locked by a key the server has not sent
    }
  }
  const texture = textureKeeper(join(folder, BUILDINGS_FOLDER), read)
  let cleared = false
  return (npc) => {
    const file = npcFile(folder, npc)
    if (!file) return false
    if (existsSync(file)) return true
    const none = file.replace(/bin$/, 'none')
    if (existsSync(none)) return false
    try {
      if (!cleared) {
        cleared = true
        mkdirSync(folderOf(folder), { recursive: true })
        for (const d of readdirSync(folderOf(folder))) if (d !== String(FORMAT)) rmSync(join(folderOf(folder), d), { recursive: true, force: true })
      }
      const [look, , right, left] = NPC_LOOKS[npc]!, made = makeNpc(look, [right, left], looks(), read, texture)
      if (made) keep(file, () => deflateSync(made.body))
      else keep(none, () => Buffer.alloc(0))
      return !!made
    } catch {
      return false // a file not as expected: the NPC stays its pin, and is tried again when next asked for
    }
  }
}
