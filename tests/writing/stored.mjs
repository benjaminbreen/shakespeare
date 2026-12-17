// Where the writing ledger lives in a page's storage, for the browser tests.
import { liveKey } from '../../src/world/save.js'
export const ledgerKey = liveKey('writing')
// Use inside page.evaluate / waitForFunction with ledgerKey as the argument.
export const ledgerIn = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.d ?? null, ledgerKey)
