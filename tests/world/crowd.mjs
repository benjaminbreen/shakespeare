// The crowd (src/town/crowd/throng.js) in the running game: on Cheapside, in
// Paul's Cross churchyard, on London Bridge, on Bankside and in Bishopsgate
// Street, with Will walking part of the way. Nobody may stand in a wall, a
// stall or another person, jump, or come or go where Will can see it.
// Somebody made a guest of the town keeps their looks, load and place. The
// numbers follow the hour.
//   node tests/world/crowd.mjs [name of a place]    SECONDS=30 for longer
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ out: 'review/crowd', size: [480, 300], hmr: false, hz: 60, log: () => {} })
// Where Will stands, which way he looks, and the fewest people a dry
// morning may have there.
const places = [
  ['Cheapside', 'city', 2, 60, 0, 220],
  ['Paul’s Cross churchyard', 'city', 10, -110, 180, 120],
  ['London Bridge', 'city', -262, -5, 270, 70],
  ['Bankside', 'bank', -361, -70, 0, 60],
  ['Bishopsgate Street', 'helen', -62, 35, 0, 40],
].filter(([name]) => !process.argv[2] || name.startsWith(process.argv[2]))
const wrong = []

function watch(seconds) {
  return game.page.evaluate(async (seconds) => {
    const { G } = await import('/src/game/session.js')
    const { cam } = await import('/src/game/stage.js')
    const throng = G.town.throng?.() || window.streetFolk.city.debug().crowd
    const { sim } = G.town.world, will = sim.people[0], { stands, hides } = throng
    const faults = {}, note = (kind, what) => (faults[kind] ??= []).push(what)
    // Seen: within a hundred metres, in the picture, and no house between.
    function seen(x, z) {
      const e = cam.position, m = cam.matrixWorld.elements, dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz)
      if (d > 100 || (dx * -m[8] + dz * -m[10]) / d < 0.6) return false
      const n = Math.ceil(d * 2)
      let hid = 0
      for (let i = 2; i < n - 1; i++) if (hides(e.x + (dx * i) / n, e.z + (dz * i) / n)) hid++
      return hid < 2
    }
    const before = new Map(), caught = new Map()
    let swaps = 0, most = 0, stood = 0, walked = 0, blind = 0, watching = 0, wronged = 0, agreed = 0
    for (let f = 0; f < 60 * seconds; f++) {
      // Will goes a little way up the street and stands again.
      const beat = f % 600
      if (beat === 200) dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW' }))
      if (beat === 440) dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW' }))
      // He turns about half-way, so that the street behind him has to fill.
      if (beat === 320) window.playtest.set({ yaw: G.yaw + Math.PI })
      window.advance()
      const now = new Set(throng.everyone)
      for (const a of now) {
        const q = a.guest || a, was = before.get(a)
        if (!was) {
          if (f && seen(q.x, q.z)) note('came in sight', [q.x, q.z, a.party.kind, f, throng.unseen(q.x, q.z), cam.position.x, cam.position.z])
          before.set(a, { x: q.x, z: q.z, guest: !!a.guest })
          continue
        }
        if (Math.hypot(q.x - was.x, q.z - was.z) > 0.14) note('jumped', [q.x - was.x, q.z - was.z, !!a.guest, was.guest])
        if (!!a.guest !== was.guest) {
          swaps++
          if (a.guest && (a.guest.d !== a.d || a.guest.job !== a.job || a.guest.loaded !== a.loaded || a.guest.carry !== a.carry)) note('changed', a.job)
        }
        was.x = q.x
        was.z = q.z
        was.guest = !!a.guest
      }
      for (const [a, was] of before) if (!now.has(a)) {
        if (seen(was.x, was.z)) note('went in sight', [was.x, was.z, was.guest, a.party.kind])
        before.delete(a)
      }
      if (f % 20) continue
      most = Math.max(most, now.size)
      // Whoever stands near Will can see what he does with his hands.
      const eyes = new Set(G.town.portraits().map((q) => q[3]))
      // The crowd's own idea of what he sees must agree with the picture.
      for (const a of now) if (!a.guest && seen(a.x, a.z)) throng.unseen(a.x, a.z) ? wronged++ : agreed++
      const near = (a) => !a.away && Math.hypot(a.x - sim.people[0].x, a.z - sim.people[0].z) < 7
      for (const a of now) if (!a.guest && near(a)) blind++
      for (const s of sim.people) if (s.index && near(s)) eyes.has(s.id) ? watching++ : note('sees nothing', [s.x, s.z, s.name])
      const people = [...[...now].filter((a) => !a.guest), ...sim.people.filter((s) => !s.away)]
      for (const a of people) {
        const p = (a.mind || a).party
        if (!p) continue
        // A stall may be set up where they stand, but then they move.
        if (stands(a.x, a.z, 0.12)) caught.delete(a.index)
        else {
          caught.set(a.index, (caught.get(a.index) || 0) + 1)
          if (caught.get(a.index) > 12) note('inside something', [a.x, a.z, p.kind + '.' + p.mode, !!a.mind])
        }
        a.speed > 0.2 ? walked++ : stood++
        // They may brush by one another, but not go on so for a second.
        for (const b of people) if (a.index !== b.index) {
          const pair = a.index + '/' + b.index
          if (Math.abs(a.x - b.x) < 0.2 && Math.hypot(a.x - b.x, a.z - b.z) < 0.2 && !(b.y > 1)) {
            caught.set(pair, (caught.get(pair) || 0) + 1)
            if (caught.get(pair) > 3) note('in one another', [a.x, a.z, Math.hypot(a.x - b.x, a.z - b.z), a.index, b.index])
          } else caught.delete(pair)
        }
      }
    }
    if (wronged > 0.02 * (wronged + agreed)) note('thought hidden', [wronged, agreed])
    if (blind > 0.1 * (blind + watching)) note('nobody to see', [blind, watching])
    return { most, swaps, share: walked / (walked + stood), faults: Object.fromEntries(Object.entries(faults).map(([k, v]) => [k, { times: v.length, some: v.slice(0, 6) }])) }
  }, seconds)
}
const count = () => game.page.evaluate(async () => {
  const { G } = await import('/src/game/session.js')
  const throng = G.town.throng?.() || window.streetFolk.city.debug().crowd
  return throng.everyone.length
})

try {
  let last = null
  for (const [name, id, x, z, heading, least] of places) {
    if (id !== last) await game.open(id)
    last = id
    await game.at(x, z, heading)
    await game.seconds(1.5)
    const found = await watch(+(process.env.SECONDS || 10))
    console.log(`${name}: ${found.most} in the crowd, ${found.swaps} changes to and from guests, ${Math.round(100 * found.share)} in a hundred walking`)
    if (found.most < least) wrong.push(`${name} has only ${found.most}`)
    for (const [kind, { times, some }] of Object.entries(found.faults)) {
      console.log('  ', kind, times, JSON.stringify(some, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)))
      wrong.push(`${name}: ${kind} ${times} times`)
    }
    if (name !== 'Cheapside') continue
    // The same street at dusk and at night, as Will finds it.
    const hours = [found.most]
    for (const hour of ['dusk', 'night']) {
      await game.time(hour)
      await game.at(x, z + 150, heading)
      await game.seconds(0.5)
      await game.at(x, z, heading)
      await game.seconds(1.5)
      hours.push(await count())
    }
    console.log('  morning, dusk and night:', hours.join(', '))
    if (!(hours[1] < 0.5 * hours[0] && hours[2] < 0.1 * hours[0])) wrong.push('the hours: ' + hours)
    await game.time('morning')
  }
} finally {
  await game.close()
}
assert.deepEqual(wrong, [])
