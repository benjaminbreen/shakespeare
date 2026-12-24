// What happens in the street that others may notice. One layer says what
// happened; any other may answer, so a spilled basket can bring pigs, boys
// and a scolding without those modules knowing each other.
//
// An event is plain data in the axes of the place's sim:
//
//   { kind, x, z, t, r?, by?, ... }
//
//   kind  'noise'  a crash, bark or shout        loud: 0 to 1
//         'spill'  food on the ground            food: 'apples', 'offal', 'grain', …; until: time it is gone
//         'ball'   a ball or bowl in play        vx, vz
//         'kick'   a foot put to a ball          vx, vz: the way it is sent. Whoever
//                                                keeps the ball moves it and says so
//                                                with a 'ball' event
//         'chase'  a hue and cry                 target: who or what is pursued
//         'fight'  dogs, or people, at odds
//         'fall'   somebody knocked down
//         'break'  a door forced
//         'struck' a loose thing hit with a club or a pike   body: the thing
//         'drop'   a beast lets something go: y, items (town/drop-shapes.js),
//                  size, vx, vz. The town drops it and sets `piece`, the
//                  first thing dropped, on the event
//   t     the sim clock when it happened
//   r     how far it carries, in metres (default 12)
//   by    who or what caused it, if known ('will', a person, an animal)
//
// Add a kind here before using it. Listeners must be cheap and must not
// emit from inside a listener.
const listeners = new Set()

export const stir = {
  on(listen) {
    listeners.add(listen)
    return () => listeners.delete(listen)
  },
  emit(event) {
    for (const listen of listeners) listen(event)
  },
}
