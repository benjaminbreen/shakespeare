// The same bed of stone continues across the heads and sills. Generate the
// quarry marks once at load, then draw complete walls together.
import * as T from 'three'
import { stocks, texture, wallWeather, wet } from '../places/craft.js'
import { rng } from '../motion.js'

const { sin, PI } = Math

function grain(g, w, h, scale, random) {
  const pixels = g.getImageData(0, 0, w, h)
  const d = pixels.data
  for (let i = 0; i < d.length; i += 4) {
    const tint = scale * (random() - 0.5)
    d[i] += tint
    d[i + 1] += tint
    d[i + 2] += tint * 0.91
  }
  g.putImageData(pixels, 0, 0)
}

function stone() {
  const r = rng(158302)
  const map = texture(1536, 1024, (g, w, h) => {
    g.fillStyle = '#968370'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 12; j++) {
      const y = (j * h) / 12
      let x = 0
      for (let i = 0; i < 9; i++) {
        const l = i === 8 ? w : x + ((w - x) / (9 - i)) * (0.66 + 0.68 * r())
        const height = h / 12
        for (const offset of [-w, 0, w]) {
          const a = x + offset + (((j % 2) * 0.5 + r() * 0.012) * w) / 9
          const b = a + l - x - 1.2
          if (b < 0 || a > w) continue
          g.beginPath()
          g.moveTo(a + 4 * r(), y + 1.6)
          g.lineTo(b - 3 - r() * 3, y + r() * 2 + 0.6)
          g.lineTo(b, y + 1 + r() * 8)
          g.lineTo(b - r() * 2, y + height - 3)
          g.lineTo(b - 12, y + height - 0.9)
          g.lineTo(a + r() * 4, y + height - 1.4)
          g.closePath()
          g.save()
          g.clip()
          const colour = [
            '#e9dfca',
            '#ddd4be',
            '#e3dac5',
            '#f4e7ce',
            '#d5c5b0',
            '#f8edd8',
            '#d1c4af',
            '#dbc9ba',
          ][Math.floor(8 * r())]
          g.fillStyle = colour
          g.fillRect(a, y, b - a, height)
          const light = g.createLinearGradient(0, y, 0, y + height)
          light.addColorStop(0, '#fffcebc4')
          light.addColorStop(0.07, '#fff8e546')
          light.addColorStop(0.66, '#7356450a')
          light.addColorStop(0.91, '#4826191f')
          light.addColorStop(1, '#34251381')
          g.fillStyle = light
          g.fillRect(a, y, b - a, height)
          // A little chipping at the arrises, with a lip catching light
          // below each cut. Use a separate sequence to preserve the courses.
          const chip = rng(2489 + 9 * j + i)
          for (let k = 0; k < 9; k++) {
            const p = a + chip() * (b - a)
            const v = y + (chip() < 0.5 ? 1.1 : height - 1.4)
            const radius = 0.7 + 3.4 * chip() ** 3
            for (const t of [1.1, 0]) {
              g.fillStyle = t ? '#fff1cd9b' : '#664c3b95'
              g.beginPath()
              g.ellipse(p, v + t, radius * 1.95, radius, -0.14, 0, 2 * PI)
              g.fill()
            }
          }
          for (let k = 0; k < 339; k++) {
            const p = a + r() * (b - a),
              v = y + r() * height,
              f = r()
            g.fillStyle = f < 0.4 ? '#56453633' : f < 0.88 ? '#fffae62d' : '#493b3036'
            g.beginPath()
            if (k < 53) g.ellipse(p, v, 1 + r() * 16, 0.18 + r() * 0.8, 0.07 * (j % 4), 0, 2 * PI)
            else g.ellipse(p, v, 0.4 + r() ** 3 * 3.3, 0.19 + r() ** 3 * 2.3, 0.4, 0, 2 * PI)
            g.fill()
          }
          if (r() < 0.44) {
            const start = a + r() * (b - a)
            g.beginPath()
            g.moveTo(start, y)
            for (let k = 1; k < 10; k++) g.lineTo(start + 18 * sin(k * 0.47) + r() * 9, y + k * 6.8)
            g.strokeStyle = '#62482c6b'
            g.lineWidth = 0.96
            g.stroke()
          }
          g.restore()
        }
        x = l
      }
    }
    grain(g, w, h, 27, r)
  })
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.03,
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 6,
    specular: 0x080504,
  })
}

// A thin lime wash picks up trowel marks and patches where it has rubbed
// down to the coarser coat. No horizontal boundary at an arbitrary height.
function limewash() {
  const r = rng(27113)
  const map = texture(768, 768, (g, w, h) => {
    g.fillStyle = '#f1e8d7'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 6800; i++) {
      const x = r() * w,
        y = r() * h,
        radius = 0.45 + 36 * r() ** 6
      g.fillStyle = i % 3 === 0 ? '#754c2b0b' : '#fffbea34'
      g.beginPath()
      g.ellipse(x, y, radius, radius * (0.09 + 0.69 * r()), r() * 2, 0, 2 * PI)
      g.fill()
    }
    for (let j = 0; j < 9; j++) {
      let x = r() * w,
        y = r() * h
      g.beginPath()
      g.moveTo(x, y)
      for (let k = 0; k < 12; k++) {
        x += (r() - 0.51) * 8
        y += 4 * r()
        g.lineTo(x, y)
      }
      g.strokeStyle = '#50392545'
      g.lineWidth = 0.9
      g.stroke()
    }
    grain(g, w, h, 25, r)
  })
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.01,
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 5,
    specular: 0x090604,
  })
}

function bind(b, name, material, dx, dy) {
  b.material(name, material)
  const { pos, norm, uv } = b.bins.get(name)
  for (let i = 0, u = 0; i < pos.length; i += 3, u += 2) {
    const horiz = Math.abs(norm[i + 1]) > 0.7
    uv[u] = (Math.abs(norm[i]) > 0.7 ? pos[i + 2] : pos[i]) / dx
    uv[u + 1] = (horiz ? pos[i + 2] : pos[i + 1]) / dy
  }
  // Both the ashlar and the wash are continuous faces here. Leave out
  // the repeated shadows of the town's projecting timber storeys.
  material.customProgramCacheKey = () => 'windsor-wash'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wetWalls: wet, powder: { value: stocks().noise } })
    s.vertexShader =
      'varying vec3 castle;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncastle=position;')
    s.fragmentShader =
      'varying vec3 castle; uniform float wetWalls; uniform sampler2D powder;\n' +
      wallWeather +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float eaves=smoothstep(7.8,8.73,castle.y)*float(castle.x<7.9);
      diffuseColor.rgb=weatherWall(diffuseColor.rgb,castle,.04,powder,wetWalls,false)*(1.-.24*eaves);
    `,
      )
  }
}

// Soft occlusion where walls meet the floor. The plan supplies the edges.
// Upper lintels and raised sills never cast a stripe through a doorway.
function edges({ house }, b) {
  const mat = new T.MeshBasicMaterial({
    map: texture(8, 128, (g, w, h) => {
      const fade = g.createLinearGradient(0, h, 0, 0)
      fade.addColorStop(0, '#170e08a1')
      fade.addColorStop(0.23, '#24140b5c')
      fade.addColorStop(0.52, '#1e110c27')
      fade.addColorStop(1, '#1c120f00')
      g.fillStyle = fade
      g.fillRect(0, 0, w, h)
    }),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  mat.map.wrapT = T.ClampToEdgeWrapping
  b.material('wall contact', mat)
  for (const box of house.walls) {
    if (box.kind !== 'wall' || box.off) continue
    for (const y of [0.04, 4.2]) {
      if (box.y > y + 0.08 || box.Y < y + 0.16) continue
      const w = box.X - box.x,
        d = box.Z - box.z
      if (Math.max(w, d) < 0.75 || Math.min(w, d) > 0.561) continue
      for (const sign of [-1, 1]) {
        const x = (box.X + box.x) / 2,
          z = (box.Z + box.z) / 2
        const offset = sign * Math.min(w, d) * 0.5
        const l = Math.max(w, d) / 2
        const px = x + (d > w ? offset + sign * 0.08 : 0),
          pz = z + (w >= d ? offset + sign * 0.08 : 0)
        if (
          !house.rooms.some(
            (q) => Math.abs(q.floor - y) < 0.01 && px >= q.x && px <= q.X && pz >= q.z && pz <= q.Z,
          )
        )
          continue
        b.local(x + (d > w ? offset : 0), y + 0.0048, z + (w >= d ? offset : 0), d > w ? PI / 2 : 0, () => {
          b.face(
            [-l, 0, 0],
            [l, 0, 0],
            [l + 0.077, 0, sign * 0.485],
            [-l - 0.077, 0, sign * 0.485],
            0xffffff,
            'wall contact',
            [1, 1],
          )
        })
      }
    }
  }
  b.complete({}, false)
}

// An old passage wears differently from the edges under the presses.
// Keep gaps between boards, their nail heads and their actual grain.
function scratches(b) {
  const r = rng(10058)
  const rows = b.bins.get('wood')
  const nails = []
  for (let i = 0; i < rows.pos.length; i += 12) {
    const { pos, norm } = rows
    const [x, y, z] = pos.slice(i, i + 3)
    if ((Math.abs(y - 4.2) > 0.0001 && Math.abs(y - 0.04) > 0.0001) || norm[i + 1] < 0.99) continue
    if (pos[i + 3] - x < 0.42 || Math.abs(z - pos[i + 8] - 0.25) > 0.06) continue
    const low = 1 - 0.18 * r()
    for (let j = 0; j < 12; j++) rows.color[i + j] *= low
    const worn = Math.abs(z + 1.59) < 0.97 || Math.abs(x - 26.42) < 1.42
    for (let j = 0; j < 3 + (worn ? 7 : 0); j++) {
      const u = x + 0.03 + r() * (pos[i + 3] - x - 0.294),
        v = z - 0.023 - 0.164 * r()
      const len = 0.035 + r() * 0.201,
        edge = 0.001 + r() * 0.006
      const tint = j % 3 ? 0x57331d : 0xe0b583
      nails.push([u, v, y, len, edge, tint])
    }
    for (const t of [x + 0.045, pos[i + 3] - 0.045])
      for (const v of [z - 0.035, z - 0.18]) nails.push([t, v, y, 0.013, 0.012, 0x4c3024])
  }
  for (const [x, z, y, d, l, c] of nails) {
    const t = y + 0.00166
    b.face([x, t, z], [x + d, t, z + 0.005], [x + d, t, z + l + 0.004], [x, t, z + l], c, 'base')
  }
}

export function finishMasonry(site, clear) {
  const { b } = site
  bind(b, 'stone', stone(), 4.8, 3.32)
  bind(b, 'plaster', limewash(), 3.83, 3.63)
  edges(site, clear)
  scratches(b)
}
