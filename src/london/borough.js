// Southwark, from the bridge to St George’s and the former abbey at Bermondsey.
// See Sources.md. Draw in the existing quay frame and publish atlas points.
import { toWorld } from '../world/thames.js'

const street = (name, width, points) => ({
  name, width, points: points.map(([x, z]) => toWorld(x, z)),
})

export const borough = [
  // Norden, 1593, shows the waterside tower of St Olave and keys Battle
  // Bridge (21) before the turn for Bermondsey Street (22). Stow calls
  // today's Tooley Street St Olave’s Street. Keep the existing western
  // name searchable on the map at the bridge foot.
  street('St Olave’s Street', 6.4, [
    [187,12], [190,12], [197,17], [206,20], [228,22], [238,22.5], [256,27],
    [266,32], [284,42], [295,51], [308,61], [321,69],
  ]),
  street('Horsleydown', 5.1, [
    [321,69], [337,75], [356,80], [376,88], [398,98], [418,104],
  ]),
  street('St Olave’s churchyard', 2.8, [[197,17], [197,10], [196,3]]),
  street('Bridge House yard', 3.8, [[228,22], [228,12], [230,5], [238,3]]),
  street('The quay', 2.7, [[256,27], [259,19], [259,8], [262,3]]),
  street('Battle stairs', 2.7, [[295,51], [299,40], [307,24], [310,17], [309,4]]),
  street('Horsleydown', 2.8, [[376,88], [381,73], [391,55], [397,37], [401,23], [401,5]]),

  // A short walk through the hospital precinct from the carriers’ stable.
  // The turn from St Olave’s into the Maze faces the former Battle property.
  street('Hospital yard', 3.6, [[181,78], [190,78], [205,80], [216,83], [231,89], [249,96]]),
  street('The Maze', 3.9, [[266,32], [258,48], [255,65], [254,77], [249,96], [251,106]]),
  street('Lewes yard', 2.9, [[206,20], [204,31], [201,48], [197,64], [198,71], [205,80]]),
  street('Flower de Luce', 3.1, [[284,42], [278,54], [279,68]]),

  // Long Southwark is the northern part of what became Borough High Street.
  // The inns occupy separate plots running back from its eastern side.
  street('Long Southwark', 8, [
    [150.7,118], [151,122], [148,134], [138,151], [128,166], [118,179],
    [110,187], [99,198], [85,211], [72,219], [58,231], [49,242],
  ]),
  street('White Hart Yard', 3.4, [[148,134], [160,135], [170,137], [184,138]]),
  street('George Yard', 3.9, [[138,151], [150,151], [163,154], [174,156]]),
  street('Tabard Yard', 4.2, [[128,166], [140,168], [145,171], [155,175], [166,175]]),
  street('Queen’s Head Yard', 3, [[118,179], [128,183], [140,188], [152,190]]),
  // Three galleried inn yards behind their gates, kept open for the
  // galleries and stables (london/grounds/inns.js).
  street('White Hart Yard', 12, [[160,135], [184,138]]),
  street('George Yard', 12, [[150,151], [174,156]]),
  street('Tabard Yard', 12, [[140,168], [166,175]]),
  street('Spur Yard', 2.7, [[110,187], [116,194], [132,201]]),
  street('Marshalsea yard', 3.5, [[99,198], [108,208], [118,214]]),
  street('King’s Bench yard', 3, [[85,211], [94,214], [102,220]]),
  street('St George’s churchyard', 2.6, [[72,219], [85,220], [97,223], [100,232], [96,241]]),
  street('Blackman Street', 6.8, [[49,242], [41,253], [34,267], [20,287], [11,303], [8,313]]),
  street('Suffolk Lane', 3.8, [[58,231], [45,225], [38,219], [28,213], [15,209], [4,205]]),

  // The return route beyond the southern edge of Norden’s plate. Kent
  // Street branches from Long Lane. Keep the open ground between the
  // three main roads, with no later cross streets across the marsh.
  street('Long Lane', 4.6, [
    [49,242], [66,242], [96,241], [104,237], [127,238], [155,243],
    [179,251], [204,257], [237,267], [255,273], [292,285], [314,289],
    [339,293], [370,302],
  ]),
  street('Kent Street', 5.9, [[104,237], [113,250], [130,264], [144,281], [165,301], [174,312]]),
  street('Bermondsey Street', 5.7, [
    [321,69], [315,83], [314,96], [317,118], [324,139], [328,159], [334,182],
    [337,199], [346,221], [353,246], [359,269], [365,284], [370,302],
  ]),
  street('Bermondsey manor', 3.9, [[370,302], [382,305], [394,304]]),
  street('St Mary Magdalen churchyard', 2.7, [[365,284], [376,281], [381,277]]),

  // Field paths and individual gate positions are conjectural.
  street('The gardens', 2.2, [[74,118], [74,122], [76,141], [72,157], [66,172], [75,182], [99,198]]),
  street('The gardens', 1.9, [[66,172], [53,183], [45,196], [38,219]]),
  street('St George’s Fields', 2.3, [
    [-76,119], [-76,122], [-72,142], [-71,157], [-61,179], [-43,189], [-17,198], [4,205],
  ]),
  street('St George’s Fields', 1.8, [[-43,189], [-39,216], [-28,234], [-13,248], [7,257], [34,267]]),
]

function building(name, kind, east, inland, angle = Math.PI) {
  const [x, z] = toWorld(east, inland)
  const [width, depth] = kind === 'hall' ? [16,10] : [11,22]
  return { name, kind, x, z, width, depth, angle }
}

export const boroughBuildings = [
  building('St Olave’s', 'church:olaveS', 214, 8),
  building('Bridge House', 'hall', 242, 12, -1.52),
  building('St Thomas’s Hospital', 'hall', 219, 72, -1.3),
  building('The Flower de Luce', 'hall', 280, 78, 1.6),
  building('The White Hart', 'hall', 194, 138, 3.08),
  building('The George', 'hall', 184, 156, 3.1),
  building('The Tabard', 'hall', 176, 175),
  building('The Marshalsea', 'hall', 127, 219, 2.65),
  building('St George the Martyr', 'church:george', 84, 231, 3.11),
  building('St Mary Magdalen', 'church:magdalen', 397, 277, 3.08),
  building('Bermondsey manor', 'hall', 404, 304),
]

// Look along each road or towards a west door, with the arrival on a
// walkable section of the line. Yaw is already in atlas coordinates.
const stop = (key, name, east, inland, yaw, kind = 'street', pitch = .03) =>
  [key, name, [...toWorld(east, inland), yaw, pitch], kind]
export const boroughStops = [
  stop('olave', 'St Olave’s', 197, 17, 2.7, 'church', -.12),
  stop('hospital', 'St Thomas’s Hospital', 216, 83, 1.83, 'palace'),
  stop('battle', 'Battle Bridge', 295, 51, -2.53, 'bridge'),
  stop('bermondsey', 'Bermondsey Street', 314, 96, -1.76),
  stop('tabard', 'The Tabard', 155, 175, Math.PI, 'inn'),
  stop('georgeChurch', 'St George the Martyr', 58, 231, Math.PI, 'church', -.15),
  stop('longLane', 'Long Lane', 179, 251, -2.88),
  stop('magdalen', 'St Mary Magdalen', 376, 281, 2.95, 'church', -.12),
]
