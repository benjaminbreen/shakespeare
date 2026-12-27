// The animals of a place, from one plain description: carts, pack horses and
// riders on its roads, droves of cattle or sheep, horses left standing at a
// door, hens, geese and pigs at their spots, dogs and cats. Every place asks
// in the same shape and gets back the same object; see README.md.
import { prepareTraffic, quiet } from './traffic.js'
import { finishBuild } from '../world/build.js'
import { livestockSteps } from './livestock.js'
import { droves } from './drove.js'
import { preparePets } from './dogs.js'
import { creatures as catalogue, foods, wares } from '../things/catalogue.js'
import { later, opening } from '../game/slices.js'

const { hypot, sin, cos } = Math

// What the pointer names, for every kind here.
const cards = {
  ...catalogue,
  cart: wares.cart,
  sacks: foods.sack,
  hay: foods.hay,
  barrels: foods.beer,
  water: catalogue.watercart,
  timber: catalogue.timber,
}
// How busy a road is by default, morning, dusk and night.
const usual = [1, 0.4, 0]

export function creatures(root, plan) {
  return finishBuild(prepareCreatures(root, plan))
}

export function* prepareCreatures(root, plan) {
  const seed = plan.seed || 1
  const ground = plan.ground
  const busy = plan.busy || [1, 1, 1]
  const roads = quiet() ? [] : (plan.roads || []).map((d) => ({ ...d, rate: [0, 1, 2].map((h) => (d.rate?.[h] ?? usual[h]) * busy[h]) }))
  const ways = roads.filter((d) => d.kind !== 'drove')
  const droveRoads = roads.filter((d) => d.kind === 'drove')
  let stock, drove
  const standing = quiet() ? [] : plan.standing || []
  const wanted = { cart: 0, pack: 0, rider: 0, ...plan.teams }
  // Enough teams for the standing places, at least.
  for (const s of standing) wanted[s.kind || 'cart'] = Math.max(wanted[s.kind || 'cart'], standing.filter((q) => (q.kind || 'cart') === (s.kind || 'cart')).length)
  const any = Object.values(wanted).some((n) => n > 0)
  const carts =
    any && (ways.length || standing.length)
      ? yield* prepareTraffic(root, {
          seed,
          ground,
          routes: ways,
          narrows: plan.narrows || [],
          standing,
          teams: wanted,
          extra: () => [...(stock?.movers || []), ...(drove?.movers || [])],
        })
      : null
  drove = droveRoads.length ? droves(root, { seed, ground, routes: droveRoads }) : null
  yield
  // The hens, geese and pigs, the dogs and the cats. As the game opens they
  // wait until the street is shown.
  let animals = null, attached = null, gone = false
  function* small() {
    const flocks = plan.stock?.length ? yield* livestockSteps(root, { seed, ground, flocks: plan.stock }) : null
    const pets = yield* preparePets(root, { seed, ground, dogs: plan.dogs || [], cats: plan.cats || [], followers: drove ? [drove.owner] : [] })
    if (gone) {
      flocks?.dispose()
      pets.dispose()
      return
    }
    stock = flocks
    animals = pets
    if (attached) {
      stock?.attach(attached.effect)
      animals.attach(attached.effect, attached.blocks)
    }
  }
  if (opening()) later(small)
  else yield* small()
  if (typeof location !== 'undefined' && location.search.includes('check')) {
    window.traffic = carts
    window.livestock = stock
    window.droves = drove
    window.pets = animals
  }
  let sim = null
  const loose = []
  return {
    traffic: carts,
    get stock() {
      return stock
    },
    droves: drove,
    get pets() {
      return animals
    },
    // The street's sim (people walk round the animals and Will cannot pass
    // through them), the sound player, and the place's solid boxes or a
    // function that gives them.
    attach(s, effect, blocks = []) {
      sim = s
      attached = { effect, blocks }
      carts?.attach(s, effect, blocks)
      stock?.attach(effect)
      drove?.attach(effect)
      animals?.attach(effect, blocks)
      if (s && !carts) s.movers = loose
      if (typeof location !== 'undefined' && location.search.includes('check')) window.creatureBlocks = typeof blocks === 'function' ? blocks : () => blocks
    },
    // will: { x, z, speed }; people: the sim's people; hour: 0 morning, 1
    // dusk, 2 night; dog: a place's own dog, which carts stop for.
    update(t, dt, will, people = [], hour = 0, dog = null) {
      const crowd = sim ? sim.people : people
      const teams = carts?.movers || []
      stock?.update(t, dt, will, crowd, teams)
      drove?.update(t, dt, will, crowd, teams, hour)
      carts?.update(t, dt, will, crowd, dog, hour)
      const threats = [{ x: will.x, z: will.z, reach: 1.1 + 0.6 * Math.min(1, (will.speed || 0) / 2) }]
      for (const p of crowd) if (p.index && !p.away && (p.speed || 0) > 1.8) threats.push({ x: p.x, z: p.z, reach: 1 })
      for (const b of carts?.movers || []) if (b.l > 0.5) threats.push({ x: b.x + sin(b.a) * b.l, z: b.z + cos(b.a) * b.l, a: b.a, reach: b.speed > 0.1 ? b.l + 1.5 : 0.8 })
      animals?.update(t, dt, will, threats)
      if (!carts) {
        loose.length = 0
        loose.push(...(stock?.movers || []), ...(drove?.movers || []))
      }
    },
    things() {
      return [...(carts?.things(cards) || []), ...(stock?.things(cards) || []), ...(drove?.things(cards) || []), ...(animals?.things(cards) || [])]
    },
    get movers() {
      return carts ? carts.movers : loose
    },
    dispose() {
      gone = true
      carts?.dispose()
      stock?.dispose()
      drove?.dispose()
      animals?.dispose()
    },
  }
}
void hypot
