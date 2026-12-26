// The ideas Will gathers: what he sees in things, and what people say.
// Every line given as Shakespeare's is checked against the passage it comes
// from, as the Project Gutenberg text of the complete works prints it. The
// passages are kept in ideas-sources.json, so the check needs no download.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { subjects, works, subjectOf } from '../../src/ideas/looks.js'
import { talks, talkOf, elsewhere } from '../../src/ideas/talks.js'
import { suits } from '../../src/audio/suits.js'
import { everyone } from '../../src/suit/men.js'
import { keyOf } from '../../src/audio/voice-key.js'

const sources = JSON.parse(readFileSync(new URL('./ideas-sources.json', import.meta.url), 'utf8'))
const plain = (s) => s.toLowerCase().replace(/[^a-z]/g, '')
let quoted = 0
function check(quote, from, who) {
  if (elsewhere[from]) return
  assert(works[from], who + ' names no work')
  const passage = sources[from]?.[quote]
  assert(passage, who + ': no source passage for “' + quote + '”')
  for (const part of quote.split('…')) assert(plain(passage).includes(plain(part)), who + ' misquotes ' + works[from][0])
  quoted++
}

for (const [key, s] of Object.entries(subjects)) {
  assert(s.name && s.tags?.length && s.first?.[0], key + ' has no name, tags or first thought')
  // Any book without a card of its own gives a first thought and no more.
  if (key !== 'book') assert(s.looks.length, key + ' has nothing to see')
  for (const look of s.looks) {
    assert(look.see && look.like.length === 3, key + ' needs a detail and three answers')
    assert(!look.like[0][1], key + ': the best answer is Shakespeare’s own line')
    assert(look.like[1][1] && look.like[2][1], key + ' has an answer with nothing to say')
    check(look.line, look.from, key)
  }
}

// Every scene a look asks for is there (src/ideas/stages/), and none is left
// that nothing asks for. The files are read and not run, for some of them
// need a page.
const stages = new URL('../../src/ideas/stages/', import.meta.url)
const scenes = new Set()
for (const file of ['beasts', 'small', 'heavens', 'places', 'things', 'books', 'people']) {
  const text = readFileSync(new URL(file + '.js', stages), 'utf8')
  const list = new RegExp('export const ' + file + ' = \\{([^}]*)\\}').exec(text)?.[1]
  for (const name of list?.matchAll(/(\w+)\s*(?=[,:\n]|$)/g) || []) scenes.add(name[1])
  if (file === 'people') for (const [, name] of text.matchAll(/^ {2}(\w+): \{$/gm)) scenes.add(name)
  if (file === 'books') for (const name of Object.keys((await import(new URL('books.js', stages))).books)) scenes.add(name)
}
const asked = new Set()
for (const [key, s] of Object.entries(subjects)) for (const look of [s, ...s.looks]) if (look.show) {
  assert(scenes.has(look.show), key + ' asks for a scene that is not there: ' + look.show)
  asked.add(look.show)
}

assert.equal(Object.keys(talkOf).length, talks.length, 'Two talks share a name')
for (const t of talks) {
  assert.equal(t.who.length, 2, t.id)
  for (const v of t.who) assert(suits[v], t.id + ' has no such voice as ' + v)
  assert.equal(t.lines.filter((l) => l[2] === 2).length, 1, t.id + ' needs one line worth keeping')
  for (const [who, line] of t.lines) {
    assert(who === 0 || who === 1, t.id)
    assert(line.length <= 118, t.id + ': too long to read as it is said: ' + line)
  }
  if (t.lang) assert(t.lines.every((l) => l[3]), t.id + ' needs its meaning in English')
  assert(t.gist && t.then, t.id)
  check(...t.then, t.id)
}

// What the players and writers tell him (src/suit/).
for (const { id, idea, says } of everyone) {
  assert.equal(!!idea, !!says?.gives, id)
  if (!idea) continue
  assert(idea.title && idea.text.length <= 118 && idea.tags.length, id)
  assert(works[idea.from] || elsewhere[idea.from], id + ' names no work')
  check(idea.quote, idea.from, id)
}

// Cards that are easily taken for something else.
const is = (kind, name) => subjectOf({ kind, name })
for (const [kind, name, want] of [
  ['Bird', 'Pigeons', 'pigeon'],
  ['Pig', 'A pig', 'pig'],
  ['Writing', 'Goose quill', 'paper'],
  ['Garden', 'A kitchen garden', null],
  ['Sign', 'The Crow', null],
  ['Sign', 'The Swan', null],
  ['Yard', 'A hen coop', 'hen'],
  ['Object', 'Lantern', 'candle'],
  ['Object', 'Cask', 'cask'],
  ['Player and poet', 'William Shakespeare', null],
  ['Household', 'Linen drying', 'washing'],
]) assert.equal(is(kind, name), want, kind + ' | ' + name)

// The recordings, when they are there: every one the game is told of has a
// file, no file is left over, and together they are small enough to serve.
const { spoken } = await import('../../src/audio/spoken.js')
const folder = new URL('../../public/voices/', import.meta.url)
let files = 0, bytes = 0
for (const [voice, keys] of Object.entries(spoken)) {
  assert(suits[voice] || voice === 'will', 'No such voice as ' + voice)
  const listed = new Set(keys.split(' ')), here = existsSync(new URL(voice, folder)) ? readdirSync(new URL(voice, folder)) : []
  for (const key of listed) assert(here.includes(key + '.mp3'), 'No recording ' + voice + '/' + key)
  for (const f of here) {
    assert(listed.has(f.slice(0, -4)), 'The game does not know of ' + voice + '/' + f)
    files++
    bytes += statSync(new URL(voice + '/' + f, folder)).size
  }
}
assert(bytes < 70e6, 'The recordings are too large to serve: ' + Math.round(bytes / 1e6) + ' MB')
// A line that has been reworded is silent until it is recorded again, and a
// talk with any such line is only shown (src/ideas/listen.js).
const heard = talks.filter((t) => t.lines.every(([who, line]) => spoken[t.who[who]]?.split(' ').includes(keyOf(line))))
const idle = [...scenes].filter((name) => !asked.has(name))
assert(!idle.length, 'Nothing asks for these scenes: ' + idle.join(', '))
console.log(`${Object.keys(subjects).length} things to look at and ${talks.length} talks. ${quoted} quotations match their sources. ${files} recordings, ${Math.round(bytes / 1e6)} MB. ${heard.length} talks can be heard.`)
