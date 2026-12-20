// The panels of other addons as they come on the strip (the addon's Lane.lua), and what the app asks of them.
// A message has the panel whole or what changed since the one before; here they are put together again. What the blocks
// and the rows may hold is not looked at here.

export type ExtRow = Record<string, unknown> & { key: string }
export type ExtBlock = Record<string, unknown> & { rows?: ExtRow[] }

/** A panel as the app has it: its blocks, of which revision, and when that came. lost: a message was missed, and it stays as it was until it comes whole. */
export interface ExtPanel {
  rev: number
  blocks: ExtBlock[]
  at: number
  lost?: boolean
}

const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const keyed = (v: unknown): v is ExtRow => table(v) && (typeof v.key === 'string' || typeof v.key === 'number')
const rowsOf = (v: unknown): ExtRow[] => list(v).filter(keyed).map((r) => (typeof r.key === 'string' ? r : { ...r, key: String(r.key) }))

function blockOf(v: unknown): ExtBlock | null {
  if (!table(v)) return null
  return 'rows' in v ? { ...v, rows: rowsOf(v.rows) } : v
}

/** A block with rows and what changed of it: f its other fields, s the rows new or changed, g the keys gone, o the order of all. */
function changed(was: ExtBlock, change: Record<string, unknown>): ExtBlock {
  const gone = new Set(list(change.g).map(String)), set = new Map(rowsOf(change.s).map((r) => [r.key, r]))
  const rows = was.rows!.filter((r) => !gone.has(r.key)).map((r) => {
    const now = set.get(r.key)
    set.delete(r.key)
    return now ?? r
  })
  rows.push(...set.values())
  if (Array.isArray(change.o)) {
    const at = new Map(change.o.map((key, i) => [String(key), i]))
    rows.sort((a, b) => (at.get(a.key) ?? Infinity) - (at.get(b.key) ?? Infinity))
  }
  return { ...(table(change.f) ? change.f : Object.fromEntries(Object.entries(was).filter(([k]) => k !== 'rows'))), rows }
}

/** The panels with a message taken in; the same object when it says nothing new. One that does not follow from what the app has marks its panel lost. */
export function withMessage(held: Record<string, ExtPanel>, message: unknown, now: number): Record<string, ExtPanel> {
  if (!table(message) || typeof message.id !== 'string' || typeof message.r !== 'number') return held
  const { id, r } = message, was = Object.hasOwn(held, id) ? held[id] : undefined
  if (Array.isArray(message.w)) return { ...held, [id]: { rev: r, blocks: message.w.map((b): ExtBlock => blockOf(b) ?? {}), at: now } }
  if (was && r === was.rev) return held // the last one, said once more
  if (!was || message.b !== was.rev || typeof message.n !== 'number') return { ...held, [id]: { rev: was?.rev ?? 0, blocks: was?.blocks ?? [], at: was?.at ?? now, lost: true } }
  const blocks = was.blocks.slice(0, message.n)
  for (const c of list(message.c)) {
    const [i, what] = list(c), old = typeof i === 'number' ? was.blocks[i - 1] : undefined
    if (typeof i !== 'number' || i < 1 || i > message.n || !table(what)) continue
    // A change of the rows has none of the fields of a block: every block has its type.
    blocks[i - 1] = !('type' in what) && old?.rows ? changed(old, what) : (blockOf(what) ?? {})
  }
  return { ...held, [id]: { rev: r, blocks, at: now } }
}

/** A panel lost is asked whole again after this long, when it still has not come. */
const ASK_AGAIN = 20_000

/**
 * The part "ext" of the way to the game: which panels are open, each with a number that goes up when it is to come whole.
 * Given the open ones and what the app has, the part to send, or null while it is as it was sent.
 */
export function extAsks(): (open: readonly string[], held: Record<string, ExtPanel>, now: number) => { open: Record<string, number> } | null {
  let sent: Record<string, number> = {}, last = 0
  const askedAt = new Map<string, number>()
  return (open, held, now) => {
    const ask: Record<string, number> = {}
    for (const id of open) {
      const again = held[id]?.lost && now - (askedAt.get(id) ?? -Infinity) >= ASK_AGAIN
      if (id in sent && !again) ask[id] = sent[id]!
      else (ask[id] = ++last), askedAt.set(id, now)
    }
    if (JSON.stringify(ask) === JSON.stringify(sent)) return null
    sent = ask
    return { open: ask }
  }
}
