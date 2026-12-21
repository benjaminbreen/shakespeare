// Horses Will may hire and ride. A layer that keeps saddle horses standing
// adds a stable to this set while its town is up; the game
// (src/game/riding.js) asks the stables for the nearest horse and rides it
// through the handle it gets back. Everything is in the numbers of the
// place's sim, which are the world's on both banks.
//
//   stable.near(x, z, reach)   the nearest horse within reach of its body,
//                              or null: { x, z, a, d, label, hire() }
//   hire()                     a steed, now held for Will:
//
//   steed = {
//     alive                    false once the stable is gone or took it back
//     x, z, a, size            where it stands, its heading and its scale
//     nose, tail, width        its body: metres ahead of and behind x, z,
//                              and half its width
//     ride(x, z, a, v)         move it; its legs step to v
//     seat(out)                fill out.seat, out.feet[2], out.knees[2] and
//                              out.hands[2] (Vector3s): where the rider sits
//     startled                 true while it shies (a dog, a bang)
//     ahead(d, across, people) metres to the nearest cart or beast (or, with
//                              people true, person) within d ahead of the
//                              nose and `across` to either side, or Infinity
//     shy()                    toss the head and snort, as at a fright
//     leave()                  stand here, unattended, to be ridden again
//   }
export const stables = new Set()

// The nearest horse of any stable.
export function nearestHorse(x, z, reach) {
  let best = null
  for (const s of stables) {
    const h = s.near(x, z, reach)
    if (h && (!best || h.d < best.d)) best = h
  }
  return best
}
