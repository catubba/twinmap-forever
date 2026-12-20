// What main does with the panels of other addons (ext.ts): what it tells the screens, and what it asks of the game.
import { expect, test } from 'vitest'
import type { ExtKept, ExtTold } from '../shared/ext'
import { createGame } from '../shared/game'
import { LINGER, startExt } from './ext'

const offers = (...all: string[]): unknown => ({ v: 1, addons: all.map((id) => ({ id, title: `The ${id}`, all: [{ id: `${id}:p`, kind: 'panel', title: `Panel of ${id}` }] })) })

// The game as the strip tells it, and main's side: told, every word to the screens; asked, every part "ext" to the game.
function world(open: string[], kept: ExtKept = { off: [], known: [] }) {
  const game = createGame(), told: ExtTold[] = [], asked: Record<string, number>[] = [], w = { open, kept, kepts: 0, way: true, now: 0 }
  let id = 0
  const ext = startExt({
    kept: () => w.kept,
    keep: (to) => ((w.kept = to), w.kepts++),
    open: () => w.open,
    tell: (it) => void told.push(it),
    ask: (part) => w.way && !!asked.push(part.open),
  })
  return {
    ...w, w, ext, told, asked,
    last: () => told.at(-1)!,
    login: () => void (id = 0),
    say(section: string, value: unknown) {
      game.feed({ kind: 'block', id: ++id, negative: false, section, version: ++w.now, part: 1, total: 1, text: JSON.stringify(value) }, w.now)
    },
    at(now: number) {
      w.now = now
      ext.look(game.state, now)
    },
  }
}
const panel = (id: string, r: number, text: string): unknown => ({ id, r, w: [{ type: 'text', text }] })

test('a panel in a workspace is told checked, only when something changed; one in no workspace is not', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', { id: 'A:p', r: 1, w: [{ type: 'text', text: 'x', tone: 'pink' }, { type: 'later' }] })
  g.say('ext_b', panel('B:p', 1, 'y'))
  g.at(100)
  expect(g.last()).toMatchObject({ known: true, off: [], open: ['A:p'], addons: [{ id: 'A', here: true }, { id: 'B', here: true }] })
  expect(g.last().panels).toEqual({ 'A:p': { at: 3, blocks: [{ type: 'text', text: 'x' }], missing: 1 } })
  const n = g.told.length
  g.at(200)
  g.say('pos', { x: 1 })
  g.at(300)
  expect(g.told).toHaveLength(n)
})

test('the panels in sight are asked for, one out of sight a while longer, and a phone only while it says so', () => {
  const g = world(['A:p', 'B:p'])
  g.at(0)
  g.ext.sight(['B:p', 'A:p', 'C:p', 4], 0)
  expect(g.asked).toEqual([{ 'A:p': 1, 'B:p': 2 }])
  g.ext.sight(['A:p'], 1000)
  g.at(1000 + LINGER - 1)
  expect(g.asked, 'a tab gone through').toHaveLength(1)
  g.at(1000 + LINGER + 300)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 1 })
  g.ext.sight('no', 40_000)
  g.ext.sight(['B:p'], 40_000, true)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 1, 'B:p': 3 })
  g.at(80_000)
  expect(g.asked.at(-1), 'nobody looks any more').toEqual({})
})

test('while there is no way to the game what to ask waits for it, and a way made again asks all anew', () => {
  const g = world(['A:p'])
  g.w.way = false
  g.ext.sight(['A:p'], 0)
  g.at(1000)
  expect(g.asked).toEqual([])
  g.w.way = true
  g.at(2000)
  expect(g.asked).toEqual([{ 'A:p': 1 }])
  g.ext.again()
  g.at(3000)
  expect(g.asked).toEqual([{ 'A:p': 1 }, { 'A:p': 1 }])
})

test('an addon turned off: none of its panels told nor asked for, and it is kept so; on again, back as it was', () => {
  const g = world(['A:p', 'B:p'])
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.at(100)
  g.ext.sight(['A:p', 'B:p'], 100)
  g.ext.turn('A', false)
  g.ext.turn('Nobody', false)
  expect(g.last()).toMatchObject({ off: ['A'], panels: {} })
  expect(g.w.kept.off).toEqual(['A'])
  g.at(500)
  expect(g.asked.at(-1)).toEqual({ 'B:p': 2 })
  g.ext.turn('A', true)
  expect(g.last().panels).toHaveProperty('A:p')
  g.at(1000)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 3, 'B:p': 2 })
})

test('an addon not running: known only a while after the interface started, kept by name while a workspace has a panel of it', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.at(100)
  expect(g.w.kept.known.map((a) => a.id)).toEqual(['A', 'B'])
  // A /reload with both turned off in the game's list: the same character, and no word of any addon.
  g.at(200_000)
  g.login()
  g.say('pos', { x: 1 })
  g.at(200_100)
  expect(g.last(), 'it may still come').toMatchObject({ known: false, panels: { 'A:p': {} } })
  g.at(220_000)
  g.say('pos', { x: 2 })
  g.at(220_100)
  expect(g.last()).toMatchObject({ known: true, addons: [{ id: 'A', title: 'The A', panels: [{ id: 'A:p', title: 'Panel of A' }] }] })
  expect(g.last().addons[0]).not.toHaveProperty('here')
  expect(g.w.kept.known.map((a) => a.id)).toEqual(['A'])
  // Back.
  g.say('ext', offers('A'))
  g.at(230_000)
  expect(g.last().addons[0]).toMatchObject({ here: true })
})

test('started again with the game closed: the names are there, and nothing is known of who runs', () => {
  const g = world(['A:p'], { off: [], known: [{ id: 'A', title: 'The A', panels: [{ id: 'A:p', title: 'Panel of A' }] }] })
  g.at(60_000)
  expect(g.last()).toMatchObject({ known: false, panels: {}, addons: [{ id: 'A', title: 'The A' }] })
  expect(g.w.kepts).toBe(0)
})

test('a fight that holds something back is said on its panel alone', () => {
  const g = world(['A:p', 'B:p'])
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.say('ext_b', panel('B:p', 1, 'y'))
  g.say('pos', { combat: true, held: ['ext_b'] })
  g.at(100)
  expect(g.last().panels['A:p']).not.toHaveProperty('held')
  expect(g.last().panels['B:p']).toMatchObject({ held: true })
  g.say('pos', { x: 1 })
  g.at(200)
  expect(g.last().panels['B:p']).not.toHaveProperty('held')
})

test('a new name of a panel is kept when the app closes, not at every change', () => {
  const g = world(['A:p'])
  g.say('ext', offers('A'))
  g.at(100)
  expect(g.w.kepts).toBe(1)
  g.say('ext', { addons: [{ id: 'A', title: 'The A', all: [{ id: 'A:p', kind: 'panel', title: 'Queue (3)' }] }] })
  g.at(200)
  expect(g.last().addons[0]!.panels[0]!.title).toBe('Queue (3)')
  expect(g.w.kepts).toBe(1)
  g.ext.flush()
  expect(g.w.kept.known[0]!.panels[0]!.title).toBe('Queue (3)')
})
