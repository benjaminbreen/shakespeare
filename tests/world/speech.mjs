// The people of the game use words that were in print by about 1605. The rules
// and the way to look a word up are in src/audio/Speech.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { english } from '../../scripts/speech/words.mjs'
import { calls } from '../../src/audio/calls.js'

const known = new Set(readFileSync(new URL('./speech-words.txt', import.meta.url), 'utf8').split(/\s+/))
const modern = /\b(it’s|(do|ca|wo|is|did|does|was|were|have|has|had|are|could|would|should|must)n’t|(I|you|we|they)’(ve|re|m|d)|(he|she)’d)\b/i
const lines = english(['', 'talks'])
const strange = new Map()
for (const line of lines) {
  // The oldest street cries were recorded before this rule.
  if (!Object.hasOwn(calls, line)) assert(!modern.test(line), 'a modern contraction: ' + line)
  for (const sentence of line.split(/[.?!:;…]+/)) for (const [i, w] of (sentence.match(/[\p{L}’'-]+/gu) || []).entries()) {
    const word = w.replace(/^[’'-]+|[’'-]+$/g, '')
    // A capital inside a sentence is a name.
    if (word && !(i && /^\p{Lu}/u.test(word)) && !known.has(word.toLowerCase())) strange.set(word, line)
  }
}
if (strange.size) {
  console.error('Words to look up (src/audio/Speech.md):\n' + [...strange].map(([w, l]) => '  ' + w + ' | ' + l).join('\n'))
  process.exit(1)
}
console.log('speech:', lines.length, 'lines,', known.size, 'words')
