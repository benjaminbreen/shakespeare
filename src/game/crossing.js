// Crossing the Thames by wherry, between Paul's Wharf and Bankside.
//
// Both shores stand in one set of numbers (src/world/thames.js), so the
// wherry rows the whole way in plain sight and nothing is hidden. The boat
// and its courses belong to Bankside (src/places/bankside.js). While Will
// is aboard Bankside's rules apply to him, whichever shore he left:
//
//   going south   he steps into the boat at the foot of Paul's Wharf
//                 stairs, Bankside takes him, and the City is kept as it
//                 stands and drawn from the water
//   going north   the boat rows out from Bankside's west stairs, and at
//                 Paul's Wharf the City takes him back
//
// The ride takes its time from the clock like any other walking, so no
// time is added for it. No fare is charged: the fare of 1593 is not
// established (src/south/Route.md).
import { G } from './session.js'
import { visit, toBank } from './travel.js'
import { say } from './panels.js'
import { board } from '../places/bankside.js'

// Is Will on the water between the two shores.
export const crossingNow = () => !!G.ride && G.ride.kind !== 'along'

// At Paul's Wharf: Will steps into the wherry for Bankside ('bank'), or
// out of it onto the landing ('city').
export function cross(to) {
  if (to === 'bank') {
    if (G.ride) return
    toBank()
    board('in')
  } else {
    visit('city', 'stairs')
    say('Paul’s Wharf')
  }
}
