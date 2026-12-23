// The beasts at grass: sheep, cattle and horses in the fields that are kept
// for them. A field always has the same ones. The nearest few dozen are the
// animals of src/creatures, which graze, wander, look up and run; the rest,
// as far as they can be made out, are plain shapes standing in their places.
import * as T from 'three'
import { herd } from '../creatures/rig.js'
import { cow, sheep, walk, warm } from '../creatures/beasts.js'
import { horseSteps, horseKind, rider } from '../creatures/horse.js'
import { rng } from '../motion.js'
import { around, fieldAt } from './fields.js'
import { beyond, bankside, toss } from './lie.js'
import { stopped } from './solids.js'
import { gaze, screened } from './screen.js'

const { sin, cos, PI, hypot, atan2, max, min, floor, abs } = Math
const angle = (a) => atan2(sin(a), cos(a))

const pool = { sheep: 15, cattle: 6, horses: 3 }
const size = { sheep: { w: 0.2, l: 0.42, tall: 0.45, room: 1.05 }, cattle: { w: 0.32, l: 0.95, tall: 0.75, room: 2.5 }, horses: { w: 0.3, l: 1.1, tall: 0.8, room: 3 } }
const tile = 128, reach = 760, close = 58, leave = 74

export const cards = {
  sheep: { kind: 'Animal', name: 'Sheep at pasture', also: '', note: 'Small, often horned, and white, grey, brown or black. Graziers near London fattened them for the City’s butchers.' },
  cattle: { kind: 'Animal', name: 'Cattle at pasture', also: '', note: 'Milk came to the City on foot each morning, from the dairies of Islington, Hackney and the fields south of the river.' },
  horses: { kind: 'Horse', name: 'A horse at grass', also: '', note: 'Out of harness for the day. Citizens and carriers paid by the week to have a horse kept at grass outside the town.' },
}
const looks = { sheep: 'flock', cattle: 'kine', horses: 'grazer' }

// Which beasts are in a field, and where each has its place.
function kept(f, mx, mz, list) {
  const out = [], r = rng(floor(toss(f.i * 3 + 1, f.j * 5 + 2, 401) * 1e9)), many = f.stock === 'sheep' ? 16 + floor(24 * r()) : f.stock === 'cattle' ? 4 + floor(7 * r()) : 1 + floor(3 * r())
  // In a few loose companies, facing much the same way.
  const knots = Array.from({ length: f.stock === 'sheep' ? 3 : 2 }, () => [mx + (r() - 0.5) * 52, mz + (r() - 0.5) * 52, r() * 2 * PI])
  for (let n = 0; n < many; n++) {
    const [u, v, way] = knots[floor(r() * knots.length)]
    for (let k = 0; k < 7; k++) {
      const a = r() * 2 * PI, d = (f.stock === 'sheep' ? 11 : 17) * Math.sqrt(r()), x = u + sin(a) * d, z = v + cos(a) * d, on = fieldAt(list, x, z)
      if (on.f !== f || on.off < 4 || beyond(x, z) < 6 || bankside(x, z).off < 5 || stopped(x, z, 0.8)) continue
      if (out.some((q) => hypot(q.x - x, q.z - z) < size[f.stock].room)) continue
      out.push({ kind: f.stock, x, z, hx: x, hz: z, a: way + (r() - 0.5) * 2, tone: r(), size: 0.9 + 0.2 * r(), field: f, live: null })
      break
    }
  }
  return out
}

// The plain shapes: a barrel, a neck and head down at the grass, four legs.
function outline(kind) {
  const pos = [], nor = [], shade = [], ix = []
  const lump = (x, y, z, a, b, c, tilt, k, n = 7, m = 4) => {
    const at = pos.length / 3, s = sin(tilt), t = cos(tilt)
    for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) {
      const u = (i / m) * PI, v = (j / n) * 2 * PI, px = sin(u) * cos(v), py = sin(u) * sin(v), pz = cos(u)
      const y1 = py * b, z1 = pz * c, ny = py / b, nz = pz / c, nx = px / a, l = hypot(nx, ny, nz)
      pos.push(x + px * a, y + y1 * t - z1 * s, z + y1 * s + z1 * t)
      nor.push(nx / l, (ny * t - nz * s) / l, (ny * s + nz * t) / l)
      shade.push(k)
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      const p = at + i * n + j, q = at + i * n + ((j + 1) % n)
      ix.push(p, p + n, q, q, p + n, q + n)
    }
  }
  const [h, w, l, leg, neck] = kind === 'sheep' ? [0.42, 0.17, 0.36, 0.035, 0.24] : kind === 'cattle' ? [0.82, 0.27, 0.66, 0.07, 0.5] : [0.98, 0.25, 0.66, 0.06, 0.62]
  lump(0, h, 0, w, w * 1.12, l, 0, 1, 8, 5)
  for (const s of [-1, 1]) for (const e of [-0.66, 0.62]) lump(s * w * 0.55, (h - w * 0.4) / 2, l * e, leg, (h - w * 0.4) / 2, leg, 0, kind === 'sheep' ? 0.42 : 0.82, 4, 2)
  const low = kind === 'sheep' ? 0.55 : 0.72
  lump(0, h - neck * 0.32, l + neck * 0.34, w * 0.42, w * 0.46, neck * 0.62, low, 0.96, 6, 3)
  lump(0, h - neck * 0.98, l + neck * 0.86, w * 0.33, w * 0.36, neck * 0.42, low + 0.35, kind === 'sheep' ? 0.45 : 0.86, 6, 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(shade.flatMap((k) => [k, k, k]), 3))
  g.setIndex(ix)
  return g
}
const coats = {
  sheep: [0xcfc6b0, 0xc6bca4, 0xd6cdb8, 0xb9ad96, 0x6d5c4b, 0x4a4038],
  cattle: [0x6e3a22, 0x7b4629, 0x3a2b22, 0x8f7350, 0x9c8a72, 0x54301f],
  horses: [0x5b3a24, 0x6d4426, 0x3c2b20, 0x7f7a70, 0x74512f],
}

export function flocks(scene, height) {
  const group = new T.Group()
  group.name = 'Beasts at grass'
  scene.add(group)
  const tiles = new Map(), movers = []
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.name = 'Beasts far off'
  const far = {}, tone = new T.Color(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), scale = new T.Vector3()
  for (const kind in pool) {
    const mesh = (far[kind] = new T.InstancedMesh(outline(kind), material, 900))
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(2700), 3)
    mesh.name = 'Far ' + kind
    mesh.count = 0
    mesh.frustumCulled = false
    group.add(mesh)
  }

  // The near animals, made a step at a time the first time Will comes out.
  let herds = null, job = null
  function* make() {
    yield* warm('sheep', 2)
    yield* warm('cow', 3)
    const made = []
    for (const kind in pool) {
      const rig = herd(group, 'At grass, ' + kind), all = []
      for (let i = 0; i < pool[kind]; i++) {
        const seed = 7100 + i * 37 + kind.length * 1000
        const m = kind === 'sheep' ? sheep(rig, rig.top, seed, 2) : kind === 'cattle' ? cow(rig, rig.top, seed, 3) : yield* horseSteps(rig, rig.top, { ...horseKind(seed, i ? 'riding' : 'cart'), coarse: 3 })
        all.push({ kind, m, gait: kind === 'horses' ? rider(m) : null, fresh: true, body: null, get off() { return !this.body }, v: 0, graze: 1, look: 0, mode: 'graze', until: 0, goal: null, seed: i * 1.7, x: 0, z: 0, a: 0, box: { x: 0, z: 0, a: 0, w: size[kind].w, l: size[kind].l, room: 0.1, speed: 0, top: 1.3 } })
        yield
      }
      const mesh = rig.bake(1e4)
      mesh.frustumCulled = false
      // One that is not in use is too small to be drawn (src/creatures/thin.js).
      for (const a of all) {
        a.mates = all
        a.whole = a.m.root.scale.x
        a.m.root.scale.setScalar(1e-4)
      }
      made.push({ kind, rig, mesh, all })
      yield
    }
    herds = made
  }

  let cx = 1e9, cz = 1e9, stale = true
  function survey(x, z, until) {
    for (let r = 0; r * tile < reach + tile; r++)
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (max(abs(i), abs(j)) !== r) continue
        const u = floor(x / tile) + i, v = floor(z / tile) + j, key = u * 65536 + v
        if (tiles.has(key)) continue
        if (performance.now() > until) return false
        const x0 = u * tile, z0 = v * tile, list = beyond(x0 + tile / 2, z0 + tile / 2) < -tile ? [] : around(x0, z0, x0 + tile, z0 + tile, 40).list
        const beasts = []
        for (const { f, ring } of list) {
          if (!f.stock) continue
          const mx = (ring[0][0] + ring[4][0]) / 2, mz = (ring[0][1] + ring[4][1]) / 2
          if (mx >= x0 && mx < x0 + tile && mz >= z0 && mz < z0 + tile) beasts.push(...kept(f, mx, mz, list))
        }
        tiles.set(key, beasts)
        stale = true
      }
    return true
  }
  // All that stand about him and are not alive near him.
  const standing = []
  let fresh = true
  function gather(x, z) {
    stale = false
    fresh = true
    cx = x
    cz = z
    standing.length = 0
    for (const [key, list] of tiles) {
      if (hypot((floor(key / 65536 + 0.5) + 0.5) * tile - x, 0) > reach + 2 * tile) { tiles.delete(key); continue }
      for (const b of list) {
        if (b.live || hypot(b.x - x, b.z - z) > reach) continue
        b.y = height(b.x, b.z)
        b.seat = m4.compose(at.set(b.x, b.y, b.z), q4.setFromAxisAngle(up, b.a), scale.setScalar(b.size)).toArray(b.seat || [])
        const coat = coats[b.kind]
        b.coat ||= tone.setHex(coat[floor(b.tone * coat.length)]).toArray()
        standing.push(b)
      }
    }
  }
  // Their plain shapes, for those that may be in the picture. `low` is whether
  // the lens is down among the houses, where London may hide them.
  const eye = gaze(), ball = new T.Sphere()
  function regard(cam, low) {
    if (!eye.moved(cam, fresh)) return
    fresh = false
    const n = { sheep: 0, cattle: 0, horses: 0 }
    for (const b of standing) {
      if (n[b.kind] >= 900) continue
      ball.center.set(b.x, b.y + 0.8, b.z)
      ball.radius = 2.5 + cam.position.distanceTo(ball.center) * 0.03
      if (!eye.view.intersectsSphere(ball) || (low && screened(cam.position, b.x, b.z, 1, b.y + 2))) continue
      const mesh = far[b.kind], k = n[b.kind]++
      mesh.instanceMatrix.array.set(b.seat, k * 16)
      mesh.instanceColor.array.set(b.coat, k * 3)
    }
    for (const kind in far) {
      far[kind].count = n[kind]
      far[kind].visible = n[kind] > 0
      far[kind].instanceMatrix.needsUpdate = far[kind].instanceColor.needsUpdate = true
    }
  }
  // Give the animals of the pool to the beasts nearest Will.
  function share(x, z) {
    for (const h of herds) {
      const near = []
      for (let i = floor((x - leave) / tile); i <= floor((x + leave) / tile); i++) for (let j = floor((z - leave) / tile); j <= floor((z + leave) / tile); j++)
        for (const b of tiles.get(i * 65536 + j) || []) if (b.kind === h.kind) near.push(b)
      for (const b of near) b.d = hypot(b.x - x, b.z - z)
      near.sort((a, b) => a.d - b.d)
      for (const a of h.all) if (a.body && hypot(a.body.x - x, a.body.z - z) > leave) {
        a.body.live = null
        a.body = null
        a.m.root.scale.setScalar(1e-4)
        stale = true
      }
      for (const b of near) {
        if (b.d > close) break
        if (b.live) continue
        const a = h.all.find((q) => !q.body) || h.all.reduce((p, q) => (q.body.d > (p?.body.d ?? 0) ? q : p), null)
        if (a.body) {
          // Someone nearer needs it more.
          if (a.body.d < b.d + 9) break
          a.body.live = null
        }
        a.body = b
        b.live = a
        Object.assign(a, { x: b.x, z: b.z, a: b.a, v: 0, mode: 'graze', graze: 1, until: 0, goal: null, fresh: true })
        a.m.root.scale.setScalar(a.whole)
        stale = true
      }
    }
  }
  const r = rng(77)
  let emit = null
  function live(a, t, dt, will) {
    const b = a.body, s = size[a.kind], dx = a.x - will.x, dz = a.z - will.z, d = hypot(dx, dz) || 1, fast = (will.speed || 0) > 3.4 || will.riding
    const shy = a.kind === 'sheep' ? (fast ? 9 : 2.5) : a.kind === 'horses' ? (fast ? 5 : 1.2) : fast ? 4 : 0.9
    // A close look at one: it stays, and the rest go on grazing.
    const eye = a.heed, cue = a.cue
    a.heed = null
    if (cue?.sound) {
      emit?.(cue.sound, { x: a.x, z: a.z })
      cue.sound = null
    }
    if (eye || cue) { a.v = 0; a.mode = cue?.low ? 'graze' : 'look'; a.until = t + 1 }
    else if (d < shy) {
      if (a.mode !== 'run' && emit && r() < 0.3) emit(a.kind === 'sheep' ? 'bleat' : a.kind === 'cattle' ? 'low' : 'snort', { x: a.x, z: a.z })
      a.mode = 'run'
      a.until = t + 1.4 + r() * 1.4
      a.goal = null
      a.heading = atan2(dx, dz) + (r() - 0.5) * 0.5
    } else if (t > a.until) {
      const u = r()
      if (a.mode === 'run') { a.mode = 'look'; a.until = t + 2 + 3 * r() }
      else if (u < 0.55) { a.mode = 'graze'; a.until = t + 6 + 14 * r() }
      else if (u < 0.72) { a.mode = 'look'; a.until = t + 2 + 4 * r() }
      else {
        a.mode = 'walk'
        a.until = t + 3 + 5 * r()
        const w = r() * 2 * PI, k = 2 + 5 * r()
        a.goal = [b.hx + sin(w) * k, b.hz + cos(w) * k]
      }
      if (emit && d < 26 && r() < 0.05) emit(a.kind === 'sheep' ? 'bleat' : a.kind === 'cattle' ? 'low' : 'snort', { x: a.x, z: a.z })
    }
    let want = 0, to = a.a
    if (a.mode === 'walk') {
      const gx = a.goal[0] - a.x, gz = a.goal[1] - a.z
      if (hypot(gx, gz) < 0.5) a.until = 0
      else { to = atan2(gx, gz); want = a.kind === 'sheep' ? 0.55 : 0.7 }
    } else if (a.mode === 'run') { to = a.heading; want = a.kind === 'sheep' ? 2.9 : a.kind === 'horses' ? 3.4 : 1.9 }
    else if (a.mode === 'graze' && sin(t * 0.21 + a.seed * 5) > 0.72) want = 0.14
    // Apart from the others, and together when they run.
    for (const o of a.mates) {
      if (o === a || !o.body) continue
      const ox = a.x - o.x, oz = a.z - o.z, od = hypot(ox, oz)
      if (od < s.room && od > 0.01) { a.x += (ox / od) * dt * 0.5; a.z += (oz / od) * dt * 0.5 }
      if (a.mode === 'run' && o.mode === 'run' && od < 9) to += 0.1 * angle(o.a - to)
      if (a.mode !== 'run' && o.mode === 'run' && od < 3.4 && a.kind === 'sheep' && !eye && !cue) { a.mode = 'run'; a.until = o.until; a.heading = o.a }
    }
    const round = cue?.face !== undefined
    if (round) to = cue.face
    a.a += max(-2.6 * dt, min(2.6 * dt, angle(to - a.a) * (want ? 1 : round ? min(1, 3 * dt) : 0)))
    a.v += (want - a.v) * min(1, dt * 3)
    const X = a.x + sin(a.a) * a.v * dt, Z = a.z + cos(a.a) * a.v * dt
    if (!stopped(X + sin(a.a) * s.l, Z + cos(a.a) * s.l, s.w) && !stopped(X, Z, s.w) && beyond(X, Z) > 4 && bankside(X, Z).off > 3) { a.x = X; a.z = Z }
    else if (a.mode === 'run') a.heading += (a.seed % 2 > 1 ? 1 : -1) * dt * 5
    else { a.v = 0; a.until = min(a.until, t + 0.3) }
    // It lifts its head and looks at whoever comes by.
    const at = cue?.look || eye, turn = angle((at ? atan2(at[0] - a.x, at[2] - a.z) : atan2(-dx, -dz)) - a.a), stare = a.mode === 'look' && d < 24 ? max(-0.9, min(0.9, turn)) : 0
    a.look += (stare - a.look) * min(1, dt * 2)
    const m = a.m
    if (a.gait) {
      if (a.fresh) a.gait.reset()
      a.gait.graze(a.mode === 'graze')
      a.gait.update(t, dt, { x: a.x, z: a.z, a: a.a, speed: a.v, ground: height, watched: !!eye && !cue?.low }, 1)
      a.fresh = false
    } else {
      const k = s.l * 0.6
      m.root.position.set(a.x, height(a.x, a.z), a.z)
      m.root.rotation.order = 'YXZ'
      m.root.rotation.y = a.a
      m.root.rotation.x = atan2(height(a.x - sin(a.a) * k, a.z - cos(a.a) * k) - height(a.x + sin(a.a) * k, a.z + cos(a.a) * k), 2 * k)
      walk(m, t, dt, a.v, a.mode === 'graze' ? 1 : 0, a.look)
    }
    b.x = a.x
    b.z = a.z
    b.a = a.a
    Object.assign(a.box, { x: a.x, z: a.z, a: a.a, speed: a.v })
    movers.push(a.box)
  }

  let last = 0
  return {
    group, movers, regard,
    attach(fn) { emit = fn },
    work(p, until) {
      const whole = survey(p.x, p.z, until)
      if (!herds && beyond(p.x, p.z) > -90) {
        job ||= make()
        while (performance.now() < until) if (job.next().done) break
      }
      return whole
    },
    all(p) { survey(p.x, p.z, Infinity); while (!herds) { job ||= make(); job.next() } stale = true },
    update(will, t) {
      const dt = min(0.1, max(0, t - last))
      last = t
      movers.length = 0
      if (herds && dt) {
        share(will.x, will.z)
        for (const h of herds) {
          let some = false
          for (const a of h.all) if (a.body) { live(a, t, dt, will); some = true }
          h.mesh.visible = some
          if (some) h.rig.near(will.x, will.z)
        }
      }
      if (stale || hypot(will.x - cx, will.z - cz) > 40) gather(will.x, will.z)
    },
    things(out) {
      if (!herds) return
      for (const h of herds) for (const a of h.all) {
        if (!a.body) continue
        const s = size[a.kind]
        out.push({ x: a.x, y: height(a.x, a.z) + s.tall * a.whole, z: a.z, r: a.kind === 'sheep' ? 0.35 : 0.6, head: a.m.named?.head, body: a.m, beast: a, thing: cards[a.kind], look: looks[a.kind] })
      }
    },
    stats: () => ({ far: Object.values(far).map((m) => m.count), live: herds?.map((h) => h.all.filter((a) => a.body).length) }),
  }
}
