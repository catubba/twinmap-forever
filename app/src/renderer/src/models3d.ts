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
  /** One that moves: where its bones are, a row a frame, and the moment it is at (frameAt), for the graphics card. */
  bones?: Bones
}
interface Bones {
  uBones: { value: THREE.DataTexture | null }
  uPose: { value: THREE.Vector3 }
  /** Going from one move into another: a moment of the one before, and how much of it is left, 0 for none. */
  uFrom: { value: THREE.Vector3 }
  uLeft: { value: number }
}

/** Puts the one copy of somebody at a place, turned to radians from north, by west, as the game counts them, at so many times its size. */
export function standModel({ meshes, matrices }: Model3d, x: number, y: number, z: number, facing: number, size: number): void {
  const cos = Math.cos(facing) * size, sin = Math.sin(facing) * size
  ;(matrices.array as Float32Array).set([cos, 0, -sin, 0, 0, size, 0, 0, sin, 0, cos, 0, x, y, z, 1])
  matrices.needsUpdate = true
  for (const mesh of meshes) mesh.computeBoundingSphere()
}

/** How much of somebody shows, from 0 to 1: a piece that is see-through by itself, a ghost, less than the whole. */
export function fadeModel({ meshes, head }: Model3d, shown: number): void {
  meshes.forEach((mesh, i) => {
    const m = mesh.material as THREE.MeshLambertMaterial, piece = head.pieces[i]!, see = piece.blend >= 2 || piece.opacity * shown < 0.99
    mesh.visible = shown > 0
    m.opacity = piece.opacity * shown
    if (see !== m.transparent) m.needsUpdate = true // three writes a material that is not see-through with no opacity at all
    m.transparent = see
    // what is cut out by its alpha is cut at half of what shows, or a ghost would have no mane
    if (piece.blend === 1) m.alphaTest = 0.5 * Math.max(0.01, m.opacity)
  })
}

/** How much farther than at rest a move may reach. */
const REACHES = 1.5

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
    const bones: Bones | undefined = head.moves && { uBones: { value: null }, uPose: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uLeft: { value: 0 } }
    for (const p of head.pieces) {
      const points = new THREE.InterleavedBuffer(new Float32Array(b.buffer, at, p.points * 8), 8)
      at += p.points * 32
      const skin = bones && new THREE.InterleavedBuffer(new Uint8Array(b.buffer, at, p.points * 8), 8)
      if (bones) at += p.points * 8
      const index = new Uint16Array(b.buffer, at, p.indices)
      at += Math.ceil(p.indices / 2) * 4
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(points, 3, 0))
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(points, 3, 3))
      g.setAttribute('uv', new THREE.InterleavedBufferAttribute(points, 2, 6))
      g.setIndex(new THREE.BufferAttribute(index, 1))
      if (skin) {
        g.setAttribute('bone', new THREE.InterleavedBufferAttribute(skin, 4, 0))
        g.setAttribute('weight', new THREE.InterleavedBufferAttribute(skin, 4, 4, true))
        // the points are where they are before the bones move them
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), head.radius * REACHES)
      }
      if (p.texture) textures.push(p.texture)
      const mesh = new THREE.InstancedMesh(g, this.material(p, head.tree, p.texture ? await this.texture(p.texture, p.kind) : null, bones), 0)
      mesh.instanceMatrix = matrices
      if (p.blend >= 2 || p.opacity < 0.99) mesh.renderOrder = 1
      meshes.push(mesh)
    }
    if (bones) {
      const wide = head.bones! * 3, frames = head.moves!.reduce((n, m) => n + m.frames, 0)
      bones.uBones.value = new THREE.DataTexture(new Uint16Array(b.buffer, at, wide * frames * 4), wide, frames, THREE.RGBAFormat, THREE.HalfFloatType)
      bones.uBones.value.needsUpdate = true
    }
    return { head, meshes, matrices, textures, bones }
  }

  /** What a model took on the graphics card goes, its textures with the last model that uses them. */
  dispose(m: Pick<Model3d, 'meshes' | 'textures' | 'bones'>): void {
    m.bones?.uBones.value?.dispose()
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
  private material(p: PropPiece, tree: boolean, t: THREE.Texture | null, bones?: Bones): THREE.Material {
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
    if (bones) {
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, bones)
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>
attribute vec4 bone, weight;
uniform sampler2D uBones;
uniform vec3 uPose, uFrom;
uniform float uLeft;
vec4 boneAt(int x, vec3 pose) { return mix(texelFetch(uBones, ivec2(x, int(pose.x)), 0), texelFetch(uBones, ivec2(x, int(pose.y)), 0), pose.z); }
vec4 boneRow(int row) {
  vec4 r = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    int x = int(bone[i]) * 3 + row;
    r += weight[i] * (uLeft > 0.0 ? mix(boneAt(x, uPose), boneAt(x, uFrom), uLeft) : boneAt(x, uPose));
  }
  return r;
}`)
          .replace('void main() {', 'void main() {\n  vec4 bonesX = boneRow(0), bonesY = boneRow(1), bonesZ = boneRow(2);')
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(dot(bonesX.xyz, normal), dot(bonesY.xyz, normal), dot(bonesZ.xyz, normal));')
          .replace('#include <begin_vertex>', 'vec4 still = vec4(position, 1.0);\n  vec3 transformed = vec3(dot(bonesX, still), dot(bonesY, still), dot(bonesZ, still));')
      }
      m.customProgramCacheKey = () => 'bones'
    } else if (tree && p.blend === 1) {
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
