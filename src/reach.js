import * as T from 'three'
import { Frame, breeze, timber } from './places/craft.js'
import { building } from './places/building.js'
import { floatHull, level as water, wakes, registerHull } from './thames-water.js'
import { gustGLSL } from './world/air.js'
import { londonBridge } from './bridge/span.js'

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
  gilt = 0xf4b345,
  teal = 0x1f5459,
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
const fixed = 0, cloth = 1, streamer = 2, sweep = 3, crew = 4, lamp = 5
const riverTime = { value: 0 }
const vessel = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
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
    float beat = riverTime * 2.72 + modelMatrix[3].x * .064;
    float run = rig.y-position.z;
    if (rig.x == ${cloth}.) {
      float u = clamp(run*.202, 0., 1.);
      float v = clamp((position.y-1.27)/6.86,0.,1.);
      float loose = sin(3.14159*u) * sin(3.14159*v);
      float gust = sin(beat*.64-3.2*u+v)+.43*sin(beat*1.77-8.*u-4.*v);
      float pressure=streetGust(riverTime-.29,modelMatrix[3].xz);
      transformed.x += loose * (.09+.13*breeze+.19*pressure) * gust;
      transformed.y += sin(3.14159*u)*.047*gust;
      fleck = 1.+.084*gust*loose;
    } else if (rig.x == ${streamer}.) {
      float gust = riverTime*5.3-3.44*run+modelMatrix[3].z*.23;
      float pressure=streetGust(riverTime,modelMatrix[3].xz);
      transformed.x += run*(.086+.062*breeze+.088*pressure)*sin(gust);
      transformed.y += run*(.056*cos(gust)+.064*sin(gust*.38));
      fleck = .96+.14*cos(gust);
    } else if (rig.x == ${sweep}.) {
      float reach = abs(position.x)-.88;
      transformed.z += .46*reach*cos(beat);
      transformed.y += reach*(.084-.16*sin(beat));
      transformed.x -= sign(position.x)*reach*.105*cos(beat)*cos(beat);
    } else if (rig.x == ${crew}.) {
      transformed.z -= .3*max(position.y-.38,0.)*cos(beat);
    } else if (rig.x == ${lamp}.) {
      lantern = 1.+.076*sin(riverTime*9.3+modelMatrix[3].x);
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

class Batch {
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
            [tar, oak, 0x804422, 0x905630, band, honey, 0xe0a566, oak][i],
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

export function makeWherry() {
  const group = new T.Group(),
    m = new Batch(true)
  group.name = 'Passenger wherry'
  const ribs = hull(m, 2.7, 0.775, 0.58, teal, true)
  registerHull(0, group, m.hull)
  lantern(m, 0.64, -2.27, 0.55)
  for (const z of [-1.42, 0.35, 1.64]) {
    const w = z < 0 ? 0.944 : z > 1 ? 0.817 : 1.35
    m.box(0, 0.36, z, w, 0.07, 0.35, honey)
    m.box(0, 0.13, z, w * 0.69, 0.23, 0.08, oak)
    for (const s of sides) m.box(s * (w * 0.43), 0.43, z, 0.026, 0.006, 0.027, coal)
  }
  for (const s of sides) {
    for (const z of [-0.2, -0.04]) m.rod([s * 0.744, 0.53, z], [s * 0.744, 0.74, z], 0.025, coal, 0.027, 6, true)
    const blade = new Batch(true)
    blade.rod([s * -0.64, 0, 0], [s * 1.16, 0, 0], 0.026, honey, 0.049, 7)
    blade.rod([s * -0.16, 0, 0], [s * 0.14, 0, 0], 0.043, oak, 0.046, 7)
    blade.rod([s * -0.65, 0, 0], [s * -0.44, 0, 0], 0.031, oak, 0.033, 7, true)
    for (const x of [0.12, 0.19, 1.02])
      blade.rod([s * x, 0, 0], [s * (x + 0.032), 0, 0], 0.047, teal, 0.047, 7)
    for (const side of sides) {
      const z = 0.016 * side
      blade.quad(
        [s * 1.07, 0.039, z],
        [s * 1.07, -0.039, z],
        [s * 1.86, -0.118, z],
        [s * 1.86, 0.118, z],
        plank,
      )
      blade.quad(
        [s * 1.67, 0.095, z * 1.15],
        [s * 1.67, -0.095, z * 1.15],
        [s * 1.76, -0.107, z * 1.15],
        [s * 1.76, 0.107, z * 1.15],
        teal,
      )
    }
    const oar = blade.mesh(s > 0 ? 'portOar' : 'starboardOar')
    oar.position.set(s * 0.744, 0.625, -0.12)
    oar.rotation.z = -s * 0.386
    group.add(oar)
    // short fore and aft decking
    for (const j of [0, 1, 8, 9]) {
      const at = (i, a) => [ribs[i].w * a, ribs[i].y - 0.029, ribs[i].z]
      m.quad(at(j, 0), at(j, s), at(j + 1, s), at(j + 1, 0), j % 2 ? plank : 0xbd8250)
    }
  }
  for (let i = 0; i < 4; i++) {
    const r = 0.11 + i * 0.022
    for (let j = 0; j < 14; j++) {
      const at = (a) => [r * Math.cos((a * pi) / 7), 0.173 + i * 0.002, 1 + r * Math.sin((a * pi) / 7)]
      m.rod(at(j), at(j + 1), 0.015, hemp, 0.015, 4)
    }
  }
  group.add(m.mesh('Oak planking and thwarts'))
  return group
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
  if (m.discardHouses) return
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

// The north bank as a far waterfront: houses on piles, jetties, church
// towers and a stand-in St Paul's. In the game the City itself is built
// round Paul's Wharf, and `real` is the stretch of the bank it fills, as
// [west, east] in the reach's own numbers. The waterfront is then drawn
// only upstream and downstream of it, without the stand-in cathedral. What
// would stand in between still consumes the same random draws, so the
// rest of the waterfront and the boats
// keep their shapes. The Character Lab's street has no City and draws the
// whole bank.
function buildCity(scene, r, real) {
  const m = new Batch(),
    spare = new Batch()
  spare.discardHouses = true
  const [west, east] = real || [0, 0]
  const where = (x) => (!real || x < west || x > east ? m : spare)
  for (const [a, b] of real
    ? [
        [-310, west],
        [east, 310],
      ]
    : [[-310, 310]]) {
    for(let u=a;u<b;u+=6) {
      const w=Math.min(b-u,6)
      m.box(u+w/2,-3,-150,w,4,104,0x796052)
    }
    m.box((a + b) / 2, 0.7, -145, b - a - (real ? 22.5 : 45), 4, 68, 0x9d8261)
  }
  for (let row = 0; row < 4; row++) {
    let a = -234
    while (a < 186) {
      const w = 4.2 + 3.9 * r(),
        x = a + w / 2,
        z = -104 - row * 11 - r() * 4
      a += w + (r() < 0.17 ? 2.4 : 0.07)
      const levels = 2 + Math.floor(r() * 3) + Math.floor(row / 2)
      const detail = row === 0 && x > -125 && x < 115 ? 3 : Math.max(0, 2 - row)
      house(where(x), r, x, row === 0 ? 0.86 : 4.3, z, w, levels, detail)
    }
  }
  pauls(real ? spare : m)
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
    tower(where(x), x, 4, z, w, h, s, 0xb2a593)
  for (let x = -213; x < 185; x += 3.21) {
    where(x).box(x, -1.55, -97.9, 0.37, 3.13, 0.44, oak)
    if (r() < 0.2) where(x).box(x, 1, -99, 2, 1.6, 1.8, plank)
  }
  for (const x of [-173, -110, -65, -37, -8, 20, 39, 85, 111]) {
    const m = where(x)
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
  // The longer quays now carry the view beyond the bridge. Continue the
  // skyline downstream past the last real warehouses.
  if (real) {
    let seed = 808
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for(let u=east;u<310;u+=6) {
      const w=Math.min(310-u,6)
      m.box(u+w/2,-.65,-103,w,4.8,10,0x766456)
    }
    for (const row of [0, 1]) {
      for (let x = east + 10; x < 243;) {
        const w = 5.5 + 3.4 * next()
        house(m, next, x + w / 2, 1.65, -103 - row * 11, w, 2 + Math.floor(next() * 2) + row, 2 - row)
        x += w + 0.1
      }
    }
    tower(m, east + 21, 2, -126, 5.5, 24, 11, 0xb2a593)
    pool(scene, next)
  }
  scene.add(m.mesh('Wharves and the City'))
}

// Looking downstream from an arch, the river turns past the Tower.
// The far bank, curtain wall and keep are one distant silhouette.
function pool(scene, rand) {
  const m = new Batch(), row = new Batch(), stone = 0xb5a491, chalk = 0xe8d6b8
  // A stepped waterfront recedes round the bend. Continue the southern
  // bank behind the palings so a low lens never sees the end of the sea.
  m.box(244,-3.5,18,106,4.1,36,oak)
  for (let i=0;i<12;i++) {
    const z = -92+i*9
    const x = 242+Math.min(24,i*3)
    m.box(x+27,-4,z,54,5.7,9.1,0x6e5343)
    for (const side of sides) m.box(x, -1.7,z+side*3,.49,3.93,.49,oak)
    if (i<4) continue
    for (let j=0;j<2;j++)
      house(row,rand,z,1.68,-x-6-11*j,8.91,1+j+Math.ceil(rand()*2),j ? 0 : 2)
  }
  // Turn the workshop fronts towards the reach.
  const wharves = row.mesh('Riverside workshops')
  wharves.rotation.y = -pi / 2
  scene.add(wharves)
  // White Tower. The lead cupolas were already there by the 1530s.
  m.box(271,1,-92,24,21,22,chalk)
  m.box(271,21.1,-92,24.7,1.1,22.7,stone)
  for (let i=-4; i<=4; i++) {
    m.box(271+i*2.53,22,-81,1.4,1.25,.89,chalk)
    m.box(259,22,-92+i*2.36,.93,1.25,1.27,chalk)
  }
  for (const u of [-7,-2.4,2.4,7]) for (const y of [9,14,18]) {
    m.pane(271+u,y,-80.9,1.2,2.18,coal)
    m.box(258.91,y,-92+u,.24,2.18,1.1,coal)
  }
  for (const i of sides) for (const j of sides) {
    const x=271+11*i,z=-92+10*j
    if (i>0 && j<0) m.rod([x,1,z],[x,25.5,z],2.67,chalk,2.67,12)
    else m.box(x,1,z,4.48,24.5,4.48,chalk)
    m.box(x,25.3,z,4.94,.45,4.94,stone)
    const profile=[[25.65,3.02],[26.5,2.3],[28,2.64],[29.4,1.85],[30.44,.38],[31.7,.12]]
    for (let k=1;k<profile.length;k++) {
      const [y,r]=profile[k-1], [Y,R]=profile[k]
      m.rod([x,y,z],[x,Y,z],r,lead,R,10)
    }
    m.rod([x,31.6,z],[x,32.24,z],.31,gilt,.22)
  }
  m.box(276,1,-66,35,7,1.65,stone)
  m.box(258,1,-85,1.65,7,38,stone)
  for (const [x,z] of [[258,-95],[258,-82],[258,-66],[274,-66],[288,-66]]) {
    m.rod([x,1,z],[x,11,z],3.1,stone,2.93,10,true)
    m.rod([x,11,z],[x,14.45,z],3.23,lead,.15,10)
  }
  scene.add(m.mesh('The Pool and the White Tower'))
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

// A spritsail has its head held up from below by a long diagonal spar.
// Each bolt of canvas has a slightly different weight and a sewn edge.
function canvas(m, a, b, c, d, tones, bulge = 0.38, across = false) {
  m.tag = cloth
  m.pivot = a[2]
  const at = (u, v) => {
    const p = a.map((x, i) => (x * (1 - u) + b[i] * u) * (1 - v) + (c[i] * (1 - u) + d[i] * u) * v)
    p[across ? 2 : 0] +=
      Math.sin(pi * u) * Math.sin(pi * v) * bulge + 0.029 * Math.sin(16 * pi * u) * Math.sin(pi * v)
    p[1] -= Math.sin(pi * u) * 0.18
    return p
  }
  for (let i = 0; i < 8; i++) {
    const u = i / 8
    for (let j = 0; j < 5; j++) {
      const v = j / 5
      m.quad(at(u, v), at(u + 0.125, v), at(u + 0.125, v + 0.2), at(u, v + 0.2), tones[i % tones.length])
      if (i > 0) m.line(at(u, v), at(u, v + 0.2), 0.023, tones[1])
    }
  }
  // Bolt ropes on the foot and head. Dark reef points break up the
  // strips of light and shade when seen across the river.
  for (let i = 0; i < 8; i++) {
    const u = i / 8
    for (const v of [0,1]) m.rod(at(u,v), at(u+.125,v), .023, hemp, .023, 4)
    if (i) {
      const tie = at(u,.4)
      for (const s of sides) m.line([tie[0]+s*.02, tie[1], tie[2]], [tie[0]+s*.04, tie[1]-.23, tie[2]-.09], .042, oak)
    }
  }
  m.tag = fixed
}

function sailor(m, y, z, c) {
  for (const s of sides) {
    m.rod([s * 0.126, y, z + 0.06 * s], [s * 0.12, y + 0.62, z], 0.085, coal, 0.106)
    m.rod([s * 0.21, y + 1.09, z], [s * 0.26, y + 0.82, z + 0.22], 0.107, c, 0.065)
  }
  m.rod([0, y + 0.57, z], [0, y + 1.171, z], 0.237, c, 0.27, 7)
  m.rod([0, y + 1.16, z], [0, y + 1.26, z], 0.19, flax, 0.22)
  m.rod([0, y + 1.24, z], [0, y + 1.55, z], 0.131, 0xdf965c, 0.155, 7)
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

const linen = [0xffedca, 0xe3c59b, 0xf6d4a0, 0xffedc9, 0xf7e4bb]
const russet = [0xb43621, 0x9c311d, 0xc65230, 0xd66340, 0xbf4823]

function sailingBoat(isRed) {
  const m = new Batch(true)
  hull(m, 4.36, 1.24, 0.84, isRed ? teal : red)
  const peak = [-0.46, 7.3, -3.41],
    foot = [0.04, 1.27, 1.56],
    head = [0.04, 8.13, 1.56],
    clew = [-0.46, 1.69, -3.39]
  m.rod([0, 0.38, 1.56], [0, 8.98, 1.56], 0.103, oak, 0.051)
  canvas(m, foot, clew, head, peak, isRed ? russet : linen)
  m.rod(foot, peak, 0.071, plank, 0.041)
  m.line(head, [0, 1.2, 4.34])
  m.line(peak, [0, 0.82, -4.12])
  for (const s of sides) m.line([s * 1.12, 0.8, 0.25], head, 0.026)
  pennant(m, 8.98, 1.56, 2, isRed ? flax : red)
  sailor(m, 0.59, -2.43, isRed ? lead : red)
  lantern(m, 1.1, -4.31)
  m.box(0, 0.59, 2.28, 1.25, 0.82, 0.95, plank)
  m.box(0, 0.59, -0.29, 1.46, 0.62, 2.12, 0x88705b)
  for (let j = 0; j < 3; j++) m.box(0, 0.62, -1.05 + j * 0.75, 1.48, 0.609, 0.051, coal)
  m.rod([0, 0.9, -4.48], [0, 1.12, -2.1], 0.06, oak)
  return m.mesh('Small spritsail barge')
}

function merchant() {
  const m = new Batch(true)
  hull(m, 9.2, 2.41, 1.95, red)
  // High stern, timber rails and painted quarter gallery
  m.box(0, 1.38, -6.06, 3.23, 2.15, 4.29, oak)
  m.box(0, 3.4, -6.06, 3.5, 0.3, 4.49, teal)
  m.box(0, 1.32, 6.22, 2.75, 1.46, 3.15, oak)
  m.box(0, 2.64, 6.22, 2.93, 0.24, 3.35, red)
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      m.box(s * 1.63, 2.49, -6.07 + i * 0.74, 0.09, 0.64, 0.51, 0xdda44a)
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
    pennant(m, h, z, 4.1, red)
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
  m.tri([0.14, 5.06, -3.91], [0.14, 12.99, -9.51], [0.14, 5.57, -8.95], 0xd9b581)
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
  // St George's cross
  m.rod([0, 3.68, -8], [0, 8.69, -8.91], 0.07, oak)
  m.tag = streamer
  m.pivot = -8.91
  const p = (u, v) => [Math.sin(6 * u) * 0.22, 8.59 - 2.25 * v - 0.22 * u, -8.91 - u * 3.4 + v * 0.41]
  const xs = [0, 0.332, 0.46, 0.69, 1],
    ys = [0, 0.405, 0.595, 1]
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      m.quad(
        p(xs[i], ys[j]),
        p(xs[i + 1], ys[j]),
        p(xs[i + 1], ys[j + 1]),
        p(xs[i], ys[j + 1]),
        i === 1 || j === 1 ? red : flax,
      )
    }
  m.tag = fixed
  lantern(m, 4.13, -8.11)
  sailor(m, 3.61, -4.78, red)
  return m.mesh('Moored trader')
}

function ferry() {
  const m = new Batch(true)
  hull(m, 3.64, 0.97, 0.64, 0x1b5864)
  sailor(m, 0.13, -2.14, red)
  lantern(m, .86, -3.51)
  for (let i = 0; i < 3; i++) {
    const z = i * 1.28 - 1.06
    m.box(0, 0.37, z, 1.61, 0.1, 0.34, plank)
    for (const s of sides) {
      m.tag = sweep
      m.rod([s*.21, .96, z-.36], [s*2.08, .19, z-.36], .037, honey, .048)
      m.rod([s*2, .222, z-.36], [s*2.65, -.045, z-.36], .049, plank, .078)
      m.tag = crew
      m.rod([s*.115,.48,z], [s*.127,.29,z-.47], .09, coal)
      m.rod([s*.19,.94,z], [s*.24,.87,z-.34], .085, teal, .059)
    }
    m.rod([0,.42,z], [0,1.04,z], .211, i%2 ? oak : teal, .25)
    m.rod([0,1.03,z], [0,1.11,z], .185, flax)
    m.rod([0,1.08,z], [0,1.35,z], .133, 0xce8858)
    m.rod([0,1.29,z], [0,1.41,z], .204, coal, .125)
    m.tag = fixed
  }
  return m.mesh('River ferry')
}

export function makeReach(scene, real = null) {
  let seed = 1593
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  buildCity(scene, r, real)
  if (real) londonBridge(scene)
  else distantBridge(scene, r)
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
  const trader = merchant()
  place(trader, 23, -80, 1.23, 1)
  place(trader.clone(), -63, -83, 1.88, 0.79)
  place(trader.clone(), -126, -77, -1.52, 0.81)
  place(trader.clone(), 96, -68, -1.52, 1.42)
  const cream = sailingBoat(false),
    ochre = sailingBoat(true),
    skiff = ferry()
  // Three narrow circuits with separate outbound and homebound channels.
  // End turns take place in open water before the bridge's starlings.
  for (const [lane, depth, boats] of [
    [
      0,
      -33,
      [
        [cream, 13, 0.91, -1.06],
        [skiff, -31, 0.89, 1.06],
        [ochre, -77, 0.84, 1.06],
        [skiff, -134, 0.85, -1.06],
      ],
    ],
    [
      1,
      -49,
      [
        [ochre, -17, 1.24, 0.78],
        [cream, 41, 0.93, 0.78],
        [skiff, 5, 0.74, -0.78],
        [cream, -96, 1.22, -0.78],
      ],
    ],
    [
      2,
      -65,
      [
        [cream, -46, 1.2, 1.35],
        [skiff, 37, 0.85, -1.35],
        [ochre, -3, 0.89, -1.35],
        [skiff, -75, 0.82, 1.35],
      ],
    ],
  ])
    for (const [mesh, x, scale, speed] of boats) {
      place(mesh.clone(), x, depth, (Math.sign(speed) * pi) / 2, scale, speed, lane)
    }

  if (real) {
    place(trader.clone(),201,-19,1.21,1.05)
    place(trader.clone(),227,-76,-1.08,1.36)
    place(cream.clone(),236,-42,1.83,1.19)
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
      const gap = 9.7 * Math.max(0.93, b.mesh.scale.x)
      if (Math.abs(relative + speed * eta) > gap) continue
      const behind = relative < -gap - 0.55 * speed
      const target = behind ? -gap : gap + 2
      const rate = (target - relative) / (eta - 0.5)
      b.adjust = Math.max(-1.55, Math.min(1, 1 - rate / speed))
      b.resume = eta + (behind ? 2.9 : 0)
    }
  }
  function update(t, dt, period = 0, ride = null) {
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
        R = 4.33,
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
      floatHull(mesh, t, 2.52 * scale, scale)
      const drive = (1 - b.hold) * Math.abs(speed)
      // A slow heel in gusts and a slight bank on the turn.
      mesh.rotation.z += 0.018 * Math.sin(0.82 * t + p) - 0.026 * drive * Math.sin(a)
      b.wake.set(mesh.position.x, mesh.position.z, drive * Math.sin(mesh.rotation.y), drive * Math.cos(mesh.rotation.y))
    }
  }
  update(0)
  return update
}
