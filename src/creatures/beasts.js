// Cattle, sheep, pigs, dogs and cats: the four-legged animals that are
// sculpted like the horse. This gathers them for the places that use them.
import { template, walk } from './body.js'
import { cow, sheep, cowShape, sheepShape } from './cattle.js'
import { pigShape } from './pigs.js'
import { dog, dogSteps, cat, catSteps, prowlerSteps, dogShape, catShape, prowlerShape } from './dogs-cats.js'

export { walk, cow, sheep, dog, dogSteps, cat, catSteps, prowlerSteps }

// Sculpt a kind's body ahead of need, a strip at a time, so the first
// animal of that kind does not stall a frame. kind: 'cow', 'sheep', 'pig',
// 'cat', 'prowler' or 'dog-' and a breed.
export function* warm(kind, coarse = 1) {
  const shapes = { cow: cowShape, sheep: sheepShape, pig: pigShape, cat: catShape, prowler: prowlerShape }
  yield* template(kind, shapes[kind] || (() => dogShape(kind.slice(4))), coarse)
}
