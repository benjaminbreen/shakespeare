// The stage of the Rose as the rehearsal shows it: the same boards, wall and
// posts as the playhouse in the town, with doors and hangings that move, light
// that throws the players' shadows, and a view that follows the play.
import * as T from 'three'
import { boards, openings } from '../../rose/boards.js'
import { galleries } from '../../rose/galleries.js'
import { survey, deck } from '../../rose/plan.js'
import { rng } from '../../motion.js'
import { doors as ways, posts } from '../staging.js'

const { sin, cos, min, max, abs, hypot, tan, exp } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const key = (color, level, x, y, z) => {
  const l = new T.DirectionalLight(color, level)
  l.position.set(x, y, z)
  return l
}

function lights(scene) {
  const light = key(0xffedd3, 2.5, 3.1, 7.4, 6.2)
  light.target.position.set(0, deck, -2.4)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, { left: -5.6, right: 5.6, bottom: -4.2, top: 5.2, near: 0.5, far: 17 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.0004
  light.shadow.normalBias = 0.012
  light.shadow.radius = 2.2
  scene.add(
    light,
    light.target,
    new T.HemisphereLight(0xedf3ff, 0xffc385, 1.12),
    key(0xffd8ae, 0.8, -5, 2.4, 6),
    // From behind, to lift a head and shoulders off the wall.
    key(0xffbd68, 1.9, 0.5, 5, -6),
  )
}

// The tiring house, seen when a door opens or the hangings part: a dim room
// with the company's clothes on their pegs, and one candle.
function tiringHouse(scene) {
  const wide = 2048, tall = 512, unit = wide / 13
  const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall })
  const g = canvas.getContext('2d'), R = rng(1593)
  const y = (metres) => tall - metres * unit
  g.fillStyle = '#1b110c'
  g.fillRect(0, 0, wide, tall)
  for (let x = 0; x < wide; ) {
    const w = 26 + R() * 18
    g.fillStyle = `rgba(92,58,34,${0.1 + R() * 0.16})`
    g.fillRect(x, 0, w - 2, tall)
    x += w
  }
  g.fillStyle = '#32200f'
  g.fillRect(0, y(1.98), wide, 9)
  // A gown, a cloak or a doublet, each in a colour that the wardrobe has.
  const dyes = ['#5d1f1a', '#26403d', '#6a4a1c', '#3a2340', '#54301c', '#4c4a34', '#6b2a24', '#1f2b3c']
  for (let x = 46; x < wide - 40; x += 58 + R() * 52) {
    const long = [1.45, 1.05, 0.72][Math.floor(R() * 3)], spread = 0.13 + long * 0.13
    const top = y(1.93), hem = y(1.93 - long), dye = dyes[Math.floor(R() * dyes.length)]
    const shape = () => {
      g.beginPath()
      g.moveTo(x - 5, top)
      g.bezierCurveTo(x - 0.17 * unit, top + 10, x - 0.15 * unit, top + 40, x - spread * unit, hem)
      g.quadraticCurveTo(x, hem + 9, x + spread * unit, hem - 3)
      g.bezierCurveTo(x + 0.15 * unit, top + 40, x + 0.17 * unit, top + 10, x + 5, top)
      g.closePath()
    }
    g.fillStyle = dye
    shape()
    g.fill()
    g.save()
    g.clip()
    for (let k = -4; k <= 4; k++) {
      g.strokeStyle = k % 2 ? 'rgba(0,0,0,.34)' : 'rgba(255,214,150,.1)'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(x + k * 3, top)
      g.quadraticCurveTo(x + k * 8, (top + hem) / 2, x + k * spread * unit * 0.25, hem + 8)
      g.stroke()
    }
    g.strokeStyle = 'rgba(205,154,72,.6)'
    g.lineWidth = 3
    if (R() < 0.6) {
      g.beginPath()
      g.moveTo(x - spread * unit, hem - 5)
      g.quadraticCurveTo(x, hem + 4, x + spread * unit, hem - 8)
      g.stroke()
    }
    g.restore()
  }
  // Hampers along the floor.
  for (let x = 120; x < wide; x += 210 + R() * 190) {
    const w = 78 + R() * 40, h = 50 + R() * 18
    g.fillStyle = '#4a3218'
    g.fillRect(x, tall - h, w, h)
    g.strokeStyle = 'rgba(20,10,4,.55)'
    g.lineWidth = 2
    for (let k = 0; k < h; k += 7) g.strokeRect(x, tall - h + k, w, 3.5)
  }
  // Candlelight falls off from two places, and leaves the rest dark.
  g.globalCompositeOperation = 'multiply'
  const dim = g.createLinearGradient(0, 0, 0, tall)
  dim.addColorStop(0, '#39271b')
  dim.addColorStop(0.45, '#a98d72')
  dim.addColorStop(1, '#5b4433')
  g.fillStyle = dim
  g.fillRect(0, 0, wide, tall)
  g.globalCompositeOperation = 'lighter'
  for (const x of [0.17, 0.83]) {
    const glow = g.createRadialGradient(x * wide, y(1.5), 2, x * wide, y(1.5), 250)
    glow.addColorStop(0, 'rgba(255,190,96,.42)')
    glow.addColorStop(0.12, 'rgba(255,160,70,.2)')
    glow.addColorStop(1, 'rgba(255,140,60,0)')
    g.fillStyle = glow
    g.fillRect(0, 0, wide, tall)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const back = new T.Mesh(new T.PlaneGeometry(13, 13 / 4), new T.MeshBasicMaterial({ map }))
  back.position.set(0, deck + 13 / 8, -7.2)
  // Everything else in there is dark.
  const dark = new T.MeshBasicMaterial({ color: 0x150d09, side: T.BackSide })
  const room = new T.Mesh(new T.BoxGeometry(13.1, 7.4, 1.8), dark)
  room.position.set(0, deck + 3.66, -6.35)
  // A side wall from the outer edge of each door to the back, which also hides
  // the end of the galleries.
  const sides = ['left', 'right'].map((name, i) => {
    const { at, out } = ways[name], far = hypot(out[0] - at[0], out[1] - at[1])
    const nx = (out[0] - at[0]) / far, nz = (out[1] - at[1]) / far, d = name === 'left' ? 1 : -1
    const long = 2.95, x = at[0] - nz * d * 0.83 - nx * 0.08, z = at[1] + nx * d * 0.83 - nz * 0.08
    const plane = new T.PlaneGeometry(long, 13 / 4)
    const { uv } = plane.attributes
    for (let k = 0; k < uv.count; k++) uv.setX(k, 0.06 + i * 0.6 + uv.getX(k) * (long / 13))
    const m = new T.Mesh(plane, back.material)
    m.position.set(x + (nx * long) / 2, deck + 13 / 8, z + (nz * long) / 2)
    m.rotation.y = Math.atan2(nz * d, -nx * d)
    return m
  })
  back.material.side = T.DoubleSide
  scene.add(back, room, ...sides)
  return () => {
    map.dispose()
    for (const m of [back, room, ...sides]) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}

function dust(scene) {
  const motes = new T.BufferGeometry()
  const count = 190, points = new Float32Array(count * 3), R = rng(2697)
  const initial = Array.from({ length: count * 3 }, () => R())
  motes.setAttribute('position', new T.BufferAttribute(points, 3))
  const cloud = new T.Points(
    motes,
    new T.PointsMaterial({ color: 0xffdd94, size: 0.011, transparent: true, opacity: 0.34, depthWrite: false }),
  )
  cloud.frustumCulled = false
  scene.add(cloud)
  return (t) => {
    for (let i = 0; i < count; i++) {
      const a = initial[i * 3], b = initial[i * 3 + 1], c = initial[i * 3 + 2]
      points[i * 3] = 8 * (a - 0.5) + 0.196 * sin(0.81 * t + b * 17)
      points[i * 3 + 1] = deck + 1.3 + (b - 0.5) * 2.4 - 0.138 * cos(0.76 * t + 17 * c)
      points[i * 3 + 2] = -4 + c * 4.2
    }
    motes.attributes.position.needsUpdate = true
  }
}

// Each rig owns its mesh and skeleton. Its material prototypes are
// shared with the street, as are the stage paint textures with the Rose.
export function removeMesh(root) {
  root.removeFromParent()
  root.traverse((o) => {
    o.skeleton?.dispose()
    o.geometry?.dispose()
  })
}

// A value that goes after another one smoothly, without passing it.
const spring = (v = 0) => ({ v, d: 0 })
function chase(s, to, time, dt) {
  const w = 2 / time, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const off = s.v - to, t = (s.d + w * off) * dt
  s.d = (s.d - w * t) * k
  s.v = to + (off + t) * k
}

export function rehearsalRoom(container) {
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', pointerEvents: 'none' })
  canvas.setAttribute('aria-label', 'Two players rehearsing on the Rose stage')
  container.append(canvas)
  const cam = new T.PerspectiveCamera(30, 1, 0.05, 60)
  const scene = new T.Scene()
  scene.background = new T.Color(0x1d1210)
  scene.fog = new T.Fog(0x1d1210, 9, 26)
  // The yard and galleries stand round about, out of the light of the shadows.
  const plan = survey(), house = new T.Group()
  scene.add(house)
  // Only a corner of the yard is ever seen, so it has a plain floor.
  const yard = new T.Mesh(new T.CircleGeometry(15, 40), new T.MeshStandardMaterial({ color: 0x77603f, roughness: 1 }))
  yard.rotation.x = -Math.PI / 2
  house.add(yard)
  galleries(house, plan)
  const wall = new T.Group()
  scene.add(wall)
  boards(wall, plan, true)
  const moving = openings(wall, plan)
  const drift = dust(scene), strike = tiringHouse(scene)
  lights(scene)

  // Give this renderer private copies of the material wrappers so closing
  // it doesn't invalidate the street renderer or retain a dead WebGL context.
  const materials = new Map()
  function own(group) {
    group.traverse((o) => {
      const original = o.material
      if (!original || original.mine) return
      if (!materials.has(original)) {
        const copy = original.clone()
        copy.onBeforeCompile = original.onBeforeCompile
        copy.customProgramCacheKey = original.customProgramCacheKey
        if (original.map) copy.map = original.map.clone()
        copy.mine = true
        materials.set(original, copy)
      }
      o.material = materials.get(original)
    })
  }
  own(house)
  own(wall)
  house.traverse((o) => {
    if (o.isMesh) o.castShadow = false
  })
  wall.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true
  })

  // --- The doors
  const swing = { left: [0, 0], right: [0, 0] }
  let drawn = 0, rattle = 0
  // `through` lists the players on their way in or out, and at which door.
  function openFor(through, dt, clock) {
    for (const name of ['left', 'right']) {
      const { at } = ways[name]
      const wanted = [0, 0]
      for (const p of through) {
        if (p.way !== name) continue
        const d = hypot(p.x - at[0], p.z - at[1])
        if (p.stands) wanted[p.x * at[0] > 0 && name === 'left' ? 1 : 0] = 1
        else if (d < 1.55) wanted.fill(1)
      }
      moving.doors[name].forEach(({ side, leaf }, i) => {
        const s = swing[name]
        // They open towards the yard, as the strap hinges on the outside of the
        // doors in De Witt's drawing of the Swan suggest.
        s[i] += (wanted[i] - s[i]) * (1 - exp(-(wanted[i] > s[i] ? 5.2 : 2.6) * dt))
        const shake = through.knocks === name ? 0.012 * sin(clock * 70) * rattle : 0
        leaf.rotation.y = side * (1.62 * smoothstep(s[i], 0, 1) + shake)
      })
    }
    rattle *= exp(-7 * dt)
    const near = through.filter((p) => p.way === 'curtain')
      .reduce((m, p) => max(m, 1 - smoothstep(hypot(p.x - ways.curtain.at[0], p.z - ways.curtain.at[1]), 0.35, 1.25)), 0)
    const before = drawn
    drawn += (near - drawn) * (1 - exp(-(near > drawn ? 6 : 2.7) * dt))
    if (drawn < 0.002) drawn = 0
    if (drawn || before) moving.hangings.draw(drawn * 0.8, drawn ? 0.05 * drawn * sin(clock * 5) : 0)
  }

  // --- The view
  let width = 0, height = 0
  const view = { x: spring(), z: spring(5), y: spring(deck + 1.4), lx: spring(), ly: spring(deck + 1.1), lz: spring(-2), set: false }
  function frame(w, h) {
    if (!w || !h) return
    width = w
    height = h
    const scale = min(window.devicePixelRatio || 1, 2, Math.sqrt(1500000 / (w * h)))
    const across = max(1, Math.round(w * scale)), down = max(1, Math.round(h * scale))
    if (across !== canvas.width || down !== canvas.height) renderer.setSize(across, down, false)
    cam.aspect = across / down
    cam.updateProjectionMatrix()
  }
  // Holds everyone who matters in the picture: `subjects` are { x, y, z, high,
  // weight }, and `close` (0 to 1) says how near it may come.
  function follow(subjects, close, dt, cut = false) {
    if (!width || !subjects.length) return
    const v = tan(((cam.fov / 2) * Math.PI) / 180), h = v * cam.aspect
    // From the whole figure and some of the floor to the figure from the knee.
    const side = lerp(1.15, 0.6, close), half = lerp(1.32, 0.7, close)
    // Work out where the eye must stand for each to fit, from the middle.
    let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity
    for (const s of subjects) {
      left = min(left, s.x)
      right = max(right, s.x)
      low = min(low, s.y)
      high = max(high, s.y + s.high)
    }
    const mx = (left + right) / 2
    let z = -10
    for (const s of subjects) z = max(z, s.z + (abs(s.x - mx) + side) / h, s.z + (high - low > 3 ? (high - low) / 2 + 0.3 : (half * (high - low)) / 1.82) / v)
    z = clamp(z, 1.55, 9.6)
    // Between the boards and the gallery, look to whoever is speaking and keep
    // most of the other.
    const tall = high - low > 3
    if (tall) z = clamp(max(...subjects.map((s) => s.z)) + 2.35 / v, 4, 9)
    const far = smoothstep(z, 3, 8)
    const mz = subjects.reduce((sum, s) => sum + s.z, 0) / subjects.length
    // A little of the floor shows where people stand; more of it from further off.
    const eye = low + lerp(1.46, 2.05, far) + (tall ? 0.1 : 0)
    const speaker = subjects.find((s) => s.speaks)
    const look = tall ? (low + high) / 2 + (speaker ? (speaker.y > low + 1 ? 0.75 : -0.65) : 0) : low + lerp(1.02, 1.22, close) * min(1, (high - low) / 1.75)
    // Upstage of the posts, look in from the middle, so that neither post is
    // between the eye and a door.
    const pull = lerp(lerp(0.9, 0.72, far), 0, smoothstep(-min(...subjects.map((s) => s.z)), 1.9, 3.9))
    // Step aside if a post would come between.
    const hidden = (x) => subjects.some((s) => posts.some((o) => {
      if (s.y > deck + 1 || o.z < s.z || o.z > z) return false
      const t = (o.z - z) / (s.z - z)
      return abs(x + (s.x - x) * t - o.x) < 0.42 + 0.3 * t
    }))
    let ex = mx * pull
    for (let k = 1; k < 24 && hidden(ex); k++) ex = mx * pull - (mx < 0 ? -1 : 1) * (k % 2 ? 1 : -0.6) * k * 0.13
    const goal = { x: ex, z, y: eye, lx: mx * lerp(1, 0.94, far), ly: look, lz: mz }
    for (const k in goal) {
      if (cut || !view.set) Object.assign(view[k], { v: goal[k], d: 0 })
      else chase(view[k], goal[k], k === 'z' ? 1.5 : 1.15, min(dt, 0.1))
    }
    view.set = true
    // A slight drift, as of somebody standing among the audience.
    const t = performance.now() * 0.00021
    cam.position.set(view.x.v + 0.035 * sin(t * 2.1), view.y.v + 0.02 * sin(t * 2.9), view.z.v)
    cam.lookAt(view.lx.v, view.ly.v, view.lz.v)
  }

  return {
    scene, own, frame, follow, openFor,
    knock: () => (rattle = 1),
    place(root) {
      own(root)
      root.traverse((o) => {
        if (o.isMesh) o.castShadow = true
      })
      scene.add(root)
    },
    shut() {
      for (const name of ['left', 'right']) swing[name].fill(0)
      drawn = 0
      moving.hangings.draw(0, 0.0001)
    },
    draw(t) {
      if (!width) return
      drift(t)
      renderer.render(scene, cam)
    },
    stats: () => renderer.info.render,
    dispose() {
      strike()
      removeMesh(scene)
      scene.traverse((o) => {
        o.shadow?.dispose()
        o.material?.dispose()
      })
      for (const m of materials.values()) {
        m.map?.dispose()
        m.dispose()
      }
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
