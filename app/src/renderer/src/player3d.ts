// The player's own character on the 3D view (M36-F12), where the arrow is: in what it wears now (characterOf,
// shared/character.ts), made by the app the first time that is asked for (main/characters.ts). The arrow knows the place, the
// floor and the way it faces, and puts it there (arrow3d.ts); this has its model, and how much of it shows. As long as it
// does not all show, the arrow does (sharing): from afar, while it is made, and when it cannot be.
// The user's choices on the prototype and its preview: design/ROADMAP.md, M36-F9 and F12.
// It moves as it stands, as the NPCs do, with their switch (Animated NPCs). To walk and to run it needs more of the game's
// moves in its file (moves, main/npcs.ts), and pose() to choose among them.
import * as THREE from 'three'
import { sharing, type Shows } from '../../shared/character'
import { frameAt } from '../../shared/props'
import { fadeModel, standModel, type Model3d, type Models } from './models3d'
import { still } from './motion'
import { GOES_ON, MOVES, SIZE } from './npcs3d'

/** Yards from the camera from which it is made ready: farther than it comes in. */
const READY = 150
/** Milliseconds it takes to come in once its model is there. */
const COMES = 300
/** Milliseconds after which one that could not be made is asked for again: the game may have been writing its files. */
const AGAIN = 30_000

export class Player3d {
  readonly group = new THREE.Group()
  /** Whether it moves as it stands, or stays as it is. */
  moving = true
  private who = ''
  private path: string | null = null
  private model: Model3d | null = null
  private worn: string | null = null // the path of the model
  private loading = false
  private tried = -Infinity
  private came = 0
  private shown = 0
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
    return share
  }

  /** Puts it there, as step() told, turned to a heading in degrees clockwise from north. What it was drawn as, for the view to be drawn again when that changes. */
  stand(x: number, y: number, z: number, heading: number): string {
    const as = this.shown ? [this.worn, x.toFixed(3), y.toFixed(3), z.toFixed(3), heading.toFixed(2), this.shown.toFixed(3)].join() : ''
    if (as === this.stands || !this.model) return as
    this.stands = as
    fadeModel(this.model, this.shown)
    if (this.shown) standModel(this.model, x, y, z, (-heading * Math.PI) / 180, SIZE)
    return as
  }

  /** None on the view: the character is not on this map. */
  hide(): void {
    this.shown = 0
    this.stand(0, 0, 0, 0)
  }

  /** The height of the top of its head over its feet, in yards; 0 while it does not show. */
  get tall(): number {
    return this.shown && this.model ? (this.model.head.low + this.model.head.tall) * SIZE : 0
  }

  /** As Npcs.move, after it: drawn also when the NPCs moved, so that both keep to the same frames. */
  move(camera: THREE.Camera, now: number, drawn: boolean): boolean {
    if (!this.moving || !this.shown || !this.model?.bones || (!drawn && now - this.moved < MOVES) || still()) return false
    const on = Math.min(now - this.moved, GOES_ON)
    this.moved = now
    if (!new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(this.model.meshes[0]!.boundingSphere!)) return false
    this.moment += on
    this.pose()
    return true
  }

  private pose(): void {
    const { bones, head } = this.model!
    bones?.uPose.value.fromArray(frameAt(head.moves![0]!, this.moment))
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
        this.pose()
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
