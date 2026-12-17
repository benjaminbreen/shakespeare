import { roll } from '../src/people.js'
import { worker } from '../src/lab/work-pose.js'
import { writing } from '../src/lab/desk.js'
import { trades as art } from '../src/lab/trades-arts.js'
import { trades as food } from '../src/lab/trades-food.js'
import { Group, Vector3 } from 'three'
import assert from 'node:assert/strict'
// The browser suite checks the images. Here we only need geometry.
const pen = new Proxy(
  {
    getImageData() {
      return { data: new Uint8Array(900 * 1180 * 4) }
    },
    createRadialGradient() {
      return pen
    },
  },
  { get: (o, k) => o[k] || (() => {}) },
)
global.Path2D = class {}
global.document = {
  createElement() {
    return { getContext: () => pen }
  },
}
let poses = 0
for (const seated of [true, false]) {
  const cast = roll.map((d) => worker(new Group(), d, seated))
  for (const job of [writing, ...food, ...art].filter((j) => j.seated === seated)) {
    const Y = seated ? 0.76 : 0.9
    const motion = job.build(new Group(), Y)
    let error = 0,
      low = 1,
      step = 0,
      prev = new Map()
    for (let j = 0; j <= 240; j++) {
      const t = (j / 240) * job.seconds,
        pose = motion(t)
      for (const { actor, animate } of cast) {
        const gap = animate(t, pose)
        error = Math.max(error, gap)
        for (const { elbow, wrist } of actor.limbs) {
          const e = elbow.getWorldPosition(new Vector3()),
            v = wrist.getWorldPosition(new Vector3())
          if (prev.has(elbow)) step = Math.max(step, prev.get(elbow).distanceTo(e))
          prev.set(elbow, e)
          if (e.z >= 0.205) low = Math.min(low, e.y - Y)
          if (v.z >= 0.205) low = Math.min(low, v.y - Y)
          if ((e.z - 0.205) * (v.z - 0.205) < 0) {
            const y = e.y + ((v.y - e.y) * (0.205 - e.z)) / (v.z - e.z)
            low = Math.min(low, y - Y)
          }
        }
        poses++
      }
    }
    console.log(
      job.id,
      'wrist error',
      error.toFixed(4),
      'forearm clearance',
      low.toFixed(3),
      'peak elbow speed',
      ((step * 240) / job.seconds).toFixed(2),
    )
    assert(error < 0.002, job.id + ' hand too far from wrist')
    assert(low > 0.035, job.id + ' forearm near the worktop')
    assert((step * 240) / job.seconds < 2.2, job.id + ' elbow moved too far between samples')
  }
}
console.log('Poses checked', poses)
