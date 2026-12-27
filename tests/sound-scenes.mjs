// Listen from beside James, then hear Ruth's missing treble at court.
// The browser loads the portable file and the simulation runs at 25 fps.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { ledgerIn } from './writing/stored.mjs'
import { mkdirSync } from 'node:fs'
import { paulsHead } from '../src/south/plan.js'
import { toWorld } from '../src/world/thames.js'

const browser = await chromium.launch({
  channel: 'chromium', args: ['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-audio-output'],
})
const errors = []
async function enter(place) {
  const p = await browser.newPage()
  p.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  p.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await p.addInitScript(() => {
    const audio = new OfflineAudioContext(2, 27 * 32000, 32000)
    let frame = 0, queue = []
    window.offline = audio
    Object.defineProperty(audio, 'currentTime', { get: () => frame / 25 })
    audio.resume = async () => {}
    window.AudioContext = class { constructor() { return audio } }
    window.requestAnimationFrame = f => queue.push(f)
    window.step = count => {
      for (let i = 0; i < count; i++) {
        window.skipDrawing = ++frame > 3
        const listeners = queue
        queue = []
        for (const f of listeners) f(2000 + frame * 40)
      }
    }
  })
  await p.goto(pathToFileURL('release/Shakespeare in Trouble.html').href + '?check&set=interface.voices=true&place=' + place)
  await p.evaluate(() => step(3))
  await p.keyboard.press('m')
  await p.waitForFunction(() => soundCheck().samples.length === 5, null, { polling: 100 })
  return p
}
async function record(p, file) {
  const bytes = await p.evaluate(async () => {
    const buffer = await offline.startRendering()
    const a = new Int16Array(buffer.length * 2)
    let peak = 0
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      for (let i = 0; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]))
        a[2*i+ch] = data[i]*32767
      }
    }
    const u = new Uint8Array(a.buffer)
    let chunk = ''
    for (let i = 0; i < u.length; i += 24000) chunk += btoa(String.fromCharCode(...u.subarray(i,i+24000)))
    return { peak, chunk }
  })
  assert(bytes.peak > .04 && bytes.peak < 1, String(bytes.peak))
  mkdirSync('review', {recursive:true})
  const result = spawnSync('ffmpeg', ['-v','error','-y','-f','s16le','-ar','32000','-ac','2','-i','pipe:0',
    '-af','afade=t=out:st=26:d=1','-b:a','160k','review/'+file+'.mp3'], {input:Buffer.from(bytes.chunk, 'base64')})
  assert.equal(result.status, 0)
  console.log(file, 'peak', bytes.peak)
}
try {
  const p = await enter('city')
  const events = await p.evaluate(() => {
    inspectView(.61, 10.18, -.44, .05, true)
    step(200)
    window.offered = gameIdeas.state().target
    gameIdeas.press()
    step(472)
    return soundCheck().events
  })
  assert.equal(await p.evaluate(() => offered), 'tune-pawn')
  console.log(events.filter(e => ['voice','tune','warning','purse'].includes(e.event)))
  assert.deepEqual(events.filter(e => e.event === 'tune').map(e => e.style), ['ned','rose','reckoning'])
  const lines = events.filter(e => e.event === 'voice' && e.time >= 1.1).map(e => e.line)
  assert.deepEqual(lines.slice(0, 5).map(e => e.split(' ')[0]), ['A', 'His', '…his', 'Have', 'My'])
  // What is said after the theft depends on who is standing by.
  assert(lines.length > 5, 'Nobody has a word to say about the theft')
  assert(events.some(e => e.event === 'warning'))
  assert(events.some(e => e.event === 'purse'))
  assert.equal((await ledgerIn(p)).book.filter(e => e.id === 'tune-pawn').length, 1)
  await record(p,'The Cheapside singers')
  await p.close()
  const court = await enter('windsor')
  const offer = await court.evaluate(() => {
    playtest.set({minutes: 19 * 60 + 6})
    step(4)
    const ruth = debugGame().house.court.people.find(m => m.name === 'Ruth Saye')
    const [x,y,z] = ruth.position
    for (const [dx,dz] of [[0,.83],[0,-.83],[.83,0],[-.83,0]]) {
      inspectView(x+dx,z+dz,Math.atan2(-dx,dz),0,true,y)
      step(4)
      if (document.querySelector('#use').dataset.s === 'Talk to Ruth Saye') break
    }
    step(115)
    return document.querySelector('#use').dataset.s
  })
  assert.equal(offer, 'Talk to Ruth Saye')
  await court.keyboard.press('e')
  const courtEvents = await court.evaluate(() => {
    step(115)
    const cue = [...document.querySelectorAll('#panel .choose')].find(el => el.textContent.includes('fourth part'))
    cue.click()
    step(445)
    return soundCheck().events
  })
  assert(courtEvents.some(e => e.style === 'trio'))
  assert(courtEvents.some(e => e.style === 'quartet'))
  assert((await ledgerIn(court)).book.some(e => e.id === 'tune-fourth'))
  await record(court,'Ruth Saye')
  await court.close()
  const tavern = await enter('city')
  const playing = await tavern.evaluate(({x,z}) => {
    inspectView(x, z+8, 0, 0, true)
    step(79)
    const id = soundCheck().performing
    gameIdeas.sense.list.find(q => q.key === 'tune-carman').part.start()
    inspectView(x, z-1, 0, 0, true)
    step(2)
    return [id, soundCheck().performing]
  }, paulsHead)
  assert.deepEqual(playing, ['carman', undefined])
  assert((await ledgerIn(tavern)).book.some(e => e.id === 'tune-carman'))
  await tavern.close()
  const inn = await enter('bank')
  await inn.keyboard.press('m')
  await inn.evaluate(([x,z]) => { inspectView(x,z,0,0,true); step(80); gameIdeas.sense.list.find(q => q.key === 'tune-ordinary').part.start() }, toWorld(-8, 12))
  assert(await inn.evaluate(() => soundCheck().muted && !soundCheck().performing))
  assert((await ledgerIn(inn)).book.some(e => e.id === 'tune-ordinary'))
  console.log('Paul’s Head releases the air at the door. The Crow teaches its dance while muted.')
  await inn.keyboard.press('m')
  await inn.evaluate(([x,z]) => { inspectView(x,z,-Math.PI/2,0,true); step(5) }, toWorld(0, -4.4))
  await inn.keyboard.press('e')
  const boat = await inn.evaluate(() => {
    const ride = [...document.querySelectorAll('#panel .choose')].find(el => el.textContent.includes('East along the bank'))
    if (!ride) return document.querySelector('#use').dataset.s
    ride.click()
    step(89)
    window.offered = gameIdeas.state().target
    gameIdeas.press()
    return soundCheck().performing
  })
  assert.equal(boat, 'penny')
  assert.equal(await inn.evaluate(() => offered), 'tune-penny')
  assert.deepEqual(await inn.evaluate(() => soundCheck().events.filter(e => e.event === 'tune').map(e => e.id)), ['penny'])
  assert((await ledgerIn(inn)).book.some(e => e.id === 'tune-penny'))
  console.log('The waterman whistles on the wherry and Will keeps the air.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
