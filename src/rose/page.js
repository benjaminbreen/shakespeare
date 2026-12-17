// The Rose as a page of its own. Leaving goes to the game on Bankside,
// carrying Will's appearance in the address as it came.
import { openRose } from './stage.js'

const game = (location.protocol === 'file:' ? 'Shakespeare in Trouble.html' : 'index.html') + '?place=bank' + location.hash
const rose = openRose({ back: game, leave: () => (location.href = game) })
if (location.search.includes('check')) window.roseTest = rose.state
