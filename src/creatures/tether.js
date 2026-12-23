// A dog on a chain: an oak stake driven into the ground, the chain from it to
// the ring of his collar, and the circle he has worn going round. The chain
// is a string of points that fall, drag on the ground and pull tight, with a
// link drawn at each. One is made for a place and moved to where the dog is
// kept.
import * as T from 'three'
import { Batch } from '../players/geometry.js'
import { finish as F, finishObject } from '../things/surfaces.js'

const { sin, cos, PI, max, min, hypot, atan2, abs, floor } = Math
const tau = PI * 2
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const chance = (n) => {
  const v = sin(n * 91.7 + 47.3) * 43758.5453
  return v - floor(v)
}
// Where he walks, and how far from the stake the chain lets his collar go.
export const track = 1.12
export const chainLength = 1.66
const ringHigh = 0.17
const links = 42, pitch = chainLength / (links - 1)
const inner = 0.16, outer = 1.78

// The worn ground, seen from above: bare trodden earth in a ring, the marks
// of claws in it, and inside it the scrapes of the chain.
let worn = null
function ground() {
  if (worn) return worn
  const n = 1024, c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data
  // Soft blotches at three sizes, from one small table.
  const m = 64, table = Float32Array.from({ length: m * m }, (_, i) => chance(i))
  const noise = (x, y) => {
    const i = floor(x), j = floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
    const at = (a, b) => table[(((b % m) + m) % m) * m + (((a % m) + m) % m)]
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const px = (x / (n - 1) - 0.5) * 2 * outer, pz = (y / (n - 1) - 0.5) * 2 * outer
      const big = noise(px * 4 + 9, pz * 4 + 3), mid = noise(px * 14, pz * 14 + 5), fine = noise(px * 60, pz * 60) * 0.6 + noise(px * 130 + 7, pz * 130) * 0.4
      const r = hypot(px, pz) + 0.1 * (big - 0.5)
      const path = smooth(0.8, 1.0, r) * (1 - smooth(1.3, 1.5, r))
      const inside = 1 - smooth(0.8, 1.0, r), edge = 1 - smooth(1.42, 1.72, r + 0.14 * (mid - 0.5))
      // Rings the chain has scraped as it swept round.
      const scrape = inside * smooth(0.2, 0.36, r) * smooth(0.52, 0.86, noise(r * 74, atan2(pz, px) * 1.6 + 20))
      const dark = 0.84 + 0.3 * fine + 0.18 * (mid - 0.5) - 0.2 * path * mid - 0.12 * scrape
      const wet = path * smooth(0.45, 0.8, big)
      const i = (y * n + x) * 4
      d[i] = (104 - 26 * path - 14 * wet) * dark
      d[i + 1] = (82 - 24 * path - 11 * wet) * dark
      d[i + 2] = (58 - 19 * path - 7 * wet) * dark
      d[i + 3] = 255 * clamp(edge * (path * 0.97 + (1 - path) * (inside * (0.42 + 0.36 * scrape + 0.2 * mid) + (1 - inside) * 0.75 * mid * 1.3)))
    }
  g.putImageData(img, 0, 0)
  // Pads and claws, going both ways.
  for (let i = 0; i < 74; i++) {
    const a = chance(i * 3) * tau, r = track + (chance(i * 5) - 0.5) * 0.34, way = a + (i % 2 ? 0 : PI) + (chance(i * 7) - 0.5) * 0.5
    g.save()
    g.translate((0.5 + (sin(a) * r) / 2 / outer) * n, (0.5 + (cos(a) * r) / 2 / outer) * n)
    g.rotate(-way)
    g.scale(n / 2 / outer, n / 2 / outer)
    g.fillStyle = `rgba(26,17,10,${0.24 + 0.3 * chance(i * 11)})`
    const spot = (x, y, w, h) => (g.beginPath(), g.ellipse(x, y, w, h, 0, 0, tau), g.fill())
    spot(0, 0, 0.02, 0.016)
    for (const x of [-0.021, -0.008, 0.008, 0.021]) spot(0.012 + (abs(x) < 0.01 ? 0.016 : 0.008), x, 0.0085, 0.0062)
    g.restore()
  }
  worn = new T.CanvasTexture(c)
  worn.colorSpace = T.SRGBColorSpace
  worn.anisotropy = 8
  worn.userData.persistent = true
  return worn
}

// `at(x, z)` gives the height of the ground.
export function tether(parent, at) {
  const root = new T.Group()
  root.name = 'A stake and a chain'
  root.visible = false
  parent.add(root)
  // ---- The ground, with the earth thrown up along both sides of the path.
  const round = 72, across = 18
  const geometry = new T.BufferGeometry()
  const place = new Float32Array((round + 1) * (across + 1) * 3), uv = new Float32Array((round + 1) * (across + 1) * 2), index = []
  const row = (j) => inner * 0.1 + (outer - inner * 0.1) * (j / across)
  for (let i = 0; i <= round; i++)
    for (let j = 0; j <= across; j++) {
      const k = i * (across + 1) + j, a = (i / round) * tau, r = row(j)
      uv.set([0.5 + (sin(a) * r) / 2 / outer, 0.5 - (cos(a) * r) / 2 / outer], k * 2)
      if (i < round && j < across) index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1)
    }
  geometry.setAttribute('position', new T.BufferAttribute(place, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const earth = new T.Mesh(geometry, new T.MeshLambertMaterial({ map: ground(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))
  earth.name = 'Worn ground'
  earth.receiveShadow = true
  root.add(earth)
  // ---- The stake, its top beaten over by the mallet.
  const post = new T.Group(), b = new Batch()
  b.kind = F.oak
  b.lathe(0, 0, 0, [[-0.1, 0.05], [0, 0.049], [0.2, 0.047], [0.36, 0.046], [0.385, 0.054], [0.4, 0.056], [0.41, 0.05], [0.414, 0.02], [0.412, 0]], 0x6d5a44, 11)
  b.kind = F.metal
  b.lathe(0, 0, 0, [[ringHigh - 0.018, 0.047], [ringHigh - 0.018, 0.0525], [ringHigh + 0.018, 0.052], [ringHigh + 0.018, 0.047]], 0x3b3835, 16)
  finishObject(b, post)
  post.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true))
  root.add(post)
  // ---- The chain.
  const shape = new T.TorusGeometry(0.0145, 0.0042, 6, 12)
  shape.scale(1, (pitch / 2 + 0.0065) / 0.0145, 1)
  const chain = new T.InstancedMesh(shape, new T.MeshPhongMaterial({ color: 0x4b4743, specular: 0x8d867c, shininess: 46 }), links)
  chain.name = 'Chain'
  chain.castShadow = chain.receiveShadow = true
  chain.frustumCulled = false
  root.add(chain)
  const now = new Float32Array(links * 3), was = new Float32Array(links * 3)
  const p = new T.Vector3(), q = new T.Vector3(), turn = new T.Quaternion(), roll = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), matrix = new T.Matrix4()
  let slack = true, stake = [0, 0, 0]
  const fixed = (i, x, y, z) => {
    now[i * 3] = was[i * 3] = x
    now[i * 3 + 1] = was[i * 3 + 1] = y
    now[i * 3 + 2] = was[i * 3 + 2] = z
  }
  // The ring on his collar. Everything here is in the axes of `parent`.
  function collar(model, out) {
    model.named.neck.updateWorldMatrix(true, false)
    return parent.worldToLocal(model.named.neck.localToWorld(out.set(...model.ring)))
  }
  const self = {
    root,
    x: 0, z: 0,
    // Which ways round are open to him: `clear(x, z)` says where he can walk.
    set(x, z, clear = () => true) {
      self.x = x
      self.z = z
      stake = [x, at(x, z), z]
      post.position.set(...stake)
      post.rotation.set(0.05, x * 7, -0.04)
      for (let i = 0; i <= round; i++)
        for (let j = 0; j <= across; j++) {
          const a = ((i % round) / round) * tau, r = row(j), k = i * (across + 1) + j, n = chance((i % round) * 31 + j) - 0.5, slow = sin(a * 3 + x) * 0.5 + sin(a * 7 + z) * 0.5
          const lip = 0.026 * Math.exp(-(((r - 0.86 - 0.03 * slow) / 0.09) ** 2)) + 0.034 * Math.exp(-(((r - 1.46 - 0.04 * slow) / 0.1) ** 2)) + 0.05 * Math.exp(-((r / 0.13) ** 2))
          const X = x + sin(a) * r, Z = z + cos(a) * r
          place.set([X, at(X, Z) + 0.006 * (1 - smooth(1.6, outer, r)) + lip * (1 + 0.7 * n + 0.3 * slow), Z], k * 3)
        }
      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      self.open = Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * tau
        return clear(x + sin(a) * (track + 0.25), z + cos(a) * (track + 0.25)) && clear(x + sin(a) * track, z + cos(a) * track)
      })
      slack = true
      root.visible = true
    },
    // Each frame, for the dog as he is seen.
    step(dt, model) {
      if (!root.visible) return
      collar(model, p)
      const far = hypot(p.x - stake[0], p.y - stake[1] - ringHigh, p.z - stake[2])
      if (far > chainLength * 1.6) return void (slack = true)
      if (slack) {
        // Laid out straight, to fall from there.
        for (let i = 0; i < links; i++) {
          const f = i / (links - 1)
          fixed(i, stake[0] + (p.x - stake[0]) * f + 0.1 * sin(f * 9) * (1 - f), max(stake[1] + 0.02, stake[1] + ringHigh + (p.y - stake[1] - ringHigh) * f - 0.5 * sin(PI * f)), stake[2] + (p.z - stake[2]) * f + 0.1 * cos(f * 7) * f * (1 - f))
        }
        slack = false
      }
      dt = min(dt, 0.033)
      const fall = 9.8 * dt * dt
      for (let i = 1; i < links - 1; i++) {
        const k = i * 3, low = now[k + 1] < at(now[k], now[k + 2]) + 0.013
        // It drags where it lies.
        const keep = low ? 0.35 : 0.965
        for (let j = 0; j < 3; j++) {
          const v = (now[k + j] - was[k + j]) * keep
          was[k + j] = now[k + j]
          now[k + j] += v - (j === 1 ? fall : 0)
        }
      }
      // It is fast to the side of the post towards him.
      const a = atan2(now[6] - stake[0], now[8] - stake[2])
      fixed(0, stake[0] + sin(a) * 0.056, stake[1] + ringHigh - 0.012, stake[2] + cos(a) * 0.056)
      fixed(links - 1, p.x, p.y, p.z)
      for (let n = 0; n < 22; n++) {
        for (let i = 0; i < links - 1; i++) {
          const k = i * 3, dx = now[k + 3] - now[k], dy = now[k + 4] - now[k + 1], dz = now[k + 5] - now[k + 2]
          const d = hypot(dx, dy, dz) || 1e-6, f = (d - pitch) / d
          const ends = i === 0 ? [0, 1] : i === links - 2 ? [1, 0] : [0.5, 0.5]
          now[k] += dx * f * ends[0]
          now[k + 1] += dy * f * ends[0]
          now[k + 2] += dz * f * ends[0]
          now[k + 3] -= dx * f * ends[1]
          now[k + 4] -= dy * f * ends[1]
          now[k + 5] -= dz * f * ends[1]
        }
      }
      for (let i = 1; i < links - 1; i++) {
        const k = i * 3
        now[k + 1] = max(now[k + 1], at(now[k], now[k + 2]) + 0.0125)
      }
      for (let i = 0; i < links; i++) {
        const j = min(i, links - 2) * 3
        p.set(now[j + 3] - now[j], now[j + 4] - now[j + 1], now[j + 5] - now[j + 2]).normalize()
        turn.setFromUnitVectors(up, p)
        turn.multiply(roll.setFromAxisAngle(up, i % 2 ? PI / 2 + 0.25 : 0.25))
        matrix.compose(q.fromArray(now, i * 3), turn, one)
        chain.setMatrixAt(i, matrix)
      }
      chain.instanceMatrix.needsUpdate = true
    },
    hide() {
      root.visible = false
    },
    dispose() {
      root.removeFromParent()
      geometry.dispose()
      earth.material.dispose()
      shape.dispose()
      chain.material.dispose()
      chain.dispose()
      post.traverse((o) => o.geometry?.dispose())
    },
  }
  return self
}
