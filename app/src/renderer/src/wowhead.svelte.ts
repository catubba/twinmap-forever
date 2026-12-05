// Open on Wowhead (M28-F3): the page of a thing of the map, of a quest or of an item opens in the Web panel when the
// workspace open has one (its tab brought in front), else in the browser of the computer; on a phone, in a new tab.
import { wowheadUrl, type Wowhead } from '../../shared/wowhead'
import { front, frame } from './frame.svelte'
import { inApp } from './web'

/** An address asked of the Web panel: n goes up with each ask, so the same address asked again opens again. */
export const webAsked = $state({ url: '', n: 0 })

export function openWowhead(page: Wowhead): void {
  const url = wowheadUrl(page)
  if (inApp && frame.spaces.length && !frame.missing.includes('web')) {
    front('web')
    webAsked.url = url
    webAsked.n++
  } else void window.twinmap.openWebOutside(url)
}
