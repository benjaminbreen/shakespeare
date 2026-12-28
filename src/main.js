// Shakespeare in Trouble. The game starts here, one step at a time, in the
// order the parts depend on each other. The state they share is in
// game/session.js.
import { inject } from '@vercel/analytics'
import { startStage, startSky, startHearing, drawHud } from './game/stage.js'
import { startWill, shadeWill } from './game/player.js'
import { startTravel, bound } from './game/travel.js'
import { params } from './game/session.js'
import { startInput } from './game/input.js'
import { startPointer } from './game/pointer.js'
import { startHooks } from './game/hooks.js'
import { startLoop, rehearsal } from './game/loop.js'
import { startRooms } from './game/house-life.js'
import { startSettings, resume } from './game/panels.js'
import { startWriting } from './game/writing.js'
import { startFront, streetBuilt } from './game/front.js'
import { prepareSound } from './sound.js'
import { startHud } from './game/hud.js'
import { startMap } from './game/map.js'
import { bank, openBankside, buildBankside, buildWherry, finishBankside } from './places/bankside.js'
import { prepareAtlas } from './london/undergrowth-atlas.js'
import { prepareStocks } from './places/craft.js'
import { drive, atOnce } from './game/slices.js'
import { warmUp, cutClothes, lookAhead, workAhead } from './game/warm.js'

// Built in order, in slices (game/slices.js). Each `yield` is a place where
// the page may draw and answer before the next part.
function* boot() {
  // The title screen, over a still picture until the street is there.
  startFront()
  yield
  // The canvas, scene, camera and renderer. Bankside's group goes into the
  // scene before the sky and its buildings after, so that everything is
  // made in the same order as before.
  startStage()
  if (!atOnce) cutClothes()
  openBankside()
  yield
  // Every builder draws with these.
  yield* prepareStocks()
  yield
  yield* prepareAtlas()
  yield
  startSky()
  const inn = bound() === 'bank'
  if (!atOnce && !inn) lookAhead(bank.root)
  yield
  yield* buildBankside()
  // Will, the wherry and its ferryman, Will's shadow, then the people of Bankside.
  yield* startWill()
  yield
  buildWherry()
  yield
  shadeWill()
  yield
  finishBankside()
  if (!atOnce && inn) lookAhead()
  startHearing()
  yield
  // The first place: Bankside, a fitting, or the walk the address names.
  // A room shortcut starts at its door even if there is a saved City walk.
  const room = document.body.dataset.room
  if (room && !params.has('place') && !params.has('room')) params.set('room', room)
  yield* startTravel()
  yield
  startInput()
  drawHud()
  startHud()
  startMap()
  startPointer()
  startHooks()
  yield
  startRooms()
  startSettings()
  resume()
  startWriting()
  streetBuilt()
  yield
  if (!atOnce) {
    yield* prepareSound()
    yield* warmUp(rehearsal)
  }
  startLoop()
}
drive(boot(), workAhead)

// Initialize Vercel Web Analytics
inject()
