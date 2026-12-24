// The crowd's movements, taken from the close figures' own.
//
// A man and a woman of plain build are walked, and set to talk, work, carry
// and call, by the same solvers that pose every close figure (`pose` in
// src/lab/performance.js, `business` in ../trade.js). Each movement is noted
// down frame by frame as a table of where every bone has gone, and the crowd's
// shader reads the table (draw.js). So a walker in the distance swings the
// arms and sets the feet as they will when they come near.
//
// A walk is stored by the phase of the stride, not by the clock, and played by
// the ground covered, so feet do not slide at any speed.
import * as T from 'three'
import { bookStack, hold, pose } from '../../lab/performance.js'
import { makePerson } from '../../players.js'
import { waterBearer } from '../../west/water.js'
import { business } from '../trade.js'
import { boneCount, clothBone, knee, reference, rest } from './cut.js'
import { stances } from './stance.js'

const { abs, atan2, floor, max, min, PI, round, sin } = Math
const tau = 2 * PI
const half = T.DataUtils.toHalfFloat
const width = boneCount * 3
const wait = 1 / 30

// Paces in metres a second for a figure of 177.5 cm.
export const paces = [0.5, 0.85, 1.2, 1.6, 2.4, 3.6]
const strideFrames = 24
// What is held, and how: [the profile's carry, the profile's aid].
export const holding = {
  hang: { carry: 'basket' }, offer: { carry: 'bowl' }, shoulder: { carry: 'tankard' }, knot: { carry: 'knot' }, oar: { carry: 'oar' },
  stick: { aid: 'staff' }, crutch: { aid: 'crutch' }, bill: { aid: 'bill' }, front: { carry: 'basket', outer: 'longcloak' }, forward: { aid: 'staff', outer: 'longcloak' },
}
export const heldAs = {
  basket: 'hang', pail: 'hang', lantern: 'hang', book: 'hang', bundle: 'hang', bowl: 'offer', tankard: 'shoulder', knot: 'knot', oar: 'oar',
  stick: 'stick', staff: 'stick', crutch: 'crutch', bill: 'bill',
}
const goods = ['apple', 'porter', 'carrier', 'mercer', 'goldsmith', 'ballad', 'sweep']
// These have only a walk and a stand: books before the chest, a full tankard
// on the shoulder, and an empty one hanging from the hand.
const burdens = ['books', 'water', 'dry']
// Two trades that hold their goods as another does.
export const goodsAs = { bread: 'apple', apothecary: 'goldsmith' }
for (const job of [...goods, ...burdens]) goodsAs[job] = job

// name: { action, seconds, fps, ... }, all with empty hands. `stance` is what
// the hands do when the action does not want them (src/players/posture.js).
// Besides these there is one of each way of resting (stance.js).
const standing = {
  idle0: { seconds: 6, fps: 4, slot: 4, stance: 'clasp' },
  idle1: { seconds: 6, fps: 4, slot: 11, stance: 'hip' },
  idle2: { seconds: 6, fps: 4, slot: 23, stance: 'clasp' },
  talk0: { action: 'talk', seconds: 6, fps: 6, slot: 4, stance: 'clasp' },
  talk1: { action: 'talk', seconds: 6, fps: 6, slot: 11, stance: 'hip' },
  listen: { action: 'listen', seconds: 6, fps: 6, slot: 11, stance: 'clasp' },
  call: { action: 'call', seconds: 6, fps: 6, slot: 4, stance: 'hip' },
  work: { action: 'work', seconds: 8, fps: 5, slot: 4 },
  laugh: { action: 'laugh', seconds: 4, fps: 9, slot: 11, stance: 'hip' },
  bow: { action: 'bow', seconds: 2.4, fps: 9, slot: 4 },
  point: { action: 'point', seconds: 5, fps: 6, slot: 4 },
  scold: { action: 'scold', seconds: 5, fps: 7, slot: 11, stance: 'hip' },
  startle: { action: 'startle', seconds: 3, fps: 9, slot: 4 },
  browse: { seconds: 8, fps: 6, slot: 11, after: browse },
  sit: { seconds: 6, fps: 4, slot: 4, sit: true },
}
// A buyer at a stall: bent a little to the board, turning things over.
function browse({ spine, head, limbs }, t) {
  const reach = 0.5 + 0.5 * sin(t * 1.57), turn = sin(t * 0.785)
  spine.rotation.x += 0.15 + 0.05 * reach
  spine.rotation.y += 0.09 * turn
  head.rotation.x += 0.24
  head.rotation.y += 0.22 * turn
  for (const limb of limbs) {
    if (limb.d > 0) hold(limb, 0.15 + 0.07 * turn, 0.08 + 0.05 * reach, 0.36 + 0.07 * reach, 1)
    else hold(limb, -0.13, 0.03, 0.24, 0.85)
  }
}

// ------------------------------------------------------------- The table

export const clips = {}
let rows = 0
function room(name, frames, more = {}) {
  clips[name] = { row: rows, frames, ...more }
  rows += frames + 1
}
for (const sex of ['man', 'woman']) {
  paces.forEach((v, i) => room(sex + '.walk' + i, strideFrames, { pace: v, stride: 1 }))
  for (const name in standing) room(sex + '.' + name, round(standing[name].seconds * standing[name].fps), { seconds: standing[name].seconds })
  for (const name of stances[sex]) room(sex + '.rest.' + name, 24, { seconds: 6 })
  for (const name in holding) {
    room(sex + '.' + name + '.walk', strideFrames)
    room(sex + '.' + name + '.stand', 20, { seconds: 6 })
  }
  for (const job of goods) {
    room(sex + '.' + job + '.walk', strideFrames)
    room(sex + '.' + job + '.stand', 16, { seconds: 6 })
    room(sex + '.' + job + '.work', 24, { seconds: 6 })
    room(sex + '.' + job + '.call', 24, { seconds: 6 })
  }
  for (const job of burdens) {
    room(sex + '.' + job + '.walk', strideFrames)
    room(sex + '.' + job + '.stand', 20, { seconds: 6 })
  }
}
export const tableRows = rows
export const table = { width, height: rows, data: new Uint16Array(width * rows * 4), version: 0 }

const upperBones = new Set([1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17])
const m = new T.Matrix4(), n = new T.Matrix4(), back = new T.Matrix4(), hipsNow = new T.Matrix4(), fromHips = new T.Matrix4()
const v = new T.Vector3()

// A figure to study, with the springs and feet it keeps between frames.
class Study {
  constructor(sex, more = {}) {
    const { d } = reference[sex]
    const profile = { ...d, colors: ['#777777', '#777777', '#777777', '#777777', '#777777'], skin: '#c98f6b', hatColor: '#777777',
      outerColor: '#777777', streetDetail: true, collar: 'band', ...more }
    this.sex = sex
    this.actor = makePerson(sex === 'man' ? 'porter' : 'woman', profile.slot, profile, false)
    this.f = { actor: this.actor, shadow: new T.Object3D(), soles: [new T.Object3D(), new T.Object3D()], body: {} }
    // A street figure draws its face and cloth only when asked.
    this.actor.root.defer = true
    const { hips, spine, head, limbs } = this.actor
    const [l, r] = limbs[0].d < 0 ? limbs : [limbs[1], limbs[0]]
    this.grips = [l.wrist, r.wrist].map((wrist) => ({
      wrist, bone: this.actor.uprights.find(({ bone }) => bone.parent === wrist)?.bone,
    }))
    this.bones = [hips, spine, head, l.shoulder, l.elbow, l.wrist, r.shoulder, r.elbow, r.wrist, l.thigh, l.knee, l.ankle, r.thigh, r.knee, r.ankle]
    this.sample()
  }
  // Points of the skirt to read the cloth by, at the knee and the hem of
  // each of eight folds.
  sample() {
    const { gown, root } = this.actor
    this.cloth = null
    if (!gown) return
    const mesh = root.getObjectByName('Costume')
    const { position, skinIndex } = mesh.geometry.attributes
    const bone = mesh.skeleton.bones.indexOf(gown)
    const hip = rest.Hips[1]
    const points = []
    let hem = 0
    for (let i = 0; i < position.count; i++)
      if (skinIndex.getX(i) === bone) {
        const x = position.getX(i), y = position.getY(i) - hip, z = position.getZ(i)
        if (y > -0.2) continue
        hem = max(hem, -y)
        points.push({ i, x, y, z, a: atan2(x, z) })
      }
    this.position = position
    this.hem = hem
    this.cloth = [knee, hem - 0.01].map((depth) => Array.from({ length: 8 }, (_, k) => {
      const at = (k * PI) / 4
      const far = (p) => abs(atan2(sin(p.a - at), Math.cos(p.a - at))) + 3 * abs(-p.y - depth)
      return points.sort((p, q) => far(p) - far(q)).slice(0, 6)
    }))
  }
  start(speed, clock) {
    this.f.body = {}
    this.s = { x: 0, z: 0, angle: 0, dx: 0, dz: speed, speed, clock, run: 0, turn: 0, lean: 0, look: 0, brake: 0, prep: 0, lead: 1, react: null }
  }
  step(dt, action, task, after) {
    const { s, f } = this
    s.clock += dt
    s.z += s.speed * dt
    s.run = min(1, max(0, (s.speed - 1.72) / 2.55))
    s.loaded = !!task?.cargo
    f.task = task
    if (action === 'sit') {
      this.actor.root.position.set(0, 0, 0)
      this.actor.update(s.clock, dt, 0, 'sit', undefined, { bench: true })
    } else pose(f, s)
    task?.pose(s.clock, dt, s.speed, action || 'idle', s.clock - (s.since || 0), 1, 1, f.body.feet)
    after?.(this.actor, s.clock)
    // Things that hang from a hand are set plumb after the arm is.
    this.actor.root.updateMatrixWorld(true)
  }
  // Where every bone has gone since the figure stood at rest, in the figure's
  // own frame. Arms, head and load are kept in the frame of the hips, so that
  // one person can walk with the legs of one table and the arms of another.
  note(task) {
    const { bones, actor } = this
    const out = new Float32Array(12 * boneCount)
    back.copy(actor.root.matrixWorld).invert()
    const store = (b, from) => {
      const e = from.elements
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[12 * b + 4 * r + c] = e[4 * c + r]
    }
    const rested = (at) => n.makeTranslation(-at[0], -at[1], -at[2])
    hipsNow.multiplyMatrices(back, bones[0].matrixWorld)
    m.multiplyMatrices(hipsNow, rested(rest.Hips))
    store(0, m)
    fromHips.copy(m).invert()
    const names = ['Doublet', 'Head', 'Shoulder-', 'Elbow-', 'Wrist-', 'Shoulder+', 'Elbow+', 'Wrist+', 'Thigh-', 'Knee-', 'Ankle-', 'Thigh+', 'Knee+', 'Ankle+']
    names.forEach((name, i) => {
      const b = i + 1
      m.multiplyMatrices(back, bones[b].matrixWorld).multiply(rested(rest[name]))
      if (upperBones.has(b)) m.premultiply(fromHips)
      store(b, m)
    })
    this.grips.forEach(({ wrist, bone }, i) => {
      // The grip sits inside the closed fingers or above an open palm.
      // Use the actual attachment, including its offset from the wrist.
      if (bone) v.setFromMatrixPosition(bone.matrixWorld)
      else v.set(0, -0.085, 0.012).applyMatrix4(wrist.matrixWorld)
      v.applyMatrix4(back)
      const at = rest[i ? 'Aid' : 'Held']
      m.makeTranslation(v.x - at[0], v.y - at[1], v.z - at[2]).premultiply(fromHips)
      store(15 + i, m)
    })
    if (task?.cargo) {
      task.cargo.updateMatrixWorld(true)
      m.multiplyMatrices(back, task.cargo.matrixWorld).multiply(rested(rest.Goods)).premultiply(fromHips)
    } else m.identity()
    store(17, m)
    return out
  }
  drapery(out, cloth = this) {
    // How far each fold has been carried from where it hung, at the knee and
    // at the hem. Above the knee it leans out from the waist.
    const { hips, root } = cloth.actor
    root.drawCloth?.()
    m.copy(cloth.actor.root.matrixWorld).invert().multiply(hips.matrixWorld)
    for (let k = 0; k < 8; k++) {
      const moved = [0, 1].map((ring) => {
        const d = [0, 0, 0]
        for (const p of cloth.cloth[ring][k]) {
          d[0] += (cloth.position.getX(p.i) - p.x) / 6
          d[1] += (cloth.position.getY(p.i) - rest.Hips[1] - p.y) / 6
          d[2] += (cloth.position.getZ(p.i) - p.z) / 6
        }
        return d
      })
      for (let ring = 0; ring < 2; ring++) {
        const a = ring ? moved[0] : [0, 0, 0], b = moved[ring]
        const y0 = ring ? knee : 0, y1 = ring ? cloth.hem : knee
        // displacement = a + (b - a) (-y - y0) / (y1 - y0)
        const g = b.map((q, i) => -(q - a[i]) / (y1 - y0))
        const o = a.map((q, i) => q + g[i] * y0)
        n.set(1, g[0], 0, o[0], 0, 1 + g[1], 0, o[1], 0, g[2], 1, o[2], 0, 0, 0, 1)
        const e = hipsNow.copy(m).multiply(n).multiply(back.makeTranslation(-rest.Hips[0], -rest.Hips[1], -rest.Hips[2])).elements
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[12 * (clothBone + 8 * ring + k) + 4 * r + c] = e[4 * c + r]
      }
    }
    return out
  }
}

function write(name, frames) {
  const clip = clips[name]
  const { data } = table
  for (let j = 0; j <= clip.frames; j++) {
    const from = frames[j % clip.frames]
    let k = 4 * width * (clip.row + j)
    for (let i = 0; i < from.length; i++) data[k++] = half(from[i])
  }
  table.version++
}
const mixed = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)

// One stride, sorted by its phase. Take a little more than a stride and
// ease the end into the beginning, so breathing and wind do not jump.
function* stride(study, name, speed, { task, gown, cloth }) {
  study.start(speed, 3)
  gown?.start(speed, 3)
  const seen = []
  let turned = 0, last = null
  const dt = 1 / 60
  for (let i = 0; i < 420; i++) {
    study.step(dt, 'idle', task)
    gown?.step(dt, 'idle', null)
    const phase = study.f.body.feet?.phase ?? 0
    if (last !== null) turned += atan2(sin(phase - last), Math.cos(phase - last))
    last = phase
    if (i > 110) {
      if (!seen.length) turned = ((phase % tau) + tau) % tau
      const out = study.note(task)
      if (cloth) study.drapery(out, gown ?? study)
      seen.push({ turned, out, z: study.s.z })
      if (turned > seen[0].turned + 1.3 * tau) break
    }
    if (i % 40 === 39) yield
  }
  const sample = (goal) => {
    let i = 1
    while (i < seen.length - 1 && seen[i].turned < goal) i++
    const a = seen[i - 1], b = seen[i]
    return mixed(a.out, b.out, min(1, max(0, (goal - a.turned) / max(1e-6, b.turned - a.turned))))
  }
  const from = seen[0].turned
  const frames = Array.from({ length: strideFrames }, (_, k) => {
    let goal = (tau * k) / strideFrames
    while (goal < from) goal += tau
    const now = sample(goal)
    // Past the seam there is a second reading of the same phase.
    const over = (from + 0.25 * tau - goal) / (0.25 * tau)
    return over > 0 ? mixed(now, sample(goal + tau), over) : now
  })
  const cycles = (seen.at(-1).turned - from) / tau
  clips[name].stride = (seen.at(-1).z - seen[0].z) / cycles
  write(name, frames)
}
function* loop(study, name, { action = 'idle', after, sit }, { task, gown, cloth } = {}) {
  const clip = clips[name]
  const fade = max(2, round(clip.frames * 0.2))
  study.start(0, 5)
  gown?.start(0, 5)
  const every = clip.seconds / clip.frames
  const steps = max(1, round(every / wait))
  const go = (k) => {
    for (let i = 0; i < k; i++) {
      study.step(every / steps, sit ? 'sit' : action, task, after)
      gown?.step(every / steps, sit ? 'sit' : 'idle', null)
    }
  }
  go(round(1.6 / wait))
  yield
  const list = []
  for (let k = 0; k < clip.frames + fade; k++) {
    go(steps)
    const out = study.note(task)
    if (cloth) study.drapery(out, gown ?? study)
    list.push(out)
    if (k % 12 === 11) yield
  }
  const frames = list.slice(0, clip.frames)
  for (let k = 0; k < fade; k++) frames[k] = mixed(list[clip.frames + k], frames[k], k / fade)
  write(name, frames)
}

// Fill the table a few frames at a time.
export function* study() {
  for (const sex of ['man', 'woman']) {
    const studies = new Map()
    // A man has no skirts of his own. A gowned man walks beside him and
    // lends the fall of his gown.
    const gown = sex === 'man' ? new Study('man', { outer: 'gown' }) : null
    yield
    const of = function* (more, key) {
      if (!studies.has(key)) {
        studies.set(key, new Study(sex, more))
        yield
      }
      return studies.get(key)
    }
    const bare = yield* of({}, 'bare')
    for (let i = 0; i < paces.length; i++) yield* stride(bare, sex + '.walk' + i, paces[i], { gown, cloth: true })
    for (const [name, how] of Object.entries(standing)) {
      const who = yield* of({ slot: how.slot, personalSeed: how.slot, stance: how.stance }, how.slot + (how.stance || ''))
      const task = how.sit || how.after ? null : business(who.actor, 'local', how.slot)
      // The legs and skirts of everyone who stands come from the idle ones.
      const cloth = how.sit || !how.action && !how.after
      yield* loop(who, sex + '.' + name, how, cloth ? { task, gown, cloth } : { task })
      task?.dispose()
    }
    for (const stance of stances[sex]) {
      const who = yield* of({ slot: 23, personalSeed: 23, stance }, stance)
      yield* loop(who, sex + '.rest.' + stance, {})
      dispose(who)
      studies.delete(stance)
    }
    for (const [name, more] of Object.entries(holding)) {
      const who = yield* of(more, name)
      yield* stride(who, sex + '.' + name + '.walk', 1.15, {})
      yield* loop(who, sex + '.' + name + '.stand', {})
      dispose(who)
      studies.delete(name)
    }
    for (const job of goods) {
      const task = business(bare.actor, job, 4)
      task.setLoaded(true)
      yield* stride(bare, sex + '.' + job + '.walk', 1.15, { task })
      for (const action of ['stand', 'work', 'call'])
        yield* loop(bare, sex + '.' + job + '.' + action, { action: action === 'stand' ? 'idle' : action }, { task })
      task.dispose()
    }
    for (const job of burdens) {
      // The bearer's arms and vessel take a moment to settle, so give each
      // a figure to itself.
      const who = new Study(sex)
      yield
      let task
      if (job === 'books') {
        const cargo = (who.f.books = bookStack())
        who.actor.spine.add(cargo)
        task = { cargo, pose() {}, dispose() {} }
      } else {
        task = waterBearer(who.actor)
        task.setLoaded(job === 'water')
      }
      yield* stride(who, sex + '.' + job + '.walk', 1.15, { task })
      yield* loop(who, sex + '.' + job + '.stand', {}, { task })
      task.dispose()
      dispose(who)
    }
    for (const who of studies.values()) dispose(who)
    if (gown) dispose(gown)
    yield
  }
}
function dispose({ actor }) {
  actor.root.traverse((o) => {
    o.geometry?.dispose()
    o.skeleton?.dispose()
  })
}
