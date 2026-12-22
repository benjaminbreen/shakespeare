// The name of a spoken line's recording: made from its words alone, so the
// game can ask for a line without a list of them. scripts/audio/script.mjs
// names the files with the same rule.
export function keyOf(text) {
  let h = 0x811c9dc5
  for (const c of text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()) {
    h ^= c.codePointAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}
