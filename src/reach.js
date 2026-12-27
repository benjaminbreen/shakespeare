import * as T from 'three'
import { Frame, breeze, timber } from './places/craft.js'
import { building } from './places/building.js'
import { pile } from './places/fuel.js'
import { floatHull, level as water, wakes, registerHull, hulls } from './thames-water.js'
import { moorings, wildfowl } from './london/river-life.js'
import { gustGLSL } from './world/air.js'
import { londonBridge } from './bridge/span.js'
import { finishBuild } from './world/build.js'
import { later, opening } from './game/slices.js'

// One flat-shaded batch per moving hull or stretch of town. Dimensions are
// compressed across the river, especially the number of bridge bays.
const sides = [-1, 1],
  pi = Math.PI
const oak = 0x604032,
  plank = 0xab6d3c,
  coal = 0x32282a,
  tar = 0x302329,
  honey = 0xd09653,
  hemp = 0xc29b69,
  red = 0xb53a28,
  flax = 0xffe9bb,
  gilt = 0xa88a4a,
  // Verdigris green, kept for small painted accents on the richer craft.
  teal = 0x4a5e46,
  ash = 0x968b7a,
  lead = 0x535a63
const color = new T.Color()
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
// Warm windows, especially visible as the river falls into shadow.
const windowlight = { value: 0 }
material.onBeforeCompile = (s) => {
  s.uniforms.twilight = windowlight
  s.vertexShader =
    'varying float wharfLamp;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  wharfLamp=1.-step(.016,length(color.rgb-vec3(.7454,.33245,.0865)));
 `,
    )
  s.fragmentShader =
    'uniform float twilight; varying float wharfLamp;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
  outgoingLight+=wharfLamp*vec3(1.,.442,.098)*twilight;
  #include <opaque_fragment>
 `,
    )
}
// Keep the gear, crew and hull in one draw. The second component of
// rig gives the mast position for the canvas and pennants.
const fixed = 0, cloth = 1, streamer = 2, sweep = 3, crew = 4, lamp = 5, square = 6, head = 7
const riverTime = { value: 0 }
// One material for every craft on the river, single or instanced. Moving
// parts are tagged per vertex (rig.x) and driven here, never in JavaScript.
// rig.y is a pivot: the mast's z for cloth and streamers, the thole's
// distance out from the centre line for oars and sweeps.
export const vessel = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
vessel.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { riverTime, breeze, twilight: windowlight })
  s.vertexShader = gustGLSL + `
    uniform float riverTime;
    attribute vec2 rig;
    varying vec3 timber;
    varying float lantern, fleck;
  ` + s.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    timber = position;
    lantern = 0.;
    fleck = 1.;
    vec3 origin = modelMatrix[3].xyz;
    #ifdef USE_INSTANCING
      origin = (modelMatrix * instanceMatrix[3]).xyz;
    #endif
    float beat = riverTime * 2.72 + origin.x * .064 + origin.z * .041;
    float run = rig.y-position.z;
    if (rig.x == ${cloth}.) {
      float u = clamp(run*.202, 0., 1.);
      float v = clamp((position.y-1.27)/6.86,0.,1.);
      float loose = sin(3.14159*u) * sin(3.14159*v);
      float gust = sin(beat*.64-3.2*u+v)+.43*sin(beat*1.77-8.*u-4.*v);
      float pressure=streetGust(riverTime-.29,origin.xz);
      transformed.x += loose * (.09+.13*breeze+.19*pressure) * gust;
      transformed.y += sin(3.14159*u)*.047*gust;
      fleck = 1.+.084*gust*loose;
    } else if (rig.x == ${square}.) {
      // A square sail across the boat, filling forward from its yard.
      float u = clamp(abs(position.x)*.3, 0., 1.);
      float v = clamp((rig.y-position.y)*.2, 0., 1.);
      float gust = sin(beat*.55-2.1*u+v)+.38*sin(beat*1.6-6.*v);
      float pressure=streetGust(riverTime-.29,origin.xz);
      float loose = (1.-u*u)*sin(3.14159*min(v*1.1,1.));
      transformed.z += loose*(.06+.08*breeze+.12*pressure)*gust;
      fleck = 1.+.07*gust*loose;
    } else if (rig.x == ${streamer}.) {
      float gust = riverTime*5.3-3.44*run+origin.z*.23;
      float pressure=streetGust(riverTime,origin.xz);
      transformed.x += run*(.086+.062*breeze+.088*pressure)*sin(gust);
      transformed.y += run*(.056*cos(gust)+.064*sin(gust*.38));
      fleck = .96+.14*cos(gust);
    } else if (rig.x == ${sweep}.) {
      float reach = abs(position.x)-rig.y;
      transformed.z += .46*reach*cos(beat);
      transformed.y += reach*(.084-.16*sin(beat));
      transformed.x -= sign(position.x)*reach*.105*cos(beat)*cos(beat);
    } else if (rig.x == ${crew}.) {
      transformed.z -= .3*max(position.y-rig.y,0.)*cos(beat);
    } else if (rig.x == ${head}.) {
      // A man waiting in a moored boat looks about now and then.
      float look = .5*sin(riverTime*.31+origin.x*.7)*smoothstep(.2,.8,sin(riverTime*.13+origin.z));
      vec2 q = position.xz - vec2(0., rig.y);
      transformed.xz = vec2(0., rig.y) + vec2(q.x*cos(look)-q.y*sin(look), q.x*sin(look)+q.y*cos(look));
    } else if (rig.x == ${lamp}.) {
      lantern = 1.+.076*sin(riverTime*9.3+origin.x);
    }
  `)
  s.fragmentShader = `
    uniform float twilight;
    varying vec3 timber;
    varying float lantern, fleck;
  ` + s.fragmentShader.replace('#include <opaque_fragment>', `
    float grain = 110.*timber.y + 59.*timber.x + 1.9*sin(3.*timber.z+timber.y*17.);
    float near = 1.-smoothstep(8.,26.,length(vViewPosition));
    outgoingLight *= fleck + near*(.061*sin(grain)+.032*cos(2.5*grain));
    outgoingLight += lantern*vec3(2.45,.92,.21)*twilight;
    #include <opaque_fragment>
  `)
}

// Seen from across the river, a coarser build of the same craft: fewer
// sides to every spar and figure, half the stations along a hull, no laps.
let coarse = false
export function roughly(make) {
  coarse = true
  try {
    return make()
  } finally {
    coarse = false
  }
}

export class Batch {
  coarse = coarse
  p = []
  rgb = []
  tag = fixed
  pivot = 0
  constructor(boat = false) {
    if (boat) this.rig = []
  }
  tri(a, b, c, paint) {
    this.p.push(...a, ...b, ...c)
    if (this.rig) this.rig.push(this.tag, this.pivot, this.tag, this.pivot, this.tag, this.pivot)
    const { r, g, b: v } = color.setHex(paint)
    this.rgb.push(r, g, v, r, g, v, r, g, v)
  }
  quad(a, b, c, d, k) {
    this.tri(a, b, c, k)
    this.tri(c, d, a, k)
  }
  // y is the base
  box(x, y, z, w, h, d, k) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      c = z - d * 0.5,
      e = z + d * 0.5,
      t = y + h
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], k)
    this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], k)
    this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], k)
    this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], k)
    this.quad([a, t, c], [a, t, e], [b, t, e], [b, t, c], k)
    this.quad([a, y, e], [a, y, c], [b, y, c], [b, y, e], k)
  }
  pane(x, y, z, w, h, k) {
    this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], k)
  }
  rod(a, b, r, k, s = r, n = 5, capped = false) {
    if (this.coarse) n = Math.max(3, n - 2)
    const u = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const v = new T.Vector3(...(Math.abs(u.y) < 0.9 ? [0, 1, 0] : [1, 0, 0])).cross(u).normalize()
    const w = u.clone().cross(v)
    const at = (i, r, c) =>
      v
        .clone()
        .multiplyScalar(Math.cos((2 * pi * i) / n) * r)
        .addScaledVector(w, r * Math.sin((2 * pi * i) / n))
        .add(new T.Vector3(...c))
        .toArray()
    for (let i = 0; i < n; i++) {
      this.quad(at(i, r, a), at(i + 1, r, a), at(i + 1, s, b), at(i, s, b), k)
      if (capped) {
        this.tri(a, at(i + 1, r, a), at(i, r, a), k)
        this.tri(b, at(i, s, b), at(i + 1, s, b), k)
      }
    }
  }
  line(a, b, r = 0.035, k = tar) {
    const offset = ([x, y, z]) =>
      Math.abs(a[1] - b[1]) > Math.abs(a[2] - b[2]) ? [x + r, y, z + r] : [x, y + r, z]
    this.quad(a, b, offset(b), offset(a), k)
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setAttribute('rig', new T.Float32BufferAttribute(this.rig || this.p.map(() => 0).slice(0, (this.p.length / 3) * 2), 2))
    g.computeVertexNormals()
    return g
  }
  mesh(name) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    if (this.rig) g.setAttribute('rig', new T.Float32BufferAttribute(this.rig, 2))
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, this.rig ? vessel : material)
    mesh.name = name
    if (this.hull) mesh.userData.hull = this.hull
    return mesh
  }
}

// Clinker planks follow the same sections as the inner ceiling and sheer.
function hull(m, L, W, H, band, boat = false) {
  m.hull = { length: L, beam: W, height: H }
  const sections = [boat ? 0.105 : 0.55, 0.54, 0.82, 0.94, 1, 1, 0.97, 0.85, 0.65, 0.38, 0.018]
  if (!boat) sections[1] = 0.76
  const ribs = sections.map((r, i) => {
    const t = i / 5 - 1
    const y = H * (1 + Math.abs(t) ** 3 * (t < 0 ? 0.44 : 0.47))
    return { w: r * W, z: t * L, y }
  })
  for (const s of sides) {
    let prev
    for (const { w, z, y } of ribs) {
      const rib = [
        [0.54, -0.6],
        [0.72, 0.12],
        [0.81, 0.31],
        [0.89, 0.5],
        [0.96, 0.69],
        [1, 0.88],
        [1, 1],
        [0.9, 1],
        [0.64, 0.225],
      ].map(([r, q]) => [s * w * r, y * q, z * (q < 0 ? 0.87 : 0.94 + 0.06 * q)])
      if (prev)
        for (let i = 0; i < rib.length - 1; i++)
          m.quad(
            prev[i],
            rib[i],
            rib[i + 1],
            prev[i + 1],
            [tar, 0x4a3426, 0x5e3c28, 0x6a4630, band, 0x8a6240, 0x9a7048, 0x4e3626][i],
          )
      if (boat) {
        m.rod(rib[8], rib[7], 0.034, plank)
        if (prev) {
          for (const n of [2, 3, 4, 5]) m.rod(prev[n], rib[n], n === 4 ? 0.011 : 0.006, n === 4 ? honey : tar, undefined, 4)
          m.rod(prev[7], rib[7], 0.014, oak, undefined, 5)
        }
      }
      prev = rib
    }
  }
  for (const { w, z, y } of [ribs[0], ribs[10]]) {
    m.quad([-w, y, z], [w, y, z], [w * 0.54, -0.6 * y, z * 0.87], [-w * 0.54, -0.6 * y, z * 0.87], oak)
    m.rod([0, -0.54 * y, z * 0.87], [0, y + 0.12, z * 1.01], 0.064, band)
  }
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 7; i++) {
      const at = (j, i) => [(i / 3.5 - 1) * ribs[j].w * 0.76, boat ? 0.13 : H * 0.71, ribs[j].z * 0.955]
      m.quad(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), [plank, 0x98592c, 0xb67b4e][i % 3])
    }
  return ribs
}

function lantern(m, y, z, size = 1) {
  const p = (h, x = 0, d = 0) => [x*size, y+h*size, z+d*size]
  m.rod(p(0), p(.34), .029*size, coal)
  m.tag = lamp
  m.rod(p(.29), p(.54), .102*size, 0xd49650, .116*size, 6)
  m.tag = fixed
  m.rod(p(.23), p(.3), .088*size, coal, .135*size, 6)
  m.rod(p(.54), p(.66), .15*size, coal, .041*size, 6)
  for (let j = 0; j < 6; j++) {
    const x = Math.cos(j*pi/3)*.111, d = Math.sin(j*pi/3)*.111
    m.rod(p(.26,x,d), p(.55,x,d), .009*size, oak)
  }
}

// ---------------------------------------------------------------------------
// A planked hull for the river's small craft. The bow is +z and the
// waterline is y = 0. Stations crowd towards the ends, where the shape
// changes fastest. A round-bilged boat (wherry, peter-boat, ship's boat,
// tilt-boat, hoy) has a keel; a flat one (western barge, lighter) has a
// hard chine and a "swim" at each end, the bottom rising in a flat slope.
const roundSection = [[0.05, 0], [0.43, 0.1], [0.7, 0.25], [0.87, 0.44], [0.955, 0.64], [0.99, 0.82], [1, 1]]
const flatSection = [[0, 0], [0.86, 0], [0.95, 0.07], [0.99, 0.3], [1, 0.62], [1.01, 1]]
const ease = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const shade = (hex, k) => color.setHex(hex).multiplyScalar(k).getHex()

export function planked(m, o) {
  const {
    L, W, H, draft, bowRake = 0, sternRake = 0, bowRise = 0.2, sternRise = 0.1, transom = 0,
    flat = false, swim = 0.2, fine = 1.6, strakes = [0x5e4331, 0x6d4d37], band = 0x7d3a26,
    boot = tar, inside = 0x8a5f3c, cap = 0x6a4a34, wale = 0, forefoot = 0.5, cutaway = 0.7,
  } = o
  let { n = 14 } = o
  m.hull = { length: L, beam: W, height: H }
  if (m.coarse) n = Math.max(6, Math.round(n / 2))
  const laps = o.laps !== false && !m.coarse
  const section = flat ? flatSection : roundSection
  const top = section.length - 1
  const us = Array.from({ length: n + 1 }, (_, i) => -Math.cos((pi * i) / n))
  const plan = (u) => {
    if (flat) return 1 - 0.12 * u ** 4
    if (u < 0 && transom) return Math.sqrt(Math.max(0, 1 - u * u * (1 - transom * transom)))
    return Math.max(0, 1 - Math.abs(u) ** fine) ** 0.6
  }
  const keel = (u) =>
    flat
      ? -draft + (draft + H * 0.5) * ease(1 - swim, 1, Math.abs(u))
      : -draft * (1 - (u > 0 ? cutaway : 0.7) * ease(u > 0 ? forefoot : 0.5, 1, u > 0 ? u : -u * (transom ? 0.6 : 1)))
  const sheer = (u) => H + (u > 0 ? bowRise * u ** 2.4 : sternRise * (-u) ** 2.4)
  const point = (u, k, s, inset = 0) => {
    const [xr, yr] = section[k]
    const b = W * plan(u)
    const y0 = keel(u), y1 = sheer(u)
    let z = u * L
    if (u > 0) z += bowRake * ease(0.55, 1, u) * yr
    else z -= sternRake * ease(0.55, 1, -u) * yr
    return [s * Math.max(0, b * xr - inset), y0 + (y1 - y0) * yr, z]
  }
  const lap = shade(strakes[0], 0.62)
  for (const s of sides) {
    for (let i = 0; i < n; i++) {
      const u = us[i], v = us[i + 1]
      for (let k = 0; k < top; k++) {
        const a = point(u, k, s), b = point(v, k, s), c = point(v, k + 1, s), d = point(u, k + 1, s)
        const mid = (a[1] + b[1] + c[1] + d[1]) / 4
        m.quad(a, b, c, d, k === top - 1 ? band : mid < 0.03 ? boot : strakes[k % strakes.length])
        // The lower edge of each plank laps over the one below.
        if (laps && k > 0 && mid > -0.02) {
          const out = s * 0.006
          m.quad([a[0] + out, a[1], a[2]], [b[0] + out, b[1], b[2]], [b[0] + out, b[1] + 0.024, b[2]], [a[0] + out, a[1] + 0.024, a[2]], lap)
        }
        // The ceiling inside, above the floor.
        if (k > (m.coarse ? top - 2 : 1)) {
          const t = 0.03
          const ia = point(u, k, s, t), ib = point(v, k, s, t), ic = point(v, k + 1, s, t), id = point(u, k + 1, s, t)
          m.quad(ia, ib, ic, id, k % 2 ? inside : shade(inside, 0.86))
        }
      }
      // The gunwale capping, and a wale along the sheer on larger craft.
      const a = point(u, top, s), b = point(v, top, s)
      const c = point(v, top, s, 0.07), d = point(u, top, s, 0.07)
      m.quad([a[0], a[1] + 0.025, a[2]], [b[0], b[1] + 0.025, b[2]], [c[0], c[1] + 0.025, c[2]], [d[0], d[1] + 0.025, d[2]], cap)
      if (wale) {
        const p = point(u, top - 1, s), q = point(v, top - 1, s)
        m.rod([p[0] + s * 0.02, p[1] + 0.06, p[2]], [q[0] + s * 0.02, q[1] + 0.06, q[2]], wale, cap, wale, 4)
      }
    }
  }
  // Close the ends: a stem post on a pointed end, a board on a square one.
  for (const end of [-1, 1]) {
    const u = end
    if (plan(u) < 0.02) {
      const a = point(u, 0, 1), b = point(u, top, 1)
      m.rod([0, a[1] - 0.02, a[2] - end * 0.03], [0, b[1] + 0.06, b[2] + end * 0.02], flat ? 0.08 : 0.045, oak, flat ? 0.08 : 0.04, 5)
    } else {
      const paint = !flat && end < 0 ? o.stern ?? band : boot
      for (let k = 0; k < top; k++) {
        m.quad(point(u, k, -1), point(u, k, 1), point(u, k + 1, 1), point(u, k + 1, -1), k === top - 1 ? band : paint)
      }
      const a = point(u, top, -1), b = point(u, top, 1)
      m.box(0, a[1] - 0.02, a[2], b[0] * 2 + 0.06, 0.07, 0.07, cap)
    }
  }
  const breadth = (z, y) => {
    const u = Math.max(-1, Math.min(1, z / L))
    const y0 = keel(u), y1 = sheer(u)
    const yr = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))
    let k = 0
    while (k < top - 1 && section[k + 1][1] < yr) k++
    const [x0, r0] = section[k], [x1, r1] = section[k + 1]
    return W * plan(u) * (x0 + ((x1 - x0) * (yr - r0)) / Math.max(1e-6, r1 - r0))
  }
  return { point, keel, sheer, plan, breadth, us }
}

// A board across the boat at height y, cut to the planking.
function thwart(m, h, z, y, depth = 0.26, paint = 0x9a6a42, inset = 0.04) {
  const w = 2 * (h.breadth(z, y) - inset)
  m.box(0, y - 0.065, z, w, 0.065, depth, paint)
  return w / 2
}
// Floorboards over the frames between two stations.
function floor(m, h, z0, z1, y, paint = 0x7a5232) {
  const steps = 6
  for (let i = 0; i < steps; i++) {
    const a = z0 + ((z1 - z0) * i) / steps, b = z0 + ((z1 - z0) * (i + 1)) / steps
    const wa = h.breadth(a, y) * 0.94, wb = h.breadth(b, y) * 0.94
    m.quad([-wa, y, a], [wa, y, a], [wb, y, b], [-wb, y, b], i % 2 ? paint : shade(paint, 0.9))
  }
}

// People in the boats are small and seen across the water: the shared
// figures of the streets would cost more than every boat together. These
// follow the plain cloth colours of the townspeople.
const skin = 0xc08a66,
  hose = 0x3b3130
const coats = { russet: 0x7b4a33, blue: 0x3d4a62, frieze: 0x6e6656, tawny: 0x8a6239, black: 0x2c2726, livery: 0x34466a }
export function sitter(m, x, y, z, f = 1, coat = coats.russet, cap = coal, foot = 0, moving = false) {
  // y is the top of the seat; f = 1 faces the bow.
  const t0 = m.tag, p0 = m.pivot
  for (const s of sides) {
    m.rod([x + s * 0.1, y + 0.07, z], [x + s * 0.1, y + 0.09, z + f * 0.4], 0.075, hose, 0.066, 5)
    m.rod([x + s * 0.1, y + 0.09, z + f * 0.4], [x + s * 0.11, foot + 0.04, z + f * 0.47], 0.062, hose, 0.05, 5)
    m.box(x + s * 0.11, foot, z + f * 0.53, 0.1, 0.07, 0.24, coal)
  }
  if (moving) {
    m.tag = crew
    m.pivot = y
  }
  m.rod([x, y + 0.02, z - f * 0.03], [x, y + 0.6, z], 0.19, coat, 0.165, 7)
  for (const s of sides) {
    m.rod([x + s * 0.19, y + 0.55, z], [x + s * 0.23, y + 0.3, z + f * 0.2], 0.06, coat, 0.05, 5)
    m.rod([x + s * 0.23, y + 0.3, z + f * 0.2], [x + s * 0.2, y + 0.34, z + f * 0.42], 0.05, coat, 0.04, 5)
  }
  m.rod([x, y + 0.6, z], [x, y + 0.66, z], 0.12, 0xe2d8c4, 0.1, 6)
  m.rod([x, y + 0.64, z], [x, y + 0.76, z + f * 0.01], 0.07, skin, 0.095, 6)
  m.rod([x, y + 0.76, z + f * 0.01], [x, y + 0.86, z], 0.095, skin, 0.07, 6, true)
  m.rod([x, y + 0.84, z - f * 0.01], [x, y + 0.86, z - f * 0.01], 0.14, cap, 0.145, 7)
  m.rod([x, y + 0.855, z - f * 0.02], [x, y + 0.9, z - f * 0.03], 0.12, cap, 0.07, 7, true)
  m.tag = t0
  m.pivot = p0
}

// A small seated figure that turns its head (moored, waiting).
function waiting(m, x, y, z, f, coat, cap) {
  sitter(m, x, y, z, f, coat, cap, 0.02)
  m.tag = head
  m.pivot = z
  m.rod([x, y + 0.66, z + f * 0.08], [x, y + 0.75, z + f * 0.12], 0.03, skin, 0.02, 4)
  m.tag = fixed
}

// One scull or oar: loom, leather at the thole, a narrow blade.
function oar(m, from, to, r = 0.026, blade = 0.42, paint = 0x7d3a26) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to)
  const d = b.clone().sub(a)
  const len = d.length()
  d.normalize()
  const at = (k) => a.clone().addScaledVector(d, k * len).toArray()
  m.rod(at(0), at(1 - blade / len), r, 0xb08458, r * 1.25, 5)
  m.rod(at(0), at(0.08), r * 1.3, oak, r * 1.3, 5)
  const side = new T.Vector3(0, 1, 0).cross(d).normalize()
  const up = d.clone().cross(side).normalize()
  const flatBlade = Math.abs(d.y) < 0.5 ? up : side
  const w = 0.075
  const q = (k, s) => a.clone().addScaledVector(d, k * len).addScaledVector(flatBlade, s * w).toArray()
  const k0 = 1 - blade / len
  m.quad(q(k0, -0.4), q(k0, 0.4), q(1, 1), q(1, -1), 0xa77a4e)
  m.quad(q(1 - 0.06, -1), q(1 - 0.06, 1), q(1, 1), q(1, -1), paint)
}

// ---------------------------------------------------------------------------
// The Thames wherry: long and narrow, clinker-built, with a long raked bow
// that runs up onto a stair, and a cushioned seat for the fare in the stern
// with a backboard behind it. The waterman sits amidships facing the fare.
// kind: 'ride' (the playable boat, with separate sculls), 'empty' (moored,
// sculls shipped and crossed), 'waiting' (a waterman on his thwart),
// 'sculler' or 'oars' (under way with fares).
const cushions = [0x7b3328, 0x4c5a3c, 0x6e5a3a, 0x5e3029]
function wherryHull(m, look = 0) {
  return planked(m, {
    L: 2.7, W: 0.775, H: 0.5, draft: 0.2, bowRake: 0.95, bowRise: 0.5, sternRake: 0.2, sternRise: 0.16,
    transom: 0.4, fine: 1.45, n: 12, forefoot: 0.25, cutaway: 1.15,
    strakes: [[0x6b4a33, 0x5c3f2d], [0x7a5233, 0x684630], [0x5f4535, 0x6f5140]][look % 3],
    band: [0x7d3a26, 0x4a5e46, 0x8a6a34][look % 3], stern: [0x7d3a26, 0x7a5a2c, 0x4a5e46][look % 3],
    boot: 0x2f2723, inside: 0x8c623e, cap: 0x5a3e2c,
  })
}
function wherryFittings(m, h, look = 0) {
  const cushion = cushions[look % cushions.length]
  floor(m, h, -2.62, 2.2, 0.05)
  // A pale rule and a small panel painted on the stern board.
  {
    const p = (k, x, dy = 0) => {
      const q = h.point(-1, k, x)
      return [q[0] * 0.92, q[1] + dy, q[2] - 0.012]
    }
    m.quad(p(4, -1, 0.1), p(4, 1, 0.1), p(4, 1, 0.16), p(4, -1, 0.16), 0xc8b48a)
    m.quad(p(3, -0.45, 0.02), p(3, 0.45, 0.02), p(3, 0.45, 0.14), p(3, -0.45, 0.14), 0xc8b48a)
  }
  // The fare's seat, its cushion and the backboard behind it.
  const half = thwart(m, h, -1.42, 0.43, 0.36, 0x9a6a42)
  m.box(0, 0.43, -1.42, half * 2 - 0.12, 0.055, 0.32, cushion)
  for (const s of sides) {
    // Side seats along the stern sheets.
    const a = h.breadth(-1.95, 0.4), b = h.breadth(-1.0, 0.4)
    m.quad([s * (a - 0.02), 0.4, -1.95], [s * (b - 0.02), 0.4, -1.0], [s * (b - 0.3), 0.4, -1.0], [s * (a - 0.27), 0.4, -1.95], 0x9a6a42)
    m.quad([s * (a - 0.04), 0.45, -1.93], [s * (b - 0.04), 0.45, -1.02], [s * (b - 0.27), 0.45, -1.02], [s * (a - 0.25), 0.45, -1.93], cushion)
  }
  const back = h.breadth(-1.98, 0.6) - 0.03
  m.quad([-back, 0.42, -1.96], [back, 0.42, -1.96], [back * 0.96, 0.9, -2.08], [-back * 0.96, 0.9, -2.08], 0x7d3a26)
  m.quad([-back * 0.8, 0.5, -1.955], [back * 0.8, 0.5, -1.955], [back * 0.78, 0.82, -2.06], [-back * 0.78, 0.82, -2.06], 0xb89a6a)
  m.box(0, 0.88, -2.08, back * 2, 0.06, 0.07, 0x5a3e2c)
  // The waterman's thwart and a short one forward.
  thwart(m, h, 0.35, 0.43, 0.3)
  thwart(m, h, 1.64, 0.4, 0.24)
  // Thole pins for the sculls.
  for (const s of sides) {
    const x = h.breadth(-0.12, 0.5) - 0.03
    for (const z of [-0.2, -0.04]) m.rod([s * x, 0.5, z], [s * x, 0.7, z], 0.022, coal, 0.024, 4)
  }
  // A short foredeck under the raked bow, and the painter coiled on it.
  const fore = h.breadth(2.25, 0.55)
  m.quad([-fore, 0.56, 2.25], [fore, 0.56, 2.25], [0, 0.98, 3.6], [0, 0.98, 3.6], 0x7a5232)
  for (let i = 0; i < 2; i++) {
    const r = 0.09 + i * 0.03
    for (let j = 0; j < 8; j++) {
      const at = (a) => [r * Math.cos((a * pi) / 4), 0.6 + i * 0.014, 2.45 + r * Math.sin((a * pi) / 4)]
      m.rod(at(j), at(j + 1), 0.014, hemp, 0.014, 3)
    }
  }
  // A wooden bailer under the forward thwart.
  m.box(0.22, -0.035, 1.1, 0.2, 0.07, 0.26, 0x8a6a48)
  m.rod([0.22, 0.03, 0.98], [0.22, 0.1, 0.86], 0.015, oak, 0.015, 4)
}

export function makeWherry() {
  const group = new T.Group(),
    m = new Batch(true)
  group.name = 'Passenger wherry'
  const h = wherryHull(m, 0)
  registerHull(0, group, m.hull)
  wherryFittings(m, h, 0)
  lantern(m, 0.8, 2.55, 0.5)
  for (const s of sides) {
    const blade = new Batch(true)
    blade.rod([s * -0.64, 0, 0], [s * 1.16, 0, 0], 0.026, 0xb08458, 0.044, 7)
    blade.rod([s * -0.16, 0, 0], [s * 0.14, 0, 0], 0.041, 0x6b5a44, 0.044, 7)
    blade.rod([s * -0.65, 0, 0], [s * -0.44, 0, 0], 0.031, oak, 0.033, 7, true)
    for (const side of sides) {
      const z = 0.016 * side
      blade.quad([s * 1.07, 0.039, z], [s * 1.07, -0.039, z], [s * 1.86, -0.112, z], [s * 1.86, 0.112, z], 0xa77a4e)
      blade.quad([s * 1.75, 0.105, z * 1.15], [s * 1.75, -0.105, z * 1.15], [s * 1.86, -0.112, z * 1.15], [s * 1.86, 0.112, z * 1.15], 0x7d3a26)
    }
    const scull = blade.mesh(s > 0 ? 'portOar' : 'starboardOar')
    scull.position.set(s * 0.744, 0.625, -0.12)
    scull.rotation.z = -s * 0.386
    group.add(scull)
  }
  group.add(m.mesh('Oak planking and thwarts'))
  return group
}

// The other wherries on the river share the hull and the fittings.
export function wherry(kind = 'empty', look = 1) {
  const m = new Batch(true)
  const h = wherryHull(m, look)
  wherryFittings(m, h, look)
  const x = h.breadth(-0.12, 0.5) - 0.03
  if (kind === 'empty') {
    // Sculls shipped: laid in the boat, crossed, blades forward.
    oar(m, [-0.42, 0.47, -1.75], [0.3, 0.5, 2.0], 0.024, 0.5)
    oar(m, [0.42, 0.49, -1.7], [-0.28, 0.52, 2.05], 0.024, 0.5)
  } else if (kind === 'waiting') {
    waiting(m, 0, 0.43, 0.35, -1, [coats.frieze, coats.blue, coats.russet][look % 3], coal)
    // Sculls out, blades resting on the water.
    for (const s of sides) oar(m, [s * (x - 0.55), 0.62, -0.05], [s * (x + 1.75), 0.02, -0.4], 0.024)
  } else {
    m.pivot = x
    const rowers = kind === 'oars' ? [[0.35, 1], [1.64, -1]] : [[0.35, 0]]
    for (const [z, side] of rowers) {
      sitter(m, 0, z > 1 ? 0.4 : 0.43, z, -1, [coats.frieze, coats.blue, coats.russet][(look + z) % 3 | 0], coal, -0.02, true)
      m.tag = sweep
      m.pivot = x
      const reachOut = kind === 'oars' ? 2.6 : 1.9
      for (const s of side ? [side] : sides) {
        m.rod([s * (x - (side ? 0.9 : 0.55)), 0.68, z - 0.12 + 0.3], [s * (x + reachOut), 0.0, z - 0.12], 0.024, 0xb08458, 0.03, 5)
        m.quad([s * (x + reachOut - 0.5), 0.12, z - 0.12], [s * (x + reachOut), 0.0, z - 0.2], [s * (x + reachOut), 0.0, z - 0.04], [s * (x + reachOut - 0.5), 0.12, z - 0.1], 0xa77a4e)
      }
      m.tag = fixed
    }
    // A fare or two in the stern sheets.
    const fares = kind === 'oars' ? [[-0.24, coats.black, 0x2a2420], [0.24, coats.tawny, coal]] : [[0, [coats.black, coats.tawny, coats.blue][look % 3], 0x2a2420]]
    for (const [fx, coat, hat] of fares) sitter(m, fx, 0.49, -1.5, 1, coat, hat, -0.02)
    lantern(m, 0.8, 2.55, 0.45)
  }
  return m.mesh(kind === 'oars' ? 'Oars' : kind === 'sculler' ? 'Sculler' : 'Moored wherry')
}

// Western barge: the flat, swim-headed barge of the upper Thames, with one
// mast that lowers for the bridges above London, one square sail, and a
// long sweep over the stern to steer. Loaded with malt or meal in sacks
// under a tarpaulin, or with firewood and timber in the open.
// A filled sack lying on its side: a soft pillow with a tied neck.
function sack(m, x, y, z, turn = 0, tone = 0x9c8a68) {
  const c = Math.cos(turn), s = Math.sin(turn)
  const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c]
  const top = shade(tone, 1.08), side = shade(tone, 0.9)
  const w = 0.27, l = 0.42, h = 0.3
  // A pillow: a narrow top, a full middle, a narrower foot.
  const ring = (v, k) => [at(-w * k, v, -l * k), at(w * k, v, -l * k), at(w * k, v, l * k), at(-w * k, v, l * k)]
  const a = ring(0, 0.85), b = ring(h * 0.5, 1), d = ring(h, 0.72)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    m.quad(a[i], a[j], b[j], b[i], side)
    m.quad(b[i], b[j], d[j], d[i], tone)
  }
  m.quad(d[0], d[1], d[2], d[3], top)
  m.rod(at(0, h * 0.45, l), at(0, h * 0.5, l + 0.12), 0.05, side, 0.03, 3)
}
export function westernBarge(underway = false) {
  const m = new Batch(true)
  const h = planked(m, {
    L: 7, W: 1.75, H: 0.82, draft: 0.5, flat: true, swim: 0.2, n: 12, laps: false,
    strakes: [0x4e3a2c, 0x584232], band: 0x5d4636, boot: 0x2b2421, inside: 0x6e5038, cap: 0x4a3628, wale: 0.06,
  })
  floor(m, h, -5.4, 5.4, 0.08, 0x6a4c34)
  // Cross beams and a small deck at each end.
  for (const z of [-5.6, -2.4, 1.0, 4.6]) thwart(m, h, z, 0.78, 0.22, 0x5a4230, 0.03)
  for (const s of [-1, 1]) {
    const z0 = s * 5.7, z1 = s * 6.85
    const a = h.breadth(z0, 0.8), b = h.breadth(z1, 0.95)
    m.quad([-a, 0.8, z0], [a, 0.8, z0], [b, 0.95, z1], [-b, 0.95, z1], 0x5a4230)
  }
  // The long steering sweep over the stern.
  m.rod([0, 1.15, -5.9], [0.25, 1.35, -6.6], 0.05, oak, 0.05, 5)
  m.rod([0.1, 1.55, -4.2], [0.45, 0.05, -11.2], 0.06, 0x8a6a48, 0.07, 5)
  m.quad([0.32, 0.45, -9.8], [0.62, 0.45, -9.8], [0.62, -0.25, -11.3], [0.32, -0.25, -11.3], 0x7a5a3c)
  const mast = 1.5
  if (underway) {
    // Mast up, yard across, the square sail drawing before the wind.
    const top = 9.6, yard = 8.2, foot = 1.7, half = 2.7
    m.rod([0, -0.2, mast], [0, top, mast], 0.13, 0x8a6a48, 0.07, 6)
    m.rod([-half - 0.3, yard, mast + 0.12], [half + 0.3, yard, mast + 0.12], 0.07, oak, 0.07, 5)
    m.tag = square
    m.pivot = yard
    const tones = [0xd9c9a6, 0xcbb995, 0xd3c29e, 0xc4b290]
    const at = (u, v) => [u * (half - 0.1 * v), yard - v * (yard - foot), mast + 0.2 + 0.55 * Math.sin(pi * v) * (1 - u * u * 0.6)]
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        const u0 = -1 + i / 3, u1 = -1 + (i + 1) / 3, v0 = j / 5, v1 = (j + 1) / 5
        m.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), tones[i % tones.length])
      }
    m.tag = fixed
    for (const s of sides) {
      m.line([s * half, foot, mast + 0.3], [s * 1.7, 0.9, -1.2], 0.025)
      m.line([0, top - 0.2, mast], [s * 1.75, 0.85, mast - 1.3], 0.03)
    }
    m.line([0, top - 0.3, mast], [0, 1.0, 6.8], 0.03)
    pennant(m, top + 0.3, mast, 1.6, 0x7d3a26)
    // Steersman at the sweep, a hand forward.
    sailor(m, 0.95, -5.0, coats.russet)
    sitter(m, 0.5, 0.8, 4.2, -1, coats.frieze, coal, 0.8)
  } else {
    // Mast lowered aft on a crutch, the sail furled along it.
    m.rod([0, 0.6, mast], [0, 1.9, -5.4], 0.13, 0x8a6a48, 0.08, 6)
    m.rod([0, 0.75, -5.4], [0, 1.95, -5.4], 0.05, oak, 0.05, 4)
    m.rod([-0.18, 1.9, -5.4], [0.18, 1.9, -5.4], 0.05, oak, 0.05, 4)
    // The yard and the furled sail lashed along the lowered mast.
    m.rod([0.2, 1.2, 0.4], [0.2, 2.02, -5.2], 0.06, oak, 0.06, 4)
    m.rod([0.2, 1.08, 0.2], [0.2, 1.9, -4.9], 0.17, 0xb4a586, 0.14, 5)
    for (let i = 0; i < 6; i++) {
      const u = 0.1 + i * 0.16, z = 0.2 - u * 5.1, y = 1.08 + u * 0.82
      m.rod([0.2, y - 0.17, z], [0.2, y + 0.18, z], 0.18, 0x8a7a5a, 0.18, 4)
    }
  }
  // Cargo: sacks of malt, part under a tarred cloth, or billets and faggots.
  if (!underway) {
    const r = (i) => Math.sin(i * 12.9898) * 0.5
    let i = 0
    for (let tier = 0; tier < 3; tier++)
      for (let row = 0; row < 5 - tier; row++)
        for (let k = -2; k <= 2 - (tier ? 1 : 0); k++) {
          i++
          sack(m, k * 0.6 + tier * 0.3 + r(i) * 0.06, 0.08 + tier * 0.27, -4.4 + row * 0.95 + tier * 0.47 + r(i + 3) * 0.08, r(i + 7) * 0.35, [0x857356, 0x7a6a50, 0x8c7a5c][i % 3])
        }
    // The tarpaulin over the forward stack, roped down to the gunwales.
    const y = 1.0, cloth = [0x4a423a, 0x423b34]
    m.rod([0, y, 0.6], [0, y, 4.9], 0.05, oak, 0.05, 4)
    for (let j = 0; j < 4; j++) {
      const z0 = 0.5 + j * 1.12, z1 = z0 + 1.12
      for (const s of sides) {
        const sag = 0.08 * Math.sin((j % 2) * pi)
        m.quad([0, y + 0.05, z0], [0, y + 0.05, z1], [s * 1.62, 0.5, z1], [s * 1.62, 0.5, z0], cloth[(j + (s > 0)) % 2])
        m.quad([s * 1.62, 0.5, z0], [s * 1.62, 0.5, z1], [s * 1.68, 0.3, z1], [s * 1.68, 0.3, z0], cloth[0])
        m.line([s * 0.8, y - 0.28 - sag, z0], [s * 1.66, 0.25, z0], 0.025, hemp)
      }
    }
    for (const z of [0.5, 4.98]) m.quad([-1.62, 0.5, z], [1.62, 0.5, z], [0, y + 0.05, z], [0, y + 0.05, z], cloth[1])
  } else {
    // Cleft billets stacked crosswise, the split ends out on both faces, then
    // faggots of brushwood bound in two places. This mesh has flat paint only,
    // so the stack is drawn here from the plan of the shared one.
    const bark = [0x5e4d3b, 0x6f5d48, 0x4f4032], cut = [0xb08e64, 0x9c7c58, 0xa38460, 0x8d7a62]
    for (const [z0, z1] of [[-4.6, -3.4], [-2.7, -1.5]]) {
      const zc = (z0 + z1) / 2
      m.box(0, 0.05, zc, 2.4, 0.9, z1 - z0 - 0.12, 0x2f261d)
      for (const [i, q] of pile(2.7, 1.25, { seed: 5 - Math.round(z0), staked: true, coarse: 2 }).entries()) {
        const out = 0.05 * ((i * 0.618) % 1), at = ([u, v], z) => [q.x - 1.35 + u, 0.05 + q.y + v, z]
        for (const [j, p] of q.pts.entries()) {
          const next = q.pts[(j + 1) % q.pts.length]
          for (const z of [z0 - out, z1 + out]) m.tri(at(q.heart, z), at(p, z), at(next, z), cut[(i + (j === 1)) % 4])
          if (q.open) m.quad(at(p, z0 - out), at(next, z0 - out), at(next, z1 + out), at(p, z1 + out), q.bark[j] ? bark[i % 3] : cut[(i + 1) % 4])
        }
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 0.95 - 0.95, z = 3.4 + Math.floor(i / 3) * 0.05, y = 0.27 + Math.floor(i / 3) * 0.34
      m.rod([x, y, z - 0.8], [x, y, z + 0.8], 0.15, 0x3d3226, 0.15, 5)
      for (let j = 0; j < 9; j++) {
        const a = j * 0.7 + i, b = a + 0.3 * Math.sin(j * 5 + i), far = 0.16 + 0.03 * Math.sin(j * 3)
        m.rod([x + far * Math.cos(a), y + far * Math.sin(a), z - 0.88 - 0.06 * (j % 3)],
          [x + far * Math.cos(b), y + far * Math.sin(b), z + 0.9 + 0.05 * (j % 4)], 0.045, [0x6e5a3a, 0x7d6844, 0x5a4833][j % 3], 0.03, 3)
      }
      for (const d of [-0.55, 0.55]) m.rod([x, y, z + d], [x, y, z + d + 0.05], 0.225, 0x9a8458, 0.225, 7)
    }
  }
  lantern(m, 0.95, 6.6, 0.7)
  return m.mesh(underway ? 'Western barge' : 'Moored western barges')
}

// Lighter: a plain open flat, worked down on the tide with long sweeps.
export function lighter(underway = false, cargo = 'casks') {
  const m = new Batch(true)
  const h = planked(m, {
    L: 5, W: 1.6, H: 0.62, draft: 0.45, flat: true, swim: 0.24, n: 10, laps: false,
    strakes: [0x45362b, 0x4e3d30], band: 0x4a3a2e, boot: 0x2a2320, inside: 0x5e4634, cap: 0x3e3026, wale: 0.05,
  })
  floor(m, h, -3.9, 3.9, 0.08, 0x5a4230)
  for (const z of [-3.9, 0, 3.9]) thwart(m, h, z, 0.6, 0.2, 0x4e3a2c, 0.03)
  if (cargo === 'coal') {
    for (const z of [-2.4, 2.0]) {
      m.rod([0, -0.2, z - 1.6], [0, -0.2, z + 1.6], 1.35, 0x1f1c1c, 1.2, 7)
      m.rod([0, 0.2, z - 1.1], [0, 0.5, z + 1.1], 0.95, 0x262222, 0.3, 7, true)
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = (i % 2) * 1.0 - 0.5, z = -2.6 + Math.floor(i / 2) * 1.0
      m.rod([x - 0.4, 0.44, z], [x + 0.4, 0.44, z], 0.36, 0x8a6440, 0.36, 8, true)
      for (const d of [-0.28, 0, 0.28]) m.rod([x + d, 0.44, z], [x + d + 0.04, 0.44, z], 0.375, coal, 0.375, 8)
    }
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 1.1 - 0.55, z = 1.4 + Math.floor(i / 2) * 1.25
      m.box(x, 0.08, z, 0.95, 0.7, 1.05, i % 2 ? 0x9a8664 : 0x8c7a5a)
      m.line([x - 0.48, 0.78, z], [x + 0.48, 0.78, z], 0.03, 0x5a4a38)
    }
  }
  // The sweeps: one each side, worked standing from the fore end.
  const x = h.breadth(2.7, 0.6)
  if (underway) {
    m.tag = sweep
    m.pivot = x
    for (const s of sides) {
      m.rod([s * (x - 1.3), 1.4, 3.3], [s * (x + 4.6), -0.15, 1.9], 0.045, 0xa07c52, 0.05, 5)
      m.quad([s * (x + 3.7), 0.1, 2.12], [s * (x + 4.7), -0.15, 1.82], [s * (x + 4.7), -0.15, 1.98], [s * (x + 3.7), 0.1, 2.28], 0x8a6a48)
    }
    m.tag = fixed
    for (const s of sides) {
      m.tag = crew
      m.pivot = 0.6
      sailor(m, 0.6, 3.6, s > 0 ? coats.frieze : coats.russet)
      m.tag = fixed
    }
    lantern(m, 0.6, 4.6, 0.6)
  } else {
    for (const s of sides) m.rod([s * (x - 0.2), 0.75, -4.6], [s * (x - 0.3), 0.85, 4.8], 0.045, 0xa07c52, 0.045, 5)
  }
  return m.mesh(underway ? 'Lighter' : 'Moored lighters')
}

// Peter-boat: the small double-ended fishing boat of the Thames, with a
// wet well amidships. A net hung to dry from a pole, or a fisherman.
export function peterBoat(fishing = false) {
  const m = new Batch(true)
  const h = planked(m, {
    L: 2.3, W: 0.78, H: 0.46, draft: 0.24, bowRake: 0.22, sternRake: 0.22, bowRise: 0.16, sternRise: 0.16,
    fine: 1.35, n: 12, strakes: [0x5a4434, 0x4e3b2e], band: 0x4a3a2e, boot: 0x2a2320, inside: 0x6e5038, cap: 0x45352a,
  })
  floor(m, h, -1.8, 1.8, 0.05)
  for (const z of [-0.6, 0.6]) {
    thwart(m, h, z, 0.44, 0.2)
    m.box(0, -0.05, z, h.breadth(z, 0.3) * 2 - 0.1, 0.44, 0.04, 0x5a4230)
  }
  thwart(m, h, -1.35, 0.42, 0.22)
  thwart(m, h, 1.4, 0.4, 0.22)
  // Water in the well.
  m.quad([-0.6, 0.12, -0.58], [0.6, 0.12, -0.58], [0.6, 0.12, 0.58], [-0.6, 0.12, 0.58], 0x3c4a48)
  // A pole in crutches with the net hanging to dry, corks along its head.
  m.rod([0, 0.4, -1.9], [0, 1.45, -1.9], 0.035, oak, 0.03, 4)
  m.rod([0, 0.4, 1.9], [0, 1.45, 1.9], 0.035, oak, 0.03, 4)
  m.rod([0, 1.45, -2.1], [0, 1.45, 2.1], 0.035, 0x9a7a52, 0.035, 4)
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const z0 = -1.8 + i * 0.45, z1 = z0 + 0.45
      const sag = (z) => 0.12 * Math.cos((z / 1.9) * (pi / 2))
      m.quad([s * 0.04, 1.42 - sag(z0), z0], [s * 0.04, 1.42 - sag(z1), z1], [s * 0.42, 0.55 - sag(z1), z1], [s * 0.42, 0.55 - sag(z0), z0], i % 2 ? 0x4e4236 : 0x57493b)
      m.box(s * 0.05, 1.36 - sag(z0), z0 + 0.2, 0.05, 0.06, 0.1, 0xb58a5a)
    }
  }
  if (fishing) sitter(m, 0, 0.42, -1.35, 1, coats.frieze, 0x4a3a2e, -0.02)
  // An anchor line over the bow.
  m.line([0, 0.62, 2.45], [0, -0.6, 4.3], 0.018, hemp)
  return m.mesh('Peter-boats')
}

// A nobleman's barge: long and low, rowed by eight bargemen in their
// lord's blue coats, with a tilt over the stern seats and a banner.
export function privateBarge() {
  const m = new Batch(true)
  const h = planked(m, {
    L: 6.2, W: 1.15, H: 0.55, draft: 0.3, bowRake: 0.5, bowRise: 0.3, sternRake: 0.25, sternRise: 0.4,
    transom: 0.5, fine: 1.8, n: 18, strakes: [0x5a3a2a, 0x4e3226], band: 0x7d3a26, stern: 0x7d3a26,
    boot: 0x2a2320, inside: 0x7a5236, cap: 0x5a3a28, wale: 0.04,
  })
  floor(m, h, -5, 5.2, 0.05)
  for (let i = 0; i < 4; i++) thwart(m, h, 4.4 - i * 1.15, 0.43, 0.24)
  // The tilt: hoops over the stern seats, cloth over them, a fringe.
  const z0 = -5.3, z1 = -1.2
  const hoop = (z, a) => {
    const w = h.breadth(z, 0.55) - 0.05
    return [w * Math.cos(a), 0.55 + 1.05 * Math.sin(a), z]
  }
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * pi, a1 = ((i + 1) / 8) * pi
    for (let j = 0; j < 4; j++) {
      const za = z0 + ((z1 - z0) * j) / 4, zb = z0 + ((z1 - z0) * (j + 1)) / 4
      m.quad(hoop(za, a0), hoop(zb, a0), hoop(zb, a1), hoop(za, a1), i % 2 ? 0x6e2a24 : 0x7a3028)
    }
  }
  for (const z of [z0, z1]) {
    for (let i = 0; i < 8; i++) m.rod(hoop(z, (i / 8) * pi), hoop(z, ((i + 1) / 8) * pi), 0.03, gilt, 0.03, 4)
  }
  for (const s of sides) {
    const a = hoop(z0, s > 0 ? 0 : pi), b = hoop(z1, s > 0 ? 0 : pi)
    m.quad([a[0] + s * 0.01, a[1], a[2]], [b[0] + s * 0.01, b[1], b[2]], [b[0] + s * 0.01, b[1] + 0.12, b[2]], [a[0] + s * 0.01, a[1] + 0.12, a[2]], 0xa88a3c)
  }
  // Cushioned seats under the tilt.
  for (const s of sides) m.box(s * 0.55, 0.3, -3.3, 0.36, 0.16, 3.2, 0x4a5a3c)
  m.box(0, 0.3, -5.05, 1.1, 0.16, 0.36, 0x4a5a3c)
  // Oars shipped, two bundles of four along the thwarts.
  for (const s of sides) for (let i = 0; i < 4; i++) oar(m, [s * (0.3 + i * 0.06), 0.46 + i * 0.02, -0.9], [s * (0.35 + i * 0.05), 0.5, 5.4], 0.024, 0.55)
  // Banner on a staff at the stern, and the lantern at the bow.
  m.rod([0, 0.9, -6.3], [0, 3.55, -6.4], 0.03, 0x5a3e2c, 0.025, 5)
  m.rod([0, 3.55, -6.4], [0, 3.68, -6.4], 0.05, gilt, 0.01, 5)
  m.tag = streamer
  m.pivot = -6.4
  // A swallow-tailed banner in the household's colours, hanging in the
  // light air. The arms on it are not attempted at this size.
  for (let i = 0; i < 6; i++) {
    const a = i / 6, b = (i + 1) / 6
    const p = (t, v) => [0.08 * Math.sin(5 * t), 3.45 - v * 0.55 * (1 - 0.25 * t) - 0.35 * t * t, -6.4 - t * 1.1]
    const fork = (t) => (t > 0.66 ? (t - 0.66) * 1.3 : 0)
    const k = i === 0 ? 0xa88a4a : 0x6e2826
    m.quad(p(a, 0), p(b, 0), p(b, 0.5 - fork(b)), p(a, 0.5 - fork(a)), k)
    m.quad(p(a, 0.5 + fork(a)), p(b, 0.5 + fork(b)), p(b, 1), p(a, 1), i === 0 ? k : 0x642422)
  }
  m.tag = fixed
  lantern(m, 0.75, 6.2, 0.55)
  // Two bargemen wait aboard; the rest are ashore.
  waiting(m, 0.3, 0.43, 3.25, -1, coats.livery, coal)
  waiting(m, -0.3, 0.43, 2.1, 1, coats.livery, coal)
  return m.mesh('Private barge')
}

// Hoy: a single-masted coaster, decked, with a spritsail brailed up to the
// mast at her mooring and a foresail stowed on the stay. Smacks from the
// oyster grounds and the fishing towns are the same kind of boat, smaller.
export function hoy() {
  const m = new Batch(true)
  const h = planked(m, {
    L: 5.6, W: 1.9, H: 1.2, draft: 0.85, bowRake: 0.35, sternRake: 0.2, bowRise: 0.4, sternRise: 0.45,
    transom: 0.55, fine: 1.05, n: 14, laps: false, strakes: [0x4a3a2e, 0x55422f], band: 0x6a3a28, stern: 0x6a3a28,
    boot: 0x2a2320, inside: 0x5e4634, cap: 0x3e3026, wale: 0.07,
  })
  // Deck, hatch, a low cabin aft and the tiller.
  const y = 1.05
  for (let i = 0; i < 8; i++) {
    const a = -5.4 + i * 1.35, b = a + 1.35
    const wa = h.breadth(a, y) - 0.02, wb = h.breadth(b, y) - 0.02
    m.quad([-wa, y, a], [wa, y, a], [wb, y, b], [-wb, y, b], i % 2 ? 0x7a5a3c : 0x6e5036)
  }
  m.box(0, y, 0.2, 1.5, 0.22, 2.2, 0x4a3a2e)
  m.box(0, y + 0.22, 0.2, 1.4, 0.03, 2.1, 0x3a3330)
  m.box(0, y, -3.9, 1.9, 0.7, 1.5, 0x5a4434)
  m.box(0, y + 0.7, -3.9, 2.0, 0.06, 1.6, 0x3e3026)
  m.rod([0, y + 0.4, -5.7], [0, y + 0.55, -4.6], 0.05, oak, 0.04, 5)
  // Mast, sprit, the brailed sail and the furled foresail.
  const mast = 1.6, top = 11
  m.rod([0, y, mast], [0, top, mast], 0.14, 0x8a6a48, 0.07, 6)
  m.rod([0.1, y + 0.8, mast], [0.1, top - 0.6, mast - 6.2], 0.08, 0x9a7a52, 0.06, 5)
  m.rod([0.15, y + 1.2, mast - 0.25], [0.15, top - 0.9, mast - 0.25], 0.3, 0xa48a62, 0.16, 6)
  m.rod([0.15, y + 1.5, mast - 0.4], [0.1, y + 3.4, mast - 1.6], 0.2, 0x9c8260, 0.12, 5)
  m.line([0, top - 0.4, mast], [0, 1.6, 7.1], 0.035)
  m.rod([0, y + 0.7, 6.4], [0, y + 3.2, 3.6], 0.12, 0xa48a62, 0.08, 5)
  for (const s of sides) {
    m.line([s * 1.85, y, mast - 0.4], [0, top - 0.5, mast], 0.03)
    m.line([s * 1.8, y, mast - 1.2], [0, top - 0.5, mast], 0.03)
  }
  pennant(m, top + 0.25, mast, 1.4, 0x7d3a26)
  // Anchor cable from the bow.
  m.line([0.2, y + 0.3, 5.8], [0.3, -0.8, 9.5], 0.04, 0x3a3028)
  lantern(m, y + 0.1, -5.2, 0.7)
  return m.mesh('Hoys and smacks')
}

// A ship's boat, made fast alongside or astern.
export function shipsBoat() {
  const m = new Batch(true)
  const h = planked(m, {
    L: 2.3, W: 0.85, H: 0.48, draft: 0.26, bowRake: 0.2, bowRise: 0.18, sternRise: 0.1, transom: 0.55, fine: 1.2,
    n: 12, strakes: [0x5a4434, 0x4e3b2e], band: 0x4a5e46, stern: 0x4a5e46, boot: 0x2a2320, inside: 0x6e5038, cap: 0x45352a,
  })
  floor(m, h, -1.9, 1.9, 0.05)
  for (const z of [-1.4, -0.3, 0.8]) thwart(m, h, z, 0.42, 0.22)
  for (const s of sides) oar(m, [s * 0.32, 0.46, -1.9], [s * 0.22, 0.5, 2.3], 0.026, 0.55)
  m.line([0, 0.62, 2.45], [0, 1.6, 4.4], 0.02, hemp)
  return m.mesh("Ships' boats")
}

// The Gravesend tilt-boat, the long ferry from Billingsgate: a large
// open boat, rowed and sailed, with a tilt of canvas on hoops over the
// passengers aft.
export function tiltBoat() {
  const m = new Batch(true)
  const h = planked(m, {
    L: 4.6, W: 1.2, H: 0.62, draft: 0.34, bowRake: 0.45, bowRise: 0.3, sternRake: 0.2, sternRise: 0.2,
    transom: 0.5, fine: 1.5, n: 16, strakes: [0x5a4434, 0x664b36], band: 0x6a3a28, stern: 0x6a3a28,
    boot: 0x2a2320, inside: 0x7a5236, cap: 0x4a3628, wale: 0.04,
  })
  floor(m, h, -3.8, 3.9, 0.05)
  for (const z of [3.2, 2.2, 1.2, 0.2]) thwart(m, h, z, 0.47, 0.24)
  const z0 = -4.3, z1 = -0.6
  const hoop = (z, a) => {
    const w = h.breadth(z, 0.6) - 0.04
    return [w * Math.cos(a), 0.62 + 1.1 * Math.sin(a), z]
  }
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * pi, a1 = ((i + 1) / 8) * pi
    for (let j = 0; j < 4; j++) {
      const za = z0 + ((z1 - z0) * j) / 4, zb = z0 + ((z1 - z0) * (j + 1)) / 4
      m.quad(hoop(za, a0), hoop(zb, a0), hoop(zb, a1), hoop(za, a1), [0xcdbf9e, 0xbfb08e, 0xc6b796, 0xb8a988][(i + j) % 4])
    }
  }
  for (let j = 0; j <= 4; j++) {
    const z = z0 + ((z1 - z0) * j) / 4
    for (let i = 0; i < 8; i++) m.rod(hoop(z, (i / 8) * pi), hoop(z, ((i + 1) / 8) * pi), 0.025, oak, 0.025, 4)
  }
  // Benches under the tilt; the mast stepped forward, its sail on the yard.
  for (const s of sides) m.box(s * 0.75, 0.3, -2.4, 0.3, 0.14, 3.4, 0x8a5f3c)
  m.rod([0, 0, 2.6], [0, 6.2, 2.6], 0.09, 0x8a6a48, 0.05, 6)
  m.rod([-1.6, 5.4, 2.7], [1.6, 5.4, 2.7], 0.05, oak, 0.05, 5)
  m.rod([-1.5, 5.25, 2.75], [1.5, 5.25, 2.75], 0.14, 0xc4b290, 0.12, 6)
  m.line([0, 6.0, 2.6], [0, 0.8, 5.0], 0.025)
  for (const s of sides) m.line([s * 1.1, 0.6, 2.2], [0, 6.0, 2.6], 0.025)
  for (const s of sides) for (let i = 0; i < 2; i++) oar(m, [s * (0.5 + i * 0.07), 0.66 + i * 0.03, -0.4], [s * (0.55 + i * 0.05), 0.7, 4.4], 0.026, 0.55)
  pennant(m, 6.3, 2.6, 1.2, 0x7d3a26)
  waiting(m, 0, 0.47, 1.2, -1, coats.frieze, coal)
  lantern(m, 0.7, -4.7, 0.6)
  return m.mesh('Tilt-boat')
}

// Street elevation faces +Z. Rotate the same gables out over the bridge.
const plaster = [0xe8ccaa, 0xe5d5b8, 0xb8856c, 0xf1d6a3, 0xd3b58e, 0xc2a289, 0xbfa286]
const tile = [0x924e3e, 0x76413a, 0x754339, 0xa54e37, 0x644341, lead, 0x9e5e46]
function gable(m, x, y, z, w, h, d, k, roof) {
  const a = x - w / 2,
    b = x + w / 2,
    t = y + h
  for (const s of sides) {
    const f = z + s * d * 0.5
    m.tri([a, y, f], [b, y, f], [x, t, f], k)
    const e = x + s * (w / 2 + 0.23)
    m.quad(
      [x, t + 0.06, z - d / 2 - 0.28],
      [x, t + 0.06, z + d / 2 + 0.28],
      [e, y - 0.2, z + d / 2 + 0.28],
      [e, y - 0.2, z - d / 2 - 0.28],
      roof,
    )
  }
}
function house(m, r, x, y, z, w, floors, detail) {
  const d = 7.3,
    wall = plaster[Math.floor(r() * plaster.length)],
    roof = tile[Math.floor(r() * tile.length)]
  // The frames follow the shared palette for the waterside (craft.js).
  const pitch = w * (0.47 + r() * 0.34),
    frame = timber(r(), 'water', wall).colour
  const h = 2.73 * floors,
    t = y + h,
    front = z + d / 2
  const chim = r() < 0.79 ? t + pitch * 0.66 + 0.8 + r() * 1.65 : null
  // Keep the original sequence for the rest of the waterfront and boats.
  const lights = Array.from({ length: detail ? 2 * (floors - (detail > 1 ? 1 : 0)) : 0 }, () => r() < 0.245)
  if (detail === 3) return wharfHouse(m, x, z, w, floors)
  m.box(x, y, z, w, h, d, wall)
  gable(m, x, t, z, w, pitch, d, wall, roof)
  if (chim) {
    const cx = x + 0.26 * w
    m.box(cx, t, z - 0.85, 0.82, chim - t, 0.94, 0x744b41)
    m.box(cx, chim, z - 0.85, 1, 0.23, 1.1, 0x533b39)
    for (const d of sides) m.box(cx + d * 0.215, chim + 0.2, z - 0.85, 0.3, 0.78, 0.47, 0x814335)
  }
  if (detail === 0) return
  const face = front + 0.042
  const panel = (cx, cy, W, H, paint, off = 0) => m.pane(x + cx, y + cy, face + off, W, H, paint)
  for (const s of sides) {
    for (const f of [0.48, 0.25]) panel(s * w * f, 0, 0.145, h, frame)
    m.line([x, t + pitch, face], [x + s * w * 0.5, t, face], 0.27, frame)
  }
  panel(0, h + 0.36, w * 0.23, pitch * 0.43, coal)
  panel(0, h + 0.41, 0.09, pitch * 0.4, honey, 0.03)
  for (let i = 0; i < floors; i++) {
    const level = i * 2.73
    panel(0, level, w, 0.23, frame)
    if (i === 0 && detail === 2) {
      panel(0, 0, w * 0.47, 2.29, 0x312729, 0.015)
      panel(0, 0, 0.13, 2.29, oak, 0.03)
      m.box(x, y + 2.33, face + 0.32, w * 0.57, 0.13, 0.88, Math.round(x) % 6 === 0 ? 0xaa5531 : 0x543926)
      for (let n of sides) m.box(x + w * 0.258 * n, y, face + 0.594, 0.104, 2.33, 0.129, oak)
      continue
    }
    for (const s of sides) {
      const cx = s * w * 0.19
      panel(cx, level + 0.74, w * 0.29, 1.5, 0x382e2c, 0.025)
      panel(cx, level + 0.86, w * 0.244, 1.23, lights.shift() ? 0xe09c53 : 0x59625c, 0.04)
      panel(cx, level + 0.83, 0.095, 1.32, frame, 0.056)
      if (detail > 1) {
        panel(cx, level + 1.71, w * 0.29, 0.095, frame, 0.059)
        m.line(
          [x + s * w * 0.335, y + level + 0.33, face],
          [x + s * w * 0.47, y + level + 2.64, face],
          0.45,
          frame,
        )
      }
    }
  }
  panel(0, h - 0.12, w, 0.22, frame)
}

function tower(m, x, y, z, w, rise, spire, stone) {
  const top = y + rise,
    f = z + w / 2 + 0.06
  m.box(x, y, z, w, rise, w, stone)
  for (const i of [0.38, 0.68, 0.96]) m.box(x, y + rise * i, z, w * 1.075, w * 0.055, w * 1.075, ash)
  for (const a of sides) {
    for (const b of sides) {
      const u = x + a * 0.47 * w,
        v = z + b * 0.47 * w
      m.box(u, y, v, w * 0.133, rise + w * 0.087, w * 0.133, stone)
      m.rod([u, top, v], [u, top + w * 0.4, v], w * 0.12, lead, 0.008)
    }
    const cx = x + a * w * 0.175
    for (const i of [0.45, 0.75]) {
      const h = rise * 0.132
      m.pane(cx, y + i * rise, f, w * 0.2, h, 0x3a3e44)
      m.tri(
        [cx - w * 0.1, y + i * rise + h, f],
        [cx + w * 0.1, y + i * rise + h, f],
        [cx, y + i * rise + h + w * 0.17, f],
        0x3a3e44,
      )
      m.pane(cx, y + i * rise, f + 0.02, w * 0.026, h, stone)
    }
  }
  for (let i = -2; i <= 2; i++) m.box(x + i * w * 0.165, top, f - 0.22, w * 0.107, w * 0.091, 0.45, stone)
  if (spire > 0) {
    m.rod([x, top, z], [x, top + spire, z], w * 0.51, lead, 0.07, 8)
    m.rod([x, top + spire, z], [x, top + spire + 1.65, z], 0.069, coal)
    m.box(x + 0.35, top + spire + 0.84, z, 1.3, 0.32, 0.15, gilt)
  }
}

function pauls(m) {
  // Before Inigo Jones's portico, after the loss of the timber spire.
  const x = -14,
    z = -162,
    k = 0xc4b49c,
    roof = 0x60616b
  m.box(x, 5, z, 78, 23, 14, k)
  m.box(x, 5, z + 7, 78, 14, 7, ash)
  for (const s of sides) {
    const u = z + 7.5 * s
    m.quad([x - 39, 28, u], [x + 39, 28, u], [x + 39, 35, z], [x - 39, 35, z], roof)
  }
  for (let i = -10; i <= 10; i++) {
    const u = x + i * 3.65
    m.box(u - 1.6, 11, z + 10.6, 0.7, 10.4, 1.1, k)
    m.rod([u - 1.6, 20, z + 11], [u - 1.6, 25, z + 6.9], 0.38, k, 0.38, 4)
    m.pane(u, 20, z + 7.05, 1.9, 5.8, lead)
    m.tri([u - 0.95, 25.8, z + 7.05], [u + 0.95, 25.8, z + 7.05], [u, 27.3, z + 7.05], lead)
    m.pane(u, 20, z + 7.11, 0.135, 6.5, k)
  }
  // Strings beneath the clerestory, lead seams and buttress caps.
  m.box(x, 19.44, z + 7, 78, 0.36, 0.57, ash)
  m.box(x, 27.63, z + 7, 78, 0.37, 0.64, k)
  for (let i = -20; i <= 20; i++) {
    const u = x + 1.86 * i
    m.quad([u, 27.99, z + 7.58], [u + 0.094, 27.99, z + 7.58], [u + 0.094, 35.09, z], [u, 35.09, z], 0x979490)
  }
  m.box(x, 8, z, 14, 20, 39, k)
  gable(m, x, 28, z, 14, 7, 39, k, roof)
  tower(m, x, 14, z, 12.4, 34, 0, k)
  for (const s of sides) {
    tower(m, x - 38.3, 7, z + s * 6.5, 5, 28, s < 0 ? 4 : 1, k)
    m.box(x + s * 6.63, 9, z + 19.63, 1.06, 20, 1.5, ash)
  }
  for (let i = -4; i <= 4; i++) {
    const h = 10 - Math.abs(i) * 1.4
    m.pane(x + i, 20, z + 19.63, 0.74, h, lead)
    const q = x + i
    m.tri([q - 0.37, 20 + h, z + 19.63], [q + 0.37, 20 + h, z + 19.63], [q, 21.1 + h, z + 19.63], lead)
    m.pane(q, 20, z + 19.66, 0.104, h, k)
  }
}

// At this distance the individual lead cames and tiles are sub-pixel.
// Bake their mean tone into the wharf batch, preserving the day/night
// window signal and avoiding a second set of material passes in the water.
function wharfHouse(m, x, z, width, levels) {
  const b = new Frame()
  const seed = Math.round(983 * x)
  b.local(x, 0.98, z + 3.65, 0, () =>
    building(b, {
      seed,
      width,
      levels,
      depth: 7.3,
      district: 'city',
      waterside: true,
      quality: 'far',
    }),
  )
  const tints = { glass: 0x6d7770, lattice: 0x5c5549, wood: 0xd8c5b5, tiles: 0xa35940, stone: 0xb9a891, brick: 0xb66649 }
  for (const [key, bin] of b.bins) {
    const tone = new T.Color(tints[key] || 0xffffff)
    const lit = key === 'glow'
    for (const i of bin.index) {
      const j = i * 3
      const y = bin.pos[j + 1]
      m.p.push(bin.pos[j], y, bin.pos[j + 2])
      const gain = Math.min(1, 0.47 + y * 0.074)
      if (lit) m.rgb.push(0.7454, 0.33245, 0.0865)
      else
        m.rgb.push(
          gain * tone.r * bin.color[j],
          gain * tone.g * bin.color[j + 1],
          gain * tone.b * bin.color[j + 2],
        )
    }
  }
}

// The Character Lab has no playable City across its river.
function labBackdrop(scene, r) {
  const m = new Batch()
  for (let u=-310; u<310; u+=6) {
    const w = Math.min(310-u, 6)
    m.box(u+w/2,-3,-150,w,4,104,0x796052)
  }
  m.box(0, .7, -145, 575, 4, 68, 0x9d8261)
  for (let row = 0; row < 4; row++) {
    let a = -234
    while (a < 186) {
      const w = 4.2 + 3.9 * r(),
        x = a + w / 2,
        z = -104 - row * 11 - r() * 4
      a += w + (r() < 0.17 ? 2.4 : 0.07)
      const levels = 2 + Math.floor(r() * 3) + Math.floor(row / 2)
      const detail = row === 0 && x > -125 && x < 115 ? 3 : Math.max(0, 2 - row)
      house(m, r, x, row === 0 ? 0.86 : 4.3, z, w, levels, detail)
    }
  }
  pauls(m)
  for (const [x, z, w, h, s] of [
    [-187, -135, 7, 25, 11],
    [-155, -125, 5, 22, 18],
    [-120, -144, 6, 26, 16],
    [-91, -131, 7, 24, 3],
    [-69, -149, 5, 27, 16],
    [-43, -117, 4.5, 19, 12],
    [16, -126, 5.6, 24, 13],
    [36, -119, 6, 22, 3],
    [48, -140, 5, 24, 20],
    [78, -121, 5, 23, 17],
    [90, -166, 6, 31, 16],
    [119, -137, 8, 23, 3],
    [145, -124, 7, 21, 20],
  ])
    tower(m, x, 4, z, w, h, s, 0xb2a593)
  for (let x = -213; x < 185; x += 3.21) {
    m.box(x, -1.55, -97.9, 0.37, 3.13, 0.44, oak)
    if (r() < 0.2) m.box(x, 1, -99, 2, 1.6, 1.8, plank)
  }
  for (const x of [-173, -110, -65, -37, -8, 20, 39, 85, 111]) {
    const d = 4 + r() * 6,
      front = -98 + d
    m.box(x, 0.42, -98 + d / 2, 9, 0.46, d, oak)
    for (const side of sides)
      for (let j = 0; j < 3; j++)
        m.box(x + side * 4.17, -2, front - 0.34 - j * d * 0.39, 0.47, 3.52, 0.45, coal)
    m.box(x - 2, 0.87, front - 2.5, 3, 2.4, 2.2, 0xa06c3e)
    for (const s of sides) {
      m.box(x - 2 + s * 1.23, 0.86, front - 1.36, 0.156, 2.49, 0.145, oak)
      m.line([x - 2 + s * 1.211, 0.94, front - 1.297], [x - 2 - s * 1.211, 3.09, front - 1.297], 0.151, oak)
      m.rod([x + s * 0.17, 0.89, front - 1.6], [x + s * 0.17, 2.06, front - 1.6], 0.416, plank, 0.379, 6)
    }
    for (const y of [-0.13, 0.74]) m.pane(x, y, front + 0.024, 8.9, 0.126, 0xb48963)
    if (r() < 0.69) {
      m.box(x + 2.5, 0.84, front - 2.3, 0.55, 9.03, 0.55, oak)
      m.rod([x + 2.5, 3, front - 2.3], [x + 6, 8.8, front + 3], 0.28, oak)
      m.line([x + 2.5, 9.8, front - 2.3], [x + 6, 8.8, front + 3], 0.088)
      m.line([x + 6, 8.8, front + 3], [x + 6, 4, front + 3], 0.09)
      m.box(x + 6, 3.1, front + 3, 0.82, 1, 0.92, plank)
    }
  }
  scene.add(m.mesh('Wharves and the City'))
}

// Only the Character Lab's isolated street has a painted bridge.
function distantBridge(scene, r) {
  const m = new Batch(),
    k = 0xae9982,
    slate = 0x857365
  // Build the west elevation, then turn it across the Thames.
  for (let i = 0; i <= 10; i++) {
    const x = -98 + i * 9.8
    m.box(x, -1.6, 0, 2.15, 8.3, 9, slate)
    m.box(x, -1.5, 0, 3.76, 2.6, 13, 0x62514b)
    // A dark tide mark, timber caps and the piles protecting each pier.
    for (const y of [-.36,.23,.9]) m.box(x,y,0,3.92,.132,13.1, y < 0 ? tar : oak)
    for (let j = 0; j < 12; j++) {
      const y = 1.1 + j * .437
      m.pane(x, y, 4.515, 2.13, .418, [0x887866,0x918371,0x917b68,0x847160][(j+3*i)%4])
      m.pane(x + (j%2 ? -.347 : .347), y, 4.523, .033, .426, 0x655749)
    }
    for (const s of sides) {
      for (let j = 0; j <= 8; j++) {
        const h = 1.12 + .15*Math.sin(j*5.121+i)
        m.box(x+s*1.89,-1,-6.29+1.57*j,.21,h+1,.22, j%2 ? 0x513a30 : 0x725541)
      }
      m.quad([x + s * 1.88, -1.5, 6.5], [x, -1.5, 9], [x, 1.1, 9], [x + s * 1.88, 1.1, 6.5], coal)
      m.tri([x + s * 1.88, 1.1, 6.5], [x, 1.1, 9], [x, 1.1, 6.5], slate)
      for (let j = 0; j < 6; j++) {
        const u = j/6, h = 1.136+.105*Math.cos(2.32*j+i*.4)
        const a = x+s*1.88*(1-u), b = 6.55+u*2.5
        m.rod([a,-.99,b], [a,h,b], .128, j%2 ? 0x674939 : 0x775948, .121, 5)
      }
      for (const y of [-.35,.18,.92]) m.rod([x+s*1.95,y,6.6], [x,y,9.16], .088, y<0 ? tar : oak)
    }
    if (i === 10) break
    for (let j = 0; j < 12; j++) {
      const arc = (q, z, rad = 1) => [
        x + 4.9 - Math.cos((q * pi) / 12) * 3.89 * rad,
        1.35 + Math.sin((q * pi) / 12) * 4 * rad,
        z,
      ]
      for (const s of sides) {
        const f = 4.5 * s
        m.quad(arc(j, f), arc(j + 1, f), [arc(j + 1, f)[0], 6.6, f], [arc(j, f)[0], 6.6, f], k)
        m.quad(
          arc(j, f * 1.003),
          arc(j + 1, f * 1.003),
          arc(j + 1, f * 1.003, 1.11),
          arc(j, f * 1.003, 1.11),
          j % 2 ? k : slate,
        )
      }
      m.quad(arc(j, -4.5), arc(j + 1, -4.5), arc(j + 1, 4.5), arc(j, 4.5), 0x574c4a)
      for (const f of [-3.94,1.62,4.15]) m.quad(arc(j,f,.975),arc(j+1,f,.975),arc(j+1,f+.21,.975),arc(j,f+.21,.975),0x473d37)
    }
  }
  m.box(-49, 6.46, 0, 99, 0.57, 10, ash)
  m.box(-49, 6.34, 4.62, 99, .17, .34, 0x716152)
  for (let j = 0; j < 50; j++) {
    const u = -97.5 + 1.96*j
    m.box(u, 6.5, 4.94, 1.928, .35, .32, j%2 ? 0xb39779 : 0xa78c71)
    m.rod([u,5.82,4.5], [u,6.96,5.81], .108, oak)
    m.box(u,6.82,5,.24,.2,1.76,0x664936)
  }
  for (let i = 0; i < 20; i++) {
    if (i === 7 || i === 8 || i === 9 || i === 16 || i === 17) continue
    house(m, r, -95.55 + i * 4.9, 7, 2.16, 4.87, 2 + Math.floor(r() * 3), 2)
  }
  // Nonsuch House and the southern gate.
  const x = -56.35
  m.box(x, 7, 0, 14.7, 10, 11, 0xe6c494)
  gable(m, x, 17, 0, 14.7, 5.3, 11, 0xe6c494, 0x704330)
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 3; j++) {
      m.pane(x + i * 1.56, 8 + j * 3.1, 5.56, 1.1, 2, lead)
      m.pane(x + i * 1.56, 8 + j * 3.1, 5.6, 0.09, 2, plank)
    }
  for (const a of sides)
    for (const b of sides) {
      const u = x + a * 6.38,
        v = 4.9 * b
      m.rod([u, 7, v], [u, 20, v], 1.81, 0xd1ac72, 1.81, 8)
      m.rod([u, 20, v], [u, 25, v], 2.1, lead, 0.08, 8)
      m.box(u, 25, v, 0.23, 0.77, 0.23, gilt)
      for (const y of [10, 13, 16, 19]) m.rod([u, y, v], [u, y + 0.27, v], 1.87, oak, 1.87, 8)
    }
  tower(m, -14.7, 7, 0, 9.7, 13, 0, 0xb7a58c)
  // Through the arches, a line of lighters and rigging downriver.
  // Local negative Z points east, away from the playable reach.
  for (let j = 0; j < 8; j++) {
    const a = -93 + j*12.52, b = -68-22*Math.cos(j*3.51)
    const h = 7 + 5*Math.sin(2.32*j)**2
    m.quad([a-5,-.91,b], [a+4.13,-.91,b], [a+5.1,.86,b], [a-5.3,.58,b], 0x554741)
    m.box(a-1,.56,b,5.6,1.34,1.76,0x776151)
    m.rod([a,.45,b], [a,h,b], .121, tar, .064)
    m.rod([a-5,.6,b], [a,h,b], .046, oak, .033, 3)
    m.rod([a+4.9,.6,b], [a,h,b], .046, oak, .033, 3)
    m.rod([a-2.1,h*.75,b], [a+2.12,h*.74,b], .11, oak)
    if (j%2) m.tri([a-.11,h-.69,b], [a-.11,2.1,b], [a-3.9,2.26,b], j%3 ? 0xcbb9a0 : 0x8f4d37)
  }
  const arch = m.mesh('London Bridge')
  arch.rotation.y = -pi / 2
  arch.position.x = 65
  scene.add(arch)
}

function sailor(m, y, z, c) {
  for (const s of sides) {
    m.rod([s * 0.126, y, z + 0.06 * s], [s * 0.12, y + 0.62, z], 0.085, coal, 0.106)
    m.rod([s * 0.21, y + 1.09, z], [s * 0.26, y + 0.82, z + 0.22], 0.107, c, 0.065)
  }
  m.rod([0, y + 0.57, z], [0, y + 1.171, z], 0.237, c, 0.27, 7)
  m.rod([0, y + 1.16, z], [0, y + 1.26, z], 0.19, 0xe2d8c4, 0.22)
  m.rod([0, y + 1.24, z], [0, y + 1.55, z], 0.131, skin, 0.155, 7)
  m.rod([0, y + 1.48, z], [0, y + 1.64, z], 0.24, coal, 0.08, 7)
  m.box(0, y + 1.62, z, 0.19, 0.048, 0.2, coal)
}

function pennant(m, h, z, length, paint) {
  m.tag = streamer
  m.pivot = z
  const p = (t, k) => [
    0.18 * Math.sin(8 * t),
    h - 0.3 + 0.17 * Math.sin(7 * t) + length * k * (1 - 0.74 * t),
    z - t * length,
  ]
  for (let i = 0; i < 9; i++) {
    const a = i / 9,
      b = (i + 1) / 9
    m.quad(p(a, -0.135), p(a, 0.135), p(b, 0.135), p(b, -0.135), paint)
  }
  m.tag = fixed
}

const linen = [0xe2d5b8, 0xd3c4a2, 0xdccdae, 0xcbbb98, 0xd8c8a8]

// A sea-going ship at her moorings in the Pool, sails furled on the yards.
// ensign: 'george', St George's cross; 'striped', green and white stripes
// with a St George canton. A collier carries coal in her waist and no
// painted work.
export function ship({ ensign = 'george', coal: coals = false } = {}) {
  const m = new Batch(true)
  const paint = coals ? 0x3a2e28 : 0x6a3424
  const red = paint, teal = coals ? 0x3e3228 : 0x4a5e46, gilt = coals ? oak : 0xa8823e, honey = coals ? 0x5a4232 : 0x8a6240
  hull(m, 9.2, 2.41, 1.95, paint)
  // High stern, timber rails and painted quarter gallery
  m.box(0, 1.38, -6.06, 3.23, 2.15, 4.29, oak)
  m.box(0, 3.4, -6.06, 3.5, 0.3, 4.49, teal)
  m.box(0, 1.32, 6.22, 2.75, 1.46, 3.15, oak)
  m.box(0, 2.64, 6.22, 2.93, 0.24, 3.35, red)
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      if (!coals) m.box(s * 1.63, 2.49, -6.07 + i * 0.74, 0.09, 0.64, 0.51, 0xa8823e)
      m.box(s * 1.67, 2.47, -6.07 + i * 0.74, 0.08, 0.69, 0.07, teal)
    }
    for (let i = 0; i <= 7; i++) m.box(s * 1.58, 3.65, -8.1 + 0.59 * i, 0.101, 0.63, 0.119, coal)
    m.box(s * 1.58, 4.21, -6.02, 0.135, 0.13, 4.35, honey)
    m.rod([s * 1.57, 3.54, -4.13], [s * 2.28, 1.83, -2.96], 0.11, gilt)
    m.rod([s * 1.34, 2.84, 4.71], [s * 2.22, 1.94, 3.51], 0.098, gilt)
    m.rod([s * 2.22, 1.9, -3], [s * 2.22, 1.9, 3.32], 0.097, honey)
  }
  m.rod([0, 2.26, 5.52], [0, 5.38, 13.23], 0.18, oak, 0.08)
  m.line([0, 0.73, 9.04], [0, 5.38, 13.23], 0.078)
  for (const [z, h, w] of [
    [-1.33, 20.5, 6.06],
    [5.24, 15.68, 4.16],
  ]) {
    const at = (y) => [0, y, z]
    m.rod(at(1.25), at(h), 0.224, plank, 0.076, 8)
    pennant(m, h, z, 3.2, 0x8a3a2c)
    m.rod(at(h * 0.679), at(h * 0.746), 0.54, oak, 1.11, 9)
    m.rod(at(h * 0.738), at(h * 0.755), 1.17, honey, 1.17, 9)
    for (const s of sides) {
      const x = s * (z > 0 ? 1.41 : 2.21)
      for (let j = 0; j < 4; j++) {
        const q = z - 2 + j * 0.63
        m.line([x, 2, q], at(h * 0.71), 0.064)
        if (j === 0)
          for (let i = 0; i < 15; i++) {
            const t = i / 18
            const y = 2 + t * (h * 0.71 - 2)
            m.line([x * (1 - t), y, q + 2 * t], [x * (1 - t), y, q + 1.9 + 0.1 * t], 0.045)
          }
      }
    }
    for (const [y, width] of [
      [h * 0.607, w],
      [h * 0.835, w * 0.58],
    ]) {
      const end = (s) => [s * width, y, z + s * width * 0.52]
      m.rod(end(-1), end(1), 0.118, oak, 0.095)
      for (const s of sides) {
        m.line(end(s), at(y + h * 0.124), 0.052)
        m.line(end(s), [s * 1.7, 2, z - 4], 0.044)
      }
      // Sail gathered against the yard.
      for (let j = 0; j < 11; j++) {
        const v = (2 * j) / 11 - 1
        const foot = (t) => [width * t, y - 0.18 - 0.18 * (1 - t * t), z + width * t * 0.52]
        m.rod(foot(v), foot(v + 0.17), width * 0.054, linen[j % 4], width * 0.052, 6)
      }
    }
  }
  const stern = [0, 14, -6.32]
  m.rod([0, 3.6, -6.32], stern, 0.13, oak, 0.059)
  m.rod([0, 4.29, -3.33], [0, 13.5, -9.88], 0.082, plank)
  m.rod([0.12, 4.6, -3.7], [0.12, 12.9, -9.55], 0.17, 0xcfc0a0, 0.08, 5)
  for (const [a, b] of [
    [
      [0, 19.2, -1.33],
      [0, 14.84, 5.24],
    ],
    [
      [0, 14.84, 5.24],
      [0, 5.38, 13.23],
    ],
    [stern, [0, 19.2, -1.33]],
    [
      [0, 15, -1.33],
      [0, 2.68, 6],
    ],
    [
      [0, 18, -1.33],
      [0, 4, -8],
    ],
  ])
    m.line(a, b, 0.061)
  // The ensign on its staff at the stern.
  m.rod([0, 3.68, -8], [0, 8.69, -8.91], 0.07, oak)
  m.tag = streamer
  m.pivot = -8.91
  const p = (u, v) => [Math.sin(6 * u) * 0.22, 8.59 - 2.25 * v - 0.22 * u, -8.91 - u * 3.4 + v * 0.41]
  const white = 0xe4dccb, cross = 0xa8302a, green = 0x3f6446
  if (ensign === 'striped') {
    const xs = [0, 0.18, 0.24, 0.42, 0.6, 0.8, 1],
      ys = [0, 0.22, 0.28, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++) {
        const canton = xs[i] < 0.42 && ys[j] < 0.5
        const k = canton ? (i === 1 || j === 1 ? cross : white) : Math.floor(ys[j] * 10) % 2 ? white : green
        m.quad(p(xs[i], ys[j]), p(xs[i + 1], ys[j]), p(xs[i + 1], ys[j + 1]), p(xs[i], ys[j + 1]), k)
      }
  } else {
    const xs = [0, 0.332, 0.46, 0.69, 1],
      ys = [0, 0.405, 0.595, 1]
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        m.quad(p(xs[i], ys[j]), p(xs[i + 1], ys[j]), p(xs[i + 1], ys[j + 1]), p(xs[i], ys[j + 1]), i === 1 || j === 1 ? cross : white)
  }
  m.tag = fixed
  lantern(m, 4.13, -8.11)
  sailor(m, 3.61, -4.78, coats.russet)
  // Riding to her anchor, the cable out through the hawse.
  m.line([0.9, 1.7, 8.2], [1.3, -0.7, 16.5], 0.07, 0x3a3028)
  if (coals)
    for (const z of [-2.6, 0.4, 3.2]) {
      m.rod([0, 1.35, z - 1.2], [0, 1.35, z + 1.2], 1.55, 0x1f1c1c, 1.3, 7)
      m.rod([0, 1.7, z - 0.8], [0, 2.1, z + 0.8], 1.0, 0x262222, 0.3, 7, true)
    }
  return m.mesh(coals ? 'Colliers' : ensign === 'striped' ? 'Barks' : 'Ships')
}

export function makeReach(scene, real = false) {
  return finishBuild(prepareReach(scene, real))
}

// The wherries under way, each with its waterman and his fare, for whoever
// stops on the bank to watch one (src/ideas/sky.js).
export const underWay = []

// The same, a part at a time, for the game as it opens.
// `call(name, at)` makes a sound for the birds. The update takes Will, when
// he is in the water, as { x, z } in these numbers.
export function* prepareReach(scene, real = false, call = null) {
  let seed = 1593
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // The bridge can wait until the street is shown, unless it is in sight from
  // there (startTravel in game/travel.js).
  if (real && opening()) later(() => londonBridge(scene), 'bridge')
  else if (real) yield* londonBridge(scene)
  else {
    labBackdrop(scene, r)
    distantBridge(scene, r)
  }
  const positions = []
  let wakeIndex = 0
  function place(mesh, x, z, yaw, scale = 1, speed = 0, lane = 0) {
    mesh.scale.setScalar(scale)
    mesh.position.set(x, water, z)
    mesh.rotation.order = 'YXZ'
    mesh.rotation.y = yaw
    scene.add(mesh)
    const wake = speed ? wakes[wakeIndex++] : null
    positions.push({ mesh, x, z, yaw, speed, lane, wake, p: r() * 2 * pi, hold: 0, lost: 0 })
    if (real) registerHull(positions.length, mesh, mesh.userData.hull)
  }
  // Only small craft above London Bridge: no masted sea-going ship could
  // pass it. Three narrow circuits with separate outbound and homebound
  // channels; every boat on a circuit keeps its pace, so none overtakes.
  // End turns take place in open water before the bridge's starlings.
  // Lane 1, in mid-river, carries the western barges and the lighters,
  // and turns wider for their length.
  const sculler = [wherry('sculler', 0), wherry('sculler', 2)],
    oars = [wherry('oars', 1), wherry('oars', 2)],
    barge = westernBarge(true),
    flat = lighter(true, 'bales')
  for (const [lane, depth, boats] of [
    [0, -33, [[sculler[0], 13, 1, -1.06], [sculler[1], -31, 0.97, 1.06], [sculler[1], -77, 1.02, 1.06], [sculler[0], -134, 0.98, -1.06]]],
    [1, -49, [[barge, -17, 1, 0.78], [flat, 41, 1, 0.78], [flat, 5, 0.95, -0.78], [barge, -96, 0.96, -0.78]]],
    [2, -65, [[oars[0], -46, 1, 1.35], [oars[1], 37, 0.98, -1.35], [oars[0], -3, 1.02, -1.35], [oars[1], -75, 0.99, 1.35]]],
  ])
    for (const [mesh, x, scale, speed] of boats) {
      place(mesh.clone(), x, depth, (Math.sign(speed) * pi) / 2, scale, speed, lane)
    }
  // The craft at the stairs and in the Pool, and the birds.
  let life = null
  if (real) {
    underWay.splice(0, 9, ...positions.filter((b) => b.speed && b.lane !== 1).map((b) => b.mesh))
    const fleet = moorings(scene)
    const register = { next: positions.length + 1 }
    fleet.settle(0, register)
    const near = positions.filter((b) => b.speed).map((b) => b.mesh.position)
    const movers = () => (hulls[0] ? [...near, hulls[0].position] : near)
    const birds = wildfowl(scene, movers, call)
    life = (t, dt, will, period) => {
      fleet.settle(t)
      birds(t, dt, will, period)
    }
    update.birds = birds
  }

  // Plan once at embarkation. A straight-line prediction from the moving
  // bow misses traffic as the wherry curves across the middle channel.
  // Find where the crossing cuts each lane and either wait upstream or
  // finish passing before the wherry arrives.
  let crossing = null
  function planPass(ride) {
    for (const b of positions) {
      b.adjust = 0
      if (!b.speed || !ride || ride.kind === 'along') continue
      const { position, rotation } = b.mesh
      if (Math.abs(Math.cos(rotation.y)) > 0.01) continue
      let start = 0, end = 1
      for (let j = 0; j < 12; j++) {
        const u = (start + end) * 0.5
        const before = ride.path.getPointAt(u).z > position.z
        if (before === (ride.kind === 'out')) start = u
        else end = u
      }
      const cut = ride.path.getPointAt(end)
      const eta = end * (ride.time - 1.6) + 0.8
      const relative = (position.x - cut.x) * Math.sin(rotation.y)
      const speed = Math.abs(b.speed)
      const gap = Math.max(9.7 * Math.max(0.93, b.mesh.scale.x), b.mesh.userData.hull.length * b.mesh.scale.x + 4.6)
      if (Math.abs(relative + speed * eta) > gap) continue
      const behind = relative < -gap - 0.55 * speed
      const target = behind ? -gap : gap + 2
      const rate = (target - relative) / (eta - 0.5)
      b.adjust = Math.max(-1.55, Math.min(1, 1 - rate / speed))
      b.resume = eta + (behind ? 2.9 : 0)
    }
  }
  function update(t, dt, period = 0, ride = null, swimmer = null) {
    if (crossing !== ride) {
      crossing = ride
      planPass(ride)
    }
    riverTime.value = t
    windowlight.value +=
      ((period === 2 ? 0.94 : period === 1 ? 0.53 : 0.09) - windowlight.value) *
      (1 - Math.exp(-(dt || 0.017) * 2))
    for (const b of positions) {
      const { mesh, x, z, speed, lane, p } = b
      const scale = mesh.scale.x
      if (!speed) {
        mesh.rotation.y = b.yaw + 0.019 * Math.sin(0.33 * t + p)
        floatHull(mesh, t, 5.8 * scale, 1.87 * scale)
        continue
      }
      const west = -202 + lane * 9,
        east = 47 - lane * 3,
        R = lane === 1 ? 6.5 : 4.33,
        span = east - west,
        turn = pi * R
      const want = ride && ride.elapsed < b.resume ? b.adjust : 0
      b.hold += (want - b.hold) * (1 - Math.exp(-(dt || 0) * 2.2))
      b.lost += (dt || 0) * b.hold
      const phase = speed > 0 ? x - west : span + turn + east - x
      let d = (phase + (t - b.lost) * Math.abs(speed)) % (2 * (span + turn))
      const dir = d >= span + turn ? -1 : 1
      if (dir < 0) d -= span + turn
      const a = Math.max(0, d - span) / R
      mesh.position.x = (dir > 0 ? west : east) + dir * (Math.min(span, d) + R * Math.sin(a))
      mesh.position.z = z + dir * R * Math.cos(a)
      mesh.rotation.y = (dir > 0 ? pi / 2 : (3 * pi) / 2) + a
      const { length, beam } = mesh.userData.hull
      floatHull(mesh, t, 0.6 * length * scale, beam * scale)
      const drive = (1 - b.hold) * Math.abs(speed)
      // A slow heel in gusts and a slight bank on the turn.
      mesh.rotation.z += 0.018 * Math.sin(0.82 * t + p) - 0.026 * drive * Math.sin(a)
      b.wake.set(mesh.position.x, mesh.position.z, drive * Math.sin(mesh.rotation.y), drive * Math.cos(mesh.rotation.y))
    }
    if (life) life(t, dt || 0, swimmer, period)
  }
  update(0)
  return update
}
