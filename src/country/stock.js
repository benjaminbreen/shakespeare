// The country's stock of plants and hurdles: a few of each kind, made once by
// the same hands as the City's gardens (places/grove.js), and a picture of
// each for when it stands too far off to be worth its leaves.
import * as T from 'three'
import { grove } from '../places/grove.js'
import { rng } from '../motion.js'

const { max, min, abs, PI, sin, cos, ceil } = Math

// kind: how many of it, and the height each is made at. A plant is drawn at
// other heights by its scale.
const trees = { oak: [3, 12], elm: [3, 14.5], ash: [2, 12], willow: [2, 6.8], hawthorn: [3, 3.3], apple: [2, 4.4] }

// Posts, rails and poles, in the bark material of the trees.
function timber() {
  const pos = [], nor = [], col = [], uv = [], flex = [], ix = [], tint = new T.Color(), a = new T.Vector3(), b = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), d = new T.Vector3()
  function rod(p, q, r, R, hex, sides = 4, flat = 1) {
    a.set(...p)
    b.set(...q)
    d.subVectors(b, a)
    const long = d.length()
    d.normalize()
    u.set(abs(d.y) > 0.9 ? 1 : 0, abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize()
    w.crossVectors(d, u)
    const k = pos.length / 3
    tint.set(hex)
    for (const [c, rad, v] of [[a, r, 0], [b, R, long]])
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * 2 * PI + PI / 4, n = [0, 1, 2].map((j) => u.getComponent(j) * cos(t) + w.getComponent(j) * sin(t))
        pos.push(...[0, 1, 2].map((j) => c.getComponent(j) + (u.getComponent(j) * cos(t) * flat + w.getComponent(j) * sin(t)) * rad))
        nor.push(...n)
        const s = v ? 1.05 : 0.86
        col.push(tint.r * s, tint.g * s, tint.b * s)
        uv.push((i / sides) * 0.4, v * 0.5)
        flex.push(0)
      }
    for (let i = 0; i < sides; i++) ix.push(k + i, k + i + 1, k + sides + 1 + i, k + sides + 1 + i, k + i + 1, k + sides + 2 + i)
  }
  function lathe(rows, sides, r) {
    // rows: [height, radius, colour]
    const k = pos.length / 3
    rows.forEach(([y, rad, hex], j) => {
      tint.set(hex)
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * 2 * PI, q = rad * (1 + 0.05 * sin(i * 2.3 + j)), s = 0.88 + 0.2 * (((i * 7 + j * 3) % 5) / 5)
        pos.push(cos(t) * q, y, sin(t) * q)
        const next = rows[min(rows.length - 1, j + 1)], last = rows[max(0, j - 1)], slope = (last[1] - next[1]) / max(0.05, next[0] - last[0])
        const l = Math.hypot(1, slope)
        nor.push(cos(t) / l, slope / l, sin(t) / l)
        col.push(tint.r * s, tint.g * s, tint.b * s)
        uv.push((i / sides) * 5, y * 0.9)
        flex.push(0)
      }
      if (j) for (let i = 0; i < sides; i++) {
        const p = k + (j - 1) * (sides + 1) + i, q = p + sides + 1
        ix.push(p, q, p + 1, p + 1, q, q + 1)
      }
    })
  }
  function geometry() {
    const g = new T.BufferGeometry()
    for (const [name, items, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2], ['flex', flex, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(items, n))
    g.setIndex(ix)
    return g
  }
  return { rod, lathe, geometry }
}

let made = null
export function* stock(renderer) {
  if (made) return made
  const pieces = {}, clock = { value: 0 }
  let bark = null, fruit = null, leaf = null, leafShade = null
  const parts = (group, keep = () => true) => {
    const out = []
    for (const mesh of [...group.children]) {
      const name = mesh.material.name
      if (name === 'Bark') bark ??= mesh.material
      else if (name === 'Fruit') fruit ??= mesh.material
      else if (name === 'Leaves') {
        leaf ??= mesh.material
        leafShade ??= mesh.customDepthMaterial || leafShade
      } else {
        mesh.geometry.dispose()
        continue
      }
      const g = mesh.geometry
      g.setDrawRange(0, Infinity)
      if (keep(name)) out.push({ name, geometry: g, casts: mesh.castShadow })
      else g.dispose()
    }
    return out
  }
  const add = (kind, list, tall, wide) => (pieces[kind] ??= []).push({ kind, parts: list, tall, wide })
  const measure = (list) => {
    const b = new T.Box3()
    for (const p of list) {
      p.geometry.computeBoundingBox()
      b.union(p.geometry.boundingBox)
    }
    return b
  }
  let seed = 77
  for (const [kind, [n, tall]] of Object.entries(trees))
    for (let i = 0; i < n; i++) {
      const group = new T.Group(), g = grove(group, (seed += 31))
      g.tree(0, 0, 0, tall, kind)
      g.finish()
      add(kind, parts(group, (q) => q !== 'Fruit' || kind === 'apple'), tall)
      yield
    }
  for (let i = 0; i < 3; i++) {
    const group = new T.Group(), g = grove(group, (seed += 31))
    g.hedge(-1.72, 0, 1.72, 0, 2)
    // The bottom of a laid hedge is as thick as the top.
    g.hedge(-1.6, 0.12, 1.6, 0.12, 0.95)
    g.finish()
    add('hedge', parts(group), 2)
    yield
  }
  for (let i = 0; i < 2; i++) {
    const group = new T.Group(), g = grove(group, (seed += 31))
    for (let k = 0; k < 4; k++) g.patch((k - 1.5) * 0.5, (k % 2) * 0.4 - 0.2, 0.6, 9)
    g.finish()
    add('reeds', parts(group), 0.5)
  }
  const r = rng(518), grey = [0x8f8472, 0x857a68, 0x9a8d78, 0x7c705e]
  for (let i = 0; i < 2; i++) {
    const t = timber()
    for (const x of [-1.6, 0]) t.rod([x, -0.1, 0], [x + 0.03 * (r() - 0.5), 1.22 + 0.08 * r(), 0.03 * (r() - 0.5)], 0.075, 0.066, grey[(r() * 4) | 0])
    for (const y of [0.42, 0.78, 1.1]) t.rod([-1.68, y + 0.05 * (r() - 0.5), 0.05], [1.68, y + 0.05 * (r() - 0.5), 0.05], 0.05, 0.043, grey[(r() * 4) | 0], 5, 0.6)
    add('fence', [{ name: 'Bark', geometry: t.geometry(), casts: true }], 1.25)
  }
  {
    // A gate of five bars, hung at x = -1.5.
    const post = timber(), leafOf = timber()
    for (const x of [-1.62, 1.62]) post.rod([x, -0.1, 0], [x, 1.5, 0], 0.1, 0.09, 0x84786a, 6)
    for (const y of [0.22, 0.44, 0.68, 0.94, 1.22]) leafOf.rod([0, y, 0], [3.02, y, 0], 0.042, 0.038, 0x93866f)
    for (const x of [0.04, 1.5, 2.98]) leafOf.rod([x, 0.14, 0.03], [x, 1.32, 0.03], 0.05, 0.046, 0x8a7d68)
    leafOf.rod([0.06, 0.24, -0.03], [2.94, 1.2, -0.03], 0.04, 0.036, 0x93866f)
    add('posts', [{ name: 'Bark', geometry: post.geometry(), casts: true }], 1.5)
    add('gate', [{ name: 'Bark', geometry: leafOf.geometry(), casts: true }], 1.32)
  }
  {
    const t = timber()
    t.lathe([[0, 1.75, 0x9c8a52], [0.7, 2.05, 0xb39d60], [1.7, 2.2, 0xb8a266], [2.3, 1.95, 0xa8935a], [3.2, 1.05, 0x988552], [3.9, 0.12, 0x8a7848]], 14, r)
    add('stack', [{ name: 'Bark', geometry: t.geometry(), casts: true }], 3.9)
    const p = timber()
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI + r() * 0.3, q = 1.1 + 0.35 * r(), h = 4.3 + 0.8 * r()
      p.rod([cos(a) * q, -0.05, sin(a) * q], [-cos(a) * 0.22, h, -sin(a) * 0.22], 0.045, 0.025, [0x8c7a5c, 0x9a8868, 0x7d6d52][i % 3])
    }
    add('poles', [{ name: 'Bark', geometry: p.geometry(), casts: true }], 4.8)
  }
  yield
  const sheet = yield* pictures(renderer, pieces, measure, { Bark: bark, Fruit: fruit, Leaves: leaf })
  made = { pieces, clock, bark, fruit, leaf, leafShade, ...sheet }
  // The wind blows over all of them at once.
  leaf.onBeforeCompile = keepClock(leaf.onBeforeCompile, clock)
  if (leafShade) leafShade.onBeforeCompile = keepClock(leafShade.onBeforeCompile, clock)
  return made
}
const keepClock = (f, clock) => (s) => {
  f(s)
  s.uniforms.uGroveTime = clock
}

// Draw each piece from the side into one square of a sheet: its colour, and
// on a second sheet which way each part of it faces, so that the sun lights
// the picture as it would the plant.
const wide = 2048, columns = 6, size = 340
function* pictures(renderer, pieces, measure, materials) {
  const list = Object.values(pieces).flat().filter((p) => p.kind !== 'reeds'), high = ceil(list.length / columns) * size
  const options = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true }
  const colour = new T.WebGLRenderTarget(wide, high, options), facing = new T.WebGLRenderTarget(wide, high, options)
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, 0, 0.1, 80)
  const paint = (name, turn) => new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { map: { value: materials[name].map || null }, leaf: { value: name === 'Leaves' ? 1 : 0 }, plain: { value: name === 'Fruit' ? 1 : 0 } },
    vertexShader: `attribute vec3 color; varying vec3 c,n; varying vec2 at; void main(){c=color;n=normal;at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D map; uniform float leaf,plain; varying vec3 c,n; varying vec2 at;
    void main(){
      vec4 t=plain>.5?vec4(1.):texture2D(map,at);
      if(leaf>.5){ if(t.a<.36)discard; t.rgb=min(t.rgb/max(.26,t.a),vec3(1.)); }
      ${turn ? 'vec3 m=normalize(n); gl_FragColor=vec4(m*.5+.5,1.);' : 'gl_FragColor=vec4(sqrt(clamp(c*t.rgb,0.,1.)),1.);'}
    }`,
  })
  const kit = [false, true].map((turn) => ({ Bark: paint('Bark', turn), Fruit: paint('Fruit', turn), Leaves: paint('Leaves', turn) }))
  const before = { target: renderer.getRenderTarget(), clear: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha(), auto: renderer.autoClear, shadow: renderer.shadowMap.autoUpdate }
  const restore = () => {
    renderer.setRenderTarget(before.target)
    renderer.setClearColor(before.clear, before.alpha)
    renderer.autoClear = before.auto
    renderer.shadowMap.autoUpdate = before.shadow
  }
  renderer.autoClear = false
  renderer.shadowMap.autoUpdate = false
  // The empty part of a square takes the colour of leaves, so that no dark
  // line rings a crown in the smaller copies.
  for (const [t, hex] of [[colour, 0x8a8a55], [facing, 0x80c0a0]]) {
    renderer.setRenderTarget(t)
    renderer.setClearColor(new T.Color().setHex(hex, T.LinearSRGBColorSpace), 0)
    renderer.clear()
  }
  list.forEach((p, i) => {
    const b = measure(p.parts), across = 2 * max(-b.min.x, b.max.x) * 1.03, up = b.max.y * 1.03, x = (i % columns) * size, y = ((i / columns) | 0) * size, rim = 4
    p.cell = i
    p.across = across
    p.up = up
    Object.assign(cam, { left: -across / 2, right: across / 2, top: up, bottom: 0 })
    cam.position.set(0, 0, 40)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    p.rect = [(x + rim) / wide, (y + rim) / high, (size - 2 * rim) / wide, (size - 2 * rim) / high]
    for (const k of [0, 1]) {
      scene.clear()
      for (const q of p.parts) scene.add(new T.Mesh(q.geometry, kit[k][q.name]))
      const t = k ? facing : colour
      t.viewport.set(x + rim, y + rim, size - 2 * rim, size - 2 * rim)
      t.scissor.copy(t.viewport)
      t.scissorTest = true
      renderer.setRenderTarget(t)
      renderer.render(scene, cam)
    }
  })
  restore()
  for (const k of kit) for (const m of Object.values(k)) m.dispose()
  for (const t of [colour, facing]) t.texture.anisotropy = 2
  yield
  return { colour, facing, cells: list }
}
