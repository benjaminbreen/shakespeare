import * as T from 'three'
import { rng } from '../motion.js'
import { stocks, wet, glow, wind, texture, muck, laid, waterLight } from './craft.js'
const { sin, cos, max, min, hypot, PI } = Math
// A plan painted at build time. The path, soil and masonry weights come from
// actual street and plot positions. Gravel and wheel tracks share the bends.
export function earth(group, style, seed) {
  const n = 2048,
    d = style === 'city' ? 376 : 174,
    shift = style === 'city' ? 10 : 0,
    K = n / d
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const g = canvas.getContext('2d'),
    r = rng(seed + 49),
    urban = style === 'city',
    flat = urban || style === 'magpie' || style === 'helen' || style === 'windsor'
  g.setTransform(K, 0, 0, K, n / 2, n / 2 + shift * K)
  g.fillStyle = urban ? '#b47100' : '#000000'
  g.fillRect(-d / 2, -d / 2 - shift, d, d)
  function fill(x, z, w, h, color, angle = 0) {
    g.save()
    g.translate(x, z)
    g.rotate(-angle)
    g.fillStyle = color
    g.fillRect(-w / 2, -h / 2, w, h)
    g.restore()
  }
  function spot(x, z, w, h, alpha) {
    g.save()
    g.translate(x, z)
    g.scale(w, h)
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    fill.addColorStop(0, 'rgba(0,0,255,' + alpha + ')')
    fill.addColorStop(1, 'rgba(0,0,255,0)')
    g.globalCompositeOperation = 'lighter'
    g.fillStyle = fill
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  function stroke(path, w, color) {
    g.lineWidth = w
    g.strokeStyle = color
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    for (const [x, z] of path) g.lineTo(x, z)
    g.stroke()
  }
  function way(points, w, stone = 0, cart = false) {
    for (let i = 6; i >= 0; i--)
      stroke(
        points,
        w * (0.83 + i * 0.074),
        'rgba(255,' + Math.round(255 * stone) + ',0,' + (i ? 0.21 : 1) + ')',
      )
    if (cart) {
      for (let side of [-1, 1]) {
        const line = points.map(([x, z], i) => {
          const a = points[Math.max(0, i - 1)],
            b = points[Math.min(i + 1, points.length - 1)],
            dx = b[0] - a[0],
            dz = b[1] - a[1]
          const q = (side * 0.821 + 0.081 * cos(0.64 * i) + r() * 0.044) / hypot(dx, dz)
          return [x + dz * q, z - dx * q]
        })
        g.globalCompositeOperation = 'lighter'
        for (const [width, v] of [
          [0.31, 0.085],
          [0.16, 0.16],
          [0.075, 0.19],
        ])
          stroke(line, width, 'rgba(0,0,255,' + v + ')')
        g.globalCompositeOperation = 'source-over'
      }
    }
  }
  function plot(x, z, width, depth, a) {
    fill(x, z, width + 1, depth + 0.72, urban ? '#fccc00' : '#cf2500', a)
    // Dirt splashed against a sill, soft occlusion at the foot of a wall.
    g.save()
    g.translate(x, z)
    g.rotate(-a)
    g.globalCompositeOperation = 'lighter'
    for (let j = 0; j < 6; j++) {
      g.lineWidth = 0.26 + j * 0.31
      g.strokeStyle = 'rgba(0,0,255,' + (0.163 - 0.019 * j) + ')'
      g.strokeRect(-width / 2, -depth / 2, width, depth)
    }
    g.restore()
  }
  // A kennel: the stone gutter that carries rain and slops along a street.
  // It is drawn as a strip of the same ground lying just above it, whose
  // middle is lower, darker, dirtier and wetter, and whose edges match the
  // street exactly. Only for flat ground.
  const gutters = []
  function kennel(points, width = 0.6) {
    gutters.push([points, width])
  }
  // Clip each ground to its side of a shared threshold. The paving,
  // wheel ruts and grass stay fixed when the active district changes.
  const seam = new T.Vector3(0,0,-1)
  function finish() {
    const plan = new T.CanvasTexture(canvas)
    plan.flipY = false
    plan.anisotropy = 8
    const m = stocks()
    const material = new T.MeshPhongMaterial({
      map: m.earth.map,
      color: 0xffffff,
      specular: 0x857463,
      shininess: 37,
    })
    material.customProgramCacheKey = () => "ground-2-" + d
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        estate: { value: plan },
        seam: { value: seam },
        pave: { value: m.cobble.map },
        relief: { value: m.relief },
        hummock: { value: m.noise },
        wet,
        glow,
      })
      s.vertexShader =
        'attribute float gutter; varying float kennel; varying vec3 atlasGround;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\natlasGround=position;kennel=gutter;')
      s.fragmentShader =
        'uniform vec3 seam; uniform sampler2D estate,pave,relief,hummock; uniform float wet,glow; varying float kennel; varying vec3 atlasGround;\n' +
        muck + laid +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
     vec2 p=atlasGround.xz;
     if (dot(seam,vec3(p,1.))>0.) discard;${urban ? `
     // North of x 41, beyond the hand-built streets, the survey's own
     // ground lies a hand's breadth lower (london/city.js). This sheet
     // stood over it there with ploughland strips of its own.
     if (p.x>41.5) discard;` : ''}
     vec2 f=texture2D(hummock,p*.058).rg;
     float field=texture2D(hummock,p*.01183).r;
     float grit=texture2D(hummock,p*.5).r;
     vec2 scatter=vec2(f.x-.5,grit-.5);
     float chisel=texture2D(hummock,p*.326).r;
     vec2 uv=(p+vec2(0.,${shift}.)+scatter*1.35)/${d}.+.5;
     vec3 scheme=texture2D(estate,uv).rgb*(1.-smoothstep(.482,.496,max(abs(uv.x-.5),abs(uv.y-.5))));
     float roughness=grit*.55+f.r*.45;
     float track=smoothstep(.17,.88,scheme.r+roughness*1.5-.84);
     float gully=smoothstep(.05,.7,kennel);
     float stone=max(gully,smoothstep(.07,.99,scheme.g+roughness*1.51-.91-.21*scheme.b));
     float occlusion=clamp(1.-scheme.b*.82,.25,1.);
     vec3 earth=texture2D(map,p*.34+scatter*.016).rgb;
     vec2 stoneUV=p*vec2(.65,.61)+scatter*.018+.022*sin(p.yx*1.07)+.015*vec2(chisel,grit);
     // The kennel is laid with smaller stones running along it.
     stoneUV=mix(stoneUV,stoneUV.yx*1.8+.37,step(.5,kennel));
     vec3 pebbles,crown;
     laid(pave,relief,hummock,p,stoneUV,pebbles,crown);
     pebbles*=.82+.18*crown.b;
     pebbles=mix(pebbles,earth*vec3(.31,.221,.16),.025+.4*smoothstep(.21,.53,roughness)*smoothstep(.47,.68,field));
     vec3 sod=mix(vec3(.045,.109,.021),vec3(.486,.416,.114),smoothstep(.317,.765,field*.54+f.r*.46));
     sod=mix(sod,vec3(.17,.115,.037),smoothstep(.58,.82,grit*.48+f.r*.52)*.61);
     vec3 dirt=vec3(.38,.273,.17)*(.231+1.18*roughness);
     float strips=.5+.5*cos(floor((p.x-.18*p.y+1.73*field)/6.3)*1.77+floor(p.y/28.)*5.97);
     float furrow=sin(6.45*(p.x-.18*p.y)+field*5.);
     sod=mix(sod,mix(vec3(.147,.111,.046),vec3(.393,.325,.087),strips+.05*furrow),smoothstep(30.,63.,length(p))*${urban ? '0.' : '.71'});
     float worn=smoothstep(.25,.71,texture2D(hummock,p*.075+.04*f).r);
     vec3 setts=pebbles*mix(vec3(.76,.75,.74),vec3(.95,.86,.76),worn)*(1.-.42*gully);
     // Dirt gathers at the feet of walls and round trees and stalls (the
     // blue of the plan), in the kennel, and a little everywhere.
     float mire;
     setts=muck(p,setts,crown.b,1.3*scheme.b+.8*gully,hummock,mire);
     // The plan's green says how well the way is paved. Below the best, stones
     // stand up here and there through gravel and earth.
     stone=clamp(stone+1.7*(crown.b-.52)*stone*(1.-stone),0.,1.);
     vec3 soil=dirt*earth;
     if(track>.02&&stone<.98) soil=gravel(p,soil*1.12,hummock);
     vec3 surface=mix(mix(sod*earth,soil,track),setts,stone);
     puddle=track*smoothstep(.518-.053*wet,.665-.053*wet,roughness*.72+scheme.b*.23+field*.23)*(.12+.88*wet);
     // Water lies in the kennel and the muddiest hollows, some even when dry.
     puddle=max(puddle,smoothstep(.47-.2*wet,.62-.1*wet,kennel*(.42+.5*grit+.3*f.g)+.2*mire*stone)*(.5+.5*wet));
     diffuseColor.rgb*=surface*(.75+.38*f.r)*occlusion*(1.-wet*.32);
    `,
          )
          .replace('void main() {', 'float puddle;\n' + waterLight + 'void main() {')
          .replace(
            '#include <specularmap_fragment>',
            '#include <specularmap_fragment>\nspecularStrength=mix(.008+stone*.064*crown.b,.91,puddle);',
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
     vec2 slope=(crown.rg*2.-1.)*stone*(1.-.83*puddle);
     slope+=vec2(grit-.5,chisel-.5)*(.044+.14*(1.-stone));
     normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
     `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
       float incidence=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float glance=1.-incidence;
       float sheen=puddle*(.05+.62*glance*glance*glance)+.072*stone*crown.b*glance*glance*glance;
       outgoingLight=mix(outgoingLight,waterLight(reflected,airOpen.w),sheen);
       #include <opaque_fragment>
       // Store the wet film in the spare alpha of the opaque ground. The
       // final composite only consults it in the City, near street level.
       gl_FragColor.a=1.-min(1.,puddle+stone*wet*(.09+.14*crown.b));`,
          )
    }
    const geo = new T.PlaneGeometry(454, 454, 124, 124).rotateX(-PI / 2),
      pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        q = hypot(x, z)
      const roll = flat ? 0 : T.MathUtils.smoothstep(q, 67, 188)
      pos.setY(
        i,
        (flat ? -0.002 : -0.013) +
          roll *
            (5.6 +
              2.64 * sin(x * 0.038 + z * 0.02) +
              3.15 * cos(z * 0.043) +
              1.34 * sin(x * 0.137 + z * 0.02)),
      )
      geo.attributes.uv.setXY(i, x / 2.1, z / 2.1)
    }
    geo.computeVertexNormals()
    // Leave out the squares where a place lays its own ground.
    if (cut) {
      const keep = [],
        index = geo.index.array
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i],
          b = index[i + 1],
          c = index[i + 2]
        if (![a, b, c].every((v) => cut(pos.getX(v), pos.getZ(v)))) keep.push(a, b, c)
      }
      geo.setIndex(keep)
    }
    geo.setAttribute('gutter', new T.Float32BufferAttribute(new Float32Array(pos.count), 1))
    const floor = new T.Mesh(geo, material)
    floor.receiveShadow = true
    floor.userData.surface = plan
    group.add(floor)
    if (flat && gutters.length) {
      const p = [], q = [], uv = [], ix = []
      for (const [points, width] of gutters)
        for (let i = 0; i < points.length - 1; i++) {
          const [x, z] = points[i], [X, Z] = points[i + 1]
          const len = hypot(X - x, Z - z),
            n = Math.max(1, Math.ceil(len)),
            ux = ((Z - z) / len) * width * 0.5,
            uz = (-(X - x) / len) * width * 0.5
          for (let j = 0; j <= n; j++) {
            const t = j / n,
              cx = x + (X - x) * t,
              cz = z + (Z - z) * t
            const k = p.length / 3
            for (const side of [-1, 0, 1]) {
              const px = cx + side * ux,
                pz = cz + side * uz
              p.push(px, 0.004, pz)
              q.push(side ? 0 : 1)
              uv.push(px / 2.1, pz / 2.1)
            }
            if (j && !(cut && cut(cx, cz)))
              for (const a of [0, 1]) ix.push(k - 3 + a, k + a, k - 2 + a, k - 2 + a, k + a, k + 1 + a)
          }
        }
      const strip = new T.BufferGeometry()
      strip.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      strip.setAttribute('gutter', new T.Float32BufferAttribute(q, 1))
      strip.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      strip.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
      strip.setIndex(ix)
      const gutter = new T.Mesh(strip, material)
      gutter.name = 'Kennels'
      gutter.receiveShadow = true
      group.add(gutter)
    }
  }
  let cut = null
  // cut(x, z) is true where another ground takes over from this one.
  const trim = (f) => (cut = f)
  // Sample the finished terrain once on demand. A shoe should meet the
  // same paths that the shader paints, even on another street layout.
  let grid
  function surface(x, z) {
    const size = 512
    if (!grid) {
      const tile = document.createElement('canvas')
      tile.width = tile.height = size
      const q = tile.getContext('2d', { willReadFrequently: true })
      q.drawImage(canvas, 0, 0, size, size)
      grid = q.getImageData(0, 0, size, size).data
    }
    const u = Math.floor(size * (0.5 + x / d))
    const v = Math.floor(size * (0.5 + (z + shift) / d))
    const i = (u + v * size) * 4
    if (grid[i + 1] >= 120) return 'stone'
    return grid[i] < 115 ? 'grass' : 'dirt'
  }
  return { spot, plot, way, kennel, fill, finish, surface, trim, seam }
}

export function pool(group, b, x, z, w, d, seed) {
  // A shallow stock pond with a ragged, reed-fringed lip.
  const r = rng(seed)
  const v = [x, 0.009, z],
    ix = []
  for (let i = 0; i < 90; i++) {
    const a = (2 * PI * i) / 90,
      s = 0.99 + 0.06 * cos(a * 5) + 0.05 * sin(a * 7)
    const X = x + w * cos(a) * s,
      Z = z + d * sin(a) * s
    v.push(X, 0.008, Z)
    ix.push(0, ((i + 1) % 90) + 1, i + 1)
    for (let j = 0; j < 5; j++) {
      const q = r() * 0.19 + 0.065
      b.oval(
        X + r() * 0.6 - 0.3,
        0.004,
        Z + r() * 0.56 - 0.28,
        q * 2,
        q * 0.53,
        q * 1.3,
        [0x978563, 0x736744, 0x776c45][j % 3],
      )
    }
    if (i % 19 < 6)
      for (let j = 0; j < 17; j++) {
        const a = X + r() * 0.6 - 0.3,
          c = Z + r() * 0.6 - 0.3
        b.beam(
          [a, 0, c],
          [a + r() * 0.26 - 0.13, 0.21 + r() * 0.59, c + r() * 0.13],
          0.017,
          0.016,
          j % 2 ? 0x9a7e3d : 0x8c902e,
          'base',
        )
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const reflection = { value: null },
    project = { value: new T.Matrix4() }
  const water = new T.MeshPhongMaterial({
    color: 0x61807d,
    specular: 0xd7b77a,
    shininess: 71,
    side: T.DoubleSide,
  })
  water.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { reflection, project, wind, glow, noiseLand: { value: stocks().noise } })
    s.vertexShader =
      'varying vec2 pond;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npond=position.xz;')
    s.fragmentShader =
      'uniform sampler2D reflection; uniform mat4 project; varying vec2 pond; uniform float wind,glow; uniform sampler2D noiseLand;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
    float ripple=texture2D(noiseLand,pond*vec2(.039,.221)+wind*.013).r;
    float ring=sin(39.*length(pond-vec2(${x.toFixed(1)},${z.toFixed(1)}))-wind*3.8);
    normal=normalize(normal+vec3(.12*(ripple-.5),.15*(ripple-.5)+.013*ring,0.));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec4 ray=project*vec4(pond.x,.008,pond.y,1.);
    vec2 off=vec2(.016*(ripple-.54),.058*(ripple-.54)+.0027*ring);
    vec3 reflected=texture2D(reflection,clamp(ray.xy/ray.w*.5+.5+off,.002,.998)).rgb;
    outgoingLight=mix(vec3(.068,.098,.043)*(1.-.78*glow),reflected*.86,.29+.48*smoothstep(1.,9.,length(pond-cameraPosition.xz)))+vec3(.079,.08,.055)*ripple*(1.-glow);
    #include <opaque_fragment>`,
        )
  }
  const pond = new T.Mesh(g, water)
  pond.receiveShadow = true
  group.add(pond)
  return { pond, reflection, project }
}
