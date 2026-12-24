// Scene-plan Stages 1 & 2 verification: every street idea into every
// situation, 3-idea auto-picking, 45/15/30/10 scoring, edit-safe credit,
// reuse halving, yard reactions, stage permission and portable save round-trip.
import assert from 'node:assert/strict'
import { subjects } from '../../src/ideas/looks.js'
import { talks } from '../../src/ideas/talks.js'
import { situations } from '../../src/writing/situations.js'
import { draftScene, pickIdeas, scoreScene, synergy, yardReaction } from '../../src/writing/draft.js'
import { cast } from '../../src/writing/company.js'
import { initial, packText, readLedger } from '../../src/writing/ledger.js'
import { permitted } from '../../src/writing/projects.js'

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Build all street ideas (first thoughts + look comparisons + overheard talks).
const allIdeas = []
let seq = 0
for (const [key, s] of Object.entries(subjects)) {
  allIdeas.push({
    id: 'first-' + key,
    kind: s.person ? 'gesture' : 'observation',
    title: cap(s.name),
    text: s.first[0],
    rarity: 'common',
    tags: s.tags || [],
  })
  for (const l of s.looks || []) {
    l.like.forEach(([label, text], k) => {
      const brilliant = k === 0
      allIdeas.push({
        id: 'look-' + key + '-' + seq++,
        kind: s.person ? 'gesture' : 'observation',
        title: cap(s.name) + ': ' + label,
        text: brilliant ? '“' + l.line + '”' : text || l.see,
        rarity: brilliant ? 'special' : 'rare',
        tags: [...new Set([...(s.tags || []), ...(l.tags || [])])],
      })
    })
  }
}
for (const tk of talks) {
  const best = tk.lines.find((l) => l[2] === 2) || tk.lines[0]
  allIdeas.push({
    id: 'talk-' + tk.id,
    kind: 'voice',
    title: tk.title,
    text: best[1],
    quote: tk.then?.[0],
    rarity: tk.then?.[0] ? 'special' : 'rare',
    tags: ['overheard', ...(tk.tags || [])],
  })
}

assert.equal(situations.length, 12, 'Expected 12 situations')
assert(allIdeas.length >= 355, 'Expected at least 355 street ideas')

// 1. Put every street idea into every situation and check grammar, roles and lines.
const badArticle =
  /\b(a\s+[aeiou]|an\s+[^aeiouh\W\d]|a\s+a\b|an\s+an\b|a\s+an\b|an\s+a\b|the\s+the\b|the\s+a\b|the\s+an\b|this\s+a\b|this\s+an\b|of\s+of\b|about\s+about\b)/i
const okVowel =
  /\b(a\s+(?:one|once|uni\w+|use\w*|usual|eu\w+)|an\s+(?:honest|honour|honor|hour|heir|heiress))/i

let checkedScenes = 0
for (const idea of allIdeas) {
  for (const sit of situations) {
    const { play, scene } = draftScene([idea], { situationId: sit.id })
    checkedScenes++
    assert(play.title.trim().length > 0, 'Missing title')
    assert.notEqual(
      scene.roles[0].name.toLowerCase(),
      scene.roles[1].name.toLowerCase(),
      `Repeated role name for ${idea.title} in ${sit.id}`,
    )
    assert(scene.lines.length >= 8 && scene.lines.length <= 10, `Unexpected line count in ${sit.id}`)
    for (const line of scene.lines) {
      assert(line.text.trim().length > 0, `Empty line for ${idea.title} in ${sit.id}`)
      assert(Array.isArray(line.alts) && line.alts.length >= 1, 'Missing alts')
      for (const txt of [line.text, ...line.alts]) {
        assert(!/\b(undefined|null)\b|\{\w+\}/.test(txt), `Unresolved placeholder: ${txt}`)
        const m = txt.match(badArticle)
        assert(!m || okVowel.test(m[0]), `Wrong article "${m?.[0]}" in "${txt}" (${idea.title} / ${sit.id})`)
      }
    }
  }
}

// 2. Auto-picker chooses 3 best unused coherent ideas.
const brilliantLove = allIdeas.filter((e) => e.rarity === 'special' && e.tags.includes('love')).slice(0, 3)
const commonMisc = allIdeas.filter((e) => e.rarity === 'common').slice(0, 5)
const picked = pickIdeas([...commonMisc, ...brilliantLove], [], 3)
assert.equal(picked.length, 3)
assert.equal(
  picked.filter((e) => e.rarity === 'special').length,
  3,
  'Auto-picker should prefer Brilliant coherent ideas over Common ones',
)
assert.equal(synergy(picked).points, 15, 'Three love ideas should score full 15 synergy')

// 3. Stage 2 scoring (45/15/30/10), edit-safe credit, reuse halving and yard reactions.
const { play, scene } = draftScene(picked)
const pair = scene.cast.map((id) => cast.find((c) => c.id === id))
const baseScore = scoreScene(allIdeas, [play], play, scene, pair)
assert.equal(baseScore.ideas, 45, 'Three unused Brilliant ideas should score 45')
assert.equal(baseScore.synergy, 15, 'Three matching ideas should score 15')
assert(baseScore.cast > 0 && baseScore.cast <= 30, 'Cast score should be within 1..30')
assert.equal(baseScore.practice, 0)
assert(scene.lines.some((l) => l.quoted), 'Brilliant idea should supply a Shakespeare quotation marked quoted')

// Rewriting every word keeps the full idea credit!
for (const line of scene.lines) line.text = 'My own freshly rewritten speech for the Rose.'
const editedScore = scoreScene(allIdeas, [play], play, scene, pair)
assert.equal(editedScore.ideas, 45, 'Rewriting lines must preserve idea credit')
assert.equal(editedScore.synergy, 15, 'Rewriting lines must preserve synergy credit')

// Practice adds 2 per take, capped at 10.
scene.takes = 6
assert.equal(scoreScene(allIdeas, [play], play, scene, pair).practice, 10)

// Reusing the same ideas in a second scene halves their points (15 -> 7 each = 21).
const second = draftScene(picked, { situationIndex: 1 })
const reuseScore = scoreScene(allIdeas, [play, second.play], second.play, second.scene, pair)
assert.equal(reuseScore.ideas, 21, 'Reused Brilliant ideas should count for half (7 * 3 = 21)')

// Yard reactions: Common idea gets a cough; Brilliant Shakespeare quote does not.
const commonDraft = draftScene([commonMisc[0]])
const commonLine = commonDraft.scene.lines.find((l) => l.ideaId === commonMisc[0].id)
assert(commonLine, 'Common idea should be credited on a line')
assert.equal(yardReaction(commonLine, { book: allIdeas, play: commonDraft.play }), 'coughed')
const quoteLine = second.scene.lines.find((l) => l.quoted)
assert(['laughed', 'listened'].includes(yardReaction(quoteLine, { book: allIdeas, play: second.play })))

// 4. Stage permission rule allows rehearsing a scene with lines even if confirmed < 4.
assert.equal(permitted('rehearse', { confirmed: 0 }, second.scene), 'rehearse')
assert.equal(permitted('rehearse', { confirmed: 0 }, { lines: [{ text: '', gesture: 'speak' }] }), 'setup')

// 5. Portable ledger round-trip preserves new optional fields cleanly.
const state = initial()
state.book.push(...picked)
state.plays.push(second.play)
const restored = readLedger(packText(state))
const savedScene = restored.plays.at(-1).acts[0].scenes[0]
assert.equal(savedScene.situation, second.scene.situation)
assert.deepEqual(savedScene.ideas, second.scene.ideas)
assert(savedScene.lines.some((l) => l.ideaId && l.alts?.length >= 1))
assert(savedScene.lines.some((l) => l.quoted === true))

console.log(`scene-draft: ok (${checkedScenes} scenes checked across ${allIdeas.length} ideas × ${situations.length} situations)`)
