// Where one goes from a zone into another: on foot, through a tunnel, by a lift, the tram or a portal. Worked out by
// design/gates (M21-F12, build 1.60.1.71619) from the game's own terrain (which zone each chunk belongs to), its buildings
// and its AreaTrigger table, and from the walking grid of resources/nav: the places on the border of two zones that one
// walks to from the low ground of both with no steep climb. A zone in the middle of a long open border has its sign on
// the road.
import { unitsOfWorld, type Point } from './geo'
import type { Continent, GameMap } from './maps'

/** The zones that meet there (three at a corner), by the game's number of their maps, and the place in yards of the world: north, west. */
type Exit = readonly [zones: readonly number[], north: number, west: number]

export const ZONE_EXITS: readonly Exit[] = [
  [[1416, 1424], 203, -673], // Alterac Mountains / Hillsbrad Foothills
  [[1416, 1424], 251, -1206], // Alterac Mountains / Hillsbrad Foothills
  [[1416, 1421], 426, 529], // Alterac Mountains / Silverpine Forest
  [[1416, 1422], 864, -1485], // Alterac Mountains / Western Plaguelands
  [[1417, 1424], -840, -1596], // Arathi Highlands / Hillsbrad Foothills
  [[1417, 1437], -2360, -2503], // Arathi Highlands / Wetlands
  [[1440, 1447], 2814, -3793], // Ashenvale / Azshara
  [[1440, 1448], 3562, -1516], // Ashenvale / Felwood
  [[1440, 1442], 1771, -673], // Ashenvale / Stonetalon Mountains
  [[1418, 1432], -6006, -3307], // Badlands / Loch Modan
  [[1418, 2548], -7431, -3435], // Badlands / Riverglades
  [[1418, 1427], -6937, -2074], // Badlands / Searing Gorge
  [[1419, 1435], -10671, -2981], // Blasted Lands / Swamp of Sorrows
  [[1428, 1433, 2548], -8665, -2663], // Burning Steppes / Redridge Mountains / Riverglades
  [[1428, 2548], -7566, -3148], // Burning Steppes / Riverglades
  [[1439, 1440], 4072, 498], // Darkshore / Ashenvale
  [[1439, 1440], 4271, 1087], // Darkshore / Ashenvale
  [[1430, 1431], -10472, -1636], // Deadwind Pass / Duskwood
  [[1430, 1435], -10559, -2328], // Deadwind Pass / Swamp of Sorrows
  [[1443, 1444], -2464, 2320], // Desolace / Feralas
  [[1443, 2652], -2185, 1604], // Desolace / Shen'dralas
  [[1443, 2652], -1962, 1333], // Desolace / Shen'dralas
  [[1426, 1455], -5043, -784], // Dun Morogh / Ironforge
  [[1426, 1432], -5608, -2496], // Dun Morogh / Loch Modan
  [[1426, 1432], -4876, -2392], // Dun Morogh / Loch Modan
  [[1411, 1454], 1397, -4366], // Durotar / Orgrimmar
  [[1411, 1413], 314, -3769], // Durotar / The Barrens
  [[1431, 1433], -9906, -1700], // Duskwood / Redridge Mountains
  [[1431, 1434], -11300, -370], // Duskwood / Stranglethorn Vale
  [[1431, 1436], -10870, 633], // Duskwood / Westfall
  [[1429, 1433], -9620, -1731], // Elwynn Forest / Redridge Mountains
  [[1429, 1453], -9079, 426], // Elwynn Forest / Stormwind City
  [[1429, 1436], -9795, 832], // Elwynn Forest / Westfall
  [[1448, 1450], 7065, -2121], // Felwood / Moonglade
  [[1448, 1452], 7001, -2193], // Felwood / Winterspring
  [[1424, 1425], -100, -1795], // Hillsbrad Foothills / The Hinterlands
  [[1432, 1437], -4573, -2695], // Loch Modan / Wetlands
  [[1412, 1443], -657, 561], // Mulgore / Desolace
  [[1412, 1442], -370, -107], // Mulgore / Stonetalon Mountains
  [[1412, 1413], -2344, -1532], // Mulgore / The Barrens
  [[1412, 1456], -1301, 193], // Mulgore / Thunder Bluff: lift
  [[1412, 1456], -1026, -41], // Mulgore / Thunder Bluff: lift
  [[1433, 2548], -8840, -3100], // Redridge Mountains / Riverglades
  [[1433, 1435], -9596, -3769], // Redridge Mountains / Swamp of Sorrows
  [[1427, 1428], -7399, -1102], // Searing Gorge / Burning Steppes
  [[1427, 1432], -6133, -2360], // Searing Gorge / Loch Modan
  [[1421, 1424], -585, 641], // Silverpine Forest / Hillsbrad Foothills
  [[1442, 1443], 370, 1803], // Stonetalon Mountains / Desolace
  [[1453, 1455], -8346, 514], // Stormwind City / Ironforge: tram
  [[1453, 1455], -4840, -1330], // Stormwind City / Ironforge: tram
  [[1446, 1449], -8251, -2074], // Tanaris / Un'Goro Crater
  [[1438, 1457], 8799, 970], // Teldrassil / Darnassus: portal
  [[1438, 1457], 9947, 2630], // Teldrassil / Darnassus: portal
  [[1438, 1457], 9986, 1994], // Teldrassil / Darnassus
  [[1413, 1440], 1333, -2257], // The Barrens / Ashenvale
  [[1413, 1440], 1700, -3769], // The Barrens / Ashenvale
  [[1413, 1445], -3690, -2464], // The Barrens / Dustwallow Marsh
  [[1413, 1454], 1676, -3936], // The Barrens / Orgrimmar
  [[1413, 1442], -235, -848], // The Barrens / Stonetalon Mountains
  [[1413, 1441], -4666, -1839], // The Barrens / Thousand Needles: lift
  [[1441, 1444], -4271, -768], // Thousand Needles / Feralas
  [[1441, 1446], -6826, -3769], // Thousand Needles / Tanaris
  [[1420, 1421], 1540, 601], // Tirisfal Glades / Silverpine Forest
  [[1420, 1458], 1692, 768], // Tirisfal Glades / Undercity: tunnel
  [[1420, 1458], 1875, 235], // Tirisfal Glades / Undercity
  [[1420, 1422], 1715, -792], // Tirisfal Glades / Western Plaguelands
  [[1449, 1451], -6229, -474], // Un'Goro Crater / Silithus
  [[1422, 1423], 1930, -2599], // Western Plaguelands / Eastern Plaguelands
  [[1422, 1425], 808, -2408], // Western Plaguelands / The Hinterlands
  [[1452, 2482], 4565, -3936], // Winterspring / Mount Hyjal
]

/** The ones of a continent, in map units, with the names of their zones as the game has them in its language. */
export function exitsOf(maps: GameMap[], continent: Continent): (Point & { name: string })[] {
  const zones = new Map(maps.map((m) => [m.id, m]))
  return ZONE_EXITS.flatMap(([ids, north, west]) => {
    const meet = ids.flatMap((id) => zones.get(id) ?? [])
    return meet.length === ids.length && meet[0]!.continent === continent ? [{ ...unitsOfWorld(north, west), name: meet.map((m) => m.name).join(' / ') }] : []
  })
}
