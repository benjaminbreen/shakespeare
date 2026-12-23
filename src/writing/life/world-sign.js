import * as T from 'three'

// Each 64-unit trade mark and its glint are drawn once. Both sprites use
// the scene depth buffer so walls and awnings can hide them.
const devices = {
  letter: 'M8 16H56V48H8Z M9 17L32 36L55 17 M9 47L25 31 M55 47L39 31',
  needle: 'M13 51L45 12C53 3 60 11 52 19Z M45 20L50 14 M49 16C61 55 43 60 35 47S17 34 10 35',
  book: 'M32 20Q22 12 10 13V46Q23 45 32 52Q41 45 54 46V13Q42 12 32 20V52 M17 22L25 24 M17 30L25 32 M39 24L47 22 M39 32L47 30',
  mortar: 'M9 27H55Q54 45 39 47L43 53H21L25 47Q10 45 9 27 M7 27H57 M29 27L44 9Q52 6 50 14L40 27 M14 35H50',
  pear: 'M31 21C17 22 27 28 16 35S12 60 32 53C51 59 60 45 48 35S45 21 31 21Z M31 19L30 7 M32 17Q38 5 52 10Q47 21 32 17 M22 38L20 42',
  loaf: 'M8 41Q9 15 32 15Q55 15 56 41Q36 53 8 41Z M10 39Q31 46 54 39 M22 24L26 32 M31 21L35 29 M40 22L44 30',
  scissors:
    'M24 40L51 10 M40 40L13 10 M25 45A8 8 0 1 1 9 45A8 8 0 1 1 25 45 M55 45A8 8 0 1 1 39 45A8 8 0 1 1 55 45',
}

function sprite(group, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const p = canvas.getContext('2d')
  p.translate(64, 64)
  paint(p)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const s = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false, fog: false }))
  group.add(s)
  return s
}
function die(p, device, story) {
  const disc = (r, paint) => {
    p.beginPath()
    p.arc(0, 0, r, 0, Math.PI * 2)
    p.fillStyle = paint
    p.fill()
  }
  const foil = p.createLinearGradient(-22, -34, 22, 34)
  foil.addColorStop(0, '#fffcdb')
  foil.addColorStop(0.52, '#f4c36a')
  foil.addColorStop(0.93, '#bb6f33')
  foil.addColorStop(1, '#ffe490')
  disc(51, '#351c15')
  disc(48, foil)
  disc(42, story ? '#842f21' : '#34251f')
  p.strokeStyle = '#ffecb3'
  p.lineCap = p.lineJoin = 'round'
  p.lineWidth = 4.2
  p.translate(-32, -32)
  p.stroke(new Path2D(devices[device]))
}
function glimmer(p) {
  const flare = p.createRadialGradient(0, 0, 2, 0, 0, 64)
  flare.addColorStop(0, '#ffffec')
  flare.addColorStop(0.31, '#ffdf80ab')
  flare.addColorStop(1, '#e3a42800')
  p.fillStyle = flare
  p.fillRect(-64, -64, 128, 128)
  p.fillStyle = '#fffad0'
  p.fill(new Path2D('M0 -58Q4 -7 46 0Q5 4 0 58Q-4 4 -46 0Q-4 -7 0 -58Z'))
}

// How near Will must be to see one, in metres. A person he has talked to
// before is marked only when he is close enough to talk again.
export const reach = 8
const dim = 5.5, close = 3.4

export function marker(group, device, story, phase) {
  const disc = sprite(group, (p) => die(p, device, story))
  const sparkle = sprite(group, glimmer)
  sparkle.renderOrder = 1
  let emphasis = 0
  return {
    update(q, cam, t, dt, current, known, reduced) {
      const a = reduced ? 0 : t * 2.2 + phase
      const value = current ? 1 : 0
      emphasis = reduced ? value : T.MathUtils.damp(emphasis, value, 14, dt)
      const h = q.citizen.d.height * 0.01
      const f = known ? 1 - T.MathUtils.smoothstep(q.distance, close - 0.9, close) : 1 - T.MathUtils.smoothstep(q.distance, dim, reach)
      const depth = Math.hypot(cam.position.x - q.x, cam.position.y, cam.position.z - q.z)
      const size = T.MathUtils.clamp(depth * 0.046, 0.27, 0.5) * (1 + 0.15 * emphasis)
      disc.position.set(q.x, h + 0.37 + Math.sin(a) * 0.033, q.z)
      disc.visible = f > 0.01
      disc.scale.setScalar(size)
      disc.material.opacity = f * (known ? 0.68 + 0.32 * emphasis : 0.94)
      disc.material.rotation = Math.sin(a * 0.45) * 0.067
      const orbit = a * 0.85
      const pulse = Math.max(0, Math.sin(orbit)) ** 12
      sparkle.visible = disc.visible && !reduced && pulse > 0.02 && ((story && !known) || current)
      if (sparkle.visible) {
        sparkle.position
          .set(Math.cos(orbit), Math.sin(orbit), 0.04)
          .applyQuaternion(cam.quaternion)
          .multiplyScalar(0.364 * size)
          .add(disc.position)
        sparkle.material.opacity = f * pulse
        sparkle.material.rotation = orbit
        sparkle.scale.setScalar(size * (0.25 + 0.4 * pulse))
      }
    },
    hide() {
      disc.visible = sparkle.visible = false
    },
    dispose() {
      for (const s of [disc, sparkle]) {
        s.material.map.dispose()
        s.material.dispose()
      }
    },
  }
}
