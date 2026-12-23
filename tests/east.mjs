// Steer by turning the camera and holding the forward key. After the
// initial view in the alley there are no warps, menu choices or clicks.
import { b, page, errors, start, move, state, step } from './house-browser.mjs'
import assert from 'node:assert/strict'

async function go(walk, axis, end, yaw) {
  const q = await page.evaluate(([walk, axis, end, yaw]) => {
    if (yaw != null) playtest.set({ yaw })

    let q = debugGame(), peak = 0, crossing = 0
    // Someone or something may stand in the way. Then he goes round, first on
    // one side and then on the other.
    const straight = q.yaw
    let last = q.p[axis], held = 0, round = 0, side = 1
    for (let i = 0; i < 840; i++) {
      const dir = Math.sign(axis === 0 ? Math.sin(q.yaw) : -Math.cos(q.yaw))
      if (q.walk === walk && (end - q.p[axis]) * dir < .085) break
      const previous = q.walk, t = performance.now()
      step()
      const elapsed = performance.now()-t
      peak = Math.max(peak,elapsed)
      q = debugGame()
      if (q.walk !== previous) crossing = elapsed
      if (round) {
        if (--round === 0) playtest.set({ yaw: straight })
      } else if ((held = Math.abs(q.p[axis] - last) < .01 && q.walk === previous ? held + 1 : 0) > 40) {
        playtest.set({ yaw: straight + .8 * (side = -side) })
        round = 34
        held = 0
      }
      last = q.p[axis]
    }
    if (round) playtest.set({ yaw: straight })
    step(1,true)
    return { walk:q.walk, p:q.p, yaw:q.yaw, peak, crossing, first:q.first, mode:q.mode }
  },[walk,axis,end,yaw])
  console.log(walk, end, q.walk, q.p.map(n=>+n.toFixed(2)), q.yaw.toFixed(2), 'peak', Math.round(q.peak), 'crossing',Math.round(q.crossing))
  assert(!q.mode)
  assert.equal(q.walk,walk)
  assert(Math.abs(end-q.p[axis])<.25)
  assert.deepEqual(errors,[])
  return q
}
const turn = Math.PI/2
try {
  // Each walk holds a key along a fixed heading, so the view must not turn as
  // he goes.
  await page.addInitScript(() => localStorage.setItem('shakespeare-settings-1', JSON.stringify({ 'camera.style': 'behind' })))
  await start('place=city&room=west')
  await move(19.9,29.3,Math.PI,.06,0,false)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await go('city',2,69.8)
  await go('city',0,0,-turn)
  await go('city',2,136,Math.PI)
  await go('city',0,38,turn)
  const before = await state()
  const through = await go('helen',2,35)
  assert(Math.abs(through.p[0]+62)<1 && Math.abs(through.yaw)<.005)
  assert.equal(through.first,false)
  await go('helen',2,-37)
  await go('edge',2,18)
  await go('edge',2,-47,-.035)
  await go('hamlet',2,13,0)
  await go('hamlet',2,1,-.27)
  await go('hamlet',2,-14,0)
  await go('hamlet',2,-29,.47)
  await go('hamlet',2,-46,0)
  await go('village',2,15)
  await page.evaluate(()=>playtest.set({first:true}))
  await go('village',2,45,Math.PI)
  await go('hamlet',2,-29)
  await go('hamlet',2,-14,Math.PI+.47)
  await go('hamlet',2,1,Math.PI)
  await go('hamlet',2,13,Math.PI-.27)
  await go('hamlet',2,45,Math.PI)
  await go('edge',2,-47)
  await go('edge',2,18,Math.PI-.035)
  await go('edge',2,46,Math.PI)
  await go('helen',2,34)
  await go('city',0,29)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await step(9)
  const after = await state()
  assert.equal(after.first,true)
  assert.equal(before.city.stage,after.city.stage)
  assert.equal(before.seed,after.seed)
  assert.equal(before.period,after.period)
  assert.deepEqual(errors,[])
} finally {await b.close()}
