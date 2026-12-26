// How a building meets the ground. A wall in a street is never a clean line
// on a flat floor: earth, sweepings and mortar bank against it, stones and
// broken tile lie where they fell, and moss takes the damp side.
//
// A layer of layers.js. It follows the runs of walls.js, on the surveyed
// streets and in the hand-built heart alike, a square of 32 m at a time.
// Every square shares two meshes, the banked earth and the fallen stone, so
// the layer costs two draws wherever Will stands. Nothing here is solid.
import * as T from 'three'
import { stocks, muck, wet, glow } from '../places/craft.js'
import { rng } from '../world/random.js'
import { warm } from '../world/chunks.js'
import { whole, inHeart } from './heart.js'
import { walls } from './walls.js'
import { Pool, sheet, lattice } from './slots.js'

const { abs, cos, floor, hypot, max, min, sin, sqrt, PI } = Math
const side = 32, near = 34, far = 56, slots = 16
const room = 7000, stoneRoom = 7000
// Spots another layer has made where beasts have trodden the ground to mud,
// and how far round.
const muddy = { midden: 2.9, hitch: 1.9, mire: 1.7 }

let earth = null
// The bank: the street's own earth, thinning to nothing at a ragged edge,
// and beyond the edge the shade that a wall throws on the ground.
// foot: how far out from the wall, 0 to 1; how much has gathered; 1 on
// paving, 0 on earth.
function bank() {
  if (earth) return earth
  const m = new T.MeshPhongMaterial({
    map: stocks().earth.map, transparent: true, depthWrite: false, specular: 0x1c1814, shininess: 12,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
  m.name = 'Earth at the foot of walls'
  m.userData.persistent = true
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: stocks().noise }, waterFilm: wet, glow })
    s.vertexShader = 'attribute vec3 foot; varying vec3 vFoot; varying vec2 vLand;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoot=foot; vLand=(modelMatrix*vec4(position,1.)).xz;')
    s.fragmentShader = 'uniform sampler2D powder; uniform float waterFilm,glow; varying vec3 vFoot; varying vec2 vLand;\n' + muck +
      s.fragmentShader
        .replace('#include <map_fragment>', `
        vec2 p=vLand;
        float blot=hum(powder,p*.31+.2),fine=hum(powder,p*1.27+.6),grit=texture2D(powder,p*.5).r;
        float out_=vFoot.x*(1.35-.6*vFoot.y)+.17*blot+.1*fine;
        float body=1.-smoothstep(.5,.72,out_);
        vec3 dun=vec3(.38,.273,.17)*(.3+1.0*grit)*texture2D(map,p*.34).rgb;
        vec3 soil=gravel(p,dun*1.05,powder);
        // Nearest the wall it stays dark and damp, and moss takes hold.
        float damp=1.-smoothstep(.0,.42,vFoot.x+.1*blot);
        soil*=1.-.45*damp;
        soil=mix(soil,vec3(.075,.095,.034)*(.8+.5*fine),.6*damp*smoothstep(.0,.35,blot+.25*fine));
        // On paving it is grit and sweepings more than earth.
        soil=mix(soil,soil*vec3(1.02,1.03,1.08),max(vFoot.z,0.));
        // Rain stands in a hollow, and shows the sky along the ground.
        float sunk=max(-vFoot.z,0.);
        float pit=sunk+.34*blot+.2*fine+.1*(grit-.5);
        float still=smoothstep(.74,.86,pit);
        soil*=1.-.5*smoothstep(.25,.78,pit);
        float low=1.-abs(dot(normalize(vViewPosition),mat3(viewMatrix)*vec3(0.,1.,0.)));
        soil=mix(soil,mix(vec3(.062,.05,.036),vec3(.24,.26,.27)*(1.-.84*glow),.05+.5*low*low*low),.8*still);
        float shade=.5*(1.-smoothstep(.0,1.,vFoot.x))*(1.-smoothstep(.0,1.,vFoot.x));
        float cover=max(body,shade);
        diffuseColor.rgb=mix(vec3(.05,.04,.03),soil*(1.-.3*waterFilm),body/max(cover,.001));
        diffuseColor.a=cover;
        if(cover<.012)discard;`)
        .replace('#include <normal_fragment_maps>', `
        vec2 lump=vec2(hum(powder,p*1.9+.11)-hum(powder,p*1.9+.13),grit-.5)*body*(1.-still);
        normal=normalize(normal+mat3(viewMatrix)*vec3(.34*lump.x,0.,.4*lump.y));`)
  }
  m.customProgramCacheKey = () => 'wall-foot-3'
  return (earth = m)
}

export function footings(context) {
  const { district, height, paved, heart, spots } = whole(context)
  const { plan, bank: borough } = context
  const faces = walls(context)
  const drift = lattice(borough ? 47 : 1561)
  const earthLayout = [['position', 3], ['normal', 3], ['uv', 2], ['foot', 3]]
  const stoneLayout = [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]
  const pools = {
    earth: new Pool('Earth at wall feet', bank(), room, earthLayout, slots, -0.6),
    stone: new Pool('Stones at wall feet', stocks().base, stoneRoom, stoneLayout, slots),
  }
  const group = new T.Group()
  group.name = 'Wall feet'
  for (const p of Object.values(pools)) group.add(p.mesh)
  warm(group, bank())
  district.add(group)
  const squares = new Map()
  const colour = new T.Color()
  let built = !heart

  // The visible ground, as undergrowth.js has it, and what it is there.
  function lie(x, z) {
    if (borough) return [height(x, z) + 0.02, 0.4]
    if (heart && inHeart(x, z)) {
      const f = heart.footing(x, z)
      return [height(x, z) + 0.015, f === 'stone' ? 1 : 0]
    }
    const name = plan.street(x, z, 0.4)
    if (!name) return [height(x, z) - 0.06, 0]
    const road = plan.roads.find((r) => r.name === name)
    return [height(x, z) + 0.05, road && paved(road) ? 1 : 0.3]
  }

  function* build(c) {
    const r = rng((c.k * 1597334677 + 11) >>> 0)
    const x0 = c.x - side / 2, z0 = c.z - side / 2
    const inSquare = (x, z) => x >= x0 && x < x0 + side && z >= z0 && z < z0 + side
    const soil = sheet(earthLayout), rock = sheet(stoneLayout)
    let n = 0
    for (const run of faces.runs(x0, x0 + side, z0, z0 + side)) {
      if (!run) {
        yield
        continue
      }
      skirt(run)
      if (++n % 6 === 0) yield
    }
    for (const s of spots) if (muddy[s.kind] && inSquare(s.x, s.z)) mire(s, muddy[s.kind] * (s.size ?? 1))
    c.data = { earth: soil.finish(), stone: rock.finish() }

    // Ground poached by hooves and trotters: the same earth, darkest in the
    // middle, wearing out to nothing all round. A third value below nought is
    // a hollow, with water standing where it is deepest.
    function mire({ x, z }, wide) {
      const n = 20, rings = [[0, 0.02], [0.35, 0.22], [0.7, 0.5], [1, 1]]
      const rows = rings.map(([k, foot]) => Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * PI, w = wide * k * (0.85 + 0.35 * drift(x + cos(a) * wide, z + sin(a) * wide, 1.3))
        const X = x + cos(a) * w, Z = z + sin(a) * w, [g] = lie(X, Z)
        return soil.vertex({ position: [X, g + 0.01, Z], normal: [0, 1, 0], uv: [X / 2.4, Z / 2.4], foot: [foot, 0.9, k - 1] })
      }))
      for (let j = 1; j < rows.length; j++)
        for (let i = 0; i < n; i++) {
          const a = rows[j - 1][i], b = rows[j - 1][(i + 1) % n], d = rows[j][i], e = rows[j][(i + 1) % n]
          soil.data.index.push(a, b, d, b, e, d)
        }
    }
    function skirt({ at, nx, nz, tx, tz, from, to, q }) {
      const house = !!(q.lot && !q.lot.kind) || !!q.house
      const rows = []
      const add = (x, z, dx, dz, reach, k = 1) => {
        const [g, stone] = lie(x + dx * 0.3, z + dz * 0.3)
        // Drifts a few paces long: here a hand deep, there almost bare.
        const heap = max(0.12, min(1, 0.15 + 1.1 * drift(x, z, 2.7) - 0.25 * stone + 0.35 * (drift(x, z, 0.9) - 0.5)))
        const out = (0.34 + 0.75 * heap) * (stone > 0.5 ? 0.78 : 1.15) * reach
        const deep = (0.02 + 0.13 * heap * heap) * (house ? 0.85 : 1.15) * k
        const row = []
        for (const [t, y] of [[-0.05, 1], [0.16, 0.8], [0.42, 0.3], [1, 0]]) {
          const X = x + dx * out * t, Z = z + dz * out * t
          const w = t < 0.5 ? g : height(X, Z) - height(x + dx * 0.3, z + dz * 0.3) + g
          row.push(soil.vertex({
            position: [X, w + 0.006 + deep * y, Z],
            normal: up(dx, dz, deep / out),
            uv: [X / 2.4, Z / 2.4],
            foot: [max(0, t), heap, stone],
          }))
        }
        rows.push(row)
      }
      if (soil.data.count > room - 4 * (at.length + 4)) return
      const mine = at.filter((p) => inSquare(p.x, p.z) || at.some((o) => inSquare(o.x, o.z) && hypot(o.x - p.x, o.z - p.z) < 0.55))
      if (mine.length < 2) return
      const first = mine[0] === at[0], last = mine.at(-1) === at.at(-1)
      // Round a corner of the building the bank turns with it, each face
      // carrying it half way.
      if (first) {
        if (from) {
          add(at[0].x, at[0].z, (nx - tx) * 0.7071, (nz - tz) * 0.7071, 1)
        }
      }
      mine.forEach((p, i) => {
        const end = (first && !from && i === 0) || (last && !to && i === mine.length - 1)
        add(p.x, p.z, nx, nz, end ? 0.55 : 1, end ? 0.3 : 1)
      })
      if (last && to) add(at.at(-1).x, at.at(-1).z, (nx + tx) * 0.7071, (nz + tz) * 0.7071, 1)
      for (let i = 1; i < rows.length; i++)
        for (let j = 0; j < 3; j++) {
          const a = rows[i - 1][j], b = rows[i][j], d = rows[i - 1][j + 1], e = rows[i][j + 1]
          soil.data.index.push(a, d, b, b, d, e)
        }
      // What has fallen or been kicked there: stones of the wall itself by
      // the churches, cobbles and broken tile by the houses.
      for (const p of mine) {
        if (!inSquare(p.x, p.z)) continue
        const heap = drift(p.x, p.z, 2.7)
        for (let k = floor((heap - 0.2) * 3.1 + r()); k > 0; k--) {
          const s = (r() - 0.5) * 0.5, out = 0.04 + 0.5 * r() * r()
          const x = p.x + tx * s + nx * out, z = p.z + tz * s + nz * out
          const [g, stone] = lie(p.x + nx * 0.3, p.z + nz * 0.3)
          const big = house ? 0.022 + 0.05 * r() ** 2 : 0.03 + 0.11 * r() ** 3
          const y = g + max(0, 0.05 * heap * (1 - out * 2)) - big * 0.25
          if (house && r() < 0.3) shard(x, y + 0.012, z, 0.05 + 0.05 * r())
          else pebble(x, y, z, big, house ? (stone ? 0x857d70 : 0x786a57) : r() < 0.6 ? 0xb3a68c : 0x8f8570)
        }
      }
    }
    function up(dx, dz, slope) {
      const l = sqrt(1 + slope * slope)
      return [(dx * slope) / l, 1 / l, (dz * slope) / l]
    }
    // A stone: eight corners knocked out of true, half sunk.
    function pebble(x, y, z, s, c) {
      if (rock.data.count > stoneRoom - 30) return
      const turn = r() * PI, sx = s * (0.8 + 0.7 * r()), sz = s * (0.7 + 0.4 * r()), h = s * (0.7 + 0.5 * r())
      const top = r() * 0.25 + 0.45, shade = 0.75 + 0.35 * r()
      const ring = (k, y) => Array.from({ length: 5 }, (_, i) => {
        const a = turn + (i / 5) * 2 * PI + (r() - 0.5) * 0.5, w = k * (0.85 + 0.3 * r())
        return [x + cos(a) * sx * w, y, z + sin(a) * sz * w]
      })
      solid([ring(1, y), ring(0.96, y + h * 0.55), ring(top, y + h)], c, shade)
    }
    // A broken tile lying flat.
    function shard(x, y, z, s) {
      if (rock.data.count > stoneRoom - 30) return
      const turn = r() * PI, c = r() < 0.75 ? 0x9a5638 : 0x7a4a38
      const low = [], high = []
      for (let i = 0; i < 4; i++) {
        const a = turn + (i / 4) * 2 * PI + (r() - 0.5) * 0.9, w = s * (0.6 + 0.6 * r())
        low.push([x + cos(a) * w, y - 0.014, z + sin(a) * w])
        high.push([x + cos(a) * w, y + 0.006 * r(), z + sin(a) * w])
      }
      solid([low, high], c, 0.85 + 0.3 * r())
    }
    // Rings of corners from the bottom up, closed on top, flat shaded.
    function solid(rings, c, shade) {
      colour.set(c).multiplyScalar(shade)
      const face = (...points) => {
        const [a, b, d] = points
        const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i])
        let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]
        const l = hypot(nx, ny, nz) || 1
        const ids = points.map((p) => rock.vertex({
          position: p, normal: [nx / l, ny / l, nz / l], color: [colour.r, colour.g, colour.b], uv: [p[0], p[2]],
        }))
        for (let i = 2; i < ids.length; i++) rock.data.index.push(ids[0], ids[i - 1], ids[i])
      }
      const n = rings[0].length
      for (let k = 1; k < rings.length; k++)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          face(rings[k - 1][j], rings[k - 1][i], rings[k][i], rings[k][j])
        }
      face(...rings.at(-1).slice().reverse())
    }
  }

  const reach = (c, p) => hypot(max(0, abs(p.x - c.x) - side / 2), max(0, abs(p.z - c.z) - side / 2))
  function show(c) {
    c.slots = {}
    for (const [key, pool] of Object.entries(pools)) c.slots[key] = pool.put(c.data[key])
    c.data = c.job = null
    c.shown = true
  }
  function retire(c) {
    if (c.slots) for (const [key, pool] of Object.entries(pools)) pool.drop(c.slots[key])
    squares.delete(c.k)
  }
  return {
    name: 'footings',
    settle() {
      faces.refresh()
      built = true
    },
    update(p, instant) {
      if (!built) return
      const i = floor(p.x / side), j = floor(p.z / side)
      let next = null, best = Infinity
      for (let u = -2; u <= 2; u++)
        for (let v = -2; v <= 2; v++) {
          const k = (i + u) * 4096 + j + v
          let c = squares.get(k)
          if (!c) {
            c = { k, x: (i + u + 0.5) * side, z: (j + v + 0.5) * side }
            if (reach(c, p) > near) continue
            squares.set(k, c)
            c.job = build(c)
          }
          if (instant) {
            while (c.job && !c.job.next().done) continue
            if (c.job) show(c)
          } else if (c.job && reach(c, p) < best) {
            best = reach(c, p)
            next = c
          }
        }
      for (const c of [...squares.values()]) if (reach(c, p) > far) retire(c)
      if (!next?.job) return
      const until = performance.now() + 1.2
      while (performance.now() < until)
        if (next.job.next().done) {
          show(next)
          break
        }
    },
    dispose() {
      for (const c of [...squares.values()]) retire(c)
      for (const p of Object.values(pools)) p.dispose()
      group.removeFromParent()
    },
  }
}
