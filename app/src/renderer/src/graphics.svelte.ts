// What the 3D view draws, as the player chose it in Settings > Graphics (M23-F1, design/ui.md section 6): each a switch,
// kept by this window as the arrow is (arrow.svelte.ts), so a phone chooses its own. They start on in the app with a
// graphics card, whichever it is, and off where the view is drawn by the processor and on a phone or tablet: the 3D view
// of before. Measured in M23-F5: a phone's card reads no DXT, and with the buildings on the view falls to 12-25 frames a
// second with next to none of them shown; trees and objects alone halve its frames when the view moves. The live demo of
// the site (M31) shows what the app shows: all of them on, trees few, dungeons in 3D too, wherever there is a card.
import type { Density } from '../../shared/props'
import { demo, inApp } from './web'

// The test of terrain3d.ts: the browser refuses a context that needs the graphics card.
const software = (): boolean => !document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
/** Whether the 3D view starts with all there is: in the app, with a graphics card. */
export const starts = (): boolean => (inApp || demo) && !software()

const DENSITY_NAMES: readonly Density[] = ['few', 'some', 'many']
export { DENSITY_NAMES }

const on = (key: string, start: () => boolean): boolean => {
  const kept = localStorage.getItem(key)
  return kept ? kept === 'on' : start()
}
const kept = localStorage.getItem('density') as Density | null
export const graphics = $state({
  buildings: on('buildings', starts),
  trees: on('trees', starts),
  density: kept && DENSITY_NAMES.includes(kept) ? kept : inApp ? 'some' : ('few' as Density),
  objects: on('objects', starts),
  /** The NPCs of quests and services up close (M36-F5). Who had set the graphics before they came starts as with the buildings, so Low stays Low; none in the demo, whose site has no models of them. */
  npcs: on('npcs', () => !demo && starts() && on('buildings', starts)),
  /** Those NPCs move as they stand (M36-F7), asked for by the user with a switch of its own: it keeps a still view drawing. Quality leaves it as it is. */
  npcsMove: on('npcsMove', () => true),
  /** The ground's own textures up close (M23-F8). */
  ground: on('ground', starts),
  /** Dungeons and raids in the 3D view (M23-F23): "3D Dungeon (Experimental)", off until the player turns it on; on in the demo. */
  dungeons: on('dungeons', () => demo && !software()),
  /** The light of the game's hour of the day (M23-F10): colours only, nothing to load, on everywhere. */
  daynight: on('daynight', () => true),
})

/**
 * How much of the graphics card's memory the 3D view takes, in MB, as measured switch by switch (M23-F20,
 * design/graphics/vram-trial.js: Windows' count of the card's own memory the app's graphics process holds, the most of
 * Stormwind, Ironforge and Goldshire): a part that is always there, a part that grows with the pixels of the window, and
 * what each switch adds. Day and night and the dungeons add nothing.
 */
export const COSTS = { base: 150, megapixel: 125, buildings: 90, trees: 15, objects: 50, npcs: 30, ground: 15 } as const

/** The memory of the card the view takes with these switches, in a window of so many pixels of the card (rounded to 10 MB). */
export function cardMemory(g: Pick<typeof graphics, 'buildings' | 'trees' | 'objects' | 'npcs' | 'ground'>, pixels: number): number {
  const mb = COSTS.base + (COSTS.megapixel * pixels) / 1e6 + (g.buildings ? COSTS.buildings : 0) + (g.trees ? COSTS.trees : 0) + (g.objects ? COSTS.objects : 0) + (g.npcs ? COSTS.npcs : 0) + (g.ground ? COSTS.ground : 0)
  return Math.round(mb / 10) * 10
}

export function setGraphics(to: Partial<typeof graphics>): void {
  Object.assign(graphics, to)
  for (const key of ['buildings', 'trees', 'objects', 'npcs', 'npcsMove', 'ground', 'dungeons', 'daynight'] as const) localStorage.setItem(key, graphics[key] ? 'on' : 'off')
  localStorage.setItem('density', graphics.density)
}
