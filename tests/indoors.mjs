// Will must be in plain sight in every kind of room, whichever way the view
// faces and however near he stands to a wall. The picture itself is asked:
// the depth drawn at his chest may not be nearer than he is, and the middle of
// the picture may not be filled by something close to the camera.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const g = await start({ source: 'dev', out: 'review/indoors', size: [900, 560], hmr: false, hz: 30 })
const turns = [0, 45, 90, 135, 180, 225, 270, 315]

// Stand him at a point, or upstairs in a street house, and look round.
const round = (spot) => g.page.evaluate(async ([spot, turns]) => {
  const { G } = await import('/src/game/session.js'), { finishCheck } = window
  let x, z, level = 0
  if (spot.upstairs !== undefined) {
    const q = G.place.entries.lots.filter((q) => q.architecture?.floors.length === 3)[spot.house]
    inspectView(...q.at(q.doorX, -1.1), q.yaw, 0.08)
    window.skipDrawing = true
    for (let i = 0; i < 3; i++) window.advance()
    const f = q.storeys[spot.upstairs], a = f.up || f.down
    ;[x, z] = q.at(a.stepX, a.stepZ)
    level = q.viewAt([0, f.y, 0])[1]
    if (spot.middle) {
      // Under the beam that runs from side to side.
      inspectView(x, z, 0, 0.08, false, level)
      for (let i = 0; i < 4; i++) window.advance()
      const s = G.place.shell(G.p), i = (s.left + s.right) / 2, k = (s.back + s.front) / 2
      ;[x, z] = [s.o[0] + s.u[0] * i + s.v[0] * k, s.o[1] + s.u[1] * i + s.v[1] * k]
    }
  } else if (spot.shop) {
    const r = G.place.district.rooms.find((r) => r.key === spot.shop)
    ;[x, , z] = r.transform([0, 0, -1.6])
  } else if (spot.lane) {
    const m = G.place.root.matrixWorld.elements, [i, k] = spot.lane
    x = m[0] * i + m[8] * k + m[12]
    z = m[2] * i + m[10] * k + m[14]
  } else [x, z, level = 0] = spot.at
  const rows = []
  for (const turn of turns) {
    inspectView(x, z, (turn * Math.PI) / 180, 0.1, false, level)
    window.skipDrawing = true
    for (let i = 0; i < 16; i++) window.advance()
    window.skipDrawing = false
    window.advance()
    const chest = G.p.clone()
    chest.y += 1.3 * G.will.root.scale.y
    // Another person may stand between them. Nothing else may.
    const people = window.playtest.people().slice(1).filter((m) => m.shown && Math.hypot(m.x - G.p.x, m.z - G.p.z) < 4.5).length
    // How much of the middle of the picture is taken by things well short of him.
    const canvas = document.getElementById('world'), eye = window.debugGame().cam
    const reach = Math.hypot(eye[0] - G.p.x, eye[2] - G.p.z) * 0.62
    let near = 0, points = 0
    for (let a = 0.2; a < 0.81; a += 0.1)
      for (let b = 0.15; b < 0.71; b += 0.11) {
        points++
        if (finishCheck.depthAt(canvas.clientWidth * a, canvas.clientHeight * b) < reach) near++
      }
    rows.push({ turn, filled: near / points, boom: G.boom, shown: G.will.root.visible, covered: finishCheck.coveredAt(chest, 0.7), people, walls: roomView.open, share: roomView.share })
  }
  return { room: G.place.roomAt(x, z)?.name || G.place.entries.upper?.name, rows }
}, [spot, turns])

async function look(place, spots) {
  await g.open(place)
  await g.set({ hud: false })
  let passed = 0
  for (const spot of spots) {
    const { room, rows } = await round(spot)
    assert(room, 'no room at ' + JSON.stringify(spot))
    for (const r of rows) {
      const where = `${place}, ${room}, facing ${r.turn}: ${JSON.stringify(r)}`
      assert(r.shown, 'Will is hidden in ' + where)
      assert(r.boom >= 1.85 && r.share === 1, 'the camera is too near in ' + where)
      if (r.people) continue
      assert(!r.covered, 'something covers Will in ' + where)
      assert(r.filled < 0.35, 'something near fills the picture in ' + where)
    }
    passed += rows.filter((r) => r.walls).length
  }
  assert(passed > 0, 'no wall was ever passed in ' + place)
  assert.deepEqual(g.errors, [])
}

try {
  await look('city', [{ house: 1, upstairs: 1 }, { house: 1, upstairs: 2 }, { house: 1, upstairs: 2, middle: true }, { house: 4, upstairs: 1 }, { shop: 'stationer' }, { shop: 'mercer' }])
  // Out in the street again the walls are whole.
  await g.at(-6, 5, 90, 0.08)
  await g.steps(20)
  assert.deepEqual(await g.page.evaluate(() => [roomView.open, roomView.share]), [0, 0])
  await look('helen', [
    { at: [-24, -7, 3.2] }, { at: [-23.86, -9.03, 3.2] }, { at: [-43.4, 24, 0.04] }, { at: [-40.59, 15.34, 0.04] }, { at: [-46.3, 18, 0.04] }, { at: [-48, 12, 0.04] },
    { at: [-48, 12, 4.04] }, { at: [-50, 7.4, 1.1] }, { at: [-32, 29, 0.04] }, { at: [-43.5, 8, 0.04] },
  ])
  await look('windsor', [
    { at: [16, 4.5, 0.04] }, { at: [27, 14, 0.04] }, { at: [5, 13, 0.04] }, { at: [5, 2, 4.2] }, { at: [-3, 4, 4.2] },
    { at: [-22.9, -5, 4.2] }, { at: [-35.5, -1.5, 4.2] }, { at: [-15, 3, 4.2] },
  ])
  await look('bank', [{ lane: [-8.5, 12] }, { lane: [-5.2, 9] }])
  console.log('Will is in plain sight indoors, facing every way, in the City, Crosby Place, Windsor and the Crow.')
} finally {
  await g.close()
}
