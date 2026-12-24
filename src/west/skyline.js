// Distant houses run the same design as the walkable ones and keep the
// outline, bays, overhangs, frame and lit casements. A strip of houses is
// still one mesh and one draw, but its plaster, tile, brick, stone and
// timber read the same swatches and the same weathering as the near walls,
// so a house does not change colour or go flat as it comes into range.
import { Color, DoubleSide, MeshLambertMaterial } from 'three'
import { paneSample } from '../places/glazing.js'
import { lift } from '../world/photographs.js'
import { Frame, candle, glow, wet, lie, stocks, scale, wallWeather, roofWeather } from '../places/craft.js'

// Anything without a swatch keeps a flat average of its near material.
const pigment = {
  brick: new Color(0xb36a4a),
  tiles: new Color(0xa45136),
  stone: new Color(0xa99e8c),
  wood: new Color(0xcac1b8),
  plaster: new Color(0xeee7d6),
  // Laths over the dark room, averaged.
  lattice: new Color(0x5c5549),
  cloth: new Color(0xd8d0c0),
  earth: new Color(0x9a8a6c),
  cobble: new Color(0x9a9080),
}
// Which swatch a face reads. The band rides on the texture coordinate:
// u = 64 × band + the face's own u, which starts at 0 on every face. Band
// 0 is the leaded glass (8 and over within it: a lit room), and u = −1 is
// flat colour.
const bands = { plaster: 1, lime: 1, tiles: 2, brick: 3, stone: 4, wood: 5, straw: 6, shingles: 7 }
const width = 64
// A coordinate at or past this is a wall or roof swatch, not a pane.
export const swatches = width

const paint = new Color()
const solid = [-1, 0]
const paneUV = [1, 1]

export function skylineMaterial() {
  const stock = stocks()
  const surface = new MeshLambertMaterial({
    vertexColors: true, side: DoubleSide, map: stock.glass.map,
  })
  // Too far off for a lantern to reach, and it needs every texture it has.
  surface.defines = { NO_LAMPS: '' }
  surface.customProgramCacheKey = () => 'skyline-swatches-4'
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      hours: glow, waterFilm: wet, lie, powder: { value: stock.noise },
      plasterMap: { value: stock.plaster.map }, tilesMap: { value: stock.tiles.map },
      brickMap: { value: stock.brick.map }, stoneMap: { value: stock.stone.map },
      woodMap: { value: stock.wood.map }, strawMap: { value: stock.straw.map },
      shinglesMap: { value: stock.shingles.map },
    })
    shader.vertexShader = 'varying vec3 mortar;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nmortar = (modelMatrix * vec4(position, 1.)).xyz;')
    shader.fragmentShader = `
      uniform float hours, waterFilm;
      uniform sampler2D powder, lie, plasterMap, tilesMap, brickMap, stoneMap, woodMap, strawMap, shinglesMap;
      // The mean of what each brick near by is given in places/craft.js.
      vec3 brickTone(vec3 c){c*=vec3(.94,.9,.89);return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.76);}
      varying vec3 mortar;
      ${wallWeather}
      ${roofWeather}
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        float band = floor(vMapUv.x / ${width}.);
        if (vMapUv.x >= 0. && band < .5) {
          ${paneSample}
          diffuseColor.rgb *= panes;
          float fire = vMapUv.x >= 8. ? 1. : step(.64, fract(sin(floor(mortar.y / 2.89) * 91.8 + floor((mortar.x + mortar.z) * .156)) * 713.39));
          ${candle}
          totalEmissiveRadiance += panes * flame * fire;
          // By day the near glass shows the sky; give the far panes a share.
          totalEmissiveRadiance += panes * vec3(.46, .5, .52) * .22 * (1. - hours);
        } else if (band > .5) {
          // The band is constant across a face, so the slopes of the
          // coordinate are those of the swatch.
          vec2 swatchUV = vec2(vMapUv.x - ${width}. * band, vMapUv.y);
          vec2 sx = dFdx(vMapUv), sy = dFdy(vMapUv);
          vec3 swatch = band < 1.5 ? textureGrad(plasterMap, swatchUV, sx, sy).rgb
            : band < 2.5 ? textureGrad(tilesMap, swatchUV, sx, sy).rgb
            : band < 3.5 ? brickTone(textureGrad(brickMap, swatchUV, sx, sy).rgb)
            : band < 4.5 ? textureGrad(stoneMap, swatchUV, sx, sy).rgb
            : band < 5.5 ? textureGrad(woodMap, swatchUV, sx, sy).rgb * ${lift.wood.toFixed(1)}
            : band < 6.5 ? textureGrad(strawMap, swatchUV, sx, sy).rgb
            : textureGrad(shinglesMap, swatchUV, sx, sy).rgb;
          diffuseColor.rgb *= swatch;
          float ground = texture2D(lie, vec2((mortar.x + 512.) / 512., .5)).r;
          if (band < 1.5 || (band > 2.5 && band < 4.5)) {
            diffuseColor.rgb = weatherWall(diffuseColor.rgb, mortar, ground, powder, waterFilm, band < 1.5);
          } else {
            // The same broad patches and wall-foot splash as the near
            // timber and tile (craft.js).
            vec2 strokeUV = vec2(mortar.x + mortar.z, mortar.y);
            float patchy = texture2D(powder, strokeUV * .163).r - .5;
            vec2 grainUV = strokeUV + vec2(.24 * mortar.y, .57 * mortar.z - .32 * mortar.x);
            float age = texture2D(powder, grainUV * .36).r - .5;
            float foot = 1. - smoothstep(-.06, .92 + patchy * 1.45, mortar.y - ground);
            diffuseColor.rgb *= vec3(1. + .17 * patchy) * (1. - vec3(.5, .43, .52) * foot) * (1. - waterFilm * .098);
            if (band > 4.5 && band < 5.5) diffuseColor.rgb *= 1. + age * vec3(.20, .26, .30);
            if ((band > 1.5 && band < 2.5) || band > 5.5) diffuseColor.rgb = weatherRoof(diffuseColor.rgb, mortar, powder, ROOF_TINT);
          }
        }
      `)
  }
  return surface
}

export class Skyline extends Frame {
  face(a, b, c, d, color, skin = 'wood', uv, shade) {
    const pane = skin === 'glass' || skin === 'glow'
    const band = bands[skin]
    if (skin === 'wood' || pane) {
      // Thin studs on the side elevations go, the window bars stay.
      const across = Math.abs(a[0] - d[0]) + Math.abs(a[1] - d[1]) + Math.abs(a[2] - d[2])
      if (!pane && across > 0.09 && across < 0.106) return
      // Stand timber and glass a little prouder than on the near house.
      // The depth buffer cannot tell a centimetre at a hundred metres.
      const out = pane ? 0.045 : 0.022
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      const k = out / (Math.hypot(nx, ny, nz) || 1)
      nx *= k, ny *= k, nz *= k
      const lift = (p) => [p[0] + nx, p[1] + ny, p[2] + nz]
      a = lift(a), b = lift(b), c = lift(c), d = lift(d)
    }
    if (pane) uv ||= paneUV
    else if (band) {
      const k = scale[skin] || scale.plaster
      uv ||= [
        Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / k[0],
        Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / k[1],
      ]
    } else {
      if (pigment[skin]) color = paint.set(color).multiply(pigment[skin])
      uv = solid
    }
    super.face(a, b, c, d, color, 'skyline', uv, shade)
    const uvs = this.bins.get('skyline').uv
    if (band) for (let i = uvs.length - 8; i < uvs.length; i += 2) uvs[i] += width * band
    else if (!pane) uvs.fill(-1, uvs.length - 8)
    else if (skin === 'glow') for (let i = uvs.length - 8; i < uvs.length; i += 2) uvs[i] += 8
  }
  box(x, y, z, w, h, d, color, turn, skin) {
    // Only chimneys, their crowns, the stone footing and the heavier
    // timbers need volume at this distance.
    if (h < 0.04) return
    const band = bands[skin]
    if (!band && pigment[skin]) color = paint.set(color).multiply(pigment[skin])
    const start = this.bins.get('skyline')?.uv.length || 0
    const k = scale[skin] || scale.plaster
    super.box(x, y, z, w, h, d, color, turn, 'skyline', band ? [Math.max(w, d) / k[0], h / k[1]] : undefined)
    const uvs = this.bins.get('skyline').uv
    if (band) for (let i = start; i < uvs.length; i += 2) uvs[i] += width * band
    else uvs.fill(-1, start)
  }
  // Round posts and pots are too small to carry a swatch.
  add(geometry, x, y, z, w, h, d, color, rotation, skin, uv) {
    if (skin === 'skyline') return super.add(geometry, x, y, z, w, h, d, color, rotation, skin, uv)
    const start = this.bins.get('skyline')?.uv.length || 0
    const flat = pigment[skin] ? paint.set(color).multiply(pigment[skin]).clone() : color
    super.add(geometry, x, y, z, w, h, d, flat, rotation, 'skyline', uv)
    this.bins.get('skyline').uv.fill(-1, start)
  }
}
