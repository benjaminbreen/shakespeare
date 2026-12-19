const style = `
#field-find { position:absolute; inset:0; pointer-events:none; font:17px/1.15 Fell,Georgia,serif; }
/* In the game the keys stand in the HUD's one strip, #verbs, and take its
   look from the game's stylesheet. On a page with no strip they stand
   here, at the top left, as plain words. */
#field-find > .field-tools { display:flex; gap:16px; position:absolute; left:var(--edge,16px);
 top:var(--edge,16px); text-shadow:0 1px 3px #160e0b; }
.field-tools button { color:var(--milk,#fff4d7); pointer-events:auto; touch-action:manipulation; }
.field-tools[hidden] { display:none !important; }
#field-find > .field-tools button[aria-pressed=true] { color:var(--gold,#f6d593); }
#field-find > .field-tools kbd { display:inline-block; font:13px Fell,Georgia,serif; padding:1px 5px;
 margin:0 6px 0 0; border:1px solid #f0ce8355; color:var(--gold,#f6d593); border-radius:3px; }
body.cheap .field-tools [data-code=KeyL]{display:none}
#field-find button { color:var(--milk,#fff4d7); pointer-events:auto; touch-action:manipulation; }
#field-find .field-clue { position:absolute; left:50%; bottom:22%; transform:translateX(-50%);
 width:max-content; max-width:90vw; text-align:center; color:#fff7de; text-shadow:0 1px 2px #000;
 background:linear-gradient(90deg,transparent,#1d1513de 11%,#1d1513de 89%,transparent); padding:9px 38px; }
#field-find .field-clue button { font:inherit; color:#ffdf96; border-bottom:1px solid currentColor; }
#field-find .field-listen { height:2px; position:absolute; bottom:0; left:10%; width:80%;
 transform-origin:left; background:#ffce71; }
#field-find .field-specimen { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
 width:clamp(94px,69vh,92vw); height:34vh; border-radius:12%; cursor:cell; }
#field-find .field-specimen:hover { background:radial-gradient(ellipse,#ffe1a02b,transparent 66%); }
#field-find .field-specimen::before, #field-find .field-specimen::after { content:''; position:absolute;
 top:36%; bottom:36%; width:10px; border:solid #ffebae; filter:drop-shadow(0 1px 2px #1b100b); }
#field-find .field-specimen::before { left:0; border-width:1px 0 1px 1px; }
#field-find .field-specimen::after { right:0; border-width:1px 1px 1px 0; }
@media(min-width:691px) and (pointer:fine){
 #field-find .field-clue button::after {content:' · Enter'}
}
@media(max-width:690px),(pointer:coarse){
 #hud:has(#use:not([hidden])) #field-find .field-clue{top:119px;bottom:auto;}
 #field-find .field-clue button{padding:9px}
}
@media(max-width:860px),(pointer:coarse){
 #field-find > .field-tools kbd {display:none}
 #field-find > .field-tools button {min-height:38px}
}
@media(max-width:680px),(max-height:500px){
 #field-find > .field-tools {font-size:15px; left:12px;}
 #field-find .field-clue {bottom:26%; font-size:15px; max-width:82vw; padding:7px 19px}
}
@media(max-height:440px){
 #field-find .field-clue {bottom:15%; max-width:56vw}
}
`

export function fieldHud(press) {
  const el = document.createElement('div')
  el.id = 'field-find'
  el.hidden = true
  el.innerHTML = `<style>${style}</style>
  <div class="field-tools" role="group" aria-label="Commonplace book and observation">
    <button data-code="KeyU" title="Write with the Muse"><kbd>U</kbd>Muse</button>
    <button data-code="KeyZ" title="Move quietly"><kbd>Z</kbd>Sneak</button>
    <button data-code="KeyP" title="Perception"><kbd>P</kbd>Notice</button>
    <button data-code="KeyI" title="Inventory, clothing and skills · I"><kbd>I</kbd>Will</button>
    <button data-code="KeyL" title="Commonplace book · N or L"><kbd>N</kbd>Book</button>
  </div>
  <button class="field-specimen" data-code="Enter" aria-label="Keep the snail in your commonplace book" hidden></button>
  <div class="field-clue" hidden>
    <span aria-live="polite"></span><button data-code="Enter" hidden></button>
    <div class="field-listen"></div>
  </div>`
  ;(document.getElementById('hud') || document.body).append(el)
  const tools = el.querySelector('.field-tools')
  const sneak = tools.querySelector('[data-code=KeyZ]'),
    notice = tools.querySelector('[data-code=KeyP]')
  const specimen = el.querySelector('.field-specimen'),
    take = el.querySelector('.field-clue button')
  const clue = el.querySelector('.field-clue')
  const label = clue.querySelector('span')
  const progress = clue.querySelector('.field-listen')
  // The game's HUD keeps one strip of keys. These join it, before the
  // street's own, and are hidden and shown with the rest of this layer.
  const strip = document.getElementById('verbs')
  if (strip) strip.insertBefore(tools, strip.querySelector('button'))
  tools.hidden = true
  for (const part of strip ? [el, tools] : [el]) {
    part.addEventListener('keydown', (event) => {
      if (event.code === 'Enter' || event.code === 'Space') event.stopPropagation()
    })
    part.addEventListener('click', (event) => {
      const button = event.target.closest('button')
      if (!button) return
      if (event.detail) button.blur()
      press(button.dataset.code, true)
    })
  }
  // Do not invalidate the host HUD layout every frame.
  const hide = (element, hidden) => {
    if (element.hidden !== hidden) element.hidden = hidden
  }
  const pressed = (button, on) => {
    if (button.getAttribute('aria-pressed') !== String(on)) button.setAttribute('aria-pressed', on)
  }
  function show(
    enabled,
    stance,
    message = '',
    action = '',
    isSnail = false,
    amount = 0,
    perception = enabled,
  ) {
    hide(el, false)
    hide(tools, false)
    hide(sneak, !enabled)
    hide(notice, !perception)
    pressed(sneak, stance === 'sneak')
    pressed(notice, stance === 'look')
    hide(clue, !message && !action)
    if (label.textContent !== message) label.textContent = message
    hide(take, !action)
    if (take.textContent !== action) take.textContent = action
    hide(specimen, !isSnail)
    hide(progress, !amount)
    if (amount) progress.style.transform = 'scaleX(' + amount + ')'
  }
  return {
    show,
    hide() {
      hide(el, true)
      hide(tools, true)
    },
    dispose() {
      el.remove()
      tools.remove()
    },
  }
}
