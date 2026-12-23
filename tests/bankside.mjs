// Exercise real street walls and doors. Running a route against a second,
// simplified list of buildings misses blocked signs, goods and doorways.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { frame, toWorld } from '../src/world/thames.js'

const game = await start({ out: 'review/southwark', size: [960, 580], hmr: false })
try {
  await game.open('bank')
  const report = await game.page.evaluate(async () => {
    const { bank, toWorld, toLocal } = await import('/src/places/bankside.js')
    const { streets, landmarks, bounds, core, roseDoor, maidenAt } = await import('/src/bankside/plan.js')
    const { borough, boroughStops } = await import('/src/london/borough.js')
    const country = await import('/src/country/index.js')
    const failures = []
    const open = (x, z) => bank.free(...toWorld(x, z), 0.3)
    function route(name, points) {
      for (let j = 1; j < points.length; j++) {
        const [x, z] = points[j - 1],
          [X, Z] = points[j]
        const steps = Math.ceil(5 * Math.hypot(X - x, Z - z))
        for (let i = 0; i <= steps; i++) {
          const a = x + ((X - x) * i) / steps,
            b = z + ((Z - z) * i) / steps
          if (!open(a, b)) {
            failures.push({ name, a, b })
            break
          }
        }
      }
    }
    for (const { name, points } of streets) route(name, points)
    for (const { name, points } of borough) route(name, points.map(p => toLocal(...p)))
    // Outside each end of Southwark the river runs on between open banks. Come
    // out of the water there, climb the bank and walk inland.
    for (const z of [-281, -261, 298, 318]) {
      if (!country.wet(-300, z)) failures.push({ name: 'No river past the end of Southwark', z })
      for (let x = -340; x > -415; x -= 0.2)
        if (!country.free(x, z, 0.3)) { failures.push({ name: 'Bank past the end of Southwark', x, z }); break }
    }
    for (const x of [-50,-33,-2,14,47,64]) {
      for (const side of [-4,4]) {
        if (!open(x, maidenAt(x) + side)) failures.push({ name:'Blocked plank bridge', x, side })
      }
    }
    for (const x of [-58,-26,23,56]) {
      for (const side of [-4,4]) {
        if (open(x, maidenAt(x) + side)) failures.push({ name:'Drain missing', x, side })
      }
    }
    route('West court passage', [
      [65.08, 18.65],
      [65.08, 22],
    ])
    route('East court passage', [
      [133.35, 73.08],
      [131, 73.08],
      [131, 61],
    ])
    route('Stage door', [
      [-2, 71],
      [-2, 64],
    ])
    route('Bridge approach', [
      [151.5, 1],
      [151.5, 31],
    ])
    // Flood from the original inn. All marked stops and the outside of
    // every door must be reachable, with no room interiors required.
    const width = (bounds.east - bounds.west) * 2 + 1
    const index = (x, z) => Math.round(x * 2) - 2 * bounds.west + width * Math.round(z * 2)
    const queue = [index(0, 14)]
    const seen = new Uint8Array(width * (2 * bounds.south + 1))
    seen[queue[0]] = 1
    for (let k = 0; k < queue.length; k++) {
      for (const offset of [-1, 1, width, -width]) {
        if ((offset === 1 && queue[k]%width === width-1) || (offset === -1 && queue[k]%width === 0)) continue
        const i = queue[k] + offset
        if (i < 0 || i >= seen.length || seen[i]) continue
        const x = (i % width) * 0.5 + bounds.west,
          z = Math.floor(i / width) * 0.5
        seen[i] = open(x, z) ? 1 : 2
        if (seen[i] === 1) queue.push(i)
      }
    }
    function reach(name, x, z) {
      if (seen[index(x, z)] !== 1) failures.push({ name, x, z })
    }
    for (const p of landmarks) reach(p.name, p.x, p.z)
    for (const [, name, [n,e]] of boroughStops) reach(name, ...toLocal(n,e))
    for (const q of bank.entries.lots) {
      reach(q.id, ...q.project(q.doorX, 1.27))
    }
    for (const id of ['bank.4115496093.1713.705', 'bank.1652806941.395.3061', 'bank.3010960243.-2417.725']) {
      if (!bank.entries.lots.some((q) => q.id === id)) failures.push('Missing address ' + id)
    }
    if (!roseDoor(-2, 64) || !roseDoor(0, 30.2)) failures.push('Rose entrance')
    if (open(bounds.west, 71) || open(core.east, 46) || open(143, core.south)) failures.push('Missing enclosure')
    return { failures, streets: streets.length + borough.length, doors: bank.entries.lots.length, area: queue.length / 4 }
  })
  console.log(report)
  assert.deepEqual(report.failures, [])
  assert.ok(report.area > 17500 && report.doors > 60)
  for (const [x, z, heading] of [
    [65.08, 19.41, 90],
    [132.6, 73.08, 180],
  ]) {
    await game.at(...toWorld(x, z), heading)
    await game.steps(15)
    await game.hold('w', 1.1)
    const state = await game.state()
    console.log(state.room, state.local)
    assert.ok(state.room, 'Could not enter the inn from ' + [x, z])
    await game.hold('s', 1.4)
    assert.ok(!(await game.state()).room, 'Could not return to the yard from ' + [x, z])
  }
  // This is one basement. Walk across it to the other exit and climb
  // into the service yard. A low ceiling has to contain the camera too.
  await game.at(...toWorld(77.3,35),180)
  assert.match(await game.prompt(), /Descend/)
  await game.key('e',12)
  const under = await game.state()
  assert.ok(under.room && under.p[1]<frame.y-3 && under.cam[1]<frame.y)
  if (process.argv.includes('--views')) await game.shot('Under the palace')
  await game.hold('w',2.35)
  console.log('Across the undercroft', (await game.state()).local)
  assert.match(await game.prompt(), /Climb to Winchester yard/)
  await game.key('e',6)
  const yard = await game.state()
  assert.ok(!yard.room && yard.local[0]>86 && yard.local[1]>-.1)
  // From the wharf and from the lanes behind it much of the City and of the
  // country beyond is left undrawn. None of that may have been in the picture,
  // nor from the fields, where more shows over the roofs.
  for (const [x, z, heading, least] of [[-362, -60, 90, 100], [-430, -150, 90, 100], [-400, 60, 90, 100], [-650, -60, 90, 0], [-560, 330, 80, 0], [-1250, -250, 80, 0]]) {
    await game.at(x, z, heading)
    await game.seconds(2)
    const left = await game.page.evaluate(async () => {
      const { renderer, scene, cam } = await import('/src/game/stage.js'), gl = renderer.getContext(), out = []
      window.skipDrawing = false
      window.advance()
      scene.traverse((o) => { if (o.isMesh && !o.layers.isEnabled(0)) out.push(o) })
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
      const picture = () => {
        renderer.setRenderTarget(null)
        renderer.render(scene, cam)
        const p = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p)
        return p
      }
      const a = picture()
      for (const o of out) o.layers.enable(0)
      const b = picture()
      for (const o of out) o.layers.disable(0)
      let n = 0
      for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12
      return { pieces: out.length, changed: n / (w * h) }
    })
    console.log('Left out at', x, z, left)
    assert.ok(left.pieces > least, 'the hidden City is drawn')
    assert.ok(left.changed < 0.0005, 'something that could be seen was left out')
  }
  // Past the middle of the river he is the City's, and it is all there again.
  await game.at(-290, 212, 90)
  await game.steps(20)
  assert.equal(await game.page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    if (!G.city) return 'still in Southwark'
    let n = 0
    G.district.root.traverse((o) => { if (o.isMesh && !o.layers.isEnabled(0)) n++ })
    return n
  }), 0)
  if (process.argv.includes('--views')) {
    await game.set({ hud: false })
    const world = (x, y, z) => [frame.x - z, frame.y + y, frame.z + x]
    for (const [name, x, y, z, X, Y, Z] of [
      ['Rose', -8, 3, 73, 0, 3.4, 56],
      ['Church', 105.6, 4, 55, 125, 6.6, 40],
      ['Gate', 89, 3, 59, 93, 5, 33],
      ['RoseWindow', 70, 4, 13, 86, 8, 22],
      ['Bear', -32, 2, 49, -29, 2, 37],
      ['Stable', 164, 2.5, 79, 171, 1.6, 66],
      ['High', 151.5, 3, 59, 151.5, 3, 11],
      ['Lane', 0, 2, 23, 0, 2.8, 46],
      ['West', -21, 3, 71, -66, 2.5, 71],
      ['Garden', 43, 3, 99, 32, 1, 92],
      ['Undercroft', 74, 2, 41, 81, 2, 34],
      ['Air', 20, 70, 90, 44, 1, 46],
    ]) {
      await game.at(...toWorld(x, z), 90, 0, true)
      await game.cam(world(x, y, z), world(X, Y, Z), 60, false)
      await game.shot(name)
    }
    await game.sheet('view', undefined, { columns: 3, width: 440 })
  }
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
