// How high the camera stands over the streets, and the point on the ground
// it is looking down on. The camera sets these each frame (src/game/camera.js).
// The sun's shadows and the haze read them (src/river.js), because from the
// rooftops both must cover the streets round Will and not the air round the lens.
//
// amount is 0 on foot and 1 at the top of the survey.
// flight is true during an aerial fast-travel passage so roof streaming widens
// without building close-up street detail along intermediate blocks.
//
// `beside` is a point near Will while the camera looks down into the room he is
// in, and null otherwise. The lamps nearest it are the ones that are lit.
export const vantage = { amount: 0, x: 0, y: 0, z: 0, flight: false, beside: null }
