// What people do with their hands while they stand about: folded before
// them, on a hip, thumbs in the belt, arms crossed, clasped behind the
// back, a hand on a sword hilt. Each person has two or three ways of
// standing that suit their sex, rank, age and clothes, and changes between
// them every so often. People.md gives the pictures the poses follow.
import { Matrix4, Quaternion, Vector3 } from 'three'

const { abs, acos, exp, max, min, sqrt } = Math
const clamp = (v, a, b) => max(a, min(b, v))

const aim = new Vector3(), upper = new Vector3(), bend = new Vector3()
const x = new Vector3(), y = new Vector3(), z = new Vector3()
const basis = new Matrix4(), arm = new Quaternion(), hand = new Quaternion(), hinge = new Quaternion()
const across = new Vector3(1, 0, 0)

// Put a wrist at a point given in the frame of the chest. `out` says which
// way the elbow points, `fingers` where the hand points and `palm` which
// way its inside faces, all for the right-hand side and mirrored for the
// left. The pose is blended over whatever the arm was doing.
export function place(limb, amount, at, out, fingers, palm) {
  const { shoulder, elbow, wrist, d } = limb
  const a = elbow.position.length(), b = wrist.position.length()
  aim.set(at[0] * d, at[1], at[2]).sub(shoulder.position)
  const reach = clamp(aim.length(), abs(a - b) + 0.003, a + b - 0.002)
  aim.normalize()
  bend.set(out[0] * d, out[1], out[2])
  bend.addScaledVector(aim, -bend.dot(aim)).normalize()
  const along = (reach * reach + a * a - b * b) / (2 * reach)
  upper.copy(aim).multiplyScalar(along).addScaledVector(bend, sqrt(max(0, a * a - along * along))).normalize()
  // The elbow is a hinge, so the upper arm turns until the forearm lies in
  // the plane of the bend.
  x.crossVectors(aim, bend).normalize()
  y.copy(upper).negate()
  arm.setFromRotationMatrix(basis.makeBasis(x, y, z.crossVectors(x, y)))
  const angle = -acos(clamp((reach * reach - a * a - b * b) / (2 * a * b), -1, 1))
  shoulder.quaternion.slerp(arm, amount)
  elbow.rotation.set(elbow.rotation.x + (angle - elbow.rotation.x) * amount, elbow.rotation.y * (1 - amount), elbow.rotation.z * (1 - amount))
  arm.multiply(hinge.setFromAxisAngle(across, angle)).invert()
  y.set(-fingers[0] * d, -fingers[1], -fingers[2]).normalize()
  x.set(-palm[0], -d * palm[1], -d * palm[2])
  x.addScaledVector(y, -x.dot(y)).normalize()
  hand.setFromRotationMatrix(basis.makeBasis(x, y, z.crossVectors(x, y)))
  wrist.quaternion.slerp(arm.multiply(hand), amount)
}

// Each entry places one arm. `lead` is the hand on top or in front. The
// distances are for a man of middling build; `belly` and `side` carry the
// hands clear of a stout waist or a full skirt.
const ways = {
  // One hand laid over the other below the waist.
  clasp: (lead, m) => [
    [0.075, 0.062 + (lead ? 0.012 : 0), 0.172 + m.belly + (lead ? 0.03 : 0)],
    [0.8, -0.5, -0.35], [-0.86, -0.42, 0.06], [-0.1, 0.12, -1], 0.42,
  ],
  // The same, holding the other wrist, a little lower.
  wrist: (lead, m) => [
    [lead ? 0.035 : 0.1, lead ? 0.03 : 0.022, 0.176 + m.belly + (lead ? 0.034 : 0)],
    [0.75, -0.55, -0.4], lead ? [-0.8, -0.55, 0.05] : [-0.55, -0.82, 0.02], [-0.1, 0.1, -1], lead ? 0.8 : 0.5,
  ],
  // Knuckles forward on the hip bone and the elbow well out.
  hip: (lead, m) => lead && [
    [0.205 + m.side, 0.085, 0.0],
    [1, 0.04, -0.5], [-0.42, -0.2, 0.9], [-0.7, -0.7, 0], 0.55,
  ],
  bothHips: (lead, m) => [
    [0.205 + m.side, 0.085, 0.0],
    [1, 0.04, -0.62], [-0.42, -0.2, 0.9], [-0.7, -0.7, 0], 0.55,
  ],
  // Thumbs hooked over the belt.
  belt: (lead, m) => [
    [0.135 + 0.5 * m.side, 0.122, 0.128 + m.belly],
    [0.95, -0.25, -0.4], [-0.42, -0.9, 0.12], [-0.25, 0, -1], 0.62,
  ],
  oneBelt: (lead, m) => lead && ways.belt(lead, m),
  // Arms crossed: one hand tucked under, the other laid on the sleeve.
  cross: (lead, m) => lead
    ? [[-0.03, 0.222, 0.2 + m.chest], [0.7, -0.8, 0.12], [-0.93, 0.2, -0.26], [0, 0.1, -1], 0.36]
    : [[-0.02, 0.19, 0.152 + m.chest], [0.7, -0.8, 0.05], [-0.95, 0.12, -0.18], [0, 0, -1], 0.5],
  // Hands clasped behind the back.
  behind: (lead) => [
    [0.05, 0.03 + (lead ? 0.012 : 0), -0.178 - (lead ? 0.024 : 0)],
    [0.95, 0, -0.45], [-0.8, -0.55, -0.05], [0.05, 0.1, lead ? 1 : -1], 0.7,
  ],
  // Thinking: a hand at the chin and the elbow on the other forearm.
  chin: (lead, m) => lead
    ? [[0.045, 0.455 * m.torso, 0.225], [0.5, -1, 0.1], [-0.28, 0.93, -0.12], [-0.2, 0.1, -1], 0.62]
    : [[-0.05, 0.165, 0.17 + m.chest], [0.6, -0.85, 0], [-0.97, 0.05, -0.16], [0, 0.25, -1], 0.5],
  // The left hand on the pommel, as gentlemen stood for their pictures.
  hilt: (lead, m, d) => d < 0 && [
    [0.215 + m.side, 0.2, 0.05],
    [0.95, 0.05, -0.6], [-0.05, -0.62, 0.78], [-0.3, -0.85, -0.45], 0.6,
  ],
}

function choices(d) {
  const { female, age = 30, outer = 'none', outfit, gear, rank } = d
  // A place may ask for one way of standing.
  if (d.stance) return [d.stance]
  // A long cloak or gown closes over the arms, so the elbows stay in.
  const wrapped = outer === 'longcloak' || outer === 'gown'
  const caped = outer === 'cloak'
  if (age < 13) return ['clasp', 'behind', 'behind', 'oneBelt']
  if (female) {
    if (wrapped || outfit === 'gown') return ['clasp', 'clasp', 'wrist']
    return rank === 'gentry' || rank === 'merchant'
      ? ['clasp', 'clasp', 'wrist']
      : ['clasp', 'wrist', 'hip', 'cross', 'bothHips']
  }
  if (wrapped) return ['clasp', 'belt', 'wrist']
  if (gear === 'sword') return caped ? ['hilt', 'oneBelt'] : ['hilt', 'hilt', 'hip', 'chin']
  if (caped) return ['belt', 'oneBelt', 'clasp', 'cross']
  if (rank === 'gentry' || rank === 'merchant') return ['behind', 'belt', 'hip', 'chin', 'cross']
  if (age > 58) return ['clasp', 'behind', 'wrist']
  return ['cross', 'belt', 'hip', 'oneBelt', 'behind', 'cross', 'clasp']
}

export function posture(profile, chance, built) {
  const kinds = choices(profile)
  // Two ways of standing each, and the plain one now and then between them.
  const first = kinds[Math.floor(chance(21.3) * kinds.length)]
  const second = kinds[Math.floor(chance(33.9) * kinds.length)]
  const round = profile.stance ? [first] : [first, second === first ? null : second, first, chance(5.1) < 0.4 ? null : second]
  const lead = chance(8.7) < 0.72 ? 1 : -1
  const m = {
    torso: built.torso,
    belly: max(0, 0.055 * profile.weight + 0.05 * profile.waist) + (profile.female ? 0.012 : 0),
    side: 0.165 * (max(built.waist, built.hipSpan) - 1) + (profile.female ? 0.018 : 0),
    chest: 0.03 * max(0, profile.weight) + (profile.female ? 0.022 : 0),
  }
  let n = Math.floor(chance(3.3) * round.length), now = round[n], weight = 0, until, last
  // `still` falls to nothing as they set off, and `busy(d)` says how far a
  // hand is wanted for something else. Returns how firmly each arm is set.
  return function stand(t, dt, limbs, still, busy, grasp) {
    if (until == null || t < last - 0.1) until = t + 6 + 22 * chance(n + 1.7)
    if (last == null || !(dt < 0.5)) weight = now ? 1 : 0
    last = t
    const due = round.length > 1 && t > until
    const want = due || !now ? 0 : 1
    weight += (want - weight) * (1 - exp(-3.1 * min(dt, 0.1)))
    if (due && weight < 0.015) {
      now = round[++n % round.length]
      until = t + 9 + 26 * chance(n + 1.7)
    }
    if (!now || still < 0.004) return
    // Ease both ends of the move.
    const set = still * still * weight * weight * (3 - 2 * weight)
    for (const limb of limbs) {
      const pose = ways[now](limb.d === lead, m, limb.d)
      const amount = pose && set * (1 - busy(limb.d))
      if (!amount || amount < 0.003) continue
      place(limb, amount, pose[0], pose[1], pose[2], pose[3])
      grasp(limb, pose[4], amount)
    }
  }
}
