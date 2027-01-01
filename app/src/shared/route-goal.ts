// Which goal Twinmap plans its own journey to, when another addon set the route.
import type { Route } from './route'

export interface PlanGoal<P> {
  pin: P
}

/**
 * The goal of the journey Twinmap plans without Shortest Path.
 * A route another addon set is the goal even before it is sent to the game: the addon set it for the
 * player to follow, and "not sent" only means the game has not been given it yet. A point the game
 * follows by itself wins over it only when the player chose that point after the addon's route came
 * (followChosenSince): a point chosen before, or kept from an earlier session, is not a choice against
 * this route. An addon's route that was sent to the game keeps the old rule too: its next stop is the goal.
 * A route the player made keeps the old rule: its next stop, unless it has not been sent
 * and the game follows a point of its own.
 */
export function planGoalOf<P, F extends PlanGoal<P>>(route: Route, stop: F | null, followed: F | null, followChosenSince: boolean): F | null {
  if (stop && route.owner) return followed && followChosenSince && !route.sent ? followed : stop
  if (stop && (route.sent || !followed)) return stop
  return followed
}

/**
 * Whether the point the game follows by itself was chosen after the route of another addon came.
 * Only a change seen while the link was already live, and after the follow state was already known
 * on that link, counts. On start, after a link drop or a /reload, the route comes back from kept.json
 * before the link is live, and the followed point arrives later: that arrival is not a choice.
 * The follow section is absent until a pin has ever been followed, so once the link has been live
 * for `settle` ms (longer than the addon's 30 s resend) with no follow section, "none followed" is known.
 */
export interface FollowWatch {
  liveSince: number | null
  known: boolean
  follow: string
  route: string
  chosenSince: boolean
}

export const followWatch = (): FollowWatch => ({ liveSince: null, known: false, follow: '', route: '', chosenSince: false })

export function watchFollow(w: FollowWatch, now: number, live: boolean, followTold: boolean, follow: string, route: string, settle: number): FollowWatch {
  if (!live) return { ...w, liveSince: null, known: false }
  const liveSince = w.liveSince ?? now
  const known = followTold || now - liveSince >= settle
  if (!w.known || !known) {
    // Not known yet, or just became known: this is the baseline, not a change.
    return { liveSince, known, follow: known ? follow : '', route, chosenSince: w.chosenSince }
  }
  let chosenSince = w.chosenSince
  if (route !== w.route) chosenSince = false
  else if (follow !== w.follow) chosenSince = follow !== '' && route !== ''
  return { liveSince, known, follow, route, chosenSince }
}
