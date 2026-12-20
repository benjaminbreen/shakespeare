// Take pictures of any spot in the game from the command line.
//
//   node tests/look.mjs city swan@-253,-31 "quay=-285,-9,-31>-253,-7,-31" --out review/look
//
// The first argument is the walk (city, bank, helen, edge, …). Each later
// argument is one picture:
//
//   name@x,z[,heading°[,pitch]]    stand Will there and look from behind him
//   name=ex,ey,ez>ax,ay,az[,fov]   a free camera from eye to aim
//   name@x,z=ex,ey,ez>ax,ay,az     stand Will at x,z, then use the free camera
//
// Houses load around Will, so a free camera far from him shows the distant
// versions. Options: --time morning|dusk|night, --weather clear|mist|rain,
// --size 1360x820, --sheet name (one contact sheet of every picture),
// --wait seconds (game time to let streets load, default 3), --light.
import { start } from './kit.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name)
  if (i < 0) return fallback
  const [, value] = args.splice(i, 2)
  return value
}
const on = (name) => {
  const i = args.indexOf('--' + name)
  if (i >= 0) args.splice(i, 1)
  return i >= 0
}
const out = flag('out', 'review/look')
const time = flag('time')
const weather = flag('weather')
const size = flag('size', '1360x820').split('x').map(Number)
const sheet = flag('sheet')
const wait = +flag('wait', 3)
const light = on('light')
const [place = 'city', ...views] = args
const numbers = (s) => s.split(',').map(Number)

const g = await start({ out, size, hmr: false })
try {
  await g.open(place)
  await g.set({ hud: false, lite: light })
  if (time) await g.time(time)
  if (weather) await g.weather(weather)
  for (const view of views) {
    const [, name, stand, camera] = view.match(/^([^@=]+)(?:@([^=]+))?(?:=(.+))?$/) || []
    if (!name) throw Error('Cannot read the view ' + view)
    await g.free()
    if (stand) {
      const [x, z, heading = 0, pitch = 0.048] = numbers(stand)
      await g.at(x, z, heading, pitch)
    }
    if (camera) {
      const [eye, aim] = camera.split('>')
      const [ax, ay, az, fov = 51] = numbers(aim)
      await g.cam(numbers(eye), [ax, ay, az], fov, false)
    }
    await g.seconds(wait)
    await g.shot(name)
  }
  if (sheet) await g.sheet(sheet, undefined, { columns: 3, width: 560 })
  if (g.errors.length) {
    console.log(g.errors.length + ' errors')
    process.exitCode = 1
  }
} finally {
  await g.close()
}
