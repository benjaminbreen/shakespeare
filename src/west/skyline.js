// Distant houses run the same design as the walkable ones. Keep the
// outline, bays, overhangs and lit casements. Below the resolution of a
// tile or brick, bake its average colour into a single mesh per strip.
import { Color, DoubleSide, MeshLambertMaterial } from 'three'
import { Frame, glow, stocks } from '../places/craft.js'

const pigment = {
  brick: new Color(0xb36a4a),
  tiles: new Color(0xa45136),
  stone: new Color(0xa99e8c),
  wood: new Color(0xcac1b8),
  plaster: new Color(0xeee7d6),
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
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.hours = glow
    shader.fragmentShader = 'uniform float hours;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        if (vMapUv.x >= 0.) {
          vec3 panes = texture2D(map, vMapUv).rgb;
          diffuseColor.rgb *= panes;
          if (vMapUv.x >= 8.) totalEmissiveRadiance += panes * vec3(2.8,.92,.15) * (.15 + hours);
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
