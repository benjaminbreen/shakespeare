// At the inn, anything Will carries is at risk until he gets back to the
// street. He decides when to leave. The next company brings its own things.
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { deskNoise, streetSound } from '../sound.js'
import { lodgings, lot } from './fortunes.js'
import { duel } from './dagger.js'

const { abs, sin, cos, atan2, min } = Math
const records = save.section('magpie')

export function magpie({ root, yard, recipe }, game) {
  const record = { escapes: 0, clean: 0, ...records.read() }
  const { say, will } = game
  const guard = duel({ root, will, say, caught })
  let g, layout, hidden, listening, elapsed, quietRun, crossed, done, day
  function start(current) {
    g = current
    day = clock.day()
    layout = lodgings(lot(g.seed, day, 'inn', record.escapes), record.lastOwner, record.lastDesk)
    crossed = done = hidden = false
    listening = elapsed = 0
    quietRun = true
    guard.reset(layout.seed)
    g.thief?.reset()
  }
  function retry() {
    game.close()
    game.place(...recipe.start)
    start(g)
  }
  function caught() {
    g.thief?.caught('Ned')
    retry()
    say('Ned puts you out. The goods are back inside.')
  }
  function escape() {
    if (done || !g.thief.count) return
    done = true
    const { coins, leaves, items } = g.thief.keep(quietRun)
    record.escapes++
    record.lastOwner = layout.owner
    record.lastDesk = layout.spots.find((s) => s.id === 'desk').item.entry.id
    if (quietRun) record.clean++
    record.best = Math.min(record.best ?? Infinity, elapsed)
    records.write(record)
    deskNoise('page')
    const leaf = items.find((i) => i.entry)?.entry
    const names = items.map((i) => i.entry?.title || i.label + ' · ' + i.pence + 'd')
    game.display(
      'evidence',
      'The Magpie &nbsp; · &nbsp; ' + (quietRun ? 'Unseen' : 'Recognised'),
      leaf?.title || 'Out through the green gate',
      (leaf ? '<p>' + leaf.text + '</p>' : '') +
        '<p>' +
        names.join('<br>') +
        '</p><p class="aside">' +
        (coins ? '+' + coins + 'd to your purse. ' : '') +
        (leaves.length
          ? 'New in your book · ' + leaves.join(' · ') + '. '
          : leaf
            ? 'A second copy sold for 2d. '
            : '') +
        (crossed ? 'Across by the rope. ' : '') +
        elapsed.toFixed(1) +
        ' seconds · ' +
        record.clean +
        ' unseen escapes</p>',
      [
        ['See who’s lodging here now', retry],
        ['Out to Bishopsgate Street', () => game.visit('helen', 'magpie')],
        ['Return to Will’s desk', () => game.visit('helen', 'desk')],
        [
          'Read the commonplace book',
          () => {
            game.close()
            g.writing.book()
          },
        ],
      ],
    )
  }
  function offers(current, offer) {
    if (guard.locked || g.thief?.busy) return
    if (current.p.z > 13.45 && abs(current.p.x) < 2.1) {
      if (done) offer('See the new lodgers', retry)
      else if (g.thief?.count) offer('Escape with the goods', escape)
      else offer('Out to Bishopsgate Street', () => game.visit('helen', 'magpie'))
    }
  }
  function listen(dt) {
    if (!hidden || g.moving > 0.18 || guard.down || guard.danger || g.thief.busy) {
      listening = 0
      return
    }
    listening += dt
    if (listening >= 3.15 && !record.heard) {
      g.writing.houseEntry(
        {
          id: 'house-magpie-ned',
          witness: 'Ned',
          kind: 'voice',
          title: 'The watchman’s fee',
          text: '“He owes me sixpence for watching the door and a shilling for keeping my mouth shut.”',
          place: 'The Magpie',
          tags: ['debt', 'overheard', 'secret'],
          rarity: 'rare',
          source: 'Imagined conversation',
        },
        true,
      )
      deskNoise('dip')
      record.heard = true
      records.write(record)
    }
  }
  function update(t, dt, current) {
    const { p, moving, walker: s, thief } = current
    const grip = s.motion.grip
    if (!current.mode && !done) {
      if (clock.day() !== day && !thief.count && !thief.busy) start(current)
      elapsed += dt
      const quiet = !!current.writing?.field.sneaking() && !s.motion.air && moving < 1.35
      const cover = quiet && p.z < -12.24 && p.z > -13.98 && p.x > 2.23 && p.x < 4.7
      if (cover !== hidden) streetSound('bump', 0.3, 0)
      hidden = cover
      if (hidden && moving < 0.18 && !thief.busy) {
        const bearing = atan2(2.24 - p.x, -10.5 - p.z) - s.angle
        s.angle += atan2(sin(bearing), cos(bearing)) * (1 - Math.exp(-6 * dt))
        will.root.rotation.y = s.angle
      }
      if (grip?.kind === 'hang' && grip.crossed) crossed = true
      guard.update(dt, current, { hidden, quiet })
      if (guard.danger || guard.down) quietRun = false
      listen(dt)
    }
    yard.hidden = hidden
    yard.busy = guard.locked || (guard.danger && !hidden)
    yard.update(t, current.mode ? 0 : dt, {
      hidden,
      boxed: layout.boxed,
      open: thief.open,
      reaching: !!grip?.rope,
      angle: grip?.kind === 'swing' ? -grip.edge.nz * grip.angle : undefined,
    })
  }
  function cue(route) {
    if (done) return { text: 'Safe at the gate' }
    if (hidden) {
      if (guard.danger) return { text: 'Hidden  ·  Wait for him to move on' }
      if (guard.down) return { text: 'Hidden behind the arras' }
      if (listening > 4.8 || g.thief.has('cloth')) {
        const pos = guard.actor.root.position
        const back = pos.x < 2.7 && pos.x > 0.7 && sin(guard.actor.root.rotation.y) < -0.85
        return { text: back ? 'His back is turned  ·  Slip out' : 'Hidden  ·  Watch for his turn' }
      }
      return {
        text:
          listening < 1.1
            ? 'Hidden  ·  Listen…'
            : listening < 2.2
              ? '“He owes me sixpence for watching the door…”'
              : '“…and a shilling for keeping my mouth shut.”',
        meter: min(1, listening / 3.15),
      }
    }
    const grip = g.walker.motion.grip
    if (grip?.kind === 'slip') return route
    if (
      guard.hint &&
      (guard.danger ||
        guard.locked ||
        guard.option ||
        (g.walker.y >= 2.1 && g.p.z < -6) ||
        (!route?.text && g.p.z < -5))
    )
      return { text: guard.hint, meter: guard.meter, danger: guard.danger }
    if (grip?.kind === 'hang' && grip.edge.name === 'gallery' && g.thief.locked) {
      const k = layout.spots.find((s) => s.edge)
      const side = k.point.x > 0 ? 'right' : 'left'
      const corner = k.angle && !grip.edge.nx
      return {
        text:
          (corner
            ? 'Turn the ' + side + ' corner'
            : grip.edge.nx
              ? 'Follow the brass key'
              : 'Key on the ' + side) +
          '  ·  ' +
          route.axis +
          '  Shimmy',
      }
    }
    if (route?.text || grip) return route
    if (g.thief.count) return { text: g.p.z < 11 ? 'Keep looking or leave by the green gate' : '' }
    if (g.p.z < -11.7 && g.p.x > 2) return { text: 'Z  Hide behind the arras' }
    return {
      text:
        g.p.z < -5
          ? 'Slip behind the red hanging or try the desk'
          : 'Z  Look for valuables  ·  Take any route',
    }
  }
  return {
    update,
    offers,
    start,
    cue,
    free: guard.free,
    dispose: guard.dispose,
    peek: () =>
      hidden && {
        eye: [0.28, 1.96, -13.48],
        aim: [g.p.x, 1.15, g.p.z + 0.64],
        fov: 57,
        subject: true,
      },
    key: (key, current) =>
      !done &&
      !current.thief.busy &&
      guard.key(key, current, { hidden, quiet: current.writing.field.sneaking() }),
    guard,
    get layout() {
      return layout
    },
    get done() {
      return done
    },
    get hidden() {
      return hidden
    },
    get locked() {
      return !done && guard.locked
    },
    get objective() {
      return done
        ? 'Safe at the gate'
        : g.thief.count
          ? 'Green gate  ·  ' + g.thief.count + ' taken'
          : layout.owner + '’s room'
    },
    debug: () => ({
      ...record,
      hidden,
      done,
      crossed,
      quietRun,
      boxed: layout.boxed,
      seed: layout.seed,
      locked: g.thief.locked,
      taken: g.thief.count > 0,
      guard: guard.debug(),
    }),
  }
}
