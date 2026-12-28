// The player's character for the 3D view (M36-F11; the prototype and its measures: design/ROADMAP.md, M36-F9), made from
// the player's own game files the first time a look and what is worn with it are asked for (shared/character.ts).
//
// An NPC comes with the picture of its body ready, skin and clothes; a player has none. The game paints it, and so does
// this: the layers of the skin, the face, the brows and the rest that was chosen (ChrModelTextureLayer: in which order,
// mixed how, over which parts of the body), then each piece worn on the parts it covers (ItemDisplayInfoMaterialRes).
// The rest is as for an NPC (npcs.ts, makeSomebody): which parts are drawn, the bones of the face, what hangs on a hook.
// On a mount the two are one model (makeRider); in a form (a druid's cat) it is that creature and nothing of the character.
//
//   buildings/npcs/<format>/characters/<number>.bin    a character, as an NPC
//   buildings/npcs/<format>/characters/<number>.tex    the picture of its body, as a texture of buildings/tex, asked for as one
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { decodeBlpCutout, type Cutout } from '../shared/blp'
import { pathOf, SLOT, type Character } from '../shared/character'
import type { Row, Table } from '../shared/wdc5'
import { BUILDINGS_FOLDER, textureKeeper, type Texture } from './buildings'
import type { ClientFiles } from './client-files'
import { dxt1Levels } from './dxt'
import { clearOthers, itemOf, makeRider, makeSomebody, peopleFolder, pictureOf, reader, somebodyOf, type Looks } from './npcs'
import { keep } from './tiles'

/** How many characters are kept, the last made: a player goes back and forth between two sets, on foot and on a mount, and in and out of a form or two. */
const KEPT = 8
/** What a character does on the map, by the game's number, standing first: it walks, runs, walks backwards, floats and swims. The view chooses (shared/player-moves.ts). */
export const MOVES = [0, 4, 5, 13, 41, 42]
/** The pictures of the bodies are numbered from here: no file of the game is. */
const FIRST = 100_000_000

const folderOf = (base: string): string => join(peopleFolder(base), 'characters')
/** The number of a character: always the same for a look and what is worn with it. */
const numberOf = (who: Character): number => FIRST + (createHash('sha1').update(pathOf(who)).digest().readUInt32LE(0) % (9 * FIRST))
/** Where the model of a character is kept. */
export const characterFile = (base: string, who: Character): string => join(folderOf(base), `${numberOf(who)}.bin`)
/** Where the picture of a body is kept, by the number its model gives it; null for the number of a texture of the game. */
export const bodyFile = (base: string, texture: number): string | null => (texture >= FIRST ? join(folderOf(base), `${texture}.tex`) : null)

/** What the tables of the game say of players alone. */
export type Players = ReturnType<typeof playerTables>

/** Reads the tables only a player's character needs, a third of a second. The columns carry no names: found by reading the real ones (build 1.60.1.71619). */
export function playerTables(read: (file: number) => Table | null) {
  const rows = (file: number): Row[] => read(file)?.rows ?? []
  const by = <T>(list: Row[], key: (r: Row) => number | undefined, take: (r: Row) => T): Map<number, T[]> => {
    const out = new Map<number, T[]>()
    for (const r of list) {
      const k = key(r) ?? 0, had = out.get(k)
      if (had) had.push(take(r))
      else out.set(k, [take(r)])
    }
    return out
  }
  const models = new Map(rows(3384313).map((r) => [r.id, { look: r.int(4), layout: r.int(5) }])) // ChrModel
  // What a player may choose, and not only an NPC or a death knight (ChrCustomizationReq: for whom, which classes).
  const forPlayers = new Set(rows(3450453).filter((r) => r.int(1) & 1 && r.int(2) !== 32).map((r) => r.id)), may = (r: Row, req: number): boolean => !r.int(req) || forPlayers.has(r.int(req))
  const inOrder = (list: Row[]): Row[] => list.sort((a, b) => a.int(5) - b.int(5))
  return {
    modelOf: new Map(rows(3490304).map((r) => [r.int(0) * 2 + r.int(2), { id: r.int(1), ...models.get(r.int(1)) }])), // ChrRaceXChrModel, by people and sex
    options: by(inOrder(rows(3384247).filter((r) => may(r, 10))), (r) => r.parent, (r) => r.id), // ChrCustomizationOption, by model
    choices: by(inOrder(rows(3450554).filter((r) => may(r, 3))), (r) => r.parent, (r) => r.id), // ChrCustomizationChoice, by option
    optionOf: new Map(rows(3450554).map((r) => [r.id, r.parent ?? 0])),
    layers: by(rows(3548976), (r) => r.parent, (r) => ({ kind: r.int(0), order: r.int(1), blend: r.int(3), over: r.int(4), target: r.int(7) })), // ChrModelTextureLayer, by layout
    canvases: by(rows(3566562), (r) => r.int(1), (r) => ({ kind: r.int(2), width: r.int(3), height: r.int(4) })), // ChrModelMaterial, by layout
    boxes: by(rows(1360263), (r) => r.int(0), (r): [part: number, box: Box] => [r.int(1), [r.int(2), r.int(3), r.int(4), r.int(5)]]), // CharComponentTextureSections, by layout
    clothes: by(rows(1280614), (r) => r.parent, (r): [part: number, material: number] => [r.int(0), r.int(1)]), // ItemDisplayInfoMaterialRes, by the item's look
    barefoot: new Set(rows(1305311).filter((r) => r.int(15) & 2).map((r) => r.id)), // ChrRaces: those whose feet show through any boots
  }
}

type Box = [x: number, y: number, width: number, height: number]
const BODY = 1 // the kind of picture of a model that is the body
const HALF = 2 // the game paints on 2048 x 1024 what it has at 1024 x 512: half of it loses nothing
const FOOT = 7 // the part of the body boots paint, under the ankle
const HAIR = 0, BALD = 1 // a group of parts, and its last part without hair
// What is painted first: a robe covers trousers and boots, gloves the bracers, a belt all of them, a tabard the belt.
const PAINTED = [SLOT.shirt, SLOT.legs, SLOT.feet, SLOT.chest, SLOT.wrists, SLOT.hands, SLOT.waist, SLOT.tabard]
// Where the converter has each thing worn (NPCModelItemSlotDisplayInfo), by its slot.
const PLACES: [slot: number, place: number][] = [[SLOT.head, 0], [SLOT.shoulders, 1], [SLOT.shirt, 2], [SLOT.chest, 3], [SLOT.waist, 4], [SLOT.legs, 5], [SLOT.feet, 6], [SLOT.wrists, 7], [SLOT.hands, 8], [SLOT.tabard, 9], [SLOT.back, 10]]
// How much larger than their model a people is, men and women: the client does not tell, CMaNGOS does (as in npc-looks.ts).
const SIZES: Record<number, [men: number, women: number]> = { 6: [1.35, 1.25], 7: [1.15, 1.15] }

/** How the game mixes a layer with what is under it, each colour from 0 to 1 (ChrModelTextureLayer); any other covers it. */
const MIXES: Record<number, (under: number, over: number) => number> = {
  4: (a, b) => a * b,
  6: (a, b) => (a < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b)),
  7: (a, b) => 1 - (1 - a) * (1 - b),
}
const COPIED = 1 // laid whole, its transparency not looked at

/** Lays a picture on a box of the canvas (four bytes a pixel), stretched to it, by its transparency, mixed as blend says. */
export function lay(canvas: Uint8Array, width: number, p: Cutout, [bx, by, bw, bh]: Box, blend = 0): void {
  const mix = MIXES[blend], from = p.rgba, whole = blend === COPIED
  // of each column and row of the box, the two of the picture it is between, and how far from the first
  const between = (n: number, size: number): [number, number, number][] => Array.from({ length: n }, (_, i) => {
    const at = Math.max(0, ((i + 0.5) * size) / n - 0.5), a = Math.floor(at)
    return [a, Math.min(size - 1, a + 1), at - a]
  })
  const columns = between(bw, p.width), rows = between(bh, p.height)
  for (let y = 0; y < bh; y++) {
    const [v0, v1, fv] = rows[y]!
    for (let x = 0; x < bw; x++) {
      const [u0, u1, fu] = columns[x]!, o = ((by + y) * width + bx + x) * 4
      // weighed by its transparency, or the hidden colour of a hole would show at its edge
      let a = 0, r = 0, g = 0, b = 0
      for (let k = 0; k < 4; k++) {
        const share = (k & 1 ? fu : 1 - fu) * (k & 2 ? fv : 1 - fv)
        if (!share) continue
        const i = ((k & 2 ? v1 : v0) * p.width + (k & 1 ? u1 : u0)) * 4, w = share * (whole ? 255 : from[i + 3]!)
        ;((a += w), (r += w * from[i]!), (g += w * from[i + 1]!), (b += w * from[i + 2]!))
      }
      if (!a) continue
      const q = Math.min(1, a / 255)
      ;((r /= a), (g /= a), (b /= a))
      if (mix) {
        r = mix(canvas[o]! / 255, r / 255) * 255
        g = mix(canvas[o + 1]! / 255, g / 255) * 255
        b = mix(canvas[o + 2]! / 255, b / 255) * 255
      }
      canvas[o] = r * q + canvas[o]! * (1 - q) + 0.5
      canvas[o + 1] = g * q + canvas[o + 1]! * (1 - q) + 0.5
      canvas[o + 2] = b * q + canvas[o + 2]! * (1 - q) + 0.5
      canvas[o + 3] = 255
    }
  }
}

/** What was chosen, in the order of the game's own list, and of what was not (a character whose look nobody told yet) the first a player may choose, with some hair on. */
export function chosenOf(who: Character, t: Looks, p: Players): number[] {
  const model = p.modelOf.get(who.race * 2 + who.sex)?.id ?? 0, told = new Map(who.choices.map((c) => [p.optionOf.get(c) ?? 0, c]))
  const bald = (choice: number): boolean => (t.elements.get(choice) ?? []).some(([, part]) => { const g = t.part.get(part); return g?.[0] === HAIR && g[1] <= BALD })
  return (p.options.get(model) ?? []).flatMap((option) => {
    const all = p.choices.get(option) ?? []
    return told.get(option) ?? all.find((c) => !bald(c)) ?? all[0] ?? []
  })
}

/** The picture of a character's body, skin and clothes; null for a people without one. left: told of what is left out. */
export function bodyOf(who: Character, chosen: number[], t: Looks, p: Players, read: (id: number) => Buffer | null, left?: (why: string) => void): { rgba: Uint8Array; width: number; height: number } | null {
  const layout = p.modelOf.get(who.race * 2 + who.sex)?.layout ?? 0, canvas = p.canvases.get(layout)?.find((c) => c.kind === BODY)
  if (!canvas) return null
  const width = canvas.width / HALF, height = canvas.height / HALF, rgba = new Uint8Array(width * height * 4), boxes = new Map((p.boxes.get(layout) ?? []).map(([part, box]) => [part, box.map((n) => n / HALF) as Box]))
  const picture = (material: number): Cutout | null => {
    const f = read(pictureOf(t, material, who.sex))
    return f && decodeBlpCutout(f)
  }
  const layers = new Map((p.layers.get(layout) ?? []).filter((l) => l.kind === BODY).map((l) => [l.target, l])), with_ = new Set(chosen)
  const skin = chosen.flatMap((choice) => (t.elements.get(choice) ?? []).flatMap(([and, , id]) => {
    const paint = !and || with_.has(and) ? t.painted.get(id) : undefined, layer = paint && layers.get(paint[0])
    return layer ? [{ ...layer, material: paint[1] }] : []
  }))
  for (const { order, blend, over, material } of skin.sort((a, b) => a.order - b.order)) {
    const on = picture(material)
    if (!on) left?.(`skin: layer ${order} without its picture`)
    else for (const box of over === -1 ? [[0, 0, width, height] as Box] : [...boxes].filter(([part]) => over & (1 << part)).map(([, box]) => box)) lay(rgba, width, on, box, blend)
  }
  for (const slot of PAINTED)
    for (const [part, material] of p.clothes.get(itemOf(t, who.items.get(slot) ?? 0)[1]) ?? []) {
      if (part === FOOT && p.barefoot.has(who.race)) continue
      const on = picture(material), box = boxes.get(part)
      if (on && box) lay(rgba, width, on, box)
      else left?.(`slot ${slot}: part ${part} without its ${on ? 'box' : 'picture'}`)
    }
  return { rgba, width, height }
}

/**
 * A character as one model that stands as in the game, and the picture of its body, which the model has by this number.
 * null for a people the game has no model of, a mount with no place for a rider, a form that is not the one the game shows.
 * A form has no picture of its own. moves: as for makeSomebody. left: told of what is left out, for the trials.
 */
export function makeCharacter(who: Character, number: number, t: Looks, p: Players, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left?: (why: string) => void, moves = MOVES): { body: Buffer; picture?: Buffer } | null {
  if (who.form) {
    const form = somebodyOf(who.form.look, t)
    return form && (!who.form.file || who.form.file === form.file) ? makeSomebody(form, [0, 0], t, read, texture, left, moves) : null
  }
  const mount = who.mount ? somebodyOf(who.mount, t) : null
  if (who.mount && !mount) return null
  const file = t.model.get(t.look.get(p.modelOf.get(who.race * 2 + who.sex)?.look ?? 0)?.int(1) ?? 0)?.int(2), chosen = chosenOf(who, t, p), skin = file ? bodyOf(who, chosen, t, p, read, left) : null
  if (!file || !skin) return null
  const { bytes, levels } = dxt1Levels(skin.rgba, skin.width, skin.height), lookOf = (slot: number): number => itemOf(t, who.items.get(slot) ?? 0)[1]
  const worn = PLACES.flatMap(([slot, place]): [number, number][] => (lookOf(slot) ? [[place, lookOf(slot)]] : []))
  const self = { file, people: who.race, sex: who.sex, size: SIZES[who.race]?.[who.sex] ?? 1, opacity: 1, pictures: { [BODY]: number }, person: { chosen, worn } }
  const painted = (id: number): Texture | null => (id === number ? { kind: 'dxt1', width: skin.width, height: skin.height, levels } : texture(id))
  const made = mount
    ? makeRider(mount, self, t, read, painted, left, moves)
    : makeSomebody(self, [who.items.get(SLOT.right) ?? 0, who.items.get(SLOT.left) ?? 0], t, read, painted, left, moves)
  return made && { body: made.body, picture: bytes }
}

/** A maker of the models of characters for one build, as npcMaker: whether the model of the one a path asks for is there, made now if it was not. */
export function characterMaker(files: () => ClientFiles, folder: string, looks: () => Looks, players: () => Players): (who: Character) => boolean {
  const read = reader(files), texture = textureKeeper(join(folder, BUILDINGS_FOLDER), read)
  let cleared = false
  return (who) => {
    const file = characterFile(folder, who), number = numberOf(who)
    if (existsSync(file)) return true
    try {
      if (!cleared) {
        cleared = true
        clearOthers(folder)
      }
      const made = makeCharacter(who, number, looks(), players(), read, texture)
      if (!made) return false
      // the picture first: a model that is there has it
      if (made.picture) keep(bodyFile(folder, number)!, () => deflateSync(made.picture!))
      keep(file, () => deflateSync(made.body))
      prune(folderOf(folder), number)
      return true
    } catch {
      return false // a file not as expected: tried again when next asked for
    }
  }
}

// Of the characters only the last made are kept.
function prune(folder: string, made: number): void {
  const old = readdirSync(folder).filter((f) => f.endsWith('.bin') && f !== `${made}.bin`).map((f) => ({ f, at: statSync(join(folder, f)).mtimeMs })).sort((a, b) => b.at - a.at)
  for (const { f } of old.slice(KEPT - 1)) for (const name of [f, f.replace(/bin$/, 'tex')]) rmSync(join(folder, name), { force: true })
}
