// node --test server/prices/cn.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { china, dayWith, hoursWith, likely } from './cn.ts'
import { regions, type Listing, type Store } from './prices.ts'
import { FEWEST, houseOf, HOUSES, listingOfScan, scanFrom, waitingKey } from './scan.ts'

const NOW = Date.parse('2026-12-23T12:00:00Z'), HOUR = 3_600_000
/** A store in memory. */
function memory(): Store & { kept: Map<string, string> } {
  const kept = new Map<string, string>()
  return { kept, get: async (key) => kept.get(key) ?? null, put: async (key, body) => void kept.set(key, body), list: async (prefix) => [...kept.keys()].filter((key) => key.startsWith(prefix)), delete: async (key) => void kept.delete(key) }
}
/** The items of a scan: 400 items alone, each at this price, and one of the Eagle. */
const itemsAt = (price: number, count = 400): string => [...Array.from({ length: count }, (_, i) => `${i + 1} 0:${price},3`), '6567 0:100,3 12718:250,2'].join(';')
const scan = (more: object = {}): string => JSON.stringify({ scan: 1, v: '1.12.0', at: NOW / 1000 - 60, region: 'CN', rs: '普通', side: 'A', items: itemsAt(100), ...more })
const wait = (store: Store, at: number, items: string, house = 111): Promise<void> => store.put(waitingKey(house, at / 1000), JSON.stringify({ items }))
const run = async (store: Store, now: number): Promise<string[]> => {
  const lines: string[] = []
  assert.equal(await china(store, now, (line) => void lines.push(line)), 0, lines.join('\n'))
  return lines
}
const file = (store: ReturnType<typeof memory>, key: string) => JSON.parse(store.kept.get(key)!)

test('a scan is read, and anything that is not one is refused, with what is wrong', () => {
  assert.deepEqual(scanFrom(scan(), NOW), { house: 111, at: NOW / 1000 - 60, items: itemsAt(100) })
  for (const [why, texts] of Object.entries({ form: {
    'not JSON': 'scan', 'null': 'null', 'a list': '[]',
    'something more': scan({ name: 'Castor' }), 'another version': scan({ scan: 3 }), 'no version of the addon': scan({ v: 'mine' }),
  }, region: { 'another region': scan({ region: 'EU' }) }, house: {
    'no ruleset': scan({ rs: undefined }), 'a ruleset nobody knows': scan({ rs: '../../eu/111' }), 'no such side': scan({ side: 'toString' }),
  }, time: {
    'from the future': scan({ at: NOW / 1000 + 301 }), 'eight days old': scan({ at: NOW / 1000 - 8 * 86_400 }), 'half a second': scan({ at: NOW / 1000 - 0.5 }), 'a time in words': scan({ at: '1' }),
  }, few: { 'too few kinds': scan({ items: itemsAt(100, FEWEST - 3) }) }, items: {
    'no items': scan({ items: '' }), 'items in a list': scan({ items: ['1 0:1,1'] }),
    'a price of nothing': scan({ items: `${itemsAt(100)};9 0:0,1` }), 'none on sale': scan({ items: `${itemsAt(100)};9 0:5,0` }), 'a price too high': scan({ items: `${itemsAt(100)};9 0:100000000000,1` }),
    'a price below zero': scan({ items: `${itemsAt(100)};9 0:-5,1` }), 'words among the items': scan({ items: `${itemsAt(100)};Castor 0:5,1` }), 'an item with no kind': scan({ items: `${itemsAt(100)};9` }), 'an end left open': scan({ items: `${itemsAt(100)};` }),
  } })) for (const [what, text] of Object.entries(texts)) assert.equal(scanFrom(text, NOW), why, what)
  assert.equal(typeof scanFrom(scan({ items: itemsAt(100, FEWEST - 2) }), NOW), 'object', 'the fewest kinds are enough')
})

test('the rulesets and the houses are those of the app', () => {
  const app = readFileSync(new URL('../../app/src/shared/ah.ts', import.meta.url), 'utf8')
  const numbers = new Map([...app.match(/const HOUSES[^{]*{(.*)}/)![1]!.matchAll(/(\d+): \[(\d+), (\d+), (\d+)\]/g)].map((m) => [m[1], m.slice(2).map(Number)]))
  const rulesets = [...app.matchAll(/{ id: (\d+), key: '\w+', names: \[(.*)\] }/g)]
  assert.equal(rulesets.length, 4)
  for (const [, id, names] of rulesets) for (const [, name] of names!.matchAll(/'([^']+)'/g)) assert.deepEqual(['A', 'H', 'N'].map((side) => houseOf(name, side)), numbers.get(id), name)
  assert.equal(HOUSES.size, 12)
})

test('the kinds of a scan have the keys of the prices, and a kind told twice is no scan', () => {
  assert.deepEqual(listingOfScan('6567 0:100,3 12718:250,2;2589 0:12,400'), { '6567': [[100, 3]], '6567:12718': [[250, 2]], '2589': [[12, 400]] })
  assert.equal(listingOfScan('6567 0:100,3 0:90,1'), null)
  assert.equal(listingOfScan('6567 0:100,3;6567 0:90,1'), null)
})

test('a new scan becomes the prices of its house; an older one changes nothing; both are taken away', async () => {
  const store = memory()
  await wait(store, NOW - 2 * HOUR, itemsAt(100))
  await wait(store, NOW - HOUR, itemsAt(110))
  await run(store, NOW)
  assert.equal(file(store, 'prices/cn/111.json').snapshot, '2026-12-23T11:00:00.000Z', 'the newest')
  assert.deepEqual(file(store, 'prices/cn/111.json').items['6567:12718'], [[250, 2]])
  await wait(store, NOW - 1.5 * HOUR, itemsAt(105))
  const before = new Map(store.kept)
  await run(store, NOW)
  assert.deepEqual([...store.kept].filter(([key]) => !key.endsWith('index.json')), [...before].filter(([key]) => !key.endsWith('index.json') && !key.includes('/scans/')))
  assert.deepEqual(file(store, 'prices/cn/index.json').houses, [{ id: 111, name: 'Alliance Auction House', snapshot: '2026-12-23T11:00:00.000Z', items: 402 }])
})

test('a scan that is not likely is left out, and the one before it taken', async () => {
  const store = memory()
  await wait(store, NOW - 3 * HOUR, itemsAt(100))
  await run(store, NOW)
  await wait(store, NOW - 2 * HOUR, itemsAt(120))
  await wait(store, NOW - HOUR, itemsAt(1))
  assert.ok((await run(store, NOW)).includes('cn 111: 1 scans not likely'))
  assert.equal(file(store, 'prices/cn/111.json').snapshot, '2026-12-23T10:00:00.000Z')
  // After a day with no other scan the prices of before say no more.
  await wait(store, NOW + 23 * HOUR, itemsAt(1))
  await run(store, NOW + 23 * HOUR)
  assert.deepEqual(file(store, 'prices/cn/111.json').items['1'], [[1, 3]])
})

test('a scan stopped before its end changes only what it read, until a whole one', async () => {
  const store = memory(), stop = (at: number, items: string): Promise<void> => store.put(waitingKey(111, at / 1000, true), JSON.stringify({ items }))
  const listing = () => file(store, 'prices/cn/111.json')
  await wait(store, NOW - 5 * HOUR, itemsAt(100))
  await run(store, NOW)
  const hours = store.kept.get('prices/cn/111/hours.json')
  // Two of them, and one from before the whole one: of each kind the newest price; what they have not stays as it was.
  await stop(NOW - HOUR, '1 0:120,1;2 0:120,1;9999 0:5,1')
  await stop(NOW - 2 * HOUR, '2 0:110,1;3 0:110,1')
  await stop(NOW - 6 * HOUR, '4 0:90,1')
  await run(store, NOW)
  const one = listing(), at = (h: number): number => (NOW - h * HOUR) / 1000
  assert.equal(one.snapshot, '2026-12-23T07:00:00.000Z')
  assert.deepEqual([one.items['1'], one.items['2'], one.items['3'], one.items['4'], one.items['9999']], [[[120, 1]], [[120, 1]], [[110, 1]], [[100, 3]], [[5, 1]]])
  assert.deepEqual(one.newer, { '1': at(1), '2': at(1), '3': at(2), '9999': at(1) })
  assert.equal(Object.keys(one.items).length, 403)
  assert.equal(store.kept.get('prices/cn/111/hours.json'), hours, 'the hours are of the whole ones')
  // A whole one in between takes away what is older than itself, and only that.
  await wait(store, NOW - 1.5 * HOUR, itemsAt(105))
  await run(store, NOW)
  assert.deepEqual(listing().newer, { '1': at(1), '2': at(1), '9999': at(1) })
  assert.deepEqual([listing().items['1'], listing().items['3']], [[[120, 1]], [[105, 3]]])
  await wait(store, NOW, itemsAt(107))
  await run(store, NOW)
  assert.ok(!('newer' in listing()) && !listing().items['9999'])
  // Not of this house: none of its kinds are here, or their prices are far from ours.
  await stop(NOW + HOUR, '5001 0:1,1;5002 0:1,1;5003 0:1,1')
  await stop(NOW + 2 * HOUR, '1 0:1,1;2 0:1,1')
  assert.ok((await run(store, NOW + 2 * HOUR)).includes('cn 111: 2 scans not likely'))
  assert.ok(!('newer' in listing()))
})

test('a house with no whole scan has the parts there are, until the first whole one, even one from before them', async () => {
  const store = memory(), stop = (at: number, items: string): Promise<void> => store.put(waitingKey(111, at / 1000, true), JSON.stringify({ items }))
  const listing = () => file(store, 'prices/cn/111.json'), index = () => file(store, 'prices/cn/index.json').houses[0]
  await stop(NOW - 3 * HOUR, '1 0:100,1;2 0:100,1')
  await run(store, NOW - 3 * HOUR)
  assert.ok(listing().part && index().part)
  await stop(NOW - 2 * HOUR, '2 0:110,1;5000 0:7,1;5001 0:7,1;5002 0:7,1;5003 0:7,1')
  await stop(NOW - 4 * HOUR, '1 0:90,1;6000 0:7,1')
  await run(store, NOW - 2 * HOUR)
  assert.deepEqual([listing().items['1'], listing().items['2'], listing().items['5000'], listing().items['6000']], [[[100, 1]], [[110, 1]], [[7, 1]], [[7, 1]]])
  assert.ok(listing().part)
  await wait(store, NOW - 2.5 * HOUR, itemsAt(105))
  await run(store, NOW)
  assert.equal(listing().snapshot, '2026-12-23T09:30:00.000Z')
  assert.ok(!('part' in listing()) && !('part' in index()))
  assert.deepEqual([listing().items['1'], listing().items['2'], listing().items['5000'], listing().items['6000']], [[[105, 3]], [[110, 1]], [[7, 1]], undefined])
  assert.deepEqual(file(store, 'prices/cn/111/hours.json').hours, ['2026-12-23T09:30:00.000Z'])
})

test('likely: a third of the kinds still there, half of those within twice the price', () => {
  const of = (prices: number[]): Listing => Object.fromEntries(prices.flatMap((price, i) => (price ? [[String(i + 1), [[price, 1]]]] : [])))
  const before = of([100, 100, 100, 100, 100, 100])
  assert.ok(likely(before, of([200, 50, 0, 0, 0, 0])))
  assert.ok(!likely(before, of([100, 0, 0, 0, 0, 0, 100, 100])), 'too few still there: a scan cut short')
  assert.ok(likely(before, of([100, 100, 900, 900, 0, 0])))
  assert.ok(!likely(before, of([100, 201, 49, 0, 0, 0])), 'too many far from before')
})

test('the typical price is the median of the lowest of 24 hours, from the fourth scan', async () => {
  const store = memory()
  const hours = async (at: number, price: number) => {
    await wait(store, at, itemsAt(price))
    await run(store, at)
    return file(store, 'prices/cn/111/hours.json')
  }
  await hours(NOW - 30 * HOUR, 90) // more than a day before the others: not counted
  await hours(NOW - 3 * HOUR, 100)
  await hours(NOW - 2 * HOUR, 140)
  const three = await hours(NOW - HOUR, 120)
  assert.deepEqual(three.keys['1'], [[100, 0, 3], [140, 0, 3], [120, 0, 3]], 'empty with three')
  assert.deepEqual(file(store, 'prices/cn/111/2026-12-23.json').keys['1'], [100, 0, 3, 3])
  const four = await hours(NOW, 110)
  assert.equal(four.hours.length, 4)
  assert.deepEqual(four.keys['1'].at(-1), [110, 120, 3], 'the higher of the two in the middle')
  assert.deepEqual(file(store, 'prices/cn/111/2026-12-23.json').keys['1'], [100, 120, 3, 4])
})

test('a day keeps the typical price it had when a scan has none', () => {
  const one: Listing = { '1': [[10, 1]] }, at = '2026-12-23T20:00:00.000Z'
  const day = dayWith({ day: '2026-12-23', hours: ['2026-12-23T01:00:00.000Z'], keys: { '1': [8, 9, 1, 1] } }, at, one, hoursWith(null, at, one))
  assert.deepEqual(day.keys['1'], [8, 9, 1, 2])
})

test('nothing stays past 30 days: the days, and a house nobody scanned', async () => {
  const store = memory()
  assert.deepEqual(await run(store, NOW), [])
  assert.equal(store.kept.size, 0, 'with no scan ever, nothing is written')
  await wait(store, NOW, itemsAt(100))
  await wait(store, NOW, itemsAt(100), 114)
  await run(store, NOW)
  await wait(store, NOW + 29 * 24 * HOUR, itemsAt(100), 114)
  await run(store, NOW + 31 * 24 * HOUR)
  assert.deepEqual([...store.kept.keys()].sort(), ['prices/cn/114.json', 'prices/cn/114/2027-01-21.json', 'prices/cn/114/hours.json', 'prices/cn/index.json'])
})

test('a house that fails keeps its scans and its place in the index, and the others go on', async () => {
  const store = memory()
  await wait(store, NOW - HOUR, itemsAt(100))
  await run(store, NOW)
  await wait(store, NOW, itemsAt(100))
  await wait(store, NOW, itemsAt(100), 114)
  const put = store.put
  store.put = async (key, body) => {
    if (key === 'prices/cn/111.json') throw new Error('R2 failed')
    return put(key, body)
  }
  assert.equal(await china(store, NOW, () => {}), 1)
  assert.deepEqual(file(store, 'prices/cn/index.json').houses.map((h: { id: number; snapshot: string }) => [h.id, h.snapshot]), [[111, '2026-12-23T11:00:00.000Z'], [114, '2026-12-23T12:00:00.000Z']])
  assert.ok(store.kept.has(waitingKey(111, NOW / 1000)))
  store.put = put
  await run(store, NOW)
  assert.equal(file(store, 'prices/cn/111/hours.json').hours.length, 2, 'taken once, not twice')
  assert.deepEqual(file(store, 'prices/cn/111/2026-12-23.json').keys['1'], [100, 0, 3, 2])
})

test('the files have the shape of those of a region of Blizzard', async () => {
  const store = memory(), real = globalThis.fetch
  const auctions = [{ item: { id: 1 }, quantity: 3, buyout: 300 }, { item: { id: 6567, bonus_lists: [12718] }, quantity: 2, buyout: 500 }]
  globalThis.fetch = async (url) => Response.json({ auctions: String(url).includes('/auctions/?') ? [{ id: 111, name: 'Alliance Auction House' }] : String(url).includes('commodities') ? [] : auctions }, { headers: { 'last-modified': new Date(NOW).toUTCString() } })
  try {
    assert.equal(await regions(['eu'], 'bearer', store, () => {}, 0), 0)
  } finally {
    globalThis.fetch = real
  }
  await wait(store, NOW, itemsAt(100))
  await run(store, NOW)
  // The names of the fields and the kind of every value; of the items, those both have.
  const shape = (value: unknown): unknown => (Array.isArray(value) ? value.map(shape) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([key]) => !/^\d/.test(key) || key === '1' || key === '6567:12718').map(([key, of]) => [key, shape(of)])) : typeof value)
  for (const name of ['111.json', '111/hours.json', '111/2026-12-23.json', 'index.json']) {
    const [cn, eu] = [file(store, `prices/cn/${name}`), file(store, `prices/eu/${name}`)]
    assert.deepEqual(shape(cn), shape(eu), name)
    assert.deepEqual(Object.keys(cn), Object.keys(eu), name)
  }
})
