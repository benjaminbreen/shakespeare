import * as T from 'three'
import { makePerson } from '../../players.js'
import { volume } from './volume.js'
import { goods } from './goods.js'

// All dress changes keep the walking rig, its grip points and the player's
// custom proportions. Tailor a second costume only when an outfit changes.
export function dresser(will) {
  const mesh = will.root.getObjectByName('Costume')
  const original = mesh.geometry
  let last = ''
  return function dress({ head, body, legs }) {
    const key = [head, body, legs].join('/')
    if (last === key) return
    last = key
    const hat = goods[head]?.wear,
      coat = goods[body]?.wear,
      hose = goods[legs]?.wear
    const outfit = { ...will.profile, colors: will.profile.colors.slice() }
    will.root.getObjectByName('Hair')?.fitHat?.(!!hat)
    if (hat) {
      outfit.hat = head === 'cap' ? 'flat' : 'bonnet'
      outfit.hatColor = hat
    }
    if (coat) {
      outfit.colors[0] = coat
      outfit.colors[1] = '#' + new T.Color(coat).multiplyScalar(1.38).getHexString()
      if (!outfit.female && ['velvet', 'doublet'].includes(outfit.outfit))
        outfit.outfit = body === 'velvet' ? 'velvet' : 'doublet'
    }
    if (hose) {
      outfit.colors[2] = '#' + new T.Color(hose).multiplyScalar(0.61).getHexString()
      outfit.colors[4] = hose
    }
    if (mesh.geometry !== original) mesh.geometry.dispose()
    mesh.geometry = original
    if (!hat && !coat && !hose) return
    const fitting = makePerson(will.root.name, outfit.slot, outfit, true)
    const garment = fitting.root.getObjectByName('Costume')
    if (garment.skeleton.bones.every((b, i) => mesh.skeleton.bones[i]?.name === b.name))
      mesh.geometry = garment.geometry
  }
}

// Only one portrait renderer lives alongside the walk, regardless of how
// many shops or people are visited. Draw the very same animated street
// figure against transparency while the street simulation is paused.
export function portraitStudio() {
  let renderer
  const room = new T.Scene(),
    lens = new T.PerspectiveCamera(29, 1, 0.025, 16)
  const turn = new T.Group(),
    mount = new T.Group()
  room.add(turn)
  turn.add(mount)
  const light = (tone, intensity, x, y, z) => {
    const lamp = new T.DirectionalLight(tone, intensity)
    lamp.position.set(x, y, z)
    room.add(lamp)
  }
  room.add(new T.HemisphereLight(0xfff2e8, 0xc0a6b4, 1.21))
  light(0xffdfae, 2.06, -1.8, 2.1, 2.7)
  light(0xffc770, 3.32, 1.7, 1.7, -1.55)
  light(0xbddcff, 0.56, 3, 1, 1)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return function show(el, person, closeUp = false) {
    renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true })
    const canvas = renderer.domElement
    canvas.setAttribute('aria-hidden', 'true')
    el.append(canvas)
    const actor = person.root,
      height = person.height
    let book,
      holding = false,
      lift = 0,
      mood = 'listen'
    function present(enabled) {
      holding = enabled
      if (holding && !book) {
        book = volume()
        actor.add(book.body)
      }
      if (holding) book.bind(enabled)
    }
    const hidden = []
    actor.traverse((n) => {
      if (n.visible && n.name?.startsWith('Wares · ')) {
        hidden.push(n)
        n.visible = false
      }
    })
    let angle = closeUp ? 0.34 : -0.23,
      goal = angle,
      drag,
      origin,
      velocity = 0,
      last = 0,
      begin = 0,
      frame,
      beat = -10
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(1280000 / (w * h))))
      renderer.setSize(w, h, false)
      lens.aspect = w / h
      lens.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    const size = new T.Matrix4().makeScale(height, height, height)
    function draw(now) {
      const dt = last ? Math.min(0.055, (now - last) * 0.001) : 0.3
      last = now
      if (!begin) begin = now
      const t = (now - begin) * 0.001
      if (!drag) {
        goal += velocity * dt
        velocity *= Math.exp(-dt * 7)
      }
      const zoom = reduced.matches ? 1 : 1 - Math.pow(1 - Math.min(1, t * 1.8), 4)
      angle += (goal - angle) * (reduced.matches ? 1 : 1 - Math.exp(-22 * dt))
      const ease = reduced.matches ? 0 : Math.sin(t * 1.4) * 0.026
      turn.rotation.y = angle + (1 - zoom) * 0.46 + ease
      const span = closeUp ? 1.11 : 2.09
      const f = Math.min(1, lens.aspect / (closeUp ? 0.83 : 0.43))
      const distance = (span * height) / (2 * Math.tan((29 * Math.PI) / 360) * f)
      const y = height * (closeUp ? 1.32 : 0.93)
      lens.position.set(0, y + (closeUp ? 0.08 : 0.19), distance * (1.36 - 0.36 * zoom))
      lens.lookAt(0, y, 0)
      const smile = Math.max(0, 1 - Math.abs(t - beat - 0.42) * 1.28)
      // With a line on show the mouth follows its words, then rests.
      person.update(t, dt, 0, person.say || (closeUp && t % 5 < 1.42) ? 'talk' : 'idle', undefined, {
        smile: 0.13 + smile * 0.64,
        gaze: Math.sin(t * 1.21) * 0.14,
      })
      person.head.rotation.y -= Math.sin(angle) * 0.18
      person.head.rotation.x += 0.12 * smile
      if (mood === 'puzzle') {
        person.head.rotation.z += 0.14 * smile
        person.head.rotation.y += Math.sin((t - beat) * 13) * 0.14 * smile
      }
      // Invert the street transform instead of touching the character's
      // coordinates, as those are also read by the save and contact systems.
      const parent = actor.parent,
        visible = actor.visible
      actor.updateMatrix()
      mount.matrixAutoUpdate = false
      mount.matrix.copy(actor.matrix).invert().premultiply(size)
      mount.matrixWorldNeedsUpdate = true
      mount.add(actor)
      actor.visible = true
      try {
        lift += (Number(holding) - lift) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 8.2))
        book?.place(person, actor, lift)
        renderer.render(room, lens)
      } finally {
        actor.visible = visible
        mount.remove(actor)
        parent?.add(actor)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    el.onpointerdown = (e) => {
      if (e.button !== 0) return
      drag = e.pointerId
      origin = e.clientX
      velocity = 0
      el.setPointerCapture(drag)
    }
    el.onpointermove = (e) => {
      if (drag !== e.pointerId) return
      const amount = (e.clientX - origin) * 0.012
      goal += amount
      velocity = reduced.matches ? 0 : T.MathUtils.clamp(amount * 24, -4, 4)
      origin = e.clientX
    }
    el.onlostpointercapture = () => (drag = undefined)
    return {
      rotate(dir) {
        goal += (dir * Math.PI) / 4
      },
      present,
      // The words this person is saying, or nothing.
      say(text) {
        if ((person.say?.text || '') !== (text || '')) person.say = text ? { text } : null
      },
      react(response = 'agree') {
        mood = response
        beat = (last - begin) * 0.001
      },
      close() {
        cancelAnimationFrame(frame)
        person.say = null
        observer.disconnect()
        book?.free()
        canvas.remove()
        for (const n of hidden) n.visible = true
        el.onpointerdown = el.onpointermove = el.onlostpointercapture = null
      },
    }
  }
}
