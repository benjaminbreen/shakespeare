// Distant houses run the same design as the walkable ones. Keep the
// outline, bays, overhangs and lit casements. Below the resolution of a
// tile or brick, bake its average colour into a single mesh per strip.
import { Color, DoubleSide, MeshLambertMaterial } from 'three'
import { paneSample } from '../places/glazing.js'
import { Frame, candle, glow, stocks } from '../places/craft.js'

const pigment = {
  brick: new Color(0xb36a4a),
  tiles: new Color(0xa45136),
  stone: new Color(0xa99e8c),
  wood: new Color(0xcac1b8),
  plaster: new Color(0xeee7d6),
  // Laths over the dark room, averaged.
  lattice: new Color(0x5c5549),
}

const paint = new Color()
const solid = [-1, 0]
const paneUV = [1, 1]

// Keep the leaded panes and their changing light in the same draw as
// the walls. An integral offset leaves the repeating glass unchanged.
export function skylineMaterial() {
  const surface = new MeshLambertMaterial({
    vertexColors: true, side: DoubleSide, map: stocks().glass.map,
  })
  // The same candlelight as the near windows (craft.js), lit in the same
  // windows: always where the near house has a lit room, and in the same
  // share of the others, chosen by where they stand.
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.hours = glow
    shader.vertexShader = 'varying vec3 mortar;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nmortar = (modelMatrix * vec4(position, 1.)).xyz;')
    shader.fragmentShader = 'uniform float hours;\nvarying vec3 mortar;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        if (vMapUv.x >= 0.) {
          ${paneSample}
          diffuseColor.rgb *= panes;
          float fire = vMapUv.x >= 8. ? 1. : step(.64, fract(sin(floor(mortar.y / 2.89) * 91.8 + floor((mortar.x + mortar.z) * .156)) * 713.39));
          ${candle}
          totalEmissiveRadiance += panes * flame * fire;
          // By day the near glass shows the sky; give the far panes a share.
          totalEmissiveRadiance += panes * vec3(.46, .5, .52) * .22 * (1. - hours);
        }
      `)
  }
  return surface
}

export class Skyline extends Frame {
  face(a, b, c, d, color, skin = 'wood', uv, shade) {
    if (skin === 'wood') {
      // Omit thin studs on the side elevations but keep the window bars.
      const width = Math.abs(a[0] - d[0]) + Math.abs(a[1] - d[1]) + Math.abs(a[2] - d[2])
      if (width > 0.09 && width < 0.106) return
    }
    if (pigment[skin]) color = paint.set(color).multiply(pigment[skin])
    const pane = skin === 'glass' || skin === 'glow'
    super.face(a, b, c, d, color, 'skyline', pane ? uv || paneUV : solid, shade)
    const uvs = this.bins.get('skyline').uv
    if (!pane) uvs.fill(-1, uvs.length - 8)
    else if (skin === 'glow') for (let i = uvs.length - 8; i < uvs.length; i += 2) uvs[i] += 8
  }
  box(x, y, z, w, h, d, color, turn, skin) {
    // Only the chimney and its crown and the stone footing need volume.
    if (h < 0.04) return
    if (pigment[skin]) color = paint.set(color).multiply(pigment[skin])
    const start = this.bins.get('skyline')?.uv.length || 0
    super.box(x, y, z, w, h, d, color, turn, 'skyline')
    this.bins.get('skyline').uv.fill(-1, start)
  }
}
