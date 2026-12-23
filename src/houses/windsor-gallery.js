// Hope, Windsor Castle II, 547–548. Three deep recesses look north.
// The gallery proper is only twelve feet wide. The modern library cases,
// marble insert and blocked lights don't belong to the Elizabethan room.
import * as T from 'three'
import { Frame, mul, texture, glow, wet, wind } from '../places/craft.js'
import { rng } from '../motion.js'
import { carving } from './windsor-carving.js'
import { emblems } from './windsor-paint.js'

const { PI, sin, cos } = Math
const upper = 4.2,
  crown = 8.67,
  north = -3.5,
  south = 0.5,
  centre = -1.5
const stone = 0xffeac0,
  ivory = 0xffefd3,
  oak = 0x734322,
  shadow = 0x462518
const gold = 0xd8a646
const sides = [-1, 1]

// A repeated pattern in relief. The 1832 ceiling copied the lost fretted
// plaster at a higher level. Its badges guide this interpretation.
function reliefs(b) {
  function rose(g) {
    for (let i = 0; i < 5; i++) {
      g.rotate((2 * PI) / 5)
      g.beginPath()
      g.moveTo(0, -37)
      g.bezierCurveTo(-81, -10, -88, -112, -33, -106)
      g.quadraticCurveTo(0, -94, 33, -106)
      g.bezierCurveTo(88, -112, 81, -10, 0, -37)
      g.fill()
      g.stroke()
      g.beginPath()
      g.moveTo(-39, -76)
      g.quadraticCurveTo(0, -57, 39, -76)
      g.stroke()
    }
    g.beginPath()
    g.arc(0, 0, 35, 0, PI * 2)
    g.fill()
    g.stroke()
  }
  function cypher(g) {
    g.font = 'bold 150px Georgia, serif'
    g.textAlign = 'center'
    g.fillText('E R', 0, 47)
    g.strokeText('E R', 0, 47)
  }
  const plaster = texture(1024, 512, (g, w, h) => {
    g.fillStyle = '#f6ebd9'
    g.fillRect(0, 0, w, h)
    g.shadowColor = '#643a2294'
    g.shadowOffsetX = 3
    g.shadowOffsetY = 5
    g.shadowBlur = 6
    for (let i = 0; i < 2; i++) {
      g.save()
      g.translate(256 + i * 512, 256)
      g.fillStyle = '#fff5dc'
      g.strokeStyle = '#bf9660'
      g.lineWidth = 3
      for (const a of [240, 229, 223]) g.strokeRect(-a, -a, 2 * a, 2 * a)
      for (let n = 0; n < 4; n++) {
        g.rotate(PI / 2)
        g.save()
        g.translate(151, 151)
        g.scale(0.41, 0.41)
        g.lineWidth = 6
        rose(g)
        g.restore()
      }
      for (const r of [93, 85, 78]) {
        g.beginPath()
        for (let n = 0; n < 4; n++) {
          g.rotate(PI / 2)
          g.arc(0, -103, r, PI, PI * 2)
        }
        g.closePath()
        g.stroke()
      }
      g.scale(0.82, 0.82)
      g.fillStyle = '#e7bc64'
      if (i) rose(g)
      else cypher(g)
      g.restore()
    }
  })
  b.material(
    'fretting',
    new T.MeshPhongMaterial({
      map: plaster,
      bumpMap: plaster,
      bumpScale: 0.024,
      side: T.DoubleSide,
      shininess: 5,
    }),
  )
}

function ceiling(b, start, end, z1, z2, y, nx, nz) {
  const dx = (end - start) / nx,
    dz = (z2 - z1) / nz
  b.box((start + end) / 2, y + 0.143, (z1 + z2) / 2, end - start, 0.26, z2 - z1, ivory)
  b.face([end, y, z2], [start, y, z2], [start, y, z1], [end, y, z1], ivory, 'fretting', [nx / 2, nz])
  for (let i = 0; i <= nx; i++) {
    const x = start + i * dx
    b.box(x, y - 0.026, (z1 + z2) / 2, 0.082, 0.075, z2 - z1, ivory)
    for (let j = 1; j < nz; j++) b.oval(x, y - 0.081, z1 + j * dz, 0.152, 0.126, 0.152, gold)
  }
  for (let i = 0; i <= nz; i++)
    b.box((start + end) / 2, y - 0.028, z1 + i * dz, end - start, 0.079, 0.092, ivory)
}

// A skirt and recessed oak panels with a rubbed top rail. All measurements
// are from the room face of the wall, looking in towards the room.
function panels(b, x, z, yaw, length, y, high = 0.86) {
  b.local(x, y, z, yaw, () => {
    const n = Math.ceil(length / 0.73)
    b.box(0, high * 0.5, 0.021, length, high, 0.04, shadow, null, 'wood')
    for (let i = 0; i < n; i++) {
      const u = length * ((i + 0.5) / n - 0.5)
      // Mitred bevels catch the candlelight as the player passes.
      if (length < 0.21) continue
      const profile = (inset, depth) => {
        const a = length / (2 * n) - inset
        const v = 0.076 + inset
        return [
          [u - a, v, depth],
          [u + a, v, depth],
          [u + a, high - v, depth],
          [u - a, high - v, depth],
        ]
      }
      const edge = profile(0.019, 0.04)
      const raised = profile(0.04, 0.081)
      const recess = profile(0.061, 0.058)
      const field = profile(0.089, 0.082)
      b.face(...field, i % 4 ? oak : 0x834722, 'wood', [0.62, 0.72], [0.96, 1, 0.84, 0.8])
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4
        for (const [a, d, c] of [
          [edge, raised, 0x975731],
          [raised, recess, 0x562c1a],
          [recess, field, 0x8a512d],
        ])
          b.face(a[k], a[j], d[j], d[k], c, 'wood')
      }
    }
    for (const h of [0.057, high - 0.038]) b.box(0, h, 0.065, length, 0.091, 0.128, 0x935634, null, 'wood')
    b.box(0, high + 0.013, 0.076, length, 0.032, 0.161, 0xd59658, null, 'wood')
  })
}

// Lining below the chamber windows, with a continuous run through each
// corner and short returns to the door jambs.
function lining(b) {
  panels(b, -0.5, -6.33, 0, 16.66, upper)
  panels(b, 7.83, -3, -PI / 2, 6.65, upper, 1.087)
  for (const [a, e] of [
    [-8.83, -6.039],
    [-3.967, 3.298],
    [5.69, 7.83],
  ])
    panels(b, (a + e) / 2, 0.33, PI, e - a, upper, 1.087)
  for (const [a, e] of [
    [-6.33, -2.695],
    [-0.306, 0.33],
  ])
    panels(b, -8.83, (a + e) / 2, PI / 2, e - a, upper, 1.087)
  for (const z of [-6.236, 0.236]) {
    b.box(-0.5, 8.84, z, 16.78, 0.232, 0.246, shadow, null, 'wood')
    b.box(-0.5, 8.72, z, 16.89, 0.055, 0.318, gold)
    b.box(-0.5, 8.99, z, 16.89, 0.073, 0.369, oak, null, 'wood')
  }
  for (const x of [-8.71, 7.71]) {
    b.box(x, 8.84, -3, 0.246, 0.232, 6.47, shadow, null, 'wood')
    b.box(x, 8.723, -3, 0.318, 0.055, 6.47, gold)
    b.box(x, 8.99, -3, 0.369, 0.073, 6.47, oak, null, 'wood')
  }
  for (const x of [-17.28, -12.72]) {
    panels(b, x, 3.28, x < -15 ? PI / 2 : -PI / 2, 5.19, upper, 1.127)
    b.box(x, 7.321, 3.28, 0.179, 0.153, 5.35, oak, null, 'wood')
  }
  panels(b, -15, 5.93, PI, 4.53, upper, 0.769)
}

function oriel(site, kit, x, z, outward, w) {
  const { b, house } = site
  const edge = z + 0.79 * outward,
    light = w / 2 - 0.71
  const bottom = upper + 0.825,
    top = crown - 0.62
  kit.glass(x, bottom, edge, 0, light * 2, top - bottom, outward < 0 ? 2 : 3)
  for (const s of sides) {
    kit.glass(
      x + s * (w / 2 - 0.355),
      bottom,
      z + 0.395 * outward,
      Math.atan2(outward * 0.79 * s, 0.71),
      1.07,
      top - bottom,
      1,
    )
  }
  for (const [a, d] of [
    [upper - 0.06, bottom],
    [top, crown + 0.08],
  ]) {
    const h = (d + a) / 2
    b.box(x, h, z + 0.37 * outward, 2 * light + 0.15, d - a, 0.92, stone, null, 'plaster')
    for (const s of sides) {
      b.box(
        x + s * (w / 2 - 0.36),
        h,
        z + 0.395 * outward,
        1.17,
        d - a,
        0.28,
        stone,
        [0, Math.atan2(outward * 0.79 * s, 0.71), 0],
        'plaster',
      )
      const p = (u, v) => [x + s * (light + u), v, z]
      const q = (v) => [x + s * light, v, edge]
      for (const y of [a, d]) b.face(p(0, y), p(0.71, y), q(y), q(y), stone, 'plaster')
    }
  }
  house.box(x, z + 0.071 * outward, w + 0.03, 0.18, upper, crown)
  b.box(x, bottom - 0.044, z, w + 0.33, 0.12, 0.48, 0xbe874a, null, 'wood')
  panels(b, x, z - outward * 0.047, outward < 0 ? 0 : PI, w, upper, 0.731)
}

function fireplace({ b, house, lamps }) {
  // Hard white stone. The later marble arch and panels are omitted.
  const x = -30.5
  house.box(x, -0.25, 3.06, 1.04, upper, crown)
  b.local(x, upper, 0.331, PI, () => {
    b.box(0, 2.24, 0.138, 3.11, 4.47, 0.328, stone, null, 'plaster')
    b.box(0, 0.795, 0.31, 2.18, 1.49, 0.071, 0x241817, null, 'brick')
    b.box(0, 0.052, 0.65, 3.2, 0.104, 1.49, 0xc89e79, null, 'stone')
    for (const s of sides) {
      const u = s * 1.239
      b.box(u, 1.851, 0.445, 0.411, 3.69, 0.36, ivory, null, 'plaster')
      b.box(u, 0.826, 0.59, 0.35, 1.42, 0.49, stone, null, 'plaster')
      for (const y of [0.155, 1.47, 2.195, 3.713]) {
        for (let j = 0; j < 3; j++)
          b.box(
            u,
            y + j * 0.072,
            0.61,
            0.5 - Math.abs(1 - j) * 0.08,
            0.073,
            0.548,
            j === 1 ? 0xd6b481 : ivory,
          )
      }
      // Doric pilasters with flutes.
      b.box(u, 3.01, 0.594, 0.349, 1.416, 0.364, ivory)
      for (let j = -2; j <= 2; j++) b.cyl(u + 0.061 * j, 3.229, 0.761, 0.021, 0.021, 0.806, 0xc5ac84, 7)
      b.box(u, 4.045, 0.596, 0.461, 0.33, 0.394, stone)
      b.oval(u, 4.08, 0.81, 0.211, 0.211, 0.114, gold)
      // Fire dogs, wrought iron with brass knobs.
      const axle = s * 0.64
      b.rod([axle, 0.14, 1.017], [axle, 0.828, 1.017], 0.039, 0x292020)
      b.ball(axle, 0.859, 1.017, 0.13, 0.157, 0.13, gold)
      b.rod([axle, 0.285, 0.38], [axle, 0.285, 1.039], 0.036, 0x332220)
      for (const d of sides) b.rod([axle, 0.279, 1.017], [axle + 0.18 * d, 0.096, 1.18], 0.03, 0x292020)
    }
    b.box(0, 1.814, 0.524, 2.99, 0.58, 0.447, stone)
    carving(b)
    for (const y of [1.57, 2.052, 2.145, 3.861, 4.207, 4.301]) {
      b.box(0, y, 0.61, 3.184, 0.085, 0.605, ivory)
      b.box(0, y + 0.053, 0.614, 3.201, 0.021, 0.621, 0xd5b482)
    }
    for (let j = 0; j < 7; j++)
      b.cyl(
        0,
        0.212 + (j % 3) * 0.095,
        0.57 + j * 0.061,
        0.061,
        0.061,
        1.47,
        j % 2 ? 0x442a1a : 0x6c321c,
        7,
        [j * 0.12, 0.14 * sin(3 * j), PI / 2],
      )
  })
  lamps.push([[x, upper + 0.685, -0.788], 2.8])
}

// Light reflected from the broad north sky on to the boards. The geometry
// is flush with the floor so it neither illuminates feet nor floats in air.
function daylight(site, bays) {
  const light = new Frame(site.root)
  const mat = new T.ShaderMaterial({
    uniforms: { glow, wet },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying vec2 v;void main(){ v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec2 v;
      uniform float glow,wet;
      void main(){
        float d=abs(2.*v.x-1.);
        float a=(1.-smoothstep(.08,.96,d))*smoothstep(0.,.13,v.y)*(1.-smoothstep(.22,1.,v.y));
        float m=smoothstep(.014,.071,abs(fract(v.x*4.)-.5));
        gl_FragColor=vec4(.71,.81,.86,.21*a*(.66+.34*m)*(1.-glow)*(1.-.47*wet));
      }`,
  })
  light.material('sky on boards', mat)
  for (const u of bays) {
    const y = upper + 0.003
    light.face(
      [u - 2.04, y, -6.3],
      [u + 2.04, y, -6.3],
      [u + 3.31, y, 0.23],
      [u - 2.21, y, 0.23],
      0xffffff,
      'sky on boards',
      [1, 1],
    )
  }
  light.complete({}, false)
}

export function longGallery(site, kit) {
  const { b, house } = site
  const { deck, ew, ns } = kit
  reliefs(b)
  const west = -36.91,
    east = -9
  const spring = west + 1.83
  const bays = [-31.85, -22.92, -13.67]
  const clear = 5.56
  const whole = house.room('gallery', 'Elizabeth’s Long Gallery', west, north, east + 0.03, south, upper, crown)
  deck(west, north, east, south, upper)
  ceiling(b, west, east, north, south, crown, 14, 2)
  ceiling(b, -9, 8, -6.5, 0.5, 9.1, 8, 3)
  lining(b)
  emblems(b, bays)
  // The circular end against the drum of the gatehouse.
  const point = (t) => [spring - 1.99 * Math.sin(PI * t), centre + 1.99 * cos(PI * t)]
  whole.sides = Array.from({ length: 15 }, (_, i) => point(i / 14))
  for (let i = 0; i < 14; i++) {
    const p = point(i / 14),
      q = point((i + 1) / 14)
    const x = (p[0] + q[0]) / 2,
      z = (p[1] + q[1]) / 2
    b.along(p, q, upper, (w) => {
      b.box(0, 2.243, 0, w + 0.071, 4.49, 0.36, ivory, null, 'plaster')
      panels(b, 0, 0.18, 0, w + 0.013, 0)
      b.box(0, 4.179, 0.13, w + 0.08, 0.167, 0.34, oak, null, 'wood')
    })
    house.box(x, z, Math.abs(q[0] - p[0]) + 0.226, Math.abs(q[1] - p[1]) + 0.226, upper, crown)
  }
  // The north bays are walkable. Their canted lights are beyond the sill.
  let a = spring
  for (const u of bays) {
    const l = u - clear / 2,
      r = u + clear / 2
    ew(north, a, l, upper, crown, [], true)
    panels(b, (a + l) / 2, north + 0.17, 0, l - a, upper)
    deck(l, -6.5, r, north, upper)
    ceiling(b, l, r, -6.5, north, crown, 3, 2)
    house.room('gallery', 'The gallery · overlooking the Thames', l, -6.5, r, north + 0.02, upper, crown).joins = whole
    for (const s of sides) {
      const m = u + (s * clear) / 2
      ns(m, -6.5, north, upper, crown)
      panels(b, m - s * 0.17, -5, (-s * PI) / 2, 2.98, upper)
      const start = u + s * 1.409
      ew(-6.5, Math.min(start, m), Math.max(start, m), upper, crown, [[(start + m) / 2, 0.93, 3.64, 0.944]])
      b.box(m - s * 0.073, upper + 2.118, north + 0.089, 0.217, 4.248, 0.24, oak, null, 'wood')
      for (const v of [0.16, 0.948, 3.59, 3.74, 4.156])
        b.box(m - s * 0.073, upper + v, north + 0.089, 0.31, 0.08, 0.31, v === 3.74 ? gold : 0x9f6330)
      b.beam(
        [m - s * 0.073, upper + 3.67, north + 0.09],
        [m - s * 0.73, crown - 0.154, north + 0.09],
        0.127,
        0.16,
        oak,
      )
    }
    oriel(site, kit, u, -6.5, -1, 2.82)
    a = r
  }
  ew(north, a, east, upper, crown, [], true)
  // The writing closet is an invented connection. Restore the three south
  // lights. The inner two are clear where later bookcases would block them.
  let from = spring
  for (const u of [-33.65, -24.93, -11.18]) {
    const l = u - 1.33,
      r = u + 1.33
    const door = l > -15 && from < -15
    ew(south, from, l, upper, crown, door ? [[-15, 1.6, 2.35]] : [], true)
    const lengths = door
      ? [
          [from, -15.99],
          [-14.01, l],
        ]
      : [[from, l]]
    for (const [left, right] of lengths)
      if (right > left) panels(b, (left + right) / 2, south - 0.17, PI, right - left, upper)
    oriel(site, kit, u, south, 1, 2.66)
    from = r
  }
  ew(south, from, east, upper, crown, [], true)
  for (const s of sides) {
    for (const [h, a, d, c] of [
      [0.05, 0.11, 0.33, 0x8e572e],
      [0.16, 0.132, 0.249, shadow],
      [0.23, 0.024, 0.287, gold],
    ]) {
      b.box((spring + east) / 2, crown - h, centre + s * 1.795, east - spring, a, d, c, null, 'wood')
    }
  }
  fireplace(site)
  daylight(site, [...bays, -6.56, -2.55, 1.83, 5.64])
}

// A foreshortened river, meadows and a college on the farther bank. The
// facade below the window drops to the terrace and its stone parapet.
export function valley({ root, plants }) {
  const b = new Frame(root),
    random = rng(1593)
  const far = (x, y, z, w, h, d, c) => b.box(x, y, z, w, h, d, c)
  b.box(-13, 0.242, -10.45, 84, 0.23, 7.75, 0xcbaf88, null, 'cobble', [32, 3.2])
  b.box(-13, 0.706, -14.14, 84, 1, 0.55, stone, null, 'stone')
  b.box(-13, 1.224, -14.14, 84, 0.091, 0.706, 0xf4dcb9)
  // The river is assembled in sections; its edge follows both banks.
  const river = (x) => -32 + 4.72 * sin(x / 11)
  const p = (x, d) => [x, 0.22, river(x) - d]
  // Backwater, pale ripples and a ragged line of reeds. The terrace is high
  // enough for a strip of moving water to show above the nearer bank.
  const water = new T.MeshPhongMaterial({ color: 0x6b9887, side: T.DoubleSide, shininess: 42 })
  water.customProgramCacheKey = () => 'eton'
  water.onBeforeCompile = (s) => {
    s.uniforms.breeze = wind
    s.uniforms.evening = glow
    s.vertexShader =
      'varying vec2 reach;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nreach=position.xz;')
    s.fragmentShader =
      'varying vec2 reach;uniform float evening,breeze;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float wave = sin(reach.x*4.+breeze)*.48 + sin(reach.x*7.+breeze*1.47+reach.y*11.)*.37;
      float glint = cos(33.*reach.y+wave+breeze);
      outgoingLight = mix(outgoingLight,vec3(.19,.43,.48),.6*(1.-evening));
      outgoingLight += (.08+.4*smoothstep(.83,.98,glint))*smoothstep(-.36,.68,wave)*vec3(.91,.89,.68)*(1.-evening);
      #include <opaque_fragment>`,
      )
  }
  b.material('reach', water)
  far(-3, 0.05, -51, 170, 0.13, 73, 0x88964d)
  const crossing = -26.5
  const breadth = river(crossing) - 2.5
  for (let x = -88; x < 86; x += 2) {
    b.face(p(x, 0), p(x + 2, 0), p(x + 2, 5), p(x, 5), 0x719eaa, 'reach')
    for (const offset of [0, 5]) {
      const bank = (t) => [t, 0.24, river(t) - offset]
      b.beam(bank(x), bank(x + 2), 0.22, 0.312, 0x635137, 'base')
      for (let k = 0; k < 3; k++) {
        const tx = x + 2 * random()
        b.oval(
          tx,
          0.33,
          river(tx) - offset,
          1 + random(),
          0.32 + random() * 0.42,
          0.6,
          k % 2 ? 0x606938 : 0x978341,
        )
      }
    }
    for (const d of [12, 30, 44])
      b.oval(x, 0.18, river(x) - d, 16, random() * 5 + 1.2, 11, d === 44 ? 0x5b7460 : 0x778752)
    if (x % 6 === 0) b.oval(x, 0.15, -82, 26, 13 + 3 * sin(x / 9), 26, 0x5a7369)
    if (x % 8 === 0) {
      const left = x - 3.9,
        right = x + 3.91
      b.face(
        [left, 0.137, river(left) + 0.4],
        [right, 0.137, river(right) + 0.4],
        [right, 0.137, -14.62],
        [left, 0.137, -14.62],
        mul(0x969746, 0.82 + random() * 0.41),
        'earth',
        [2.7, 3.3],
      )
      b.box(x, 0.29, -18.5, 7.968, 0.371, 0.376, 0x647040, null, 'earth')
    }
  }
  // Hentzner describes the road to Eton crossing a wooden bridge in 1598.
  // The span, masonry abutments and pile arrangement are imagined.
  b.local(crossing, 0, breadth, -0.166, () => {
    b.box(0, 1.15, 0, 1.44, 0.171, 10, 0x815837, null, 'wood')
    for (const s of sides) {
      b.box(s * 0.66, 1.65, 0, 0.068, 0.108, 10.1, 0x895033, null, 'wood')
      for (let i = -2; i <= 2; i++) {
        const z = i * 2.24
        b.box(s * 0.656, 0.791, z, 0.128, 1.841, 0.172, 0x66422b, null, 'wood')
        b.beam([s * 0.656, 0.488, z], [s * 0.656, 1.1, z - 0.771], 0.105, 0.101, 0x6f462e)
        b.beam([s * 0.656, 0.488, z], [s * 0.656, 1.1, z + 0.771], 0.105, 0.101, 0x6f462e)
      }
      b.box(0, 0.686, s * 4.57, 1.83, 0.781, 1.529, stone, null, 'stone')
      b.box(0, 0.667, s * 6.813, 1.64, 0.123, 3.833, 0xb19760, [s * 0.277, 0, 0], 'earth')
    }
  })
  for (let i = 0; i < 61; i++) {
    const x = random() * 105 - 67
    const z = river(x) + (i % 2 ? -9 - random() * 17 : 2.1 + random() * 5)
    if (Math.abs(x - crossing) < 1.27) continue
    const h = 2.277 + 2.67 * random()
    plants.tree(x, 0.088, z, h, ['oak', 'ash', 'willow', 'poplar'][i % 4], true)
  }
  for (const x of [-56, -44, -39, -16, -8.3, 8.43, 17])
    plants.tree(x, 0.129, -17 - 3.22 * random(), 4.04 + 2.54 * random(), 'oak', true)
  for (let i = 0; i < 34; i++) {
    const x = -56 + i * 1.92,
      z = river(x) - 11.37 - random() * 11
    const h = 1.8 + random() * 1.8
    if (Math.abs(x + 35) < 6) continue
    far(x, h / 2, z, 2.18, h, 1.56, i % 2 ? 0xe0cca7 : 0xac7451)
    for (const s of sides)
      b.box(x, h + 0.364, z + s * 0.452, 2.39, 0.14, 1.288, i % 3 ? 0x8b5037 : 0x5d4e43, [s * 0.78, 0, 0])
    far(x - 0.67, h + 0.71, z, 0.29, 1.37, 0.269, 0xa75a43)
    if (i % 3 !== 0) {
      far(x, h - 1.034, z + 0.811, 2.193, 0.109, 0.068, 0x603b27)
      for (const s of [-1, 0, 1]) far(x + s * 1.033, h * 0.5, z + 0.817, 0.099, h, 0.083, 0x573523)
    }
    for (const s of sides) far(x + s * 0.513, h - 0.56, z + 0.798, 0.312, 0.523, 0.062, 0x423b2f)
  }
  // The chapel is a landmark across the water, with high-set windows.
  for (const [x, z] of [[-35, -52]]) {
    far(x, 3.77, z, 11.76, 7.51, 4.17, 0xcbaf83)
    far(x, 7.52, z, 12, 0.26, 4.53, 0xe3d5ae)
    for (let j = -4; j <= 4; j++) {
      const a = x + j * 1.24
      far(a, 5.24, z + 2.09, 0.835, 3.46, 0.14, 0x435461)
      for (const s of [-1, 0, 1]) far(a + s * 0.204, 5.23, z + 2.17, 0.046, 3.42, 0.04, 0xcebb92)
      far(a, 5.219, z + 2.17, 0.854, 0.063, 0.055, 0xd8c7a1)
      for (const s of sides)
        b.beam([a + s * 0.393, 6.441, z + 2.19], [a, 6.97, z + 2.19], 0.068, 0.057, 0xd8c7a1, 'base')
      far(x + j * 1.24 + 0.55, 4.1, z + 2.17, 0.204, 8.24, 0.39, 0xe5cb9f)
      b.cyl(a + 0.55, 8.45, z + 2.17, 0.019, 0.177, 0.684, 0xe5cb9f, 5)
    }
    for (const s of sides) {
      far(x + s * 6, 4.15, z + 1.94, 0.744, 8.32, 0.739, 0xcebb92)
      b.cyl(x + s * 6, 8.97, z + 1.94, 0.069, 0.532, 1.35, 0x56534a, 6)
      far(x + s * 7, 1.73, z + 4.45, 7.5, 3.46, 2.21, 0xb1734c)
      for (let i = -3; i <= 3; i++) far(x + s * 7 + i, 2.46, z + 5.57, 0.628, 1.347, 0.106, 0x33424e)
    }
    for (const s of sides) b.box(x, 8.082, z + s * 1.006, 11.85, 0.13, 2.41, 0x494b4e, [s * 0.51, 0, 0])
  }
  // A glimpse over the inner court from the south windows.
  b.box(-28, 4.41, 18, 48, 8.84, 8, 0xe4c49b, null, 'stone')
  for (let j = 0; j < 15; j++) {
    const x = -49 + 3.12 * j
    b.box(x, 5.7, 13.98, 1.71, 2.42, 0.145, 0xb0b9b1, null, 'glass')
    for (const i of [-1, 0, 1]) far(x + i * 0.84, 5.7, 13.86, 0.093, 2.58, 0.16, stone)
    far(x, 5.91, 13.83, 1.8, 0.084, 0.21, stone)
    far(x, 9.24, 13.98, 1.06, 0.851, 0.492, stone)
  }
  b.complete({}, false)
}
