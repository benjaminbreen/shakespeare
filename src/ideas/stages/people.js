// What each kind of person is doing when Will looks closely, with their
// hands, their face and whatever they have hold of. A look in looks.js names
// one of these with `show`, and its words describe what is done here.
//
//   speaks    they turn to him, and look him in the eye
//   idle      they do it anyway while they stand about, so that he can see
//             it before he presses the button
//   keeps     they keep what is already in their hands
//   begin(a)  makes what they hold, with a.hold, and returns it
//   pose(b, a, d, eye)  each frame. `b` is the body (act.js), `a` the act
//             (a.t seconds in, a.stage and a.since as observe.js has them),
//             `d` what begin returned, and `eye` the way to his eyes.
//             Returns the face: jaw, smile, brow, gaze, blink, emotion, look
//
// Distances are from the waist, for someone of full height; b.long is the
// length of this back beside that.
import { Quaternion, Vector3, Euler, Matrix4 } from 'three'
import { perform, RIGHT, LEFT, V, clamp, ease, spell, drift, chatter } from './act.js'
import * as P from './props.js'

const { sin, cos, PI, max, min, abs } = Math
const q = new Quaternion(), e = new Euler(), at = new Vector3(), basis = new Vector3(), frame = new Matrix4()
const turn = (o, x, y, z, order = 'YXZ') => o.quaternion.setFromEuler(e.set(x, y, z, order))

export const kits = {
  // He has a fly by one wing.
  boy: {
    idle: true,
    begin(a) {
      return { fly: a.hold(P.fly(), 'fly') }
    },
    pose(b, a, { fly }) {
      const { t } = a, y = b.eyes
      b.lean(0.05, -0.05, 0.02)
      b.head(0.02, -0.18, 0.09 * sin(t * 0.7))
      // Held up beside him, where the light comes through it.
      const up = V(-0.255 + 0.006 * drift(t, 3), y + 0.02 + 0.007 * drift(t, 1), 0.25)
      const has = b.take(RIGHT, up, { fingers: [-0.5, 0.72, 0.42], palm: [-0.55, -0.12, -0.8], elbow: [0.55, -0.9, 0], pad: [0.05, 0.104, 0.038], curl: 0.98 })
      // The other hand comes up to touch it, and thinks better of it.
      const poke = 0.5 + 0.5 * sin(t * 0.9 - 1.2)
      b.take(LEFT, V(-0.1 - 0.03 * poke, y - 0.085 + 0.03 * poke, 0.27), { fingers: [-0.62, 0.7, 0.2], palm: [-0.35, -0.4, -0.85], elbow: [0.6, -0.95, 0], pad: [0.012, 0.15, 0.03], curl: 1, first: 0.12 })
      fly.position.copy(has)
      fly.scale.multiplyScalar(1.7)
      const kick = 0.55 + 0.45 * sin(t * 2.3) * sin(t * 0.7)
      turn(fly, 0.12 * sin(t * 3.1), 0.35 + 0.3 * sin(t * 0.9), 0.5 + 0.13 * sin(t * 5.3) * kick)
      // It hangs from the tip of the wing he has.
      fly.position.add(basis.set(0.019, -0.0052, 0.0026).applyQuaternion(fly.quaternion).multiplyScalar(fly.scale.x))
      fly.wings[0].rotation.set(0, 0, -0.06)
      fly.wings[1].rotation.set(0.5 * sin(t * 71), 1.0 * sin(t * 83) * kick, 0.25 + 0.2 * sin(t * 3))
      for (const l of fly.legs) {
        const { d, i, knee } = l.userData, w = t * (7 + i) + i * 2 + d
        l.rotation.set(0.5 * sin(w * 0.9) * kick + (i - 1) * 0.5, 0.35 * sin(w) * kick, d * (0.25 - i * 0.3 + 0.35 * sin(w * 1.1) * kick))
        knee.rotation.z = d * 0.55 * sin(w * 1.27 + 1) * kick
      }
      return { jaw: 0.14 + 0.05 * drift(t), smile: 0.28, brow: 0.9 + 0.3 * drift(t, 2), look: b.toward(fly.position), gaze: 0, emotion: 'warm' }
    },
  },

  // The hammer has stopped halfway.
  smith: {
    begin(a) {
      return { hammer: a.hold(P.hammer(), 'hammer'), tongs: a.hold(P.tongs(), 'tongs') }
    },
    pose(b, a, { hammer, tongs }) {
      const { t } = a
      // It sinks a little as he listens.
      const sink = 0.05 * ease(1, 9, t)
      b.lean(0.05, 0.16, 0)
      const has = b.take(RIGHT, V(-0.265, 0.5 * b.long - sink, 0.2), { fingers: [-0.2, 0.18, 1], palm: [-1, 0, -0.15], elbow: [0.9, -0.5, -0.25], pad: [0.034, 0.078, 0.004], curl: 1.02 })
      hammer.position.copy(has)
      turn(hammer, -0.42 + 1.6 * sink, 0.3, 0.16)
      const low = b.take(LEFT, V(0.19, 0.085, 0.25 + b.girth), { fingers: [-0.25, -1, 0.1], palm: [-1, 0.2, 0.15], elbow: [0.75, -0.3, -0.8], pad: [0.03, 0.075, 0], curl: 1 })
      tongs.position.copy(low)
      turn(tongs, 0.1, -0.5, 0.35)
      // Orange to grey while the story is told.
      const heat = 1 - ease(0.3, 5.5, t)
      tongs.iron.emissiveIntensity = 1.9 * heat ** 1.6
      tongs.iron.emissive.setRGB(1, 0.05 + 0.24 * heat * heat, 0.01 + 0.03 * heat)
      const side = 0.95 + 0.06 * drift(t)
      return { jaw: 0.72 + 0.08 * drift(t, 2), smile: -0.25, brow: 1.5, look: { yaw: side, pitch: 0.03 }, gaze: 0.3 }
    },
  },

  // Shears in one hand and somebody's measure in the other, telling it.
  tailor: {
    speaks: true,
    begin(a) {
      const colour = 0xa8332a
      return {
        shears: a.hold(P.shears(), 'shears'), strip: a.hold(P.measure(), 'measure'),
        // Each made for the other foot.
        slippers: [RIGHT, LEFT].map((d) => {
          const g = P.slipper(-d, colour)
          a.body.limb[d].ankle.add(g)
          a.props.push(g)
          return Object.assign(g, { foot: true })
        }),
      }
    },
    pose(b, a, { shears, strip, slippers }, eye) {
      const { t } = a, beat = sin(t * 3.1), k = 0.5 + 0.5 * beat
      b.lean(0.13 + 0.03 * k, 0.06 * sin(t * 1.3), 0.03 * beat)
      const has = b.take(RIGHT, V(-0.21 + 0.03 * k, (0.44 + 0.07 * k) * b.long, 0.33), { fingers: [-0.35, 0.55, 0.75], palm: [-0.85, 0.1, -0.5], elbow: [0.9, -0.7, -0.1], pad: [0.034, 0.075, 0], curl: 0.92 })
      shears.position.copy(has)
      turn(shears, 0.3 + 0.1 * beat, 0.5, -0.35 - 0.12 * k)
      shears.position.add(basis.set(0, 0.075, 0).applyQuaternion(shears.quaternion).multiplyScalar(shears.scale.x))
      const snip = 0.16 + 0.12 * max(0, sin(t * 6.2))
      shears.halves[0].rotation.z = snip
      shears.halves[1].rotation.z = -snip
      const low = b.take(LEFT, V(0.215 + 0.02 * beat, (0.27 + 0.05 * k) * b.long, 0.31), { fingers: [-0.3, 0.3, 0.95], palm: [-0.3, 0.9, -0.2], elbow: [0.8, -0.7, -0.2], pad: [0.035, 0.09, 0.02], curl: 0.8 })
      strip.position.copy(low)
      turn(strip, 0.05 * beat, 0.4 + 0.2 * beat, 0.07 * sin(t * 3.1 - 0.8))
      for (const g of slippers) g.position.set(0, -0.078, 0.012)
      return { jaw: 0.25 + 0.65 * chatter(t), smile: 0.25, brow: 1.25 + 0.3 * k, look: eye }
    },
  },

  // An empty box, tipped up to show that it is.
  apothecary: {
    speaks: true,
    begin: (a) => ({ box: a.hold(P.pillBox(), 'box') }),
    pose(b, a, { box }, eye) {
      const { t } = a, show = 0.5 + 0.5 * sin(t * 0.8 - 1)
      b.lean(0.07, 0.03 * sin(t), 0)
      const has = b.take(LEFT, V(0.055, (0.36 + 0.02 * show) * b.long, 0.33 + b.girth), { fingers: [-0.55, 0.35, 0.75], palm: [-0.75, 0.55, -0.2], elbow: [0.7, -0.9, 0], pad: [0.055, 0.082, 0.01], curl: 0.6, spread: 0.3 })
      box.position.copy(has)
      turn(box, 0.32 + 0.2 * show, -0.12 + eye.yaw * 0.6, 0.1)
      // He raps on the back of it, twice, and waits.
      const rap = max(0, sin(t * 8)) * (sin(t * 0.8 - 1) > -0.1 ? 1 : 0)
      b.take(RIGHT, V(-0.055 + 0.018 * rap, (0.385 + 0.02 * show) * b.long, 0.3 + b.girth), { fingers: [-0.8, 0.25, 0.4], palm: [-0.2, -0.3, -0.9], elbow: [0.9, -0.6, 0], pad: [0.01, 0.145, 0.02], curl: 0.85, first: 0.25 })
      return { jaw: 0.1 + 0.4 * chatter(t) * show, smile: 0.2, brow: 0.7 + 0.8 * show, look: show > 0.45 ? eye : b.toward(box.position) }
    },
  },

  // Both arms round what there is of the coat.
  beggar: {
    idle: true,
    begin: () => ({}),
    pose(b, a) {
      const { t } = a
      const fit = 0.35 + 0.65 * max(0, sin(t * 0.9) * sin(t * 0.37 + 1)) , shake = fit * sin(t * 57), quick = fit * sin(t * 71 + 1)
      b.lean(0.15 + 0.006 * shake, 0, 0.011 * quick)
      b.head(-0.06 + 0.012 * quick, 0.01 * shake, 0)
      for (const l of [b.limb[1], b.limb[-1]]) l.shoulder.position.y += b.w * (0.016 + 0.002 * shake)
      const y = 0.29 * b.long + 0.003 * shake
      b.take(LEFT, V(-0.168, y + 0.022, 0.135 + b.girth), { fingers: [-0.95, 0.16, -0.5], palm: [-0.15, 0, -1], elbow: [0.62, -0.86, 0.2], pad: [0.026, 0.07, 0], curl: 0.42 })
      b.take(RIGHT, V(0.168, y - 0.03, 0.115 + b.girth), { fingers: [-0.95, 0.1, -0.5], palm: [-0.15, 0, -1], elbow: [0.62, -0.86, 0.1], pad: [0.026, 0.07, 0], curl: 0.42 })
      return { jaw: 0.1 + 0.12 * max(0, quick), smile: -0.55, brow: 0.95, look: a.eye ? undefined : { yaw: 0.15 * drift(t), pitch: -0.25 }, emotion: 'grief' }
    },
  },

  // The box for those inside, held out and shaken a little, while the street
  // is looked at from one end to the other.
  prisoner: {
    idle: true,
    begin: (a) => ({ box: a.hold(P.almsBox(), 'box') }),
    pose(b, a, { box }, eye) {
      const { t } = a, c = t % 9, ask = spell(c, 0.4, 1.2, 4.2, 5.2), rattle = ask * max(0, sin(t * 2.6)) * sin(t * 23)
      b.lean(0.07 + 0.03 * ask, 0, 0)
      b.head(0.02, 0, 0.05)
      const y = (0.24 + 0.05 * ask) * b.long + 0.004 * rattle, z = 0.3 + b.girth + 0.05 * ask
      const has = b.take(LEFT, V(0.085, y, z), { fingers: [-0.75, 0.05, 0.65], palm: [-0.75, 0.3, -0.6], elbow: [0.8, -0.8, -0.1], pad: [0.026, 0.085, 0], curl: 0.35 })
      b.take(RIGHT, V(0.085, y - 0.005, z), { fingers: [-0.75, 0.05, 0.65], palm: [-0.75, 0.3, -0.6], elbow: [0.8, -0.8, -0.1], pad: [0.026, 0.085, 0], curl: 0.35 })
      box.position.set(0, has.y + 0.004, has.z + 0.004)
      turn(box, -0.12, 0.05 * drift(t), 0.02 * rattle)
      return { jaw: 0.1 + 0.3 * ask * chatter(t * 0.8), smile: -0.35, brow: 0.8, look: ask > 0.5 ? eye : { yaw: 0.75 * sin(t * 0.7), pitch: 0.06 }, emotion: 'weary' }
    },
  },

  // His sleeve back, and a finger along the scar.
  soldier: {
    speaks: true,
    begin: (a) => ({ scar: a.hold(P.scar(), 'scar') }),
    pose(b, a, { scar }, eye) {
      const { t } = a
      b.lean(0.06, -0.12, 0)
      b.take(LEFT, V(-0.055, 0.31 * b.long, 0.4 + b.girth), { fingers: [-0.86, 0.22, 0.46], palm: [0.1, 0.96, 0.1], elbow: [0.75, -0.85, 0.1], pad: [0, 0.085, 0], curl: 0.35, spread: 0.3 })
      const [from, to] = b.joints(LEFT)
      // On the side of the forearm that is turned up to him.
      const along = to.clone().sub(from), long = along.length()
      along.normalize()
      const face = V(0.05, 0.72, 0.7)
      face.addScaledVector(along, -face.dot(along)).normalize()
      const thick = 0.0385 + 0.006 * b.actor.profile.weight
      scar.position.copy(from).addScaledVector(along, long * 0.56).addScaledVector(face, thick)
      at.crossVectors(along, face)
      scar.quaternion.setFromRotationMatrix(frame.makeBasis(at, along, face))
      const k = 0.5 + 0.5 * sin(t * 1.1)
      const tip = from.clone().addScaledVector(along, long * (0.34 + 0.4 * k)).addScaledVector(face, thick + 0.012)
      b.take(RIGHT, tip, { fingers: [-0.7, -0.5, 0.35], palm: [-0.25, -0.75, -0.6], elbow: [0.95, -0.25, 0.1], pad: [0.008, 0.15, 0.03], curl: 0.95, first: 0.14 })
      return { jaw: 0.1 + 0.4 * chatter(t), smile: 0.05, brow: 0.1, look: sin(t * 0.8) > -0.3 ? eye : b.toward(tip), emotion: 'wary' }
    },
  },

  // The law of the matter, on one finger.
  constable: {
    speaks: true,
    keeps: true,
    begin: () => ({}),
    pose(b, a, d, eye) {
      const { t } = a, hand = b.actor.holds?.[RIGHT] ? LEFT : RIGHT
      const beat = sin(t * 3.4), give = ease(0.2, 0.7, sin(t * 0.55 - 1.2))
      b.lean(0.04 + 0.02 * beat * (1 - give), 0.05 * hand, 0.02 * beat)
      if (!b.actor.holds?.[hand]) {
        // A finger up for the rule, and an open hand for what follows from it.
        const p = V(hand * (0.215 + 0.06 * give), (0.47 - 0.14 * give + 0.02 * beat * (1 - give)) * b.long, 0.34)
        b.take(hand, p, { fingers: [-0.1 + 0.5 * give, 1 - 0.7 * give, 0.3 + 0.6 * give], palm: [-0.3, 0.1 + 0.85 * give, -0.9 + 0.75 * give], elbow: [0.7, -0.9, 0], pad: [0.02, 0.08, 0], curl: 1.02 - 0.85 * give, first: 0.05, spread: 0.4 * give })
      }
      b.head(0, 0, 0.1 * give * hand)
      return { jaw: 0.12 + 0.6 * chatter(t), smile: 0.18, brow: 1 + 0.5 * beat, look: eye }
    },
  },

  // A spade, a song and somebody's skull.
  sexton: {
    begin: (a) => ({ spade: a.hold(P.spade(), 'spade'), skull: a.hold(P.skull(), 'skull'), crumbs: P.crumbs().map((c) => a.hold(c, 'earth')) }),
    pose(b, a, { spade, skull, crumbs }, eye) {
      const { t } = a, rock = sin(t * 1.9)
      b.lean(0.06, 0.03 * rock, -0.05 + 0.02 * rock)
      // The spade stands in the ground and he leans on it.
      const foot = b.ground(-0.3, 0.0, 0.26), up = b.upright(q)
      const top = foot.clone().add(basis.set(0, 0.95 * spade.scale.x, 0).applyQuaternion(up))
      b.take(RIGHT, top, { fingers: [-0.55, -0.5, 0.7], palm: [0.05, -1, -0.2], elbow: [0.95, -0.2, -0.5], pad: [0.026, 0.05, 0], curl: 0.85 })
      spade.position.copy(foot)
      spade.quaternion.copy(up)
      const has = b.take(LEFT, V(0.12, (0.36 + 0.012 * rock) * b.long, 0.31 + b.girth), { fingers: [-0.5, 0.28, 0.82], palm: [-0.35, 0.94, -0.1], elbow: [0.75, -0.85, 0], pad: [0.03, 0.07, 0], curl: 0.42, spread: 0.6 })
      skull.position.copy(has).add(basis.set(-0.004, 0.056, 0.005).multiplyScalar(skull.scale.x))
      turn(skull, 0.04 + 0.05 * rock, 0.8 * eye.yaw + 0.12 * sin(t * 0.7), 0.08 * rock)
      // His thumb goes over the brow, and the earth comes away.
      crumbs.forEach((c, i) => {
        const k = (t * 0.55 + i / crumbs.length) % 1
        c.position.copy(skull.position).add(at.set(0.03 * sin(i * 5), 0.03 - 0.6 * k * k, 0.05 * cos(i * 3)))
        c.visible &&= k < 0.85
      })
      // Long open vowels, with the breath between.
      const breath = sin(t * 0.95) > -0.8
      return { jaw: breath ? 0.35 + 0.45 * abs(sin(t * 2.4)) : 0.05, smile: 0.32, brow: 0.7 + 0.4 * rock, look: sin(t * 0.6) > -0.2 ? b.toward(skull.position) : { yaw: 0.2, pitch: 0.25 }, emotion: 'warm' }
    },
  },

  // The sleeve is turned to the light, and then the hat is seen to.
  gallant: {
    idle: true,
    begin: () => ({}),
    pose(b, a) {
      const { t } = a, hat = spell(t % 11, 4.4, 5.4, 8.2, 9.3), k = 0.5 + 0.5 * sin(t * 1.5)
      b.lean(-0.05, 0.1, 0.03)
      const sleeve = V(-0.17, 0.4 * b.long, 0.37), brim = V(-0.135, b.eyes + 0.085, 0.1)
      const p = sleeve.lerp(brim, hat)
      b.take(RIGHT, p, { fingers: [0.05 - 0.4 * hat, 0.75 + 0.2 * hat, 0.6 - 0.5 * hat], palm: [-0.75 + 0.5 * k * (1 - hat), 0.1, -0.7 - 0.2 * k], elbow: [0.95, -0.55 + 0.5 * hat, 0.05], pad: [0.03, 0.1 + 0.03 * hat, 0.02], curl: 0.42 + 0.35 * hat, spread: 0.35 })
      if (!b.actor.holds?.[LEFT]) b.take(LEFT, V(0.2 + 0.5 * b.girth, 0.095, 0.03), { fingers: [-0.42, -0.2, 0.9], palm: [-0.7, -0.7, 0], elbow: [1, 0.04, -0.5], pad: [0, 0, 0], curl: 0.55 })
      b.head(-0.05, 0, -0.06)
      return { jaw: 0.02, smile: 0.4, brow: 0.8, blink: 0.22, look: hat > 0.4 ? { yaw: 0.25, pitch: 0.12 } : b.toward(at.set(-0.17, 0.33 * b.long, 0.3)), emotion: 'warm' }
    },
  },

  // A late rosebud with a hole in it.
  girl: {
    idle: true,
    begin: (a) => ({ bud: a.hold(P.rosebud(), 'rosebud') }),
    pose(b, a, { bud }) {
      const { t } = a, k = 0.5 + 0.5 * sin(t * 0.7)
      b.lean(0.05, 0.04, 0.03)
      b.head(0.05, 0, -0.1)
      const has = b.take(RIGHT, V(-0.045, b.eyes - 0.215 + 0.012 * k, 0.225 + b.girth), { fingers: [-0.55, 0.55, 0.55], palm: [-0.5, -0.05, -0.85], elbow: [0.55, -0.95, 0], pad: [0.047, 0.1, 0.036], curl: 0.98 })
      bud.position.copy(has).add(basis.set(0, 0.05, 0).multiplyScalar(bud.scale.x))
      turn(bud, -0.12, -0.35 + 0.55 * k, 0.1)
      // One finger near the hole, not quite touching.
      b.take(LEFT, V(0.03, b.eyes - 0.165, 0.235 + b.girth), { fingers: [-0.8, 0.4, 0.2], palm: [-0.2, -0.5, -0.8], elbow: [0.6, -0.95, 0], pad: [0.01, 0.15, 0.03], curl: 1, first: 0.15 })
      return { jaw: 0.06, smile: -0.12, brow: 0.75, look: b.toward(at.copy(bud.position).setY(bud.position.y + 0.02)) }
    },
  },

  // Broth, blown on, and then forgotten.
  merchant: {
    begin: (a) => ({ bowl: a.hold(P.bowl(), 'bowl'), spoon: a.hold(P.spoon(), 'spoon'), steam: a.hold(P.steam(), 'steam') }),
    pose(b, a, { bowl, spoon, steam }) {
      const { t } = a, c = t % 12
      const blows = spell(c, 0.4, 1.2, 4.2, 5.4), far = spell(c, 4.4, 5.6, 10.6, 11.6)
      b.lean(0.05 + 0.03 * blows, 0.05, 0)
      b.head(0.07 * blows, 0, 0)
      const has = b.take(LEFT, V(0.045, 0.3 * b.long, 0.31 + b.girth), { fingers: [-0.6, 0.2, 0.78], palm: [-0.2, 0.97, -0.1], elbow: [0.75, -0.85, 0], pad: [0.03, 0.07, 0], curl: 0.4, spread: 0.6 })
      bowl.position.copy(has).add(basis.set(0, 0.036, 0).multiplyScalar(bowl.scale.x))
      bowl.quaternion.copy(b.upright(q))
      const lip = V(-0.012, b.eyes - 0.108, 0.235), rest = at.copy(bowl.position).add(basis.set(-0.02, 0.012, 0.01)).clone()
      const mouth = rest.lerp(lip, blows * 0.96)
      // The bowl of the spoon is what is placed; the hand is behind it.
      const grip = mouth.clone().add(V(-0.105, 0.02, 0.03).multiplyScalar(spoon.scale.x))
      const held = b.take(RIGHT, grip, { fingers: [-0.75, 0.25, 0.4], palm: [-0.35, -0.15, -0.9], elbow: [0.85, -0.75, 0], pad: [0.044, 0.098, 0.034], curl: 0.92 })
      spoon.position.copy(held).sub(basis.set(-0.105, 0.02, 0.03).multiplyScalar(spoon.scale.x))
      turn(spoon, 0.02, 1.85, 0)
      steam.position.copy(bowl.position)
      P.rise(steam, t, a.eye ? V(...a.eye) : V(0, 1.6, 0), { blow: blows, away: [0.2, 0, 1], strength: 0.42 })
      // Lips pushed out to blow, and the brow up when he remembers the ship.
      const puffing = blows * max(0, sin(c * 2.6)) ** 0.5
      return { jaw: 0.1 + 0.16 * puffing, smile: -0.9 * blows - 0.3 * far, brow: -0.2 * blows + 1.3 * far, look: far > 0.3 ? { yaw: 0.6, pitch: 0.14 } : b.toward(mouth), gaze: 0, emotion: far > 0.5 ? 'weary' : '' }
    },
  },

  // A bond held up to be read, with a finger under the line.
  lawyer: {
    speaks: true,
    begin: (a) => ({ bond: a.hold(P.bond(), 'bond') }),
    pose(b, a, { bond }, eye) {
      const { t } = a, along = (t * 0.22) % 1
      b.lean(0.05, 0.02, 0.02)
      const has = b.take(LEFT, V(0.165, 0.345 * b.long, 0.35 + b.girth), { fingers: [-0.45, 0.75, 0.45], palm: [-0.7, -0.05, 0.7], elbow: [0.8, -0.8, -0.1], pad: [0.018, 0.105, 0.02], curl: 0.4, flat: 0.8 })
      turn(bond, -0.3, eye.yaw * 0.75, 0.03)
      const s = bond.scale.x
      bond.position.copy(has).sub(basis.set(0.14, -0.02, 0).multiplyScalar(s).applyQuaternion(bond.quaternion))
      const mark = at.set(-0.1 + 0.17 * along, -0.052, 0.014).multiplyScalar(s).applyQuaternion(bond.quaternion).add(bond.position)
      b.take(RIGHT, mark.clone(), { fingers: [-0.55, 0.62, 0.2], palm: [-0.15, -0.1, -1], elbow: [0.9, -0.7, 0], pad: [0.006, 0.155, 0.03], curl: 1, first: 0.08 })
      return { jaw: 0.08 + 0.45 * chatter(t), smile: 0.12, brow: 0.35 + 0.5 * along, look: sin(t * 0.7) > 0 ? eye : b.toward(mark), emotion: 'wary' }
    },
  },

  // The fish, in the woodcut.
  ballad: {
    speaks: true,
    begin: (a) => ({ sheet: a.hold(P.balladOfAFish(), 'ballad'), rest: a.hold(P.bundle(), 'ballads') }),
    pose(b, a, { sheet, rest }, eye) {
      const { t } = a, sway = sin(t * 1.7), tap = max(0, sin(t * 5)) * (sin(t * 0.9) > 0 ? 1 : 0)
      b.lean(0.03, 0.05 * sway, 0.05 * sway)
      const has = b.take(LEFT, V(0.13, 0.36 * b.long, 0.36 + b.girth), { fingers: [-0.45, 0.75, 0.45], palm: [-0.7, -0.05, 0.7], elbow: [0.8, -0.8, -0.1], pad: [0.018, 0.105, 0.02], curl: 0.4, flat: 0.8 })
      turn(sheet, -0.22, eye.yaw * 0.8 + 0.03 * sway, 0.05 * sway)
      const s = sheet.scale.x
      sheet.position.copy(has).sub(basis.set(0.1, -0.07, 0).multiplyScalar(s).applyQuaternion(sheet.quaternion))
      const mark = at.set(-0.06, -0.02, 0.016 + 0.012 * tap).multiplyScalar(s).applyQuaternion(sheet.quaternion).add(sheet.position)
      b.take(RIGHT, mark.clone(), { fingers: [-0.7, 0.5, 0.25], palm: [-0.1, -0.2, -1], elbow: [0.9, -0.7, 0], pad: [0.006, 0.155, 0.03], curl: 1, first: 0.08 })
      // The others are rolled under the arm that points.
      rest.position.set(-0.235 - b.girth, 0.24 * b.long, 0.02)
      turn(rest, 1.35, 0.1, 0)
      return { jaw: 0.2 + 0.6 * chatter(t * 0.9), smile: 0.45, brow: 1.1 + 0.4 * sway, look: eye, emotion: 'warm' }
    },
  },

  // One hand is wiped to be shaken. The other has the knife.
  butcher: {
    speaks: true,
    begin(a) {
      const stains = P.blood()
      a.body.limb[LEFT].wrist.add(stains)
      a.props.push(stains)
      return { knife: a.hold(P.knife(), 'knife') }
    },
    pose(b, a, { knife }, eye) {
      const { t } = a, c = t % 9, offer = spell(c, 3.4, 4.3, 7.4, 8.4), rub = sin(t * 7) * (1 - offer)
      b.lean(0.05 + 0.05 * offer, 0.06, 0)
      const has = b.take(LEFT, V(0.2, 0.33 * b.long, 0.27 + b.girth), { fingers: [-0.35, 0.25, 0.9], palm: [-0.95, -0.05, -0.2], elbow: [0.85, -0.7, -0.2], pad: [0.03, 0.076, 0.004], curl: 1.02 })
      knife.position.copy(has)
      turn(knife, 0.12, -0.7, 0.22)
      const wipe = V(-0.075, 0.01 + 0.055 * rub, 0.2 + b.girth), out = V(-0.12, 0.23 * b.long, 0.47 + b.girth)
      b.take(RIGHT, wipe.lerp(out, offer), { fingers: [-0.5 + 0.35 * offer, -0.7 + 0.75 * offer, 0.1 + 0.85 * offer], palm: [-0.15 - 0.8 * offer, 0.05 + 0.25 * offer, -1 + 0.9 * offer], elbow: [0.85, -0.6, -0.3], pad: [0.018, 0.07, 0], curl: 0.22, spread: 0.3 })
      return { jaw: 0.04 + 0.35 * chatter(t) * offer, smile: 0.75, brow: 0.5, look: offer > 0.2 ? eye : { yaw: eye.yaw * 0.8, pitch: -0.16 }, emotion: 'warm' }
    },
  },

  // Kidskin, turned over the thumb.
  glover: {
    begin: (a) => ({ glove: a.hold(P.kidGlove(), 'glove') }),
    pose(b, a, { glove }) {
      const { t } = a, k = 0.5 + 0.5 * sin(t * 1.3)
      b.lean(0.08, 0.02, 0)
      const has = b.take(LEFT, V(0.05, 0.38 * b.long, 0.3 + b.girth), { fingers: [-0.55, 0.7, 0.35], palm: [-0.65, -0.1, -0.7], elbow: [0.7, -0.9, 0], pad: [0.03, 0.1, 0.03], curl: 0.55 })
      glove.position.copy(has).add(basis.set(-0.004, 0.018, 0.01).multiplyScalar(glove.scale.x))
      turn(glove, -0.05, 0.3 * sin(t * 0.6), 0.12)
      b.take(RIGHT, V(-0.045, (0.43 - 0.035 * k) * b.long, 0.31 + b.girth), { fingers: [-0.75, 0.3, 0.35], palm: [-0.3, -0.35, -0.85], elbow: [0.85, -0.75, 0], pad: [0.045, 0.1, 0.035], curl: 0.95 })
      return { jaw: 0.02, smile: 0.22, brow: 0.25 + 0.3 * k, look: b.toward(glove.position) }
    },
  },

  // The Duke of Milan makes his bow, and then the hand comes out.
  player: {
    speaks: true,
    begin: () => ({}),
    pose(b, a, d, eye) {
      const first = a.stage === 'like' || a.stage === 'line' ? 9 : a.t
      const bow = a.stage === 'thought' || !a.stage ? spell(first, 0.5, 1.5, 2.5, 3.6) : 1 - ease(0, 0.9, a.since)
      const low = min(1, bow) * (a.stage === 'thought' || !a.stage ? 1 : 0.4)
      const beg = 1 - low, k = 0.5 + 0.5 * sin(a.t * 1.4)
      b.lean(0.72 * low + 0.06, 0.08, 0)
      b.head(0.12 * low, 0, 0.07 * beg)
      const sweep = V(-0.42, 0.2 * b.long, 0.18), palm = V(-0.13, (0.3 + 0.012 * k) * b.long, 0.44 + b.girth)
      b.take(RIGHT, sweep.lerp(palm, beg), { fingers: [0.75 - 0.95 * beg, -0.35 + 0.5 * beg, 0.45 + 0.5 * beg], palm: [0.1 - 0.2 * beg, 0.5 + 0.5 * beg, 0.7 - 0.7 * beg], elbow: [0.9, -0.5, -0.2], pad: [0.02, 0.07, 0], curl: 0.2, spread: 0.45 })
      b.take(LEFT, V(-0.02, 0.33 * b.long, 0.17 + b.girth), { fingers: [-0.9, 0.35, -0.1], palm: [-0.05, 0, -1], elbow: [0.7, -0.75, 0.1], pad: [0.02, 0.07, 0], curl: 0.3 })
      return { jaw: 0.05 + 0.5 * chatter(a.t) * beg, smile: 0.5, brow: 1.1 * beg, blink: 0.8 * low, look: low > 0.4 ? { yaw: 0, pitch: -0.2 } : eye, emotion: 'warm' }
    },
  },
}

export const people = Object.fromEntries(Object.entries(kits).map(([name, kit]) => [name, (c) => perform(kit, c)]))
