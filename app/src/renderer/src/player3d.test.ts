import * as THREE from 'three'
import { expect, test } from 'vitest'
import type { Model3d } from './models3d'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Player3d } = await import('./player3d')

// The reader of models, whose answers come when they are told to.
function models() {
  const asked: { path: string; answer: (made: boolean) => Promise<void> }[] = [], gone: string[] = []
  const load = (path: string): Promise<Model3d | null> => new Promise((done) => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 0), matrices = new THREE.InstancedBufferAttribute(new Float32Array(16), 16)
    mesh.name = path
    mesh.instanceMatrix = matrices
    const model = { head: { pieces: [{ blend: 0, opacity: 1 }], low: 0, tall: 2 }, meshes: [mesh], matrices, textures: [] } as unknown as Model3d
    asked.push({ path, answer: async (made) => { done(made ? model : null); await new Promise((r) => setTimeout(r)) } })
  })
  return { asked, gone, load, dispose: (m: Pick<Model3d, 'meshes'>) => m.meshes.forEach((mesh) => (gone.push(mesh.name), mesh.removeFromParent())) }
}

test('the arrow until the character is made; other clothes only once they are ready', async () => {
  const m = models(), p = new Player3d(m), step = (now = performance.now() + 1000, yards = 40) => {
    const share = p.step('character', yards, now)
    p.stand(1, 2, 3, 90)
    expect(share.character + share.arrow).toBeGreaterThanOrEqual(1)
    return [share.arrow, ...p.group.children.filter((c) => c.visible).map((c) => c.name)]
  }
  expect(step()).toEqual([1]) // nobody to show
  p.wear('a', 'Anna')
  expect(step(undefined, 500)).toEqual([1])
  expect(m.asked.length).toBe(0) // too far to be made ready
  expect(step()).toEqual([1])
  await m.asked[0]!.answer(true)
  expect(step()).toEqual([0, 'a'])
  // another helm, and another before it is made: the first is let go unseen
  p.wear('b', 'Anna')
  expect(step()).toEqual([0, 'a'])
  p.wear('c', 'Anna')
  expect(step()).toEqual([0, 'a'])
  await m.asked[1]!.answer(true)
  expect([m.gone, step()]).toEqual([['b'], [0, 'a']])
  await m.asked[2]!.answer(true)
  expect([m.gone, step()]).toEqual([['b', 'a'], [0, 'c']])
  // one that cannot be made: the arrow, and asked for again only after a while
  p.wear('d', 'Anna')
  const now = performance.now() + 1000
  step(now)
  await m.asked[3]!.answer(false)
  expect([step(now + 100), m.asked.length]).toEqual([[1], 4])
  expect([step(now + 40_000), m.asked.length]).toEqual([[1], 5])
  await m.asked[4]!.answer(true)
  expect(step()).toEqual([0, 'd'])
  // another character does not wear the one before it, and the arrow alone keeps none
  p.wear('e', 'Bruno')
  expect(step()).toEqual([1])
  p.wear(null, 'Bruno')
  await m.asked[5]!.answer(true)
  expect([step(), p.group.children.length]).toEqual([[1], 0])
})

test('it goes from one move into another softly, its feet at the pace of the ground, and sees a ghost through', async () => {
  // a model with bones: 10 frames standing, 4 walking, 5 running
  const moves = [{ id: 0, ms: 1000, frames: 10 }, { id: 4, ms: 1000, frames: 4, speed: 2.5 }, { id: 5, ms: 500, frames: 5, speed: 7 }]
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 0)
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
  mesh.computeBoundingSphere = () => {}
  mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16), 16)
  const bones = { uBones: { value: null }, uPose: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uLeft: { value: 0 } }
  const p = new Player3d({ load: async () => ({ head: { pieces: [{ blend: 0, opacity: 1 }], low: 0, tall: 2, moves }, meshes: [mesh], matrices: mesh.instanceMatrix, textures: [], bones }) as unknown as Model3d, dispose: () => {} })
  const camera = new THREE.PerspectiveCamera(), t0 = performance.now() + 1000
  let t = t0
  const frames = (n: number, speed: number, ghost = false): number[] => Array.from({ length: n }, () => {
    t += 16
    p.going = { pace: { speed, to: 0 }, speed, swims: false, ghost }
    p.step('character', 40, t)
    p.stand(0, 0, 0, 0)
    p.move(camera, t, true)
    return bones.uLeft.value
  })
  p.wear('a', 'Anna')
  p.step('character', 40, t)
  await new Promise((r) => setTimeout(r))
  frames(3, 0)
  expect([bones.uPose.value.x < 10, bones.uLeft.value]).toEqual([true, 0])
  // off at a run: the standing goes out bit by bit, never at once
  const into = frames(20, 7)
  expect(into[0]).toBe(1)
  expect(Math.max(...into.slice(1).map((left, i) => into[i]! - left))).toBeLessThan(0.15)
  expect(into.at(-1)).toBe(0)
  expect(bones.uPose.value.x).toBeGreaterThanOrEqual(14) // the rows of the run
  // drawn twice as large it takes half the steps: a second of 7 yards is one round of its half second
  const at = (): number => bones.uPose.value.x + bones.uPose.value.z, before = at()
  frames(625, 7) // 10 seconds, 10 rounds
  expect(Math.abs(((at() - before + 7.5) % 5) - 2.5)).toBeLessThan(0.1)
  // a ghost, half seen; and with the moving turned off meanwhile it stands
  frames(1, 7, true)
  expect((mesh.material as THREE.MeshLambertMaterial).opacity).toBe(0.5)
  p.moving = false
  frames(1, 7)
  expect([bones.uPose.value.x, bones.uLeft.value]).toEqual([0, 0])
})
