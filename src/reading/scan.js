// Pictures of the pages, one at a time, from the Internet Archive. Nothing
// is asked for until a book is opened.
export const itemOf = (book) => book.scan?.match(/archive\.org\/details\/([^/?#]+)/)?.[1] || null

const waiting = new Map()
export const pictureOf = (item, leaf, wide = 1000) => `https://archive.org/download/${item}/page/leaf${leaf}_w${wide}.jpg`
export const pageLink = (item, leaf) => `https://archive.org/details/${item}/page/leaf${leaf}`

// How many leaves the scan has. The archive counts the covers and any
// colour card too.
export function leavesOf(item) {
  if (!waiting.has(item))
    waiting.set(item, fetch(`https://archive.org/metadata/${item}/metadata/imagecount`)
      .then((r) => r.json())
      .then((r) => +r.result || null)
      .catch(() => (waiting.delete(item), null)))
  return waiting.get(item)
}
// Ask for a picture before it is wanted.
export function expect(url) {
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  return img
}
