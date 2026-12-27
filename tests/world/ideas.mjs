// The ideas Will gathers: what he sees in things, and what people say.
// Every line given as Shakespeare's is checked against the passage it comes
// from, as the Project Gutenberg text of the complete works prints it. The
// passages are kept in ideas-sources.json, so the check needs no download.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { subjects, works, subjectOf } from '../../src/ideas/looks.js'
import { shelf } from '../../src/ideas/shelf.js'
import { talks, talkOf, elsewhere } from '../../src/ideas/talks.js'
import { nameOf } from '../../src/ideas/memory.js'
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

// The books of the time (src/ideas/shelf.js). They are quoted in modern spelling
// and kept here as they were printed, so the two are compared word by word:
// the same words in the same order, each a likely spelling of the other.
const printed = JSON.parse(readFileSync(new URL('./shelf-sources.json', import.meta.url), 'utf8'))
const words = (s) => s.replace(/[’']s\b/g, 's').replace(/&/g, ' and ').split(/[^\p{L}\p{N}’']+/u).filter(Boolean)
const spell = (w) => ({ owers: 'oars', hir: 'her', then: 'than', fiznamy: 'physiognomy', 3: 'three' }[w] || w).toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').replace(/vv/g, 'w').replace(/v/g, 'u').replace(/[jy]/g, 'i').replace(/ie\b/, 'i').replace(/(.)\1/g, '$1').replace(/e/g, '')
function apart(a, b) {
  let row = [...Array(b.length + 1).keys()]
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, _, j) => [...next, j ? Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], [])
  return row[b.length]
}
let borrowed = 0
function checkShelf(quote, from, who) {
  const { as, year } = printed[from]?.[quote] || {}
  assert(as, who + ': no printed passage for “' + quote + '”')
  assert(year <= 1594, who + ': printed too late for Will to have known it')
  const parts = quote.split('…'), old = as.split('…')
  assert.equal(parts.length, old.length, who + ': the cuts are not the same')
  parts.forEach((part, n) => {
    const a = words(part), b = words(old[n])
    // One word may be printed as two ('sunne beams'), or two as one.
    const near = (x, y) => x && y && apart(spell(x), spell(y)) <= Math.max(1, Math.floor(Math.max(spell(x).length, spell(y).length) / 3))
    let i = 0, j = 0
    while (i < a.length || j < b.length) {
      if (near(a[i], b[j])) i++, j++
      else if (b[j + 1] && near(a[i], b[j] + b[j + 1])) i++, (j += 2)
      else if (a[i + 1] && near(a[i] + a[i + 1], b[j])) (i += 2), j++
      else assert.fail(who + ': “' + a.slice(i, i + 3).join(' ') + '” for “' + b.slice(j, j + 3).join(' ') + '”')
    }
  })
  borrowed++
}

const names = new Set()
for (const [key, s] of Object.entries(subjects)) {
  assert(s.name && s.tags?.length && s.first?.[0], key + ' has no name, tags or first thought')
  // Any book without a card of its own gives a first thought and no more.
  if (key !== 'book') assert(s.looks.length, key + ' has nothing to see')
  for (const look of s.looks) {
    assert(look.see && look.like.length === 3, key + ' needs a detail and three answers')
    assert(!look.like[0][1], key + ': the first answer gives the line and nothing else')
    assert(look.like[1][1] && look.like[2][1], key + ' has an answer with nothing to say')
    if (shelf[look.from]) checkShelf(look.line, look.from, key)
    else check(look.line, look.from, key)
  }
  // A kept game knows a look by its number or its id (src/ideas/memory.js).
  s.looks.forEach((look, i) => {
    const name = nameOf(key, i)
    assert(!names.has(name), 'Two looks are remembered as ' + name)
    names.add(name)
  })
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
  if (shelf[t.then[1]]) checkShelf(...t.then, t.id)
  else check(...t.then, t.id)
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
console.log(`${Object.keys(subjects).length} things to look at and ${talks.length} talks. ${quoted} quotations from Shakespeare and ${borrowed} from other books match their sources. ${files} recordings, ${Math.round(bytes / 1e6)} MB. ${heard.length} talks can be heard.`)
