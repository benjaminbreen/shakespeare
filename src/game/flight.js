// Aerial fast-travel passage: climbs smoothly over the rooftops, traces
// Shakespeare's sped-up street (or wherry) route with a crisp gold marker,
// and swoops back down to street level at the destination.
import * as T from 'three'
import {
  sameWorld,
  clipPathToDistrict,
  fallbackLeg,
  buildPath,
  samplePath,
  smoothedFocus,
  flightProfile,
  legCurves,
  smoothstep,
  quintic,
  wrapAngle,
} from '../world/flight-path.js'
import { toAtlas, fromAtlas, bearing as atlasBearing, regions } from '../world/atlas.js'
import { heightAt } from '../world/ground.js'
import { water } from '../south/plan.js'
import { vantage } from '../world/vantage.js'
import { S } from '../settings.js'
import { attend } from '../sound.js'
import { G, $, params, PI, sin, cos, atan2, hypot, min, max, clamp, vec } from './session.js'
import { cam, scene } from './stage.js'
import { styleOf, aerial } from './camera-styles.js'
import { inRoom } from './player.js'
import { say } from './notices.js'

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)')
const lerp = (a, b, t) => a + (b - a) * t

let active = null
// Consumed once by camera.js right as a flight finishes so the final
// handoff into the live follow camera glides smoothly without any cut.
let landing = null

const focusPt = vec()
const markerPt = vec()
const vA = vec()
const vB = vec()
const vClip = vec()
const fogCol = new T.Color()

export const inFlight = () => !!active
export const flightFocus = () => (active ? focusPt : null)
export const flightMarker = () => (active ? markerPt : null)

export function consumeFlightLanding() {
  const out = landing
  landing = null
  return out
}

export function flightState() {
  if (!active) return null
  return {
    leg: active.legKind,
    u: +(active.elapsed / active.profile.duration).toFixed(3),
    lift: +active.lift.toFixed(3),
    veil: +active.veil.toFixed(3),
    pathT: +active.pathT.toFixed(3),
    committed: active.committed,
    dest: active.destName,
    length: +active.path.length.toFixed(1),
    water: !!active.path.waterRange,
    marker: [markerPt.x, markerPt.y, markerPt.z],
  }
}

export function shouldAnimateFlight() {
  return (
    !lessMotion.matches &&
    !window.skipDrawing &&
    (!params.has('check') || params.has('flight')) &&
    !G.ride &&
    !G.inspecting &&
    G.ready
  )
}

function groundIn(id) {
  if (id === 'city' || id === 'bank') return (x, z) => max(water + 0.15, heightAt(x, z))
  return (x, z) => G.place.groundAt(x, z, true)
}

function captureStart() {
  const anchorLift = G.first ? 1.64 * G.will.root.scale.y : 1.32
  const gx = G.p.x, gy = G.p.y + anchorLift, gz = G.p.z
  const dx = cam.position.x - gx, dz = cam.position.z - gz
  const out = hypot(dx, dz)
  const up = max(0, cam.position.y - gy)
  const yaw = out > 0.15 ? atan2(-dx, dz) : G.yaw
  const style = styleOf(S.camera.style)
  return {
    out,
    up,
    yaw,
    pitch: G.pitch,
    fov: cam.fov,
    anchorLift,
    aloft: vantage.amount,
    keepReach: style.survey && !G.first ? G.reach : 0,
  }
}

function computeEnd(destId, destAt, keepReach, committed) {
  const [dx, dz, destYaw = 0, destPitch = 0.08] = destAt
  const destY = committed ? G.p.y : groundIn(destId)(dx, dz)
  const narrow = max(0, 1.23 - cam.aspect) * 19
  if (G.first) {
    return {
      x: dx,
      y: destY,
      z: dz,
      yaw: destYaw,
      pitch: destPitch,
      out: 0,
      up: 0,
      anchorLift: 1.64 * G.will.root.scale.y,
      fov: S.camera.fov + 15 + narrow,
      aloft: 0,
    }
  }
  const style = styleOf(S.camera.style)
  const roofed = committed ? inRoom() : false
  let wantTilt = style.steers ? 0.18 : style.tilt
  const wantBack = style.steers ? 1.1 : style.back
  if (roofed) wantTilt *= 0.4
  const h = clamp(destPitch + wantTilt, -0.185, style.top)
  const boom = roofed ? min(2.81, G.zoom) : max(1.53, G.zoom * wantBack)
  const baseOut = cos(h) * boom
  const baseUp = sin(h) * boom
  if (style.survey && !roofed && keepReach > 0) {
    const a = aerial(keepReach, baseOut, baseUp, destPitch)
    const baseFov = S.camera.fov
    return {
      x: dx,
      y: destY,
      z: dz,
      yaw: destYaw,
      pitch: destPitch,
      out: a.out,
      up: a.up,
      anchorLift: 1.32,
      fov: baseFov + (40 - baseFov) * smoothstep(keepReach, 0.25, 0.85) + narrow,
      aloft: keepReach,
    }
  }
  return {
    x: dx,
    y: destY,
    z: dz,
    yaw: destYaw,
    pitch: destPitch,
    out: baseOut,
    up: baseUp,
    anchorLift: 1.32,
    fov: S.camera.fov + (roofed ? 9 : 0) + narrow,
    aloft: 0,
  }
}

function buildLondonPath(startLocal, destLocal, trip, startY, endY) {
  const pts = [startLocal]
  if (trip?.points?.length) {
    for (const p of trip.points) pts.push([p[0], p[1]])
  }
  pts.push(destLocal)
  let waterSeg = null
  if (trip?.boatAt && trip.boatAt > 0 && trip.boatAt < trip.points.length) {
    waterSeg = [trip.points[trip.boatAt - 1], trip.points[trip.boatAt]]
  }
  const path = buildPath(pts, groundIn('city'), waterSeg, 10)
  // Match Will's exact starting elevation (e.g. a rooftop or upper room) and
  // destination floor elevation so neither takeoff nor landing jumps vertically.
  if (path.points.length > 1) {
    const dy0 = startY - path.points[0][1]
    const dy1 = endY - path.points.at(-1)[1]
    for (let i = 0; i < path.points.length; i++) {
      const f = path.length > 0 ? path.cum[i] / path.length : 0
      const w0 = 1 - smoothstep(f, 0, 0.16)
      const w1 = smoothstep(f, 0.84, 1)
      path.points[i][1] += dy0 * w0 + dy1 * w1
    }
  }
  return path
}

function buildDistrictLeg(id, rawLocal, startY = null, endY = null, waterSeg = null) {
  const path = buildPath(rawLocal, groundIn(id), waterSeg, 9)
  if (path.points.length > 1) {
    const dy0 = startY != null ? startY - path.points[0][1] : 0
    const dy1 = endY != null ? endY - path.points.at(-1)[1] : 0
    for (let i = 0; i < path.points.length; i++) {
      const f = path.length > 0 ? path.cum[i] / path.length : 0
      if (dy0) path.points[i][1] += dy0 * (1 - smoothstep(f, 0, 0.2))
      if (dy1) path.points[i][1] += dy1 * smoothstep(f, 0.8, 1)
    }
  }
  return path
}

function setupLeg(f, legKind, id, path, startYaw, endYaw) {
  const profile = flightProfile(path.length, legKind, id)
  // If the player started already zoomed up in Roof walk, cruise above it.
  if (legKind !== 'arrive' && f.start.up > 20) {
    profile.height = max(profile.height, f.start.up + 22)
  }
  f.legKind = legKind
  f.districtId = id
  f.path = path
  f.profile = profile
  f.elapsed = 0
  f.startYaw = startYaw
  f.endYaw = endYaw
  f.lift = legKind === 'arrive' ? 1 : 0
  f.pathT = 0
  f.veil = legKind === 'arrive' ? 1 : 0
  f.overlay = 0
  const p0 = samplePath(path, 0)
  markerPt.set(p0.x, p0.y, p0.z)
  focusPt.set(p0.x, p0.y, p0.z)
}

function runCommit(f) {
  if (f.committed) return
  f.committed = true
  // Let the destination's arrival build full close-up shopfronts around Will
  // while the camera is still high enough that nothing pops.
  vantage.flight = false
  f.commit()
  f.onArrive?.()
  // visit()/reset() call close(), which clears G.mode. Restore travel mode
  // while the descent finishes.
  G.mode = 'travel'
  // Refresh exact end pose now that Will is placed in the destination district.
  const destAt = [G.p.x, G.p.z, G.yaw, G.pitch]
  f.end = computeEnd(G.place.id, destAt, f.start.keepReach, true)
  if (f.legKind === 'full') f.endYaw = f.end.yaw
}

function cleanupFlight(f, skipped) {
  vantage.flight = false
  active = null
  document.body.classList.remove('travelling')
  const canvas = $('flight')
  if (canvas) {
    canvas.hidden = true
    const ctx = canvas.getContext('2d')
    ctx?.clearRect(0, 0, canvas.width, canvas.height)
  }
  attend(0)
  G.will.root.visible = !G.first
  G.avatarShade.visible = !G.first
  G.mode = ''
  if (!skipped) {
    // Into a room the view goes down through the open roof.
    const him = inRoom() && !G.first
    landing = { glide: him ? 0.9 : 0.18, him, aloft: f.end?.aloft ?? 0 }
  } else {
    landing = { glide: 0, aloft: f.end?.aloft ?? 0 }
  }
  if (f.announce) say(f.announce, { now: true })
}

export function startFlight({
  destId,
  destName,
  destAt,
  destPoint,
  trip = null,
  road = false,
  announce = '',
  commit,
  onArrive = null,
  ahead = null,
}) {
  if (active) skipFlight()
  const originId = G.place.id
  const startLocal = [G.p.x, G.p.z]
  const startAtlas = toAtlas(originId, G.p.x, G.p.z)
  const endAtlas = destPoint || (destAt ? toAtlas(destId, destAt[0], destAt[1]) : toAtlas(destId, ...regions[destId].start))

  const continuous = sameWorld(originId, destId) && !!destAt
  const directDist = continuous ? hypot(destAt[0] - startLocal[0], destAt[1] - startLocal[1]) : Infinity
  const routeDist = trip?.distance ?? directDist

  // Skip animation when reduced motion / checks apply, or for tiny local hops.
  if (!shouldAnimateFlight() || (continuous && directDist < 9 && routeDist < 14)) {
    commit()
    onArrive?.()
    if (announce) say(announce, { now: true })
    return false
  }

  const start = captureStart()
  const atlasPoints = [startAtlas, ...(trip?.points || []), endAtlas]

  const f = {
    originId,
    destId,
    destName: destName || regions[destId]?.name || '',
    destAt,
    endAtlas,
    startAtlas,
    atlasPoints,
    trip,
    road,
    announce,
    commit,
    onArrive,
    ahead,
    start,
    end: destAt ? computeEnd(destId, destAt, start.keepReach, false) : null,
    committed: false,
    continuous,
    totalElapsed: 0,
    legKind: 'full',
    districtId: originId,
    path: null,
    profile: null,
    elapsed: 0,
    startYaw: start.yaw,
    endYaw: start.yaw,
    currentYaw: start.yaw,
    lift: 0,
    pathT: 0,
    veil: 0,
    overlay: 0,
    waterMode: !!trip?.boatAt,
  }

  if (continuous) {
    let path
    if (originId === 'city' || originId === 'bank') {
      path = buildLondonPath(startLocal, [destAt[0], destAt[1]], trip, G.p.y, f.end.y)
    } else {
      const localPts = trip?.points?.length
        ? [startLocal, ...trip.points.map(([n, e]) => fromAtlas(originId, n, e)), [destAt[0], destAt[1]]]
        : [startLocal, [destAt[0], destAt[1]]]
      path = buildDistrictLeg(originId, localPts, G.p.y, f.end.y)
    }
    setupLeg(f, 'full', originId, path, start.yaw, f.end.yaw)
  } else {
    // Two-leg cross-district flight: depart origin over its rooftops, swap
    // behind a brief sky-tinted mist veil, then glide into the destination.
    let departLocal = trip?.points?.length ? clipPathToDistrict(originId, atlasPoints, false, 260) : []
    if (departLocal.length < 2 || hypot(departLocal.at(-1)[0] - startLocal[0], departLocal.at(-1)[1] - startLocal[1]) < 14) {
      departLocal = fallbackLeg(originId, startLocal, endAtlas, startAtlas, false)
    }
    let waterSeg = null
    if ((originId === 'city' || originId === 'bank') && trip?.boatAt && trip.boatAt < trip.points.length) {
      waterSeg = [trip.points[trip.boatAt - 1], trip.points[trip.boatAt]]
    }
    const departPath = buildDistrictLeg(originId, departLocal, G.p.y, null, waterSeg)
    setupLeg(f, 'depart', originId, departPath, start.yaw, start.yaw)
  }

  active = f
  G.mode = 'travel'
  G.keys.clear()
  G.drag = null
  vantage.flight = true
  document.body.classList.add('travelling')
  const canvas = $('flight')
  if (canvas) canvas.hidden = false
  return true
}

export function skipFlight() {
  if (!active) return
  const f = active
  if (!f.committed) {
    vantage.flight = false
    f.commit()
    f.onArrive?.()
    f.committed = true
    f.end = computeEnd(G.place.id, [G.p.x, G.p.z, G.yaw, G.pitch], f.start.keepReach, true)
  }
  cleanupFlight(f, true)
}

// The streets round the landing are built a little in each frame once they are
// near enough to be kept, so that Will's arrival does not build them all at once.
function buildAhead(f) {
  if (!f.ahead || f.committed || hypot(focusPt.x - f.destAt[0], focusPt.z - f.destAt[1]) > 190) return
  if (typeof f.ahead === 'function') f.ahead = f.ahead(f.destId, { x: f.destAt[0], y: f.end.y, z: f.destAt[1] })
  const start = performance.now()
  while (f.ahead && performance.now() - start < 7) if (f.ahead.next().done) f.ahead = null
}

export function canSkipFlight() {
  // Ignore the click/tap that triggered the Fast Travel button itself.
  return !!active && active.totalElapsed > 0.16
}

export function stepFlight(dt) {
  const f = active
  if (!f) return
  f.totalElapsed += dt
  f.elapsed += dt
  const u = clamp(f.elapsed / f.profile.duration, 0, 1)
  const { lift, pathT, veil, overlay } = legCurves(u, f.legKind)
  f.lift = lift
  f.pathT = pathT
  f.veil = veil
  f.overlay = overlay

  // Gently soften street ambience as the camera climbs above the roofs.
  attend(0.55 * lift)

  if (f.legKind === 'full') {
    buildAhead(f)
    // Commit destination right before descent begins so close-up fronts build
    // while still ~90 m aloft and the landing has zero pop.
    if (!f.committed && u >= 0.72) {
      runCommit(f)
    }
    // Keep wide aerial roof horizon active until landing.
    vantage.flight = u < 0.99
    const s = pathT * f.path.length
    const m = samplePath(f.path, s)
    const c = smoothedFocus(f.path, s)
    markerPt.set(m.x, m.y, m.z)
    focusPt.set(c.x, c.y, c.z)
    if (u >= 1) {
      if (!f.committed) runCommit(f)
      cleanupFlight(f, false)
    }
    return
  }

  if (f.legKind === 'depart') {
    vantage.flight = true
    const s = pathT * f.path.length
    const m = samplePath(f.path, s)
    const c = smoothedFocus(f.path, s)
    markerPt.set(m.x, m.y, m.z)
    focusPt.set(c.x, c.y, c.z)
    if (u >= 1) {
      // Mist is at full opacity: seamlessly swap to the destination district.
      const prevTurn = regions[f.originId]?.turn || 0
      const compassYaw = f.currentYaw + prevTurn
      runCommit(f)
      const nextId = G.place.id
      const nextTurn = regions[nextId]?.turn || 0
      // Preserve exact north-up orientation across the mist veil.
      const arriveStartYaw = wrapAngle(compassYaw - nextTurn)
      const destLocal = [G.p.x, G.p.z]
      const destAtlasNow = toAtlas(nextId, destLocal[0], destLocal[1])
      const pts = f.atlasPoints.slice(0, -1)
      pts.push(destAtlasNow)
      let arriveLocal = f.trip?.points?.length ? clipPathToDistrict(nextId, pts, true, 320) : []
      if (arriveLocal.length < 2 || hypot(arriveLocal[0][0] - destLocal[0], arriveLocal[0][1] - destLocal[1]) < 14) {
        arriveLocal = fallbackLeg(nextId, destLocal, f.startAtlas, destAtlasNow, true)
      }
      let waterSeg = null
      if ((nextId === 'city' || nextId === 'bank') && f.trip?.boatAt && f.trip.boatAt < f.trip.points.length) {
        waterSeg = [f.trip.points[f.trip.boatAt - 1], f.trip.points[f.trip.boatAt]]
      }
      const arrivePath = buildDistrictLeg(nextId, arriveLocal, null, G.p.y, waterSeg)
      setupLeg(f, 'arrive', nextId, arrivePath, arriveStartYaw, f.end.yaw)
      vantage.flight = true
    }
    return
  }

  // Leg 2 ('arrive')
  vantage.flight = u < 0.99
  const s = pathT * f.path.length
  const m = samplePath(f.path, s)
  const c = smoothedFocus(f.path, s)
  markerPt.set(m.x, m.y, m.z)
  focusPt.set(c.x, c.y, c.z)
  if (u >= 1) {
    cleanupFlight(f, false)
  }
}

export function flightCamera() {
  const f = active
  if (!f) return null
  const u = clamp(f.elapsed / f.profile.duration, 0, 1)
  const { lift, profile } = f
  const cruiseUp = profile.height
  const cruiseOut = cruiseUp / Math.tan(profile.angle)
  const cruiseFov = profile.fov + max(0, 1.23 - cam.aspect) * 19

  let baseOut, baseUp, baseFov, baseAloft, baseAnchor, basePitch
  if (f.legKind === 'depart' || (f.legKind === 'full' && u <= 0.5)) {
    baseOut = f.start.out
    baseUp = f.start.up
    baseFov = f.start.fov
    baseAloft = f.start.aloft
    baseAnchor = f.start.anchorLift
    basePitch = f.start.pitch
  } else {
    const end = f.end || f.start
    baseOut = end.out
    baseUp = end.up
    baseFov = end.fov
    baseAloft = end.aloft
    baseAnchor = end.anchorLift
    basePitch = end.pitch
  }

  const kHeight = lift ** 1.35
  const out = lerp(baseOut, cruiseOut, lift)
  const up = lerp(baseUp, cruiseUp, kHeight)
  const fov = lerp(baseFov, cruiseFov, smoothstep(lift, 0.14, 0.86))
  const vAmount = clamp(lerp(baseAloft, 1, lift), 0, 1)
  const anchorLift = lerp(baseAnchor, 1.32, lift)

  let yaw = f.startYaw
  if (f.legKind === 'full') {
    yaw = f.startYaw + wrapAngle(f.endYaw - f.startYaw) * quintic((u - 0.16) / 0.76)
  } else if (f.legKind === 'arrive') {
    yaw = f.startYaw + wrapAngle(f.endYaw - f.startYaw) * quintic((u - 0.12) / 0.78)
  }
  f.currentYaw = yaw

  const ax = focusPt.x
  const ay = focusPt.y + anchorLift
  const az = focusPt.z

  cam.up.set(0, 1, 0)
  if (hypot(out, up) < 0.08) {
    cam.position.set(ax, ay, az)
    cam.lookAt(ax + sin(yaw) * cos(basePitch), ay - sin(basePitch), az - cos(yaw) * cos(basePitch))
  } else {
    cam.position.set(ax - sin(yaw) * out, ay + up, az + cos(yaw) * out)
    cam.lookAt(ax, ay, az)
  }

  const near = 0.044 + 0.9 * smoothstep(vAmount, 0.3, 0.8)
  let projChanged = false
  if (Math.abs(cam.fov - fov) > 0.01) {
    cam.fov = fov
    projChanged = true
  }
  if (Math.abs(cam.near - near) > 0.0005) {
    cam.near = near
    projChanged = true
  }
  if (projChanged) cam.updateProjectionMatrix()

  // Show Will standing cleanly at the origin on liftoff and at the destination
  // as we swoop back down, while keeping his distant static body tucked away
  // beneath his travelling medallion during the high-altitude glide.
  const showWill =
    (f.legKind === 'depart' && lift < 0.32 && !G.first) ||
    (f.legKind === 'arrive' && f.committed && lift < 0.45 && !(G.first && lift < 0.12)) ||
    (f.legKind === 'full' &&
      ((!f.committed && u < 0.18 && !G.first) ||
        (f.committed && u > 0.74 && !(G.first && lift < 0.12))))
  G.will.root.visible = showWill
  G.avatarShade.visible = showWill

  vantage.amount = vAmount
  vantage.x = ax
  vantage.y = ay
  vantage.z = az

  return {
    yaw,
    atlasPoint: toAtlas(f.districtId, markerPt.x, markerPt.z),
    bearing: atlasBearing(f.districtId, yaw),
  }
}

// Project a 3D world point through `cam` into CSS pixels, returning null if
// behind the near plane.
function projectPoint(x, y, z, w, h) {
  vA.set(x, y, z).applyMatrix4(cam.matrixWorldInverse)
  if (vA.z >= -(cam.near + 0.08)) return null
  vA.applyMatrix4(cam.projectionMatrix)
  return [(vA.x * 0.5 + 0.5) * w, (0.5 - vA.y * 0.5) * h]
}

// Project a 3D polyline with near-plane clipping so segments never wrap across
// the screen when one end passes behind the camera.
function projectPolyline(pts3d, w, h) {
  const chains = []
  let chain = null
  const nearZ = -(cam.near + 0.12)
  const toScreen = (v) => {
    vClip.copy(v).applyMatrix4(cam.projectionMatrix)
    return [(vClip.x * 0.5 + 0.5) * w, (0.5 - vClip.y * 0.5) * h]
  }
  for (let i = 1; i < pts3d.length; i++) {
    const a = pts3d[i - 1], b = pts3d[i]
    vA.set(a[0], a[1], a[2]).applyMatrix4(cam.matrixWorldInverse)
    vB.set(b[0], b[1], b[2]).applyMatrix4(cam.matrixWorldInverse)
    const aIn = vA.z < nearZ, bIn = vB.z < nearZ
    if (!aIn && !bIn) {
      chain = null
      continue
    }
    let p0, p1
    if (aIn && bIn) {
      p0 = toScreen(vA)
      p1 = toScreen(vB)
    } else if (aIn) {
      const f = (nearZ - vA.z) / (vB.z - vA.z)
      vB.lerpVectors(vA, vB, f)
      p0 = toScreen(vA)
      p1 = toScreen(vB)
    } else {
      const f = (nearZ - vB.z) / (vA.z - vB.z)
      vA.lerpVectors(vB, vA, f)
      p0 = toScreen(vA)
      p1 = toScreen(vB)
    }
    if (!chain) {
      chain = [p0, p1]
      chains.push(chain)
    } else {
      chain.push(p1)
    }
    if (!bIn) chain = null
  }
  return chains
}

// Slice the 3D path over arc-length interval [s0, s1], lifting vertices above
// ground level so the route reads crisply down the street.
function slicePath(path, s0, s1, liftY = 1.65) {
  const { points, cum, length } = path
  if (length <= 0 || s1 <= s0) return []
  const a = clamp(s0, 0, length), b = clamp(s1, 0, length)
  const out = []
  const pStart = samplePath(path, a)
  out.push([pStart.x, pStart.y + liftY, pStart.z])
  for (let i = 0; i < points.length; i++) {
    if (cum[i] > a && cum[i] < b) {
      const p = points[i]
      out.push([p[0], p[1] + liftY, p[2]])
    }
  }
  const pEnd = samplePath(path, b)
  out.push([pEnd.x, pEnd.y + liftY, pEnd.z])
  return out
}

function strokeChains(ctx, chains) {
  if (!chains.length) return
  ctx.beginPath()
  for (const c of chains) {
    ctx.moveTo(c[0][0], c[0][1])
    for (let i = 1; i < c.length; i++) ctx.lineTo(c[i][0], c[i][1])
  }
  ctx.stroke()
}

function drawRouteRange(ctx, path, s0, s1, w, h, style) {
  const wr = path.waterRange
  const segments = []
  if (wr && s1 > wr[0] && s0 < wr[1]) {
    if (s0 < wr[0]) segments.push([s0, wr[0], false])
    segments.push([max(s0, wr[0]), min(s1, wr[1]), true])
    if (s1 > wr[1]) segments.push([wr[1], s1, false])
  } else {
    segments.push([s0, s1, false])
  }
  for (const [a, b, isWater] of segments) {
    if (b - a < 0.2) continue
    const chains = projectPolyline(slicePath(path, a, b), w, h)
    if (!chains.length) continue
    const dash = isWater ? style.waterDash : style.dash
    ctx.save()
    ctx.setLineDash(dash)
    if (style.shadow) {
      ctx.strokeStyle = isWater ? style.waterShadow : style.shadow
      ctx.lineWidth = style.shadowWidth
      strokeChains(ctx, chains)
    }
    if (style.glowColor) {
      ctx.shadowColor = isWater ? (style.waterGlowColor || style.glowColor) : style.glowColor
      ctx.shadowBlur = style.glowBlur || 4
    }
    ctx.strokeStyle = isWater ? style.waterColor : style.color
    ctx.lineWidth = style.width
    strokeChains(ctx, chains)
    ctx.restore()
  }
}

export function drawFlight() {
  const f = active
  const canvas = $('flight')
  if (!f || !canvas) return
  const w = innerWidth, h = innerHeight
  const dpr = min(2, devicePixelRatio || 1)
  const bw = Math.round(w * dpr), bh = Math.round(h * dpr)
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw
    canvas.height = bh
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const alpha = f.overlay
  const { path, pathT } = f
  const s = pathT * path.length

  if (alpha > 0.01 && path.length > 0.5) {
    // 1. Sleek cartographer's dashed preview of the remaining route ahead.
    // Soft shadowBlur keeps dashes fine and legible without heavy capsule edges.
    if (s < path.length - 0.5) {
      drawRouteRange(ctx, path, s, path.length, w, h, {
        dash: [9, 8],
        waterDash: [10, 7],
        shadow: null,
        glowColor: `rgba(18, 10, 8, ${(0.72 * alpha).toFixed(3)})`,
        waterGlowColor: `rgba(14, 38, 42, ${(0.78 * alpha).toFixed(3)})`,
        glowBlur: 4.5,
        color: `rgba(255, 243, 212, ${(0.68 * alpha).toFixed(3)})`,
        waterColor: `rgba(222, 247, 240, ${(0.86 * alpha).toFixed(3)})`,
        width: 1.9,
      })
    }

    // 2. Luminous burnished-gold trail behind Will, tapering gently so the
    // motion feels alive rather than a rigid uniform wire.
    if (s > 0.5) {
      const midStart = max(0, s - min(180, path.length * 0.52))
      if (midStart > 0.5) {
        drawRouteRange(ctx, path, 0, midStart, w, h, {
          dash: [],
          waterDash: [8, 4],
          shadow: `rgba(20, 12, 9, ${(0.30 * alpha).toFixed(3)})`,
          waterShadow: `rgba(14, 30, 34, ${(0.34 * alpha).toFixed(3)})`,
          shadowWidth: 4.4,
          color: `rgba(232, 198, 128, ${(0.52 * alpha).toFixed(3)})`,
          waterColor: `rgba(156, 216, 208, ${(0.58 * alpha).toFixed(3)})`,
          width: 2.3,
        })
      }
      drawRouteRange(ctx, path, midStart, s, w, h, {
        dash: [],
        waterDash: [8, 4],
        shadow: `rgba(20, 12, 9, ${(0.48 * alpha).toFixed(3)})`,
        waterShadow: `rgba(14, 34, 38, ${(0.52 * alpha).toFixed(3)})`,
        shadowWidth: 5.0,
        color: `rgba(240, 207, 138, ${(0.92 * alpha).toFixed(3)})`,
        waterColor: `rgba(176, 232, 222, ${(0.94 * alpha).toFixed(3)})`,
        width: 2.7,
      })
      // Warm luminous filament right behind Will's marker.
      const leadStart = max(0, s - min(44, path.length * 0.24))
      if (s - leadStart > 0.5) {
        drawRouteRange(ctx, path, leadStart, s, w, h, {
          dash: [],
          waterDash: [],
          shadow: null,
          glowColor: `rgba(248, 220, 148, ${(0.45 * alpha).toFixed(3)})`,
          waterGlowColor: `rgba(190, 244, 236, ${(0.5 * alpha).toFixed(3)})`,
          glowBlur: 5,
          color: `rgba(255, 248, 218, ${(0.82 * alpha).toFixed(3)})`,
          waterColor: `rgba(232, 252, 248, ${(0.86 * alpha).toFixed(3)})`,
          width: 1.5,
        })
      }
    }

    // 3. Quiet origin mark, fading away as Will departs.
    if (f.legKind === 'full' || f.legKind === 'depart') {
      const origA = alpha * (1 - smoothstep(pathT, 0.08, 0.45))
      if (origA > 0.02) {
        const p0 = path.points[0]
        const sp = projectPoint(p0[0], p0[1] + 1.65, p0[2], w, h)
        if (sp) {
          ctx.save()
          ctx.globalAlpha = origA
          ctx.beginPath()
          ctx.arc(sp[0], sp[1], 4.0, 0, PI * 2)
          ctx.fillStyle = 'rgba(24, 15, 11, 0.44)'
          ctx.fill()
          ctx.strokeStyle = '#e8ca89'
          ctx.lineWidth = 1.4
          ctx.stroke()
          ctx.restore()
        }
      }
    }

    // 4. Destination ring + understated Fell-serif name.
    if (f.legKind === 'full' || f.legKind === 'arrive') {
      const destA = alpha * (1 - smoothstep(pathT, 0.9, 1.0))
      if (destA > 0.02) {
        const pEnd = path.points.at(-1)
        const sp = projectPoint(pEnd[0], pEnd[1] + 1.65, pEnd[2], w, h)
        if (sp && sp[0] > -40 && sp[0] < w + 40 && sp[1] > -40 && sp[1] < h + 40) {
          const pulse = 10 + 1.6 * sin(f.totalElapsed * 4.4)
          ctx.save()
          ctx.globalAlpha = destA
          // Soft breathing outer ring.
          ctx.beginPath()
          ctx.arc(sp[0], sp[1], pulse, 0, PI * 2)
          ctx.strokeStyle = 'rgba(236, 204, 134, 0.38)'
          ctx.lineWidth = 1.2
          ctx.stroke()
          // Inner medallion ring.
          ctx.beginPath()
          ctx.arc(sp[0], sp[1], 5.6, 0, PI * 2)
          ctx.fillStyle = 'rgba(24, 15, 11, 0.62)'
          ctx.fill()
          ctx.strokeStyle = '#f3d99b'
          ctx.lineWidth = 1.7
          ctx.stroke()
          // Warm gold-amber center pip.
          ctx.beginPath()
          ctx.arc(sp[0], sp[1], 2.1, 0, PI * 2)
          ctx.fillStyle = '#ebaa63'
          ctx.fill()
          // Understated Fell-serif destination caption right above the mark.
          if (f.destName && sp[0] > 48 && sp[0] < w - 48 && sp[1] > 42 && sp[1] < h - 30) {
            ctx.font = '17px Fell, Georgia, serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'bottom'
            ctx.lineJoin = 'round'
            ctx.shadowColor = 'rgba(18, 10, 8, 0.78)'
            ctx.shadowBlur = 6
            ctx.strokeStyle = 'rgba(20, 12, 9, 0.8)'
            ctx.lineWidth = 3.5
            ctx.strokeText(f.destName, sp[0], sp[1] - 14)
            ctx.fillStyle = '#fff6df'
            ctx.fillText(f.destName, sp[0], sp[1] - 14)
          }
          ctx.restore()
        }
      }
    }

    // 5. Will's moving marker: evolved from the game's #mark gold ring +
    // directional chevron so he stays unmistakably legible over rooftops.
    const sample = samplePath(path, s)
    const cur = projectPoint(sample.x, sample.y + 1.65, sample.z, w, h)
    if (cur) {
      const ahead = projectPoint(sample.x + sample.tx * 3, sample.y + 1.65, sample.z + sample.tz * 3, w, h)
      const angle = ahead ? atan2(ahead[0] - cur[0], -(ahead[1] - cur[1])) : 0
      const moving = f.legKind === 'full' ? smoothstep(pathT, 0.01, 0.1) * (1 - smoothstep(pathT, 0.9, 0.99)) : 1
      const accent = sample.onWater ? '#c2ece4' : '#f4da9c'

      ctx.save()
      ctx.translate(cur[0], cur[1])
      ctx.globalAlpha = alpha

      // Whisper-soft warm aura behind the medallion.
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 20)
      glow.addColorStop(0, sample.onWater ? 'rgba(176, 234, 224, 0.24)' : 'rgba(246, 218, 150, 0.22)')
      glow.addColorStop(1, 'rgba(246, 218, 150, 0)')
      ctx.beginPath()
      ctx.arc(0, 0, 20, 0, PI * 2)
      ctx.fillStyle = glow
      ctx.fill()

      // Subtle slow expanding pulse ring while moving rapidly.
      if (moving > 0.05) {
        const phase = (f.totalElapsed * 1.15) % 1
        ctx.beginPath()
        ctx.arc(0, 0, 11.5 + phase * 13.5, 0, PI * 2)
        ctx.strokeStyle = sample.onWater
          ? `rgba(186, 236, 228, ${(0.36 * (1 - phase) ** 1.6 * moving).toFixed(3)})`
          : `rgba(244, 218, 156, ${(0.34 * (1 - phase) ** 1.6 * moving).toFixed(3)})`
        ctx.lineWidth = 1.25
        ctx.stroke()
      }

      // Soft dark shadow casing for crisp separation against bright plaster & red tile.
      ctx.beginPath()
      ctx.arc(0, 0, 12.1, 0, PI * 2)
      ctx.strokeStyle = 'rgba(18, 10, 8, 0.56)'
      ctx.lineWidth = 3.2
      ctx.stroke()

      // Warm translucent ink disc & burnished-gold ring.
      ctx.beginPath()
      ctx.arc(0, 0, 11, 0, PI * 2)
      ctx.fillStyle = 'rgba(26, 17, 12, 0.44)'
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.9
      ctx.stroke()

      // Luminous inner point.
      ctx.beginPath()
      ctx.arc(0, 0, 3.0, 0, PI * 2)
      ctx.fillStyle = '#fff5d2'
      ctx.fill()
      ctx.strokeStyle = 'rgba(22, 13, 10, 0.45)'
      ctx.lineWidth = 0.9
      ctx.stroke()

      // Crisp directional pointer matching #mark's silhouette.
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(-4.1, -13.6)
      ctx.lineTo(0, -20.2)
      ctx.lineTo(4.1, -13.6)
      ctx.closePath()
      ctx.strokeStyle = 'rgba(18, 10, 8, 0.68)'
      ctx.lineWidth = 2.0
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.fill()
      ctx.restore()
    }
  }

  // 6. Soft sky-tinted atmospheric mist veil during cross-district swaps.
  if (f.veil > 0.002) {
    const c = scene?.fog?.color ? fogCol.copy(scene.fog.color) : fogCol.setHex(0xd9dcd9)
    // Lift slightly toward warm parchment haze so it feels airy, not muddy.
    const r = Math.round(lerp(c.r * 255, 232, 0.22))
    const g = Math.round(lerp(c.g * 255, 224, 0.22))
    const b = Math.round(lerp(c.b * 255, 206, 0.22))
    ctx.save()
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${clamp(f.veil, 0, 1).toFixed(3)})`
    ctx.fillRect(0, 0, w, h)
    if (f.road && f.veil > 0.35) {
      const ta = smoothstep(f.veil, 0.35, 0.92)
      const dark = c.r + c.g + c.b < 1.35
      ctx.globalAlpha = ta
      ctx.font = 'italic 22px Quill, Fell, Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = dark ? '#fff4d8' : '#3a2618'
      const line = f.destId === 'windsor' ? 'Four hours on the road · Windsor' : 'Four hours on the road · London'
      ctx.fillText(line, w / 2, h / 2)
    }
    ctx.restore()
  }
}
