import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { pages } from './scripts/pages.mjs'
import { buildInfo, stamp } from './scripts/build-info.mjs'

const info = buildInfo()
const time = new Date().toISOString()
mkdirSync('release', { recursive: true })
const bundle = async (input) => {
  const out = await build({
    configFile: false,
    build: {
      write: false,
      minify: 'esbuild',
      chunkSizeWarningLimit: 1500,
      rollupOptions: { input, output: { format: 'iife', inlineDynamicImports: true } },
    },
  })
  return out.output.find((f) => f.type === 'chunk').code
}
// A page opened as a file cannot load a worker from beside it, so the game
// carries the text of the one that cuts the crowd's clothes (town/crowd/store.js).
const tailors = await bundle('src/town/crowd/worker.js')
for (const [source, script, cssSource] of [
  // The Rose carries its stylesheet and markup in its script, so the same
  // script can open it inside another page. Its page has no stylesheet.
  ['rose.html', 'src/rose/page.js', null],
  ['index.html', 'src/main.js', 'src/style.css'],
  ['lab.html', 'src/lab/lab.js', 'src/lab/style.css'],
]) {
  if (process.argv.includes('--game') && source !== 'index.html') continue
  const js = await bundle(script)
  const html = stamp(readFileSync(source, 'utf8'), info, time)
  const images = {}
  let licenses = readFileSync('node_modules/three/LICENSE', 'utf8')
  for (const name of readdirSync('public/art')) {
    if (name.endsWith('.mp3') && source === 'lab.html') continue
    const file = readFileSync('public/art/' + name)
    if (name.endsWith('.txt')) licenses += '\n' + file.toString()
    else
      images[name] =
        'data:' +
        (name.endsWith('.woff2') ? 'font/woff2' : name.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp') +
        ';base64,' +
        file.toString('base64')
  }
  if (source === 'index.html')
    for (const [name, type] of [
      ['quill.jpg', 'image/jpeg'],
      ['quill.mp4', 'video/mp4'],
    ]) {
      images[name] = 'data:' + type + ';base64,' + readFileSync('src/writing/art/' + name).toString('base64')
    }
  const css = cssSource && readFileSync(cssSource, 'utf8').replace(/\/art\/([\w.-]+)/g, (_, name) => images[name])
  // window.art keeps what scripts load. Fonts named by a page's stylesheet
  // are already inlined there, and plaster.webp and opening.webp are
  // named only by a stylesheet. The Rose's script declares its own fonts, so its page keeps
  // them. Opened inside the game, the Rose finds the game's fonts and the
  // monsoon-clouds.webp it needs already present.
  for (const file of Object.keys(images))
    if (
      (file.endsWith('woff2') && source !== 'rose.html') ||
      // The workshop needs only the photographs and swatches, for clothes and for its street.
      (source === 'lab.html' && !/^(photo|painted)-/.test(file)) ||
      file === 'plaster.webp' ||
      file === 'opening.webp'
    )
      delete images[file]
  const styled = css ? html.replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>') : html
  const page = styled
    .replace(
      /<script type="module".*?<\/script>/,
      () =>
        '<script>window.art=' +
        JSON.stringify(images) +
        ';' +
        (source === 'index.html' ? 'window.crowdWorker=' + JSON.stringify(tailors).replaceAll('</script', '<\\/script') + ';' : '') +
        js.replaceAll('</script', '<\\/script') +
        '</script>\n<!--' +
        licenses.replaceAll('--', '—') +
        '-->',
    )
  for (const [name, attributes, title] of pages[source]) {
    let copy = attributes ? page.replace('<body>', '<body ' + attributes + '>') : page
    if (title) copy = copy.replace('Shakespeare in Trouble · London, 1593', title)
    writeFileSync('release/' + name + '.html', copy)
  }
}
