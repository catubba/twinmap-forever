// The looks of the player's characters as Blizzard gave them (shared/player-look.ts), in a file beside the settings. One is
// asked for only when the player says so in Settings: the name and the region go to our server (server/src/index.ts,
// /look), which asks Blizzard. Nothing here asks by itself, not even for one whose time is over: that one is deleted.
import { readFileSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { LOOK_REGIONS, lookFrom, looksFrom, type KeptLooks, type LookFailure } from '../shared/player-look'

const LOOKS_FROM = 'https://api.twinmap.app/look'
const HOUR = 3_600_000

/** known: whether a character is one of the player's (it has a sheet). tell: the looks, at every change. to: another server, for trials. */
export function startLooks(file: string, known: (key: string) => boolean, tell: (looks: KeptLooks) => void, to = LOOKS_FROM, now = Date.now): { all: () => KeptLooks; ask: (key: unknown, region: unknown) => Promise<LookFailure | null>; forget: (key: unknown) => void; stop: () => void } {
  let looks: KeptLooks = {}, text = ''
  try {
    text = readFileSync(file, 'utf8')
    looks = looksFrom(JSON.parse(text), now())
  } catch {
    // none yet
  }
  const keep = (next: KeptLooks): void => {
    looks = next
    text = JSON.stringify(looks)
    try {
      writeAtomic(file, text)
    } catch {
      // kept for this run only
    }
    tell(looks)
  }
  /** Those kept their time go, from the file too. */
  const drop = (): void => {
    const left = looksFrom(looks, now())
    if (Object.keys(left).length < Object.keys(looks).length) keep(left)
  }
  if (text && JSON.stringify(looks) !== text) keep(looks)
  const timer = setInterval(drop, HOUR)
  timer.unref?.()
  const forget = (key: unknown): void => {
    if (typeof key === 'string' && Object.hasOwn(looks, key)) keep(Object.fromEntries(Object.entries(looks).filter(([k]) => k !== key)))
  }

  return {
    all: () => looks,
    forget,
    stop: () => clearInterval(timer),
    async ask(key, region) {
      if (typeof key !== 'string' || !known(key) || typeof region !== 'string' || !LOOK_REGIONS.includes(region)) return 'notFound'
      let answer: Response, said: unknown
      try {
        answer = await fetch(to, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ region: region.toLowerCase(), name: key }), signal: AbortSignal.timeout(30_000) })
        said = await answer.json().catch(() => null)
      } catch {
        return 'noAnswer'
      }
      const look = answer.ok ? lookFrom(said) : null
      if (look) {
        if (known(key)) keep({ ...looks, [key]: { look, at: now() } }) // not one forgotten meanwhile
        return null
      }
      // No such character, or no longer shared: what was kept of it goes too, as Blizzard's terms ask. A server from before /look says the same of the path.
      if (answer.status === 404 || answer.status === 400) return forget(key), 'notFound'
      if (answer.status === 429) return 'tooMany'
      if (answer.status !== 503) return 'noAnswer'
      return (said as { error?: unknown } | null)?.error === 'off' ? 'off' : 'busy'
    },
  }
}
