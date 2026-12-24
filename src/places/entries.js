import * as T from 'three'
import { Frame, stocks } from './craft.js'
import { makeLeaf, strikeLeaf, stepLeaf } from './leaf.js'
import { lamplight } from './hearth.js'
import { furnishStreet } from './interiors.js'
import { groundStairs, chamber } from './chambers.js'
import { streetLight } from '../houses/light.js'
import { S } from '../settings.js'
import { windowLight, waver } from './effects.js'
import { address, access, strikes } from './thresholds.js'
import { shell, fitted, tallIn } from './shell.js'
import { plotPoint, spatialCells } from '../world/cells.js'
import { save } from '../world/save.js'
import { broad } from '../game/prompt.js'
import { standing, clock } from '../world/clock.js'
import { prune } from '../things/labels.js'
import { streetSound } from '../sound.js'
import { stir } from '../london/stir.js'
import { blocked } from '../world/solids.js'
import { frame, toLocal, toWorld } from '../world/thames.js'

const { sin, cos, abs, min, max, ceil, PI } = Math
const latches = save.section('broken-doors')
const hour = () => clock.held == null ? clock.hour() : standing[clock.held]
const identity = (x, z) => [x, z]
const hinge = -0.09

// A small boarded roof above a casement. The lip the hands can catch
// is measured from the same points as the boards and their brackets.
function pentice(b, q) {
  const { awningWidth: w, windowX: x, lip, top } = q
  const n = Math.ceil(w / 0.23)
  const canvas = q.shop && ['cloth', 'mercer', 'weaver'].includes(q.trade)
  const boards = [0xa96e42, 0x946848, 0x97523b, 0x805d42][q.seed & 3]
  b.local(x, top, 0, 0, () => {
    for (let j = 0; j < n; j++) {
      const u = w * (j / n - 0.5), v = u + w / n - 0.004
      const color = canvas ? (j % 3 ? q.stain : 0xffdda0) : j % 3 ? boards : 0x92613e
      if (canvas) b.wall([u, lip], [v, lip], -0.155, 0, color, 'cloth')
      const rise = q.balcony ? 0 : .24
      b.face([u, rise, 0.03], [v, rise, 0.03], [v, 0, lip], [u, 0, lip],
        color, canvas ? 'cloth' : 'wood', [0.13, 0.88])
    }
    b.box(0, -0.046, lip - 0.032, w + 0.05, 0.098, 0.096, 0x573522, null, 'wood')
    b.box(0, -0.016, lip + 0.02, w + 0.08, 0.019, 0.029, 0xc49759, null, 'wood')
    for (const s of [-1, 1]) {
      const at = s * (w / 2 - 0.09)
      if (q.balcony) {
        // Keep the central lip free for a handhold and a drop to the street.
        const oak = (x,y,z,w,h,d,c) => b.box(x,y,z,w,h,d,c,null,'wood')
        for (const z of [lip-.08,lip-.48,lip-.88]) {
          oak(at,.336,z,.093,.72,.093,0x744120)
          oak(at,.74,z,.127,.068,.127,0xc08c54)
        }
        oak(at,.699,lip-.59,.102,.063,1.15,0xa57444)
        oak(at,.374,lip-.59,.074,.052,1.15,0x684327)
        oak(at-.17*s,.699,lip-.08,.434,.064,.086,0xa57444)
        oak(at-.325*s,.34,lip-.08,.08,.72,.08,0x76412d)
      }
      b.beam([at, q.balcony ? -.045 : .18, 0], [at, -0.054, lip], 0.075, 0.091, 0x583222)
      b.beam([at, -0.48, 0], [at, -0.029, lip * 0.77], 0.053, 0.063, 0x6e452c)
    }
  })
}

function release(group) {
  group.removeFromParent()
  const keep = new Set(Object.values(stocks()))
  const own = new Set()
  group.traverse((o) => {
    if (o.geometry) own.add(o.geometry)
    if (o.isInstancedMesh) own.add(o)
    if (o.material && !keep.has(o.material)) {
      own.add(o.material)
      if (o.material.map && !o.material.map.userData.persistent) own.add(o.material.map)
    }
  })
  for (const item of own) item.dispose()
}

// Each district has one register. In Bankside the boxes and street mesh
// use lane coordinates, while movement, views and handholds use the world.
//
// The houses of the wider city (london/city.js) are in the same register.
// Each stands at its own street's angle, so it keeps its walls and furniture
// in its own axes and answers for them when the survey asks (`clear`, `seen`).
// Its shop shutter is part of the front, and it has no ledge to climb.
export function streetEntries(root, blocks, id, seed, rooms = []) {
  const bank = id === 'bank'
  const world = bank ? toWorld : identity, local = bank ? toLocal : identity
  const lift = bank ? frame.y : 0
  const sub = bank ? 'bank' : id + '-' + seed
  const broken = new Set(latches.read(sub) || [])
  const lots = [], decks = [], active = new Set()
  // The houses of the wider city, and those with a step at the door.
  const survey = [], steps = new Map()
  // Movement and camera collision query these boxes several times per
  // frame. Keep those lookups local even along the full Cheapside walk.
  const below = []
  const cells = new Map()
  const cell = (v) => Math.floor(v / 9)
  const key = (x, z) => x * 65536 + z
  const neighbours = (x, z) => cells.get(key(cell(x), cell(z)))
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  let last, screens, here, fixed, lastHour, upper
  const panel = new T.Object3D()
  const tone = new T.Color()
  const district = spatialCells(), viewCells = district.viewer()
  const eaves = new Set()
  function awnings(tile) {
    const group = new T.Group(), b = new Frame(group)
    for (const q of tile.items) if (!q.coveredWindow)
      b.local(q.x, q.baseY, q.z, q.a, () => pentice(b, q))
    b.complete()
    tile.roof = group
    group.name = 'Window ledges'
    root.add(group)
    eaves.add(tile)
    if (shared) lend(tile)
  }
  function removeAwnings(tile) {
    release(tile.roof)
    tile.roof = null
    eaves.delete(tile)
    if (shared) reclaim(tile)
  }
  function register(o) {
    const q = address(o)
    const { x, z, a, y = 0, width: w, depth: d, doorX: u, doorWidth: span, plot } = q
    const c = plot ? cos(a) : Math.round(cos(a)), s = plot ? sin(a) : Math.round(sin(a))
    q.id = o.previousId ?? id + '.' + o.seed + '.' + Math.round(x * 100) + '.' + Math.round(z * 100)
    q.index = plot ? -1 : lots.length
    q.screen = plot ? null : q.index
    q.broken = broken.has(q.id)
    q.floor = 0.021
    q.baseY = y
    q.street = true
    q.ceiling = y + 2.59
    q.project = (i, k) => [x + i * c + k * s, z - i * s + k * c]
    q.at = (i, k) => world(...q.project(i, k))
    q.rel = (X, Z) => ({ x: (X - x) * c - (Z - z) * s, z: (Z - z) * c + (X - x) * s })
    q.viewAt = ([i, j, k]) => {
      const [X, Z] = q.at(i, k)
      return [X, j + y + lift, Z]
    }
    q.yaw = -a - (bank ? frame.turn : 0)
    q.box = plot ? (i, k, W, D, high = true) => ({ x: i - W / 2, X: i + W / 2, z: k - D / 2, Z: k + D / 2, high }) : (i, k, W, D, high = true) => {
      const [X, Z] = q.project(i, k)
      const rx = (c ? W : D) / 2, rz = (c ? D : W) / 2
      return { x: X - rx, X: X + rx, z: Z - rz, Z: Z + rz, high }
    }
    const left = u - span / 2, right = u + span / 2
    q.closed = q.box(u, hinge, span, 0.125)
    // Swing towards the nearest side wall so the open door leaves a path
    // from the threshold into the middle of even the narrowest shop.
    q.hand = u > 0 ? -1 : 1
    q.hingeX = u - q.hand * span / 2
    q.swung = q.box(q.hingeX + q.hand * 0.016, hinge - span / 2, 0.08, span)
    q.parts = [
      q.box((left - w / 2) / 2, 0, w / 2 + left, 0.31),
      q.box((right + w / 2) / 2, 0, w / 2 - right, 0.31),
      q.box(0, -d + 0.1, w, 0.22),
      ...[-1, 1].map((sign) => q.box(sign * (w / 2 - 0.1), -d / 2, 0.22, d)),
      q.closed,
    ]
    if (q.yardX != null) {
      const v = q.yardX
      const far = v + .56, near = v - .56
      q.parts.push(q.box((near-w/2)/2,.11-d,w/2+near,.25),
        q.box((far+w/2)/2,.11-d,w/2-far,.25))
      q.backShut = q.parts[2] = q.box(v,.1-d,1.12,.117)
      q.backOpen = q.box(far,.64-d,.08,1.14)
    }
    if (q.shop) q.parts.push(q.box(q.windowX, 0.02, w - span - 0.95, 1.04, false))
    const shell = plot ? around(q, -d - 0.1, 0.6) : q.box(0, -d / 2 + 0.24, w, d + 0.66)
    if (plot) own(q)
    else {
      // Keep the map and route graph at one footprint per address. At
      // close range the same box yields walls, the current leaf and fittings.
      Object.defineProperty(shell, 'parts', { value: q.parts })
      blocks.push(shell, { ...q.box(u, 0, span, 0.28, 'lintel'), bottom: y + q.doorHeight - 0.06 })
    }
    const file = (map, box, margin) => {
      for (let i = cell(box.x - margin); i <= cell(box.X + margin); i++) {
        for (let j = cell(box.z - margin); j <= cell(box.Z + margin); j++) {
          const k = key(i, j)
          if (!map.has(k)) map.set(k, [])
          map.get(k).push(q)
        }
      }
    }
    file(cells, shell, 1)
    if (q.rise > 0.03) file(steps, around(q, 0, 1.2), 0)
    q.sight = new T.Box3().setFromPoints([-1, 1].map((side) =>
      new T.Vector3(...q.viewAt([u + side * (span / 2 + 0.15), side < 0 ? 0 : q.doorHeight, side * 0.27]))))
    q.wallCount = q.parts.length
    q.has = (X, Z, reach = -0.03) => {
      if (abs(X - x) > d + w || abs(Z - z) > d + w) return false
      const k = (Z - z) * c + (X - x) * s
      return k < reach && k > -d && abs((X - x) * c - (Z - z) * s) < w / 2
    }
    const ready = ['open', 'broken'].includes(access(q, hour()))
    q.swing = ready ? 1 : 0
    if (ready) q.parts[5] = q.swung
    if (plot) {
      survey.push(q)
      q.coveredWindow = true
      district.at(...plotPoint(id, x, z)).items.push(q)
      return
    }
    lots.push(q)
    // The outer edge projects beyond the jetty so Will can stand on
    // the roof and lower himself by hand in front of the window.
    const built = o.coveredWindow
    q.awningWidth ||= min(3.24, w * 0.48)
    q.lip = built ? 1.24 : bank && !['inn', 'house'].includes(q.trade) ? 1.76 : 1.38
    q.top = built ? 2.42 : 2.48
    q.balcony = !built && q.architecture?.floors.length && q.awningWidth>1.94 &&
      ['house','inn','goldsmith'].includes(q.trade) && ((q.seed>>>6)%3===0)
    district.at(...plotPoint(id, x, z)).items.push(q)
    const [X, Z] = q.at(q.windowX, q.lip - 0.378)
    const sideways = bank ? c : s
    decks.push({
      x: X, z: Z, w: sideways ? 0.756 : q.awningWidth, d: sideways ? q.awningWidth : 0.756,
      top: q.top, name: 'window ledge', overhead: true, address: q.index,
      nx: Math.round(sin(q.yaw)), nz: Math.round(-cos(q.yaw)),
    })
  }

  // The square to the axes that holds a house at an angle, between two
  // depths measured from its front.
  function around(q, back, front) {
    const w = q.width / 2, box = { x: Infinity, X: -Infinity, z: Infinity, Z: -Infinity }
    for (const i of [-w, w]) for (const k of [back, front]) {
      const [x, z] = q.project(i, k)
      box.x = min(box.x, x)
      box.X = max(box.X, x)
      box.z = min(box.z, z)
      box.Z = max(box.Z, z)
    }
    return box
  }
  // What a house at an angle tells the survey (london/plots.js) about a
  // point inside its footprint. It is solid until its room is furnished.
  function own(q) {
    const lintel = q.baseY + lift + q.doorHeight - 0.06
    q.clear = (X, Z, r) => {
      if (!q.room) return false
      const at = q.rel(...local(X, Z))
      return !blocked(q.parts, at.x, at.z, r)
    }
    q.seen = (X, Y, Z, r) => {
      if (!q.room) return false
      const { x, z } = q.rel(...local(X, Z))
      if (Y > lintel && abs(z) < 0.14 + r) return false
      return !q.parts.some(b => b.high && x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r)
    }
    q.plot.house = q
    // Its axes in the world, so its light can be stored square to the room.
    const [X, Z] = q.at(0, 0)
    q.lens = [X, Z, cos(q.yaw), -sin(q.yaw)]
  }
  // A step or two at a door on the hill, for the feet that use it.
  function step(X, Z) {
    if (!steps.size) return null
    const [x, z] = local(X, Z)
    for (const q of steps.get(key(cell(x), cell(z))) || []) {
      const at = q.rel(x, z), n = ceil(q.rise / 0.19)
      if (abs(at.x - q.doorX) > q.doorWidth / 2 + 0.2 || at.z < -0.03 || at.z > n * 0.3) continue
      return q.baseY + lift - q.rise * ceil(at.z / 0.3) / (n + 1)
    }
    return null
  }
  // Far doorways need no screen, so the houses of the wider city share a few
  // hundred between them as Will goes about.
  const spare = 512
  let shared, free
  function lend(tile) {
    for (const q of tile.items) if (q.plot && q.screen == null && free.length) {
      q.screen = free.pop()
      shared.setColorAt(q.screen, tone.setHex(q.stain).multiplyScalar(0.62))
      cover(q, !q.room)
    }
    if (shared.instanceColor) shared.instanceColor.needsUpdate = true
  }
  function reclaim(tile) {
    for (const q of tile.items) if (q.plot && q.screen != null) {
      cover(q, false)
      free.push(q.screen)
      q.screen = null
      q.covered = undefined
    }
  }
  function cover(q, on) {
    if (q.covered === on || q.screen == null) return
    q.covered = on
    panel.position.set(q.x, q.baseY + 1.1, q.z)
    panel.rotation.y = q.a
    panel.translateX(q.doorX)
    panel.translateZ(-0.26)
    if (on) panel.scale.set(q.doorWidth + 0.38, 2.37, 0.04)
    else panel.scale.setScalar(0)
    panel.updateMatrix()
    const mesh = q.plot ? shared : screens
    mesh.setMatrixAt(q.screen, panel.matrix)
    mesh.instanceMatrix.needsUpdate = true
  }
  function finish() {
    if (survey.length) {
      shared = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), spare)
      shared.name = 'Doorways of the wider city'
      // They move about with Will, so no one sphere holds them.
      shared.frustumCulled = false
      free = Array.from({ length: spare }, (_, i) => i)
      panel.scale.setScalar(0)
      panel.updateMatrix()
      for (const i of free) shared.setMatrixAt(i, panel.matrix)
      root.add(shared)
    }
    if (!lots.length) return
    screens = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ color: 0x351e13 }), lots.length)
    screens.name = 'Distant doorways'
    lots.forEach((q) => cover(q, true))
    root.add(screens)
  }
  function leaf(q) {
    if (q.leaf) release(q.leaf)
    q.leaf = makeLeaf(q)
    const [x, z] = q.project(q.hingeX, hinge)
    q.leaf.scale.x = q.hand
    q.leaf.position.set(x, q.baseY, z)
    q.leaf.rotation.y = q.a + q.hand * PI / 2 * q.swing
    root.add(q.leaf)
    if (q.yardX != null && !q.back) {
      q.back = makeLeaf({ seed:q.seed+3, doorWidth:1.12, doorHeight:2.16, stain:q.stain })
      const [X,Z] = q.project(q.yardX+.56,.1-q.depth)
      q.back.position.set(X,q.baseY,Z)
      root.add(q.back)
    }
    active.add(q)
  }
  function furnish(q) {
    if (q.room) return
    const group = q.room = new T.Group()
    group.name = q.name
    group.userData.owner = q.id
    q.lamps = []
    q.sky = new T.Vector3(...q.viewAt([q.windowX, 1.78, -0.52]))
    root.add(group)
    const b = new Frame(group), solids = []
    b.boards = []
    const transform = ([i, j, k]) => {
      const [x, z] = q.project(i, k)
      return [x, q.baseY + j, z]
    }
    const options = {
      ...q,
      objectsRoot: root,
      onBankside: bank,
      fittings: solids,
      material: (name, m) => b.material(name, m),
      block(i, k, w, d, high = false) {
        solids.push([i, k, w, d, high])
        q.parts.push(q.box(i, k, w, d, high))
      },
      lamp(i, j, k, power, kind) {
        q.lamps.push({ pos: new T.Vector3(...q.viewAt([i, j, k])), local: transform([i,j,k]), power, kind })
      },
    }
    b.local(q.x, q.baseY, q.z, q.a, () => {
      const item = furnishStreet(b, options)
      groundStairs(b,q,options)
      const people = item.seller ? [item.seller] : item.seats || []
      q.people = people.map(([x, z, a], i) => ({
        counter: item.seller && q.box(x, z, 0.41, 0.37, false),
        position: q.viewAt([x, q.floor, z]), angle: a - q.yaw,
        slot: ((q.seed >>> 0) + i * 3) % 8,
      }))
      q.item = { ...item, name: q.name, view: q.viewAt(item.view), focus: q.viewAt(item.focus) }
    })
    b.complete()
    const light = lamplight(q.lamps)
    if (light) group.add(light)
    q.solids = solids
    windowLight(group, q, transform, solids, 0.83)
    cover(q, false)
  }
  function clear(q) {
    if (q.leaf) release(q.leaf)
    q.leaf = null
    if (q.back) release(q.back)
    q.back = null
    if (q.room) {
      for (const room of q.chambers?.values() || []) {
        room.field?.map.dispose()
        release(room.room)
      }
      q.chambers = q.storeys = null
      q.field?.map.dispose()
      q.field = q.solids = null
      release(q.room)
      q.parts.length = q.wallCount
      q.room = q.item = q.people = q.lamps = null
      q.occupied = false
      cover(q, true)
    }
    active.delete(q)
  }
  function sleep() {
    activate(null)
    here = fixed = last = null
    for (const q of active) clear(q)
    for (const tile of eaves) removeAwnings(tile)
    prune()
  }
  function update(t, p) {
    const [x, z] = local(p.x, p.z)
    // The named shops and Will's upstairs room have no moving shop
    // front. Keep them on the same light budget as a streamed address.
    fixed = rooms.find(q => q.lighting && q.has(x, z))?.lighting
    if (!lots.length && !survey.length) return
    const dt = last == null ? 0 : min(0.1, t - last)
    last = t
    const h = hour()
    here = roomAt(x, z)
    let dropped = false
    // Doors out of sight still lock at closing time. Only their clock
    // boundaries require a pass through the entire address book.
    if (Math.floor(h) !== lastHour) {
      lastHour = Math.floor(h)
      for (const list of [lots, survey]) for (const q of list) if (h < q.opens || h >= q.closes) q.unlatched = false
    }
    for (const q of active) {
      if ((x - q.x) ** 2 + (z - q.z) ** 2 <= 28 ** 2) continue
      clear(q)
      dropped = true
    }
    const [n, e] = plotPoint(id, x, z)
    // The collision model stays in the address book even when the
    // awning, door leaf and furnished rooms have left the scene.
    for (const tile of eaves) {
      const d = district.distance2(tile, n, e)
      tile.roof.visible = d < 81 ** 2
      if (d < 103 ** 2) continue
      removeAwnings(tile)
    }
    for (const tile of viewCells(n, e, 81)) {
      const d = district.distance2(tile, n, e)
      if (!tile.roof && d < 81 ** 2) awnings(tile)
      if (d > 28 ** 2) continue
      for (const q of tile.items) {
        const dist = (x - q.x) ** 2 + (z - q.z) ** 2
        if (dist <= (q.leaf ? 28 : 23) ** 2) updateDoor(q, x, z, dist, h, dt)
      }
    }
    if (dropped) prune()
  }
  function updateDoor(q, x, z, dist, h, dt) {
    const inside = q === here
    const at = q.rel(x, z)
    const back = q.yardX != null && abs(at.z+q.depth) < .67 && abs(at.x-q.yardX) < .91
    const near = back || (abs(at.x - q.doorX) < q.doorWidth / 2 + 0.35 && abs(at.z) < 0.61)
    // Never close across a body, including a saved walk resumed indoors.
    if (!inside && !near) q.exiting = false
    const staffed = h >= q.opens && h < q.closes
    if (!staffed) q.unlatched = false
    const current = access(q, h)
    const open = current === 'broken' || current === 'open' || q.exiting || (q.swing > 0.5 && (inside || near))
    const step = dt * (q.broken ? 6.9 : 2.72)
    q.swing = !q.leaf ? +open : open ? min(1, q.swing + step) : max(0, q.swing - step)
    if (!q.leaf) leaf(q)
    stepLeaf(q, dt)
    q.parts[5] = q.swing >= 0.81 ? q.swung : q.closed
    if (q.back) {
      q.parts[2] = q.swing >= .81 ? q.backOpen : q.backShut
      q.back.rotation.y = q.a + PI + PI*.5*q.swing*q.swing*(3-2*q.swing)
      if (open && at.z < 2-q.depth) furnish(q)
    }
    // Collision, action prompts and a resumed indoor walk cannot wait
    // on the camera. Prepare these before the player can cross the sill.
    if (inside || (open && abs(at.z) < 3 && abs(at.x - q.doorX) < 2.5)) furnish(q)
    q.preview = (open || q.swing > 0) && at.z > -0.65 && dist < (q.room ? 21 : 17) ** 2
    q.rearView = !!q.back && q.swing > 0 && at.z < .5-q.depth && abs(at.x-q.yardX)<14
    if (q.rearView) q.preview = true
    q.occupied = staffed || (inside && q.occupied)
    if (q.room) {
      if (inside || !q.preview) q.room.visible = inside
      cover(q, !inside && !q.preview)
    }
  }
  // Outside, build a distant room only when the camera sees its doorway.
  // A turn can expose many addresses. Show the closest first and spread
  // the rest over subsequent frames, keeping their door screens in place.
  function view(cam) {
    if (!active.size) return
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    const [x, z] = local(cam.position.x, cam.position.z)
    let next, nearest = Infinity
    for (const q of active) {
      // From the next street the house itself hides the door hardware.
      const depth = q.rel(x, z).z
      q.leaf.visible = q === here || depth > -1.5 || q.has(x, z, 0.2)
      if (q === here || !q.preview) continue
      const visible = q.rearView || q.has(x, z, 0.2) || (frustum.intersectsBox(q.sight) && depth >= -0.27)
      if (q.room) q.room.visible = visible
      else if (visible) {
        const d = q.sight.distanceToPoint(cam.position)
        if (d < nearest) {
          nearest = d
          next = q
        }
      }
    }
    if (next) furnish(next)
  }
  // Use the same field looking through the open door and crossing it.
  // Build it on first sight, never for a closed house or on low detail.
  function field(cam) {
    if (upper?.outside) return null
    if (!upper && fixed) return fixed.field ??= streetLight(fixed, fixed.solids)
    let target = upper || here
    if (!target) {
      let nearest = 6
      for (const q of active) if (q.room?.visible) {
        const d = q.sight.distanceToPoint(cam.position)
        if (d < nearest) {
          nearest = d
          target = q
        }
      }
    }
    if (!target?.room) return null
    const f = target.field ??= streetLight(target, target.solids)
    // The street frees a streamed room here, or the entire district
    // on travel. Register the texture with the latter disposal pass too.
    target.room.userData.surface = f.map
    f.open = target.swing ?? 0
    return f
  }
  function light(t, cam, lamps, inside) {
    const room = upper?.outside ? null : upper || fixed || (here?.room && here)
    if (inside && !room) return
    const candidates = []
    const gather = q => {
      for (const f of q.lamps) {
        f.distance = f.pos.distanceToSquared(cam.position)
        if (f.distance < 55) candidates.push(f)
      }
    }
    if (room) {
      // Clear the street lights still in these slots. Otherwise a lantern
      // can shine through a wall, or duplicate a light already at the hearth.
      for (const l of lamps) l.intensity = 0
      gather(room)
    } else for (const q of active) if (q.room?.visible) gather(q)
    candidates.sort((a, b) => a.distance - b.distance)
    // Reserve one source for cool daylight at the window. Use the
    // remaining lights for this room's own flames, in order of distance.
    const h = hour()
    const daylight = room && room.sky && (1 - T.MathUtils.smoothstep(h, 16, 19)) * T.MathUtils.smoothstep(h, 5, 8)
    if (daylight) {
      const l = lamps[0]
      l.position.copy(room.sky)
      l.distance = 6.7
      l.color.setHex(0xbadfff)
      l.intensity = 4.55 * daylight * S.light.sky
    }
    candidates.slice(0, lamps.length - (daylight ? 1 : 0)).forEach((f, i) => {
      const l = lamps[lamps.length - i - 1]
      l.position.copy(f.pos)
      l.distance = S.light.lampReach
      const pulse = waver(t, f.pos.x * 0.73 + f.pos.z * 0.31)
      const power = f.kind === 'wick' ? 0.87 : f.kind === 'horn' ? 0.72 : 1.33
      l.color.setHex(f.kind === 'horn' ? 0xffc377 : f.kind === 'wick' ? 0xffb561 : 0xff8838)
      l.intensity = f.power * (power + 0.16 * pulse) * (1 - 0.18 * (daylight || 0)) * S.light.lamps * pulse *
        (1 - T.MathUtils.smoothstep(f.distance, 31, 55))
    })
  }
  const roomAt = (x, z) => neighbours(x, z)?.find((q) => q.has(x, z))
  // The inner faces of the room Will is in, for the camera (shell.js). A
  // chamber's walls stand a little within its bounds, and a garret is open to
  // the ridge.
  function inner(X, Z) {
    if (upper?.outside || upper?.level < 0) return null
    const q = upper || roomAt(...local(X, Z))
    if (!q?.room) return null
    if (q.shell?.of !== q.room) {
      const s = upper ? chamberShell(q) : fitted(q.at, q.width, q.depth, q.baseY + lift + q.floor, null, q.shop ? -0.53 : undefined)
      q.shell = Object.assign(s, { of: q.room, tall: tallIn(s, q.room) })
    }
    return q.shell
  }
  function chamberShell({ lot: q, bounds: b, level, y, ceiling }) {
    return shell(q.at, {
      left: b.left + 0.4, right: b.right - 0.4, back: b.back + 0.4, front: b.front - 0.43, floor: y - 0.02,
      top: q.storeys[level].rafters ? q.baseY + lift + q.architecture.ridge : ceiling - 0.1,
    })
  }
  function getRoom(q,level) {
    if (!level) return null
    q.chambers ??= new Map()
    if (!q.chambers.has(level)) {
      const next = chamber(root,q,level,local,bank)
      next.room.userData.owner = q.id
      next.room.visible = false
      q.chambers.set(level,next)
    }
    return q.chambers.get(level)
  }
  function warmFloor(q,level) {
    if (q?.storeys?.[level] && level>0) return getRoom(q,level)
  }
  function activate(next) {
    if (upper) upper.room.visible = false
    upper = next
    if (upper) upper.room.visible = true
  }
  function setDown(x,z,level) {
    activate(null)
    if (!level) return
    for (const passage of below)
      if (abs(passage.y-level)<.13 && passage.contains(x,z)) return activate(passage.prepare())
    const [u,v] = local(x,z)
    const q = neighbours(u,v)?.find(lot=>lot.architecture && lot.has(u,v,lot.architecture.front+.01))
    if (!q || level < q.baseY+lift+1.9 || level > q.baseY+lift+q.architecture.ridge+.35) return
    furnish(q)
    const i = q.storeys?.findIndex(f=>abs(q.baseY+lift+f.y-level)<.13)
    if (i>0) activate(getRoom(q,i))
  }
  function wall(e) {
    if (!upper) return
    if (upper.level < 0 && !upper.open(e.x,e.z,.18)) return true
    if (upper.roof) return e.y < upper.y+.13
    if (e.y < upper.y+.12 || e.y > upper.ceiling || !upper.contains(e.x,e.z)) return true
    // The bounds run to the timbers. The plaster stands in front of them.
    const s = inner()
    if (!s) return false
    const dx = e.x-s.o[0], dz = e.z-s.o[1], i = dx*s.u[0]+dz*s.u[1]
    return i < s.left-.1 || i > s.right+.1 || dx*s.v[0]+dz*s.v[1] < s.back-.1
  }
  // Climb with the same alternating hand and foot pose as the market
  // ladders. Keep a continuous world height as the active floor changes.
  function cross(s, q, level, target, a, ledge = false, view = null) {
    const m = s.motion
    if (m.climb || m.air || m.grip) return
    const next = getRoom(q,target)
    const leaving = target < level
    const hatch = !ledge && (leaving ? upper : next)?.hatch
    const floor = q.baseY+lift+(bank ? .028 : q.floor)
    const low = floor+(ledge?q.top:0)
    const from = upper?.y ?? low, to = next?.y ?? low
    const x = s.x, z = s.z, angle = s.angle
    const [endX,endZ] = q.at(a.stepX,a.stepZ)
    const heading = PI-q.yaw+a.yaw
    const turn = Math.atan2(sin(heading-angle),cos(heading-angle))
    // Move the lens out of the wall as Will goes through a casement.
    // A manual turn takes over immediately, and first person keeps its view.
    let lastYaw = view?.yaw ?? q.yaw
    const side = sin(lastYaw - q.yaw) < 0 ? -1 : 1
    const targetView = q.yaw + side * (leaving ? .77 : .25)
    const pan = view && !view.first && Math.atan2(sin(targetView-lastYaw),cos(targetView-lastYaw))
    let lastPan = 0
    const duration = ledge ? .91 : .47+abs(to-from)*(leaving ? .41 : .49)
    const blend = (a,b,t)=>a+t*(b-a)
    const ramp = t=>{ t=min(1,max(0,t));return t*t*(3-2*t) }
    let changed = false
    s.freeFeet = true
    s.vx=s.vz=0
    m.queue=m.squat=m.land=m.skid=m.vy=0
    m.climb = {
      storey:true, t:0, weight:0, stride:0,
      step(s,dt,sound) {
        const t = min(1,this.t+=dt/duration)
        const start = ramp(t/.226), end = ramp((t-.798)/.202)
        const u = ledge ? ramp(t) : max(0,min(1,(t-.14)/.709))
        const ascent = leaving ? 1-u : u
        if (hatch) hatch.move?.(ramp(t/.18)*ramp((1-t)/.19))
        const stride = ascent * Math.round(abs(to-from)/.277)
        this.weight = start*(1-end)
        if (!ledge && this.weight>.4 && Math.floor(stride)!==Math.floor(this.stride)) sound('rung',s)
        this.stride = stride
        s.vx=s.vz=0
        s.angle=angle+turn*start
        if (ledge) {
          if (pan && view.yaw === lastYaw) {
            const amount = ramp((t-.09)/.85)
            view.yaw += (amount-lastPan)*pan
            lastPan = amount
            lastYaw = view.yaw
          }
          s.x=blend(x,endX,u)
          s.z=blend(z,endZ,u)
        } else {
          const foot = .32+(1-ascent)*a.run
          const [X,Z] = q.at(a.x+a.dx*foot,a.z+a.dz*foot)
          s.x=blend(blend(x,X,start),endX,end)
          s.z=blend(blend(z,Z,start),endZ,end)
        }
        if (!changed && u>.5) {
          activate(next)
          changed = true
        }
        s.y=blend(from,to,u)-(upper?.y ?? floor)+(ledge ? .39*sin(PI*t) : .026*sin(PI*stride)*this.weight)
        if (t<1) return
        m.climb=null
        m.land=.16
        m.impact=.37
        s.freeFeet=false
        s.y = ledge && leaving ? q.top : 0
      },
    }
  }
  function stairOffer(s, offer, x, z) {
    const actor=s.walker
    if (actor.motion.climb || actor.motion.air || actor.motion.grip) return false
    const ledge = !upper && actor.y>1.97
    const q=upper?.lot || (ledge ? neighbours(x,z)?.find(q=>{
      const at=q.rel(x,z)
      return abs(at.x-q.windowX)<q.awningWidth/2+.066 && at.z>q.lip-.92 && at.z<q.lip+.14
    }) : roomAt(x,z))
    if (!q) return false
    if (ledge) furnish(q)
    if (!q.storeys) return false
    const level=upper?.level || 0, f=q.storeys[level]
    const at=q.rel(x,z)
    if (!ledge && actor.y>.13) return false
    if (!ledge) {
      const distance = a=> a ? Math.hypot(at.x-a.stepX,at.z-a.stepZ) : Infinity
      const down=distance(f.down), up=distance(f.up)
      if (min(up,down)<1.03) {
        const rise=up<down, a=rise?f.up:f.down, target=level+(rise?1:-1)
        const label = rise ? q.storeys[target].roof ? 'Climb through the roof hatch' :
          'Climb '+(a.run>.75?'stairs':'ladder')+' · '+q.storeys[target].name :
          'Descend · '+(q.storeys[target].name || q.name)
        offer(label,()=>cross(actor,q,level,target,a))
        return true
      }
    }
    if ((ledge || level===1) && !q.plot && !q.storeys[1].garret && !q.storeys[1].roof &&
        abs(at.x-q.windowX)<1.03 && (ledge || at.z>f.front-1.29)) {
      const a={stepX:q.windowX,stepZ:ledge?q.storeys[1].front-.985:q.lip-.335,yaw:ledge?0:PI}
      offer(ledge?'Climb in · Bedchamber':q.balcony?'Climb out · Balcony':'Climb out · Window ledge',()=>cross(actor,q,level,1-level,a,true,s))
      return true
    }
    return false
  }
  const extendsWalk = (x, z) => !!neighbours(x, z)?.some((q) => q.has(x, z, 0.83))
  function impact(start, end, radius, kind, speed) {
    if (kind === 'barrel' ? speed < 4 : !['pike', 'club'].includes(kind)) return false
    for (const q of active) {
      if (q.broken || q.swing > 0 || q.unlatched) continue
      const relative = (p) => ({ ...q.rel(...local(p.x, p.z)), y: p.y - lift - q.baseY })
      if (!strikes(q, relative(start), relative(end), radius)) continue
      q.broken = true
      broken.add(q.id)
      latches.write([...broken], sub)
      leaf(q)
      strikeLeaf(q, kind, speed, relative(end))
      furnish(q)
      streetSound('wood', 1, 0, end)
      streetSound('latch', 1, 0, end)
      stir.emit({ kind: 'break', x: end.x, z: end.z, t: 0, r: 14, by: 'will' })
      return true
    }
    return false
  }

  function offers(s, offer, { say, place, record }) {
    const { p } = s
    const [x, z] = local(p.x, p.z)
    const actor = s.walker
    const grip = actor.motion.grip
    if (grip?.kind === 'hang' && grip.edge.address != null) {
      const q = lots[grip.edge.address]
      const at = q.rel(x, z)
      if (abs(at.x - q.windowX) > 0.56 || at.z < q.lip) return false
      offer('Slip through the window · ' + q.name, () => {
        furnish(q)
        // Try the space under the casement, then the clear passage by
        // the door in case a press or a counter stands beneath the sill.
        for (const k of [-0.87, -1.36, -1.78])
          for (const i of [q.windowX, q.windowX / 2, 0, q.doorX]) {
            const [X, Z] = q.at(i, k)
            if (!s.place.free(X, Z, 0.31)) continue
            Object.assign(grip, {
              kind: 'window', t: 0, q: 0, duration: 0.58, speed: 0,
              start: { x: actor.x, z: actor.z, y: actor.y, angle: actor.angle },
              landing: [X, Z, q.yaw],
            })
            streetSound('latch', 0.6, 0, p)
            return
          }
        say('The casement is blocked.')
      })
      return true
    }
    if (upper?.level < 0) return upper.offer(s, offer, place, true)
    if (!upper && !grip && !actor.motion.air && !actor.motion.climb && actor.y<.13)
      for (const passage of below) if (passage.offer(s, offer, place, false)) return true
    if (stairOffer(s,offer,x,z)) return true
    if (upper || actor.motion.climb || grip || actor.y > 0.25) return false
    const inside = roomAt(x, z)
    for (const q of inside ? [inside] : active) {
      const at = q.rel(x, z)
      if (q.yardX != null && abs(at.z+q.depth)<1.78 && abs(at.x-q.yardX)<1.12) {
        if (!inside && access(q,hour())==='locked' && !q.swing) {
          offer('Try the yard door',()=>say('Bolted until morning.'))
        } else if (q.swing<.81) {
          offer('Open the yard door',()=>{
            q.unlatched = true
            if (inside) q.exiting = true
            furnish(q)
            streetSound('latch',1,0,p)
          })
        } else {
          offer(inside ? 'Go out to the yard' : 'Enter by the yard door',()=>{
            const [X,Z] = q.at(q.yardX,(inside ? -.95 : 1.14)-q.depth)
            if (s.place.free(X,Z,.29)) place(X,Z,q.yaw+(inside ? 0 : PI),.067)
          })
        }
        return true
      }
      const dx = at.x - q.doorX
      if (!inside && (at.z < -0.03 || at.z > 1.86 || abs(dx) > 1.15)) continue
      const facing = cos(s.yaw - q.yaw)
      if (!inside && facing < 0.34 && at.z > 0.67) continue
      if (inside && (at.z < -1.75 || abs(dx) > 1.22 || facing > -0.23)) {
        if (q.item) offer('Examine · ' + q.item.title, () => record(q.item, true), broad)
        return false
      }
      const locked = !inside && access(q, hour()) === 'locked' && q.swing === 0
      const [X, Z] = q.at(q.doorX, 0), sill = { x: X, z: Z }
      if (locked) {
        offer('Try the door · ' + q.name, () => {
          streetSound('wood', 0.6, 0, p)
          say((q.trade === 'house' ? 'Locked.' : 'Shut until ' + q.opens + ' in the morning.') +
            (q.plot ? ' A pike or a thrown barrel would break the latch.' : ' Try a pike, a thrown barrel or the ledge above the window.'))
        }, sill)
      } else if (q.swing < 0.81) {
        offer((inside ? 'Unbolt' : 'Open') + ' · ' + q.name, () => {
          q.unlatched = true
          if (inside) q.exiting = true
          furnish(q)
          streetSound('latch', 1, 0, p)
        }, sill)
      } else {
        offer(inside ? 'Step outside' : 'Enter · ' + q.name, () => {
          const [X, Z] = q.at(q.doorX, inside ? 0.91 : -1.16)
          if (s.place.free(X, Z, 0.3)) place(X, Z, q.yaw + (inside ? PI : 0), 0.067)
        }, sill)
      }
      return false
    }
    return false
  }
  const stats = () => ({
    addresses: lots.length + survey.length, doors: active.size, eaves: eaves.size,
    interiors: [...active].filter(q => q.room).length,
  })
  // Whether a door is fastened at this hour, for the pointer (src/hands).
  const locked = (q) => access(q, hour()) === 'locked' && !q.swing
  // The doors near Will, for the pointer, and where a point of the street is
  // seen from one of them: x along the front, z out from it.
  const doors = () => Array.from(active, (q) => {
    const [x, z] = q.at(q.doorX, 0.02)
    return (q.mark ??= { x, y: q.baseY + lift + 1.02, z, r: q.doorWidth * 0.47, tall: 0.62, thing: { kind: q.trade === 'house' ? 'House' : 'Shop', name: q.name }, door: q })
  })
  const before = (q, X, Z) => q.rel(...local(X, Z))
  return { shell: inner, stats, locked, doors, before, sleep, below, register, lots, survey, step, active, decks, finish, roomAt, extendsWalk, offers, impact, update, view, light, field,
    setDown, wall, warmFloor, get upper() { return upper } }
}
