// Pure math checks for aerial fast-travel paths, gate clipping, sampling and easing.
import assert from 'node:assert/strict'
import {
  cleanPolyline,
  buildPath,
  samplePath,
  smoothedFocus,
  clipPathToDistrict,
  fallbackLeg,
  flightProfile,
  legCurves,
  sameWorld,
} from '../../src/world/flight-path.js'
import { journeys } from '../../src/world/journey.js'
import { waymarks } from '../../src/world/sites.js'
import { toAtlas, fromAtlas } from '../../src/world/atlas.js'

assert.equal(sameWorld('city', 'bank'), true)
assert.equal(sameWorld('bank', 'city'), true)
assert.equal(sameWorld('city', 'helen'), false)
assert.equal(sameWorld('helen', 'helen'), true)

// Duplicate and micro-step cleanup preserves exact start and end.
const cleaned = cleanPolyline([[0, 0], [0.1, 0.1], [10, 0], [10.02, 0.01], [20, 5]], 0.5)
assert.deepEqual(cleaned, [[0, 0], [10, 0], [20, 5]])

// Subdivision, arc-length sampling, and water-segment tracking.
const waterSeg = [[10, 0], [50, 0]]
const path = buildPath([[0, 0], [10, 0], [50, 0], [50, 20]], (x) => -x * 0.1, waterSeg, 10)
assert(Math.abs(path.length - 70) < 0.01, 'length ' + path.length)
assert(path.points.length >= 8, 'long segment should subdivide')
assert(path.waterRange && Math.abs(path.waterRange[0] - 10) < 0.1 && Math.abs(path.waterRange[1] - 50) < 0.1)

const mid = samplePath(path, 30)
assert(Math.abs(mid.x - 30) < 0.05 && Math.abs(mid.z) < 0.05 && mid.onWater)
assert(Math.abs(mid.tx - 1) < 0.05 && Math.abs(mid.tz) < 0.05)
const end = samplePath(path, path.length)
assert(Math.abs(end.x - 50) < 0.05 && Math.abs(end.z - 20) < 0.05 && !end.onWater)

// Smoothed focus locks exactly to start and end while softening sharp corners.
const f0 = smoothedFocus(path, 0)
const f1 = smoothedFocus(path, path.length)
const fCorner = smoothedFocus(path, 50)
assert(Math.hypot(f0.x - 0, f0.z - 0) < 0.01)
assert(Math.hypot(f1.x - 50, f1.z - 20) < 0.01)
assert(fCorner.x < 50 && fCorner.z > 0, 'corner focus should cut softly inside the bend')

// Cross-district clipping stops at the physical Cornhill/Bishopsgate arch (41, 136).
const startCheap = waymarks.get('city.start').point
const helenStop = waymarks.get('helen.start')
const tripToHelen = journeys('city', startCheap, helenStop)[0]
assert(tripToHelen && tripToHelen.points.length > 3)
const fullAtlas = [startCheap, ...tripToHelen.points, helenStop.point]
const departCity = clipPathToDistrict('city', fullAtlas, false, 300)
const arriveHelen = clipPathToDistrict('helen', fullAtlas, true, 300)
const exitPt = departCity.at(-1)
assert(Math.hypot(exitPt[0] - 41, exitPt[1] - 136) < 2, 'city departure should end at Cornhill arch, got ' + exitPt)
const enterAtlas = toAtlas('helen', arriveHelen[0][0], arriveHelen[0][1])
assert(Math.hypot(enterAtlas[0] - 41, enterAtlas[1] - 136) < 2, 'helen arrival should begin at Cornhill arch, got ' + enterAtlas)
const helenDestLocal = fromAtlas('helen', ...helenStop.point)
assert(Math.hypot(arriveHelen.at(-1)[0] - helenDestLocal[0], arriveHelen.at(-1)[1] - helenDestLocal[1]) < 0.5)

// Fallback leg for Windsor stays strictly inside Windsor's bounds.
const windsorStop = waymarks.get('windsor.start')
const wLocal = fromAtlas('windsor', ...windsorStop.point)
const wLeg = fallbackLeg('windsor', wLocal, startCheap, windsorStop.point, false)
assert.equal(wLeg.length, 2)
assert(Math.hypot(wLeg[1][0] - wLeg[0][0], wLeg[1][1] - wLeg[0][1]) >= 8)

// Timing and curve continuity across full, depart, and arrive legs.
const shortProf = flightProfile(45, 'full', 'city')
const longProf = flightProfile(800, 'full', 'city')
assert(shortProf.height >= 98 && longProf.height <= 152 && longProf.height > shortProf.height)
assert(shortProf.duration >= 1.5 && longProf.duration <= 3.9 && longProf.duration > shortProf.duration)
assert(flightProfile(20, 'full', 'magpie').height < 55)

const c0 = legCurves(0, 'full'), cMid = legCurves(0.5, 'full'), c1 = legCurves(1, 'full')
assert.equal(c0.lift, 0)
assert.equal(c0.pathT, 0)
assert.equal(cMid.lift, 1)
assert.equal(cMid.veil, 0)
assert.equal(c1.lift, 0)
assert.equal(c1.pathT, 1)

// Depart ends in full mist aloft, arrive starts in full mist aloft.
assert.equal(legCurves(1, 'depart').lift, 1)
assert.equal(legCurves(1, 'depart').veil, 1)
assert.equal(legCurves(0, 'arrive').lift, 1)
assert.equal(legCurves(0, 'arrive').veil, 1)
assert.equal(legCurves(1, 'arrive').lift, 0)
assert.equal(legCurves(1, 'arrive').veil, 0)

console.log('Flight path geometry, gate clipping, sampling and easing passed.')
