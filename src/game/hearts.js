import { vitality } from '../world/vitality.js'
import { streetSound } from '../sound.js'
import css from './hearts.css?raw'

// One drawing of a gold setting and its ruby, repeated across the band.
// Clip the ruby inside its setting when Will loses half a heart.
const design = `
<defs>
  <linearGradient id="heartGold" x2="0" y2="1">
    <stop stop-color="#fff1bc"/><stop offset=".52" stop-color="#e5ad53"/>
    <stop offset=".8" stop-color="#ffdf92"/><stop offset="1" stop-color="#b37438"/>
  </linearGradient>
  <radialGradient id="heartRuby" cx=".34" cy=".23" r=".82">
    <stop stop-color="#ff8762"/><stop offset=".45" stop-color="#ec332c"/>
    <stop offset=".77" stop-color="#b31023"/><stop offset="1" stop-color="#6d0715"/>
  </radialGradient>
  <path id="heartShape" d="M0 12C-3 7-13 3-13-5C-13-12-4-15 0-8C4-15 13-12 13-5C13 3 3 7 0 12Z"/>
  <g id="heartMount">
    <use href="#heartShape" fill="#201618" stroke="#190e0a" stroke-width="4"/>
    <use href="#heartShape" fill="#342326" stroke="url(#heartGold)" stroke-width="1.9"/>
    <path d="M-10-2Q-11-10-5-9Q-10-7-10-2M10-2Q11-10 5-9Q10-7 10-2" fill="#f8ce8066"/>
  </g>
  <g id="heartStone">
    <use href="#heartShape" transform="scale(.88)" fill="url(#heartRuby)"/>
    <path d="M-10-3Q-10-10-4-9Q-8-8-10-3M4-8Q9-11 10-5Q8-8 4-8" fill="#fff1bc"/>
    <path d="M-6-1Q-4 3 0 5Q5 3 8-1Q4 5 0 9Z" fill="#ff634133"/>
  </g>
  <clipPath id="halfHeart"><rect x="-14" y="-14" width="14" height="28"/></clipPath>
  <g id="heartEnd" fill="url(#heartGold)">
    <path d="M0 0Q6-1 9-8Q8-2 13 0Q8 2 9 8Q6 1 0 0M14-15L39-17L12-17Z M14 15L39 17L12 17Z"/>
    <circle cx="7" cy="0" r="1.6" fill="#461f1b"/>
  </g>
</defs>
<path d="M1 0L11-6L13-16Q112-20 211-16L213-6L223 0L213 6L211 16Q112 20 13 16L11 6Z"
      fill="#180f0dde" stroke="#dfb76c" stroke-width=".95"/>
<use href="#heartEnd"/><use href="#heartEnd" transform="translate(224 0) scale(-1 1)"/>
<path d="M105-18L112-21L119-18L112-15ZM105 18L112 21L119 18L112 15Z" fill="url(#heartGold)"/>`

export function heartHud(parent) {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const meter = document.createElement('div')
  meter.id = 'hearts'
  meter.setAttribute('role', 'meter')
  meter.setAttribute('aria-label', 'Will’s health')
  meter.setAttribute('aria-valuemin', 0)
  meter.setAttribute('aria-valuemax', vitality.max)
  const cells = Array.from(
    { length: vitality.max / 2 },
    (_, i) =>
      `<g transform="translate(${32 + i * 32} 0)">
       <use href="#heartMount"/><g class="stone"><use href="#heartStone"/></g>
     </g>`,
  )
  meter.innerHTML = `<svg aria-hidden="true" viewBox="-1 -22 226 44">${design}${cells.join('')}</svg>`
  const wash = document.createElement('div')
  wash.id = 'wound'
  wash.setAttribute('aria-hidden', 'true')
  parent.prepend(wash, meter)
  const stones = Array.from(meter.querySelectorAll('.stone'))
  let revision = -1,
    visible = false,
    last = vitality.hp
  function paint() {
    const { hp, low, down, change } = vitality
    revision = vitality.revision
    meter.setAttribute('aria-valuenow', hp)
    meter.setAttribute('aria-valuetext', hp + ' of ' + vitality.max + ' health')
    meter.classList.toggle('low', low)
    meter.classList.toggle('critical', hp <= 2)
    meter.style.setProperty('--beat', 0.48 + 0.12 * hp + 's')
    wash.classList.remove('hit')
    wash.classList.toggle('fallen', down)
    if (change < 0) {
      // The edge darkens once on contact. Only the surviving hearts pulse.
      if (!down) {
        void wash.offsetWidth
        wash.classList.add('hit')
      }
      streetSound('thud', down ? 1 : 0.71, 0)
    }
    stones.forEach((s, i) => {
      const left = hp - i * 2
      // Inherit visibility from the HUD, including while paused.
      if (left > 0) s.removeAttribute('visibility')
      else s.setAttribute('visibility', 'hidden')
      if (left === 1) s.setAttribute('clip-path', 'url(#halfHeart)')
      else s.removeAttribute('clip-path')
      s.classList.toggle('gain', change > 0 && left > 0 && last - 2 * i < 2)
    })
    last = hp
  }
  return (dt, playing) => {
    if (playing) vitality.tick(dt)
    if (playing && revision !== vitality.revision) paint()
    const show = playing && vitality.visible
    if (visible === show) return
    visible = show
    meter.classList.toggle('show', show)
  }
}
