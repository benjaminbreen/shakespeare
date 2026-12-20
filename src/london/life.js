// Incidental passers-by on both banks. Store a route and a timetable per
// walk. A resident needs clothes and a face only while Will is nearby.
import { Group, MathUtils } from 'three'
import { clock, standing } from '../world/clock.js'
import { rng } from '../world/random.js'
import { frame } from '../world/thames.js'
import { fall } from '../south/plan.js'
import { distant } from '../town/distant.js'
import { personSeed, resident } from '../town/folk.js'
import { makePerson } from '../players.js'
import { contact } from '../inn.js'
import { quarter } from './plots.js'

const { atan2, cos, sin, PI, hypot, min, max, abs } = Math
const { smoothstep } = MathUtils
const capacity = 16, detailLimit = 4
const trades = ['woman','porter','player','woman','porter']

// Accumulate distance along a street before dividing it into journeys.
// An extra point on a bend shouldn't produce another pedestrian.
function journeys(roads, district) {
  const walks = []
  for (const {name,width,points} of roads) {
    if (points.length<2 || width<2.45) continue
    const spans = []
    let length = 0
    for (let i=1;i<points.length;i++) {
      const [x,z] = points[i-1], [X,Z] = points[i]
      const d = hypot(X-x,Z-z)
      if (d<.1) continue
      spans.push({x,z,start:length,dx:(X-x)/d,dz:(Z-z)/d})
      length += d
    }
    if (length<17) continue
    const count = max(1,Math.round(length/(width>=5.5 ? 31 : 47)))
    for (let j=0;j<count;j++) {
      const seed = personSeed(district,[name,...points[0],j].join('/'))
      const random = rng(seed)
      const start = length*j/count + 1.8
      const span = length/count - 3.6
      const pace = .89+.54*random()
      const s = {
        seed, index: walks.length, start, span, pace, spans, pause: 1.86+2.69*random(), offset: 341*random(),
        lane: (random()<.5 ? -1:1)*min(.76,.16*width)*(.68+.32*random()),
        late: random()<.19, kind: trades[Math.floor(random()*trades.length)],
      }
      // At most half the walk length separates this midpoint from either
      // end. A cheap radius test keeps the per-frame work local to Will.
      const mid = start+span/2
      const a = spans.findLast(v => v.start<=mid)
      s.mx = a.x+(mid-a.start)*a.dx
      s.mz = a.z+(mid-a.start)*a.dz
      s.reach = 64+span/2
      walks.push(s)
    }
  }
  return walks
}

// At corners average the path over a short distance. The tangent changes
// continuously through a turn. Limit rounding to half of either adjoining
// segment so a narrow dogleg stays within the alley.
function along(s, distance) {
  const { spans } = s
  let i = 0
  while (i+1<spans.length && spans[i+1].start<distance) i++
  const a = spans[i], next = spans[i+1]
  let x = a.x+(distance-a.start)*a.dx, z = a.z+(distance-a.start)*a.dz
  let dx = a.dx, dz = a.dz
  const j = next && next.start-distance<distance-a.start ? i+1 : i
  if (j>0) {
    const u = spans[j-1], v = spans[j]
    const reach = min(1.1,(v.start-u.start)/2,spans[j+1] ? (spans[j+1].start-v.start)/2 : 1.1)
    const d = distance-v.start
    if (abs(d)<reach) {
      const k = (d+reach)/(2*reach)
      x = v.x+reach*(k*k*v.dx-(1-k)*(1-k)*u.dx)
      z = v.z+reach*(k*k*v.dz-(1-k)*(1-k)*u.dz)
      dx = u.dx+k*(v.dx-u.dx)
      dz = u.dz+k*(v.dz-u.dz)
    }
  }
  const inv = 1/max(.01,hypot(dx,dz))
  s.dx = dx*inv
  s.dz = dz*inv
  s.x = x
  s.z = z
}

function walk(s,t,p,dt,blocked) {
  const ramp = .58, run = s.span/s.pace+ramp, leg = run+s.pause
  const phase = (t+s.offset)%(leg*2), returning = phase>=leg
  const elapsed = phase%leg, u = min(run,elapsed), left = run-u
  const travel = u<ramp ? u*u/(2*ramp) : left<ramp ? run-ramp-left*left/(2*ramp) : u-ramp/2
  along(s,s.start+(returning ? s.span-s.pace*travel : s.pace*travel))
  const turn = smoothstep(elapsed-run,.18*s.pause,.83*s.pause)
  s.angle = atan2(s.dx,s.dz)+PI*(returning ? 1-turn : turn)
  s.speed = s.pace*min(1,u/ramp,left/ramp)

  // Pick a side before the encounter, then keep it until clear.
  const x = p.x-s.x, z = p.z-s.z
  const across = x*s.dz-z*s.dx-s.lane, ahead = x*s.dx+z*s.dz
  if (abs(ahead)>1.9 || !s.side) s.side = across>0 ? -1:1
  const give = .74*s.side*(1-smoothstep(hypot(across,.53*ahead),.19,.92))
  // Reserve enough space before a pinch point to move towards the middle.
  // Keep the chosen passing side while doing this so the walker never
  // oscillates between Will and a gatepost.
  const lane = s.lane+give
  const x1 = s.x+lane*s.dz, z1 = s.z-lane*s.dx
  const look = returning ? -.62:.62
  const tight = blocked(x1+look*s.dx,z1+look*s.dz,.41)
  const target = tight ? 0 : lane
  s.shift = s.d ? MathUtils.damp(s.shift,target,8,dt) : target
  if (blocked(s.x+s.shift*s.dz,s.z-s.shift*s.dx,.26)) s.shift = 0
  s.x += s.shift*s.dz
  s.z -= s.shift*s.dx
  s.dist = hypot(p.x-s.x,p.z-s.z)
}

// Shared face, garment and contact textures belong to the whole cast.
function release(s) {
  if (!s.actor) return
  s.actor.root.removeFromParent()
  s.actor.root.traverse(o => {
    o.geometry?.dispose()
    o.skeleton?.dispose()
  })
  s.shade.removeFromParent()
  s.shade.geometry.dispose()
  s.shade.material.dispose()
  s.shade = s.actor = null
}

export function streetLife(root,district,roads) {
  const group = new Group()
  group.name = 'London · passers-by'
  root.add(group)
  // The City lays a thin strip of cobbles or beaten earth over the slope.
  const ground = district==='bank' ? () => frame.y : x => fall(x)+.046
  const { obstruction } = quarter(district)
  const walks = journeys(roads,district)
  const visible = [], far = []
  const draw = distant(group,capacity,ground)
  let last, t = 0
  function update(p,instant,now=performance.now()*.001) {
    const dt = instant || last==null ? 0 : MathUtils.clamp(now-last,0,.1)
    last = now
    t += dt
    const hour = clock.held==null ? clock.hour() : standing[clock.held]
    visible.length = far.length = 0
    for (const s of walks) {
      if (!p || abs(s.mx-p.x)>s.reach || abs(s.mz-p.z)>s.reach) {
        release(s)
        s.d = null
        continue
      }
      const open = hour>=6 && hour<(s.late ? 23:20)
      if (!open && (!s.d || instant)) {
        release(s)
        s.d = null
        continue
      }
      walk(s,t,p,dt,obstruction)
      if (s.dist>(open ? 61:38)) {
        release(s)
        s.d = null
        continue
      }
      // Give an existing walker priority over a distant newcomer. Swapping
      // two equally distant walks on successive frames makes them flicker.
      s.priority = s.dist-(s.d && !instant ? 9:0)
      visible.push(s)
    }
    visible.sort((a,b) => a.priority-b.priority)
    for (let i=capacity;i<visible.length;i++) {
      release(visible[i])
      visible[i].d = null
    }
    visible.length = min(visible.length,capacity)
    group.visible = visible.length>0
    let detailed = 0, next, farthest
    for (const s of visible) {
      if (!s.d) {
        s.d = resident({kind:s.kind,seed:s.seed,place:district==='bank'?'bank':'east'})
        s.d.streetDetail = true
      }
      if (s.dist>17) release(s)
      if (s.actor) {
        detailed++
        if (!farthest || s.dist>farthest.dist) farthest = s
      }
      else if (s.dist<13 && (!next || s.dist<next.dist)) next = s
    }
    if (next && detailed>=detailLimit && next.dist+3<farthest.dist) {
      release(farthest)
      detailed--
    }
    // Limit expensive new rigs to one per frame, even after fast travel.
    if (next && detailed<detailLimit) {
      next.actor = makePerson(next.d.kind,5100+next.seed%1024,next.d)
      group.add(next.actor.root)
      next.shade = contact(group,.87,.64,.012)
    }
    for (const s of visible) {
      if (s.actor) s.actor.root.visible = s.shade.visible = s.dist<12
      if (!s.actor || s.dist>=12) {
        far.push(s)
        continue
      }
      const y = ground(s.x,s.z)
      s.actor.root.position.set(s.x,y+.003,s.z)
      s.actor.root.rotation.y = s.angle
      s.shade.position.set(s.x,y+.014,s.z)
      const angle = atan2(p.x-s.x,p.z-s.z)-s.angle
      const yaw = atan2(sin(angle),cos(angle))
      const sees = s.dist<4 && abs(yaw)<1.34
      s.actor.update(t+s.offset,dt,s.speed,'idle',undefined,
        sees ? { look: {yaw,pitch:atan2(1.61*(1-s.actor.height),s.dist)} } : undefined)
    }
    draw(far,p,t,0)
  }
  function dispose() {
    for (const s of walks) release(s)
    const material = group.children[0]?.material
    for (const mesh of group.children) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    material?.dispose()
    group.removeFromParent()
  }
  return { update,dispose }
}
