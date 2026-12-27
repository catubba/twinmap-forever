import { expect, it } from 'vitest'
import { noted, sameNoted } from './noted'

const real = { getTransform: () => ({ a: 2 }) } as unknown as CanvasRenderingContext2D
const picture = {} as HTMLCanvasElement, other = {} as HTMLCanvasElement
const paint = (x: number, alpha: number, of = picture): unknown[] => {
  const said: unknown[] = [], ctx = noted(real, said)
  ctx.setLineDash([4, 6])
  ctx.globalAlpha = alpha
  const before = ctx.globalAlpha
  ctx.globalAlpha = before * 0.5
  ctx.drawImage(of, x * ctx.getTransform().a, 0)
  ctx.fillText('12', ctx.measureText('12').width, 0)
  return said
}

it('tells a painting from another without painting', () => {
  expect(sameNoted(paint(1, 1), null)).toBe(false)
  expect(sameNoted(paint(1, 1), paint(1, 1))).toBe(true)
  expect(sameNoted(paint(1, 1), paint(2, 1))).toBe(false)
  expect(sameNoted(paint(1, 1), paint(1, 0.8))).toBe(false)
  expect(sameNoted(paint(1, 1), paint(1, 1, other))).toBe(false)
  expect(paint(1, 0.8)).toContain(0.4) // a setting is read back as it was set
})
