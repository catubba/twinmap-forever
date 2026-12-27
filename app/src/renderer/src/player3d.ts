// The player's own character on the 3D view (M36-F12), where the arrow is: in what it wears now (characterOf,
// shared/character.ts), made by the app the first time that is asked for (main/characters.ts). The arrow knows the place, the
// floor and the way it faces, and puts it there (arrow3d.ts); this has its model, and how much of it shows. As long as it
// does not all show, the arrow does (sharing): from afar, while it is made, and when it cannot be.
// The user's choices on the prototype and its preview: design/ROADMAP.md, M36-F9 and F12.
// It moves as the NPCs do, with their switch (Animated NPCs): as it stands, and as it walks, runs and swims, at the pace of
// the arrow (M36-F13; which move, and how fast: shared/player-moves.ts). On a mount the two are one model, whose moves are
// the mount's. A ghost is seen through.
import * as THREE from 'three'
import { sharing, type Shows } from '../../shared/character'
import { grownAt, MOVE_WITHIN } from '../../shared/people3d'
import { moveFor, placeOf, rateOf, RESTS, STAND, type Pace } from '../../shared/player-moves'
import { firstRow, frameAt } from '../../shared/props'
import { fadeModel, standModel, type Model3d, type Models } from './models3d'
import { still } from './motion'
import { AGAIN, GOES_ON, MOVES, SIZE } from './npcs3d'

/** Yards from the camera from which it is made ready: farther than it comes in. */
const READY = 450
/** Milliseconds it takes to come in once its model is there. */
const COMES = 300
/** Milliseconds it takes to go from one move into another. The next change waits for its end. */
const INTO = 200
/** How much of a ghost shows. */
const GHOST = 0.5
/** How deep one that swims is in the water, of its height: its head out, its back at the surface; with the arrow under it, which lies on the water, on top of that. */
const DEEP = 0.7, ON_ARROW = 0.25

/** How it goes now: pace over a while, for the move to be told; speed at this moment, in yards a second, for its feet to keep to the ground. */
export interface Goes {
  pace: Pace
  speed: number
  swims: boolean
  ghost: boolean
}

export class Player3d {
  readonly group = new THREE.Group()
  /** Whether it moves as it stands, or stays as it is. */
  moving = true
  /** How it goes: the map tells at every frame (Map.svelte). */
  going: Goes = { pace: RESTS, speed: 0, swims: false, ghost: false }
  private heading = 0
  private gait = STAND // the game's number of the move it is at
  private at = 0 // the place of that move among the model's
  private from: { at: number; moment: number } | null = null // the move before it, while it goes into this one
  private since = -Infinity
  private who = ''
  private path: string | null = null
  private model: Model3d | null = null
  private worn: string | null = null // the path of the model
  private loading = false
  private tried = -Infinity
  private came = 0
  private shown = 0
  private far = 0 // yards from the camera
  private size = SIZE // it gets no smaller on the view from farther away, as the NPCs
  private stands = ''
  private moment = 0
  private moved = 0

  constructor(private models: Pick<Models, 'load' | 'dispose'>) {}

  /** What it is to be: a path of characterOf, null for none. In other clothes it stays as it was until the new ones are made; another character does not. */
  wear(path: string | null, who: string): void {
    if (path === this.path && who === this.who) return
    if (!path || who !== this.who) this.leave()
    this.path = path
    this.who = who
    this.tried = -Infinity
  }

  /** At each frame, so many yards from the camera: how much of it shows, and of the arrow. */
  step(shows: Shows, yards: number, now: number): { character: number; arrow: number } {
    if (this.path && this.path !== this.worn && !this.loading && yards < READY && now - this.tried > AGAIN) this.load(this.path, now)
    const share = sharing(shows, yards, this.model ? (now - this.came) / COMES : 0)
    this.shown = share.character
    this.far = yards
    this.size = SIZE * grownAt(yards)
    return share
  }

  /** Puts it there, as step() told, turned to a heading in degrees clockwise from north. What it was drawn as, for the view to be drawn again when that changes. */
  stand(x: number, y: number, z: number, heading: number): string {
    this.heading = heading
    const seen = this.shown * (this.going.ghost ? GHOST : 1), as = this.shown ? [this.worn, x.toFixed(3), y.toFixed(3), z.toFixed(3), heading.toFixed(2), seen.toFixed(3), this.size.toFixed(2)].join() : ''
    if (as === this.stands || !this.model) return as
    this.stands = as
    fadeModel(this.model, seen)
    if (this.shown) standModel(this.model, x, y, z, (-heading * Math.PI) / 180, this.size)
    return as
  }

  /** None on the view: the character is not on this map. */
  hide(): void {
    this.shown = 0
    this.stand(0, 0, 0, 0)
  }

  /** The height of the top of its head over its feet, in yards; 0 while it does not show. */
  get tall(): number {
    return this.shown && this.model ? (this.model.head.low + this.model.head.tall) * this.size : 0
  }

  /** Yards its feet are under the surface of the water it swims in, or under the arrow on it. */
  deep(onArrow: boolean): number {
    return this.tall * (onArrow ? ON_ARROW : DEEP)
  }

  /** As Npcs.move, after it: drawn also when the NPCs moved, so that both keep to the same frames; at every frame while it goes from one move into another. From far away it moves only when the view is drawn anyway. */
  move(camera: THREE.Camera, now: number, drawn: boolean): boolean {
    if (!this.moving && this.at && this.model) {
      // turned off meanwhile: it stands
      this.at = this.moment = 0
      this.gait = STAND
      this.from = null
      this.pose(0)
      return true
    }
    if (!this.moving || !this.shown || !this.model?.bones || (!drawn && (this.far > MOVE_WITHIN || (!this.from && now - this.moved < MOVES))) || still()) return false
    const on = Math.min(now - this.moved, GOES_ON), moves = this.model.head.moves!
    this.moved = now
    if (this.from && now - this.since >= INTO) this.from = null
    if (!this.from) {
      this.gait = moveFor(this.going.pace, this.heading, this.going.swims, this.gait)
      const at = placeOf(moves, this.gait)
      if (at !== this.at) {
        this.from = { at: this.at, moment: this.moment }
        this.since = now
        // from one gait into the other the feet go on from where they are; from standing, from the start
        this.moment = this.at && at ? (this.moment / moves[this.at]!.ms) * moves[at]!.ms : 0
        this.at = at
      }
    }
    const going = (at: number): number => on * rateOf(moves[at]!, this.going.speed, this.size)
    this.moment += going(this.at)
    if (this.from) this.from.moment += going(this.from.at)
    this.pose(this.from ? 1 - (now - this.since) / INTO : 0)
    return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(this.model.meshes[0]!.boundingSphere!)
  }

  private pose(left: number): void {
    const { bones, head } = this.model!, moves = head.moves
    if (!bones || !moves) return
    bones.uPose.value.fromArray(frameAt(moves[this.at]!, this.moment, firstRow(moves, this.at)))
    if (this.from) bones.uFrom.value.fromArray(frameAt(moves[this.from.at]!, this.from.moment, firstRow(moves, this.from.at)))
    bones.uLeft.value = left
  }

  private load(path: string, now: number): void {
    this.loading = true
    this.tried = now
    void this.models
      .load(path)
      .catch(() => null)
      .then((model) => {
        this.loading = false
        // something else is asked for meanwhile: the next step() does
        if (path !== this.path) return void (model && this.models.dispose(model))
        const had = !!this.model
        this.leave()
        if (!model) return
        this.model = model
        this.worn = path
        if (!had) this.came = performance.now()
        // it takes up the move the one before it was at: other clothes, a mount
        this.at = this.moving && model.head.moves ? placeOf(model.head.moves, this.gait) : 0
        this.from = null
        this.pose(0)
        for (const mesh of model.meshes) {
          mesh.count = 1
          mesh.visible = false
          mesh.renderOrder = 1 // after the outline of the arrow (arrow3d.ts), which is seen through a wall and never over it
          this.group.add(mesh)
        }
      })
  }

  private leave(): void {
    if (this.model) this.models.dispose(this.model)
    this.model = this.worn = null
    this.stands = ''
  }
}
