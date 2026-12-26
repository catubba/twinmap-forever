import { decodeRow } from '../shared/strip'
import type { Rect } from '../shared/window'
import type { Edge } from './capture'

export type WindowRecord = {
  id: number
  pid: number
  bounds: Rect
  layer: number
  onScreen: boolean
  title: string | null
}

/** CoreGraphics omits the title without permission and the on-screen key when the window is hidden. */
export function windowRecord(values: {
  id: number | null
  pid: number | null
  bounds: Rect | null
  layer: number | null
  onScreen?: boolean
  title?: string | null
}): WindowRecord | null {
  const { id, pid, bounds, layer, onScreen = false, title = null } = values
  if (!id || !pid || !bounds || layer === null || bounds.width <= 0 || bounds.height <= 0) return null
  return { id, pid, bounds, layer, onScreen, title }
}

export const FOREVER_PROGRAM = /\/_forever_\/World of Warcraft\.app\/Contents\/MacOS\/World of Warcraft$/

/** AppKit gives the standard title bar in points. A checked strip tells us exactly where the game
 * starts even if it uses a different title bar or a borderless window. */
export function contentTop(
  frame: { height: number; scale: number; titleBar: number },
  row: (y: number) => Buffer,
): { top: number; confirmed: boolean } {
  const expected = Math.min(frame.height - 1, Math.round(frame.titleBar * frame.scale))
  const last = Math.min(frame.height - 1, Math.max(expected, Math.ceil(64 * frame.scale)))
  for (const y of [expected, ...Array.from({ length: last + 1 }, (_, y) => y)]) {
    if (decodeRow(row(y)).kind === 'block') return { top: y, confirmed: true }
  }
  return { top: expected, confirmed: false }
}

export function inContent(frame: { width: number; height: number; top: number }, x: number, y: number, width: number, height: number): boolean {
  return [x, y, width, height].every(Number.isSafeInteger) && x >= 0 && y >= 0 && width > 0 && height > 0
    && x + width <= frame.width && y + height <= frame.height - frame.top
}

/** Where each part of the helper's shared buffer starts, in bytes, as native/capture-mac.swift lays them. */
export function frameParts({ width, height, topRows }: { width: number; height: number; topRows: number }): { top: number; bottom: number; left: number; right: number; shot: number; end: number } {
  const top = 64, bottom = top + topRows * width * 4, left = bottom + width * 4, right = left + height * 4, shot = right + height * 4
  return { top, bottom, left, right, shot, end: shot + width * height * 4 }
}

/** The edge the last frame shows, from the first bytes of the shared buffer: all of them when it was of the whole window. */
export const liveEdge = (head: Buffer): Edge | 'all' => (['all', 'top', 'bottom', 'left', 'right'] as const)[head.readInt32LE(0)] ?? 'all'

const NARROW_AFTER = 8 // reads of one edge in a row: link.ts stays on an edge only once the strip is seen there
// ms of edges read in turn before the whole window is looked at again. link.ts turns after 5 s with no block, and a
// character standing still sends one every 10 s: the edge it was on goes on being read, one read in four, until then.
const WIDEN_AFTER = 15_000

/** What was asked of readRow: the last edge, how many times in a row, the edge captured alone, and since when others are read. */
export type Aiming = { edge: Edge; reads: number; narrow?: Edge; awaySince?: number }

/** Follows the edges asked for. Gives what the helper is to capture from now on, or null to go on as it is.
 * sure: whether the row the edge starts at is known. The top's is a guess until the strip was seen there (contentTop), and only
 * the whole window shows where it really is: the capture is not narrowed to a guess. */
export function nextAim(aiming: Aiming, edge: Edge, now: number, sure = true): Edge | 'all' | null {
  aiming.reads = edge === aiming.edge ? aiming.reads + 1 : 1
  aiming.edge = edge
  if (aiming.reads >= NARROW_AFTER && (aiming.narrow ? aiming.narrow === edge : sure)) {
    aiming.awaySince = undefined
    return aiming.narrow === edge ? null : (aiming.narrow = edge)
  }
  if (!aiming.narrow || edge === aiming.narrow) return null
  aiming.awaySince ??= now
  if (now - aiming.awaySince < WIDEN_AFTER) return null
  aiming.narrow = aiming.awaySince = undefined
  aiming.reads = 0
  return 'all'
}
