// Tips are optional. Draw the cursor and score from the same clock,
// so a slow device never grades a different frame from the one on screen.
export function commission(box, ring, pay, fencing = 0) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
  box.innerHTML =
    '<h3>Earn a tip</h3><p>' +
    (still ? 'Tap when the star shines gold.' : 'Catch the star inside the gold band.') +
    ' A penny for each catch.</p><div class="beats">◇　◇　◇</div><div class="string"><i></i><b>✦</b></div><button type="button" class="take">Catch · Space</button>'
  const star = box.querySelector('b'),
    zone = box.querySelector('i'),
    action = box.querySelector('button'),
    beats = box.querySelector('.beats')
  const results = []
  let raf,
    timer,
    last,
    seconds = 0,
    inside = false,
    started = 0,
    score = 0
  const advance = (now) => {
    seconds += last ? Math.min(now - last, 85) * 0.001 : 0
    last = now
    const step = results.length
    const pos = 0.5 - 0.49 * Math.cos(seconds * (2.55 + 0.57 * step))
    const target = [0.63, 0.38, 0.56][step],
      reach = 0.16 - 0.018 * step + 0.012 * fencing
    inside = Math.abs(pos - target) <= reach
    zone.style.left = (target - reach) * 100 + '%'
    zone.style.width = reach * 200 + '%'
    star.style.left = (still ? 0.5 : pos) * 100 + '%'
    zone.hidden = still
    star.classList.toggle('lit', inside)
    raf = requestAnimationFrame(advance)
  }
  function stop() {
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    action.onclick = null
  }
  stop.hit = () => {
    if (results.length === 3 || performance.now() - started < 180) return
    started = performance.now()
    results.push(inside ? '✦' : '×')
    ring(inside ? ++score : 'miss')
    beats.textContent = [0, 1, 2].map((i) => results[i] || '◇').join('　')
    seconds = 0
    inside = false
    if (results.length === 3) {
      cancelAnimationFrame(raf)
      action.disabled = true
      beats.textContent += '　+' + score + 'd'
      timer = setTimeout(() => pay(score), 490)
    }
  }
  action.onclick = stop.hit
  action.focus()
  advance(performance.now())
  return stop
}
