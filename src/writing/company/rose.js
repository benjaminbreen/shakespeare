import * as T from 'three'
import { boards } from '../../rose/boards.js'
import { survey, deck } from '../../rose/plan.js'
import { rng } from '../../motion.js'
import { handbill } from './sheet.js'

const cx = -0.32,
  z = -1.04
const { sin, cos, min, max } = Math
const key = (color, level, x, y, z) => {
  const l = new T.DirectionalLight(color, level)
  l.position.set(x, y, z)
  return l
}

// The Rose's playing wall doesn't move. Redraw it at half resolution on
// a change of shot only, so the moving players get the full pixel budget.
function backdrop(scene) {
  const wall = new T.Scene()
  boards(wall, survey())
  // At portrait widths the shot opens far enough to see both marks.
  for (const sign of [-1, 1]) {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.21, 0.98),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;void main(){gl_FragColor=vec4(.014,.004,.002,.84*(1.-smoothstep(.08,.48,length(v))));}',
      }),
    )
    shadow.position.set(cx + 0.535 * sign, deck + 0.004, z)
    shadow.rotation.x = -Math.PI / 2
    wall.add(shadow)
  }
  wall.add(
    new T.HemisphereLight(0xffecd8, 0xffbe7e, 0.92),
    key(0xffd4a0, 1.92, 4, 6, 7),
    key(0xffecdb, 0.41, -6, 4, 2),
  )
  const curtain = new T.WebGLRenderTarget(1, 1)
  const room = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { back: { value: curtain.texture } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `
      uniform sampler2D back;
      varying vec2 u;
      void main(){
        vec3 c=vec3(0.);
        for(int i=0;i<9;i++){
          float r=sqrt(float(i)/9.);
          float a=float(i)*2.39996;
          vec2 d=vec2(cos(a)/1360.,sin(a)/760.);
          c+=texture2D(back,u+d*r*4.6).rgb;
        }
        float vignette=smoothstep(.35,.67,length((u-.5)*vec2(1.,.83)));
        gl_FragColor=vec4(c/9.*(1.-.66*vignette)+vec3(.012,.004,.005),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  room.frustumCulled = false
  room.renderOrder = -160
  scene.add(room)
  return { wall, curtain }
}

function lights(scene) {
  const light = key(0xffedd3, 2.12, 2, 6, 4)
  light.target.position.set(cx, deck + 1.2, z)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, {
    left: -1.35,
    right: 1.35,
    bottom: -1.25,
    top: 1.25,
    near: 0.2,
    far: 11,
  })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.00021
  light.shadow.normalBias = 0.002
  light.shadow.radius = 2.5
  scene.add(
    light,
    light.target,
    new T.HemisphereLight(0xedf7ff, 0xffc385, 1.21),
    key(0xffd8ae, 1.11, -5, 2, 6),
    key(0xffbd68, 4.15, 0, 4, -6),
  )
}

function dust(scene) {
  const motes = new T.BufferGeometry()
  const count = 140,
    points = new Float32Array(count * 3),
    R = rng(2697)
  const initial = Array.from({ length: count * 3 }, () => R())
  motes.setAttribute('position', new T.BufferAttribute(points, 3))
  scene.add(
    new T.Points(
      motes,
      new T.PointsMaterial({
        color: 0xffdd94,
        size: 0.011,
        transparent: true,
        opacity: 0.39,
        depthWrite: false,
      }),
    ),
  )
  return (t) => {
    for (let i = 0; i < count; i++) {
      const a = initial[i * 3],
        b = initial[i * 3 + 1],
        c = initial[i * 3 + 2]
      points[i * 3] = cx + 3.3 * (a - 0.5) + 0.196 * sin(0.81 * t + b * 17)
      points[i * 3 + 1] = deck + 1.22 + (b - 0.5) * 1.85 - 0.138 * cos(0.76 * t + 17 * c)
      points[i * 3 + 2] = z - 1.44 + c * 1.25
    }
    motes.attributes.position.needsUpdate = true
  }
}

// Each rig owns its mesh and skeleton. Its material prototypes are
// shared with the street, as are the stage paint textures with the Rose.
export function removeMesh(root) {
  root.removeFromParent()
  root.traverse((o) => {
    o.skeleton?.dispose()
    o.geometry?.dispose()
  })
}

export function rehearsalRoom(container) {
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', pointerEvents: 'none' })
  canvas.setAttribute('aria-label', 'Two players rehearsing on the Rose stage')
  container.append(canvas)
  const cam = new T.PerspectiveCamera(32.5, 1, 0.033, 60)
  const scene = new T.Scene()
  const { curtain, wall } = backdrop(scene)
  const sheet = handbill(scene)
  const drift = dust(scene)
  lights(scene)

  // Give this renderer private copies of the material wrappers so closing
  // it doesn't invalidate the street renderer or retain a dead WebGL context.
  const materials = new Map()
  function own(group) {
    group.traverse((o) => {
      const original = o.material
      if (!original) return
      if (!materials.has(original)) {
        const copy = original.clone()
        copy.onBeforeCompile = original.onBeforeCompile
        copy.customProgramCacheKey = original.customProgramCacheKey
        if (original.map) copy.map = original.map.clone()
        materials.set(original, copy)
      }
      o.material = materials.get(original)
    })
  }
  own(wall)
  function mark(person, index) {
    const side = index ? -1 : 1
    person.root.position.set(cx + 0.535 * side, deck, z)
    person.root.rotation.y = -side * 0.844
  }
  function place(person, index) {
    mark(person, index)
    own(person.root)
    scene.add(person.root)
  }
  function frame(width, height, tallest) {
    if (!width || !height) return
    const scale = min(window.devicePixelRatio || 1, 2, Math.sqrt(1240000 / (width * height)))
    const w = max(1, Math.round(width * scale)),
      h = max(1, Math.round(height * scale))
    if (w !== canvas.width || h !== canvas.height) renderer.setSize(w, h, false)
    cam.aspect = w / h
    const tallOffset = tallest - 1.72
    const distance = max(2.31 + 0.82 * tallOffset, 3.44 / cam.aspect)
    cam.position.set(cx, deck + 1.11 + max(0, tallOffset * 0.6), z + distance)
    cam.lookAt(cx, deck + 1.304 + 0.65 * tallOffset - min(0.28, max(0, distance - 2.31) * 0.16), z)
    cam.updateProjectionMatrix()
    curtain.setSize(Math.ceil(w * 0.55), Math.ceil(h * 0.55))
    renderer.setRenderTarget(curtain)
    renderer.render(wall, cam)
    renderer.setRenderTarget(null)
  }
  return {
    frame,
    place,
    sheet,
    mark,
    draw(t) {
      drift(t)
      renderer.render(scene, cam)
    },
    dispose() {
      removeMesh(wall)
      removeMesh(scene)
      scene.traverse((o) => {
        o.shadow?.dispose()
        o.material?.dispose()
      })
      for (const m of materials.values()) {
        m.map?.dispose()
        m.dispose()
      }
      sheet.mesh.material.map.dispose()
      curtain.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
