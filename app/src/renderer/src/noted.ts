// What a painting would put on a canvas, told without touching it (pins3d.ts): a canvas touched makes the browser show the
// page again even where every pixel is the same. On an Intel UHD 750, with the screen on another card, a showing after a
// pause took about 75 ms of processor whatever the size of the window: four a second were 30% of a core.

/** A canvas that paints nothing: each call and each setting goes in said, in order, with what it was given. */
export function noted(real: CanvasRenderingContext2D, said: unknown[]): CanvasRenderingContext2D {
  const set: Record<PropertyKey, unknown> = { globalAlpha: 1, getTransform: () => real.getTransform(), measureText: () => ({ width: 0 }) }
  return new Proxy(real, {
    get: (_, name) => set[name] ?? ((...given: unknown[]) => void said.push(name, ...given.flat())),
    set: (_, name, value) => (said.push(name, (set[name] = value)), true),
  })
}

/** Whether two paintings are the same: a picture is the same only when it is the very one. */
export const sameNoted = (a: unknown[], b: unknown[] | null): boolean => a.length === b?.length && a.every((v, i) => v === b[i])
