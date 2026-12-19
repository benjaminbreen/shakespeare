import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
mkdirSync('release', { recursive: true })
for (const [source, script, cssSource, dest] of [
  // The Rose carries its stylesheet and markup in its script, so the same
  // script can open it inside another page. Its page has no stylesheet.
  ['rose.html', 'src/rose/page.js', null, 'The Rose'],
  ['index.html', 'src/main.js', 'src/style.css', 'Shakespeare in Trouble'],
  ['lab.html', 'src/lab/lab.js', 'src/lab/style.css', 'Character Lab'],
]) {
  if (process.argv.includes('--game') && source !== 'index.html') continue
  const out = await build({
    configFile: false,
    build: {
      write: false,
      minify: 'esbuild',
      chunkSizeWarningLimit: 1500,
      rollupOptions: { input: script, output: { format: 'iife', inlineDynamicImports: true } },
    },
  })
  const js = out.output.find((f) => f.type === 'chunk').code
  const html = readFileSync(source, 'utf8')
  const images = {}
  let licenses = readFileSync('node_modules/three/LICENSE', 'utf8')
  for (const name of readdirSync('public/art')) {
    if (name.endsWith('.mp3') && source !== 'index.html') continue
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
  // are already inlined there, and plaster.webp is named only by the lab's
  // stylesheet. The Rose's script declares its own fonts, so its page keeps
  // them. Opened inside the game, the Rose finds the game's fonts and the
  // monsoon-clouds.webp it needs already present.
  for (const file of Object.keys(images))
    if (
      (file.endsWith('woff2') && source !== 'rose.html') ||
      source === 'lab.html' ||
      file === 'plaster.webp'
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
        js.replaceAll('</script', '<\\/script') +
        '</script>\n<!--' +
        licenses.replaceAll('--', '—') +
        '-->',
    )
  writeFileSync('release/' + dest + '.html', page)
  if (source === 'index.html')
    writeFileSync(
      'release/The Writing Lab.html',
      page
        .replace('<body>', '<body data-tour="helen" data-writing="book">')
        .replace('Shakespeare in Trouble · London, 1593', 'The Writing Lab · Shakespeare in Trouble'),
    )
  if (source === 'index.html')
    writeFileSync('release/London and Environs.html', page.replace('<body>', '<body data-tour="city">'))
  if (source === 'index.html')
    writeFileSync(
      'release/A Day in Cheapside.html',
      page
        .replace('<body>', '<body data-tour="city">')
        .replace('Shakespeare in Trouble · London, 1593', 'A Day in Cheapside · October 1593'),
    )
  if (source === 'index.html')
    writeFileSync(
      'release/The Western Walk.html',
      page
        .replace('<body>', '<body data-tour="city" data-stop="west">')
        .replace('Shakespeare in Trouble · London, 1593', 'The Western Walk · October 1593'),
    )
  if (source === 'index.html')
    writeFileSync(
      'release/Will at Home.html',
      page
        .replace('<body>', '<body data-tour="helen">')
        .replace('Shakespeare in Trouble · London, 1593', 'Will at Home · St Helen’s, October 1593'),
    )
  if (source === 'index.html') {
    writeFileSync(
      'release/Essex at Windsor.html',
      page
        .replace('<body>', '<body data-tour="windsor" data-stop="audience" data-audience="13">')
        .replace('Shakespeare in Trouble · London, 1593', 'Essex at Windsor · Saturday, 13 October 1593'),
    )
    for (const [name, tour, stop, title = name] of [
      ['The Magpie', 'magpie', 'start'],
      ['Crosby Place', 'helen', 'crosby'],
      ['Windsor Castle', 'windsor', 'court'],
      ['White Greyhound', 'city', 'greyhound', 'The White Greyhound'],
      ['Pauls Head', 'city', 'paulshead', 'Paul’s Head'],
    ]) {
      const destination = tour === 'city' ? 'room' : 'stop'
      writeFileSync(
        'release/' + name + '.html',
        page
          .replace('<body>', `<body data-tour="${tour}" data-${destination}="${stop}">`)
          .replace('Shakespeare in Trouble · London, 1593', title + ' · October 1593'),
      )
    }
  }
  if (source === 'lab.html')
    writeFileSync('release/The Street.html', page.replace('<body>', '<body data-street>'))
  if (source === 'lab.html')
    writeFileSync('release/Workshop.html', page.replace('<body>', '<body data-workshop>'))
}
