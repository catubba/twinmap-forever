import * as THREE from 'three'
import { expect, test } from 'vitest'
import { MIDDLE_YARDS } from '../../shared/inside'
import type { Model3d } from './models3d'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Npcs } = await import('./npcs3d')

test('an NPC whose file did not come once is asked for again after a while, and comes in', async () => {
  const npcs = new Npcs({} as THREE.WebGLRenderer, new THREE.Plane(), { ground: () => 56, stand: () => 56, cut: () => null, buildings: () => true }), asked: string[] = []
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 0), matrices = new THREE.InstancedBufferAttribute(new Float32Array(16), 16)
  mesh.instanceMatrix = matrices
  const model = { head: { pieces: [{ blend: 0, opacity: 1 }], low: 0, tall: 2 }, meshes: [mesh], matrices, textures: [] } as unknown as Model3d
  // the first answer is empty: the app could not read the game's files just then
  Object.assign(npcs, { models: { load: async (path: string) => (asked.push(path), asked.length === 1 ? null : model), dispose: () => {} } })
  // Tharynn Bouden, by the road of Goldshire
  const x = MIDDLE_YARDS - 84, z = MIDDLE_YARDS + 9495, camera = new THREE.Vector3(x, 70, z + 20)
  npcs.show(0)
  npcs.set([{ who: 66, x, z }])
  const t0 = performance.now(), step = async (ms: number): Promise<number> => {
    npcs.step(camera, t0 + ms)
    await new Promise((r) => setTimeout(r))
    return asked.length
  }
  expect(await step(0)).toBe(1)
  for (let ms = 1000; ms < 30_000; ms += 1000) expect(await step(ms)).toBe(1) // not at every look
  expect(npcs.at(x, z)).toBeNull()
  expect(await step(31_000)).toBe(2)
  await step(32_000)
  expect([asked, npcs.at(x, z)?.shown]).toEqual([['npcs/66', 'npcs/66'], 1])
  // near it is twice the game's size and keeps a still view drawn; from far it is no smaller on the view, and moves no more
  const eye = new THREE.PerspectiveCamera(45, 1, 1, 1000), tall = (): number => npcs.at(x, z)!.head - npcs.at(x, z)!.feet
  Object.assign(model, { bones: { uPose: { value: new THREE.Vector3() } } })
  Object.assign(model.head, { moves: [{ id: 0, ms: 1000, frames: 10 }] })
  const look = (yards: number, ms: number): boolean => {
    eye.position.set(x, 56, z + yards)
    eye.lookAt(x, 56, z)
    eye.updateMatrixWorld()
    npcs.step(eye.position, t0 + ms)
    return npcs.move(eye, t0 + ms, false)
  }
  expect([look(90, 33_000), tall()]).toEqual([true, 4])
  expect([look(300, 34_000), Math.round(tall() * 100)]).toEqual([false, 800])
})
