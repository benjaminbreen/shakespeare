// Two people in earshot can talk about something one of them actually
// has. Will can stay for the answer or use the turn to reach a pocket.
import { lot } from './fortunes.js'
import { deskNoise, readAloud } from '../sound.js'

const exchanges = {
  letter: [
    ['The seal is whole.', 'I know. I lent him the very knife that lifted it.'],
    ['I know that hand.', 'You ought to. You taught it to write another name.'],
    ['I have my pardon here.', 'Then pray the hangman reads.'],
  ],
  book: [
    ['I die on the first page.', 'Keep thy beard on. Thou art the judge in the next act.'],
    ['My king has but one line.', 'Aye, but all the company must kneel to hear it.'],
    ['He has cut the ghost.', 'Then who will tell the widow where the money is?'],
  ],
  ring: [
    ['My mother was buried in this ring.', 'Then a good morrow to the sexton.'],
    ['Shall I put it on?', 'Wait till the bells have done tolling for the first wife.'],
    ['See how the stone catches the light.', 'Turn it over. There is his name.'],
  ],
  silk: [
    ['I cut it from his sleeve.', 'Better the sleeve than what was in it.'],
    ['This little scrap was once a queen’s.', 'I saw her play the butcher yesterday.'],
    ['Know you this silk?', 'I know the stitch. My wife did it for her lover.'],
  ],
  purse: [
    ['It was a full purse when he died.', 'He had a great many friends about his bed.'],
    ['Feel how heavy.', 'He pays the players twice, in lead and in promises.'],
    ['My father left me every penny here.', 'A light burden for so young a back.'],
  ],
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const at = (w, h = 1.4) => ({ x: w.at.x, y: w.at.y + h, z: w.at.z })

export function asides(g, visible) {
  let scene,
    delay = 0
  const played = new Set()
  function finish() {
    if (scene)
      for (const w of scene.pair) {
        w.partner = null
        w.actor.aside = null
      }
    scene = null
    delay = 0
  }
  function clear() {
    finish()
    played.clear()
  }
  function select(viewers, pockets, taken) {
    let best = Infinity
    const close = viewers.filter(
      (w) =>
        !played.has(w.id) &&
        !w.actor.say &&
        w.actor.hips &&
        !w.actor.business &&
        !g.ideas?.busy(w.id) &&
        !['pump', 'note'].includes(w.actor.story) &&
        distance(w.at, g.p) < 4.15 &&
        Math.abs(w.at.y - g.p.y) < 1.4 &&
        visible(g, at(w), { x: g.p.x, y: g.p.y + 1.13, z: g.p.z }),
    )
    for (const a of close) {
      const spot = pockets.get(a.id)
      if (!spot || taken(a.id)) continue
      const item = spot.item
      for (const b of close) {
        if (a === b) continue
        const span = distance(a.at, b.at)
        const score = span + 0.56 * distance(g.p, a.at) + 0.4 * distance(g.p, b.at)
        if (span < 0.64 || span > 3.1 || score >= best || !visible(g, at(a), at(b))) continue
        const index = lot(item.seed, b.id) % exchanges[item.kind].length
        const id = 'aside-' + item.kind + '-' + index
        if (g.writing.hasLine(id)) continue
        const lines = exchanges[item.kind][index].map((text) => ({ text }))
        scene = { id, lines, pair: [a, b], kind: item.kind, t: 0 }
        best = score
      }
    }
  }
  function update(dt, viewers, pockets, taken, available) {
    if (!available || g.moving > 1.42 || g.district?.house?.message || g.focus) return finish()
    if (!scene) {
      if (g.moving > 0.2) {
        delay = 0
        return
      }
      delay += dt
      if (delay < 0.85) return
      delay = 0.4
      select(viewers, pockets, taken)
      if (!scene) return
    }
    const { pair, lines, id, kind } = scene
    const [a, b] = pair
    if (
      pair.some((w) => !viewers.includes(w) || distance(w.at, g.p) > 4.6 || w.actor.say) ||
      distance(a.at, b.at) > 3.55 ||
      !visible(g, at(a), at(b))
    )
      return finish()
    a.partner = b.at
    b.partner = a.at
    // If one of them can see Will they pause. Give him a moment to
    // find the blind side before they give up the conversation.
    const seen = pair.some((w) => w.seen || !visible(g, at(w), { x: g.p.x, y: g.p.y + 1.13, z: g.p.z }))
    scene.t = Math.max(-2, scene.t + dt * (seen ? -1 : 1))
    if (scene.t <= -2) return finish()
    const i = scene.t > 2.37 ? 1 : 0
    scene.hint = {
      text: seen
        ? 'They fall quiet  ·  Slip out of sight'
        : scene.t < 0.34
          ? 'Listening…'
          : pair[i].name + '  “' + lines[i].text + '”',
      meter: Math.max(0, scene.t / 5.6),
    }
    if (!seen && scene.t >= 0.34 && scene.said !== i) {
      scene.said = i
      readAloud(lines[i].text, { who: pair[i].actor })
    }
    for (let j = 0; j < 2; j++) pair[j].actor.aside = !seen && scene.t >= 0.34 && i === j ? lines[j] : null
    if (scene.t < 5.6) return
    const witness = a.name + ' and ' + b.name
    const entry = {
      id,
      witness,
      title: witness + ' · ' + g.place.name,
      kind: 'voice',
      text: '“' + lines[0].text + '”  “' + lines[1].text + '”',
      place: g.place.name,
      tags: ['overheard', kind],
      source: 'Imagined conversation',
    }
    for (const w of pair) played.add(w.id)
    finish()
    if (g.writing.houseEntry(entry, true)) {
      deskNoise('dip')
      return witness
    }
  }
  return {
    update,
    clear,
    get hint() {
      return scene?.hint
    },
  }
}
