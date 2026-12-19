// The painter, the collision test and Will's hands all use the same edges.
// Heights are measured from the paving. Faces point INTO a deck.
export const yardDecks = [
  { x: 0, z: 8.6, w: 2.4, d: 1.4, top: 0.82, name: 'chest' },
  { x: 0, z: 4.8, w: 4.6, d: 2.6, top: 2.65, name: 'stage' },
  { x: 0, z: -3.1, w: 6, d: 2.4, top: 3.45, name: 'gallery' },
  { x: 0, z: -7, w: 4.2, d: 2, top: 2.15, name: 'awning' },
  { x: -4.8, z: 1.1, w: 2, d: 3.2, top: 1.85, name: 'bales' },
]
export const yardRope = { x: 0, y: 6.65, z: 0.8, length: 2.95 }
export const galleryKey = { x: -1.63, y: 3.27, z: -1.79 }
export const deskBook = { x: 0, y: 0.888, z: -13.986 }
export const boxedBook = { ...deskBook, y: deskBook.y + 0.081 }
export const hiddenBook = { x: 3.4, y: 1.17, z: -12.23 }
export const onDeck = (b, x, z, margin = 0.042) =>
  Math.abs(x - b.x) <= b.w / 2 + margin && Math.abs(z - b.z) <= b.d / 2 + margin

export function faces(decks) {
  return decks.flatMap((b) =>
    [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
    ].map(([nx, nz]) => ({
      nx,
      nz,
      x: b.x - (nx * b.w) / 2,
      z: b.z - (nz * b.d) / 2,
      half: (nx ? b.d : b.w) / 2 - 0.36,
      top: b.top,
      name: b.name || 'scaffold',
    })),
  )
}
