// Every idea in the game put into every situation, both wordings: nobody is
// nameless or doubled, no line is empty or left with a gap in it, the talk
// passes from one to the other, and every idea is credited on a line. Then
// choosing, scoring and saving. Every part has clothes to be played in, and
// every fortieth scene is also put on the stage.
import assert from 'node:assert/strict'
import { subjects } from '../../src/ideas/looks.js'
import { talks } from '../../src/ideas/talks.js'
import { cast } from '../../src/writing/company.js'
import { costumeFor } from '../../src/writing/costumes.js'
import { draftScene, pickIdeas, rankSituations, situations } from '../../src/writing/draft.js'
import { initial, packText, readLedger, script } from '../../src/writing/ledger.js'
import { isShakespeare, partOf, quotation } from '../../src/writing/parts.js'
import { permitted } from '../../src/writing/projects.js'
import { acts, direct, marks, thingNames } from '../../src/writing/staging.js'
import { ideaSubjects, ideaWorth, scoreScene, synergy, yardReaction } from '../../src/writing/score.js'

const capital = (s) => s[0].toUpperCase() + s.slice(1)
const ideas = []
for (const [key, s] of Object.entries(subjects)) {
  const kind = s.person ? 'gesture' : 'observation'
  s.first.forEach((text, i) => ideas.push({ id: `first-${key}-${i}`, kind, title: capital(s.name), text, rarity: 'common', tags: s.tags }))
  s.looks?.forEach((l, j) =>
    l.like.forEach(([label, text], k) =>
      ideas.push({ id: `look-${key}-${j}-${k}`, kind, title: capital(s.name) + ': ' + label, text: k ? text : '“' + l.line + '”', rarity: k ? 'rare' : 'special', tags: [...new Set([...s.tags, ...(l.tags || [])])] }),
    ),
  )
}
for (const t of talks)
  for (const [, text, rank] of t.lines) {
    if (!rank) continue
    ideas.push({ id: t.entry || 'talk-' + t.id, kind: 'voice', title: t.title, text, ...(rank === 2 && t.then && { quote: t.then[0] }), rarity: rank === 2 ? 'special' : 'rare', tags: ['overheard', ...t.tags] })
  }
assert(ideas.length > 500, 'ideas: ' + ideas.length)

// The other person in a scene asks for each line in the right words, which are
// looked up by the answer it came from. Reword an answer in looks.js or a talk
// and its row in parts.js has to follow.
const unasked = ideas.filter((e) => e.rarity === 'special' && /What was it he said|What did they say to you/.test(partOf(e).cue))
assert.equal(unasked.length, 0, 'No cue in src/writing/parts.js for: ' + unasked.map((e) => e.title).join(', '))

const bad = /undefined|null|\{|\}|  | ,|\bthe (?:an?|the|my|your)\b|\ban? (?:an?|the|my)\b|\ba [aeio][a-z]|\ban [bcdfgjklmnpqrstvwxz]|\.\.|\?\?|[.?!],/i
const fine = /\ba (?:one|once|uni|use)|\ban hour|the a’|for a (?:a|the)/i
let made = 0
const seen = new Set()
// Everybody comes in before speaking and has gone by the end, walks only where
// there are boards, and does nothing that the stage has no way to show.
function stage(scene, where) {
  const { beats } = direct(scene)
  const on = [false, false], hidden = [false, false]
  beats.forEach((b, i) => {
    const at = `${where}, line ${i}: ${scene.lines[i].stage || 'no staging'}`
    assert(Number.isFinite(b.lasts) && b.lasts > 0 && b.lasts < 30, `${b.lasts} seconds in ${at}`)
    for (const c of b.cues) {
      assert(Number.isFinite(c.t) && c.t >= 0, 'A cue out of time in ' + at)
      if (c.does === 'enter') on[c.who] = true
      if (c.does === 'within') hidden[c.who] = true
      if (c.does === 'say') assert(on[c.who] || hidden[c.who], 'Nobody there to speak in ' + at)
      if (c.does === 'act') assert(acts[c.act] && (!c.thing || thingNames[c.thing]), `${c.act} ${c.thing} in ${at}`)
      if (c.does === 'exit') on[c.who] = false
      for (const [x, z] of c.path || []) assert(Math.abs(x) < 4.6 && z < -0.5 && z > -7, `Walks to ${x}, ${z} in ${at}`)
    }
    for (const text of [b.print.how, b.print.other, ...b.print.before, ...b.print.after]) assert(!/undefined|NaN|\{/.test(text), at + ' → ' + text)
  })
  if (!/\bstay\b/.test(scene.lines.at(-1).stage)) assert(!on[0] && !on[1], 'Somebody is left on the stage in ' + where)
}
for (const sit of situations) for (const part of ['set', 'stage']) assert(typeof sit[part] === 'string', `${sit.id} has no ${part}`)
assert(marks.front && marks.near)
function look(list, sit, turn) {
  const { play, scene } = draftScene(list, { situationId: sit.id, turn })
  const where = `${sit.id}/${turn}: ${list.map((e) => e.title).join(' + ')}`
  made++
  assert.equal(scene.situation, sit.id, where)
  assert.notEqual(scene.roles[0].name, scene.roles[1].name, where)
  assert.notEqual(scene.cast[0], scene.cast[1], where)
  assert(scene.lines.length >= 8 && scene.lines.length <= 22, `${scene.lines.length} lines in ${where}`)
  for (const text of [play.title, scene.action, play.conflict, ...scene.roles.map((r) => r.name)]) assert(text && !/undefined|\{/.test(text), where + ' → ' + text)
  scene.roles.forEach(({ name }, i) => {
    const c = costumeFor(name, { situation: sit.id, side: 'ab'[i] })
    assert(c && (c.trade || [...c.colors, c.hatColor, c.outerColor].every((dye) => /^#[0-9a-f]{6}$/i.test(dye))), `No clothes for ${name} in ${where}`)
  })
  let before = null
  for (const l of scene.lines) {
    for (const text of [l.text, ...(l.alts || [])]) {
      assert(text?.trim(), 'An empty line in ' + where)
      if (!quotation(list.find((e) => e.id === l.ideaId))) assert(!bad.test(text) || fine.test(text), where + ' → ' + text)
    }
    assert(!l.alts || new Set(l.alts).size === l.alts.length, where)
    if (l.gesture === 'speak') {
      assert(before !== l.speaker, `${scene.roles[l.speaker].name} speaks twice running in ${where} → ${l.text}`)
      before = l.speaker
    } else before = null
  }
  for (const e of list) assert(scene.lines.some((l) => l.ideaId === e.id), 'No credit for ' + e.title + ' in ' + where)
  if (made % 41 === 0) stage(scene, where)
  return scene
}
// A single idea takes the first wording in one situation and the second in the
// next, so both are read for every idea.
ideas.forEach((e, i) => situations.forEach((sit, j) => look([e], sit, (i + j) % 2)))
// Threes, in a fixed shuffle so that a failure can be found again.
let n = 11
const next = () => (n = (n * 48271) % 2147483647) % ideas.length
for (let i = 0; i < 3000; i++) {
  const three = [ideas[next()], ideas[next()], ideas[next()]]
  if (new Set(three.map((e) => e.id)).size < 3) continue
  const sit = rankSituations(three)[0]
  seen.add(sit.id)
  look(three, sit, i % 2)
}
assert.equal(seen.size, situations.length, 'Never chosen: ' + situations.filter((s) => !seen.has(s.id)).map((s) => s.id))

// A situation just played isn't offered again at once.
const of = (id) => ideas.find((e) => e.id === id)
const three = [of('look-spider-1-1'), of('look-onions-0-1'), of('look-queen-0-0')]
const firstChoice = rankSituations(three)[0].id
assert.notEqual(rankSituations(three, [firstChoice])[0].id, firstChoice)

// Nearly everything he can notice is about something.
const blank = ideas.filter((e) => e.rarity !== 'common' && !ideaSubjects(e).length)
assert(blank.length < ideas.length * 0.12, 'About nothing: ' + blank.map((e) => e.title).join(', '))
assert.equal(synergy([of('look-spider-1-1'), of('look-snail-0-1')]).points, 8)
assert.equal(synergy([]).points, 0)

// Choosing. The Notebook keeps only the best he got from each thing.
const order = ['common', 'rare', 'special']
const book = [...new Map([...ideas].sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity)).map((e) => [e.id, e])).values()]
const picked = pickIdeas(book)
assert.equal(picked.length, 3)
assert(picked.every((e) => e.rarity === 'special') && synergy(picked).points === 15)
const mine = of('first-snail-0')
assert.equal(pickIdeas(book, [], [mine])[0], mine)
assert.deepEqual(pickIdeas([mine]), [mine])
assert.deepEqual(pickIdeas([]), [])
// Quick enough to do on a key press. The best of several, as other checks may
// be running at once.
const times = Array.from({ length: 8 }, () => {
  const t = performance.now()
  pickIdeas(book)
  return performance.now() - t
})
assert(Math.min(...times) < 25, 'Slow to choose: ' + Math.min(...times))

// Scoring. Credit stays with a line however it is rewritten, and goes with it.
const { play, scene } = draftScene(picked)
const pair = scene.cast.map((id) => cast.find((c) => c.id === id))
for (const e of book) assert.match(ideaWorth(e), e.packet || e.kind === 'packet' ? /^$/ : /^Worth (2|8|15) in a scene\./, e.title)
const s0 = scoreScene(book, [play], play, scene, pair)
assert.equal(s0.ideas, 45)
assert.equal(s0.synergy, 15)
assert.equal(s0.practice, 0)
const quoted = scene.lines.find((l) => l.ideaId && isShakespeare(l, of(l.ideaId)))
assert(quoted)
quoted.text = 'Something of my own.'
assert(!isShakespeare(quoted, of(quoted.ideaId)))
assert.equal(scoreScene(book, [play], play, scene, pair).ideas, 45)
scene.lines.splice(scene.lines.indexOf(quoted), 1)
assert.equal(scoreScene(book, [play], play, scene, pair).ideas, 30)
scene.takes = 7
assert.equal(scoreScene(book, [play], play, scene, pair).practice, 10)
const again = draftScene(picked)
assert.equal(scoreScene(book, [play, again.play], again.play, again.scene, pair).ideas, 15 + 7 + 7)
const dull = draftScene([mine, of('first-cat-0'), of('first-dog-0')])
const low = scoreScene(book, [dull.play], dull.play, dull.scene, pair)
assert.equal(low.ideas, 6)
assert(low.total < 40 && s0.total > 70, `${low.total} and ${s0.total}`)
assert.equal(yardReaction(dull.scene.lines.find((l) => l.ideaId), { book, play: dull.play }), 'coughed')

// It opens on the stage, and comes back from a saved file as it was.
assert.equal(permitted('rehearse', again.play, again.scene), 'rehearse')
const state = initial()
state.book.push(...picked)
state.plays.push(again.play)
state.project = 1
const back = readLedger(packText(state)).plays[1].acts[0].scenes[0]
assert.deepEqual(back.lines, again.scene.lines)
assert.deepEqual(back.ideas, again.scene.ideas)
assert(script(again.play).includes(again.scene.lines[0].text))
assert.equal(partOf({ id: 'tune-pawn', kind: 'tune', title: 'The pawned crown', text: 'An air' }).kind, 'song')
console.log(`scenes: ok (${made} scenes from ${ideas.length} ideas in ${situations.length} situations)`)
