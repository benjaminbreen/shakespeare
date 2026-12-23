// Walk the centre lines with real plot walls, stands, carts and gates.
// The optional --views also captures the bridge from each end.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ out: 'review/bridge', size: [920,560], hmr: false })
try {
  await game.open('city')
  const blocked = await game.page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    const failures = []
    const route = (...points) => {
      for (let i = 1; i < points.length; i++) {
        const [x,z] = points[i-1], [X,Z] = points[i]
        const n = Math.ceil(5 * Math.hypot(X - x,Z - z))
        for(let j=0;j<=n;j++){
          const u=x+(X-x)*j/n, v=z+(Z-z)*j/n
          if (!G.place.free(u,v,.29)) {
            failures.push({x:u,z:v,from:points[i-1],to:points[i]})
            break
          }
        }
      }
    }
    route([-307,-5],[-164.5,-5],[-164.5,-177],[-162.4,-177],[-162.4,-194],[-164.5,-194])
    route([-237.5,20],[-237.5,-172],[-240,-172],[-240,-180],[-237.5,-180],[-237.5,-194])
    for(const z of [-117,-62,20]) route([-237.5,z],[-164.5,z])
    for(const z of [-117,-31]) route([-266,z],[-237.5,z])
    route([-256.6,-117],[-256.6,-5])
    route([-164.5,-5],[-95.5,-5],[-95.5,136],[-15,136],[35,136])
    route([-95.5,69.7],[1,69.7])
    for (const q of G.place.entries.lots) {
      if(q.x > -33 || q.z < -171.8) continue
      const [x,z] = q.at(q.doorX, 0.77)
      if(!G.place.free(x,z,.29)) failures.push({x,z,door:q.id})
    }
    return failures
  })
  console.log('Blocked sections',blocked)
  if (process.argv.includes('--views')) {
    for (const [name,x,z,a,p] of [
      ['stocks',-64,69.7,90,.04],
      ['market',-95.5,42,180,.04],
      ['grass',-38,136,90,.04],
      ['bridge',-257,-5,-90,0.04],
      ['quay',-257,-47,-121,0.015],
      ['nonsuch',-291,-5,-90,-0.07],
      ['fish',-238,-5,90,0.04],
      ['eastcheap',-164,-5,0,0.04],
      ['queenhithe',-256,-117,90,0.04],
    ]) {
      await game.at(x,z,a,p)
      await game.steps(12)
      await game.shot(name)
    }
  }
  // He runs for half a minute on one heading, so the view must not turn when
  // somebody on the bridge brushes against him.
  await game.setting({ 'camera.style': 'behind' })
  await game.at(-255,-5,-90)
  for (let t = 0; t < 8; t++) {
    await game.hold(['Shift','w'],4)
    const {walk, p, swimming} = await game.state()
    console.log(walk, p.map(n=>n.toFixed(2)).join(' '))
    assert.equal(swimming,false)
    if (p[0] < -359) break
  }
  const finish = await game.state()
  assert.equal(finish.walk,'bank')
  assert(finish.p[0] < -358, 'reached Southwark')
  if (process.argv.includes('--views')) {
    await game.at(-366,-5,90,-0.02)
    await game.shot('gate')
  }
  assert.deepEqual(blocked,[])
  assert.deepEqual(game.errors,[])
} finally {
  await game.close()
}
