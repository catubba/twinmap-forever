// A route or a point the player sent to the game: every screen plans its journey afresh from where
// the character is now. Told by the app to every screen, its own window and a phone alike.
import type { ChosenPin, RefreshNotice } from '../../shared/refresh-route'

let count = $state(0)
let chosen = $state.raw<ChosenPin | null>(null)

function take(sent: RefreshNotice): void {
  chosen = sent !== 'route' && sent?.kind === 'pin' ? { pin: sent.pin, route: sent.route, seen: false } : null
  count++
}

window.twinmap.onRefresh?.(take)

export const refresh = {
  get count() {
    return count
  },
  get chosen() {
    return chosen
  },
  set chosen(to: ChosenPin | null) {
    chosen = to
  }
}

/** The player sent the route, or a point, to the game: this screen and the others refresh. */
export function routesSent(sent: RefreshNotice): void {
  take(sent)
  void window.twinmap.refreshRoutes?.(sent)
}
