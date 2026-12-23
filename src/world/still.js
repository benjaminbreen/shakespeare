// Three works out the matrix of every object afresh on each frame, and its
// place in the world after it. The City holds five thousand, and nearly all
// of them stand still. Here an object's matrix is made again only when its
// position, turn or size has changed, and its place only when that matrix or
// something it hangs from has.
//
// An object put under another parent is placed again. So is one whose matrix
// was written by hand, which is seen by its diagonal and its position.
import * as T from 'three'

const object = T.Object3D.prototype

object.updateMatrix = function () {
  const p = this.position, q = this.quaternion, s = this.scale, m = this.matrix.elements
  let w = this.placed
  if (w === undefined) w = this.placed = new Float64Array(16)
  else if (
    w[0] === p.x && w[1] === p.y && w[2] === p.z && w[3] === q.x && w[4] === q.y && w[5] === q.z && w[6] === q.w &&
    w[7] === s.x && w[8] === s.y && w[9] === s.z &&
    w[10] === m[0] && w[11] === m[5] && w[12] === m[10] && w[13] === m[12] && w[14] === m[13] && w[15] === m[14]
  ) return
  this.matrix.compose(p, q, s)
  w[0] = p.x; w[1] = p.y; w[2] = p.z
  w[3] = q.x; w[4] = q.y; w[5] = q.z; w[6] = q.w
  w[7] = s.x; w[8] = s.y; w[9] = s.z
  w[10] = m[0]; w[11] = m[5]; w[12] = m[10]; w[13] = m[12]; w[14] = m[13]; w[15] = m[14]
  this.matrixWorldNeedsUpdate = true
}

object.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix()
  if (this.hungFrom !== this.parent) {
    this.hungFrom = this.parent
    this.matrixWorldNeedsUpdate = true
  }
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate === true) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix)
      else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)
    }
    this.matrixWorldNeedsUpdate = false
    force = true
  }
  const children = this.children
  for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force)
}

// A group whose parts are made where they stand and never move is not walked
// through at all.
export function rooted(group) {
  group.matrixAutoUpdate = false
  group.updateMatrixWorld = () => {}
  return group
}
