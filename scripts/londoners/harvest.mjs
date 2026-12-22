// Fetch catalogue entries for recorded Londoners of the 1590s from The
// National Archives' Discovery catalogue, and keep the fields we use in
// scripts/londoners/catalogue/*.jsonl. Run: node scripts/londoners/harvest.mjs
//
// Two series:
//   PROB 11  wills proved in the Prerogative Court of Canterbury. An entry
//            reads "Will of John Knowles, Haberdasher of London." with the
//            date of probate.
//   REQ 2    pleadings in the Court of Requests. An entry names the parties
//            with their trades and homes, and the matter in dispute.
//
// The catalogue is Crown copyright, reusable under the Open Government
// Licence v3.0. The search is by place word, so an entry is kept only if a
// later step (people.mjs) finds a London place in it.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), 'catalogue')
mkdirSync(out, { recursive: true })
const api = 'https://discovery.nationalarchives.gov.uk/API/search/records'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function page(params) {
  const url = api + '?' + new URLSearchParams(params)
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'catalogue-research-script' } })
      if (!res.ok) throw Error('HTTP ' + res.status)
      return await res.json()
    } catch (e) {
      if (attempt >= 4) throw e
      await wait(3000 * (attempt + 1))
    }
  }
}

async function search(series, word, from, to) {
  const rows = []
  let mark = '*'
  for (;;) {
    const d = await page({
      'sps.recordSeries': series,
      'sps.searchQuery': word,
      'sps.dateFrom': from,
      'sps.dateTo': to,
      'sps.resultsPageSize': '1000',
      'sps.batchStartMark': mark,
      'sps.sortByOption': 'REFERENCE_ASCENDING',
    })
    for (const r of d.records)
      rows.push({ id: r.id, ref: r.reference, dates: r.coveringDates, from: r.numStartDate, to: r.numEndDate, text: r.description })
    process.stderr.write(series + ' ' + word + ': ' + rows.length + ' of ' + d.count + '\n')
    if (!d.nextBatchMark || !d.records.length || rows.length >= d.count) break
    mark = d.nextBatchMark
    await wait(1200)
  }
  return rows
}

const jobs = [
  // Wills proved from October 1593 to the end of 1608.
  ['prob11', 'PROB 11', ['London', 'Southwark', 'Middlesex'], '1593-10-01', '1608-12-31'],
  // Requests suits of 1589 to 1596, and those the catalogue leaves undated
  // within the reign (their range covers these years).
  ['req2', 'REQ 2', ['London', 'Southwark', 'Middlesex'], '1589-01-01', '1596-12-31'],
]
for (const [file, series, words, from, to] of jobs) {
  const seen = new Map()
  for (const w of words) {
    for (const r of await search(series, w, from, to)) if (!seen.has(r.id)) seen.set(r.id, r)
    await wait(1200)
  }
  const rows = [...seen.values()].sort((a, b) => (a.ref < b.ref ? -1 : 1))
  writeFileSync(join(out, file + '.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(file, rows.length)
}
