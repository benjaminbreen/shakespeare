// Three fictional members of the household. Run without --film for stills.
import { b, page, errors, start, move, state, key, choose } from './house-browser.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const movie = process.argv.includes('--film')
const output =
  movie &&
  spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '30',
      '-i',
      'pipe:0',
      '-an',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-preset',
      'fast',
      '-movflags',
      '+faststart',
      'review/Windsor.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
async function study(id, minutes, wide, detail, length) {
  await page.evaluate((n) => {
    playtest.set({ minutes: n })
    step(3)
  }, minutes)
  const who = (await state()).house.court.people.find((m) => m.id === id)
  const [x, y, z] = who.position
  const angle = id === 'helen' ? 0 : Math.PI / 2
  await move(x + Math.sin(angle), z + Math.cos(angle), -angle, 0.15, y)
  await key('z')
  assert.match((await state()).use, /Watch/)
  await key('e')
  const person = (await state()).house.court.people.find((m) => m.id === id)
  const [X, Y, Z] = person.position
  const from = (u, h, v) => [
    X + u * Math.cos(angle) + v * Math.sin(angle),
    Y + h,
    Z + v * Math.cos(angle) - u * Math.sin(angle),
  ]
  let previous = -1
  const names = new Map([
    [0, 'start'],
    [23, 'draw'],
    [44, 'lift'],
    [68, 'held'],
    [length - 1, 'end'],
  ])
  for (let i = 0; i < length; i++) {
    if (!movie && !names.has(i)) continue
    const f = Math.min(1, i / 72, id === 'helen' ? (length - i) / 49 : 1)
    const k = f * f * (3 - 2 * f)
    const [a, h, d, u, l, v, lens] = wide.map((p, j) => p + (detail[j] - p) * k)
    const frame = await page.evaluate(
      ([eye, aim, fov, n]) => {
        composeView(eye, aim, fov)
        step(n, true)
        return document.getElementById('world').toDataURL('image/jpeg', 0.965).split(',')[1]
      },
      [from(a, h, d), from(u, l, v), lens, i - previous],
    )
    previous = i
    const jpg = Buffer.from(frame, 'base64')
    if (names.has(i)) writeFileSync('review/hand-' + id + '-' + names.get(i) + '.jpg', jpg)
    if (output && !output.stdin.write(jpg)) await once(output.stdin, 'drain')
  }
  console.log(id, length)
  await choose('Look away')
}
try {
  await page.setViewportSize({ width: 1280, height: 720 })
  await start('place=windsor')
  await study(
    'finch',
    570,
    [0.41, 1.36, 1.75, 0.03, 1.27, 0.1, 40],
    [0.026, 1.34, 0.933, 0.036, 1.238, 0.32, 30],
    113,
  )
  await study(
    'kit',
    755,
    [0.12, 1.34, 1.72, 0, 1.177, 0.16, 42],
    [0.178, 1.366, 0.871, 0.02, 1.213, 0.31, 30],
    110,
  )
  await study(
    'helen',
    675,
    [0.47, 1.46, 1.53, 0.05, 1.217, 0.18, 39],
    [0.674, 1.475, 0.89, 0, 1.345, 0.157, 30],
    134,
  )
  assert.deepEqual(errors, [])
} finally {
  if (output) {
    output.stdin.end()
    const [code] = await once(output, 'close')
    assert.equal(code, 0)
  }
  await b.close()
}
