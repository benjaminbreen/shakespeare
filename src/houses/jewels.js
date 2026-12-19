// Jewellery worn by the household at Windsor.
import { CylinderGeometry, Matrix4 } from 'three'
import { rings, sheet } from '../players/sculpt.js'
import { tau } from '../players/geometry.js'
import { kinds } from '../players/surface.js'
import { S } from '../settings.js'

const { sin, cos, PI } = Math
const gold = 0xeab052,
  brass = 0xb9803c,
  pearl = 0xfff6dc,
  enamel = 0x201b2c,
  carnelian = 0xbe2d18

// The costume shader rounds its surface number to the nearest integer.
// Only the polished parts have the extra quarter. This keeps the same
// metal shading on the rest of the suit, including the gold embroidery.
const polished = kinds.metal + 0.25

// Use the scene's lights and the moving surface normal. A flat table on
// a stone can flash all at once while the hoop gives a thin moving line.
// Fade out the extra highlight before the stone shrinks to a single pixel.
const glint = `
  #if NUM_DIR_LIGHTS > 0
    if (abs(vSurface.x - ${polished}) < .01 && lookMetal > 0.0 && vViewPosition.z < 6.0) {
      vec3 ray = reflect(-towardEye, normal);
      vec3 flash = vec3(0.);
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
        float contact = max(0., dot(ray, directionalLights[i].direction));
        flash += directionalLights[i].color * pow(contact, 37.) * (i == 0 ? lit : 1.);
      }
      #if NUM_POINT_LIGHTS > 0
        IncidentLight lamp;
        for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
          getPointLightInfo(pointLights[i], -vViewPosition, lamp);
          if (lamp.visible) flash += lamp.color * pow(max(0., dot(ray, lamp.direction)), 54.);
        }
      #endif
      float nearLight = 1. - smoothstep(1.6, 6., length(vViewPosition));
      outgoingLight += lookMetal * nearLight * min(vec3(1.7), flash * 2.2) * (.65 + .35 * tint);
    }
  #endif
  #include <opaque_fragment>
`
let jewelledDress
function polish(mesh) {
  if (!jewelledDress) {
    const base = mesh.material
    jewelledDress = base.clone()
    jewelledDress.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', glint)
    }
  }
  mesh.material = jewelledDress
}

// The same two arcs cut into the clerk's stone and raised in his wax.
// The wax impression reverses the mark.
export function crescent(b, x, y, z, radius, color, facing = 1) {
  const r = radius * facing
  sheet(
    b,
    20,
    1,
    (u, v) => {
      const t = (u - 0.5) * PI
      const a = (v ? 1.4 : 1) * t
      const dx = v ? -cos(a) : -cos(0.7 * PI) - sin(0.7 * PI) * cos(a)
      const dy = (v ? 1 : sin(0.7 * PI)) * sin(a)
      return [x + r * (dx + 0.19), y + r * dy, z]
    },
    color,
  )
}

// Keep the facets flat down to the corners. All such pieces go into
// the wearer's own skinned mesh and use the costume's existing draw.
function cut(sides, taper, soften = 0) {
  const g = new CylinderGeometry(taper, 1, 1, sides).toNonIndexed()
  g.rotateX(PI / 2)
  const smooth = g.attributes.normal.array.slice()
  g.computeVertexNormals()
  const flat = g.attributes.normal.array
  for (let i = 0; i < flat.length; i++) flat[i] += soften * (smooth[i] - flat[i])
  g.normalizeNormals()
  return g
}
const square = cut(4, 0.69, 0.16),
  foil = cut(4, 0.94),
  octagon = cut(8, 0.68, 0.27),
  bezel = cut(16, 0.9, 0.46)

function signet(b) {
  b.add(bezel, 0, 0, 0.014, 0.011, 0.012, 0.006, gold)
  b.add(bezel, 0, 0, 0.017, 0.0087, 0.0096, 0.002, carnelian)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    b.ball(0.0092 * cos(a), 0.0101 * sin(a), 0.017, 0.0014, 0.0014, 0.001, gold, null, 5)
  }
  // A pale edge and a dark floor suggest the hollow in the stone.
  // Orient the mark with the finger pointing across the folded paper.
  b.kind = kinds.metal
  b.frame.multiply(new Matrix4().makeRotationZ(PI / 2))
  crescent(b, 0, -0.0004, 0.0181, 0.00635, 0x50141b, -1)
  crescent(b, 0, 0.0003, 0.0182, 0.006, 0xffbf74, -1)
}

function ring(kit, limb, digit, metal, stone) {
  // Fit the first phalanx at the same scale as fingers() in hands.js.
  const fingers = limb.wrist.children.filter((bone) => bone.name === 'Finger')
  const scale = (fingers[0].position.z / 0.03075) * (S.figures.build === 'tailored' ? 1 : 1.07)
  const r = digit === 0 ? 0.0107 : 0.0104
  kit.piece(
    fingers[digit],
    (b) => {
      b.kind = polished
      b.local(0, -0.016, 0, limb.d * 1.33, () => {
        rings(
          b,
          18,
          [
            [-0.003, r - 0.001],
            [-0.0027, r + 0.0014],
            [0, r + 0.002],
            [0.0027, r + 0.0014],
            [0.003, r - 0.001],
          ],
          metal,
          ([x, y, z]) => [x, y * (stone ? 1 + 1.8 * Math.max(0, z / r) ** 2 : 0.83), z],
        )
        if (!stone) return
        if (stone === 'crescent') return signet(b)
        // A dark enamel fillet behind the table, with four gold beads.
        b.add(bezel, 0, 0, 0.013, 0.0101, 0.011, 0.005, brass)
        b.add(bezel, 0, 0, 0.0155, 0.0099, 0.0107, 0.002, gold)
        b.add(bezel, 0, 0, 0.0165, 0.0079, 0.0087, 0.001, enamel)
        b.add(digit === 0 ? square : octagon, 0, 0, 0.018, 0.0069, 0.0078, 0.0035, stone)
        for (const x of [-0.0056, 0.0056])
          for (const y of [-0.0057, 0.0057]) b.ball(x, y, 0.017, 0.0026, 0.0026, 0.003, gold, null, 6)
      })
    },
    [scale, 1, scale],
  )
}

function pearlDrop(b, x, y, size) {
  if (y < 0) b.rod([x * 0.78, y + 0.009, 0], [x, y - 0.005, 0.004], 0.0017, gold)
  b.ball(x, y, 0.004, 0.005, 0.008, 0.005, gold, null, 6)
  b.ball(x, y - 0.009, 0.004, size, size * 1.42, size, pearl, null, 8)
}

function pendant(b, profile, surface, gem) {
  const { variant, slot, seal } = profile
  const base = variant === 2 ? 0.293 : 0.275
  const [x, y, z] = surface(0, base - 0.031, 0.018)
  const clasp = surface(0, base, 0.016)
  b.kind = polished
  b.rod(clasp, [x, y + 0.022, z], 0.003, gold)
  b.local(x, y, z, 0, () => {
    if (seal) {
      b.add(bezel, 0, 0, 0, 0.022, 0.026, 0.008, gold)
      b.add(bezel, 0, 0, 0.005, 0.018, 0.021, 0.003, 0x701426)
      crescent(b, 0, 0, 0.007, 0.014, 0xffdc77)
      return
    }
    // A lozenge with three pearls, a pearl cluster or an oval jewel.
    const form = slot % 3
    if (form === 1) {
      b.add(square, 0, 0, 0, 0.028, 0.031, 0.009, gold)
      b.add(foil, 0, 0, 0.005, 0.019, 0.021, 0.002, enamel)
      b.add(square, 0, 0, 0.008, 0.017, 0.019, 0.009, gem)
      for (const s of [-1, 1]) pearlDrop(b, s * 0.015, -0.016, 0.01)
    } else {
      const cluster = form === 2
      b.add(bezel, 0, 0, 0, 0.022, 0.028, 0.007, gold)
      b.add(bezel, 0, 0, 0.004, 0.018, 0.023, 0.003, enamel)
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12
        const d = cluster ? 0.011 : 0.005
        b.ball(0.019 * sin(a), 0.024 * cos(a), 0.006, d, d, d, cluster ? pearl : gold, null, 6)
      }
      b.add(octagon, 0, 0, 0.007, 0.014, 0.019, 0.006, gem)
    }
    pearlDrop(b, 0, -0.031, 0.013)
  })
}

export function jewels(person, kit, role) {
  const d = person.profile
  const [left, right] = person.limbs
  if (role === 'lady' || role === 'courtier') {
    const gem = [0xc9213c, 0x364051, 0x752747, 0x226248, 0x922e1e, 0x315796, 0x298065][d.slot % 7]
    kit.piece(person.spine, (b) => pendant(b, d, kit.onBody, gem))
    ring(kit, right, 0, gold, d.seal || gem)
    if (role === 'lady' || d.slot % 2) ring(kit, left, 2, gold, d.slot % 3 ? gem : null)
    if (role === 'courtier' && d.slot % 2) {
      kit.piece(
        person.head,
        (b) => {
          b.kind = polished
          const [x, y, z] = person.head.userData.lobe.map((n) => n / kit.hat)
          b.ball(x, y, z, 0.008, 0.009, 0.008, gold, null, 8)
          b.rod([x, y, z], [x + 0.004, y - 0.012, z + 0.004], 0.0017, gold)
          b.local(x + 0.004, y - 0.012, z, 0, () => pearlDrop(b, 0, 0, 0.017))
        },
        [kit.hat, kit.hat, kit.hat],
      )
    }
  } else if (d.slot % 3 === 0 || d.age > 42) {
    ring(kit, left, 2, brass)
  } else return
  polish(person.root.getObjectByName('Costume'))
}
