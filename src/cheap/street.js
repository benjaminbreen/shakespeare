import { decks, staging } from '../play/scaffold.js'
import { catAtCheap } from '../play/cat.js'
import { label } from './households.js'
import * as T from 'three'
import { waterBearer } from '../west/water.js'
import { looseSheet } from '../west/sheet.js'
import { pose, performer } from '../lab/performance.js'
import { DT, delta, gestures, clamp } from '../lab/encounter.js'
import { notebook, pack, readFrame } from '../lab/memories.js'
import { city } from './clock.js'
import { heightAt } from '../world/ground.js'
import { distance, point } from './course.js'
import { market } from './market.js'
import { business } from '../town/trade.js'
import { chat, records } from './tales.js'
import { creatures } from '../things/catalogue.js'
import { S } from '../settings.js'
import { town } from '../town/index.js'
import { quarterOf } from '../london/city.js'
import { limitsFor, inside } from '../world/limits.js'
const { sin, cos, hypot, abs, min, max, atan2 } = Math
const $ = (id) => document.getElementById(id)
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
function purse() {
  const g = new T.Group()
  function add(geo, x, y, z, c) {
    const mesh = new T.Mesh(geo, new T.MeshPhongMaterial({ color: c, shininess: 24, specular: 0x482316 }))
    mesh.castShadow = true
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const gold = 0xf6c054
  add(new T.SphereGeometry(0.107, 13, 9), 0, 0, 0, 0xbc191e).scale.set(1.03, 1.11, 0.87)
  add(new T.CylinderGeometry(0.082, 0.055, 0.064, 10), 0, 0.107, 0, 0x9b1519)
  add(new T.CylinderGeometry(0.074, 0.077, 0.019, 12), 0, 0.089, 0, gold)
  add(new T.TorusGeometry(0.064, 0.009, 6, 13), 0, 0.157, 0, gold)
  add(new T.CylinderGeometry(0.006, 0.011, 0.24, 5), 0.072, -0.016, -0.067, gold).rotation.z = 0.14
  add(new T.CylinderGeometry(0.014, 0.039, 0.088, 9), 0.092, -0.168, -0.073, gold)
  return g
}
export function journal(say, clips = notebook(() => {}, say)) {
  return {
    memories: {},
    leaves: [],
    lines: [],
    clips,
    save(s, q) {
      if (!records[q.source] || this.lines.some((r) => r.line === q.line)) return
      this.lines.unshift({ name: s.name, title: s.title, line: q.line, source: q.source })
      this.lines.length = Math.min(64, this.lines.length)
    },
  }
}
// The City: Cheapside, the western walk and the hill down to Paul's
// Wharf. Its people run on the shared town engine (src/town/); what is
// here is the City's own: its story's things and panel, the evidence and
// the gesture films.
export function street(place, actor, shadow, wardrobe, book, ui, preparedMarket) {
  const { say, display, close } = ui
  const { clips } = book
  let film = null,
    selectTime = -99,
    bumped = ''
  const coin = purse()
  const marketLimits = limitsFor('city')
  const people = town({
    site: place,
    inventoryInSnapshot: true,
    ...city({
      seed: place.seed,
      player: actor.profile,
      wardrobe,
      memories: book.memories,
      solids: place.blocks,
      hear: (s, q) => book.save(s, q),
      record: (a) => clips.record(a),
      hit(sim, e) {
        const s = sim.people[e.source]
        clips.meet(sim, { ...e, cheapside: s.name })
        selectTime = sim.clock
        bumped = gestures[e.kind][0]
        people.effect('bump', s)
      },
      announce: say,
    }),
    // Where Will may walk on past the edge of the market's rectangle.
    beyond: place.open,
    saved: ui.saved?.world,
    root: place.root,
    actor,
    shadow,
    ui,
    ground: {
      height: heightAt,
      // Beyond the market's rectangle the surveyed houses, garden walls and
      // trees are solid to Will through the place's own test, as on every
      // other walk. Inside it the blocks above already are.
      free: (x, z, r, y) => inside(marketLimits, x, z) || !ui.footing || ui.footing(x, z, r, y),
      room: place.roomAt,
      // The passage under the tower at the west end counts as indoors.
      covered: (x, z) => Math.abs(x) < 6 && Math.abs(z + 73.5) < 1.5,
    },
    entries: place.entries,
    climb: { ladders: staging, hurdles: decks, course: { decks: [...decks, ...place.entries.decks] } },
    trade: (figure, s) => (s.job === 'water' ? waterBearer(figure) : business(figure, s.job, s.d.slot, { herbs: s.d.name === 'Joan', sings: s.d.name === 'Rose' })),
    card: (s) => ({
      kind: proper(s.title || s.job || 'Londoner'),
      name: s.name,
      note: s.resident ? label(s) : '',
    }),
    talk: (s) => talk(s),
    scene: {
      cutaway: (dt) => !!film && (playFrame(dt), true),
      released(s, f) {
        if (coin.parent === f.actor.hips) coin.removeFromParent()
      },
      warped() {
        clips.reset()
        selectTime = -99
      },
      step() {
        const was = tabby.c?.state
        tabby.update(sim.clock, DT, will, world.dog, will.props.items)
        if (was !== 'flee' && tabby.c?.state === 'flee' && sim.clock > nextMew) {
          effect('mew', tabby.c)
          nextMew = sim.clock + 17
        }
      },
      frame(steps, eye, away) {
        if (!away) sound()
        leaf.update()
        equip()
        life.update(sim.clock, DT * steps, will, world.dog, world.alarm, [...people.onStreet, tabby.c], world.period)
      },
      reach: () => leaf.near(),
      pull: (s) =>
        s === leaf.peter && leaf.state.status === 'carry'
          ? 1.08
          : s === score.thief && world.active() && !world.period
            ? 1.48
            : s === sim.byName.James && score.stage === 'return'
              ? 1.09
              : 0,
      offer(s) {
        if (score.stage === 'return' && s.name === 'James') return 'Return the purse'
        if (s === leaf.peter && leaf.state.status === 'carry') return 'Give Peter his sheet'
        if (world.active() && !world.period && s === score.thief) return 'Call out the red purse'
      },
      things(out) {
        if (world.active() && !world.period)
          out.push({ x: world.dog.x, y: 0.3, z: world.dog.z, r: 0.34, thing: creatures.dog })
        if (tabby.c) out.push({ x: tabby.c.x, y: tabby.c.y + 0.16, z: tabby.c.z, r: 0.22, beast: tabby.c, thing: creatures.cat })
        out.push(...life.things())
        quarterOf('city')?.things(out)
        for (const flock of life.flocks)
          if (flock.mesh.visible)
            for (const o of flock.birds)
              out.push({ x: o.x, y: (o.y || 0) + 0.09, z: o.z, r: 0.17, beast: o, aloft: !!o.flight, thing: creatures.pigeon })
      },
    },
  })
  if (ui.saved && !people.restored) say('This earlier save could not be opened.')
  const { world, moves, props, restored } = people
  const { sim, score, will } = world
  const { crowd: group, things: animals } = people.groups
  const life = market(animals, place.seed, preparedMarket)
  life.attach(sim, people.effect, () => world.layout)
  // The surveyed streets beyond the market share this town (london/layers.js).
  const quarter = quarterOf('city')
  // The people of the surveyed streets speak to Will as the market's own
  // people do: the camera goes to their face and the panel holds the line.
  const converse = (s, line, choices = []) => {
    people.attend(s)
    ui.portrait(people.figure(s).actor)
    display('speech', s.title, s.name, '<p>“' + esc(line) + '”</p>', [...choices, ['Leave', close]])
  }
  quarter?.attach({ sim, town: people, world, effect: people.effect, layout: () => world.layout, root: animals, will, hour: () => world.period, seed: place.seed, converse })
  const tabby = catAtCheap(animals)
  let nextMew = 0
  const leaf = looseSheet(animals, world, book, ui, people.effect)
  const proper = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const effect = people.effect
  const pane = $('cheap'),
    sign = $('finder'),
    job = $('hue'),
    collect = $('keepAct')
  pane.hidden = false
  document.body.classList.add('cheap')
  $('streetNotes').onclick = () => notes()
  $('whistle').onclick = () => world.whistle()
  collect.onclick = keep
  const inWest = () => will.z < -19 && score.stage !== 'return'
  job.onclick = () => (inWest() ? bookTrail() : brief())
  // Will has left the City by the river, or come back. While he is away
  // the street keeps its people and leaves the page alone.
  let absent = false
  const caption = () => ($('county').textContent = ['Market morning', 'Sundown', 'Moonlight'][world.period])
  function day(period) {
    const layout = people.day(period)
    ui.layout?.(layout)
    place.booths.visible = period === 0
    if (!absent) caption()
    return layout
  }
  // The purse goes with whoever has it: James, the thief, then Will.
  function equip() {
    const carrier = score.stage === 'chase' ? score.thief : score.stage === 'return' ? will : sim.byName.James
    people.favour(carrier === will ? null : carrier)
    const f = people.drawn(carrier)
    if (!f) {
      coin.visible = false
      return
    }
    const hip = f.actor.hips
    if (coin.parent !== hip) hip.add(coin)
    coin.visible = !carrier.away && (!world.period || score.stage !== 'chase')
    const swinging = 0.083 * sin(sim.clock * 7.1) * clamp(carrier.speed)
    coin.position.set(0.21, -0.09, -0.114)
    coin.rotation.set(0.09 + swinging, 0.58, -0.18 + swinging)
  }
  // The smith and the conduit. The clock now sounds the parish bells.
  const sources = [
    ['hammer', -7.7, -4, 4.3],
    ['water', -0.4, -46, 1.29],
  ]
  const lastSound = [-10, -10]
  function sound() {
    for (const [i, [name, x, z, interval]] of sources.entries()) {
      if (
        sim.clock > lastSound[i] + interval &&
        hypot(x - will.x, z - will.z) < 15 &&
        (!world.period || name !== 'hammer')
      ) {
        lastSound[i] = sim.clock
        effect(name, { x, z })
      }
    }
  }
  // Leaving puts the street's own panel out of sight, and coming back
  // shows it and the time of day again.
  function leave(on = true) {
    absent = on
    pane.hidden = on
    document.body.classList.toggle('cheap', !on)
    if (!on) caption()
    else sign.hidden = collect.hidden = true
    people.leave(on)
  }
  function speak(s, line, choices, source = chat[s.name][0]) {
    people.attend(s)
    ui.portrait(people.figure(s).actor)
    const buttons = [...choices, ['Leave', close]]
    display(
      'speech',
      s.title,
      s.name,
      '<p>“' + esc(line) + '”</p><p class="aside">' + esc(label(s)) + '</p>',
      buttons,
    )
    book.save(s, { line, source })
  }
  function talk(s) {
    const mem = s.memory
    const [source, line, reply, comeback] = chat[s.name]
    const again = mem.visits++ > 0
    mem.greet = sim.clock + 37
    s.stay = sim.clock + 1.23
    const choices = []
    if (
      [
        'Agnes',
        'Kit',
        'Francis',
        'Dorcas',
        'Bet',
        'Ralph',
        'Luke',
        'Doll',
        'Matthew',
        'Gilbert',
        'Peter',
        'Edmund',
      ].includes(s.name)
    ) {
      choices.push([
        'Ask the way to the White Greyhound.',
        () =>
          speak(
            s,
            will.z > -55
              ? 'West, past the broken Cross. Go left of the conduit and keep the little church on your right. Then look across the yard for a white dog on red.'
              : 'Stand by the outdoor pulpit with the great church behind you. Look for a white dog on a red board across the yard.',
            [],
            'dedication',
          ),
      ])
    }
    if (s === leaf.peter && leaf.state.status === 'carry') {
      speak(
        s,
        'My Venus! You haven’t read the margins, have you?',
        [['Give it back. Why did you change the colour?', () => leaf.returnPage(s, speak)]],
        'firstLines',
      )
      return
    }
    const J = s.name === 'James'
    if (score.stage === 'return' && J) {
      speak(
        s,
        'There’s my tassel! You have it safe?',
        [
          [
            'Put the purse back in his hand.',
            () => {
              world.finish()
              speak(s, 'Every penny! If ever you need a witness, find James at the Cross.', [], 'singing')
            },
          ],
        ],
        'singing',
      )
      return
    }
    if (!world.period && world.active() && s === score.thief) {
      speak(
        s,
        'Softly, Will. You saw a purse. You never saw me take it.',
        [
          [
            'Ask for it quietly.',
            () => {
              world.resolve()
              mem.favour += 2
              speak(s, 'Then say you found it. The clerk waits by the singers.', [], 'singing')
            },
          ],
          [
            'Call the street to witness.',
            () => {
              world.resolve()
              mem.wrong++
              speak(s, 'Here! Take it. A dozen eyes upon me and not one saw how I came by it.', [], 'singing')
            },
          ],
        ],
        'singing',
      )
      return
    }
    if ((s.name === 'Miles' || s.name === 'Joan') && world.period < 2 && !world.row.decision) {
      choices.push([
        'Hear the quarrel over the shop door.',
        () => {
          speak(
            s,
            s.name === 'Joan'
              ? 'Miles says I must stand ten feet from his door. How am I to sell apples if I am to stand in the air?'
              : 'The goldsmiths want ten feet of clear ground. My customers must climb over Joan’s basket! What say you?',
            [
              ['Ask Joan to shift her basket.', () => settle('move')],
              ['Stand up for Joan’s place.', () => settle('stay')],
              ['Sell the apples on a silver dish together.', () => settle('share')],
            ],
            'fruit',
          )
        },
      ])
    }
    if (mem.wrong) {
      choices.push([
        'Offer an apology for the knock.',
        () => {
          mem.wrong = 0
          mem.favour++
          speak(s, 'There, we are even. Mind how you go.', [], 'neighbours')
        },
      ])
    }
    if (world.active() && !world.period) {
      const witness = ['Ned', 'Rose', 'James', 'Dick', 'Robin', 'Giles', 'Hodge', 'Miles', 'Tom'].includes(
        s.name,
      )
      choices.push([
        'Ask about the missing purse.',
        () => {
          speak(
            s,
            witness
              ? world.seek()
              : 'Ask the singers by the bookshop. Or whistle for the little spotted dog.',
            [],
            'singing',
          )
        },
      ])
      if (['Dick', 'Giles', 'Robin'].includes(s.name))
        choices.push([
          'Accuse ' + s.name + ' in front of the others.',
          () => {
            score.wrong++
            mem.wrong++
            speak(
              s,
              'Search me, then. Empty as a church on a wet Monday. I shall remember you.',
              [],
              'singing',
            )
          },
        ])
    }
    if (s.name === 'Ned' && score.stage === 'done' && !world.period) {
      choices.push([
        'Ask for another performance.',
        () => {
          world.again()
          close()
          say('The singers are gathering a new crowd.')
        },
      ])
    }
    choices.push([
      reply,
      () => {
        mem.favour++
        if (s.name === 'Ned') {
          mem.news = 1
          mem.shared = true
        }
        speak(s, comeback, [], source)
      },
    ])
    if (!mem.news && s.name !== 'Ned' && book.lines.some((q) => q.source === 'apparel')) {
      choices.push([
        'Pass on the tale of the pawned costumes.',
        () => {
          mem.news = 1
          mem.shared = true
          mem.favour++
          speak(s, 'A king in his shirt! Wait till I tell ' + s.friend + '.', [], 'apparel')
        },
      ])
    }
    function settle(choice) {
      const line = world.mediate(choice)
      const source = choice === 'stay' ? 'Miles' : 'Joan'
      const response =
        source === s.name
          ? line
          : choice === 'stay'
            ? 'Bless you, Will. I shall keep my place.'
            : choice === 'move'
              ? 'At last, a clear way to my counter.'
              : 'I have just the dish for it.'
      speak(s, response, [], 'fruit')
    }
    const welcome = mem.wrong
      ? 'You again. Keep your elbows to yourself. '
      : again && mem.favour
        ? 'Well met again, Will. '
        : again
          ? 'Back so soon? '
          : ''
    const verdict = world.row.decision
    if (verdict && ['Miles', 'Joan'].includes(s.name)) {
      const thanks =
        verdict === 'share'
          ? 'Apples and silver, Will! Our best day’s trade.'
          : verdict === 'move'
            ? s.name === 'Miles'
              ? 'I can see the street again. Thank you, Will.'
              : 'See how far my poor apples have to travel now.'
            : s.name === 'Joan'
              ? 'They have left me my place, Will. Have a pippin.'
              : 'A basket at my elbow all day. Thank you kindly.'
      speak(
        s,
        thanks,
        choices.filter((q) => q[0] !== reply),
        'fruit',
      )
    } else speak(s, welcome + line, choices)
  }
  function keep() {
    if (clips.latest && !clips.latest.keeping && sim.clock - selectTime < 8.6) {
      clips.collect()
      effect('pen', will)
    }
  }
  function file() {
    const data = new Blob([JSON.stringify(clips.saved.map(pack))], { type: 'application/json' })
    const a = document.createElement('a')
    const url = URL.createObjectURL(data)
    a.href = url
    a.download = 'Cheapside gestures.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 8000)
  }
  const uses = [
    [
      'Plot',
      'A poet leaves an unborn book his estate. His heirs must see it printed before they can contest the will.',
    ],
    [
      'Character',
      'A printer’s widow who knows every family secret in the city. She sets their pedigrees in type.',
    ],
    ['Dialogue', 'My father left me nothing but a name, and that he printed in another’s book.'],
  ]
  function dedication(apprentice) {
    display(
      'object',
      'The White Greyhound · 1593',
      'Venus <i>and</i> Adonis',
      '<p>Field’s anchor on the title page. Turn to the dedication and you find your own name beneath a promise to the Earl of Southampton.</p><blockquote class="heir">“first heire of my inuention”</blockquote><p class="aside">What might an heir inherit from a writer?</p>',
      [
        ...uses.map(([kind, idea]) => [
          'Try it as ' + (kind === 'Dialogue' ? 'dialogue' : 'a ' + kind.toLowerCase()),
          () => {
            display(
              'object',
              'Will’s invention · ' + kind,
              'A first heir',
              '<p>' + idea + '</p><p class="aside">An imagined use for the phrase in the dedication.</p>',
              [
                [
                  'Keep in my commonplace book',
                  () => {
                    if (!book.leaves.some((q) => q.kind === kind))
                      book.leaves.push({ kind, idea, source: 'dedication', id: 'greyhound.' + kind })
                    close()
                    effect('pen', will)
                    say(kind + ' saved · N opens the commonplace book')
                  },
                ],
                ['Try another use', () => dedication(apprentice)],
                ['Leave it', close],
              ],
            )
          },
        ]),
        ...(apprentice ? [['Ask the apprentice about the imprint', apprentice]] : []),
        ['Read the evidence', () => evidence('dedication')],
        ['Put down the poem', close],
      ],
    )
  }
  function bookTrail() {
    if (leaf.state.status === 'carry') {
      display(
        'evidence',
        'A sheet of verse',
        'Peter’s page',
        '<p>Peter is a scholar with books in his arms. Look for him in the churchyard, between the White Greyhound and the pulpit. A diamond points him out. He keeps to the house by moonlight.</p>',
        [
          ['Keep looking', close],
          ['Where the words came from', () => evidence('firstLines')],
          ['The ballad and the purse', brief],
        ],
      )
      return
    }
    display(
      'evidence',
      'Paul’s Churchyard · A bookseller’s sign',
      'The White Greyhound',
      '<p>Go west from the broken Cross. Pass to the left of the Little Conduit and St Michael’s. You can also take the right fork and cut through the arch under the tower.</p><p>In the churchyard, turn your back on the cathedral and look for a white greyhound on a red sign. Go inside and press E to read your dedication.</p>',
      [
        ['Look for the sign', close],
        ['Why this shop?', () => evidence('dedication')],
        ['The ballad and the purse', brief],
      ],
    )
  }
  function sermon() {
    const line = 'Oppression of the poore is another sinne that prouoketh GOD to plague vs.'
    display(
      'evidence',
      'Paul’s Cross · September 1593',
      'A voice in the yard',
      '<p>The pulpit stands empty. You recall a sentence from Adam Hill’s sermon.</p><blockquote class="heir">“' +
        line +
        '”</blockquote><p class="aside">Words from the 1595 printing. Will’s presence is imagined.</p>',
      [
        [
          'Remember these words',
          () => {
            book.save({ name: 'Adam Hill', title: 'Sermon at Paul’s Cross' }, { line, source: 'hill' })
            close()
            effect('pen', will)
            say('A sermon kept · N opens the commonplace book')
          },
        ],
        ['The printed sermon', () => evidence('hill')],
        ['About the pulpit', () => evidence('yard')],
        ['Leave', close],
      ],
    )
  }
  function evidence(id) {
    const [title, credit, body, url] = records[id]
    display(
      'evidence',
      'City of London · Evidence',
      title,
      '<p>' +
        body +
        '</p><div class="notes"><a target="_blank" rel="noopener noreferrer" href="' +
        url +
        '">' +
        credit +
        ' ↗</a></div>',
      [
        ['Back to the commonplace book', () => notes()],
        ['Return to the street', close],
      ],
    )
  }
  function notes(page) {
    if (film) leaveFilm()
    ui.openNotes(page)
  }
  function brief() {
    const stage = score.stage
    const line = world.period
      ? 'The purse story begins in the morning. Press T to change the light and return to the crowd.'
      : stage === 'tune'
        ? 'The singers have an audience by the stationer’s door. Linger within earshot. Watch the listeners when the chorus comes round.'
        : stage === 'chase'
          ? 'James the clerk has lost a red purse with a gold tassel. Ask a witness or press X to set Patch on the trail. Get close and press E to challenge the carrier. ' +
            (score.clue ? 'A witness remembers ' + score.hat[0].toLowerCase() + score.hat.slice(1) + '.' : '')
          : stage === 'return'
            ? 'You have the purse. Find James beside the two singers outside the stationer’s door. Press E to return it.'
            : 'James has his purse again. Ask Ned for another performance to try a different chase.'
    display(
      'evidence',
      'October 1593 · Street business',
      'The ballad and the purse',
      '<p>' +
        line +
        '</p><p class="aside">You can leave the business to the crowd. Nothing in the other streets depends on it.</p>',
      [
        ['Back to the street', close],
        ['How the story reached Cheap', () => evidence('singing')],
      ],
    )
  }
  function replay(item) {
    if (!item.done || item.frames.length < 2) {
      close()
      say('Let the gesture finish, then open your book.')
      return
    }
    const fineFaces = S.figures.streetFaces === 'fine' && S.picture.quality !== 'light'
    const cast = item.cast.map((d, j) => performer(place.root, d, j === 1 && item.carry, fineFaces))
    const at = item.frames[item.first].map(readFrame)
    const origin = point((at[0].x + at[1].x) / 2, (at[0].z + at[1].z) / 2)
    const a = atan2(at[0].x - at[1].x, at[0].z - at[1].z)
    film = { item, cast, origin, a, last: -1, at: 0 }
    group.visible = animals.visible = actor.root.visible = shadow.visible = false
    display('playback', 'Gesture · Half speed', gestures[item.kind][0], '', [
      ['Back to gestures', () => notes('moves')],
    ])
    place.stream?.update({ x: 0, z: 23 }, true)
    playFrame(0)
  }
  function leaveFilm() {
    if (!film) return
    film.cast.forEach((f) => f.dispose())
    film = null
    place.stream?.update(will, true)
    group.visible = animals.visible = actor.root.visible = shadow.visible = true
  }
  function playFrame(dt) {
    film.at += (dt * 0.55) / DT
    const { cast, origin, item } = film
    if (film.at > item.frames.length + 17) {
      film.at = 0
      film.last = -1
      for (const f of cast) f.body = {}
    }
    while (film.last < min(item.frames.length - 1, Math.floor(film.at))) {
      item.frames[++film.last].forEach((row, i) => {
        const s = readFrame(row)
        s.x -= origin.x
        s.z += 23 - origin.z
        pose(cast[i], s)
      })
    }
  }
  function lens(cam) {
    if (!film) return false
    const a = film.a + 1.02
    cam.position.set(sin(a) * 3.63, 1.55, 23 + cos(a) * 3.63)
    cam.lookAt(0, 0.74, 23)
    cam.fov = 47 + max(0, 1.35 - cam.aspect) * 22
    cam.updateProjectionMatrix()
    return true
  }
  const projection = new T.Vector3()
  function anchor(el, s, h, cam) {
    projection.set(s.x, h, s.z).project(cam)
    const x = ((1 + projection.x) * innerWidth) / 2,
      y = ((1 - projection.y) * innerHeight) / 2
    const side = el.offsetWidth / 2 + 13
    const crowding =
      (y > innerHeight * 0.38 && Math.abs(x - innerWidth * 0.5) < el.offsetWidth * 0.5 + 63) ||
      (x > innerWidth - 185 && y < 246)
    const dock =
      crowding ||
      projection.z > 1 ||
      projection.z < 0 ||
      x < -15 ||
      x > innerWidth + 15 ||
      y < el.offsetHeight + 23 ||
      y > innerHeight * 0.77
    el.classList.toggle('docked', dock)
    el.style.left = (dock ? innerWidth / 2 : clamp(x, side, innerWidth - side)) + 'px'
    el.style.top =
      (dock
        ? innerHeight * (innerWidth < 600 ? 0.703 : 0.738)
        : clamp(y, el.offsetHeight + 16, innerHeight * 0.68)) + 'px'
    return !dock
  }
  // Whoever or whatever the errand leads to at this moment, or nothing.
  function goal() {
    return score.stage === 'return'
      ? sim.byName.James
      : world.active() && !world.period && world.dog.follow > sim.clock
        ? world.dog
        : leaf.target()
  }
  const goalName = (target) =>
    target === leaf.position ? 'Verse' : target === leaf.peter ? 'Peter' : target === world.dog ? 'Patch' : 'James'
  // For the map: where the errand leads, with a name to set beside it. By
  // night James has gone home, as on the street.
  function quest() {
    if (absent) return null
    const target = goal()
    // Until the purse is cut the errand is to hear the singers out.
    if (!target && score.stage === 'tune' && !inWest() && !world.period && sim.byName.James)
      return { x: sim.byName.James.x, z: sim.byName.James.z, name: 'The singers' }
    if (!target || (world.period > 0 && target === sim.byName.James)) return null
    return { x: target.x, z: target.z, name: goalName(target) }
  }
  // The line Will overhears is returned for the game's caption.
  function update(cam, mode, hidden) {
    pane.hidden = !!mode || hidden
    const s = people.update(cam, mode, pane.hidden)
    if (mode || pane.hidden) return null
    const step = score.stage
    const inTavern = place.roomAt(will.x, will.z)?.key === 'paulshead'
    const riverside = will.x < -148 || (will.x < -32 && will.z > -12)
    job.hidden = riverside || inTavern || (world.period > 0 && !inWest())
    job.classList.toggle('bookQuest', inWest())
    const prompt = inWest()
      ? leaf.state.status === 'carry'
        ? 'Find Peter'
        : book.leaves.length
          ? 'The dedication'
          : 'White Greyhound'
      : step === 'chase'
        ? 'The missing purse'
        : step === 'return'
          ? 'Find James'
          : step === 'done'
            ? 'Purse restored'
            : 'The ballad singers'
    if ($('task').textContent !== prompt) $('task').textContent = prompt
    const target = goal()
    const paper = target === leaf.position
    sign.hidden =
      riverside || inTavern ||
      !target ||
      !!will.motion.climb ||
      !!props.held ||
      will.y > 0.6 ||
      (world.period > 0 && target === sim.byName.James) ||
      distance(will, target) < 2.13
    if (!sign.hidden) {
      const ok = anchor(sign, target, paper ? target.y + 0.39 : target === world.dog ? 0.75 : 2.19, cam)
      const angle = delta(atan2(target.x - will.x, will.z - target.z), ui.heading())
      sign.textContent = ok
        ? '◆'
        : (abs(angle) > 2.36 ? '↶' : angle < 0 ? '‹' : '›') + ' ' + goalName(target)
      if (!ok) {
        sign.style.top = '33%'
        sign.style.left =
          clamp(
            innerWidth * 0.5 + Math.sign(angle) * Math.min(153, innerWidth * 0.295),
            63,
            innerWidth - 63,
          ) + 'px'
      }
    }
    collect.hidden = !clips.latest || clips.latest.keeping || sim.clock - selectTime >= 8.6
    if (!collect.hidden) $('movement').textContent = bumped
    $('scraps').textContent = ui.countNotes() ?? 0
    return s
  }
  function debug() {
    const { props, motion, clock, models, hits, actors } = people.debug()
    return {
      props,
      motion,
      sheet: { ...leaf.state, x: leaf.position.x, y: leaf.position.y, z: leaf.position.z },
      stage: score.stage,
      ideas: book.leaves,
      restored,
      choice: world.row.decision,
      clock,
      thief: score.thief.name,
      hat: score.hat,
      heard: book.lines.length,
      kept: clips.saved.length,
      models,
      hits,
      // The final waypoint may be a live actor with links to the whole
      // town. Only export the path coordinates in a playtest snapshot.
      dog: {
        ...world.dog,
        route: world.dog.route && {
          ...world.dog.route,
          points: world.dog.route.points.map(({ x, z }) => ({ x, z })),
        },
      },
      playing: !!film,
      actors,
    }
  }
  function dispose() {
    if (film) leaveFilm()
    clips.reset()
    coin.removeFromParent()
    coin.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    quarter?.detach()
    people.dispose()
    life.dispose()
    pane.hidden = true
    for (const el of [job, $('streetNotes'), $('whistle'), collect]) el.onclick = null
    document.body.classList.remove('cheap')
  }
  return {
    restored,
    dedication,
    sermon,
    evidence,
    world,
    moves,
    props,
    drops: people.drops,
    worn: people.worn,
    warp: people.warp,
    day,
    run: people.run,
    near: people.near,
    actorFor: people.actorFor,
    talkTo: people.talkTo,
    keep,
    notes,
    leave,
    apart: people.apart,
    replay,
    exportGestures: file,
    bookTrail,
    brief,
    quest,
    lens,
    update,
    leaveFilm,
    dispose,
    debug,
    portraits: people.portraits,
    things: people.things,
    // The rest of the town's own API, so the game asks the City as it asks
    // any other place (src/town/README.md).
    get onStreet() {
      return people.onStreet
    },
    effect: people.effect,
    aboard: people.aboard,
    stride: people.stride,
    meet: people.meet,
    figure: people.figure,
    drawn: people.drawn,
    openView: people.openView,
    leftOut: people.leftOut,
    attend: people.attend,
    admit: people.admit,
    dismiss: people.dismiss,
    stands: people.stands,
    built: people.built,
  }
}
