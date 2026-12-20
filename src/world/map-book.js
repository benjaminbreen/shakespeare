// Discoveries and marginalia belong to the current game and layout.
// Never store HTML, geometry or a particular route through the market.
import { save } from './save.js'
import { stops, waymarks } from './sites.js'

const valid = p => Array.isArray(p) && p.length===2 && p.every(v => Number.isFinite(v) && Math.abs(v)<2000)
export function mapBook(seed, store = save) {
  const part = store.section('map')
  const data = part.read(seed)
  const seen = new Set(Array.isArray(data?.seen) ? data.seen.filter(k => waymarks.has(k)) : [])
  const notes = Array.isArray(data?.notes) ? data.notes.filter(n => valid(n?.point) && typeof n.text==='string')
    .slice(0,100).map(n=>({point:n.point,text:n.text.slice(0,90)})) : []
  let target = waymarks.get(data?.target)
  const write = () => part.write({seen:[...seen], notes, target:target?.uid},seed)
  return {
    seed, seen, notes,
    get target() { return target },
    follow(q) { target = q; write() },
    mark(point, text, editing = null) {
      text = text.trim().slice(0,90)
      if (editing) {
        if (text) editing.text = text
        else if (notes.includes(editing)) notes.splice(notes.indexOf(editing),1)
      } else if (text && valid(point) && notes.length<100) notes.push({point,text})
      else return false
      return write()
    },
    visit(id,[x,z]) {
      let changed = false
      for (const q of stops) {
        if (q.id !== id || (seen.has(q.uid) && target!==q)) continue
        const d2 = (q.point[0]-x)**2 + (q.point[1]-z)**2
        if (d2 > q.radius**2) continue
        if (q === target && d2 < 9) {
          target = null
          changed = true
        }
        if (!seen.has(q.uid)) {
          seen.add(q.uid)
          changed = true
        }
      }
      if (changed) write()
      return changed
    },
  }
}
