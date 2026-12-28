// The character's arrow as the player chose it in Settings > Appearance (M21-F1): its colour and its size, of the one
// drawn first (look.ts), on the 2D map and on the 3D view alike; and what shows there up close on the 3D view, the arrow,
// the character or both (M36-F12). Kept by this window, as the side of the map is: a
// phone chooses its own.
import { SHOWS, type Shows } from '../../shared/character'
import { starts } from './graphics.svelte'
import { ARROW, ARROW_SIZES } from './look'
import { demo } from './web'

const keptColour = localStorage.getItem('arrow-colour'),
  keptSize = Number(localStorage.getItem('arrow-size')),
  keptShows = localStorage.getItem('arrow-shows') as Shows | null
export const arrow = $state({
  colour: keptColour && /^#[0-9a-f]{6}$/i.test(keptColour) ? keptColour : ARROW.colour,
  size: ARROW_SIZES.includes(keptSize) ? keptSize : ARROW.size,
  /** The arrow alone to start with where the 3D view starts without its buildings (graphics.svelte.ts), and always in the demo, whose site has no models of characters. */
  shows: demo ? 'arrow' : keptShows && SHOWS.includes(keptShows) ? keptShows : starts() ? 'both' : ('arrow' as Shows),
})

export function setArrow(to: Partial<typeof arrow>): void {
  Object.assign(arrow, to)
  localStorage.setItem('arrow-colour', arrow.colour)
  localStorage.setItem('arrow-size', String(arrow.size))
  if (to.shows) localStorage.setItem('arrow-shows', to.shows)
}
