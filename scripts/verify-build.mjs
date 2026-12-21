import { readFileSync } from 'node:fs'
import { buildInfo, verify } from './build-info.mjs'
import { pages } from './pages.mjs'

const expected = buildInfo()
const read = (file) => readFileSync(file, 'utf8')
let count = 0
for (const [source, outputs] of Object.entries(pages)) {
  verify(read('dist/' + source), expected, source)
  for (const [name, attributes, title] of outputs) {
    const file = 'release/' + name + '.html'
    const html = read(file)
    verify(html, expected, file)
    if (attributes && !html.includes('<body ' + attributes + '>')) throw Error('Wrong destination in ' + file)
    if (title && !html.includes('<title>' + title + '</title>')) throw Error('Wrong title in ' + file)
    count++
  }
}
console.log('Verified ' + Object.keys(pages).length + ' web pages and ' + count + ' standalone pages against ' +
  expected.revision.slice(0, 9) + (expected.dirty ? ' with local edits' : '') + '.')
