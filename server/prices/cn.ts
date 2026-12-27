// The prices of the Chinese servers, which Blizzard gives nobody: from the scans of the players (scan.ts) that
// api.twinmap.app/auction left in the bucket. Run by the Action of the prices after the other regions, once an hour, because
// the hours of a house are 14 MB and the Worker has 10 ms. Of each house it takes the newest scan that is likely, writes
// the files of prices.ts under prices/cn, and throws away every scan that waited.
//
// Two things are not as in the other regions, because a scan has only the lowest price of a kind and how many there are:
//   a listing has one lot for each kind;
//   the typical price is the median of the lowest of the scans of the last 24 hours, and 0, for none, under 4 scans. That
//   of a day is the last one of the day.
// A scan stopped before its end (scan.ts) changes only the prices it has: the listing says the time of each of them in newer,
// and its snapshot stays that of the last whole scan, which takes away every price older than itself. A house with no
// whole scan yet has the first of those as its listing, marked part. The hours and the days are of the whole scans alone, but
// for that first one.
//   node --env-file=<file with the R2_ values> server/prices/cn.ts        (or DRY=<folder> in place of the bucket)
import type { DayFile, HoursFile, Listing as ListingFile } from '../../app/src/shared/ah'
import { folder, nextDay, nextHours, r2, stale, type Listing, type Store } from './prices.ts'
import { HOUSES, listingOfScan } from './scan.ts'

const DAY = 86_400_000
const SCANS = 4 // of the last 24 hours, for a typical price
const TRIED = 50 // scans of a house read in one run, from the newest: a flood of false ones must not take the whole hour
// Between two snapshots of the same house up to 23 hours apart (five European houses, 23 December 2026) at least 52% of the
// kinds were still on sale, and at least 78% of those within twice or half the price.
const STILL = 1 / 3
const NEAR = 1 / 2

/** Whether a scan can be of the same house as the listing before it: enough of its kinds are still there, and enough of those at a price not far from before. still: the share still there. */
export function likely(before: Listing, now: Listing, share = STILL): boolean {
  const all = Object.keys(before), still = all.filter((key) => now[key])
  const near = still.filter((key) => now[key]![0]![0] <= before[key]![0]![0] * 2 && now[key]![0]![0] * 2 >= before[key]![0]![0])
  return still.length >= all.length * share && near.length >= still.length * NEAR
}

/** The middle one, the higher of two. */
const median = (prices: number[]): number => prices.sort((a, b) => a - b)[prices.length >> 1]!

/** When a price of a listing was read, in seconds. */
const readAt = (listing: ListingFile, key: string): number => listing.newer?.[key] ?? Date.parse(listing.snapshot) / 1000

/** The listing with prices read at another time put in: of each kind the later of the two. whole: the scan is of all the house, and what it has not is gone, but for what was read after it. */
export function merged(kept: ListingFile, at: number, items: Listing, whole: boolean): ListingFile {
  const { part, newer: _, ...of } = kept
  const out: ListingFile = whole ? { ...of, snapshot: new Date(at * 1000).toISOString(), items: { ...items } } : { ...of, ...(part ? { part } : {}), items: { ...kept.items } }
  const newer: Record<string, number> = whole ? {} : { ...kept.newer }
  for (const [key, lots] of Object.entries(whole ? kept.items : items)) {
    const read = whole ? readAt(kept, key) : at
    if (read <= (whole ? at : key in kept.items ? readAt(kept, key) : part ? 0 : Date.parse(kept.snapshot) / 1000)) continue
    out.items[key] = lots
    newer[key] = read
  }
  return Object.keys(newer).length ? { ...out, newer } : out
}

/** The hours with this scan at the end, and only those of the 24 hours before it. */
export function hoursWith(old: HoursFile | null, at: string, listing: Listing): HoursFile {
  const recent = (old?.hours ?? []).map((hour) => Date.parse(at) - Date.parse(hour) < DAY)
  const only = <T>(row: T[]): T[] => row.filter((_, i) => recent[i])
  const hours = nextHours(old && { hours: only(old.hours), keys: Object.fromEntries(Object.entries(old.keys).map(([key, row]) => [key, only(row)])) }, at, listing)
  for (const key of Object.keys(listing)) {
    const row = hours.keys[key]!
    row.at(-1)![1] = hours.hours.length >= SCANS ? median(row.flatMap((point) => (point ? [point[0]] : []))) : 0
  }
  return hours
}

/** The day with this scan in it; its typical price is that of the last scan that had one. */
export function dayWith(old: DayFile | null, at: string, listing: Listing, hours: HoursFile): DayFile {
  const day = nextDay(old, at.slice(0, 10), at, listing)
  for (const key of Object.keys(listing)) day.keys[key]![1] = hours.keys[key]!.at(-1)![1] || (old?.keys[key]?.[1] ?? 0)
  return day
}

/** Every house with scans waiting; one line of the log for each. Gives how many houses failed: their scans wait for the next run. */
export async function china(store: Store, now: number, log: (line: string) => void): Promise<number> {
  const read = async <T>(key: string): Promise<T | null> => JSON.parse((await store.get(key)) ?? 'null') as T | null
  const keys = await store.list('prices/cn/'), today = new Date(now).toISOString().slice(0, 10)
  if (!keys.length) return 0
  let failed = 0
  const houses: { id: number; name: string; snapshot: string; items: number; part?: true }[] = []
  for (const [id, name] of HOUSES) {
    const base = `prices/cn/${id}`, of = keys.filter((key) => key === `${base}.json` || key.startsWith(`${base}/`))
    const secondsOf = (key: string): number => Number.parseInt(key.slice(`${base}/scans/`.length))
    const stopped = (key: string): boolean => key.endsWith('-part.json')
    const waiting = of.filter((key) => key.startsWith(`${base}/scans/`)).sort((a, b) => secondsOf(b) - secondsOf(a))
    /** The hours and the day with this scan in them, written; how many scans the hours have. anew: without the hours of before. */
    const history = async (at: string, items: Listing, anew: boolean): Promise<number> => {
      const dayKey = `${base}/${at.slice(0, 10)}.json`
      const hours = hoursWith(anew ? null : await read(`${base}/hours.json`), at, items), day = dayWith(await read(dayKey), at, items, hours)
      await store.put(`${base}/hours.json`, JSON.stringify(hours))
      await store.put(dayKey, JSON.stringify(day))
      return hours.hours.length
    }
    try {
      let kept = await read<ListingFile>(`${base}.json`)
      let refused = 0, changed = false
      for (const key of waiting.filter((key) => !stopped(key)).slice(0, TRIED)) {
        const at = new Date(secondsOf(key) * 1000).toISOString()
        if (kept && !kept.part && at <= kept.snapshot) break // and so are those after it
        const items = listingOfScan((await read<{ items: string }>(key))?.items ?? '')
        // Prices a day old say little of those of now: after a day without scans, any is taken.
        if (!items || !Object.keys(items).length || (kept && Date.parse(at) - Date.parse(kept.snapshot) < DAY && !likely(kept.items, items, kept.part ? 0 : STILL))) {
          refused++
          continue
        }
        // The hours of a part may be later than this scan, and those of a listing go forward.
        const hours = await history(at, items, !!kept?.part)
        kept = kept ? merged(kept, secondsOf(key), items, true) : { region: 'cn', house: id, name, snapshot: at, items }
        changed = true
        log(`cn ${id} ${name}: scan of ${at}, ${Object.keys(items).length} keys, ${hours} scans in 24 hours`)
        break
      }
      for (const key of waiting.filter(stopped).slice(0, TRIED)) {
        const at = secondsOf(key), iso = new Date(at * 1000).toISOString()
        if (kept && !kept.part && iso <= kept.snapshot) break
        const items = listingOfScan((await read<{ items: string }>(key))?.items ?? '')
        // Its kinds must be of the house, as those of a whole one; of a house known only in part, just the prices of those in both.
        if (!items || !Object.keys(items).length || (kept && Date.parse(iso) - Date.parse(kept.snapshot) < DAY && !likely(items, kept.items, kept.part ? 0 : STILL))) {
          refused++
          continue
        }
        if (!kept) await history(iso, items, false)
        kept = kept ? merged(kept, at, items, false) : { region: 'cn', house: id, name, snapshot: iso, items, part: true }
        changed = true
        log(`cn ${id} ${name}: part of a scan of ${iso}, ${Object.keys(items).length} keys, ${Object.keys(kept.newer ?? {}).length} newer than the listing`)
      }
      // The listing last: until it is written, the next run takes the same scans again.
      if (kept && changed) await store.put(`${base}.json`, JSON.stringify(kept))
      if (refused) log(`cn ${id}: ${refused} scans not likely`)
      for (const key of waiting) await store.delete(key)
      if (!kept) continue
      if (Object.values(kept.newer ?? {}).reduce((last, at) => Math.max(last, at * 1000), Date.parse(kept.snapshot)) < now - 30 * DAY) {
        for (const key of of) await store.delete(key)
        log(`cn ${id}: no scan for 30 days, taken away`)
      } else houses.push({ id, name, snapshot: kept.snapshot, items: Object.keys(kept.items).length, ...(kept.part ? { part: true as const } : {}) })
    } catch (error) {
      failed++
      log(`cn ${id} failed: ${(error as Error).message}`)
      const was = (await read<{ houses: typeof houses }>('prices/cn/index.json').catch(() => null))?.houses.find((house) => house.id === id)
      if (was) houses.push(was)
    }
  }
  await store.put('prices/cn/index.json', JSON.stringify({ region: 'cn', made: new Date(now).toISOString(), houses }))
  for (const key of stale(keys, today)) await store.delete(key)
  return failed
}

if (import.meta.main) {
  const e = process.env
  if (!e.DRY && (!e.R2_ACCOUNT_ID || !e.R2_ACCESS_KEY_ID || !e.R2_SECRET_ACCESS_KEY)) throw new Error('R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are wanted, or DRY')
  const store = e.DRY ? folder(e.DRY) : r2(e.R2_ACCOUNT_ID!, e.R2_ACCESS_KEY_ID!, e.R2_SECRET_ACCESS_KEY!)
  if (await china(store, Date.now(), (line) => console.log(line))) process.exitCode = 1
}
