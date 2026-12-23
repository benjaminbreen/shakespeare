// The people Will looks at closely, in the crowd of Cheapside and on the
// Bankside. Each must be drawn as themselves and doing what the words say of
// them, and seen from in front.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ out: 'review/close-views', size: [640, 400], hmr: false })
const faults = []
let seen = 0
try {
  for (const [place, x, z, most] of [['city:west', 0, -33, 8], ['city:west', -3, -24, 6], ['bank', -362, -158, 4]]) {
    if (game.place !== place) await game.open(place), (game.place = place)
    await game.page.evaluate(() => (window.skipDrawing = true))
    await game.at(x, z, 0)
    await game.seconds(3)
    const looks = await game.page.evaluate(async (most) => {
      const I = window.gameIdeas, G = I.g, out = [], done = new Set()
      const { subjects } = await import('/src/ideas/looks.js'), { near } = await import('/src/things/labels.js')
      const kind = (m) => m.look || I.subjectOf(m.thing), look = I.memory.look
      for (let i = 0; i < 4 * most && out.length < most; i++) {
        const m = near(G.p.x, G.p.z, 40).filter((m) => m.who && !m.who.away && !done.has(m.who) && subjects[kind(m)]?.person && subjects[kind(m)].looks[0]?.show)
          .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z))[0]
        if (!m) break
        const who = m.who, key = kind(m)
        done.add(who)
        // As far off as he may be and still look.
        let stood = false
        for (let k = 0; k < 12 && !stood; k++) {
          const a = (m.face || 0) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.52, X = m.x + Math.sin(a) * 3, Z = m.z + Math.cos(a) * 3
          if (I.stands(X, Z)) (stood = true), window.inspectView(X, Z, Math.atan2(m.x - X, m.z - Z), 0.05, false)
        }
        if (!stood) continue
        for (let f = 0; f < 6; f++) window.advance()
        const now = near(who.x, who.z, 3).find((t) => t.who === who)
        if (!now) continue
        I.memory.look = () => 0
        I.look.finish?.({ quick: true })
        I.offer({ key, kind: 'look', d: 3, m: now, thing: now.thing, name: subjects[key].name, who })
        I.memory.look = look
        for (let f = 0; f < 80; f++) {
          window.advance()
          if (f % 20 === 0) await new Promise((r) => setTimeout(r, 0))
        }
        const open = G.composition?.open, turn = open ? Math.atan2(open.eye.x - who.x, open.eye.z - who.z) - who.angle : Math.PI
        out.push({ who: who.name, key, act: who.act?.w || 0, own: !!who.close && who.act?.f === G.town.drawn(who), watched: G.town.watching?.() === who, turn: Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) })
        I.look.finish?.({ quick: true })
        for (let f = 0; f < 6; f++) window.advance()
      }
      return out
    }, most)
    seen += looks.length
    for (const q of looks) {
      const name = `${place}: ${q.who}, ${q.key}`
      if (!q.watched) faults.push(name + ' is not the one the town is told of')
      if (!q.own) faults.push(name + ' is drawn with the crowd')
      if (q.act < 0.9) faults.push(name + ' is not doing it')
      if (q.turn > 1.75) faults.push(name + ' is seen from behind')
    }
  }
  assert(seen >= 12, 'Only ' + seen + ' people were looked at')
  assert.deepEqual(faults, [], faults.slice(0, 8).join('\n'))
  assert.deepEqual(game.errors, [])
  console.log(`${seen} people looked at closely: each is drawn as themselves and does what the words say.`)
} finally {
  await game.close()
}
