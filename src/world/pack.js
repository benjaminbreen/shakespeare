// The town's vertices in fewer bytes. A builder calls `pack` on each mesh of a
// finished batch, after it has done whatever reads or moves the vertices.
//
//   positions  left as they are
//   normals    a byte a part, four to a vertex, the fourth unused. The error
//              is under half a degree
//   colours    half floats, so values over 1 are kept and dark timber keeps
//              its steps: three parts in eight bytes, and the number of the
//              skin in the last two (places/skins.js)
//   uv         half floats where that is within a quarter of a texel,
//              dropped where the material reads none, else left alone
//
// Three is used to all of these: getX and setXYZ read and write them as
// numbers. `.array` holds the packed values, and colours are interleaved, so a
// batch that is to be rewritten later (fittings that open, wares that are
// picked up) is not packed.
//
// Nothing reads a packed normal, colour or uv again on the CPU, so the copy in
// memory is let go once the graphics card has it. Such a geometry cannot be
// disposed of and then drawn again, or drawn by a second renderer.
import * as T from 'three'
import { patched } from './radiance.js'

const maps = ['map', 'bumpMap', 'normalMap', 'alphaMap', 'emissiveMap', 'specularMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'displacementMap']
const half = T.DataUtils.toHalfFloat, whole = T.DataUtils.fromHalfFloat

const floats = (a, size) => a && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array && a.itemSize === size && a.usage === T.StaticDrawUsage

// What the card holds is still `bytes` long, for anything that measures it.
function release() {
  this.bytes = this.array.byteLength
  this.array = null
}

// Three coloured vertices to eight bytes each, read and written as numbers.
class Halves extends T.InterleavedBufferAttribute {
  getX(i) { return whole(this.data.array[i * 4]) }
  getY(i) { return whole(this.data.array[i * 4 + 1]) }
  getZ(i) { return whole(this.data.array[i * 4 + 2]) }
  setX(i, x) { this.data.array[i * 4] = half(x); return this }
  setY(i, y) { this.data.array[i * 4 + 1] = half(y); return this }
  setZ(i, z) { this.data.array[i * 4 + 2] = half(z); return this }
  setXYZ(i, x, y, z) { return this.setX(i, x).setY(i, y).setZ(i, z) }
}

function normals(a, free) {
  const from = a.array, to = new Int8Array(a.count * 4)
  for (let i = 0, j = 0; i < from.length; i += 3, j += 4) {
    to[j] = Math.round(Math.max(-1, Math.min(1, from[i])) * 127)
    to[j + 1] = Math.round(Math.max(-1, Math.min(1, from[i + 1])) * 127)
    to[j + 2] = Math.round(Math.max(-1, Math.min(1, from[i + 2])) * 127)
  }
  return free(new T.BufferAttribute(to, 4, true))
}

// The spare fourth part of a colour, which holds the number of a skin.
class Fourth extends T.InterleavedBufferAttribute {
  getX(i) { return whole(this.data.array[i * 4 + 3]) }
}

function colours(a, free, skin) {
  const from = a.array, to = new Uint16Array(a.count * 4)
  if (skin) for (let i = 0; i < a.count; i++) to[i * 4 + 3] = half(skin.getX(i))
  for (let i = 0, j = 0; i < from.length; i += 3, j += 4) {
    to[j] = half(from[i])
    to[j + 1] = half(from[i + 1])
    to[j + 2] = half(from[i + 2])
  }
  const buffer = free(new T.InterleavedBuffer(to, 4))
  // What tells three these sixteen bits are half floats.
  buffer.isFloat16BufferAttribute = true
  return [new Halves(buffer, 3, 0), skin && new Fourth(buffer, 1, 3)]
}

// The width of the widest texture the material lays over its uv.
function texels(m) {
  let most = 0
  for (const k of maps) {
    const image = m[k]?.image
    if (image) most = Math.max(most, m[k].userData.width || image.width || 0, image.height || 0)
  }
  return most
}

function coordinates(a, width, free) {
  const from = a.array, most = 0.25 / width
  for (let i = 0; i < from.length; i++) if (!(Math.abs(whole(half(from[i])) - from[i]) < most)) return a
  const to = new Uint16Array(from.length)
  for (let i = 0; i < from.length; i++) to[i] = half(from[i])
  return free(new T.Float16BufferAttribute(to, 2))
}

// For what rewrites a part of a batch, packed or not.

// Values from one vertex to the next in the array, packing included.
export const stride = (a) => (a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize)

// `count` vertices from `first`, as plain numbers.
export function read(a, first, count) {
  const n = a.itemSize === 4 && a.normalized ? 3 : a.itemSize,
    out = new Float32Array(count * n)
  const at = [(i) => a.getX(i), (i) => a.getY(i), (i) => a.getZ(i), (i) => a.getW(i)]
  for (let i = 0; i < count; i++) for (let k = 0; k < n; k++) out[i * n + k] = at[k](first + i)
  return out
}

// Upload `count` vertices from `first` again.
export function changed(a, first, count) {
  const buffer = a.isInterleavedBufferAttribute ? a.data : a
  buffer.addUpdateRange(first * stride(a), count * stride(a))
  a.needsUpdate = true
}

// A copy of the vertices from `start` to `end`, packed as they were.
export function cut(a, start, end) {
  const n = stride(a),
    array = a.array.slice(start * n, end * n)
  if (a.isInterleavedBufferAttribute) {
    const buffer = new T.InterleavedBuffer(array, n)
    buffer.isFloat16BufferAttribute = a.data.isFloat16BufferAttribute
    return new a.constructor(buffer, a.itemSize, a.offset, a.normalized)
  }
  return new a.constructor(array, a.itemSize, a.normalized)
}

// `rewritten` batches are changed later (fittings that open, things picked
// up), so their copy in memory stays.
export function pack(geometry, material, rewritten = false) {
  const { normal, color, uv, skin } = geometry.attributes
  if (geometry.attributes.skinIndex || Object.keys(geometry.morphAttributes).length || Array.isArray(material)) return
  // Bounds come from the positions, which stay.
  const free = rewritten ? (b) => b : (b) => b.onUpload(release)
  if (floats(normal, 3)) geometry.setAttribute('normal', normals(normal, free))
  if (floats(color, 3)) {
    const [tint, number] = colours(color, free, skin)
    geometry.setAttribute('color', tint)
    if (number) geometry.setAttribute('skin', number)
  }
  if (material.unmapped) geometry.deleteAttribute('uv')
  else if (floats(uv, 2) && !material.isShaderMaterial) {
    const width = texels(material)
    if (width) geometry.setAttribute('uv', coordinates(uv, width, free))
    else if (!patched(material) && !maps.some((k) => material[k])) geometry.deleteAttribute('uv')
  }
}
