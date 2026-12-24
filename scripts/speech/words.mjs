// The English lines of the game, for corpus.py and tests/world/speech.mjs.
//
//   node scripts/speech/words.mjs OUT.json [file or folder…] [talks] [thoughts]
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { gather } from '../audio/lines.mjs'
import { talks } from '../../src/ideas/talks.js'
import { subjects } from '../../src/ideas/looks.js'

export function english(want = ['', 'talks', 'thoughts']) {
  const all = new Set()
  for (const l of gather().lines) if (l.lang === 'en' && want.some((w) => l.source.startsWith(w))) all.add(l.text)
  if (want.includes('talks')) for (const t of talks) if (!t.lang) for (const [, line] of t.lines) all.add(line)
  if (want.includes('thoughts')) for (const s of Object.values(subjects)) {
    for (const t of s.first) all.add(t)
    for (const k of s.looks) for (const t of [k.see, ...k.like.flat()]) if (t) all.add(t)
  }
  return [...all]
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [out, ...want] = process.argv.slice(2)
  const lines = english(want.length ? want : undefined)
  writeFileSync(out, JSON.stringify(lines))
  console.log(lines.length + ' lines')
}
