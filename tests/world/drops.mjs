// What people and animals let fall (src/town/drops.js): in the City and on
// Bankside a hard bump makes a basket and an armful of books go, a brush does
// not, they fall and come to rest on the ground, their owner is not drawn
// holding them near or far and has them again, and nothing is spent while
// nothing is down. A dog's bone is checked without a browser.
import assert from 'node:assert/strict'
import * as T from 'three'
import { start } from '../kit.mjs'
import { pets } from '../../src/creatures/dogs.js'
import { stir } from '../../src/london/stir.js'
import { landings } from '../../src/bridge/plan.js'
import { frame } from '../../src/world/thames.js'

// ---- A dog and its bone ------------------------------------------------------
{
  const root = new T.Group()
  const herd = pets(root, { seed: 4, ground: () => 0, dogs: [{ at: [0, 0], r: 1, n: 24 }], free: () => true })
  const d = herd.dogs.find((q) => q.mouth)
  assert.ok(d, 'some dogs carry something')
  let piece = null
  const off = stir.on((e) => {
    if (e.kind !== 'drop') return
    e.piece = { x: e.x, z: e.z, gone: false }
    if (e.by === d) piece = e.piece
  })
  const will = { x: 30, z: 30, speed: 0 }
  let t = 0
  const step = (n, threats = []) => {
    for (let i = 0; i < n; i++) herd.update((t += 1 / 60), 1 / 60, will, threats)
  }
  step(30)
  assert.ok(d.mouth.full, 'held while all is quiet')
  step(2, [{ x: d.x + 0.3, z: d.z, reach: 1.2 }])
  assert.ok(piece && !d.mouth.full, 'a runner makes the dog drop it')
  for (let i = 0; i < 60 * 30 && !d.mouth.full; i++) step(1)
  assert.ok(d.mouth.full && piece.gone, 'and it snatches it back')
  off()
  herd.dispose()
  console.log('a dog drops its ' + d.mouth.kind + ' and fetches it')
}

// ---- People in two places ----------------------------------------------------
const game = await start({ hmr: false, size: [800, 560] })
const { page } = game
page.setDefaultNavigationTimeout(180000)
page.setDefaultTimeout(180000)

const inGame = (fn, arg) =>
  page.evaluate(`(async () => { const { G } = await import('/src/game/session.js'); return (${fn})(G, ${JSON.stringify(arg ?? null)}) })()`)
const drops = () => inGame((G) => G.town.drops.debug())

// A man with a basket or an armful of books, standing where we say.
const admit = (what, at, key) =>
  inGame(
    (G, [what, at, key]) => {
      const t = G.town
      const src = t.world.sim.people.find((p) => p.index && !p.d.female && p.d.age > 20 && p.d.age < 50)
      const d = { ...src.d, carry: what === 'basket' ? 'basket' : 'none', aid: 'none', outer: 'none', name: key, streetDetail: true }
      const s = t.admit({ id: key, name: key, job: what === 'books' ? 'books' : 'local', carry: what === 'books', profile: d, stops: [{ x: at.x, z: at.z, a: 0, seconds: 999, action: 'idle' }] })
      s.x = at.x
      s.z = at.z
      s.firm = false
      window.one = s
      return { x: s.x, z: s.z }
    },
    [what, at, key],
  )
const held = () =>
  inGame((G) => {
    const s = window.one
    const actor = G.town.actorFor(s)
    const bone = s.close && actor?.root.getObjectByName('Held')
    return { close: !!s.close, bone: bone ? bone.scale.x : null, worn: G.town.worn(s), mask: s.dropped?.mask ?? 0 }
  })

// `node tests/world/drops.mjs bank` checks one place alone.
const places = process.argv.slice(2)
for (const place of places.length ? places : ['city', 'bank']) {
  await game.open(place)
  await game.steps(30)
  // Open ground near where the walk begins.
  const spot = await inGame((G) => {
    const t = G.town, w = t.world.will
    for (let r = 0; r < 80; r += 1)
      for (let a = 0; a < 6.3; a += 0.4) {
        const x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r
        let ok = true
        for (let k = -10; k <= 14 && ok; k++) for (const dx of [-1.8, -0.9, 0, 0.9, 1.8]) ok &&= t.world.road.clear({ x: x + dx, z: z - k * 0.25 }, 0.35)
        if (ok) return { x, z }
      }
  })
  assert.ok(spot, place + ': open ground')

  // A walk into someone is a brush; a run is not.
  const meet = async (what, run, key, aside = 0.5) => {
    await inGame((G) => G.town.drops.clear())
    await game.at(spot.x, spot.z + 3, 0, 0.3)
    await game.steps(10)
    await admit(what, spot, key)
    await game.steps(20)
    const at = await inGame(() => [window.one.x, window.one.z])
    // A brush is a shoulder caught in passing.
    await game.at(at[0] + (run ? 0 : aside), at[1] + (run ? 1.3 : 0.9), 0, 0.3)
    await game.steps(3)
    if (run) await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    let spill = null, met = false
    for (let i = 0; i < 90 && !spill && !(met && !run); i++) {
      await game.steps(1)
      spill = (await drops()).spills.find((q) => q.name === key)
      met = await inGame(() => !!window.one.react)
      if (!run && i > 45) break
    }
    await page.keyboard.up('w')
    if (run) await page.keyboard.up('Shift')
    return { spill, met }
  }

  for (const what of ['basket', 'books']) {
    // They may shift their feet as he comes, so he tries a little nearer.
    let soft
    for (const aside of [0.5, 0.42, 0.36]) {
      if (soft) await inGame((G) => G.town.dismiss(window.one))
      soft = await meet(what, false, what + '-soft' + aside, aside)
      if (soft.met || soft.spill) break
    }
    assert.ok(soft.met, place + ': the walk touches them')
    assert.ok(!soft.spill, place + ': a brush drops nothing')
    await inGame((G) => G.town.dismiss(window.one))

    const hard = await meet(what, true, what + '-hard')
    assert.ok(hard.spill, place + ': a run into them drops the ' + what)
    assert.equal(hard.spill.by, 'will')
    const first = (await drops()).pieces.filter((p) => p.owner === what + '-hard')
    assert.ok(first.length >= 3, place + ': pieces')
    await game.steps(2)
    const near = await held()
    assert.ok(near.close, place + ': drawn near')
    if (what === 'basket') assert.ok(near.bone < 0.01, place + ': the hand is empty')

    // They fall: up or along at first, then all down and still.
    let fell = false
    for (let i = 0; i < 40; i++) {
      await game.steps(2)
      fell ||= (await drops()).pieces.some((p) => p.vy < -1)
    }
    const down = (await drops()).pieces.filter((p) => !p.collected)
    assert.ok(fell, place + ': they fall')
    for (const p of down) {
      assert.ok(Math.abs(p.off) < 0.03, place + ': ' + p.shape + ' on the ground, not ' + p.off.toFixed(3))
      assert.ok(!p.wall, place + ': ' + p.shape + ' not in a wall')
    }

    // The owner gathers them and has them again.
    let again = false
    for (let i = 0; i < 80 && !again; i++) {
      await game.steps(30)
      again = await inGame(() => !window.one.dropped)
    }
    assert.ok(again, place + ': they have their ' + what + ' again')
    await game.steps(2)
    const after = await held()
    if (what === 'basket' && after.close) assert.ok(after.bone > 0.9, place + ': in the hand again')
    await inGame((G) => G.town.dismiss(window.one))
    console.log(place + ': the ' + what + (what === 'books' ? ' go' : ' goes') + ' at a run, not at a brush, and ' + (what === 'books' ? 'are' : 'is') + ' gathered up')
  }

  // Far off the crowd draws them: empty-handed there too, and still when
  // they come near enough to have a model of their own.
  await inGame((G) => G.town.drops.clear())
  await game.at(spot.x, spot.z + 3, 0, 0.3)
  await game.steps(5)
  await admit('basket', spot, 'far')
  const move = (at) => inGame((G, at) => void Object.assign(window.one, { x: at.x, z: at.z, plan: null }), at)
  let seen = null
  for (const ahead of [16, 22, 28, 34]) {
    await move({ x: spot.x, z: spot.z - ahead })
    await game.steps(3)
    seen = await held()
    if (!seen.close && seen.worn) break
  }
  assert.ok(!seen.close && seen.worn?.carry === 'basket', place + ': the crowd draws the basket, ' + JSON.stringify(seen))
  const let_go = await inGame((G) => {
    const s = window.one
    for (let k = 0; k < 40; k++) {
      s.serial = k
      if (G.town.drops.jolt(s, 0.3, -1, 1.15, 3.6, 'thing')) return true
    }
    return false
  })
  assert.ok(let_go, place + ': startled')
  await game.steps(2)
  seen = await held()
  assert.equal(seen.worn.carry, 'none', place + ': and not once it has gone')
  // Brought up beside Will, they are given a model: it has empty hands too.
  for (let i = 0; i < 40 && !seen.close; i++) {
    await move({ x: spot.x + 0.7, z: spot.z + 2.4 })
    await game.steps(3)
    seen = await held()
  }
  assert.ok(seen.close && seen.mask, place + ': given a model while the basket is down, ' + JSON.stringify(seen))
  assert.ok(seen.bone < 0.01, place + ': nor close to')
  console.log(place + ': drawn empty-handed far off and near')
}

// At the edge of a quay a basket goes into the river. It floats, and its
// owner stays on the stones.
if (!places.length || places.includes('bank')) {
  const quay = { x: frame.x - 0.5, z: landings[0].z }
  await game.at(quay.x - 3.5, quay.z, 90, 0.15)
  await admit('basket', quay, 'quay')
  await game.steps(5)
  const went = await inGame((G) => {
    const s = window.one
    for (let k = 0; k < 40; k++) {
      s.serial = k
      if (G.town.drops.jolt(s, 1, 0, 1.3, 5, 'thing')) return true
    }
  })
  assert.ok(went, 'the basket goes')
  let out = -Infinity
  for (let i = 0; i < 12; i++) {
    await game.steps(40)
    out = Math.max(out, await inGame(() => window.one.x))
  }
  const afloat = (await drops()).pieces.filter((p) => p.mode === 'float')
  assert.ok(afloat.length > 3, 'it floats, with what was in it')
  assert.ok(out < frame.x + 0.1, 'nobody walks out after it: ' + (out - frame.x).toFixed(2))
  await inGame((G) => G.town.dismiss(window.one))
  console.log('bank: a basket knocked into the river floats off, and its owner stays on the quay')
}

// Nothing down, nothing spent.
const cost = await inGame((G) => {
  G.town.drops.clear()
  const t = performance.now()
  for (let i = 0; i < 100000; i++) {
    G.town.drops.step(1 / 60)
    G.town.drops.render()
  }
  return performance.now() - t
})
assert.ok(cost < 60, 'idle steps: ' + cost.toFixed(1) + ' ms for 100000')
console.log('100000 idle steps in ' + cost.toFixed(1) + ' ms')
assert.deepEqual(game.errors, [])
await game.close()
