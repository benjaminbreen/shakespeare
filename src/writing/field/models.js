import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Batch differently coloured parts by joint. Each wing, the lid and the
// snail's feelers can move independently without a draw call per feather.
export function makeFinds(T) {
  const group = () => new T.Group()
  const root = group()
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.77 })
  const shade = new T.MeshBasicMaterial({
    color: 0x271605,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const sphere = new T.SphereGeometry(1, 14, 9)
  const cube = new T.BoxGeometry()
  const plume = new T.CylinderGeometry(0.07, 1, 1, 9)
  function part(parent, x = 0, y = 0, z = 0) {
    const node = group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function batch(parent, build) {
    const pieces = []
    function add(shape, color, x, y, z, a, b, c, rx = 0, ry = 0, rz = 0) {
      const g = shape.clone()
      const tint = new T.Color(color)
      const data = new Float32Array(3 * g.attributes.position.count)
      for (let i = 0; i < data.length; i += 3) tint.toArray(data, i)
      g.setAttribute('color', new T.BufferAttribute(data, 3))
      g.scale(a, b, c).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
      pieces.push(g)
    }
    build(
      (...args) => add(sphere, ...args),
      (...args) => add(plume, ...args),
      (...args) => add(cube, ...args),
      add,
    )
    const mesh = new T.Mesh(mergeGeometries(pieces), paint)
    mesh.receiveShadow = true
    parent.add(mesh)
    pieces.forEach((g) => g.dispose())
  }
  function shadow(x, z) {
    const disk = new T.Mesh(new T.CircleGeometry(1, 20), shade)
    disk.rotation.x = -Math.PI / 2
    disk.scale.set(x, z, 1)
    root.add(disk)
    return disk
  }

  // Bright paired flight feathers, hooked two-tone bill and long split tail.
  const bird = part(root)
  const wings = []
  const red = 0xe43e23,
    yellow = 0xffc034,
    blue = 0x157ea1,
    dark = 0x201925,
    ivory = 0xffeca9
  batch(bird, (oval, tip) => {
    oval(red, 0, 0, 0, 0.133, 0.145, 0.258, -0.28)
    oval(0xbf281f, 0, -0.025, -0.135, 0.115, 0.113, 0.225, -0.3)
    oval(red, 0, 0.147, 0.151, 0.133, 0.128, 0.134)
    oval(ivory, 0, 0.133, 0.259, 0.081, 0.074, 0.08)
    tip(dark, 0, 0.074, 0.296, 0.046, 0.107, 0.038, Math.PI - 0.15)
    oval(dark, 0, 0.074, 0.252, 0.052, 0.038, 0.043)
    for (const d of [-1, 1]) {
      oval(ivory, d * 0.108, 0.141, 0.18, 0.028, 0.067, 0.074)
      oval(dark, d * 0.13, 0.157, 0.19, 0.017, 0.031, 0.027)
      oval(0xffffff, d * 0.143, 0.167, 0.196, 0.006, 0.01, 0.009)
      oval(0x643631, d * 0.056, -0.136, -0.089, 0.022, 0.025, 0.052)
      for (let i = 0; i < 3; i++)
        tip(
          [red, blue, yellow][i],
          d * (0.015 + i * 0.04),
          -0.155,
          -0.439 + 0.045 * i,
          0.043,
          0.46 - i * 0.085,
          0.021,
          -1.9,
          d * i * 0.09,
        )
    }
  })
  for (const d of [-1, 1]) {
    const wing = part(bird, d * 0.083, 0.069, 0)
    wings.push(wing)
    batch(wing, (oval, tip) => {
      for (let i = 0; i < 6; i++) {
        const x = d * (0.351 - i * 0.033),
          z = 0.015 - i * 0.043
        const sweep = 0.18 + i * 0.14
        tip(i < 4 ? blue : 0x244686, x, 0, z, 0.047, 0.454 - 0.026 * i, 0.058, 0, d * sweep, -d * 1.57)
        oval(
          i < 4 ? yellow : 0x1c9e71,
          d * (0.212 - i * 0.014),
          0.009,
          z + 0.02,
          0.124,
          0.039,
          0.049,
          0,
          d * sweep,
        )
      }
      oval(red, d * 0.107, 0.017, -0.046, 0.164, 0.062, 0.144, 0, d * 0.23)
    })
  }
  const birdShade = shadow(0.258, 0.128)

  // Shell aperture and an actual raised spiral along the curved whorl.
  const snail = part(root)
  const feelers = part(snail, 0.082, 0.036, 0)
  batch(snail, (oval, tip, box, add) => {
    oval(0xb3a759, 0.009, 0.018, 0, 0.131, 0.019, 0.035)
    oval(0x655126, 0.097, 0.041, 0, 0.026, 0.043, 0.023, 0, 0, -0.598)
    oval(0x90733d, 0.118, 0.072, 0, 0.027, 0.019, 0.024)
    oval(0x78351c, -0.012, 0.069, 0, 0.067, 0.066, 0.037)
    oval(0xce6c2c, -0.019, 0.076, 0, 0.061, 0.059, 0.046)
    for (const d of [-1, 1]) {
      const path = []
      for (let i = 0; i <= 90; i++) {
        const a = i * 0.171
        const r = 0.005 + i * 0.000575
        path.push(
          v(
            -0.019 + r * Math.cos(a),
            0.076 + 0.967 * r * Math.sin(a),
            d * 0.046 * Math.sqrt(1 - (r / 0.061) ** 2),
          ),
        )
      }
      const curve = new T.CatmullRomCurve3(path)
      const band = new T.TubeGeometry(curve, 84, 0.0037, 6, false)
      add(band, 0xffc054, 0, 0, 0, 1, 1, 1)
      band.dispose()
      for (let i = 0; i < 20; i++) {
        const a = i * 0.314
        const x = -0.019 + 0.052 * Math.cos(a),
          y = 0.076 + 0.051 * Math.sin(a)
        oval(0x9c4e25, x, y, d * 0.0236, 0.0052, 0.0011, 0.003, 0, 0, a + 0.57)
      }
      for (let i = 0; i < 7; i++) oval(0xecc478, 0.078 - i * 0.023, 0.022, d * 0.029, 0.004, 0.004, 0.003)
    }
    oval(0x9d8761, -0.255, 0.0026, 0, 0.182, 0.001, 0.008)
    for (let i = 0; i < 7; i++)
      oval(0xbcbf9b, -0.147 - i * 0.039, 0.0036, Math.sin(i * 3) * 0.006, 0.018, 0.0009, 0.0025)
  })
  batch(feelers, (oval) => {
    for (const d of [-1, 1]) {
      oval(0x9f7134, 0.056, 0.061, d * 0.02, 0.005, 0.033, 0.005, d * 0.45, 0, -0.49)
      oval(0xe7b95e, 0.07, 0.084, d * 0.034, 0.008, 0.009, 0.008)
      oval(dark, 0.073, 0.086, d * 0.034 + 0.004, 0.005, 0.005, 0.005)
      oval(0xfff5c1, 0.075, 0.088, d * 0.034 + 0.008, 0.0016, 0.0016, 0.0016)
      oval(0x946c3d, 0.065, 0.028, d * 0.018, 0.021, 0.003, 0.003, 0, -d * 0.32, 0.1)
    }
  })
  const snailShade = shadow(0.129, 0.035)
  const coffer = part(root, -12, 0, -4.75)
  coffer.rotation.y = -0.38
  const brass = 0xd99a37,
    iron = 0x493223,
    oak = 0x8b4220
  batch(coffer, (oval, tip, box) => {
    box(iron, 0, 0.14, 0, 0.642, 0.256, 0.39)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        box([oak, 0xa74d24, oak][i], 0, 0.07 + i * 0.083, 0.195 * d, 0.656, 0.078, 0.026)
      box(oak, d * 0.329, 0.14, 0, 0.032, 0.25, 0.41)
      box(iron, d * 0.238, 0.141, 0, 0.053, 0.273, 0.435)
      for (const h of [0.06, 0.22]) oval(brass, d * 0.238, h, 0.222, 0.012, 0.012, 0.006)
      box(oak, 0, 0.288, d * 0.194, 0.683, 0.049, 0.042)
    }
    box(iron, 0, 0.212, 0.219, 0.089, 0.123, 0.016)
    oval(brass, 0, 0.224, 0.239, 0.03, 0.03, 0.013)
    box(iron, 0, 0.217, 0.253, 0.009, 0.022, 0.003)
    box(0x336956, 0, 0.275, 0, 0.382, 0.064, 0.24)
    box(0xfcd697, 0, 0.276, 0.01, 0.367, 0.041, 0.244)
    box(brass, 0, 0.308, 0, 0.213, 0.005, 0.131)
    box(0x2f594c, 0, 0.312, 0, 0.192, 0.005, 0.11)
    box(brass, 0, 0.316, 0, 0.062, 0.004, 0.062, 0, 0.785)
  })
  const lid = part(coffer, 0, 0.315, -0.203)
  batch(lid, (oval, tip, box) => {
    box(oak, 0, 0.032, 0.203, 0.7, 0.064, 0.431)
    box(0xab5221, 0, 0.066, 0.203, 0.683, 0.03, 0.404)
    for (const d of [-1, 1]) {
      box(iron, d * 0.238, 0.046, 0.203, 0.053, 0.093, 0.435)
      for (const z of [0.041, 0.355]) oval(brass, d * 0.238, 0.092, z, 0.012, 0.007, 0.012)
    }
    box(brass, 0, 0.043, 0.424, 0.079, 0.054, 0.016)
  })
  const boxShade = shadow(0.427, 0.272)
  boxShade.position.set(-12, 0.009, -4.75)
  sphere.dispose()
  cube.dispose()
  plume.dispose()
  return { root, bird, wings, birdShade, snail, feelers, snailShade, coffer, lid }
}

// A pierced gold star. The sprite stays face-on, but its depth is tested
// against the street so the player cannot see it through a wall.
function star(T, small) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const pen = c.getContext('2d')
  pen.translate(64, 64)
  const glow = pen.createRadialGradient(0, 0, 1, 0, 0, 64)
  glow.addColorStop(0, '#fff7bd')
  glow.addColorStop(0.38, '#ffc342ac')
  glow.addColorStop(1, '#e8971900')
  pen.fillStyle = glow
  pen.fillRect(-64, -64, 128, 128)
  if (!small) {
    pen.beginPath()
    pen.arc(0, 0, 35, 0, Math.PI * 2)
    pen.strokeStyle = '#743d13'
    pen.lineWidth = 6
    pen.stroke()
    pen.strokeStyle = '#ffdf83'
    pen.lineWidth = 3
    pen.stroke()
  }
  pen.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    const size = i % 2 ? 11 : i % 4 ? 49 : 39
    pen.lineTo(size * Math.cos(a), size * Math.sin(a))
  }
  pen.closePath()
  pen.fillStyle = '#fffbd8'
  pen.strokeStyle = '#b56c11'
  pen.lineWidth = 3
  pen.stroke()
  pen.fill()
  if (!small) {
    pen.beginPath()
    pen.moveTo(-6, 0)
    pen.lineTo(0, -14)
    pen.lineTo(6, 0)
    pen.lineTo(0, 14)
    pen.fillStyle = '#9b3914'
    pen.fill()
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
}

export function glints(T, root) {
  const token = star(T, false)
  const spark = star(T, true)
  function marker() {
    const s = new T.Sprite(token)
    root.add(s)
    return (point, h, t, size = 0.6, visible = true) => {
      s.visible = visible
      if (!visible) return
      s.position.copy(point)
      s.position.y += h + 0.047 * Math.sin(t * 3.5)
      s.scale.setScalar(size * (1 + 0.105 * Math.sin(t * 4)))
    }
  }
  const sparks = Array.from({ length: 12 }, () => {
    const s = new T.Sprite(spark)
    s.visible = false
    root.add(s)
    return s
  })
  const centre = new T.Vector3()
  let age = 1,
    scale = 1,
    count = 0
  function burst(point, rare = true, size = 1) {
    centre.copy(point)
    age = 0
    scale = size
    count = rare ? 12 : 5
  }
  function step(dt) {
    token.rotation = 0.1 * Math.sin(performance.now() * 0.003)
    if (age >= 1) return
    age = Math.min(1, age + dt * 1.53)
    sparks.forEach((s, i) => {
      s.visible = i < count && age < 1
      if (!s.visible) return
      const a = i * 2.4
      const r = scale * (0.08 + age * (i % 2 ? 0.44 : 0.77))
      s.position.copy(centre)
      s.position.x += Math.cos(a) * r
      s.position.z += Math.sin(a) * r
      s.position.y += scale * age * (1.2 + 0.28 * (i % 4) - age)
      s.scale.setScalar(scale * (1 - age) * (0.14 + 0.09 * (i % 3)))
    })
  }
  return { marker, burst, step }
}
