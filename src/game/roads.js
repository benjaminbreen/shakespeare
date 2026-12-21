// Prepare the next street while Will is still on the approach. A waiting
// street has either an unfinished builder or a complete, playable place.
import { prune } from '../things/labels.js'
import { prepareSettlement } from '../places/settlements.js'

export function roads(scene, finish) {
  const waiting = new Map()
  function release(row) {
    if (row.job) {
      row.job.return()
      row.cleanup.cancel?.()
      row.cleanup.root?.removeFromParent()
    } else {
      row.city?.dispose()
      row.place.dispose()
    }
    prune()
  }

  function rest(d) {
    d.root.visible = false
    d.root.rotation.y = 0
    d.root.position.set(0, 0, 0)
    d.seam.set(0, 0, -1)
    for (const gate of d.gates) {
      gate.group.visible = true
      if (gate.prospect) gate.prospect.visible = true
    }
  }

  // Both scenes use the same origin and bearing at the threshold. Only
  // one bridge or arch is drawn. Each side supplies its own ground.
  function preview(gate, d, p, t) {
    if (!d.root.visible) {
      const c = Math.round(Math.cos(gate.angle)), s = Math.round(Math.sin(gate.angle))
      d.root.rotation.y = -gate.angle
      d.root.position.set(gate.x - c*gate.X + s*gate.Z, 0, gate.z - s*gate.X - c*gate.Z)
      const reverse = d.gates.find(q => q.id === gate.id)
      d.seam.set(...reverse.plane)
      reverse.group.visible = false
      d.root.visible = true
    }
    if (gate.prospect) gate.prospect.visible = false
    const [x, z] = gate.point(p.x, p.z)
    const eye = { x, z }
    d.stream?.update(eye)
    d.update(t, eye)
  }

  function* load(id, seed, cleanup) {
    const district = yield* prepareSettlement(id, seed, cleanup)
    cleanup.cancel = district.dispose
    yield
    const ready = yield* finish(district)
    // What stands round the far side of the gate, so that stepping through
    // does not build it all in one frame.
    const way = district.gates.find(q => q.id === cleanup.entry)
    if (way && district.stream?.arrive) {
      yield
      yield* district.stream.arrive({ x: way.x, z: way.z })
    }
    return { district, ...ready }
  }
  function approach(gate, seed, urgent, range) {
    let row = waiting.get(gate.next)
    if (!row) {
      // Labels belong to their district throughout construction. Keep
      // them attached while other streets remove their old room labels.
      const cleanup = {
        entry: gate.id,
        attach(root) {
          this.root = root
          root.visible = false
          scene.add(root)
        },
      }
      row = { job: load(gate.next, seed, cleanup), cleanup }
      waiting.set(gate.next, row)
    }
    if (!row.job) return row
    // A few milliseconds a frame, more as the gate gets near: the City is a
    // second's work, and whatever is left at the gate is one long frame.
    const stop = performance.now() + (range < 20 ? 8 : range < 40 ? 5 : 3)
    do {
      const step = row.job.next()
      if (step.done) {
        waiting.set(gate.next, step.value)
        return step.value
      }
    } while (urgent || performance.now() < stop)
  }

  return {
    step(g, take) {
      if (!g.district?.gates.length || g.ride || g.mode || g.composition) return
      const { p, district, city, place } = g
      let view = null, nearest = Infinity
      district.seam.set(0, 0, -1)
      for (const gate of district.gates) {
        if (gate.prospect) gate.prospect.visible = true
        const d = gate.forward(p.x, p.z)
        const side = Math.abs(gate.across(p.x, p.z))
        const range = Math.hypot(d, side)
        nearest = Math.min(nearest, range)
        const reach = gate.lane ? 37 : district.id === 'city' ? 90 : gate.next === 'city' ? 69 : 49
        if (range > reach) continue
        if (d > 5 || (side > 24 && district.id !== 'city') || (gate.lane && side>12)) continue
        const row = approach(gate, g.seed, d > -.5 && side < 5, range)
        if (!row || range > (gate.lane ? 23 : district.id === 'city' ? 55 : gate.rural ? 44 : 37) || side > 17) continue
        view = row
        district.seam.set(...gate.plane)
        preview(gate, row.district, p, g.t)

        // A short overlap prevents flicker when reversing in the arch.
        // Finish any jump before changing the character controller.
        const actor = g.walker
        if (d < .24 || side > (gate.lane ? 1.75 : 4.65) || actor.motion.air || actor.motion.grip) continue
        if (gate.forward(p.x + actor.vx, p.z + actor.vz) <= d) continue
        waiting.delete(gate.next)
        rest(row.district)
        take(row, gate)
        waiting.set(district.id, { district, city, place })
        rest(district)
        const reverse = row.district.gates.find(q => q.id === gate.id)
        row.district.seam.set(...reverse.plane)
        preview(reverse, district, g.p, g.t)
        return
      }
      // Keep the previous street for an immediate turn back. Release
      // places farther away once clear of the gate, one per frame.
      let released = false
      for (const [id, row] of waiting) {
        if (row === view) continue
        if (row.district?.root.visible) rest(row.district)
        if (!released && nearest > 9 && !district.gates.some(q => q.next === id)) {
          waiting.delete(id)
          release(row)
          released = true
        }
      }
    },
    clear() {
      for (const row of waiting.values()) release(row)
      waiting.clear()
    },
  }
}
