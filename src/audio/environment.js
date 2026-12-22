import { toLocal, frame } from '../world/thames.js'
import { bay, bridgeDeck, bridgeHeight, bridgeZ, drawbridge, nonsuch, stoneGate } from '../bridge/plan.js'
import { parish } from './bells.js'
import { paulsHead, wharfEdge } from '../south/plan.js'
const { abs, min, max, sin, cos, hypot } = Math
export const clamp = (n) => max(0, min(1, n))
export function placement(p, yaw, source) {
  const x = source.x - p.x, z = source.z - p.z
  return {
    gain: 1 / (1 + 0.145 * hypot(x, z)),
    pan: Math.tanh((x * cos(yaw) + z * sin(yaw)) * 0.31),
  }
}
export function floorAt(district, room, x, z, onDeck) {
  if ((!district || district.id === 'city') && bridgeDeck(x, z)) {
    const span = (x - frame.x) / bay
    return span >= drawbridge && span < nonsuch[0] ? 'wood' : 'stone'
  }
  if (onDeck) return 'wood'
  if (room) {
    if (
      district?.house &&
      ['kitchen-court', 'hall', 'passage', 'foregate', 'bay', 'kitchen', 'vestibule'].includes(room)
    )
      return 'stone'
    if (room === 'farm' || room === 'bakehouse') return 'stone'
    if (room === 'chamber' && abs(x + 24.557) < 0.58 && abs(z + 6.464) < 1.015) return 'mat'
    return 'wood'
  }
  if (district) return district.surface(x, z)
  // Bankside, in its own numbers: the piers, the lane and the quay.
  ;[x, z] = toLocal(x, z)
  if (z < 0) return 'wood'
  return z > 5 && abs(x + 0.066 * sin(0.87 * z) + 0.22 * cos(0.45 * z) + 0.33) < 1.6 ? 'dirt' : 'stone'
}

// Bias the early reflections near masonry. At each end of an arch the
// longer tail fades over the last steps, leaving the open street audible.
export function surroundings({ district, p, room, weather, period, ride, yaw, writing, t, deck, houseFire, hour, day, entries }) {
  const id = district?.id || 'bank'
  const city = id === 'city',
    home = id === 'helen' || id === 'magpie',
    bank = id === 'bank'
  // Both shores share the survey coordinates of the bridge and the bells.
  // Shops, the inn and the wharves on Bankside keep their own local axes.
  const church = parish(id, p, yaw, hour)
  const bridge = city || bank
    ? clamp(1 - max(abs(p.z - bridgeZ) - 3, frame.x - p.x, p.x - wharfEdge, 0) / 16)
    : 0
  const span = (p.x - frame.x) / bay
  const under = bridge && p.x >= frame.x && p.x <= wharfEdge && p.y < bridgeHeight(p.x, bridgeZ) - 0.8
  const gate = ([a, b]) => clamp(1 + min(span - a, b - span) * bay / 2)
  const bridgeArch = bridge * (under ? 1 : max(gate(stoneGate), gate(nonsuch)))
  // The pumping wheels are on the upstream face at the north end.
  // The corn mills at the south end have a slower beat.
  const mill = span < 4
  const wheel = { x: frame.x + (mill ? 1 : 9) * bay, z: bridgeZ - (mill ? 11.6 : 6.6) }
  const wheelNear = city || bank ? clamp(1 - hypot(p.x - wheel.x, p.z - wheel.z) / 26) : 0
  const wheelPan = placement(p, yaw, wheel).pan
  const [x, z] = bank ? toLocal(p.x, p.z) : [p.x, p.z]
  if (bank) yaw -= Math.PI / 2
  const fields = !(city || home || bank || id === 'windsor')
  const near = (u, v, r) => clamp(1 - hypot(x - u, z - v) / r)
  const pan = (u, v) => Math.tanh(((u - x) * cos(yaw) + (v - z) * sin(yaw)) * 0.18)
  const portal = (u, v, w, d) => clamp(min(w + 1 - abs(x - u), d + 0.75 - abs(z - v)) * 0.79)
  const arch = room ? 0 : bridgeArch || (home ? portal(-53.34, 0, 3, 1.27) : city ? portal(0, -73.5, 5.35, 1.225) : 0)
  const narrow = city
    ? z < -77
      ? 0.24
      : z < -52
        ? 0.78
        : 0.49
    : home
      ? x < -51
        ? 0.65
        : 0.32
      : bank && abs(x) < 4.3 && z > 8
        ? 0.62
        : 0.09
  const smithfield = city ? max(near(211, -326, 46), near(248, -317, 40), near(292, -350, 34)) : 0
  const market = city ? max(near(2, 1, 60), near(-150, 48, 38), near(-238, 88, 38), near(-28, 180, 38), near(75, -228, 38)) : 0
  const street = bridge ? (under || ride ? 0 : bridge * 0.55) : home
    ? clamp((-x - 34) / 20)
    : city
      ? max(0.24, smithfield, market, 0.61 * clamp((z + 86) / 44))
      : bank
        ? 0.7 * clamp(z / 9)
        : id === 'edge'
          ? 0.27
          : 0.06
  // The Thames is heard on Bankside's quay, and in the City from Thames
  // Street down to the wharf.
  const river = ride ? 1 : bank
    ? clamp(1 - z / 22)
    : city
      ? 0.8 * clamp(1 - (x - wharfEdge) / 26)
      : id === 'hamlet'
        ? near(6.8, -5.4, 17) * 0.55
        : 0
  const riverPan = ride || bridge || (p.x < wharfEdge && p.x > frame.x)
    ? 0 : bank ? pan(x, -3) : city ? pan(wharfEdge - 3, z) : pan(6.8, -5.4)
  const quay = !ride && !bridge && (city || bank) ? clamp(1 - abs(bank ? z : x - wharfEdge) / 19) : 0
  // Let work carry into the street through just the nearest open door.
  // Look only at rendered doorways and the handful of fixed interiors.
  let trade = room, tradePan = 0, tradeGain = room ? 1 : 0
  function listenAt(q) {
    if (q.key === 'house' || q.swing < 0.55 || hour < q.opens || hour >= q.closes) return
    const u = q.x + (q.doorX || 0) * cos(q.a)
    const v = q.z - (q.doorX || 0) * sin(q.a)
    const amount = 0.57 * near(u, v, 8)
    if (amount > tradeGain && (x - u) * sin(q.a) + (z - v) * cos(q.a) > -0.3) {
      trade = q.key
      tradePan = pan(u, v)
      tradeGain = amount
    }
  }
  if (!room) {
    for (const q of district?.rooms || []) if (q.lighting) listenAt(q)
    for (const q of (entries || district?.entries)?.active || []) listenAt(q)
  }
  // Point the sound of work at the table in each furnished room.
  if (room === 'hall' || room === 'bay') tradePan = pan(-39.37, 22.93)
  if (room === 'parlour') tradePan = pan(-49.17, 12.26)
  if (room === 'greatChamber') tradePan = pan(-46.59, 12.38)
  if (room === 'kitchen') tradePan = id === 'windsor' ? pan(x > 16 ? 20.46 : 11.54, 4.332) : pan(-29.95, 27.51)
  if (room === 'kitchen-court' || (id === 'helen' && room === 'passage')) {
    const [u, v] = id === 'windsor' ? [16, 7] : [-35.4, 30]
    trade = 'kitchen'
    tradeGain = 0.57 * near(u, v, 9)
    tradePan = pan(u, v)
  }
  const hearth =
    room === 'hall' || room === 'bay'
      ? [-37.25, 16.25]
      : room === 'gallery'
        ? [-30.5, -0.95]
        : room === 'chamber'
          ? [-22.69, -9.45]
          : room === 'paulshead'
            ? [paulsHead.x, paulsHead.z + paulsHead.depth - 1.1]
            : bank && room === 'inn'
              ? [-12.1, 11.8]
              : null
  const fire = hearth
    ? 0.32 + 0.68 * near(...hearth, 6)
    : ['inn', 'bakehouse', 'farm', 'kitchen'].includes(room)
      ? 0.78
      : 0
  const flame = houseFire && !ride && (bank ? toLocal(houseFire.x,houseFire.z) : [houseFire.x,houseFire.z])
  return {
    id,
    x,
    z,
    t,
    room,
    writing,
    ride,
    deck,
    arch,
    narrow,
    street,
    river,
    fields,
    fire: flame ? max(fire,1.65*near(...flame,14)) : fire,
    firePan: flame ? pan(...flame) : hearth ? pan(...hearth) : -0.25,
    ...church,
    hour, day, bridge, wheelNear, wheelPan, mill, riverPan, quay,
    smithfield, smithPan: pan(212, -304),
    trade, tradePan, tradeGain,
    rain: weather === 2,
    night: period === 2,
    period,
    surface: floorAt(district, room, p.x, p.z, deck),
    tune: room || home || period === 2 ? 'home' : city ? 'city' : bank ? 'river' : 'fields',
  }
}
