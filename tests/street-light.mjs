// The far shadow and the light that has touched something (world/radiance.js),
// read back from the card on Cheapside and in the open at Smithfield.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, out: 'review/street-light' })
const { page } = game
const read = (f, arg) => page.evaluate(f, arg)
const land = (x, z) => read(([x, z]) => window.airCheck.land(x, z), [x, z])
const cell = (x, y, z) => read(([x, y, z]) => window.airCheck.cell(x, y, z), [x, y, z])
// Frames until the light has had nothing to do for four seconds. Houses go
// on being built for some seconds after Will arrives.
const settle = () =>
  read(() => {
    window.skipDrawing = false
    let n = 0, rest = 0
    while (n < 2400 && rest < 240) {
      window.advance()
      n++
      rest = window.airCheck.idle ? rest + 1 : 0
    }
    return n
  })
try {
  await game.open('city')
  await game.time('morning')
  await game.weather('clear')
  await game.at(0, 20, 0)
  await game.seconds(3)
  assert.ok((await settle()) < 2400, 'the light never settled')

  // The whole street is open, and houses stand along both sides of it.
  for (let z = 32; z > -36; z -= 4) assert.ok((await land(0, z))[0] < 5, `something stands in the middle of Cheapside at ${z}`)
  for (const x of [-15, 15]) {
    let tall = 0
    for (let z = 32; z > -36; z -= 4) tall += (await land(x, z))[0] > 6
    assert.ok(tall > 11, `${tall} of 17 places along Cheapside have a house at ${x}`)
  }

  // The street sees part of the sky, more of it higher up, from above.
  const low = await cell(0, 2, 20), high = await cell(0, 11, 20)
  assert.ok(low.sky[3] > 0.15 && low.sky[3] < 0.45, 'sky seen from the paving: ' + low.sky[3])
  assert.ok(high.sky[3] > low.sky[3], 'less sky is seen from the eaves than from the paving')
  assert.ok(low.sky[1] > 0.1, 'the sky does not lie overhead')
  // Sunlit walls and paving send back a warm light.
  assert.ok(low.glow[0] > 0.05 && low.glow[0] > low.glow[2] * 1.1, 'light sent back into the street: ' + low.glow)

  // Standing still costs nothing: no view or level is drawn again.
  const busy = await read(() => {
    let n = 0
    for (let i = 0; i < 300; i++) {
      window.advance()
      if (!window.airCheck.idle) n++
    }
    return n
  })
  assert.equal(busy, 0, `the light was reworked on ${busy} of 300 frames with Will standing still`)

  // By night the lanterns warm the air near them.
  await game.time('night')
  await game.seconds(3)
  await settle()
  let warm = 0
  for (let z = 26; z > -10; z -= 3) for (const x of [-6, 6]) {
    const { glow } = await cell(x, 2.5, z)
    if (glow[0] > 0.02 && glow[0] > glow[2] * 1.6) warm++
  }
  assert.ok(warm > 4, `only ${warm} places by the houses are warmed by lanterns`)

  // An open field sees most of the sky.
  await game.time('morning')
  await game.at(225, -322, 300)
  await game.seconds(3)
  await settle()
  const field = await cell(225, 2, -322)
  assert.ok(field.sky[3] > low.sky[3] + 0.08, `Smithfield sees ${field.sky[3]} of the sky and Cheapside ${low.sky[3]}`)
  assert.deepEqual(game.errors, [])
  console.log('street light: houses, sky, returned light and lanterns are right, and it rests when Will does')
} finally {
  await game.close()
}
