// Measures the horse against the proportions of a real one, standing and at
// the walk, and prints the tables. Not a pass or fail check: run it when the
// horse's shape or gait is changed. node tests/anatomy.mjs [kind] [speed]
import * as T from 'three'
import { herd } from '../src/creatures/rig.js'
import { horse, horseKind, rider } from '../src/creatures/horse.js'

const kinds = process.argv[2] ? [process.argv[2]] : ['heavy', 'light', 'pony']
const deg = (a) => (a * 180) / Math.PI
const angle = (a, b, c) => {
  // The angle at b between a and c.
  const u = [a[1] - b[1], a[2] - b[2]],
    v = [c[1] - b[1], c[2] - b[2]]
  return deg(Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)))
}
const fromVertical = (a, b) => deg(Math.atan2(b[2] - a[2], a[1] - b[1]))
const f2 = (x) => x.toFixed(2)

for (const kind of kinds) {
  const spec = { ...horseKind(7, 'cart'), kind, height: 1.55, coat: 'bay' }
  const rig = herd(new T.Group(), 'x')
  const m = horse(rig, rig.top, spec)
  const f = m.field
  // Heights of the top line: highest surface over a span of z.
  const top = (z0, z1) => {
    let best = 0
    for (let z = z0; z <= z1; z += 0.01) best = Math.max(best, f.cast(0, 3, z, 0, -1, 0)[1])
    return best
  }
  const H = top(0.3, 0.44)
  const croup = top(-0.8, -0.2)
  const under = f.cast(0, 0.3, 0.3, 0, 1, 0)[1]
  const [lf, , , ] = [m.marks[1]]
  const lh = m.marks[0]
  // Point of shoulder and point of buttock: the front and back of the body at
  // the height of the shoulder joint and hip, off the middle line.
  const front = f.cast(0.15, lf.S[1], 1.2, 0, 0, -1)[2]
  const back = f.cast(0.1, lh.S[1] - 0.05, -1.5, 0, 0, 1)[2]
  // Head: poll to the tip of the muzzle.
  const poll = new T.Vector3()
  m.head.updateWorldMatrix(true, false)
  const pollP = m.headPoint(0, 0, 0)
  let tip = 0
  for (let k = 0; k < 40; k++) {
    const p = m.headPoint(0, -0.1 + k * 0.004, 0.2)
    const d = m.headPoint(0, -0.1 + k * 0.004, 1)
    const dir = d.map((v, i) => v - p[i])
    const n = Math.hypot(...dir)
    const q = f.cast(...p, ...dir.map((v) => v / n))
    tip = Math.max(tip, Math.hypot(q[0] - pollP[0], q[1] - pollP[1], q[2] - pollP[2]))
  }
  const withers = [0, H, 0.42]
  let wz = 0.2
  for (let z = 0.3; z <= 0.44; z += 0.01) if (f.cast(0, 3, z, 0, -1, 0)[1] >= H - 1e-3) wz = z
  const neck = Math.hypot(pollP[1] - H, pollP[2] - wz)
  void poll
  void withers
  const rows = [
    ['height at withers (ref units)', f2(H), '1.00'],
    ['croup', f2(croup / H), '≈1.00'],
    ['body length, shoulder to buttock', f2((front - back) / H), kind === 'heavy' ? '1.00–1.05' : '1.00'],
    ['head length', f2(tip / H), '0.40'],
    ['neck, poll to withers / head', f2(neck / tip), '1.5'],
    ['poll above withers', f2((pollP[1] - H) / H), '> 0'],
    ['chest depth', f2((H - under) / H), '0.45–0.50'],
    ['elbow', f2(lf.E[1] / H), '0.55'],
    ['knee', f2(lf.C[1] / H), '0.30'],
    ['fore fetlock', f2(lf.F[1] / H), '0.14'],
    ['foreleg, elbow to fetlock, from vertical (deg)', fromVertical(lf.E, lf.F).toFixed(0), '0'],
    ['stifle', f2(lh.E[1] / H), '0.60'],
    ['hock joint', f2(lh.C[1] / H), '0.38–0.40 (point)'],
    ['hind fetlock', f2(lh.F[1] / H), '0.14'],
    ['hind cannon from vertical (deg)', fromVertical(lh.C, lh.F).toFixed(0), '0'],
    ['hock angle (deg)', angle(lh.E, lh.C, lh.F).toFixed(0), '150–160'],
    ['pastern to ground (deg)', (90 - Math.abs(fromVertical(lf.F, [0, lf.H[1] + 0.085, lf.H[2] - 0.025]))).toFixed(0), '50'],
  ]
  console.log(`\n${kind}: standing`)
  for (const [a, b, c] of rows) console.log(`  ${a.padEnd(48)} ${String(b).padStart(6)}   target ${c}`)

  // The walk.
  const speed = +(process.argv[3] || (kind === 'heavy' ? 1.15 : 1.5))
  if (kind === 'heavy') m.pulling = true
  const gait = rider(m)
  const body = { x: 0, z: 0, a: 0, speed: 0, ground: () => 0 }
  const dt = 1 / 60
  for (let i = 0; i < 60; i++) gait.update(i * dt, dt, body, 1)
  const log = []
  const prints = []
  let t = 1
  body.speed = speed
  for (let i = 0; i < 60 * 12; i++) {
    t += dt
    body.z += speed * dt
    const ev = gait.update(t, dt, body, 1)
    for (const e of ev) if (e.wx !== undefined) prints.push({ fore: e.fore, side: e.side, z: e.wz, t })
    if (i < 60 * 4) continue
    m.head.updateWorldMatrix(true, false)
    const hp = new T.Vector3().setFromMatrixPosition(m.head.matrixWorld)
    log.push({
      t,
      poll: hp.y,
      legs: m.legs.map((l) => ({
        planted: l.planted,
        fore: l.fore,
        side: l.side,
        S: l.upper.position.toArray(),
        E: l.lower.position.toArray(),
        C: l.cannon.position.toArray(),
        F: l.foot.position.toArray(),
        sole: [...l.sole],
      })),
    })
  }
  const n = log.length
  const duty = [0, 1, 2, 3].map((i) => log.filter((q) => q.legs[i].planted).length / n)
  const down = log.map((q) => q.legs.filter((l) => l.planted).length)
  // Knee of a fore leg carrying weight: how far from straight.
  let kneeBend = 0
  for (const q of log) for (const l of q.legs) if (l.fore && l.planted) kneeBend = Math.max(kneeBend, 180 - angle(l.E, l.C, l.F))
  // Stifle and hock together: correlation of their angles through the stride.
  const st = [],
    hk = []
  for (const q of log) {
    const l = q.legs[0]
    st.push(angle(l.S, l.E, l.C))
    hk.push(angle(l.E, l.C, l.F))
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  const ms = mean(st),
    mh = mean(hk)
  const corr = st.reduce((a, x, i) => a + (x - ms) * (hk[i] - mh), 0) / Math.sqrt(st.reduce((a, x) => a + (x - ms) ** 2, 0) * hk.reduce((a, x) => a + (x - mh) ** 2, 0))
  const clear = [0, 1, 2, 3].map((i) => Math.max(...log.map((q) => q.legs[i].sole[1])))
  // Hind prints against the fore print on the same side before them.
  const over = []
  for (const p of prints)
    if (!p.fore) {
      const f = prints.filter((q) => q.fore && q.side === p.side && q.t < p.t).at(-1)
      if (f) over.push(p.z - f.z)
    }
  const hindLands = prints.filter((p) => !p.fore && p.side === -1)
  const stride = hindLands.length > 2 ? (hindLands.at(-1).z - hindLands[1].z) / (hindLands.length - 2) : 0
  const polls = log.map((q) => q.poll)
  const restF = m.marks[1].F[1]
  let sink = 0
  for (const q of log) if (q.legs[1].planted) sink = Math.max(sink, restF - q.legs[1].F[1])
  const walkRows = [
    ['speed (m/s at this height)', f2(speed), kind === 'heavy' ? '1.0–1.3 in shafts' : '1.4–1.7 free'],
    ['stride / H', f2(stride / H), '1.1–1.2'],
    ['time on the ground, each foot', duty.map(f2).join(' '), '0.60–0.65'],
    ['feet down, fewest–most', Math.min(...down) + '–' + Math.max(...down), '2–3'],
    ['stance fore knee, most bend (deg)', kneeBend.toFixed(1), '≈0'],
    ['stifle–hock correlation', f2(corr), '> 0.8'],
    ['hoof clearance in swing, fore / hind (m)', f2(Math.max(clear[1], clear[3])) + ' / ' + f2(Math.max(clear[0], clear[2])), '≈0.10'],
    ['hind print ahead of fore print (m)', over.length ? f2(mean(over)) : '-', '0 to +0.1'],
    ['fetlock sinks under load (m)', f2(sink), 'a little'],
    ['poll rise and fall (m)', f2(Math.max(...polls) - Math.min(...polls)), '≈0.05'],
    ['poll above withers, walking', f2((mean(polls) - H) / H), '> 0'],
  ]
  console.log(`${kind}: walking`)
  for (const [a, b, c] of walkRows) console.log(`  ${a.padEnd(48)} ${String(b).padStart(12)}   target ${c}`)
}
