import { expect, test } from 'vitest'
import { addonRoutesFrom, applyAddonRoute, stopOn } from './addon-route'
import type { GameMap } from './maps'
import { noRoute, type Route } from './route'

const zone = { id: 1429, name: 'Elwynn Forest', parent: 0, level: 'zone', continent: 0, rect: { minX: 0, maxX: 1000, minY: 0, maxY: 1000 }, area: 12 } as GameMap
const maps = [zone]
const goldshire = { map: 1429, x: 42.1, y: 65.9, title: 'Goldshire' }
const northshire = { map: 1429, x: 48.2, y: 42.0, title: 'Northshire' }
const stop = (s: typeof goldshire) => stopOn(zone, s.x, s.y, s.title)!
const player = (): Route => ({ stops: [stop(goldshire)], next: 0, sent: false })
const owned = (id = 'Questmeister'): Route => ({ stops: [stop(goldshire), stop(northshire)], next: 0, sent: false, owner: id })

test('the section of an addon route is checked, and a broken stop is left out', () => {
  expect(addonRoutesFrom(null)).toEqual([])
  expect(addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [goldshire, { map: 1 }, northshire], next: 2 }] })).toEqual([
    { id: 'Questmeister', stops: [goldshire, northshire], next: 2 },
  ])
  expect(addonRoutesFrom({ all: [{ id: 'Questmeister', none: true }, { id: 'Questmeister', stops: [goldshire] }] })).toEqual([{ id: 'Questmeister', none: true }])
  expect(addonRoutesFrom({ all: [{ id: 'Questmeister', next: 2 }] })).toEqual([{ id: 'Questmeister', next: 2 }])
  expect(addonRoutesFrom({ all: [{ id: 'Questmeister', advance: true }] })).toEqual([{ id: 'Questmeister', advance: true }])
  expect(addonRoutesFrom({ all: [{ id: '', stops: [goldshire] }, { stops: [goldshire] }] })).toEqual([])
})

test('an addon fills an empty route, and Next stop is the first remaining stop', () => {
  const asked = addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [goldshire, northshire], next: 1 }] })
  const route = applyAddonRoute(noRoute(), asked, maps)
  expect(route.owner).toBe('Questmeister')
  expect(route.stops.map((s) => s.name)).toEqual(['Goldshire', 'Northshire'])
  expect(route.next).toBe(0)
  expect(route.stops[0]).toEqual(stop(goldshire))
})

test('an addon never replaces a route the player made, nor one of another addon', () => {
  const asked = addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [northshire] }] })
  expect(applyAddonRoute(player(), asked, maps)).toEqual(player())
  expect(applyAddonRoute(owned('Other'), asked, maps)).toEqual(owned('Other'))
})

test('an addon replaces, advances and clears only the route it set', () => {
  const mine = owned()
  const replaced = applyAddonRoute(mine, addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [northshire, goldshire], next: 2 }] }), maps)
  expect(replaced.stops.map((s) => s.name)).toEqual(['Northshire', 'Goldshire'])
  expect(replaced.next).toBe(1)
  expect(replaced.owner).toBe('Questmeister')
  expect(applyAddonRoute(mine, addonRoutesFrom({ all: [{ id: 'Questmeister', next: 2 }] }), maps).next).toBe(1)
  expect(applyAddonRoute(mine, addonRoutesFrom({ all: [{ id: 'Questmeister', advance: true }] }), maps).next).toBe(1)
  expect(applyAddonRoute(mine, addonRoutesFrom({ all: [{ id: 'Questmeister', none: true }] }), maps)).toEqual(noRoute())
  expect(applyAddonRoute(mine, addonRoutesFrom({ all: [{ id: 'Other', none: true }] }), maps)).toEqual(mine)
})

test('the same list again leaves a route already sent as it is; an addon turned off is not taken', () => {
  const sent: Route = { ...owned(), sent: true, t: 9 }
  expect(applyAddonRoute(sent, addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [goldshire, northshire], next: 1 }] }), maps)).toBe(sent)
  expect(applyAddonRoute(noRoute(), addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [goldshire] }] }), maps, ['Questmeister'])).toEqual(noRoute())
})

test('without the maps nothing is placed yet', () => {
  expect(applyAddonRoute(noRoute(), addonRoutesFrom({ all: [{ id: 'Questmeister', stops: [goldshire] }] }), [])).toEqual(noRoute())
})
