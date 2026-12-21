// The fixed parts of the play places: a bowling alley with its fence,
// shed and bench; a skittle ground for ninepins; a costermonger's stall
// with a hand bell; a straw target. Each is built when Will comes near
// and dropped when he goes, one Frame per place, so it costs a few draws
// only while it is in view.
//
// Every place is laid in its own frame: origin at its middle, length
// along local +z, turned by `a` (as a lot is). `solids` are the boxes that
// stop Will and rolling things, in the same rectangles the plan uses.
import * as T from 'three'
import { Frame, mul } from '../../places/craft.js'
import { sign } from '../../places/effects.js'
import { heightAt } from '../../world/ground.js'

const { sin, cos, PI, abs, hypot, max } = Math
const sides = [-1, 1]
const oak = 0x8a6a48, grey = 0x8f8270, turf = 0x5f7440, earth = 0xa68a66

// A rectangle in the plan's form: centre, angle, half width across (a) and
// half length along (b).
export function rect(x, z, a, halfAcross, halfAlong) {
  const c = cos(a), s = sin(a)
  return { x, z, angle: a, c, s, a: halfAcross, b: halfAlong }
}
// The point (u across, v along) of a place.
export const at = (site, u, v) => [site.x + site.c * u + site.s * v, site.z - site.s * u + site.c * v]

// The plan of each kind of place: its size, solids, and where its loose
// pieces start (in local u, v).
export function alleyPlan(site) {
  const L = site.length, W = site.width
  const solids = []
  const rail = (u, v, halfU, halfV) => {
    const [x, z] = at(site, u, v)
    solids.push(rect(x, z, site.angle, halfU, halfV))
  }
  // Fence down both sides and across the far end. The near end is open.
  for (const s of sides) rail(s * (W / 2 + 0.6), 0, 0.06, L / 2 + 0.6)
  rail(0, L / 2 + 0.6, W / 2 + 0.6, 0.06)
  // The shed stands beyond the near end, its open side to the alley.
  rail(-W / 2 + 0.2, -L / 2 - 2.2, 1.2, 0.08)
  rail(-W / 2 + 1.42, -L / 2 - 1.5, 0.08, 0.8)
  rail(-W / 2 - 1.02, -L / 2 - 1.5, 0.08, 0.8)
  const pieces = []
  // Four pairs of bowls on the mat by the shed, and the jack.
  for (let i = 0; i < 8; i++) {
    const [x, z] = at(site, -W / 2 + 0.25 + (i % 4) * 0.26, -L / 2 + 0.7 + floorHalf(i) * 0.3)
    pieces.push({ kind: 'bowl', x, z, r: 0.064, h: 0.12, tint: i < 4 ? 0x9a6a44 : 0x5a3a28, home: [x, z] })
  }
  {
    const [x, z] = at(site, 0.2, L / 2 - 6)
    pieces.push({ kind: 'jack', x, z, r: 0.03, h: 0.06, home: at(site, W / 2 - 0.3, -L / 2 + 0.8) })
  }
  const [bx, bz] = at(site, -W / 2 + 0.2, -L / 2 - 1.6)
  return { solids, pieces, bell: null, mat: at(site, -W / 2 + 0.6, -L / 2 + 0.8), bench: [bx, bz] }
}
const floorHalf = (i) => (i < 4 ? 0 : 1)

export function pinsPlan(site) {
  const L = site.length
  const solids = []
  const [x, z] = at(site, 0, L / 2 + 0.5)
  solids.push(rect(x, z, site.angle, 1.1, 0.08))
  for (const s of sides) {
    const [px, pz] = at(site, s * 1.05, L / 2 - 0.6)
    solids.push(rect(px, pz, site.angle, 0.05, 1.1))
  }
  const pieces = []
  const spacing = 0.34
  // Nine pins in a square set corner-on to the bowler.
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const u = (i - j) * spacing * 0.7071, v = L / 2 - 1.2 + (i + j) * spacing * 0.7071
      const [px, pz] = at(site, u, v)
      pieces.push({ kind: 'pin', x: px, z: pz, r: 0.045, h: 0.38, home: [px, pz] })
    }
  for (let i = 0; i < 2; i++) {
    const [px, pz] = at(site, 0.95, -L / 2 + 0.6 + i * 0.3)
    pieces.push({ kind: 'bowl', x: px, z: pz, r: 0.085, h: 0.16, tint: 0x6a4a30, home: [px, pz] })
  }
  return { solids, pieces, frame: at(site, 0, L / 2 - 1.2), mat: at(site, 0.9, -L / 2 + 0.7) }
}

export function stallPlan(site) {
  const solids = [rect(site.x, site.z, site.angle, 0.4, 0.85)]
  const pieces = []
  for (const s of sides) {
    const [x, z] = at(site, 0.75, s * 0.45)
    pieces.push({ kind: 'basket', x, z, r: 0.26, h: 0.32, fill: 'apples' })
  }
  const bell = at(site, -0.05, 0.55)
  return { solids, pieces, bell }
}

// --- Drawing -------------------------------------------------------------

function fenceRun(b, u0, v0, u1, v1, y) {
  const len = hypot(u1 - u0, v1 - v0)
  const n = max(1, Math.round(len / 2.4))
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n, v = v0 + ((v1 - v0) * i) / n
    b.box(u, y(u, v) + 0.5, v, 0.11, 1.1, 0.11, mul(grey, 0.9 + 0.2 * ((i * 7) % 3) / 3))
  }
  for (const h of [0.45, 0.95]) b.beam([u0, y(u0, v0) + h, v0], [u1, y(u1, v1) + h, v1], 0.07, 0.05, grey)
}

export function drawAlley(site, plan) {
  const g = new T.Group()
  g.name = 'Bowling alley'
  const b = new Frame(g)
  const L = site.length, W = site.width
  const base = heightAt(site.x, site.z)
  const y = (u, v) => heightAt(...at(site, u, v)) - base
  b.local(site.x, base, site.z, site.angle, () => {
    // Rolled turf, edged with boards.
    // Rolled turf in the bands the roller leaves, edged with boards.
    for (let i = 0; i < 8; i++)
      b.box(0, 0.015, -L / 2 + (L / 8) * (i + 0.5), W, 0.05, L / 8, mul(turf, i % 2 ? 1.08 : 0.94), null, 'earth')
    for (const s of sides) b.box(s * (W / 2 + 0.05), 0.07, 0, 0.08, 0.16, L, mul(oak, 0.9), null, 'wood')
    b.box(0, 0.07, L / 2 + 0.05, W + 0.2, 0.16, 0.08, mul(oak, 0.85), null, 'wood')
    // A ditch of loose earth at the far end catches the bowls that run on.
    b.box(0, 0.005, L / 2 - 0.4, W, 0.03, 0.7, mul(earth, 0.8), null, 'earth')
    for (const s of sides) fenceRun(b, s * (W / 2 + 0.6), -L / 2 - 0.4, s * (W / 2 + 0.6), L / 2 + 0.6, y)
    fenceRun(b, -W / 2 - 0.6, L / 2 + 0.6, W / 2 + 0.6, L / 2 + 0.6, y)
    // The shed: three walls of boards, a lean-to roof of tiles, a bench.
    b.local(-W / 2 + 0.2, y(0, -L / 2 - 1.5), -L / 2 - 1.5, 0, () => {
      b.box(0, 1.1, -0.7, 2.5, 2.2, 0.1, mul(oak, 0.8), null, 'wood')
      for (const s of sides) b.box(s * 1.22, 1, 0, 0.1, 2, 1.5, mul(oak, 0.86), null, 'wood')
      b.box(0, 2.25, -0.05, 2.8, 0.08, 1.9, 0x8a4a34, [0.16, 0, 0], 'tiles')
      b.box(0, 0.42, -0.45, 2.2, 0.06, 0.34, mul(oak, 1.1), null, 'wood')
      for (const s of sides) b.box(s * 0.95, 0.2, -0.45, 0.07, 0.4, 0.3, oak, null, 'wood')
      // A mat of boards where the bowls are kept.
      b.box(0.3, 0.02, 1.4, 1.4, 0.03, 0.8, mul(oak, 0.95), null, 'wood')
    })
    // A painted board over the shed: the Half Moon.
    b.local(-W / 2 - 1.4, y(0, -L / 2 - 1.5) - 0.7, -L / 2 - 1.2, PI / 2, () => sign(b, 0, 6))
  })
  b.complete()
  return g
}

export function drawPins(site) {
  const g = new T.Group()
  g.name = 'Skittle ground'
  const b = new Frame(g)
  const L = site.length
  const base = heightAt(site.x, site.z)
  b.local(site.x, base, site.z, site.angle, () => {
    // A beaten earth run with a plank frame for the pins and a backboard.
    b.box(0, 0.01, 0, 1.9, 0.04, L, earth, null, 'earth')
    b.box(0, 0.025, L / 2 - 1.2, 1.5, 0.03, 1.5, mul(oak, 1.05), [0, PI / 4, 0], 'wood')
    for (const s of sides) b.box(s * 1.05, 0.25, L / 2 - 0.6, 0.08, 0.5, 2.2, mul(oak, 0.85), null, 'wood')
    b.box(0, 0.55, L / 2 + 0.5, 2.2, 1.1, 0.1, mul(oak, 0.8), null, 'wood')
    b.box(0, 0.02, -L / 2 + 0.6, 0.8, 0.03, 0.4, mul(oak, 0.95), null, 'wood')
  })
  b.complete()
  return g
}

export function drawStall(site) {
  const g = new T.Group()
  g.name = 'Costermonger’s stall'
  const b = new Frame(g)
  const base = heightAt(site.x, site.z)
  b.local(site.x, base, site.z, site.angle, () => {
    b.box(0, 0.74, 0, 0.7, 0.05, 1.7, mul(oak, 1.1), null, 'wood')
    for (const s of sides) {
      b.beam([-0.3, 0, s * 0.7], [0, 0.72, s * 0.7], 0.06, 0.06, oak)
      b.beam([0.3, 0, s * 0.7], [0, 0.72, s * 0.7], 0.06, 0.06, oak)
    }
    // A few apples on the board in a heap, and a cloth.
    b.box(0, 0.77, -0.2, 0.62, 0.01, 0.8, 0xd8ccb0, null, 'cloth')
  })
  b.complete()
  return g
}

// A brass hand bell with a turned handle, as its own small mesh so it can
// swing when rung.
export function drawBell() {
  const g = new T.Group()
  g.name = 'Hand bell'
  const b = new Frame(g)
  b.lathe(0, 0, 0, [[0, 0.07], [0.012, 0.068], [0.04, 0.05], [0.08, 0.04], [0.1, 0.03], [0.105, 0]], 0xc8a050, 14)
  b.cyl(0, 0.13, 0, 0.012, 0.014, 0.06, 0x5a3a22, 8)
  b.ball(0, 0.17, 0, 0.032, 0.04, 0.032, 0x5a3a22, null, 8)
  b.complete()
  return g
}

// A boss of straw on a three-legged stand, its face along local +z.
export function drawTarget(site) {
  const g = new T.Group()
  g.name = 'Straw target'
  const b = new Frame(g)
  const base = heightAt(site.x, site.z)
  b.local(site.x, base, site.z, site.angle, () => {
    b.cyl(0, 1.2, 0, 0.55, 0.55, 0.3, 0xd8c078, 16, [PI / 2, 0, 0], 'straw')
    for (const [r, c] of [[0.42, 0xf0ead8], [0.3, 0x2a2a2a], [0.18, 0x3a5a9a], [0.07, 0xc8a030]])
      b.cyl(0, 1.2, 0.155, r, r, 0.01, c, 16, [PI / 2, 0, 0], 'base')
    for (const a of [0, 2.1, 4.2]) b.rod([0, 1.2, -0.1], [sin(a) * 0.7, 0, -0.1 + cos(a) * 0.5 - 0.3], 0.03, oak)
  })
  b.complete()
  return g
}
void abs
