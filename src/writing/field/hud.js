// The keys the writing side of the game adds to the strip in the corner:
// moving quietly, and the Muse. Which of them is on show belongs to the
// strip (src/game/hud.js); the rest of what Will is told goes through the
// game's own prompt and news.
export function fieldHud(press) {
  const tools = document.createElement('div')
  tools.className = 'field-tools'
  tools.setAttribute('role', 'group')
  tools.setAttribute('aria-label', 'Quiet steps and writing')
  tools.innerHTML = `
    <button data-code="KeyZ" title="Move quietly · Z"><kbd>Z</kbd>Sneak</button>
    <button data-code="KeyU" title="Write with the Muse · U"><kbd>U</kbd>Muse</button>`
  tools.hidden = true
  const strip = document.getElementById('verbs')
  if (strip) strip.insertBefore(tools, document.getElementById('streetNotes'))
  else document.body.append(tools)
  const sneak = tools.querySelector('[data-code=KeyZ]')
  tools.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' || event.code === 'Space') event.stopPropagation()
  })
  tools.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (event.detail) button.blur()
    press(button.dataset.code, true)
  })
  // Do not invalidate the host HUD layout every frame.
  const hide = (element, hidden) => {
    if (element.hidden !== hidden) element.hidden = hidden
  }
  return {
    show(enabled, stance) {
      hide(tools, false)
      hide(sneak, !enabled)
      const on = String(stance === 'sneak')
      if (sneak.getAttribute('aria-pressed') !== on) sneak.setAttribute('aria-pressed', on)
    },
    hide: () => hide(tools, true),
    dispose: () => tools.remove(),
  }
}
