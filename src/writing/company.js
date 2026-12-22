import { makePerson } from '../players.js'
import { roll, schemes } from '../people.js'
import { animate, call } from './company/acting.js'
import { rehearsalRoom, removeMesh } from './company/rose.js'

// Fictional casting choices and performance ratings for the writing game.
// Burbage's clothes, appearance and casting in this rehearsal are invented.
export const cast = [
  { id: 'constable', name: 'John', skill: 'Dry comedy', rating: 0.71 },
  { id: 'alice', name: 'Alice', skill: 'Quick wit', rating: 0.78 },
  { id: 'burbage', name: 'Richard Burbage', skill: 'Leading parts', rating: 0.96 },
  { id: 'ned', name: 'Ned', skill: 'Ballads', rating: 0.67 },
  { id: 'bess', name: 'Bess', skill: 'Asides', rating: 0.64 },
  { id: 'hal', name: 'Hal', skill: 'Physical comedy', rating: 0.83 },
  { id: 'kit', name: 'Kit', skill: 'Lovers', rating: 0.57 },
  { id: 'anne', name: 'Anne', skill: 'Courtly verse', rating: 0.73 },
]

// A role and its marks belong to the script. Dress, build and amplitude
// belong to the individual, so trading parts preserves each performer's look.
const players = {
  constable: [
    3,
    1,
    {
      height: 172,
      collar: 'ruff',
      hat: 'flat',
      hatColor: '#28272b',
      outfit: 'doublet',
      beard: 'full',
      skin: '#e4a77a',
      hair: '#643520',
      colors: ['#49354b', '#753237', '#2b2537', '#dfae59', '#4b4058'],
      apron: 'none',
      breeches: 'trunk',
    },
  ],
  alice: [4, 1, { height: 162, colors: ['#1d4746', '#386668', '#873226', '#ba8956', '#5e4033'] }],
  burbage: [
    10,
    1.08,
    {
      name: 'Richard Burbage',
      age: 26,
      height: 176,
      shoulders: 0.33,
      weight: 0.13,
      skin: '#e6b287',
      hair: '#39231e',
      hairStyle: 'curl',
      beard: 'pointed',
      hat: 'none',
      collar: 'ruff',
      outfit: 'velvet',
      colors: schemes('velvet')[0],
      breeches: 'trunk',
    },
  ],
  ned: [7, 1.09, { height: 156, colors: schemes('velvet')[2], hat: 'bonnet', hatColor: '#71322e' }],
  bess: [6, 0.84, { hat: 'coif' }],
  hal: [8, 1.18, { hat: 'bonnet', hatColor: '#755329', outfit: 'jerkin', colors: schemes('jerkin')[1] }],
  kit: [13, 0.93, { height: 182 }],
  anne: [12, 0.87, { colors: schemes('gown')[1] }],
}

function player(id) {
  const [i, style, clothes] = players[id]
  const d = { ...roll[i], ...clothes }
  return { id, style, actor: makePerson(d.kind, d.slot, d, true) }
}

export function createStage(container) {
  const room = rehearsalRoom(container)
  let pair = [],
    cues = []
  let time = 0,
    last,
    frame = 0,
    width = 0,
    height = 0
  let paused = false,
    disposed = false

  function draw(dt) {
    if (!width || !height) return
    time += dt
    cues = cues.filter((cue) => time < Math.min(cue.start + cue.span, cue.release + 0.21))
    for (let i = 0; i < pair.length; i++) room.mark(pair[i].actor, i)
    animate(pair[0], 0, pair[1], cues, time, dt, room.sheet)
    animate(pair[1], 1, pair[0], cues, time, dt, room.sheet)
    room.draw(time)
  }
  function run() {
    if (!frame && !disposed && !paused && width && height && !document.hidden)
      frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = 0
    const elapsed = last === undefined ? 0 : Math.max(0, (now - last) * 0.001)
    if (last === undefined || elapsed >= 1 / (cues.length ? 56 : 25)) {
      draw(elapsed)
      last = now
    }
    run()
  }
  function wake() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    last = undefined
    run()
  }
  function refit() {
    room.frame(width, height, Math.max(...pair.map((p) => p.actor.profile.height)) / 100)
    draw(0)
    wake()
  }
  function setCast(ids) {
    if (disposed) return
    const next = [0, 1].map((i) => (Object.hasOwn(players, ids?.[i]) ? ids[i] : cast[i].id))
    if (pair.length && pair.every(({ id }, i) => id === next[i])) return
    const former = pair.slice()
    pair = next.map((id) => {
      const index = former.findIndex((entry) => entry.id === id)
      return index === -1 ? player(id) : former.splice(index, 1)[0]
    })
    for (const p of former) removeMesh(p.actor.root)
    pair.forEach((p, i) => {
      if (!p.actor.root.parent) room.place(p.actor, i)
      else room.mark(p.actor, i)
    })
    cues = []
    refit()
  }

  function resize() {
    if (disposed) return
    const w = container.clientWidth,
      h = container.clientHeight
    if (width === w && height === h) return
    width = w
    height = h
    refit()
  }
  const observer = new ResizeObserver(resize)
  setCast(cast.slice(0, 2).map((p) => p.id))
  resize()
  observer.observe(container)
  document.addEventListener('visibilitychange', wake)
  return {
    setCast,
    setSheet(visible) {
      if (disposed) return
      room.sheet.mesh.visible = !!visible
      draw(0)
    },
    cue(index, gesture = 'speak', seconds, pulse) {
      if (disposed) return
      cues = cues.filter((c) => c.start < time)
      for (const old of cues) old.release = Math.min(time, old.release)
      const line = call(index, gesture, seconds, time, pulse)
      if (line && (index === 0 || index === 1)) cues.push(line)
      if (paused) draw(0)
    },
    pause(value) {
      if (disposed) return
      paused = !!value
      wake()
    },
    dispose() {
      if (disposed) return
      disposed = true
      wake()
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      room.dispose()
      pair.length = cues.length = 0
    },
  }
}
