// What the panels of the auction and the live demo of the site (M32-F7) say to each other: the panels tell which house is
// on show and whether they are in sight, and ask for the box where the visitor writes a character. Set by demo-auction.ts
// and demo.ts; in the app nothing sets them and nothing calls them.
import type { House } from '../../shared/ah'

export const demoAh = {
  /** The house on show, or none (Castor has none); whether a panel of the auction is in sight; whose house it is. */
  show: (_house: House | null, _inSight: boolean, _who: string | null): void => {},
  /** Opens the box where a character's name is written. */
  write: (): void => {},
}

/** Texts of the auction in the demo, approved word for word in M32-F2 (design/demo/m32-texts.md). */
// ponytail: English only until the language files take them (auction.demo.*), with the rest of the demo's own character
export const DEMO_TEXT = {
  noPrices: 'No prices for Castor',
  noPricesWhy: "Castor is not a real character, so it has no auction house. Write your own character's name to see the prices of its house.",
  write: 'Write your character',
  onlyApp: 'Only in the app',
  auctions: 'Blizzard does not share the auctions a character has up. In the app this comes from your game.',
}
