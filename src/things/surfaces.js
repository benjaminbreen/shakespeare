// One atlas for small objects. Each face chooses a square at build time,
// so gilding, paper, wood and steel can turn together in one draw.
import { CanvasTexture, DoubleSide, MeshPhongMaterial } from 'three'
import { rng } from '../motion.js'

export const finish = {
  plain: 0,
  oak: 1,
  hide: 2,
  pages: 3,
  twine: 4,
  paper: 5,
  linen: 6,
  apple: 7,
  crust: 8,
  silk: 9,
  chased: 10,
  metal: 11,
  glaze: 12,
  ballad: 13,
  binding: 14,
  hoop: 15,
}
const { sin, cos, PI } = Math
const tau = PI * 2
let atlas

function makeAtlas() {
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const c = page.getContext('2d'),
    r = rng(17691)
  const rect = (x, y, w, h, colour) => {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  const line = (path, colour, width = 1, fill) => {
    const p = new Path2D(path)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    c.strokeStyle = colour
    c.lineWidth = width
    c.stroke(p)
  }
  const at = (x, y, a, draw) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    draw()
    c.restore()
  }
  const box = (x, y, w, h, colour, pen = 1) => {
    c.lineWidth = pen
    c.strokeStyle = colour
    c.strokeRect(x, y, w, h)
  }
  const ink = '#38241d'
  // A small seeded field gives fine tooth to the larger painted strokes.
  const tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const g = tile.getContext('2d'),
    noise = g.createImageData(64, 64)
  for (let k = 0; k < noise.data.length; k += 4) {
    noise.data[k + 3] = 50 * r() ** 3
  }
  g.putImageData(noise, 0, 0)
  const tooth = c.createPattern(tile, 'repeat')
  const paint = (id, colour, draw, grain = 0.7) => {
    c.save()
    c.translate((id % 4) * 256, (id >> 2) * 256)
    c.beginPath()
    c.rect(0, 0, 256, 256)
    c.clip()
    rect(0, 0, 256, 256, colour)
    c.translate(8, 8)
    draw()
    c.globalAlpha = grain
    rect(-8, -8, 256, 256, tooth)
    c.restore()
  }
  const grain = (count, width, bend) => {
    for (let i = 0; i < count; i++) {
      const x = r() * 274 - 17,
        y = r() * 300 - 201,
        h = r() * 281 + 87
      const dx = bend * (0.5 + 0.42 * sin(x / 18))
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x - dx, y + 0.54 * h, x + dx * 2, y + 0.37 * h, x + dx, y + h)
      c.lineWidth = 0.25 + width * r() ** 3
      c.strokeStyle = i % 3 ? '#5e402837' : '#fff8d852'
      c.stroke()
    }
  }
  paint(finish.plain, '#fff', () => {}, 0)
  paint(finish.oak, '#eee6db', () => grain(323, 4.2, 9))
  paint(finish.hoop, '#eedfd0', () => at(240, 0, PI / 2, () => grain(160, 6.2, 3)))
  paint(
    finish.hide,
    '#eee4d9',
    () => {
      for (let i = 0; i < 220; i++)
        at(r() * 244, r() * 244, r() * PI, () => line('M0 0l5 2 5 -1 2 3', '#3a21151f', 0.8))
    },
    1,
  )
  paint(finish.pages, '#f8ebd7', () => {
    for (let i = 0; i < 76; i++) rect(-8, r() * 256 - 8, 256, 0.7 + 3 * r(), '#6c462628')
    for (let i = 0; i < 9; i++) rect(-8, 25 * i, 256, 1, '#683d204b')
  })
  paint(finish.twine, '#f5e2c6', () => {
    for (let x = -210; x < 260; x += 8) {
      line('M' + x + ' -8l200 256', '#45271878', 3)
      line('M' + (x + 3) + ' -8l200 256', '#fffde7af', 2)
    }
  })
  paint(
    finish.paper,
    '#fff8e8',
    () => {
      for (let i = 0; i < 50; i++) rect(-8, i * 5, 256, 1, '#8553391e')
      for (let i = 0; i < 5; i++) rect(49 * i, -8, 1, 256, '#63403022')
    },
    0.56,
  )
  const weave = () => {
    for (let i = 0; i < 240; i += 4) {
      rect(-8, i, 256, 1, '#4b2a1d4d')
      rect(i, -8, 1, 256, '#6833174f')
    }
  }
  paint(finish.linen, '#f8efe6', weave)
  paint(finish.apple, '#fff5dc', () => {
    for (let i = 0; i < 290; i++) rect(r() * 240, r() * 240, 1.2, r() * 5, '#8f431e7a')
    for (let i = 0; i < 85; i++) rect(r() * 240, r() * 240, 2, 2, '#fff7ae')
  })
  paint(
    finish.crust,
    '#f3dcb8',
    () => {
      for (let i = 0; i < 180; i++) rect(r() * 240, r() * 240, 1 + r() * 5, 2 + r() * 4, '#86411657')
      for (let i = 0; i < 95; i++) rect(r() * 240, r() * 240, 2, 2, '#ffefd4de')
    },
    1,
  )
  const flower = (x, y, radius, colour, fill) =>
    at(x, y, 0, () => {
      c.scale(radius / 20, radius / 20)
      for (let j = 0; j < 6; j++) {
        line('M0 -2Q-15 -16 0 -20Q15 -16 0 -2M0 -5V-14', colour, 1.7, fill)
        c.rotate(tau / 6)
      }
      rect(-3, -3, 6, 6, colour)
    })
  paint(finish.silk, '#fbf7ec', () => {
    for (let i = 0; i <= 5; i++)
      for (let j = 0; j <= 5; j++)
        at(60 * i - (j % 2) * 30, 48 * j, 0, () => {
          line('M-30 0Q0 -9 0 -24Q0 -9 30 0Q0 9 0 24Q0 9 -30 0', '#714727a5', 2)
          flower(0, 0, 12, '#7b6627a0')
        })
    weave()
  })
  paint(
    finish.metal,
    '#fff',
    () => {
      for (let i = 0; i < 35; i++) rect(r() * 180, r() * 244, r() * 73, 0.7, '#74674a30')
    },
    0.26,
  )
  // Foliate chasing follows the two registers around the bowl.
  paint(finish.chased, '#f6f1e6', () => {
    for (let j = 0; j < 2; j++)
      at(0, 60 + 120 * j, 0, () => {
        c.scale(1, 1.8)
        for (let i = 0; i < 6; i++)
          at(40 * i + 20, 0, 0, () => {
            line('M-20 0Q-8 -51 20 0Q9 43 -20 0M-20 0Q-28 20 -14 26Q-11 15 -20 0', '#71553c', 1.9)
            flower(0, 0, 12, '#7e6441', '#ebbd61')
          })
      })
    for (const y of [0, 111, 229]) {
      rect(-8, y, 256, 9, '#83643a')
      rect(-8, y + 2, 256, 5, '#f2c85f')
    }
  })
  // Blue and orange chevrons on tin-glazed earthenware. London Museum A23683.
  paint(finish.glaze, '#fffbe8', () => {
    const blue = '#12336b',
      ochre = '#ee8d30'
    for (const y of [15, 31, 187, 203]) rect(-8, y, 256, 7, blue)
    for (const y of [47, 169]) rect(-8, y, 256, 10, ochre)
    for (let x = 0; x < 240; x += 24)
      at(x, 70, 0, () => {
        for (let i = 0; i < 3; i++) at(0, i * 28, 0, () => line('M0 24L12 0 24 24', i === 1 ? ochre : blue, 6))
      })
  })
  // A hand press impression with a ship device and three columns of
  // stanzas. Short marks stand in for type at the scale of a carried leaf.
  paint(finish.ballad, '#fff4dc', () => {
    box(5, 7, 230, 226, ink, 1.6)
    box(8, 10, 224, 220, ink)
    for (const x of [20, 220]) flower(x, 25, 10, ink)
    for (const y of [39, 104, 223]) rect(12, y, 216, 1.6, ink)
    c.textAlign = 'center'
    c.fillStyle = ink
    c.font = 'bold 22px Georgia,serif'
    c.fillText('A new Ballad', 120, 33, 164)
    at(120, 95, 0, () => {
      line('M-49 -12Q0 -4 48 -15L34 0H-33Z M0 -9V-50L16 -45L0 -42 M-26 -10V-40M25 -12V-41', ink, 2, ink)
      for (const x of [-25, 0, 25])
        at(x, x ? 2 : -5, 0, () => {
          line('M-11 -36H11L7 -13H-10Q-4 -27 -11 -36M-14 -36H14M-5 -36Q0 -24 -6 -13M7 -36L3 -13', ink, 1.5)
        })
      for (let j = 0; j < 7; j++) rect(-60 + r() * 31, j * 0.8, 63 + r() * 28, 0.6, ink)
    })
    for (const x of [14, 176]) {
      box(x, 45, 50, 54, ink, 2)
      flower(x + 25, 72, 22, ink, '#bba889')
    }
    for (const x of [14, 86, 158])
      for (let i = 0; i < 22; i++) {
        if (i % 5 === 4) continue
        const end = 47 + r() * 16
        for (let a = 0; a < end; a += 1.4 + r()) rect(x + a, 109 + i * 5, 1.35, 2 + r() * 2.4, ink)
      }
  })
  // Ochre marks the gold leaf, so changing the book's leather in a shop
  // leaves the tooling untouched. The dark marks are blind impressions.
  paint(finish.binding, '#f5f5f5', () => {
    const gilt = '#ffba18'
    for (const i of [4, 7, 19, 23]) box(i, i, 240 - 2 * i, 240 - 2 * i, i === 4 ? '#724b39' : gilt, 1.8)
    for (let i = 0; i < 4; i++) {
      for (let x = 15; x < 230; x += 15) flower(x, 13, 5, gilt)
      at(32, 32, 0, () => {
        line('M-9 34Q-8 -8 34 -9Q-5 0 -9 34', gilt, 2)
        flower(7, 7, 9, gilt)
      })
      c.translate(240, 0)
      c.rotate(PI / 2)
    }
    at(120, 120, 0, () => {
      for (let i = 0; i < 4; i++) {
        line('M0 -79Q0 -43 40 -40Q43 0 79 0M-4 -60C-48 -48 -22 -22 0 -42C22 -22 48 -48 4 -60', gilt, 2)
        flower(0, -49, 10, gilt)
        flower(32, -32, 6, gilt)
        c.rotate(PI / 2)
      }
      flower(0, 0, 33, gilt, '#884621')
    })
  })
  const tex = new CanvasTexture(page)
  tex.userData.persistent = true
  return tex
}

export function objectFinish() {
  const map = typeof HTMLCanvasElement === 'undefined' ? null : (atlas ??= makeAtlas())
  const m = new MeshPhongMaterial({ map, vertexColors: true, shininess: 49, specular: 0xb9b1a3, side: DoubleSide })
  if (!map) return m
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 polish;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vec2 cell = floor(vec2(uv.x,1.-uv.y)*4.);
      float tag = cell.x + 4.*cell.y;
      float metal = float(tag == ${finish.metal}. || tag == ${finish.chased}.);
      float gloss = float(tag == ${finish.apple}. || tag == ${finish.glaze}. || tag == ${finish.hide}.);
      polish = vec3(metal,gloss,float(tag == ${finish.binding}.));
    `,
      )
    s.fragmentShader =
      'varying vec3 polish;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 imprint=texture2D(map,vMapUv).rgb;
        float gold=smoothstep(.15,.70,imprint.r-imprint.b)*polish.z;
        float metal=max(gold,polish.x);
        diffuseColor.rgb*=imprint*1.04;
      `,
        )
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.57,.15),gold);
      `,
        )
        .replace('#include <specularmap_fragment>', 'float specularStrength=.018+.175*polish.y+.82*metal;')
        .replace(
          '#include <opaque_fragment>',
          `
        // Soft sky above, a darker horizon, and the warm table below.
        vec3 sight=normalize(vViewPosition);
        float h=dot(reflect(-sight,normal),viewMatrix[1].xyz);
        float rim=1.-max(0.,dot(sight,normal));
        float light=clamp(dot(outgoingLight,vec3(1.7)),0.,1.);
        vec3 env=mix(vec3(.38,.197,.092),vec3(.58,.71,.9),smoothstep(-.06,.27,h));
        env*=.28+.72*smoothstep(.03,.42,abs(h));
        outgoingLight*=1.-.48*metal;
        outgoingLight+=metal*light*env*(.22+rim*rim*.44)*sqrt(max(diffuseColor.rgb,vec3(0.)));
        #include <opaque_fragment>
      `,
        )
  }
  return m
}

export function finishObject(b, parent, material = objectFinish()) {
  // Repack the existing UVs, keeping eight texels between adjacent images.
  const { uv, kind } = b.bins.get('base')
  for (let i = 0; i < kind.length; i++) {
    const id = kind[i]
    uv[2 * i] = ((id % 4) * 256 + 8 + 240 * Math.max(0, Math.min(1, uv[2 * i]))) / 1024
    uv[2 * i + 1] = 1 - ((id >> 2) * 256 + 8 + 240 * Math.max(0, Math.min(1, 1 - uv[2 * i + 1]))) / 1024
  }
  b.finish(parent, { base: material })
  b.kind = finish.plain
}
