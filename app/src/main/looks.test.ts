import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { startLooks } from './looks'
import { LOOK_KEPT, type KeptLooks } from '../shared/player-look'

const LOOK = { race: 7, sex: 0, choices: [1177, 1213] }, KEY = 'Castor Twinmap'
const ends: (() => void)[] = []
afterEach(() => ends.splice(0).forEach((end) => end()))

/** The app beside a server here that plays /look, giving these answers in turn. */
async function app(answers: [number, unknown][], kept?: unknown): Promise<ReturnType<typeof startLooks> & { asked: { body: unknown; headers: Record<string, unknown> }[]; told: KeptLooks[]; file: string; clock: { now: number }; known: Set<string> }> {
  const folder = mkdtempSync(join(tmpdir(), 'looks-')), file = join(folder, 'looks.json'), asked: { body: unknown; headers: Record<string, unknown> }[] = [], told: KeptLooks[] = [], clock = { now: 1_800_000_000_000 }, known = new Set([KEY])
  if (kept !== undefined) writeFileSync(file, JSON.stringify(kept))
  const server: Server = createServer((request, response) => {
    let text = ''
    request.on('data', (d) => (text += d)).on('end', () => {
      asked.push({ body: JSON.parse(text), headers: request.headers })
      const [status, body] = answers.shift()!
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
    })
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const looks = startLooks(file, (key) => known.has(key), (all) => told.push(all), `http://127.0.0.1:${(server.address() as AddressInfo).port}/look`, () => clock.now)
  ends.push(() => (looks.stop(), server.close(), rmSync(folder, { recursive: true, force: true })))
  return { ...looks, asked, told, file, clock, known }
}
const onDisk = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))

test('nothing is asked until it is told to; then the name and the region alone go, and the look is kept', async () => {
  const a = await app([[200, LOOK]])
  expect(a.asked).toEqual([])
  expect(await a.ask(KEY, 'EU')).toBeNull()
  expect(a.asked.map((one) => one.body)).toEqual([{ region: 'eu', name: KEY }])
  expect(a.asked[0]!.headers.origin).toBeUndefined() // the server refuses a page of the web by it
  expect(a.all()).toEqual({ [KEY]: { look: LOOK, at: a.clock.now } })
  expect(a.told.at(-1)).toEqual(a.all())
  expect(onDisk(a.file)).toEqual(a.all())
})

test('one that is not a character of the player, or of a region not asked about, does not leave', async () => {
  const a = await app([])
  for (const [key, region] of [['Pollux Twinmap', 'EU'], [KEY, 'KR'], [KEY, null], [7, 'EU']]) expect(await a.ask(key, region)).toBe('notFound')
  expect(a.asked).toEqual([])
})

test('asked again, the new look takes the place of the old one; removed, it is gone from the file', async () => {
  const after = { ...LOOK, choices: [1177, 1201] }, a = await app([[200, LOOK], [200, after]])
  await a.ask(KEY, 'EU')
  a.clock.now += 1000
  await a.ask(KEY, 'EU')
  expect(a.all()[KEY]).toEqual({ look: after, at: a.clock.now })
  a.forget(KEY)
  expect([a.all(), onDisk(a.file), a.told.at(-1)]).toEqual([{}, {}, {}])
})

test('what went wrong is told, and what was kept stays, except of a character no longer there', async () => {
  const a = await app([[200, LOOK], [429, {}], [503, { error: 'off' }], [503, { error: 'try again later' }], [502, {}], [200, { race: 'x' }], [404, { error: 'not found' }]])
  await a.ask(KEY, 'EU')
  for (const failure of ['tooMany', 'off', 'busy', 'noAnswer', 'noAnswer']) {
    expect(await a.ask(KEY, 'EU')).toBe(failure)
    expect(a.all()[KEY]?.look).toEqual(LOOK)
  }
  expect(await a.ask(KEY, 'EU')).toBe('notFound')
  expect([a.all(), onDisk(a.file)]).toEqual([{}, {}])
})

test('one kept its 30 days is deleted from the file at the start, with nothing asked', async () => {
  const old = { look: LOOK, at: 1_800_000_000_000 - LOOK_KEPT }, a = await app([], { [KEY]: old })
  expect([a.all(), onDisk(a.file), a.asked]).toEqual([{}, {}, []])
})
