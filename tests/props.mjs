// Requires review/cheap-map.json from the built City. Exercise the actual
// 60 Hz traveller and rig rather than calling isolated trajectory helpers.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { streetProps } from '../src/play/props.js'
import { community } from '../src/cheap/clock.js'
import { makePerson } from '../src/players.js'
import { pose } from '../src/lab/performance.js'

const map = JSON.parse(readFileSync('review/cheap-map.json'))
const actor = makePerson('will', 36)
const nil = () => {}
function start(wall = null, prior = null) {
  const g = new T.Group()
  const world = community({
    seed: 1593,
    player: actor.profile,
    solids: wall ? [...map, wall] : map,
    memories: {},
    announce: nil,
    effect: nil,
    hit: nil,
    hear: nil,
    record: nil,
  })
  if (prior) world.restore(prior)
  const { will, folk } = world
  const f = { actor, shadow: new T.Object3D(), soles: [{}, {}], body: {} }
  for (const s of folk) s.away = true
  const props = streetProps(g, world, actor, { say: nil, heading: () => 0 }, nil)
  function step(n = 1) {
    for (let i = 0; i < n; i++) {
      world.step({ x: 0, z: 0 })
      pose(f, will)
      props.step()
    }
  }
  function pick(kind, x, z) {
    world.warp(x, z, Math.PI)
    step()
    const action = props.near()
    assert(action, kind + ' reachable')
    action[1]()
    step(29)
    assert.equal(props.held, kind)
  }
  function hands() {
    const mesh = g.children[2 * will.props.index]
    for (const l of actor.limbs) {
      if (l.d !== -1 && props.held !== 'barrel') continue
      const hand = l.wrist.localToWorld(new T.Vector3(-0.016 * l.d, -0.083, 0.006))
      const grip = mesh.localToWorld(
        props.held === 'barrel'
          ? new T.Vector3(l.d * 0.224, -0.027, -0.019)
          : new T.Vector3(0.008, props.held === 'broom' ? -0.308 : -0.274, 0),
      )
      assert(hand.distanceTo(grip) < 0.015, 'hand on ' + props.held)
    }
  }
  function stand(x, z) {
    const s = world.sim.byName.Wat
    Object.assign(s, { x, z, angle: 0, stay: 999, away: false })
    return s
  }
  return { world, props, step, pick, hands, stand }
}

const thrower = start()
thrower.pick('barrel', 4.67, -26.52)
thrower.hands()
const stored = JSON.parse(JSON.stringify(thrower.world.snapshot()))
const back = start(null, stored)
assert.equal(back.props.held, 'barrel')
back.step()
back.hands()
back.props.act()
let high = 0
const cask = back.world.will.props.items[0]
for (let i = 0; i < 360; i++) {
  back.step()
  if (back.props.held) back.hands()
  high = Math.max(high, cask.y)
}
assert(high > 1.24 && high < 1.63)
assert(cask.z < -33 && cask.roll > 6)
assert(!cask.active && Math.abs(cask.y - 0.236) < 0.002)

const blocked = start({ x: 3, X: 7, z: -30, Z: -29.97, high: true })
blocked.pick('barrel', 4.67, -26.52)
blocked.props.act()
for (let i = 0; i < 240; i++) {
  blocked.step()
  const p = blocked.world.will.props.items[0]
  assert(p.z >= -29.97 + 0.232, 'barrel cannot pass through a thin wall')
}

for (const [kind, x, z] of [
  ['barrel', 4.67, -26.52],
  ['broom', 5.11, -26.52],
  ['club', 5.23, 12.59],
]) {
  const game = start()
  game.pick(kind, x, z)
  game.hands()
  const s = game.stand(x, z - (kind === 'barrel' ? 3.8 : 1.04))
  game.props.act()
  let hit = false
  const before = s.memory.wrong
  for (let i = 0; i < 65; i++) {
    game.step()
    if (game.props.held) game.hands()
    if (s.react && Math.hypot(s.vx, s.vz) > 0.2) hit = true
  }
  assert(hit, kind + ' elicits a physical recoil')
  assert.equal(s.memory.wrong, before + 1, 'one reaction per impact')
  if (kind !== 'barrel') {
    game.props.drop()
    game.step(100)
    assert.equal(game.props.held, null)
  }
}
console.log('Prop grips, save, arc, roll, settling, wall rebound and three physical reactions passed.')
