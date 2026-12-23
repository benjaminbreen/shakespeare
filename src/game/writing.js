// The writing system: the Notebook, the Muse, the satchel and the
// Almanack, joined to the game.
import * as T from 'three'
import { installWriting } from '../writing/app.js'
import { keptVoices } from '../helens/home.js'
import { readWalk } from '../cheap/save.js'
import { findTone } from '../sound.js'
import { G } from './session.js'
import { scene, world } from './stage.js'
import { place } from './player.js'
import { close } from './panels.js'
import { say, find } from './notices.js'
import { visit } from './travel.js'
import { releaseStick } from './input.js'
import { endRide } from '../places/bankside.js'
import { lightFingers } from '../play/thief.js'
import { trouble } from './trouble.js'
import { installIdeas } from '../ideas/index.js'

export function startWriting() {
  G.writing = installWriting({
    THREE: T,
    scene,
    canvas: world,
    will: G.will,
    findTone,
    visit,
    leave() {
      close()
      G.keys.clear()
      releaseStick()
      G.drag = null
    },
    walkTo(x, z, a) {
      if (G.ride) endRide()
      if (G.place.id !== 'helen') visit('helen')
      place(x, z, a, -0.11)
    },
    live: () => ({ district: G.district, p: G.p, mode: G.mode, heard: G.bookOfCheap, city: G.city, seed: G.seed }),
    fromHome: keptVoices,
    fromCity: () => readWalk(G.seed),
    sought: () => G.trouble?.sought() || '',
    say,
    find(n) {
      find(n)
      // The first of all says where it has gone.
      if (G.writing?.count() === 1 && !matchMedia('(pointer: coarse)').matches) say('N opens the Notebook')
    },
  })
  G.trouble = trouble(G)
  G.thief = lightFingers(G, scene)
  G.ideas = installIdeas()
}
