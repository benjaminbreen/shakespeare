// Shared by Vite and the portable builder. No Git commands run in the game.
import { execFileSync } from 'node:child_process'
import { sep } from 'node:path'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'

function git(...args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

// Include uncommitted edits and untracked inputs. Two local builds can have
// the same Git revision but very different streets or controls.
const inputs = [
  'src', 'public', 'scripts', 'index.html', 'lab.html', 'rose.html',
  'package.json', 'package-lock.json', 'vite.config.js', 'portable.mjs',
  'release/Rose measurements.csv', 'Crosby-and-Windsor.md', 'Windsor-court.md',
  'London-sources.md', 'Rose-records.md',
]
function fingerprint(paths) {
  const hash = createHash('sha256')
  function visit(file) {
    const data = readFileSync(file)
    hash.update(file + '\0' + data.length + '\0').update(data)
  }
  for (const path of paths) {
    if (statSync(path).isFile()) visit(path)
    else for (const entry of readdirSync(path, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name !== '.DS_Store')
      .map((e) => e.parentPath.split(sep).join('/') + '/' + e.name).sort()) visit(entry)
  }
  return hash.digest('hex')
}

export function buildInfo() {
  const head = git('rev-parse', '--verify', 'HEAD')
  const revision = head || process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA
  const dirty = head && git('--no-optional-locks', 'status', '--porcelain', '--untracked-files=all', '--', ...inputs) !== ''
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version
  return {
    version,
    revision: /^[a-f0-9]{40,64}$/.test(revision) ? revision : 'local',
    dirty: !!dirty,
    source: fingerprint(inputs),
  }
}

export function stamp(html, info, time = new Date().toISOString()) {
  const revision = info.revision.slice(0, 9) + (info.dirty ? ' + edits' : '')
  const date = time.slice(0, 16).replace('T', ' ') + ' UTC'
  const label = 'Build ' + info.version + ' · ' + revision + ' · ' + date
  const id = encodeURIComponent(JSON.stringify({ ...info, time }))
  const meta = '<meta name="game-build" content="' + label + '" data-build="' + id + '">'
  return html.replace('</head>', meta + '\n</head>')
}

export function verify(html, expected, file) {
  const id = html.match(/<meta name="game-build" [^>]*data-build="([^"]+)"/)?.[1]
  const actual = id && JSON.parse(decodeURIComponent(id))
  if (!actual || !Number.isFinite(Date.parse(actual.time)) ||
    Object.keys(expected).some((key) => actual[key] !== expected[key])) {
    throw Error(file + ' is missing its build label or is out of date. Run npm run build.')
  }
  return actual
}
