// The people of the surveyed streets. See layers.js for what a layer may do.
import { streetLife } from './life.js'

export function townsfolk({ district, id, plan }) {
  let life = null
  return {
    update(p, instant) {
      life ??= streetLife(district, id, plan.roads)
      life.update(p, instant)
    },
    dispose() {
      life?.dispose()
      life = null
    },
  }
}
