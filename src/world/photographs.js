// Photographed surfaces: timber, limewash, stone, brick, tile, paving, earth
// and cloth. Each is two pictures, the colour and the relief. The relief
// holds the slope to the right in red and upward in green, and in blue how
// far down a point lies: 1 on the face, 0 at the bottom of a joint.
// scripts/surfaces/README.md says where they come from and how they are made.
import * as T from 'three'

// A page opened from a file carries its pictures inside it (portable.mjs).
export const artwork = (name) => globalThis.window?.art?.[name] || '/art/' + name
const inPage = typeof document !== 'undefined'
const waiting = new Set()
// Resolves when every picture asked for so far has arrived, or has failed.
export const photographsReady = async () => {
  while (waiting.size) await Promise.all(waiting)
}
export const photographsPending = () => waiting.size

async function decode(url, size, imageOrientation = 'flipY') {
  const blob = await (await fetch(url)).blob()
  const half = size === 'half' ? await createImageBitmap(blob) : null
  const options = { imageOrientation, premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  if (half) Object.assign(options, { resizeWidth: half.width / 2, resizeHeight: half.height / 2, resizeQuality: 'high' })
  return createImageBitmap(blob, options)
}

// Until its picture comes the texture is one flat colour. The card gives a
// texture its size once, so it is let go before the picture takes its place.
export function photograph(name, { colour = false, flat = '#8080ff', anisotropy = 8 } = {}) {
  const map = new T.Texture()
  map.name = name
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = anisotropy
  map.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace
  if (!inPage) return map
  const blank = document.createElement('canvas')
  blank.width = blank.height = 4
  const g = blank.getContext('2d')
  g.fillStyle = flat
  g.fillRect(0, 0, 4, 4)
  map.image = blank
  map.needsUpdate = true
  const small = matchMedia('(pointer: coarse)').matches
  const job = decode(artwork(name), small && 'half')
    .then((bitmap) => {
      map.dispose()
      map.image = bitmap
      map.needsUpdate = true
      // The card has its own copy, and only the street's renderer draws the
      // buildings. A lost context reloads the page.
      map.onUpdate = () => {
        map.onUpdate = null
        bitmap.close()
      }
    })
    .catch((error) => console.warn('No picture for ' + name, error))
    .finally(() => waiting.delete(job))
  waiting.add(job)
  return map
}

// The average colour of each building swatch, for the moment before it
// arrives. `lift` undoes the half strength at which pale timber is kept.
const flats = { wood: '#a5a197', stone: '#beb194', plaster: '#f7f1e1', brick: '#a8725a', tiles: '#8f4e37', cobble: '#9a8c77', earth: '#d7cfbf' }
export const lift = { wood: 2 }
export const swatch = (key) => ({
  map: photograph(`photo-${key}.webp`, { colour: true, flat: flats[key] }),
  relief: photograph(`photo-${key}-relief.webp`),
})

// Squares one above another in a single picture, for the card to read by
// number as one stack. Until it comes every square is flat grey.
export function photographStack(name, size, count) {
  const map = new T.DataArrayTexture(new Uint8Array(4 * count).fill(128), 1, 1, count)
  map.name = name
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  if (!inPage) return map
  const small = matchMedia('(pointer: coarse)').matches
  const edge = small ? size / 2 : size
  const job = decode(artwork(name), small && 'half', 'none')
    .then((bitmap) => {
      const canvas = document.createElement('canvas')
      canvas.width = edge
      canvas.height = edge * count
      const g = canvas.getContext('2d', { willReadFrequently: true })
      g.drawImage(bitmap, 0, 0)
      bitmap.close()
      map.dispose()
      map.image = { data: new Uint8Array(g.getImageData(0, 0, edge, edge * count).data.buffer), width: edge, height: edge, depth: count }
      // Kept, unlike the buildings' pictures. Will's likeness, the portrait in
      // the writing room and the rehearsal each send it to a card of their own.
      map.needsUpdate = true
    })
    .catch((error) => console.warn('No picture for ' + name, error))
    .finally(() => waiting.delete(job))
  waiting.add(job)
  return map
}
