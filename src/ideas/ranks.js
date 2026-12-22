// The three ranks of an idea, from what anyone would say to what only he
// would. The ledger has always called them ordinary, rare and special, and
// still does in what it saves.
import { tiers, rankNames, marks } from '../writing/inspirations.js'
export const ranks = tiers.map((key) => ({ key, rarity: key === 'ordinary' ? 'common' : key, name: rankNames[key], mark: marks[key] || '·' }))
