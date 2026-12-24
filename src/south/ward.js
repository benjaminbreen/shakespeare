// Bread Street Ward, in City metres. These are routes through the buildings.
// The Agas map and Stow give the connections. See Route.md for the bends.
export const friday = -33.65, bread = 39.8
export const ward = [
  ['Friday Street', 3.8, [
    // The scaffold at the Little Conduit leaves a narrow passage.
    [1,-30],[-3.7,-33.1],[-7.9,-33.1],[-9,friday],[-20,friday],[-39,friday],[-64,-35],
    [-74,-39],[-81,-53],[-82,-82],[-94,-106],[-103,-112],[-115,-127],
    [-123,-137.5],[-144,-137.5],[-164.5,-137.5],
  ]],
  ['Bread Street', 4.4, [
    [0,bread],[-20,bread],[-39,bread],[-50,36],[-58,25],[-63,10],
    [-64,-6],[-72,-16],[-84,-23],[-101,-29],[-108,-52],[-112,-79],
    [-122,-94],[-137,-110],[-144,-117],[-164.5,-117],
  ]],
  ['Watling Street', 3.6, [
    [-62,-66],[-62,-61],[-70,-61],[-70,-45],
    [-74,-39],[-71,-29],[-72,-16],[-71,-9],[-75,18],
    [-76.5,35],[-84,bread],[-95.5,bread],
  ]],
  ['Basing Lane', 3.3, [[-112,-79],[-117,-67],[-124,-62]]],
  ['Bow Lane', 4.2, [[-124,-62],[-141,-60],[-153,-62],[-164.5,-62]]],
]

// How well each is kept up, from 0, all mud, to 1. The householders looked to
// the great streets; the lanes were let go in different degrees, down to
// gravel with a few stones showing. Which were the worst is a guess.
export const kept = { 'Bread Street': .7, 'Friday Street': .62, 'Watling Street': .58, 'Bow Lane': .5, 'Basing Lane': .36 }

// Squares of paving follow each bend, including the doorsteps. Below the
// churchyard the hillside mesh cuts these squares at the lot foundations.
export const wardPaving = []
for (const [name, width, points] of ward) {
  const r = width / 2 + 1.45
  for (let i = 1; i < points.length; i++) {
    const [a,b] = points[i-1], [x,z] = points[i]
    const n = Math.ceil(Math.min(Math.abs(a-x), Math.abs(b-z)) / 2) || 1
    let u = a, v = b
    for (let j = 1; j <= n; j++) {
      const X = a+(x-a)*j/n, Z = b+(z-b)*j/n
      wardPaving.push([Math.min(u,X)-r,Math.max(u,X)+r,Math.min(v,Z)-r,Math.max(v,Z)+r,name])
      u = X
      v = Z
    }
  }
}
