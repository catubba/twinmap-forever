import { expect, test } from 'vitest'
import { libraryOf } from './library'

test('a book in the bags or the bank is held, one whose quest is done is handed in', () => {
  const { held, handed } = libraryOf({ bags: [{ b: 0, n: 16, s: [[1, 203755, 1], [4, 2589, 20]] }], bank: [{ b: 6, n: 48, s: [[2, 209843, 1]] }], library: [79091, 78142] })
  expect([...held]).toEqual([203755, 2589, 209843])
  expect([...handed]).toEqual([79091, 78142])
})

test('with no character, an addon from before or a piece of another shape, nothing is held nor handed in', () => {
  for (const pieces of [undefined, {}, { bags: 'x', library: {} }, { bags: [null, { s: [null, 3] }], library: ['79091'] }]) expect([...libraryOf(pieces).held, ...libraryOf(pieces).handed]).toEqual([])
})
