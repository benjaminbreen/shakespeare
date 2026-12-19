// Shakespeare in Trouble. The game starts here, one step at a time, in the
// order the parts depend on each other. The state they share is in
// game/session.js.
import { startStage, startSky, startHearing, drawHud } from './game/stage.js'
import { startWill, shadeWill, startPlayer } from './game/player.js'
import { startTravel } from './game/travel.js'
import { params } from './game/session.js'
import { startInput } from './game/input.js'
import { startPointer } from './game/pointer.js'
import { startHooks } from './game/hooks.js'
import { startLoop } from './game/loop.js'
import { startSettings, resume } from './game/panels.js'
import { startWriting } from './game/writing.js'
import { startFront } from './game/front.js'
import { startHud } from './game/hud.js'
import { startMap } from './game/map.js'
import { openBankside, buildBankside, buildWherry, finishBankside } from './places/bankside.js'

// The canvas, scene, camera and renderer. Bankside's group goes into the
// scene before the sky and its buildings after, so that everything is
// made in the same order as before.
startStage()
openBankside()
startSky()
buildBankside()
// Will, the wherry and its ferryman, Will's shadow, then the people of Bankside.
startWill()
buildWherry()
shadeWill()
finishBankside()
startPlayer()
startHearing()
// The first place: Bankside, a fitting, or the walk the address names.
// A room shortcut starts at its door even if there is a saved City walk.
const room = document.body.dataset.room
if (room && !params.has('place') && !params.has('room')) params.set('room', room)
startTravel()
startInput()
drawHud()
startHud()
startMap()
startPointer()
startHooks()
startLoop()
startSettings()
resume()
startWriting()
// The title screen, over the street already drawn behind it.
startFront()
