// The models of the game in the 3D view (M2, main/props.ts and main/npcs.ts make their files): read, with their textures,
// for the trees and objects (props3d.ts) and for the NPCs (npcs3d.ts).
import * as THREE from 'three'
import { decodeDxtCutout } from '../../shared/blp'
import { DXT_KIND, type TexKind } from '../../shared/buildings'
import type { PropHead, PropPiece } from '../../shared/props'
import { inflated } from './terrain3d'
import { TILES } from './web'

/** Yards round the character (or the point looked at) without leaves, the trunks kept: the user's choice in M23-F6. */
const LEAVES = 60

const FORMATS = { dxt1: THREE.RGB_S3TC_DXT1_Format, dxt1a: THREE.RGBA_S3TC_DXT1_Format, dxt3: THREE.RGBA_S3TC_DXT3_Format, dxt5: THREE.RGBA_S3TC_DXT5_Format } as const

export interface Model3d {
  head: PropHead
  meshes: THREE.InstancedMesh[]
  matrices: THREE.InstancedBufferAttribute
  textures: number[]
}

export class Models {
  private textures = new Map<number, { texture: Promise<THREE.Texture | null>; users: number }>()

  /** over: the plane all that stands on the ground is cut by; leaves: where the character is, for the trees. */
  constructor(
    private renderer: THREE.WebGLRenderer,
    private over: THREE.Plane,
    private leaves = { value: new THREE.Vector3() },
  ) {}

  /** A model's file, by its path in the folder of the buildings: a mesh a piece, all sharing the matrices of the copies; null where there is none. */
  async load(path: string): Promise<Model3d | null> {
    const b = await inflated(`${TILES}/buildings/${path}.bin`)
    if (!b) return null
    const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0, true)
    const head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + length))) as PropHead
    let at = b.byteOffset + 4 + Math.ceil(length / 4) * 4
    const matrices = new THREE.InstancedBufferAttribute(new Float32Array(16), 16), meshes: THREE.InstancedMesh[] = [], textures: number[] = []
    for (const p of head.pieces) {
      const points = new THREE.InterleavedBuffer(new Float32Array(b.buffer, at, p.points * 8), 8)
      at += p.points * 32
      const index = new Uint16Array(b.buffer, at, p.indices)
      at += Math.ceil(p.indices / 2) * 4
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(points, 3, 0))
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(points, 3, 3))
      g.setAttribute('uv', new THREE.InterleavedBufferAttribute(points, 2, 6))
      g.setIndex(new THREE.BufferAttribute(index, 1))
      if (p.texture) textures.push(p.texture)
      const mesh = new THREE.InstancedMesh(g, this.material(p, head.tree, p.texture ? await this.texture(p.texture, p.kind) : null), 0)
      mesh.instanceMatrix = matrices
      if (p.blend >= 2 || p.opacity < 0.99) mesh.renderOrder = 1
      meshes.push(mesh)
    }
    return { head, meshes, matrices, textures }
  }

  /** What a model took on the graphics card goes, its textures with the last model that uses them. */
  dispose(m: Pick<Model3d, 'meshes' | 'textures'>): void {
    for (const mesh of m.meshes) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
    for (const id of m.textures) {
      const t = this.textures.get(id)
      if (t && --t.users <= 0) {
        void t.texture.then((x) => x?.dispose())
        this.textures.delete(id)
      }
    }
  }

  // A texture, once for all the models that use it: DXT as the game keeps it where the card reads it, else its pixels; or a PNG.
  private texture(id: number, kind: TexKind): Promise<THREE.Texture | null> {
    const kept = this.textures.get(id)
    if (kept) {
      kept.users++
      return kept.texture
    }
    const texture = (async (): Promise<THREE.Texture | null> => {
      let t: THREE.Texture
      if (kind === 'png') {
        const answer = await fetch(`${TILES}/buildings/tex/${id}.png`)
        if (!answer.ok) return null
        t = new THREE.Texture(await createImageBitmap(await answer.blob()))
        t.flipY = false
        t.generateMipmaps = true
      } else {
        const b = await inflated(`${TILES}/buildings/tex/${id}.bin`)
        if (!b || !(kind in FORMATS)) return null
        const view = new DataView(b.buffer, b.byteOffset, b.byteLength), levels: { width: number; height: number; data: Uint8Array }[] = []
        for (let k = 0, at = 4; k < view.getUint32(0, true); k++) {
          const width = view.getUint32(at, true), height = view.getUint32(at + 4, true), size = view.getUint32(at + 8, true)
          levels.push({ width, height, data: b.subarray(at + 12, at + 12 + size) })
          at += 12 + size
        }
        const { width, height } = levels[0]!, k = kind as keyof typeof FORMATS
        if (this.renderer.extensions.has('WEBGL_compressed_texture_s3tc')) t = new THREE.CompressedTexture(levels as unknown as ImageData[], width, height, FORMATS[k])
        else {
          // a card that does not read DXT (a phone): the first level's pixels, the smaller ones made by the card
          t = new THREE.DataTexture(decodeDxtCutout(levels[0]!.data, width, height, DXT_KIND[k]!, k === 'dxt1a'), width, height)
          t.generateMipmaps = true
          t.minFilter = THREE.LinearMipmapLinearFilter
        }
      }
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
      t.needsUpdate = true
      return t
    })().catch(() => null)
    this.textures.set(id, { texture, users: 1 })
    return texture
  }

  // A piece's material, lit by the sun of the view or by itself, blended as the game says; a tree's leaves open round the character.
  private material(p: PropPiece, tree: boolean, t: THREE.Texture | null): THREE.Material {
    const added = p.blend === 3 || p.blend === 4 || p.blend === 7, blended = p.blend === 2 || p.blend === 5 || p.blend === 6
    const o: THREE.MeshLambertMaterialParameters = {
      color: t ? 0xffffff : 0x8a8070,
      map: t,
      side: p.flags & 4 ? THREE.DoubleSide : THREE.FrontSide,
      alphaTest: p.blend === 1 ? 0.5 : 0,
      opacity: p.opacity,
      transparent: added || blended || p.opacity < 0.99,
      depthWrite: p.blend <= 1,
      blending: added ? THREE.AdditiveBlending : THREE.NormalBlending,
      clippingPlanes: [this.over],
    }
    const m = p.flags & 1 ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial(o)
    if (tree && p.blend === 1) {
      // no leaves within LEAVES yards of the character, flat, above its feet
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uLeaves = this.leaves
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;')
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;\nuniform vec3 uLeaves;')
          .replace('void main() {', `void main() {\n  if (distance(vWorld.xz, uLeaves.xz) < ${LEAVES.toFixed(1)} && vWorld.y > uLeaves.y + 2.0) discard;`)
      }
      m.customProgramCacheKey = () => 'leaves'
    }
    return m
  }
}
