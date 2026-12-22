// Write out everything to be spoken, and by whom: script.json, for speak.py,
// and src/audio/spoken.js, which tells the game what has been recorded.
//
//   node scripts/audio/lines.mjs     first, to gather the lines
//   node scripts/audio/script.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cast, voicesFor } from './cast.mjs'
import { keyOf } from '../../src/audio/voice-key.js'
import { subjects } from '../../src/ideas/looks.js'
import { talks } from '../../src/ideas/talks.js'

const here = fileURLToPath(new URL('.', import.meta.url)), root = here + '../../'
const all = new Map()
let first = false
function add(text, voice, how = '', lang = 'english') {
  const id = voice + '/' + keyOf(text)
  const was = all.get(id)
  if (was) {
    if (keyOf(was.text) !== keyOf(text)) throw Error('Two lines have one name: ' + text + ' / ' + was.text)
    return
  }
  all.set(id, { id, voice, text, say: say(text), ...(first && { first }), ...(how && { how }), ...(lang !== 'english' && { lang }) })
}
// How it is written for the speaking program: old spellings opened out and
// quotation marks taken off.
function say(text) {
  return text
    .replace(/[“”"]/g, '')
    .replace(/([a-z]{2,}[^aeiouy\W])[’'](d|t)\b/g, (m, a, b) => (/^(shoul|coul|woul|don|can|won|isn|wasn|didn|doesn|hasn|haven|hadn|aren|weren|couldn|wouldn|shouldn|mustn|needn|ain|shan)$/i.test(a) || b === 't' ? m : a + 'ed'))
    .replace(/\b(ne)[’'](er)\b/gi, 'never')
    .replace(/’/g, "'")
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/…/g, ', ')
    .replace(/^[,\s]+/, '')
    .replace(/\s*,[\s,]*/g, ', ')
    .replace(/([.?!]), /g, '$1 ')
    .replace(/,\s*([.?!])/g, '$1')
    .replace(/,\s*$/, '.')
    .replace(/\s+/g, ' ')
    .trim()
}
const langs = { fr: 'french', es: 'spanish', it: 'italian' }
const loud = (l) => l.how === 'cry' || /street\.shout/.test(l.source)
for (const l of JSON.parse(readFileSync(here + 'lines.json', 'utf8'))) {
  if (l.how === 'reply') continue
  for (const v of voicesFor(l)) add(l.text, v, loud(l) && cast[v].loud ? 'shout' : '', langs[l.lang])
}
// What Will thinks, and what he overhears. These are recorded first.
first = true
for (const s of Object.values(subjects)) {
  s.first.forEach((t) => add(t, 'will'))
  for (const k of s.looks) {
    add(k.see, 'will')
    add(k.line, 'will')
    for (const [, t] of k.like) if (t) add(t, 'will')
  }
}
for (const t of talks) {
  for (const [who, line] of t.lines) add(line, t.who[who], '', langs[t.lang])
  add(t.then[0], 'will')
}
const list = [...all.values()]
writeFileSync(here + 'script.json', JSON.stringify(list, null, 1) + '\n')
// Only what is there. A line that has not been recorded is read, not heard.
const done = list.filter((l) => existsSync(root + 'public/voices/' + l.id + '.mp3'))
const by = {}
for (const l of done) (by[l.voice] ??= []).push(l.id.split('/')[1])
writeFileSync(root + 'src/audio/spoken.js', `// Written by scripts/audio/script.mjs. The lines that have been recorded, by voice.\nexport const spoken = {\n${Object.entries(by).map(([v, k]) => `  ${v}: '${k.join(' ')}',`).join('\n')}\n}\n`)
const words = list.reduce((n, l) => n + l.say.split(' ').length, 0)
console.log(list.length + ' readings, ' + words + ' words, about ' + Math.round(words / 165) + ' minutes; ' + done.length + ' recorded')
const n = {}
for (const l of list) n[l.voice] = (n[l.voice] || 0) + 1
console.log(Object.entries(n).map(([v, c]) => v + ' ' + c).join(', '))
