// Draws what growth.js says is there. Near Will each tree and length of hedge
// is the real thing, drawn as copies of a few. Beyond that it is a picture
// that turns to face the lens. Over a few metres the one thins out as the
// other thickens, point by point, so that nothing changes at a stroke.
import * as T from 'three'
import { stock } from './stock.js'
import { growth, span } from './growth.js'
import { beyond } from './lie.js'
import { gaze } from './screen.js'
import { rooted } from '../world/still.js'

const { floor, hypot, max, min, abs, sin, cos, PI, sqrt } = Math

// How far off a plant turns into its picture. Trees in a wood stand close and
// hide each other, so they turn sooner.
const range = { tree: 84, wood: 50, hedge: 62, fence: 70, reeds: 46 }
const fine = 64, broad = 384, reach = 2100, plain = 460

// The change from the plant to its picture takes nine metres, and both are
// drawn for all of it.
const over = 7.5
const dither = 'float grainOf=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));\n'
// Give a material the thinning by distance. `far` is an attribute of each copy.
function ranged(material, key) {
  const m = material.clone(), before = material.onBeforeCompile
  m.name = material.name
  m.onBeforeCompile = (s, r) => {
    before(s, r)
    s.vertexShader = 'attribute float turnsAt; varying float vPast;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvPast=distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz)-turnsAt;')
    s.fragmentShader = 'varying float vPast;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + dither + 'if(vPast+9.*grainOf>9.) discard;')
  }
  m.customProgramCacheKey = () => key
  return m
}

function pictureMaterial(kit) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.name = 'Trees far off'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { looks: { value: kit.colour.texture }, faces: { value: kit.facing.texture } })
    s.vertexShader = `attribute vec4 seat,shape,rect,hue; varying vec2 vAt; varying vec3 vHue,vRight,vTo; varying float vPast,vFlip;\n` + s.vertexShader
      .replace('#include <begin_vertex>', `
        vec2 to=cameraPosition.xz-seat.xz; float away=max(length(to),.001); to/=away;
        vec2 right=vec2(to.y,-to.x);
        vec2 along=right*seat.w;
        // A length of hedge lies along its hedge, and is never quite edge on.
        if(shape.w>-9.){ vec2 run=vec2(sin(shape.w),cos(shape.w)); float k=dot(run,right); along=run*sign(k)*seat.w+right*1.5*(1.-abs(k)); }
        vec3 transformed=seat.xyz+vec3(along.x,0.,along.y)*position.x+vec3(0.,position.y*shape.x,0.);
        vFlip=shape.z; vRight=vec3(right.x,0.,right.y); vTo=vec3(to.x,0.,to.y); vHue=hue.rgb;
        vAt=rect.xy+rect.zw*vec2(.5+position.x*vFlip,position.y);
        vPast=distance(cameraPosition,seat.xyz)-shape.y;`)
    s.fragmentShader = `uniform sampler2D looks,faces; varying vec2 vAt; varying vec3 vHue,vRight,vTo; varying float vPast,vFlip;\n` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + dither + 'if(vPast+9.*grainOf<9.) discard;')
      .replace('#include <color_fragment>', `
        vec4 look=texture2D(looks,vAt);
        look.rgb/=max(look.a,.05);
        vec2 texel=vAt*vec2(textureSize(looks,0));
        float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
        if(look.a*(1.+.2*level)<.42) discard;
        diffuseColor.rgb=look.rgb*look.rgb*vHue;`)
      .replace('#include <normal_fragment_begin>', `
        vec4 turned=texture2D(faces,vAt); vec3 cut=turned.xyz/max(turned.a,.05)*2.-1.;
        vec3 normal=normalize((viewMatrix*vec4(vRight*cut.x*vFlip+vec3(0.,cut.y,0.)+vTo*cut.z,0.)).xyz),nonPerturbedNormal=normal;`)
  }
  m.customProgramCacheKey = () => 'country-pictures-3'
  return m
}

const tree = new T.Color(), white = new T.Color(1, 1, 1)
// Some trees of a kind are further turned than others.
function hue(species, tone, out = tree) {
  const k = 0.86 + 0.26 * ((tone * 7.31) % 1)
  if (species === 'hawthorn') return out.setRGB(k * (1 + 0.16 * tone), k, k * 0.92)
  if (species === 'elm') return out.setRGB(k * (0.94 + 0.3 * tone * tone), k, k * (1 - 0.25 * tone))
  if (species === 'ash') return out.setRGB(k * 0.98, k * 1.03, k * 0.96)
  return out.setRGB(k * (0.96 + 0.3 * tone * tone), k * (1 - 0.06 * tone * tone), k * (0.98 - 0.2 * tone))
}
const lookOf = (list, form) => list[min(list.length - 1, floor(form * list.length))]

export function* plants(scene, renderer, height) {
  const kit = yield* stock(renderer)
  const group = rooted(new T.Group())
  group.name = 'Country plants'
  scene.add(group)
  const { pieces } = kit
  const skins = { Bark: ranged(kit.bark, 'country-bark-1'), Fruit: ranged(kit.fruit, 'country-fruit-1'), Leaves: ranged(kit.leaf, 'country-leaf-1') }

  // One set of copies for each part of each piece. They are filled afresh
  // from whatever stands near when the lens has moved or turned.
  const sets = []
  for (const list of Object.values(pieces))
    for (const p of list) {
      p.sets = p.parts.map((q) => {
        const g = q.geometry, most = 64, mesh = new T.InstancedMesh(g, skins[q.name], most)
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3)
        g.setAttribute('turnsAt', new T.InstancedBufferAttribute(new Float32Array(most), 1))
        mesh.name = 'Country ' + p.kind
        mesh.count = 0
        mesh.visible = false
        mesh.frustumCulled = false
        mesh.castShadow = q.casts && p.kind !== 'reeds'
        mesh.receiveShadow = true
        if (q.name === 'Leaves' && kit.leafShade) mesh.customDepthMaterial = kit.leafShade
        group.add(mesh)
        return mesh
      })
      p.count = 0
      sets.push(p)
    }
  function room(p) {
    for (const mesh of p.sets) {
      const most = mesh.instanceMatrix.count * 2
      for (const [host, key, n] of [[mesh, 'instanceMatrix', 16], [mesh, 'instanceColor', 3], [mesh.geometry.attributes, 'turnsAt', 1]]) {
        const old = host[key], next = new Float32Array(most * n)
        next.set(old.array)
        host[key] = new T.InstancedBufferAttribute(next, n)
      }
      mesh.geometry.attributes.turnsAt = mesh.geometry.attributes.turnsAt
      // The renderer keeps what it made for the old arrays until told.
      mesh.dispose()
      mesh.geometry.dispose()
    }
  }

  // Squares of real plants round Will.
  const near = new Map()
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), at = new T.Vector3(), size = new T.Vector3(), up = new T.Vector3(0, 1, 0), e = new T.Euler()
  function* sow(t) {
    const g = growth(t.x0, t.z0, t.x0 + fine, t.z0 + fine)
    t.grown = g
    yield
    const items = []
    const put = (p, x, y, z, turn, s, sy, tint, far, r, lean = 0) => {
      q4.setFromEuler(e.set(lean, turn, 0))
      m4.compose(at.set(x, y, z), q4, size.set(s, sy, s))
      items.push({ p, x, y, z, r, far, m: m4.toArray(new Float32Array(16)), c: [tint.r, tint.g, tint.b] })
    }
    const dense = g.trees.length > 36
    for (const q of g.trees) {
      const p = lookOf(pieces[q.species], q.form), s = q.h / p.tall
      q.y = height(q.x, q.z)
      put(p, q.x, q.y - 0.05, q.z, q.turn, s, s, hue(q.species, q.tone), dense ? range.wood : range.tree, q.h * 0.62)
    }
    yield
    // A length of hedge or fence lies along the ground.
    const along = (q, p, s, tint, far, r) => {
      const dx = sin(q.turn) * 1.5, dz = cos(q.turn) * 1.5, a = height(q.x - dx, q.z - dz), b = height(q.x + dx, q.z + dz)
      q.y = (a + b) / 2
      e.set(0, q.turn - PI / 2, Math.atan2(b - a, 3))
      q4.setFromEuler(e)
      m4.compose(at.set(q.x, q.y - 0.03, q.z), q4, size.set(1, s, 1))
      items.push({ p, x: q.x, y: q.y, z: q.z, r, far, m: m4.toArray(new Float32Array(16)), c: [tint.r, tint.g, tint.b] })
    }
    for (const q of g.hedges) along(q, lookOf(pieces.hedge, q.form), q.h / 2, hue('hawthorn', q.tone), range.hedge, 2.4)
    yield
    for (const q of g.fences) along(q, lookOf(pieces.fence, q.form), 1, white, range.fence, 2)
    for (const q of g.gates) {
      along(q, pieces.posts[0], 1, white, range.fence, 2)
      // The leaf of the gate, shut or standing open.
      const a = q.turn - PI / 2 + (q.open ? 1.45 : 0), hx = q.x - sin(q.turn) * 1.5, hz = q.z - cos(q.turn) * 1.5
      put(pieces.gate[0], hx, q.y, hz, a, 1, 1, white, range.fence, 3)
    }
    for (const q of g.stacks) {
      q.y = height(q.x, q.z)
      put(pieces[q.poles ? 'poles' : 'stack'][0], q.x, q.y, q.z, q.turn, q.size, q.size, white, range.tree, 4)
    }
    for (const q of g.reeds) put(lookOf(pieces.reeds, q.form), q.x, height(q.x, q.z), q.z, q.turn, 1.5, 2.1, white, range.reeds, 1.2)
    t.items = items
    t.ready = true
  }

  const skin = pictureMaterial(kit)
  const card = new T.InstancedBufferGeometry()
  card.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  card.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  card.setIndex([0, 1, 2, 0, 2, 3])
  const far = new Map()
  function* picture(t) {
    const seat = [], shape = [], rect = [], tints = []
    let low = 1e9, high = -1e9
    const put = (p, x, y, z, s, sy, tint, turns, form, dir = -99) => {
      seat.push(x, y, z, p.across * s)
      shape.push(p.up * sy, turns - over, form * 97 % 1 < 0.5 ? -1 : 1, dir)
      rect.push(...p.rect)
      tints.push(tint.r, tint.g, tint.b, 1)
      low = min(low, y)
      high = max(high, y + p.up * sy)
    }
    // A quarter at a time, and each quarter as the near squares divide it,
    // so that both agree on which trees stand in a wood.
    const part = t.sparse ? broad / 2 : fine
    for (let i = 0; i < broad; i += part)
      for (let j = 0; j < broad; j += part) {
        const x0 = t.x0 + i, z0 = t.z0 + j, g = growth(x0, z0, x0 + part, z0 + part, t.sparse)
        yield
        const dense = !t.sparse && g.trees.length > 36
        for (const q of g.trees) {
          const p = lookOf(pieces[q.species], q.form), s = q.h / p.tall
          put(p, q.x, height(q.x, q.z) - 0.12, q.z, s, s, hue(q.species, q.tone), dense ? range.wood : range.tree, q.form)
        }
        for (const q of g.hedges) put(lookOf(pieces.hedge, q.form), q.x, height(q.x, q.z) - 0.15, q.z, 1, q.h / 2, hue('hawthorn', q.tone), range.hedge, q.form, q.turn)
        for (const q of g.fences) if (!t.sparse) put(lookOf(pieces.fence, q.form), q.x, height(q.x, q.z), q.z, 1, 1, white, range.fence, q.form, q.turn)
        for (const q of g.gates) if (!t.sparse) put(pieces.posts[0], q.x, height(q.x, q.z), q.z, 1, 1, white, range.fence, 0.1, q.turn)
        for (const q of g.stacks) put(pieces[q.poles ? 'poles' : 'stack'][0], q.x, height(q.x, q.z), q.z, q.size, q.size, white, range.tree, 0.1)
        yield
      }
    t.ready = true
    loosen(t)
    t.old?.removeFromParent()
    t.old?.geometry.dispose()
    t.old = null
    if (!seat.length) return
    t.mesh = sheet({ seat, shape, rect, hue: tints }, new T.Box3(new T.Vector3(t.x0 - 9, low - 1, t.z0 - 9), new T.Vector3(t.x0 + broad + 9, high + 1, t.z0 + broad + 9)))
    group.add(t.mesh)
  }
  function sheet(items, box) {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', card.attributes.position)
    g.setAttribute('normal', card.attributes.normal)
    g.setIndex(card.index)
    for (const name in items) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(items[name]), 4))
    g.instanceCount = items.seat.length / 4
    g.boundingBox = box
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, skin)
    mesh.name = 'Trees and hedges far off'
    mesh.matrixAutoUpdate = false
    return mesh
  }
  // Four squares side by side are drawn as one while all of them are far off,
  // and are parted again when one of them changes.
  const fours = new Map()
  function loosen(t) {
    const k = floor(t.x0 / broad / 2) + ',' + floor(t.z0 / broad / 2), four = fours.get(k)
    if (four?.mesh) {
      four.mesh.removeFromParent()
      four.mesh.geometry.dispose()
      for (const q of four.tiles) if (q.mesh || q.old) (q.mesh || q.old).visible = true
    }
    fours.set(k, { due: true, mesh: null, tiles: null })
  }
  function join() {
    for (const [k, four] of fours) {
      if (!four.due) continue
      four.due = false
      const [u, v] = k.split(',').map(Number), all = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => far.get(u * 2 + a + ',' + (v * 2 + b))).filter(Boolean)
      if (!all.length) fours.delete(k)
      if (all.some((t) => !t.ready || !t.sparse)) continue
      const tiles = all.filter((t) => t.mesh)
      if (tiles.length < 2) continue
      const items = {}, box = new T.Box3()
      for (const name of ['seat', 'shape', 'rect', 'hue']) {
        const list = tiles.map((t) => t.mesh.geometry.attributes[name].array), whole = (items[name] = new Float32Array(list.reduce((n, a) => n + a.length, 0)))
        let n = 0
        for (const a of list) { whole.set(a, n); n += a.length }
      }
      for (const t of tiles) {
        box.union(t.mesh.geometry.boundingBox)
        t.mesh.visible = false
      }
      Object.assign(four, { tiles, mesh: sheet(items, box) })
      group.add(four.mesh)
      return
    }
  }

  const gap = (t, s, p) => hypot(max(0, t.x0 - p.x, p.x - t.x0 - s), max(0, t.z0 - p.z, p.z - t.z0 - s))
  let job = null, fresh = true
  function next(p) {
    let best = null, least = 1e9
    const nearest = 112
    for (let i = floor((p.x - nearest) / fine); i <= floor((p.x + nearest) / fine); i++)
      for (let j = floor((p.z - nearest) / fine); j <= floor((p.z + nearest) / fine); j++) {
        const k = i + ',' + j
        if (near.has(k)) continue
        const t = { x0: i * fine, z0: j * fine, k, near: true }, d = gap(t, fine, p)
        if (d < nearest && d < least) { least = d; best = t }
      }
    if (best) {
      near.set(best.k, best)
      return { t: best, it: sow(best) }
    }
    for (let i = floor((p.x - reach) / broad); i <= floor((p.x + reach) / broad); i++)
      for (let j = floor((p.z - reach) / broad); j <= floor((p.z + reach) / broad); j++) {
        const k = i + ',' + j, old = far.get(k), t = old || { x0: i * broad, z0: j * broad, k }, d = gap(t, broad, p)
        if (d > reach || (old && !(old.sparse && old.ready && d < plain))) continue
        if (d < least) { least = d; best = t }
      }
    if (!best) return null
    best.sparse = least > plain + 60
    best.ready = false
    best.old = best.mesh || null
    best.mesh = null
    far.set(best.k, best)
    return { t: best, it: picture(best) }
  }
  let sweep = 0
  function work(p, until) {
    let done = false
    while (performance.now() < until) {
      job ??= next(p)
      if (!job) { join(); done = true; break }
      if (job.it.next().done) {
        if (job.t.near) fresh = true
        job = null
      }
    }
    if (++sweep % 30 === 0) {
      for (const [k, t] of near) if (job?.t !== t && gap(t, fine, p) > 150) { near.delete(k); fresh = true }
      for (const [k, t] of far) if (job?.t !== t && gap(t, broad, p) > reach + 160) {
        loosen(t)
        t.mesh?.removeFromParent()
        t.mesh?.geometry.dispose()
        far.delete(k)
      }
    }
    return done
  }

  // Choose the copies to draw: what may be in the picture, and what may
  // throw a shadow into it.
  const eye = gaze(), { view } = eye, ball = new T.Sphere()
  function regard(cam, t) {
    kit.clock.value = t
    if (!eye.moved(cam, fresh)) return
    fresh = false
    for (const p of sets) p.count = 0
    const { x, y, z } = cam.position
    for (const s of near.values()) {
      if (!s.items || gap(s, fine, cam.position) > 100) continue
      for (const q of s.items) {
        const d = hypot(q.x - x, q.y - y, q.z - z)
        if (d > q.far + 1.5) continue
        // A margin for the turning and the walking until the next choice.
        ball.center.set(q.x, q.y + q.r * 0.7, q.z)
        ball.radius = q.r * 1.15 + 1.4 + d * 0.03
        if (d > 34 && !view.intersectsSphere(ball)) continue
        const p = q.p, n = p.count++
        if (n >= p.sets[0].instanceMatrix.count) room(p)
        for (const mesh of p.sets) {
          mesh.instanceMatrix.array.set(q.m, n * 16)
          mesh.instanceColor.array.set(q.c, n * 3)
          mesh.geometry.attributes.turnsAt.array[n] = q.far - over
        }
      }
    }
    for (const p of sets)
      for (const mesh of p.sets) {
        mesh.count = p.count
        mesh.visible = p.count > 0
        if (!p.count) continue
        for (const [a, n] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3], [mesh.geometry.attributes.turnsAt, 1]]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, p.count * n)
          a.needsUpdate = true
        }
      }
  }

  // The things Will can walk into near a point.
  function each(x, z, r, fn) {
    for (let i = floor((x - r) / fine); i <= floor((x + r) / fine); i++)
      for (let j = floor((z - r) / fine); j <= floor((z + r) / fine); j++) {
        const t = near.get(i + ',' + j)
        if (t?.grown) fn(t.grown)
      }
  }
  return {
    group, work, regard, each,
    all(p) { while (!work(p, performance.now() + 1e6)) continue; fresh = true },
    stats: () => ({ near: near.size, far: far.size, drawn: sets.reduce((n, p) => n + p.count, 0), pictures: [...far.values()].reduce((n, t) => n + (t.mesh?.geometry.instanceCount || 0), 0),
      triangles: sets.reduce((n, p) => n + p.count * p.sets.reduce((k, m) => k + m.geometry.index.count / 3, 0), 0), kinds: Object.fromEntries(Object.entries(pieces).map(([k, l]) => [k, l.map((p) => Math.round(p.sets.reduce((n, m) => n + m.geometry.index.count / 3, 0)))])) }),
  }
}
