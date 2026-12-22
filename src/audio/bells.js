// Positions follow the game survey. The pitches and changes are invented.
// Keep a single source across the seams between the two riverbanks and
// between St Helen's and the City.
import { monuments } from '../london/plan.js'
import { boroughBuildings } from '../london/borough.js'
import { toAtlas, regions } from '../world/atlas.js'
import { crossing } from '../world/sites.js'
import { toWorld } from '../world/thames.js'

const bow = { name: 'Bow', x: -24, z: 9, pitch: 146.8 }
const towers = [
  bow,
  { name: 'St Paul’s', x: crossing[0], z: crossing[1], pitch: 110 },
  ...[...monuments, ...boroughBuildings]
    .filter((q) => q.kind.startsWith('church:') || q.kind === 'temple')
    .map(({ name, x, z }, i) => ({ name, x, z, pitch: [220, 174.6, 207.7, 155.6, 185, 233.1][i % 6] })),
]
function church(name, [x, z], pitch) {
  towers.push({ name, x, z, pitch })
}
church('St Helen’s', toAtlas('helen', -53.34, 0), 196)
church('St Saviour’s', toWorld(127, 41), 130.8)
church('St Mary’s', toAtlas('village', 18, -22.2), 246.9)
church('Windsor', toAtlas('windsor', -32, 28), 164.8)

export function parish(id, p, yaw, hour) {
  const [x, z] = regions[id] ? toAtlas(id, p.x, p.z) : [p.x, p.z]
  const angle = yaw + (regions[id]?.turn || 0)
  // Bow's great bell carries further at nine in the evening.
  let best = bow
  let dist = (bow.x - x) ** 2 + (bow.z - z) ** 2
  if (Math.floor(hour) !== 21 || dist > 220 ** 2) {
    for (const q of towers) {
      const d = (q.x - x) ** 2 + (q.z - z) ** 2
      if (d < dist) {
        best = q
        dist = d
      }
    }
  }
  const reach = Math.sqrt(dist)
  const across = (best.x - x) * Math.cos(angle) + (best.z - z) * Math.sin(angle)
  return {
    parish: best.name,
    bellPitch: best.pitch,
    bellNear: 1 / (1 + dist / 64 ** 2),
    bellPan: (0.78 * across) / (12 + reach),
  }
}

// Clapper attack, hum and upper partials. Let the hum outlast the strike.
export function bell(hit, f, gain, pan, span = 1, delay = 0) {
  hit(f * 8.1, f * 2.91, gain * 2.1, 0.103, pan, delay, 1.6, 0.001)
  for (const [ratio, amp, seconds] of [
    [0.5, 0.46, 8.3], [1, 0.62, 7.2], [1.004, 0.24, 5.7],
    [1.187, 0.42, 5.6], [1.51, 0.37, 4.4], [2.02, 0.54, 4.7],
    [2.71, 0.31, 2.5], [3.98, 0.19, 1.9], [5.47, 0.14, 1.6],
  ]) hit(ratio * f, ratio * f * 0.998, gain * amp, seconds * span, pan, delay, 0, 0.0025)
}

// Use the game's clock for the change and the audio clock for the strokes.
// A journey or a load may cross hours. Only sound a single arrival.
const changes = [
  [[0, 1], [1.24, 1.5], [2.41, 1.25], [3.85, 1]],
  [[0, 1], [1.84, 1.25], [3.72, 1]],
  [[0, 1], [2.86, 1]],
]
export function bells(hit) {
  let previous, last = -Infinity, nearAt = Infinity, pending = []
  return (e, t) => {
    const hour = Math.floor(e.hour)
    const period = previous && previous.period !== e.period
    const passed = previous && hour === Math.floor(previous.hour) + 1 && e.hour - previous.hour < 0.1
    if (!previous || previous.parish !== e.parish) {
      pending = []
      nearAt = t + 2.8
    }
    previous = e
    const local = e.bellNear > 0.33 && t >= nearAt && t - last > 80
    if (period || passed || local) {
      const late = passed && hour === 21 && e.parish === 'Bow'
      const pattern = period ? changes[e.period] : late ? [[0, 1], [2.7, 1], [5.4, 1]] : [[0, 1]]
      pending = pattern.map(([offset, ratio]) => ({ at: t + offset, ratio }))
      last = t
    }
    while (pending.length && pending[0].at <= t) {
      const { at, ratio } = pending.shift()
      if (t - at > 0.35) continue
      const level = (e.room ? 0.32 : 1) * (0.018 + 0.056 * e.bellNear)
      bell(hit, e.bellPitch * ratio, level / ratio, e.bellPan)
    }
  }
}
