import assert from 'node:assert/strict'
import { advantage, rareAppeal } from '../../src/writing/advantages.js'
import { blankScene, initial, packText, readLedger } from '../../src/writing/ledger.js'

const state = initial()
const play = state.plays[0]
const scene = play.acts[0].scenes[0]
const actors = [
  { name: 'Hal', skill: 'Physical comedy' },
  { name: 'Anne', skill: 'Courtly verse' },
]
function add(id, kind, tags = []) {
  const entry = { id, kind, title: id, text: id, tags, rarity: 'rare' }
  state.book.push(entry)
  return entry
}
function credit(entry, field, value, sceneId) {
  play.sources.push({
    id: entry.id,
    title: entry.title,
    field,
    value,
    sceneId,
    engine: 'Offline',
    source: 'Rehearsal test',
  })
}
const check = () => rareAppeal(state.book, play, scene, actors)
const movement = add('sword', 'gesture')
const packet = add('petrarch', 'packet')
const rumour = add('whisper', 'voice', ['secret'])
const parrot = add('parrot', 'observation', ['comedy', 'parrot', 'voice'])
const verse = add('translation-marco', 'voice', ['Italian'])
const court = add('confession', 'voice', ['secret', 'court'])
const death = add('chest', 'text', ['tragedy'])
const ordinary = state.book[0]

assert.equal(advantage(ordinary), '')
assert.equal(advantage(packet), '')
assert.match(advantage(movement), /physical/)
assert.match(advantage(court), /offence/)
assert.match(advantage(verse), /verse/)
assert.match(advantage(death), /tragic/)
assert.notEqual(advantage(parrot), advantage(rumour))
assert.equal(check().bonus, 0, 'Keeping an entry alone cannot improve a forecast')
const cue = scene.lines[2]
credit(ordinary, 'Direction', cue.text)
credit(packet, 'Direction', cue.text)
credit(movement, 'Speech', cue.text)
credit(movement, 'Direction', 'A deleted direction.')
assert.equal(check().bonus, 0, 'Only a living rare source in the right field counts')
play.sources = []
credit(movement, 'Direction', cue.text, scene.id)
assert.equal(check().bonus, 5)
cue.speaker = 1
assert.equal(check().bonus, 4, 'The chosen player must perform the gesture')
cue.speaker = 0
play.genre = 'Tragedy'
assert.equal(check().bonus, 4)
cue.text += ' Extra words.'
assert.equal(check().bonus, 0, 'A replaced cue cannot keep the old bonus')
cue.text = play.sources[0].value
play.genre = 'Comedy'
credit(movement, 'Direction', cue.text, scene.id)
assert.equal(check().bonus, 5, 'Repeating the same credit is not a second use')
credit(movement, 'Title', play.title)
assert.equal(check().bonus, 6)
credit(movement, 'Setting', play.setting)
assert.equal(check().bonus, 6, 'A third use adds no points')
assert.equal(check().items[0].uses, 3)

const second = blankScene()
second.lines = [{ ...cue }]
play.acts[1].scenes.push(second)
assert.equal(
  rareAppeal(state.book, play, second, actors).bonus,
  2,
  'Shared premise applies, identical cue in another scene does not',
)
credit(rumour, 'Act II', (play.acts[1].text = 'A whispered word.'))
assert.equal(check().bonus, 6, 'Another act has its own sources')
assert.equal(rareAppeal(state.book, play, second, actors).bonus, 3)
play.sources = []
credit(court, 'Motive', scene.roles[0].motive)
assert.equal(check().risk, 1)
assert.equal(check().bonus, 2)
play.genre = 'History'
assert.equal(check().bonus, 3)
play.genre = 'Comedy'
credit(verse, 'Speech', scene.lines[1].text, scene.id)
credit(parrot, 'Speech', scene.lines[0].text, scene.id)
credit(rumour, 'Predicament', play.conflict)
assert.equal(check().total, 17)
assert.equal(check().bonus, 11, 'Rare contributions cap at 12 before risk')
assert.equal(check().items.length, 4)
const saved = readLedger(packText(state))
const current = saved.plays[0]
assert.deepEqual(rareAppeal(saved.book, current, current.acts[0].scenes[0], actors), check())
console.log(
  'Rare forecasts, personal skill, scene boundaries, removed text, diminishing returns and court risk passed.',
)
