import { expect, test } from 'vitest'
import { extAsks, withMessage, type ExtPanel } from './ext'
import { createGame } from './game'
import type { Block } from './strip'

const row = (key: string, count: number): { key: string; count: number } => ({ key, count })
const whole = (r: number, ...rows: { key: string; count: number }[]): unknown => ({ id: 'A:q', r, w: [{ type: 'heading', text: 'Q' }, { type: 'list', key: 'l', title: 'L', rows }] })
const rows = (held: Record<string, ExtPanel>): unknown => held['A:q']!.blocks[1]!.rows

test('a panel is put together from the whole and what changed since', () => {
  const first = withMessage({}, whole(7, row('a', 1), row('b', 2), row('c', 3)), 100)
  expect(first['A:q']).toMatchObject({ rev: 7, at: 100 })
  // A row changed, one gone, a new one at the end, and the block's title.
  const then = withMessage(first, { id: 'A:q', r: 8, b: 7, n: 2, c: [[2, { f: { type: 'list', key: 'l', title: 'M' }, g: ['a'], s: [row('c', 4), row('d', 5)] }]] }, 200)
  expect(rows(then)).toEqual([row('b', 2), row('c', 4), row('d', 5)])
  expect(then['A:q']!.blocks[1]).toMatchObject({ type: 'list', title: 'M' })
  expect(then['A:q']!.blocks[0]).toBe(first['A:q']!.blocks[0])
  expect(rows(first), 'what was there is not touched').toHaveLength(3)
  // Another order, a block more, a block replaced, a block less.
  const moved = withMessage(then, { id: 'A:q', r: 9, b: 8, n: 3, c: [[2, { o: ['d', 'b', 'c'] }], [3, { type: 'text', text: 'x' }]] }, 300)
  expect(rows(moved)).toEqual([row('d', 5), row('b', 2), row('c', 4)])
  expect(moved['A:q']!.blocks).toHaveLength(3)
  expect(withMessage(moved, { id: 'A:q', r: 10, b: 9, n: 1, c: [[1, { type: 'text', text: 'y' }]] }, 400)['A:q']!.blocks).toEqual([{ type: 'text', text: 'y' }])
})

test('the last message said again changes nothing; one that does not follow marks the panel lost, until it comes whole', () => {
  const first = withMessage({}, whole(7, row('a', 1)), 100)
  const change = { id: 'A:q', r: 8, b: 7, n: 2, c: [[2, { s: [row('a', 2)] }]] }
  const then = withMessage(first, change, 200)
  expect(withMessage(then, change, 300)).toBe(then)
  const missed = withMessage(then, { id: 'A:q', r: 11, b: 10, n: 2, c: [] }, 400)
  expect(missed['A:q']).toMatchObject({ lost: true, rev: 8, at: 200 })
  expect(rows(missed)).toEqual([row('a', 2)])
  expect(withMessage(missed, whole(12, row('z', 1)), 500)['A:q']).toEqual({ rev: 12, at: 500, blocks: [{ type: 'heading', text: 'Q' }, { type: 'list', key: 'l', title: 'L', rows: [row('z', 1)] }] })
  expect(withMessage({}, change, 100)['A:q'], 'a change of a panel never had').toMatchObject({ lost: true, blocks: [] })
})

test('what is not a message, or holds odd things, breaks nothing', () => {
  const held = withMessage({}, whole(1, row('a', 1)), 0)
  for (const odd of [null, 3, [], {}, { id: 'A:q' }, { id: 3, r: 1, w: [] }]) expect(withMessage(held, odd, 1)).toBe(held)
  expect(withMessage({}, { id: 'x', r: 1, w: [3, null, { type: 'list', rows: [{ key: 5 }, {}, 'no'] }] }, 0).x!.blocks).toEqual([{}, {}, { type: 'list', rows: [{ key: '5' }] }])
  expect(withMessage(held, { id: 'A:q', r: 2, b: 1, n: 2, c: [[9, { type: 'x' }], ['a'], [0, {}], 4] }, 1)['A:q']!.blocks).toEqual(held['A:q']!.blocks)
  expect(withMessage({}, { id: '__proto__', r: 1, b: 0, n: 0, c: [] }, 0)).not.toHaveProperty('lost')
})

test('the app says which panels are open, once for each change, and asks again for one lost', () => {
  const ask = extAsks(), fine = { a: { rev: 1, blocks: [], at: 0 } }, lost = { a: { rev: 1, blocks: [], at: 0, lost: true } }
  expect(ask([], {}, 0)).toBeNull()
  expect(ask(['a'], {}, 0)).toEqual({ open: { a: 1 } })
  expect(ask(['a'], fine, 1000)).toBeNull()
  expect(ask(['a', 'b'], fine, 2000)).toEqual({ open: { a: 1, b: 2 } })
  expect(ask(['a', 'b'], lost, 30_000)).toEqual({ open: { a: 3, b: 2 } })
  expect(ask(['a', 'b'], lost, 40_000), 'it is on its way').toBeNull()
  expect(ask(['a', 'b'], lost, 60_000)).toEqual({ open: { a: 4, b: 2 } })
  expect(ask(['b'], fine, 61_000)).toEqual({ open: { b: 2 } })
  expect(ask(['a', 'b'], fine, 62_000), 'opened again: whole').toEqual({ open: { a: 5, b: 2 } })
})

test('the messages come through the strip beside the sections, and another character starts with none of the panels of before', () => {
  const game = createGame()
  let id = 0
  const say = (section: string, value: unknown, now: number): void => game.feed({ kind: 'block', id: ++id, negative: false, section, version: id, part: 1, total: 1, text: JSON.stringify(value) } satisfies Block, now)
  say('char', { level: 10, name: 'Castor' }, 0)
  say('ext_a', whole(1, row('a', 1)), 10)
  say('ext_a', { id: 'A:q', r: 2, b: 1, n: 2, c: [[2, { s: [row('a', 2)] }]] }, 20)
  expect(rows(game.state.ext!)).toEqual([row('a', 2)])
  expect(game.state.sections).not.toHaveProperty('ext_a')
  expect(game.state.corrupt).toBe(0)
  id = 0 // the interface starts over, with another character
  say('pos', {}, 100)
  say('char', { level: 10, name: 'Pollux' }, 110)
  expect(game.state.ext).toEqual({})
})
