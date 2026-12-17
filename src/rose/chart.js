import { col, measures, mix } from './plan.js'

// Hand readings of selected wall runs and plinths in MOLA’s excavated
// plan, reproduced in Clegg §5.1, fig. 78, left. The scale bar and the
// western wall align the two figures. Short breaks smaller than a stroke
// are omitted. These are observations from print, not field coordinates.
export const traces = [
  [
    [253, 161],
    [239, 171],
    [218, 188],
    [218, 196],
    [218, 247],
  ],
  [
    [219, 253],
    [251, 260],
  ],
  [
    [218, 270],
    [218, 281],
  ],
  [
    [218, 270],
    [238, 272],
  ],
  [
    [218, 287],
    [240, 289],
  ],
  [
    [218, 285],
    [219, 308],
    [224, 321],
  ],
  [
    [229, 325],
    [233, 337],
  ],
  [
    [239, 350],
    [248, 360],
  ],
  [
    [279, 386],
    [287, 391],
  ],
  [
    [251, 208],
    [253, 242],
    [255, 259],
    [253, 293],
    [264, 311],
    [274, 331],
    [283, 338],
  ],
  [
    [251, 208],
    [278, 190],
    [312, 174],
    [341, 172],
    [355, 175],
    [386, 188],
  ],
  [
    [282, 193],
    [294, 231],
    [374, 236],
    [382, 238],
  ],
  [
    [359, 235],
    [371, 234],
  ],
  [
    [303, 350],
    [313, 352],
  ],
  [
    [318, 353],
    [329, 355],
  ],
]
export const plinths = [
  [306, 226],
  [372, 230],
]
const frame = [75, 69, 485, 399]
const sheet = ([x, z]) => [335 + 10.7 * x, 234 + 10.7 * z]
const path = (pts) => 'M' + pts.map((pair) => pair.map((n) => +n.toFixed(2)).join(',')).join('L')
const run = (pts) => path(pts.map(sheet))
const box = (x, y, s) => `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" />`
const range = (n) => Array.from({ length: n }, (_, i) => i)
const px = (n, axis) => ((100 * (n - frame[axis])) / frame[axis + 2]).toFixed(3) + '%'
const chapter = 'https://reconstructingtherose.tome.press/chapter/'
const cite = (url, title) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`

// The locations are buttons in HTML so each has a keyboard stop and
// remains readable when the drawing is reduced for smaller screens.
const stops = [
  [
    'back',
    'Tiring house',
    259,
    104,
    [
      [259, 104],
      [303, 104],
      [332, 156],
    ],
  ],
  [
    'stage',
    'Stage',
    149,
    201,
    [
      [149, 201],
      [196, 201],
      [229, 216],
      [314, 210],
    ],
  ],
  [
    'west',
    'West stair',
    148,
    279,
    [
      [148, 279],
      [210, 279],
      [234, 280],
    ],
  ],
  [
    'gallery',
    'Gallery',
    501,
    210,
    [
      [501, 210],
      [465, 210],
      [429, 224],
    ],
  ],
  ['yard', 'Yard', 333, 292, []],
  [
    'lane',
    'Maiden Lane',
    395,
    439,
    [
      [395, 439],
      [350, 439],
      [304, 425],
    ],
  ],
]
function labels() {
  return stops
    .map(
      ([key, title, x, y]) =>
        `<button type="button" class="rcStop" style="left:${px(x, 0)};top:${px(y, 1)}" data-stop="${key}" aria-label="${title}, open in 3D">${title}</button>`,
    )
    .join('')
}
function pointers() {
  return stops
    .map(([, , , , pts]) => {
      if (!pts.length) return ''
      const [x, y] = pts.at(-1)
      return `<path d="${path(pts)}" fill="none" stroke="#fbefcf" stroke-width="2.8"/>
   <path d="${path(pts)}" fill="none" stroke="#8e3928" stroke-width=".95"/>
   <circle cx="${x}" cy="${y}" r="2.8" stroke="#fbefcf" stroke-width=".95" fill="#8e3928"/>`
    })
    .join('')
}

function stairs(plan) {
  return plan.doors
    .map((door, i) => {
      const n = i ? 8 : 7
      const boundary = `${run(door.poly)}Z`
      const treads = range(n)
        .map((j) => run(door.cut(mix(door.up, door.loc, j / n))))
        .join('')
      return `<path d="${boundary}" fill="#f8efd9" stroke-width="1.1"/>
    <path d="${treads}" stroke-width=".87"/>
    <path d="${run([door.loc, door.end])}" stroke-width=".6" stroke-dasharray="2 2"/>`
    })
    .join('')
}
function groundPlan(plan, figures) {
  const gallery = run(plan.outer) + 'Z' + run(plan.inner) + 'Z'
  const bays = plan.inner.map((a, i) => run([a, plan.outer[i]])).join('')
  const [left, right] = plan.yard.map(sheet)
  const span = [left, right].map(([x, y]) => [x, y + 13])
  const markers = [...plan.outer, ...plan.inner].map((v) => box(...sheet(v), 3.1)).join('')
  const stage = run(plan.stage) + 'Z'
  return `<g class="rcFull" stroke="#333528" stroke-linejoin="round">
  <path fill="#eddfc0" d="${gallery}" fill-rule="evenodd"/>
  <path fill="url(#roseBays)" d="${gallery}" fill-rule="evenodd" stroke-width="1.85"/>
  <path fill="none" d="${bays}" stroke-width="1.2"/>
  <path fill="url(#roseBoards)" d="${stage}" stroke-width="1.8"/>
  ${stairs(plan)}
  <g fill="#37372a" stroke="none">${markers}</g>
  ${col.map((p) => `<circle cx="${sheet(p)[0]}" cy="${sheet(p)[1]}" r="3.5" fill="#913827" stroke="#f9f1d9" stroke-width="1"/>`).join('')}
 </g>
 <g class="rcFounds" fill="none">
   <path d="${gallery + stage + bays}" stroke="#756b51" stroke-dasharray="3 3" stroke-width=".96"/>
   <path d="${traces.map(path).join('')}" stroke="#943822" stroke-width="3.9" stroke-linejoin="round"/>
   <path d="${traces.map(path).join('')}" stroke="#f5dbb5" stroke-width=".65" stroke-dasharray=".75 2.5"/>
   <g stroke="#f7edd3" stroke-width=".4" fill="#903221">
   ${[...plinths, [239, 171], [218, 195], [218, 247]].map((p) => box(...p, 6.2)).join('')}
   </g>
 </g>
 <g fill="none" stroke="#75301f" stroke-width=".81">
   <path d="${path(span)}"/>
   ${span.map(([x, y]) => `<path d="M${x} ${y - 9}v13m-3 -1l6 -6"/>`).join('')}
 </g>
 <text x="334.5" y="261.5" text-anchor="middle" fill="#71311f" font-size="12.5" font-weight="600">${figures.front.toFixed(2)} m</text>`
}

function decoration() {
  const compass = range(8)
    .map((i) => {
      const l = i === 0 ? 28 : i % 2 ? 12 : 19
      return `<g transform="rotate(${45 * i})">
     <path d="M-3 0L0 -${l}L3 0Z" fill="#fff0ce" stroke="currentColor" stroke-width=".7"/>
     <path d="M0 0V-${l}L3 0Z" fill="currentColor"/>
   </g>`
    })
    .join('')
  return `<g transform="translate(171 131)" color="#453e2d">
    <circle r="15" stroke="currentColor" stroke-width=".76" fill="none"/>
    <circle r="16.8" stroke="currentColor" stroke-width=".46" fill="none" stroke-dasharray="1 2"/>
    ${compass}
    <circle r="2.4" fill="#933729"/>
    <text y="-31" fill="currentColor" font-size="15" text-anchor="middle" font-family="Fell,Georgia,serif">N</text>
  </g>
  <g transform="translate(104 433)" font-size="11" fill="#393728">
    <text x="0" y="-5" text-anchor="middle">0</text>
    <text x="53.5" y="-5" text-anchor="middle">5</text>
    <text x="107" y="-5" text-anchor="middle">10 m</text>
    <rect width="107" height="5" stroke="#393728" fill="#f7ebd0" stroke-width=".86"/>
    ${range(5)
      .map((k) => `<rect x="${k * 21.4}" y="0" width="10.7" height="5"/>`)
      .join('')}
  </g>`
}
function drawing(plan, m) {
  return `<svg viewBox="${frame.join(' ')}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="North-up plan of the Rose. The stage and tiring house are to the north. Maiden Lane lies to the south. Most of the eastern side is inferred.">
  <defs>
    <pattern id="roseBays" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(39)">
      <path d="M1 0V4.6" stroke="#58523d" stroke-width=".79"/>
    </pattern>
    <pattern id="roseBoards" width="9" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(2.83)">
     <rect width="9" height="3.2" fill="#e6bf91"/>
     <path d="M0 .8H9" stroke="#9c5733" stroke-width=".46"/>
    </pattern>
    <pattern id="roseReed" width="37" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(13)">
      <rect width="37" height="9" fill="#b3c4b6"/>
      <path d="M0 2h13m7 0h13M7 6h17m5 0h5" fill="none" stroke="#668376" stroke-width=".72"/>
    </pattern>
  </defs>
  <g opacity=".78">
    <path fill="url(#roseReed)" fill-rule="evenodd" stroke="#587266" stroke-width=".84"
     d="M154 -1L561 156L477 482L-9 368ZM176 52L516 184L450 439L43 342Z"/>
    <path d="M180 61L506 189L443 430L54 336Z" stroke="#4b5649" stroke-width=".44" stroke-dasharray="4 4" fill="none"/>
    <path d="M304 394L313 395L300 445L291 443Z" fill="#f4e2c0" stroke="#5f583a"/>
    <path d="M154 365L87 347L96 318L130 327L141 294L170 302Z" fill="#d6c49e" stroke="#514634" stroke-width="1.44"/>
    <path d="M130 327L161 336" stroke="#514634" stroke-width=".89"/>
    <text text-anchor="middle" transform="translate(155 385) rotate(13)" stroke="#eff1d8" stroke-width="2.1" paint-order="stroke" font-size="14" font-family="Quill,Georgia,serif" font-style="italic" fill="#3d4437">Cholmley’s house</text>
  </g>
  ${groundPlan(plan, m)}
  ${pointers()}
  ${decoration()}
 </svg>`
}

const styles = `
.roseChart {
  --rc-ink:#302e23;--rc-red:#86301e;--rc-rule:#76533158;
  color:var(--rc-ink);font:450 14px/1.4 Archivo,system-ui,sans-serif;
  text-align:left;letter-spacing:normal;container-type:inline-size;padding:18px clamp(13px,2.4vw,31px) 21px;
}
.roseChart *{box-sizing:border-box}
.roseChart :is(button,a){font:inherit;letter-spacing:normal;text-transform:none;cursor:pointer}
.roseChart button{min-height:0;margin:0;white-space:normal;box-shadow:none;border-radius:0;display:block;text-align:center;color:inherit}
.roseChart :is(button,a):focus-visible{outline:2px solid #9a4026;outline-offset:3px}
.roseChart .rcTop{display:flex;align-items:center;justify-content:space-between;gap:13px;padding:0 44px 13px 0}
.roseChart .rcTitle{font:400 clamp(26px,4.4cqw,40px)/1.1 Fell,Georgia,serif;letter-spacing:-.5px;margin:0}
.roseChart .rcTabs{display:flex;align-items:stretch;border:1px solid var(--rc-rule)}
.roseChart .rcTabs button{background:transparent;border:0;padding:9px 12px;font-size:13px;font-weight:600;white-space:nowrap}
.roseChart .rcTabs button:hover{background:#87352118}
.roseChart .rcTabs button[aria-pressed="true"]{background:var(--rc-red);color:#fff8e4}
.roseChart .rcSpread{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,31%);align-items:start;gap:clamp(15px,2.5cqw,25px)}
.roseChart .rcMap{isolation:isolate;position:relative;aspect-ratio:485/399;background:#fcf3dbb0;box-shadow:0 0 0 1px #84643e77;outline:1px solid #84643e77;outline-offset:-5px}
.roseChart .rcMap svg{position:relative;z-index:-1;width:100%;height:auto;display:block;fill:revert;stroke:none;font-family:Archivo,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.roseChart .rcStop{position:absolute;transform:translate(-50%,-50%);font:400 clamp(12px,2.16cqw,20px)/1 Fell,Georgia,serif;white-space:nowrap;border:1px solid #a66e4566;border-bottom-color:#974735;background:#fbf0d4;color:#7d2b1e;padding:5px clamp(4px,.92cqw,9px);box-shadow:1px 2px #92755125}
.roseChart .rcStop:hover,.roseChart .rcStop:focus-visible{background:#85341f;color:#fff3d3}
.roseChart .rcKey{display:flex;justify-content:center;align-items:center;gap:15px;margin:10px 0 0;font-size:12px}
.roseChart .rcKey span{display:inline-flex;align-items:center;gap:5px}
.roseChart .rcKey span:before{content:"";display:inline-block;width:19px;height:9px;border:1px solid #494835;background:repeating-linear-gradient(130deg,#545039 0 1px,transparent 1px 3px)}
.roseChart .rcKey .rcFloors:before{background:#e6bf91}
.roseChart .rcKey .rcWater:before{background:#aec3b1}
.roseChart .rcKey .rcTraces:before{height:4px;border:none;background:#943822}
.roseChart .rcKey .rcEstimate:before{height:0;border:0;border-top:1.5px dashed #756b51;background:transparent}
.roseChart[data-layer="map"] .rcFounds,.roseChart[data-layer="dig"] .rcFull{display:none}
.roseChart .rcNote{margin:0;font-size:clamp(13px,1.6cqw,15px);line-height:1.42}
.roseChart .rcKicker{font:670 11px/1.3 Archivo,system-ui,sans-serif;letter-spacing:1.4px;text-transform:uppercase;color:var(--rc-red);margin:0 0 7px}
.roseChart .rcDetails{border-top:3px double var(--rc-rule);padding-top:13px}
.roseChart .rcData{margin:14px 0 16px;font-variant-numeric:tabular-nums}
.roseChart .rcData div{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:5px 0;border-bottom:1px solid var(--rc-rule)}
.roseChart .rcData dt{font-size:13px}
.roseChart .rcData dd{margin:0;font-weight:650;font-size:14px}
.roseChart .rcSwap{border:1px solid #86301eb0;color:var(--rc-red);font-size:13px;font-weight:650;padding:9px;width:100%;background:transparent;margin:10px 0 0}
.roseChart .rcSwap:hover,.roseChart .rcSwap:focus-visible{color:#fff7e6;background:var(--rc-red)}
.roseChart .rcCaption{font-size:12.5px;line-height:1.45;margin-top:14px;border-top:3px double var(--rc-rule);padding-top:10px;color:#544736}
.roseChart .rcCaption a{color:var(--rc-red);text-underline-offset:2px;text-decoration:underline}
@container(max-width:760px){
 .roseChart .rcSpread{grid-template-columns:1fr}
 .roseChart .rcDetails{display:grid;grid-template-columns:1fr 1fr;gap:16px}
 .roseChart .rcData{margin:0}
 .roseChart .rcStop{font-size:clamp(12px,3.7cqw,21px)}
 .roseChart .rcTabs button{padding:8px}
}
@container(max-width:590px){
 .roseChart .rcTop{display:grid;gap:10px;justify-content:stretch;padding-right:0}
 .roseChart .rcTitle{padding-right:42px}
 .roseChart .rcTabs button{flex:1;font-size:12px}
 .roseChart .rcDetails{display:flex;flex-direction:column;gap:12px}
 .roseChart .rcKey{gap:10px;font-size:11px}
 .roseChart .rcData{order:3}
 .roseChart .rcSwap{font-size:14px;padding:9px}
 .roseChart .rcCaption{border-top:none;margin-top:0}
}
`

export function chart(element, plan, visit, swap) {
  const m = measures(plan)
  const dims = [
    ['Outer span, E–W', m.ew.toFixed(2) + ' m'],
    ['Outer span, N–S', m.ns.toFixed(2) + ' m'],
    ['Stage front', m.front.toFixed(2) + ' m'],
    ['Stage depth', m.depth.toFixed(2) + ' m'],
    ['Pillar centres', m.centres.toFixed(2) + ' m'],
    ['Stage area', m.area.toFixed(1) + ' m²'],
    ['Yard to wall centres', m.yard.toFixed(1) + ' m²'],
  ]
  const previous = element.querySelector('.roseChart')
  const layer = previous?.dataset.layer || 'map'
  const focus = previous?.querySelector('.rcSwap') === element.getRootNode().activeElement
  const source = cite(chapter + '5-1-alterations-to-the-playhouse/', 'MOLA plans in Clegg, fig. 78')
  const measureSource = cite(chapter + '5-8-the-stage/', '§5.8')
  const pillarSource = cite(chapter + '5-8-4-stage-pillars/', '§5.8.4')
  element.innerHTML = `<section class="roseChart" data-layer="${layer}" aria-label="Ground plan and evidence">
  <style>${styles}</style>
  <div class="rcTop">
   <h2 class="rcTitle">The Rose, 1593</h2>
   <div class="rcTabs" role="group" aria-label="Plan layers">
    <button type="button" data-sheet="map">Full plan</button>
    <button type="button" data-sheet="dig">Excavated lines</button>
   </div>
  </div>
  <div class="rcSpread">
   <div>
    <div class="rcMap">${drawing(plan, m)}${labels()}</div>
    <div class="rcKey rcFull"><span>Bays</span><span class="rcFloors">Stage</span><span class="rcWater">Ditches</span></div>
    <div class="rcKey rcFounds"><span class="rcTraces">Surviving traces</span><span class="rcEstimate">Model outline</span></div>
   </div>
   <div class="rcDetails">
    <div>
     <p class="rcKicker">Ground plan</p>
     <div aria-live="polite">
       <p class="rcNote rcFull">Fifteen unequal bays surround the yard and stage. The model assumes ${plan.levels === 3 ? 'three' : 'two'} gallery levels. Choose a place on the plan to visit it.</p>
       <p class="rcNote rcFounds">Two pillar bases survive. Brickwork to the west suggests a stair. Much of the east side remains unexcavated.</p>
     </div>
    </div>
    <dl class="rcData">${dims.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div>
      <p class="rcKicker">Two readings</p>
      <p class="rcNote">The stage front was only partly exposed. It spans 7.58 m on the scaled plan. A published estimate gives 8.4 m.</p>
      <button type="button" class="rcSwap">${plan.wide ? 'Restore the 7.58 m front' : 'Try the 8.4 m front'} ↔</button>
    </div>
   </div>
  </div>
  <div class="rcCaption">${source}, with ${measureSource} and ${pillarSource}. Dimensions are calculated from this model. The excavation layer shows selected traces at approximate positions.</div>
 </section>`
  const root = element.querySelector('.roseChart')
  const tabs = root.querySelectorAll('[data-sheet]')
  function show(key) {
    root.dataset.layer = key
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.sheet === key))
  }
  for (const tab of tabs) tab.onclick = () => show(tab.dataset.sheet)
  for (const button of root.querySelectorAll('[data-stop]')) button.onclick = () => visit(button.dataset.stop)
  const compare = root.querySelector('.rcSwap')
  compare.onclick = () => swap()
  if (focus) compare.focus({ preventScroll: true })
  show(layer)
}
