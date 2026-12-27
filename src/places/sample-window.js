// A shop window of any trade, by itself, for the checks. The goods can then
// be looked at without walking to find a shop that has them.
import { windowGoods } from './window-goods.js'
import { counterPiece, newTrades, shelfPiece, windowPieces } from './trade-goods.js'

export const sampleTrades = {
  Mercer: 'mercer', Draper: 'cloth', Haberdasher: 'mercer', Tailor: 'cloth', Broker: 'cloth', Weaver: 'weaver', Grocer: 'grocer', Chandler: 'grocer', Baker: 'bakehouse',
  Fruiterer: 'fruit', Potter: 'potter', Goldsmith: 'goldsmith', Stationer: 'stationer', Scrivener: 'stationer',
  Shoemaker: 'leather', Glover: 'leather', Cutler: 'iron', Smith: 'iron', Butcher: 'meat', Cook: 'meat', Fletcher: 'arrows',
}
export function sampleWindow(b, name, seed = 1, wealth = 0.6) {
  const trade = sampleTrades[name], low = 0.86, l = -1.05, h = 1.05, oak = 0x7d5434
  if (!trade) throw Error('No such trade as ' + name + '. There are ' + Object.keys(sampleTrades).join(', '))
  b.box(0, low - 0.03, -0.05, 2.3, 0.05, 0.75, oak, null, 'wood')
  b.box(0, 1.5, -0.46, 2.3, 2.1, 0.03, 0x6a4a30, null, 'wood')
  for (const s of [-1, 1]) b.box(s * 1.13, 1.2, -0.05, 0.06, 2.4, 0.75, oak, null, 'wood')
  b.box(0, 2.42, 0.02, 2.4, 0.05, 1.1, oak, null, 'wood')
  if (!newTrades.includes(trade)) {
    b.rod([l, 2.05, -0.18], [h, 2.05, -0.18], 0.012, oak, 6)
    b.box(0, 1.5, -0.3, 2.2, 0.025, 0.24, oak, null, 'wood')
    windowGoods(b, { trade, name, seed, wealth }, { l, h, low, high: 2.25, lip: 0.28, back: -0.4, rail: 2.05, shelf: 1.4955 })
    return
  }
  windowPieces(b, { trade, entry: { name }, seed, frame: oak }, l, h, low - 0.035)
  b.box(0, 1.35, -0.3, 2.2, 0.03, 0.3, oak, null, 'wood')
  for (let i = 0; i < 5; i++) b.local(0, 0, -0.3, 0, () => shelfPiece({ b, o: { trade, name } }, -0.84 + i * 0.42, 1.365, i, 0.34))
  b.box(0, 0.4, 0.6, 1.4, 0.05, 0.6, oak, null, 'wood')
  b.local(0, 0.425, 0.6, 0, () => counterPiece({ b, o: { trade, name }, s: 1, box: (x, y, z, w, h, d, c, skin, rot) => b.box(x, y, z, w, h, d, c, rot, skin) }))
}
