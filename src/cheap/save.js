// One offline save per city layout. File URL storage varies by browser.
// Keep a live copy for journeys made with storage disabled.
const sessions = new Map()
const prefix = 'sit-london-v1-'
export function lastLayout() {
  try {
    const n = Number(localStorage.getItem(prefix + 'latest'))
    if (Number.isInteger(n) && n > 0 && n <= 999999 && readWalk(n)) return n
  } catch {}
  return 1593
}
export function readWalk(seed) {
  if (sessions.has(seed)) return sessions.get(seed)
  try {
    const data = JSON.parse(localStorage.getItem(prefix + seed))
    if (
      data?.world.seed === seed &&
      data.world.actors?.will &&
      [0, 1, 2].includes(data.world.period) &&
      Array.isArray(data.lines) &&
      Array.isArray(data.leaves) &&
      Number.isFinite(data.camera.yaw)
    ) {
      sessions.set(seed, data)
      return data
    }
  } catch {}
  return null
}
export function saveWalk(city, book, camera) {
  const world = city.world.snapshot()
  const data = { world, lines: book.lines.slice(), leaves: book.leaves.slice(), camera }
  sessions.set(world.seed, data)
  try {
    localStorage.setItem(prefix + world.seed, JSON.stringify(data))
    localStorage.setItem(prefix + 'latest', String(world.seed))
    return true
  } catch {
    return false
  }
}
