// The panels of other addons (TwinmapAPI.v1), on the main process's side: what came off the strip is checked (shared/ext.ts)
// and told to the window and the phones, which say which panels they have in sight; those are asked of the game, and no
// other. What an addon sends goes nowhere else: not in the record, not in what is sent for Help improve or the app's health.
import { addonOf, extAsks, offersOf, shownOf, type ExtAddon, type ExtKept, type ExtPanel, type ExtShown, type ExtTold } from '../shared/ext'
import type { GameState } from '../shared/game'

// The addon tells what the others offer 5 s after its interface started, and nothing when there are none: heard for this
// long without it, none runs on this character.
const QUIET = 15_000
// A panel out of sight is asked for this long all the same: back in a moment, as when tabs are gone through, it needs not
// come whole again. A phone says what it shows more often than this (App.svelte), so one gone asks for nothing.
export const LINGER = 30_000
const ASK_EVERY = 250

const NONE: ExtAddon[] = []

interface Host {
  kept: () => ExtKept
  keep: (kept: ExtKept) => void
  /** The panels in the workspaces of the computer. */
  open: () => string[]
  tell: (told: ExtTold) => void
  /** Sends the part "ext" to the game; false while there is no way to it. */
  ask: (part: { open: Record<string, number> }) => boolean
}

export interface Ext {
  /** Takes what the link knows now: told on only when something in it changed. */
  look: (state: GameState, now: number) => void
  /** The panels a screen has in sight, by their id: the window until it says otherwise, a phone for a while. */
  sight: (ids: unknown, now: number, phone?: boolean) => void
  /** An addon turned on or off in Settings. */
  turn: (id: unknown, on: unknown) => void
  told: () => ExtTold
  /** The way to the game was made again, and it has heard of no panel. */
  again: () => void
  /** The names learned since they were last written. */
  flush: () => void
}

const names = (a: ExtAddon): ExtAddon => ({ id: a.id, title: a.title, panels: a.panels.map(({ id, title }) => ({ id, title })) })
const ids = (all: ExtAddon[]): string => all.map((a) => `${a.id} ${a.panels.map((p) => p.id).sort().join(' ')}`).sort().join('\n')

export function startExt(host: Host): Ext {
  const { off: turned, known: before } = host.kept()
  let off = turned, known = before, written = ids(before)
  let here: ExtAddon[] | null = null
  let section: unknown, offers: ExtAddon[] | null = null
  let state: GameState | null = null, seen: unknown[] = []
  let inSight: string[] = []
  const until = new Map<string, number>()
  let asks = extAsks(), waiting: { open: Record<string, number> } | null = null, askedAt = -Infinity
  // A panel is checked once for each time it comes.
  const checked = new WeakMap<ExtPanel, ExtShown>()
  let told: ExtTold = { addons: known, known: false, off, open: host.open(), panels: {} }

  const keep = (): void => {
    written = ids(known)
    host.keep({ off, known })
  }

  // The addons running on the character in game, from the section of this run of its interface; null while not known.
  const running = (s: GameState): ExtAddon[] | null => {
    const since = s.since ?? 0
    if (s.sections.ext !== undefined && (s.updatedAt.ext ?? 0) >= since) {
      if (s.sections.ext !== section) offers = offersOf((section = s.sections.ext))
      return offers
    }
    return s.sections.char?.name && !s.sections.pos?.combat && (s.updatedAt.pos ?? 0) - since > QUIET ? NONE : null
  }

  const shown = (id: string, held: string[]): ExtShown | undefined => {
    const panel = state?.ext && Object.hasOwn(state.ext, id) ? state.ext[id]! : undefined
    if (!panel || !panel.rev) return undefined // none came, or only a piece that does not follow
    let out = checked.get(panel)
    if (!out) checked.set(panel, (out = shownOf(panel)))
    return panel.slot && held.includes(panel.slot) ? { ...out, held: true } : out
  }

  const tell = (): void => {
    const open = host.open(), pos = state?.sections.pos
    const held = pos?.combat && Array.isArray(pos.held) ? pos.held : []
    const panels = Object.fromEntries([...new Set([...open, ...inSight])].flatMap((id) => {
      const it = off.includes(addonOf(id)) ? undefined : shown(id, held)
      return it ? [[id, it]] : []
    }))
    const on = new Set((here ?? []).map((a) => a.id))
    told = { addons: [...(here ?? []).map((a) => ({ ...a, here: true })), ...known.filter((a) => !on.has(a.id))], known: here !== null, off, open, panels }
    host.tell(told)
  }

  const ask = (now: number): void => {
    askedAt = now
    for (const [id, end] of until) if (end <= now) until.delete(id)
    const wanted = [...new Set([...inSight, ...until.keys()])].filter((id) => !off.includes(addonOf(id)))
    waiting = asks(wanted, state?.ext ?? {}, now) ?? waiting
    if (waiting && host.ask(waiting)) waiting = null
  }

  return {
    look(latest, now) {
      state = latest
      const layout = host.open(), pos = state.sections.pos
      const news = [state.ext, running(state), pos?.combat ? pos.held?.join() : undefined, off, layout]
      if (news.some((x, i) => x !== seen[i])) {
        seen = news
        here = news[1] as ExtAddon[] | null
        if (here) {
          // Of those that do not run here, the ones the player has something to do with: turned off, or with a panel in a workspace.
          const on = new Set(here.map((a) => a.id))
          known = [...here.map(names), ...known.filter((a) => !on.has(a.id) && (off.includes(a.id) || layout.some((id) => addonOf(id) === a.id)))]
          if (ids(known) !== written) keep()
        }
        tell()
      }
      if (now - askedAt >= ASK_EVERY) ask(now)
    },
    sight(given, now, phone) {
      const there = new Set([...host.open(), ...told.addons.flatMap((a) => a.panels.map((p) => p.id))])
      const asked = (Array.isArray(given) ? given : []).filter((id): id is string => typeof id === 'string' && there.has(id))
      for (const id of phone ? asked : inSight) until.set(id, now + LINGER)
      if (!phone) inSight = asked
      ask(now)
    },
    turn(id, on) {
      if (typeof id !== 'string' || !told.addons.some((a) => a.id === id)) return
      off = on === true ? off.filter((x) => x !== id) : [...new Set([...off, id])]
      keep()
      tell()
    },
    told: () => told,
    again() {
      asks = extAsks()
      waiting = null
    },
    flush() {
      if (JSON.stringify(host.kept().known) !== JSON.stringify(known)) keep()
    },
  }
}
