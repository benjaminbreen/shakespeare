import * as T from 'three'
import { rng } from '../motion.js'
import { texture, glow } from './craft.js'

export function dayGlass() {
  // Clear hand-blown quarries, with occasional amber or green edges.
  const random = rng(704)
  const map = texture(384, 544, (g) => {
    for (let i = -1; i <= 9; i++)
      for (let j = -1; j <= 9; j++) {
        if ((i + j) % 2) continue
        const x = i * 48,
          y = j * 68
        g.beginPath()
        g.moveTo(x, y - 68)
        g.lineTo(x + 48, y)
        g.lineTo(x, y + 68)
        g.lineTo(x - 48, y)
        g.closePath()
        g.fillStyle = ['#a4dec51a', '#fbe3b324', '#b6ebf32b', '#fff9dd22', '#87cada2a'][
          Math.floor(random() * 5)
        ]
        g.fill()
        g.lineWidth = 5
        g.strokeStyle = '#222527f4'
        g.stroke()
        g.beginPath()
        g.moveTo(x - 43, y)
        g.lineTo(x, y - 60)
        g.strokeStyle = random() > 0.7 ? '#eddfc4da' : '#a5aba8bb'
        g.lineWidth = 2
        g.stroke()
      }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false })
}

// At street level the cool tint of the panes fades as the lights of
// the shops come up. Leave the lead opaque in front of a bright fire.
export function shopGlass() {
  const glass = dayGlass()
  glass.forceSinglePass = true
  glass.onBeforeRender = () => {
    const dark = T.MathUtils.smoothstep(glow.value, 0.13, 1)
    glass.color.setRGB(1 - 0.75 * dark, 1 - 0.87 * dark, 1 - 0.915 * dark)
  }
  return glass
}
