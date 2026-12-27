// The count of the day (index.ts): what was taken and what was refused, kept by a Durable Object, one copy for the whole
// world. Two sends at the same instant are both counted, and a send writes one thing in the bucket and not two: the count
// goes there every few minutes, under count/<day>, where whoever looks after the collection reads it.

/** What was taken today: all the samples, for each dungeon those with a place found and those without, the sessions of the log, the scans of auction houses, the bytes of everything, how many from each version of the app, and how many were refused and why ("scan house" and the like: what was sent as a scan and is none, NotAScan of scan.ts). */
export interface Counts {
  all: number
  logs: number
  errors: number
  auctions?: number // from the first of the day
  maps: Record<string, number[]> // found, failed and, since M15-F32, placed
  alone: Record<string, number> // for each dungeon, how many of those found have no true place
  bytes: number
  apps: Record<string, number>
  refused: Record<string, number>
}

/** The count as the bucket has it, from its text; none, or one that is not ours, is an empty day. */
export function countsFrom(text: string): Counts {
  let kept: unknown = null
  try {
    kept = JSON.parse(text)
  } catch {
    // not ours: counted from nothing
  }
  if (typeof kept === 'number') kept = { all: kept } // as it was kept before the dungeons had their own counts
  const { all, logs, errors, auctions, maps, alone, bytes, apps, refused } = (typeof kept === 'object' && kept !== null ? kept : {}) as Partial<Counts>
  const table = <T>(value: T | undefined): T => (typeof value === 'object' && value !== null ? value : {}) as T
  const number = (value: unknown): number => (typeof value === 'number' ? value : 0)
  return { all: number(all), logs: number(logs), errors: number(errors), ...(typeof auctions === 'number' ? { auctions } : {}), maps: table(maps), alone: table(alone), bytes: number(bytes), apps: table(apps), refused: table(refused) }
}

/** One count more another of the same shape, number by number; what only one of them has stays as it is. */
export const plus = (a: any, b: any): any =>
  typeof b === 'number'
    ? (a ?? 0) + b
    : Array.isArray(b)
      ? Array.from({ length: Math.max(a?.length ?? 0, b.length) }, (_, i) => plus(a?.[i], b[i] ?? 0))
      : { ...a, ...Object.fromEntries(Object.entries(b).map(([key, more]) => [key, plus(a?.[key], more)])) }

/** How long what was counted may wait before it is written in the bucket. */
export const WRITTEN_WITHIN = 5 * 60_000

interface State {
  storage: { get(key: string): Promise<unknown>; put(key: string, value: unknown): Promise<void>; getAlarm(): Promise<number | null>; setAlarm(at: number): Promise<void> }
  blockConcurrencyWhile<T>(work: () => Promise<T>): Promise<T>
}
interface Kept {
  SAMPLES: { get(key: string): Promise<{ text(): Promise<string> } | null>; put(key: string, value: string): Promise<unknown> }
}
export class DayCount {
  state: State
  env: Kept
  constructor(state: State, env: Kept) {
    this.state = state
    this.env = env
  }
  /** The count of the day in the body, { "day": "2026-12-27", "add": {...} }, after adding what is to be added, if anything. */
  async fetch(request: Request): Promise<Response> {
    const { day, add } = (await request.json()) as { day: string; add?: Partial<Counts> }
    // One at a time: a new day reads the bucket, and another request must not come in between.
    return this.state.blockConcurrencyWhile(async () => {
      let held = await this.held()
      // A send begun before midnight and counted after it goes in the new day: the count never goes back.
      if (!held || held.day < day) {
        const counts = countsFrom((await (await this.env.SAMPLES.get(`count/${day}`))?.text()) ?? 'null')
        if (held && add) await this.write(held)
        held = { day, counts }
      }
      if (add) {
        held = { day: held.day, counts: plus(held.counts, add) as Counts }
        await this.state.storage.put('held', held)
        if ((await this.state.storage.getAlarm()) === null) await this.state.storage.setAlarm(Date.now() + WRITTEN_WITHIN)
      }
      return Response.json(held.counts)
    })
  }
  /** The time to write has come. A failure of the bucket is thrown: Cloudflare calls again. */
  async alarm(): Promise<void> {
    const held = await this.held()
    if (held) await this.write(held)
  }
  async held(): Promise<{ day: string; counts: Counts } | undefined> {
    return (await this.state.storage.get('held')) as { day: string; counts: Counts } | undefined
  }
  async write({ day, counts }: { day: string; counts: Counts }): Promise<void> {
    await this.env.SAMPLES.put(`count/${day}`, JSON.stringify(counts))
  }
}
