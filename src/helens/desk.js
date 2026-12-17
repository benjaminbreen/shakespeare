// The room and this seated pose share the stool and the plane of the
// tabletop. In the writer's frame +Z points east towards the casement.
import { Group, Vector3 } from 'three'
import { deskNoise } from '../sound.js'
import { worker } from '../lab/work-pose.js'
import { quill } from '../lab/desk.js'
const { sin, cos, PI } = Math
const ease = (t) => {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
export function takeSeat(parent, profile, x, z) {
  const group = new Group()
  parent.add(group)
  group.position.set(x + 4.71, 3.2, z - 2.2)
  group.rotation.y = PI / 2
  const actor = worker(group, profile, true)
  const pen = quill(group)
  const grip = new Vector3()
  let start,
    prior = -1
  return {
    group,
    update(time, visible) {
      group.visible = visible
      if (!visible) {
        start = null
        prior = -1
        return
      }
      start ??= time
      const t = (time - start) % 13.2
      if (t < prior) prior = -1
      // Dip, draw three lines, hesitate and strike through.
      if (prior < 0.82 && t >= 0.82) deskNoise('dip')
      for (const at of [1.91, 2.79, 4.11, 5.02, 6.32, 7.21]) {
        if (prior < at && t >= at) deskNoise('quill')
      }
      if (prior < 11.87 && t >= 11.87) deskNoise('cross')
      prior = t
      const consider = ease((t - 8.32) / 0.65) * (1 - ease((t - 11.13) / 0.93))
      const nib = t < 8.4 ? Math.max(0, (t - 1.85) / 2.2) : 3
      const stroke = nib % 1
      const reach = ease((t - 0.18) / 0.47) * (1 - ease((t - 1.13) / 0.68))
      const dip = ease((t - 0.67) / 0.2) * (1 - ease((t - 0.98) / 0.16))
      const crossing = ease((t - 11.84) / 0.09) * (1 - ease((t - 12.32) / 0.23))
      const u = stroke < 0.88 ? stroke / 0.88 : 1 - ease((stroke - 0.88) / 0.12)
      const lift = stroke < 0.88 ? 0 : sin(((stroke - 0.88) / 0.12) * PI)
      const px = 0.102 - 0.188 * u + 0.005 * sin(t * 42) - 0.155 * ease((t - 11.87) / 0.42) * crossing
      const pz = 0.578 - 0.025 * Math.floor(nib) + 0.004 * cos(t * 33) - lift * 0.023
      const hold = consider * 0.12 + 0.073 * lift
      // The long spare quill stays in the ink. This is the shorter working pen.
      pen.position.set(
        px + (-0.239 - px) * reach,
        0.832 + hold + 0.191 * reach - 0.091 * dip + 0.002 * (1 + sin(t * 47)),
        pz + (0.752 - pz) * reach - 0.155 * consider,
      )
      pen.rotation.set(
        -0.39 + 0.15 * reach + 0.04 * sin(t * 6),
        0.11 * cos(t * 4.2),
        0.58 - 0.52 * reach - 0.59 * consider + 0.041 * cos(t * 7),
        'ZXY',
      )
      grip.set(0, 0.059, 0).applyQuaternion(pen.quaternion).add(pen.position)
      actor.animate(time, {
        body: [
          0.319 - 0.325 * consider + 0.144 * reach,
          -0.03 - 0.19 * reach + 0.2 * consider,
          -0.042 + 0.05 * sin(t * 1.4),
        ],
        head: [0.37 - 0.54 * consider, -0.09 + 0.41 * consider + px * 0.95, 0.046 * sin(2.1 * t)],
        left: [0.168, 0.841, 0.457 + 0.012 * sin(1.19 * t), 'flat', -0.56],
        right: [grip.x, grip.y, grip.z, 'pinch', 0.5 - 0.413 * reach - 0.26 * consider],
        emotion: consider > 0.6 ? 'wary' : '',
        brow: 0.37 * consider,
        gaze: px + 0.37 * consider,
        blink: ease((t - 8.73) / 0.094) * (1 - ease((t - 8.85) / 0.11)),
      })
    },
    dispose() {
      group.traverse((o) => o.skeleton?.dispose())
    },
  }
}
