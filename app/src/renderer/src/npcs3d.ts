// The NPCs of the 3D view (M36-F5): who has a pin on the map (a quest to take or to hand in, a service) stands there as in
// the game, near the camera. Turned on and off in Settings > Graphics (graphics.svelte.ts). Each is one model
// (main/npcs.ts), made the first time it is asked for; where it stands, how high and which way it faces: shared/npc-stand.ts.
// The user's choices on the prototype and its preview (design/ROADMAP.md, M36-F2 and F5): twice the size of the game, for
// it to be told from the usual height, and no smaller on the view from farther away; how far they show: shared/people3d.ts.
// The pin rises from the feet to over the head as they come in; under a roof the pin alone, as before.
// They move as they stand (M36-F7): a view that is still is drawn MOVES apart for them, as long as one is near on it.
import * as THREE from 'three'
import { npcsShown, npcStanding, type Standing } from '../../shared/npc-stand'
import { MIDDLE_YARDS } from '../../shared/inside'
import { grownAt, MOVE_WITHIN } from '../../shared/people3d'
import { frameAt } from '../../shared/props'
import { fadeModel, Models, standModel, type Model3d } from './models3d'
import { still } from './motion'

/** How many times the size of the game, near the camera: the player's character too (player3d.ts). */
export const SIZE = 2
const LOADING = 3
/** Yards from the camera from which a model is let go: farther than it comes in, so a view that turns back reads nothing twice. */
const LEFT = 450
/** By how much the size of one far away changes before it is written to the card again, and not at each frame of a view that moves: less than a pixel of it. */
const GROWS = 0.04
/** Milliseconds one takes to come in once its model is there. */
const COMES = 300
/** Milliseconds after which one that could not be made is asked for again, the player's character too (player3d.ts): the game may have been writing its files. */
export const AGAIN = 30_000
/** Milliseconds after which a still view looks again: the ground and the buildings they stand on come in meanwhile. */
const LOOK_AGAIN = 500
/** Yards under the ground from which one is in a city or a cave inside it, not in a dip of the ground. */
const SUNK = 6
/** Milliseconds after which a view that is otherwise still is drawn again for those that move: 15 times a second, a little less for the screen to be ready. */
export const MOVES = 1000 / 15 - 4
/** Milliseconds one goes on at most from a frame to the next: after a pause it takes up from where it was. */
export const GOES_ON = 200

/** An NPC with a pin: who, and where the pin is in the view's yards. */
export interface Pinned {
  who: number
  x: number
  z: number
}

interface Person extends Pinned {
  as: Standing
  state: 'waiting' | 'loading' | 'in' | 'none'
  model?: Model3d
  /** Yards from the camera, and how large it is drawn there, of the size of its model. */
  far: number
  size: number
  /** The height of its feet, and whether that is inside the ground. */
  y: number
  sunk: boolean
  /** When its model was last asked for. */
  tried: number
  /** When its model came, and how much of it shows: 0 not at all. */
  came: number
  shown: number
  /** How far it is in how it stands, in milliseconds: each from a moment of its own, or a row of guards would breathe as one. */
  moment: number
}

const keyOf = (x: number, z: number): string => `${Math.round(x)} ${Math.round(z)}`

/** What the view tells of a place: the ground, where one stands (a street, a floor), the height a building inside the ground there is cut at now (null: none on show), and whether the buildings are drawn. */
export interface Place {
  ground(x: number, z: number): number
  stand(x: number, z: number): number
  cut(x: number, z: number): number | null
  buildings(): boolean
}

export class Npcs {
  readonly group = new THREE.Group()
  private readonly models: Models
  private on = true
  private world: number | null = null
  private people = new Map<string, Person>()
  private loading = 0
  private from = new THREE.Vector3(Infinity, 0, 0)
  private looked = 0
  private moved = 0
  /** Whether they move as they stand, or stay as they are. */
  moving = true
  moves = MOVES // changed by the trials (design/npc-models/idle-trial.js)
  private again = false // chosen again though the camera is still: the list changed, a model came, one is coming in

  constructor(
    renderer: THREE.WebGLRenderer,
    over: THREE.Plane,
    private place: Place,
  ) {
    this.models = new Models(renderer, over)
  }

  /** The world on show by the game's number; null for a dungeon, which has none of them. */
  show(world: number | null): void {
    if (world === this.world) return
    this.clear()
    this.world = world
  }

  turn(on: boolean): void {
    if (on === this.on) return
    this.on = on
    if (!on) for (const p of this.people.values()) this.leave(p)
    this.again = true
  }

  /** The NPCs with a pin on the map now. One that was there stays as it is. */
  set(pinned: Pinned[]): void {
    const now = new Map<string, Person>()
    for (const { who, x, z } of this.world === null ? [] : pinned) {
      const key = keyOf(x, z)
      if (now.has(key)) continue // two pins of one place: a quest and a shop of the same NPC
      const had = this.people.get(key)
      if (had?.who === who) {
        now.set(key, had)
        continue
      }
      const as = npcStanding(who, this.world!, MIDDLE_YARDS - z, MIDDLE_YARDS - x)
      if (as && !as.roof) now.set(key, { who, x, z, as, state: 'waiting', far: Infinity, size: as.scale * SIZE, y: 0, sunk: false, tried: 0, came: 0, shown: 0, moment: who * 977 })
    }
    for (const [key, p] of this.people) if (now.get(key) !== p) this.leave(p)
    this.people = now
    this.again = true
  }

  /** The NPC drawn at the place of a pin: the height of its feet, of the top of its head, and how much of it shows. null: none there, or none yet. */
  at(x: number, z: number): { feet: number; head: number; shown: number } | null {
    const p = this.people.get(keyOf(x, z))
    return p?.shown ? { feet: p.y, head: p.y + this.tall(p), shown: p.shown } : null
  }

  private tall(p: Person): number {
    const { low, tall } = p.model!.head
    return (low + tall) * p.size
  }

  /** At each frame. True when the view must be drawn again. */
  step(camera: THREE.Vector3, now: number): boolean {
    if (!this.on || !this.people.size || (!this.again && this.from.equals(camera) && now - this.looked < LOOK_AGAIN)) return false
    this.from.copy(camera)
    this.looked = now
    this.again = false
    let changed = false
    for (const p of this.people.values()) {
      const { x, z } = p, ground = this.place.ground(x, z), high = p.as.height
      p.sunk = high !== undefined && high < ground - SUNK
      // without the buildings what stands on one (a bridge, the streets of Stormwind) is on the ground, as its pin is
      const y = high !== undefined && (this.place.buildings() || p.sunk) ? high : this.place.stand(x, z)
      p.far = Math.hypot(x - camera.x, y - camera.y, z - camera.z)
      const size = p.as.scale * SIZE * grownAt(p.far)
      if (y === p.y && Math.abs(size / p.size - 1) < GROWS) continue
      p.y = y
      p.size = size
      if (!p.model) continue
      this.put(p)
      changed ||= p.shown > 0
    }
    const shown = npcsShown([...this.people.values()], camera)
    for (const p of this.people.values()) {
      let much = shown.get(p) ?? 0
      // in a city inside the ground: only while that is open, and under where it is cut
      if (much && p.sunk && !((this.place.cut(p.x, p.z) ?? -Infinity) > p.y)) much = 0
      if (much && (p.state === 'waiting' || (p.state === 'none' && now - p.tried > AGAIN))) this.load(p, now)
      if (p.state !== 'in') continue
      const came = Math.min(1, (now - p.came) / COMES)
      if (much && came < 1) this.again = true
      if (this.fade(p, much * came)) changed = true
      if (!much && p.far > LEFT) this.leave(p)
    }
    return changed
  }

  /**
   * After step(), at each frame: those on the view and near move on, all of them: they cost the card the same moving or still.
   * drawn: whether the view is drawn at this frame anyway; one that is still waits for MOVES. True when somebody on the
   * view moved, so that it must be drawn; never with Animated NPCs off, nor for a player who asked Windows for less motion. The camera's matrices are up to date.
   */
  move(camera: THREE.Camera, now: number, drawn: boolean): boolean {
    if (!this.moving || (!drawn && now - this.moved < this.moves) || still()) return false
    const on = Math.min(now - this.moved, GOES_ON), view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    this.moved = now
    let any = false
    for (const p of this.people.values()) {
      const m = p.shown && p.far < MOVE_WITHIN ? p.model : undefined
      if (!m?.bones || !view.intersectsSphere(m.meshes[0]!.boundingSphere!)) continue
      p.moment += on
      this.pose(p)
      any = true
    }
    return any
  }

  private pose(p: Person): void {
    const { bones, head } = p.model!
    bones?.uPose.value.fromArray(frameAt(head.moves![0]!, p.moment))
  }

  private load(p: Person, now: number): void {
    if (this.loading >= LOADING) return void (this.again = true)
    p.state = 'loading'
    p.tried = now
    this.loading++
    void this.models
      .load(`npcs/${p.who}`)
      .catch(() => null)
      .then((model) => {
        this.loading--
        this.again = true
        // gone meanwhile: let go by leave()
        if (p.state !== 'loading') return void (model && this.models.dispose(model))
        if (!model) return void (p.state = 'none')
        p.model = model
        p.state = 'in'
        p.came = performance.now()
        this.pose(p)
        for (const mesh of model.meshes) {
          mesh.count = 1
          mesh.visible = false
          this.group.add(mesh)
        }
        this.put(p)
      })
  }

  // Its model at its place, turned as it faces.
  private put(p: Person): void {
    standModel(p.model!, p.x, p.y, p.z, p.as.facing, p.size)
    for (const mesh of p.model!.meshes) mesh.renderOrder = p.sunk ? -2 : 0 // before the ground, as the building it is in (buildings3d.ts)
  }

  // How much of it shows; true when that is not as it was.
  private fade(p: Person, shown: number): boolean {
    if (shown === p.shown) return false
    p.shown = shown
    fadeModel(p.model!, shown)
    return true
  }

  private leave(p: Person): void {
    if (p.model) this.models.dispose(p.model)
    p.model = undefined
    p.shown = 0
    if (p.state !== 'none') p.state = 'waiting'
  }

  private clear(): void {
    for (const p of this.people.values()) this.leave(p)
    this.people.clear()
    this.from.set(Infinity, 0, 0)
  }
}
