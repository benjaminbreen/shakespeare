// People at the two addresses are fictional. The printed tale and the
// evidence for each shop are in Greyhound.md and ../south/Vintner.md.
import { Group } from 'three'
import { streetSound } from '../sound.js'
import { contact } from '../inn.js'
import { courtPerson } from '../houses/costumes.js'
import { Frame } from '../places/craft.js'
import { stolenCup } from '../south/vintner.js'
import { counter, tavern } from './two-cups.js'
import { foldingSheet } from './fold.js'

const { sin, cos, atan2, hypot, PI } = Math
const addresses = {
  greyhound: {
    clerk: {
      name: 'Edmund Page',
      job: 'Harrison’s apprentice',
      x: -0.865,
      z: -4.09,
      a: 0.14,
      dress: 'servant',
      seed: 431,
      options: { variant: 3, age: 21, height: 169, beard: 'clean' },
    },
    packer: {
      name: 'Judith Bell',
      job: 'At the packing bench',
      x: 0.746,
      z: -5.978,
      a: -1.88,
      dress: 'maid',
      seed: 276,
      options: { variant: 2, age: 36, height: 162 },
    },
  },
  paulshead: {
    drawer: {
      name: 'Cuthbert Dale',
      job: 'Drawer at the Paul’s Head',
      x: -2.15,
      z: -4.56,
      a: 0.12,
      dress: 'servant',
      seed: 550,
      options: { variant: 1, age: 34, height: 174, beard: 'short' },
    },
    player: {
      name: 'Giles Bennet',
      job: 'At tables',
      x: 3.986,
      z: -3.469,
      a: -PI / 2,
      dress: 'servant',
      seed: 712,
      options: { variant: 3, hat: 'felt', age: 45, height: 168, beard: 'pointed' },
      sit: true,
    },
    musician: {
      name: 'Ned Bell',
      job: 'A player on the virginals',
      x: -1.243,
      z: -10.023,
      a: 0.152,
      dress: 'servant',
      seed: 321,
      options: {
        variant: 3,
        hat: 'none',
        beard: 'clean',
        hairStyle: 'curl',
        hair: '#76452c',
        age: 22,
        height: 170,
      },
      sit: true,
    },
    stranger: {
      name: 'Master Salt',
      job: 'A gentleman in want of music',
      x: 0.685,
      z: -9.236,
      a: -1.865,
      dress: 'courtier',
      seed: 738,
      options: { variant: 1, age: 41, height: 173, beard: 'moustache' },
    },
  },
}

function company(q, parent) {
  const room = new Group(),
    people = {}
  parent.add(room)
  for (const [role, info] of Object.entries(addresses[q.key])) {
    const { name, job, x, z, a, dress, seed, options, sit } = info
    const person = courtPerson(dress, seed, { ...options, name, job })
    room.add(person.root)
    person.root.position.fromArray(q.transform([x, 0.016, z]))
    if (role === 'musician') q.musician = person.root.position
    person.root.rotation.y = q.a + a
    const shade = contact(room)
    shade.position.copy(person.root.position)
    shade.position.y += 0.009
    people[role] = { person, name, job, x, z, a, sit, shade }
  }
  const sheet = people.packer && foldingSheet(room, q)
  let glass
  if (people.stranger) {
    glass = new Group()
    const b = new Frame(glass)
    stolenCup(b)
    b.complete()
    room.add(glass)
    glass.position.fromArray(q.transform([-0.898, 0.857, -9.159]))
  }
  function update(s, t, dt, book) {
    sheet?.update(dt, !!s.focus?.fold)
    if (glass) glass.visible = book.result !== 'lost'
    for (const [key, m] of Object.entries(people)) {
      const { person, shade, sit, x, z, a } = m
      const leaving = key === 'stranger' && book.result
      const elapsed = leaving ? t - (m.leftAt ?? -Infinity) : 0
      if (leaving && elapsed >= 5.34 && elapsed < 5.34 + dt) streetSound('latch', 0.48, 0.22)
      if (leaving && book.result === 'lost' && elapsed >= 5.93 && elapsed < 5.93 + dt)
        streetSound('stool', 0.85, -0.31)
      shade.visible = person.root.visible = elapsed < 6.9
      if (!shade.visible) continue
      const speed = leaving ? 1.814 : 0
      if (leaving) {
        const turn = Math.min(1, elapsed * 2.9)
        person.root.rotation.y = q.a + a * (1 - turn)
        person.root.position.fromArray(
          q.transform([x - 0.57 * turn, 0.016, z + speed * Math.max(0, elapsed - 0.26)]),
        )
        shade.position.copy(person.root.position)
        shade.position.y += 0.009
      }
      const here = person.root.position
      const speaking = s.focus?.speaker === key
      person.say = speaking ? s.focus.line : null
      const privateTalk = !book.result && (key === 'stranger' || key === 'musician')
      const attending = !leaving && !privateTalk && !s.mode && hypot(s.p.x - here.x, s.p.z - here.z) < 2.66
      const target = speaking && !privateTalk ? s.focus.view : attending ? [s.p.x, 0, s.p.z] : null
      const diff = target ? atan2(target[0] - here.x, target[2] - here.z) - person.root.rotation.y : 0
      const yaw =
        target && (speaking || cos(diff) > 0.19)
          ? atan2(sin(diff), cos(diff))
          : key === 'musician' && !book.result
            ? 0.85
            : 0.108 * sin(0.77 * t + x)
      let pitch = key === 'player' || key === 'packer' ? -0.36 : -0.085
      if (privateTalk) pitch = sit ? 0.245 : -0.29
      else if (speaking) pitch = 0
      else if (attending && cos(diff) > 0.19) pitch = sit ? 0.188 : 0
      person.update(t, dt, speed, sit ? 'sit' : speed ? 'walk' : speaking ? 'talk' : 'idle', undefined, {
        look: { yaw, pitch },
      })
    }
  }
  function dispose() {
    sheet?.dispose()
    room.removeFromParent()
    const items = new Set()
    room.traverse((o) => {
      if (o.geometry) items.add(o.geometry)
      if (o.skeleton) items.add(o.skeleton)
    })
    for (const m of Object.values(people)) items.add(m.shade.material)
    for (const item of items) item.dispose()
  }
  return { people, room, update, dispose }
}

export function openShops(district, game) {
  const sites = district.rooms.filter((q) => Object.hasOwn(addresses, q.key))
  const active = new Map()
  for (const q of sites)
    for (const [role, { x, z, sit }] of Object.entries(addresses[q.key])) {
      if (sit || role === 'stranger') continue
      const [u, , v] = q.transform([x, 0, z])
      district.blocks.push({ x: u - 0.187, z: v - 0.187, X: u + 0.187, Z: v + 0.187, high: false })
    }
  function get(q) {
    if (!active.has(q)) active.set(q, company(q, district.root))
    return active.get(q)
  }
  return {
    update(t, dt, s) {
      if (!s.bookOfCheap) return
      for (const q of sites) {
        const near = hypot(s.p.x - q.x, s.p.z - q.z) < 18
        if (!near && !active.has(q)) continue
        const cast = get(q)
        cast.room.visible = near
        if (near) cast.update(s, t, dt, s.bookOfCheap.twoCups || {})
      }
    },
    offers(s, q, offer) {
      if (!Object.hasOwn(addresses, q.key) || !s.bookOfCheap) return false
      const { people } = get(q)
      const dx = s.p.x - q.x,
        dz = s.p.z - q.z,
        c = cos(q.a),
        v = sin(q.a)
      const x = c * dx - v * dz,
        z = v * dx + c * dz,
        yaw = s.yaw + q.a
      const book = (s.bookOfCheap.twoCups ??= {})
      const at = (u, w, r, angle = -0.2) => hypot(u - x, w - z) < r && cos(atan2(u - x, z - w) - yaw) > angle
      const show = (title, body, view, focus, buttons = [], speaker, extra) => {
        const m = people[speaker]
        const { note, ...focusExtra } = extra || {}
        s.focus = {
          shop: true,
          view: view ? q.transform(view) : q.view,
          focus: focus ? q.transform(focus) : q.focus,
          speaker,
          line: m ? { text: body } : null,
          ...focusExtra,
        }
        game.display(
          'object',
          m?.job || q.name,
          title,
          '<p class="watching">' +
            (m ? '“' + body + '”' : body) +
            '</p>' +
            (note ? '<p class="aside">' + note + '</p>' : ''),
          [...buttons, ['Step away', game.close]],
        )
      }
      const talk = (who, text, view, buttons) => {
        const { name, x, z, sit } = people[who]
        show(name, text, view, [x, sit ? 1.15 : 1.51, z], buttons, who)
      }
      const keep = (id, title, text, witness, source) => {
        s.writing.houseEntry({
          id: 'chain-' + id,
          kind: id === 'price' ? 'text' : 'voice',
          title,
          text,
          witness,
          place: q.name,
          tags: ['city', q.key],
          rarity: 'rare',
          source,
        })
        game.remember()
      }
      const visit = q.key === 'greyhound' ? counter : tavern
      return visit({ s, q, game, book, people, x, z, at, show, talk, offer, keep })
    },
    dispose() {
      for (const cast of active.values()) cast.dispose()
    },
  }
}
