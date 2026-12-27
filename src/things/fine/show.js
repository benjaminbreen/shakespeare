// Puts the finely drawn thing in the place of the one in the street while
// Will looks at it, with what lies about it, and takes it away afterwards.
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Vector3 } from 'three'
import { Near, finely } from './draw.js'
import { light, material } from './stuffs.js'
import { near } from '../labels.js'
import { lights } from '../stock.js'

const { abs, sin, cos, atan2, max, min, floor, ceil, hypot } = Math
const inverse = new Matrix4(), v = new Vector3()

// How shut in each point is, from 1 in the open to 0 in a deep hollow. The
// thing is marked out in a box of small cells, and short lines are tried
// from every point through it. What it stands on counts, if it stands.
const ways = [[0, 1, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0.8, 0.1, 0.6], [-0.8, 0.1, 0.6], [0.8, 0.1, -0.6], [-0.8, 0.1, -0.6], [0.5, -0.7, 0.5], [-0.5, -0.7, 0.5], [0, -0.7, -0.7]]
function hollows(pos, norm, index, stands) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (let i = 0; i < pos.length; i++) (lo[i % 3] = min(lo[i % 3], pos[i])), (hi[i % 3] = max(hi[i % 3], pos[i]))
  const size = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 0.01), cell = size / 44
  const n = [0, 1, 2].map((k) => ceil((hi[k] - lo[k]) / cell) + 3), full = new Uint8Array(n[0] * n[1] * n[2])
  const slot = (x, y, z) => {
    const i = floor((x - lo[0]) / cell) + 1, j = floor((y - lo[1]) / cell) + 1, k = floor((z - lo[2]) / cell) + 1
    return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (k * n[1] + j) * n[0] + i
  }
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3]
    const long = max(hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]), hypot(pos[a] - pos[c], pos[a + 1] - pos[c + 1], pos[a + 2] - pos[c + 2]))
    const s = min(24, ceil(long / cell))
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const u = i / s, w = j / s, o = 1 - u - w
      const at = slot(o * pos[a] + u * pos[b] + w * pos[c], o * pos[a + 1] + u * pos[b + 1] + w * pos[c + 1], o * pos[a + 2] + u * pos[b + 2] + w * pos[c + 2])
      if (at >= 0) full[at] = 1
    }
  }
  const out = new Float32Array(pos.length / 3), steps = [1.1, 2.2, 3.8, 6, 9.5]
  for (let i = 0; i < out.length; i++) {
    const p = i * 3, nx = norm[p], ny = norm[p + 1], nz = norm[p + 2]
    let sum = 0, all = 0
    for (const [dx, dy, dz] of ways) {
      const facing = dx * nx + dy * ny + dz * nz
      if (facing < 0.12) continue
      all += facing
      let clear = 1
      for (const s of steps) {
        const r = s * cell, x = pos[p] + nx * cell * 1.25 + dx * r, y = pos[p + 1] + ny * cell * 1.25 + dy * r, z = pos[p + 2] + nz * cell * 1.25 + dz * r
        const at = slot(x, y, z)
        if ((stands && y < lo[1]) || (at >= 0 && full[at])) {
          clear = 0.18 + (0.82 * (s - 1.1)) / 12
          break
        }
      }
      sum += facing * clear
    }
    out[i] = all ? sum / all : 0.7
  }
  return out
}

// The fine model of `m`, a label with the drawing kept in it.
export function draw(m, level) {
  const { b, frame, draw, rolls, kind, seed, fit, n: plain } = m.again
  const now = rolls.map(([r]) => r.read())
  rolls.forEach(([r, was]) => r.restore(was))
  const close = new Near(kind, seed, level, plain)
  let bins
  try {
    bins = finely(b, close, frame, () => {
      draw()
      fit?.()
    })
  } finally {
    rolls.forEach(([r], i) => r.restore(now[i]))
  }
  const parts = [...bins].filter(([skin, bin]) => !lights.has(skin) && bin.index.length).map(([, bin]) => bin)
  if (!parts.length) return null
  const g = new BufferGeometry(), join = (k, size) => {
    const out = new Float32Array(parts.reduce((n, bin) => n + bin[k].length, 0))
    let at = 0
    for (const bin of parts) out.set(bin[k], at), (at += bin[k].length)
    g.setAttribute({ pos: 'position', norm: 'normal', uv: 'web' }[k] || k, new BufferAttribute(out, size))
    return out
  }
  const pos = join('pos', 3), norm = join('norm', 3), index = new Uint32Array(parts.reduce((n, bin) => n + bin.index.length, 0))
  join('color', 3), join('uv', 2), join('at', 3), join('stuff', 2)
  let first = 0, n = 0
  for (const bin of parts) {
    for (const i of bin.index) index[n++] = i + first
    first += bin.pos.length / 3
  }
  // Things in a row on a pole have nothing under them.
  g.setAttribute('hollow', new BufferAttribute(hollows(pos, norm, index, !/^(hank|points|puddings|onions|garlic|hide|chain|fowl|goose|beef|bacon|smoked|candles|hung|ballad)$/.test(kind)), 1))
  g.setIndex(new BufferAttribute(index, 1))
  const mesh = new Mesh(g, material())
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Seen closely · ' + kind
  mesh.userData.fine = true
  mesh.userData.seen = close.seen
  return mesh
}

// The triangles of the street's own models within `reach` of a point, with
// where their corners are. The scene is gone through once for a close look.
function about(root, x, y, z, reach) {
  const found = []
  root.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.fine || !o.geometry?.index || !o.geometry.attributes.position) return
    const g = o.geometry, p = g.attributes.position, e = o.matrixWorld.elements, size = o.matrixWorld.getMaxScaleOnAxis()
    if (!g.boundingSphere) g.computeBoundingSphere()
    v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld)
    if (hypot(v.x - x, v.y - y, v.z - z) > g.boundingSphere.radius * size + reach) return
    const list = g.index.array, far = reach / size
    v.set(x, y, z).applyMatrix4(inverse.copy(o.matrixWorld).invert())
    const { x: cx, y: cy, z: cz } = v, plain = p.isBufferAttribute && !p.normalized && !p.isInterleavedBufferAttribute && p.array instanceof Float32Array ? p.array : null, step = p.itemSize
    const X = (i) => (plain ? plain[i * step] : p.getX(i)), Y = (i) => (plain ? plain[i * step + 1] : p.getY(i)), Z = (i) => (plain ? plain[i * step + 2] : p.getZ(i))
    const close = (i) => abs(X(i) - cx) < far && abs(Y(i) - cy) < far && abs(Z(i) - cz) < far
    for (let i = 0; i + 2 < list.length; i += 3) {
      const a = list[i], b = list[i + 1], c = list[i + 2]
      if (a === b || !close(a) || !close(b) || !close(c)) continue
      const at = []
      for (const k of [a, b, c]) at.push(e[0] * X(k) + e[4] * Y(k) + e[8] * Z(k) + e[12], e[1] * X(k) + e[5] * Y(k) + e[9] * Z(k) + e[13], e[2] * X(k) + e[6] * Y(k) + e[10] * Z(k) + e[14])
      found.push({ index: g.index, i, a, b, c, at })
    }
  })
  return found
}
// Those that lie wholly in the room a thing takes up, turned to nothing. The
// answer puts them back.
function hide(found, r) {
  const [w, h, d] = r.box.map((k) => k / 2 + 0.0015)
  return remove(found.filter((t) => {
    let out = false
    for (let k = 0; k < 9 && !out; k += 3) {
      const X = t.at[k] - r.x, Z = t.at[k + 2] - r.z
      out = abs(t.at[k + 1] - r.y) > h || abs(X * r.ca - Z * r.sa) > w || abs(X * r.sa + Z * r.ca) > d
    }
    return !out
  }))
}
function remove(list) {
  const undone = []
  for (const t of list) {
    if (t.gone) continue
    t.gone = true
    t.index.array[t.i + 1] = t.index.array[t.i + 2] = t.a
    undone.push(t)
  }
  changed(undone)
  return () => {
    for (const t of undone) (t.index.array[t.i + 1] = t.b), (t.index.array[t.i + 2] = t.c), (t.gone = false)
    changed(undone)
  }
}
// Send the card the part of the list that was changed.
function changed(list) {
  const ends = new Map()
  for (const { index, i } of list) {
    const e = ends.get(index)
    if (!e) ends.set(index, [i, i])
    else (e[0] = min(e[0], i)), (e[1] = max(e[1], i))
  }
  for (const [index, [first, last]] of ends) {
    index.addUpdateRange(first, last + 3 - first)
    index.needsUpdate = true
  }
}

const roomOf = (m) => ({ x: m.x, y: m.y, z: m.z, box: m.box, ca: cos(m.face ?? m.turn ?? 0), sa: sin(m.face ?? m.turn ?? 0) })

// Show `m`, a label as near() in labels.js gives it, and the goods within
// `reach` of it. The nearest are drawn first; the rest come one a frame.
// `before` picks out of the street's triangles those that stand in the way.
export function show(scene, m, reach = 0.6, from = null, most = 12, before = null) {
  if (!m.again || !m.root) return null
  const meshes = [], undo = []
  // The light comes over the shoulder of whoever looks.
  const face = m.face ?? (from ? atan2(from.x - m.x, from.z - m.z) : 0)
  light.window.value.set(sin(face) * 0.75 + cos(face) * 0.42, 0.66, cos(face) * 0.75 - sin(face) * 0.42).normalize()
  // The window is as bright as the sky is now.
  let dome = null
  scene.traverse((o) => { if (o.isHemisphereLight && !dome) dome = o })
  const sky = () => dome && light.windowTone.value.set(dome.color.r, dome.color.g, dome.color.b).multiplyScalar(dome.intensity * 0.62)
  sky()
  const street = about(scene, m.x, m.y, m.z, reach + 1.2)
  const set = (q, level) => {
    const mesh = draw(q, level)
    if (!mesh) return
    undo.push(hide(street, roomOf(q)))
    q.root.add(mesh)
    mesh.updateWorldMatrix(true, false)
    meshes.push(mesh)
  }
  set(m, 1)
  if (before) undo.push(remove(before(street)))
  const rest = near(m.x, m.z, reach + 1.2).filter((q) => q !== m && q.again && q.root && !(q.x === m.x && q.y === m.y && q.z === m.z) && hypot(q.x - m.x, q.y - m.y, q.z - m.z) - hypot(...q.box) / 2 < reach)
    .sort((a, b) => hypot(a.x - m.x, a.y - m.y, a.z - m.z) - hypot(b.x - m.x, b.y - m.y, b.z - m.z)).slice(0, most)
  let pause = 2
  return {
    step() {
      sky()
      if (pause-- > 0) return
      const q = rest.shift(), began = performance.now()
      if (q) set(q, 0.45)
      // A heap takes longer than a frame. Let a few go by after one.
      pause = floor((performance.now() - began) / 8)
    },
    // What is to be seen on this one (Near.tell).
    seen: meshes[0]?.userData.seen.slice(0, 2) || [],
    triangles: () => meshes.map((o) => o.geometry.index.count / 3),
    dispose() {
      rest.length = 0
      for (const f of undo.reverse()) f()
      for (const o of meshes) {
        o.removeFromParent()
        o.geometry.dispose()
      }
    },
  }
}

// The driver takes a third of a second over the program for these surfaces.
// A speck of nothing asks for it ahead of the first close look (game/warm.js),
// and is taken away when the program must be ready.
let speck = null, waited = 0
export function prepare(scene) {
  if (waited > 600) return
  if (!waited++) {
    const g = new BufferGeometry()
    for (const [name, n] of [['position', 3], ['normal', 3], ['color', 3], ['web', 2], ['at', 3], ['stuff', 2], ['hollow', 1]]) g.setAttribute(name, new BufferAttribute(new Float32Array(3 * n), n))
    g.setIndex([0, 1, 2])
    speck = new Mesh(g, material())
    speck.name = 'Nothing • for the shader'
    speck.frustumCulled = false
    speck.userData.fine = true
    scene.add(speck)
  } else if (waited > 600) {
    speck.removeFromParent()
    speck.geometry.dispose()
  }
}
