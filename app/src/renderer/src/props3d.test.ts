import * as THREE from 'three'
import { expect, test } from 'vitest'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Props } = await import('./props3d')

test('a model let go takes along all it had on the card, its copies inside the ground too', () => {
  const props = new Props({} as THREE.WebGLRenderer, () => null, new THREE.Plane())
  const model = { state: 'in', used: 0, textures: [], meshes: [new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 0)] }
  const inside = props as unknown as { underOf(m: object): { meshes: THREE.InstancedMesh[] }; models: Map<number, object>; clear(): void }
  const under = inside.underOf(model), gone: string[] = []
  for (const [name, mesh] of [['model', model.meshes[0]!], ['under', under.meshes[0]!]] as const) {
    mesh.geometry.addEventListener('dispose', () => gone.push(name + ' geometry'))
    ;(mesh.material as THREE.Material).addEventListener('dispose', () => gone.push(name + ' material'))
  }
  inside.models.set(1, { ...model, under })
  inside.clear()
  expect(gone.sort()).toEqual(['model geometry', 'model material', 'under geometry', 'under material'])
  expect(under.meshes[0]!.parent).toBeNull()
})
