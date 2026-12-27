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
  expect(step(undefined, 200)).toEqual([1])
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
