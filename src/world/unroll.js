// Write out the short fixed loops of a shader, one pass after another.
//
// On a Mac the browser guards every loop against running for ever, and the
// guard keeps the card from holding the shader's numbers where it can work
// fastest. One loop of twelve in the shared lighting slowed the whole picture
// by a third while there was nothing for it to do. A shader that is drawn over
// much of the screen, or for every leaf, should have none.
//
// Takes `for(int i=0;i<12;i++)` with whole numbers for its ends. In the body
// `if(…) continue;` is allowed where it stands on its own; `break` is not.
export function unroll(text) {
  const head = /for\s*\(\s*int\s+(\w+)\s*=\s*(-?\d+)\s*;\s*\1\s*<\s*(-?\d+)\s*;\s*\1\+\+\s*\)\s*/
  for (;;) {
    const found = head.exec(text)
    if (!found) return text
    const [all, name, from, to] = found
    const start = found.index + all.length
    const end = text[start] === '{' ? shut(text, start) : statement(text, start)
    let body = text.slice(start, end)
    if (body[0] === '{') body = body.slice(1, -1)
    if (/\bbreak\b/.test(body)) throw new Error('A loop with a break cannot be written out: ' + all)
    body = skip(body)
    const word = new RegExp('\\b' + name + '\\b', 'g')
    let out = ''
    for (let i = +from; i < +to; i++) out += '{' + body.replace(word, i < 0 ? `(${i})` : String(i)) + '}\n'
    text = text.slice(0, found.index) + '{\n' + out + '}' + text.slice(end)
  }
}
// The end of a bracketed part that opens at `i`.
function shut(text, i) {
  const open = text[i], close = open === '{' ? '}' : ')'
  for (let depth = 0; i < text.length; i++) {
    if (text[i] === open) depth++
    else if (text[i] === close && !--depth) return i + 1
  }
  throw new Error('A bracket is not closed')
}
// The end of a single statement, which may be another loop.
function statement(text, i) {
  const loop = /^for\s*/.exec(text.slice(i))
  if (!loop) return text.indexOf(';', i) + 1
  i = shut(text, i + loop[0].length)
  while (/\s/.test(text[i])) i++
  return text[i] === '{' ? shut(text, i) : statement(text, i)
}
// `if(a) continue; rest` becomes `if(!(a)){ rest }`.
function skip(body) {
  const at = body.search(/\bif\s*\(/)
  for (let i = at; i >= 0; ) {
    const open = body.indexOf('(', i), end = shut(body, open)
    const after = /^\s*continue\s*;/.exec(body.slice(end))
    if (after) return body.slice(0, i) + 'if(!' + body.slice(open, end) + '){' + skip(body.slice(end + after[0].length)) + '}'
    const next = body.slice(end).search(/\bif\s*\(/)
    i = next < 0 ? -1 : end + next
  }
  if (/\bcontinue\b/.test(body)) throw new Error('A loop uses continue in a way that cannot be written out')
  return body
}
