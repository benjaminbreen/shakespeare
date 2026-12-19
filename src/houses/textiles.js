// An original cartoon for the weaver. Hentzner saw Clovis receiving the lilies
// of France at Windsor in 1598. He doesn't tell us where the piece hung, how
// large it was, or what else was in the picture. The stag is an invention.
import * as T from 'three'
import { random } from '../players/random.js'

const { PI, sin, cos } = Math
const black = '#29282b',
  red = '#a0362c',
  wine = '#65242b',
  green = '#1d4940',
  leaf = '#788148',
  moss = '#b3a757',
  ivory = '#f6dc9e',
  gold = '#e5aa47',
  ochre = '#a4662f',
  indigo = '#183c52',
  blue = '#427083'

export function atelier(w, h, scale, options) {
  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const c = canvas.getContext('2d', options)
  c.scale(scale, scale)
  c.lineCap = c.lineJoin = 'round'
  function path(d, fill, edge, size = 1.4) {
    const p = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = size
      c.stroke(p)
    }
  }
  const line = (d, color, size) => path(d, null, color, size)
  function oval(x, y, rx, ry, color, edge, size, a = 0) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, a, 0, 2 * PI)
    path(p, color, edge, size)
  }
  function at(x, y, angle, k, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(k, k)
    draw()
    c.restore()
  }
  function finish() {
    const map = new T.CanvasTexture(canvas)
    map.anisotropy = 4
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  return { canvas, c, path, line, oval, at, finish }
}

export function* arrasMapSteps(windsor) {
  // Both sides are read back in full. A single pixel read at each break
  // flushes that batch of strokes so they don't all wait for the last read.
  const { canvas, c, path, line, oval, at } = atelier(1200, 900, 1.5, { willReadFrequently: true })
  const roll = random(1583)
  function* pause() {
    c.getImageData(0, 0, 1, 1)
    yield
  }
  function rose(x, y, r, dye) {
    at(x, y, 0, r / 13, () => {
      for (let i = 0; i < 5; i++) {
        const a = (2 * i * PI) / 5
        oval(7 * sin(a), -7 * cos(a), 5.9, 6.6, dye, black, 0.8, a)
        oval(5 * sin(a), -5 * cos(a), 2, 3, ivory, null, 0, a)
      }
      oval(0, 0, 4.2, 4.2, gold, ochre)
    })
  }
  function lily(x, y, scale) {
    at(x, y, 0, scale, () => {
      path(
        'M0-31Q-10-19-5-10L-1 5Q-9-17-20-11Q-30-4-18 6Q-19-5-9 1L-5 7Q-4 15-17 17Q-8 23-4 14L0 28L4 14Q8 23 17 17Q4 15 5 7L9 1Q19-5 18 6Q30-4 20-11Q9-17 1 5L5-10Q10-19 0-31Z',
        gold,
        black,
      )
      line('M0-23V17M-16-9Q-8-9-3 3M6 2Q12-10 20-8', ivory, 2)
      path('M-9 5H9V10H-9Z', ivory, ochre)
    })
  }
  function sprig(x, y, a, size, dye) {
    at(x, y, a, size, () => {
      path('M0 0Q-16-14-3-29Q13-13 0 0Z', dye, green, 1.25)
      line('M0-1L-3-23', moss, 1.4)
    })
  }
  // Distant city, hanging gardens, the stream and fine hachures in the water.
  const sky = c.createLinearGradient(0, 64, 0, 472)
  sky.addColorStop(0, '#4d8d97')
  sky.addColorStop(0.82, '#ead396')
  path('M0 0H1200V900H0Z', sky)
  for (let i = 0; i < 380; i++) {
    const x = roll() * 1200,
      y = 70 + roll() * 250
    line(`M${x} ${y}l${roll() * 47} 0`, i % 3 ? '#f4df9745' : '#2448562e', 1.6)
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * PI) / 32
    line(
      `M${570 + sin(a) * 37} ${176 - cos(a) * 37}l${sin(a) * (i % 2 ? 55 : 32)} ${-cos(a) * (i % 2 ? 55 : 32)}`,
      ivory,
      2,
    )
  }
  oval(570, 176, 40, 40, gold, ivory, 3)
  oval(566, 172, 31, 31, ivory)
  path('M0 324Q230 130 300 204T553 289Q655 208 785 284Q969 125 1200 278V900H0Z', '#678a79', blue, 4)
  path('M0 431Q365 214 575 353Q887 242 1200 367V900H0Z', '#375d50', indigo, 3)
  for (let i = 0; i < 23; i++) {
    at(590 + i * 11, 330, 0, 0.58 + roll() * 0.64, () => {
      const h = -38 - roll() * 97
      path(`M-13 0V${h}H13V0`, '#d2b073', indigo)
      path(`M-12 0V${h}H-3V0`, '#8f7049')
      path(`M-18 ${h}l18 -42 18 42Z`, i % 5 ? indigo : wine, gold)
      line(`M0 ${h - 41}v-19l14 4-14 5`, red, 2.5)
      for (let j = 11; j < -h; j += 19) {
        for (const x of [-6, 4]) line(`M${x} ${h + j}v8`, indigo, 3.2)
      }
    })
  }
  path('M0 354Q300 298 524 348Q930 279 1200 346V900H0Z', leaf, '#dbb966', 5)
  path('M523 347C876 351 363 386 647 414Q789 429 936 465L864 499C336 403 717 369 523 347Z', blue, ivory)
  for (let i = 0; i < 7; i++) line(`M${598 + roll() * 40} ${365 + roll() * 10}h${15 + roll() * 25}`, ivory, 2)
  path('M0 454Q217 337 515 456Q699 512 1200 412V900H0Z', '#285349', moss, 4)
  path('M0 834L0 674Q245 517 530 680Q1012 542 1200 620V900H0Z', '#193e3d', leaf, 5)
  function tree(x, y, scale, side) {
    at(x, y, 0, scale, () => {
      c.scale(side, 1)
      path(
        'M-104 18Q-26 0-44-144T-19-330L-92-427L-12-364L-31-544L14-406L150-530L22-368C-7-311-47-267 7-149Q28-9 94 11L8 4L21 28L-39 10Z',
        '#725038',
        black,
        4,
      )
      for (let i = 0; i < 7; i++) {
        const a = i * 7
        line(
          `M${-53 + a * 1.8} 0Q${-31 + a} -24 ${-40 + a}-141T${-19 + a}-327`,
          i % 2 ? '#3e382d' : '#bd9051',
          2.5,
        )
      }
      line('M-26-210Q-28-252-145-331M-19-310Q12-297 129-408', '#604329', 12)
      for (let i = 0; i < 59; i++) {
        const u = roll() * 2 - 1,
          h = -335 - roll() * 266 - 67 * (1 - u * u)
        at(207 * u, h, 0, 0.67 + roll() * 0.53, () => {
          oval(0, 0, 50, 40, i % 2 ? green : '#274137', indigo)
          for (let j = 0; j < 18; j++) {
            const a = roll() * PI * 1.7 - 2.67
            sprig(38 * sin(a), -24 * cos(a), a, 0.6 + roll() * 0.65, [leaf, '#41705b', '#94a05b'][j % 3])
          }
          if (i % 4 === 1) oval(4, 23, 9, 10, red, ivory)
        })
      }
    })
  }
  yield* pause()
  tree(166, 656, 1.03, 1)
  yield* pause()
  tree(1034, 624, 0.99, -1)
  for (let i = 0; i < 435; i++) {
    if (i % 145 === 0) yield* pause()
    const x = 66 + roll() * 1070,
      y = 437 + roll() * 396
    const k = (y - 220) / 870
    sprig(x, y, -0.65, k, leaf)
    sprig(x, y, 0.83, k, '#789157')
    if (i % 3) {
      line(`M${x} ${y}l2 ${-42 * k}`, '#bfac57', 1.6)
      rose(x + 2, y - 42 * k, (9 + roll() * 8) * k, [red, ivory, blue, gold][i % 4])
    }
  }
  yield* pause()
  if (windsor) {
    // The angel's wings, the dalmatic and the offering. All figures share
    // the same outlines and palette as the border.
    for (let i = 0; i < 14; i++) {
      at(407, 369, 0.55 - 0.076 * i, 1 - i * 0.023, () => {
        path('M0 0Q-159-19-263-140Q-224-54-31 24Z', i < 5 ? wine : i < 9 ? indigo : green, gold, 3)
        line('M-18 7Q-142-19-226-102', ivory, 1.8)
      })
    }
    oval(427, 278, 62, 62, gold, ivory, 5)
    oval(427, 278, 54, 54, ochre, wine, 2)
    path(
      'M406 329L442 319L475 382Q410 478 453 555L501 671Q447 703 388 678L280 679L199 703Q332 539 315 444Q324 353 406 329Z',
      ivory,
      black,
      4,
    )
    for (let i = 0; i < 8; i++) {
      const x = 235 + i * 31
      line(`M${x} ${678 - 9 * cos(i)}Q${340 + i * 7} 520 ${340 + i * 12} 421`, i % 2 ? gold : '#b38146', 5)
    }
    path('M437 325Q350 326 334 378Q299 556 210 644Q302 636 372 530L388 422L451 384Z', red, wine, 5)
    line('M411 339Q332 371 340 459Q327 544 236 629M390 349Q371 492 313 563', gold, 5)
    path('M390 328Q340 355 387 405L452 420L511 475L540 432L483 389L433 369Z', gold, ochre, 3)
    path('M420 373L464 362L514 389L503 418L414 407', ivory, ochre, 3)
    path('M496 415Q502 398 531 420L566 412L547 432L517 439Z', '#f3c591', black, 2)
    path(
      'M391 306Q369 247 423 239Q466 240 469 269L478 283L471 286L468 306Q465 318 444 311L443 334L412 339Z',
      '#f1c597',
      black,
      2.5,
    )
    for (let i = 0; i < 21; i++)
      oval(389 + roll() * 41, 247 + roll() * 87, 13, 16, i % 2 ? ochre : gold, wine, 1.7)
    line('M434 263Q446 258 457 266M440 273L451 276M459 294L469 295', black, 2.5)
    line('M412 456Q464 489 505 437M442 468L487 430', ochre, 4)
    path('M470 468L495 432L578 487L565 518Z', ivory, black)
    // Clovis kneels on ermine. His hands are out to take the arms.
    path(
      'M772 347Q884 396 872 525Q951 629 1036 677Q955 741 700 705L624 682Q585 634 693 561L719 422Z',
      wine,
      black,
      5,
    )
    for (let i = 0; i < 7; i++) line(`M${774 + i * 8} 434Q${746 + i * 18} 572 ${827 + i * 29} 690`, red, 13)
    path('M747 391L800 434Q817 537 775 598L868 678L631 680Q594 627 694 558Z', indigo, gold, 5)
    line('M706 575Q732 621 792 637L727 649L684 595M631 663L830 665L789 635', blue, 7)
    for (let i = 0; i < 4; i++) lily(650 + 40 * i, 637 - 11 * sin(i), 0.58)
    path('M712 374Q775 314 827 379L863 438Q761 473 712 421Z', ivory, black, 3)
    for (let i = 0; i < 11; i++) {
      const x = 728 + (i % 6) * 19,
        y = 380 + 31 * (i % 2) + roll() * 9
      line(`M${x} ${y}v7l-3 4 4-4 3 4`, black, 2.7)
    }
    path('M727 296Q815 286 785 362L785 391L740 382L716 354L707 346L717 336Z', '#e4ac7c', black, 2.6)
    path(
      'M751 302L789 298Q809 330 800 366L770 357L768 331L755 328L751 353Q729 362 714 352L721 367L712 381L744 392L767 356Q758 337 768 311Z',
      '#6b4233',
      black,
      2.2,
    )
    line('M723 322L741 317M724 327L735 328M722 343L715 345', black, 2.5)
    at(749, 295, -0.22, 1, () => {
      path('M-43 12L-55-35L-27-11L-16-45L0-18L22-51L31-19L50-37L43 13Z', gold, wine, 3)
      line('M-41 5H42', ivory, 5)
      for (let i = -2; i <= 2; i++) oval(16 * i, -2, 5, 6, i % 2 ? wine : indigo, ivory, 2)
    })
    path('M774 448Q801 487 710 504L653 488L657 435L726 442Z', red, black, 3)
    line('M684 439L678 488M697 450Q777 459 788 424', gold, 5)
    path('M664 443L644 442L624 421L609 418L602 459L649 477L668 479Z', '#e0a876', black, 2.3)
    at(570, 405, -0.14, 1.03, () => {
      path('M-70-70Q0-60 70-70L67 9Q60 69 0 101Q-60 69-67 9Z', indigo, gold, 9)
      line('M-61-60Q0-50 61-60L57 10Q54 60 0 90Q-54 60-57 10Z', ivory, 1.7)
      lily(-31, -14, 1.05)
      lily(31, -14, 1.05)
      lily(0, 45, 1.07)
    })
    path('M536 493Q542 482 565 488L587 477L580 495L551 509Z', '#f1c597', black, 2)
  } else {
    // Stag at bay. Splayed hooves, turned neck, and paired tines stand
    // against the pale sky behind the treetops.
    path(
      'M402 480L430 553L413 668L387 710H422L447 662L451 601L490 562L625 561L654 700H690L675 672L671 552L699 493Z',
      '#804828',
      black,
      5,
    )
    path('M372 413L326 374L345 425L386 462Z', ivory, black, 4)
    path(
      'M386 416C516 359 604 458 644 387L707 294L770 326Q784 394 708 538L700 659L745 702H712L674 669L660 531C586 589 529 555 478 563L390 603L335 683L302 680L368 575L412 545Q328 476 386 416Z',
      '#c28141',
      black,
      5,
    )
    path('M723 339Q740 456 667 516Q521 576 493 535Q614 601 688 525L743 443L771 347Z', ivory, ochre, 2)
    path(
      'M704 274L660 246Q680 293 714 299L736 318L807 364L838 351L828 334L781 275L741 258L792 219Q751 213 726 258Z',
      '#d49c57',
      black,
      4,
    )
    oval(773, 291, 9, 8, black, ivory, 2)
    oval(776, 289, 3, 3, ivory)
    oval(827, 342, 12, 9, black)
    line('M816 353L795 342', black, 3)
    for (let i = 0; i < 67; i++) oval(404 + roll() * 224, 429 + roll() * 58, 6, 3.5, ivory, ochre, 1.3)
    for (const d of [
      'M741 267Q561 187 563 102M595 165L529 147M639 207L567 207M674 226Q614 173 636 115M699 234L700 181',
      'M727 265Q853 226 864 112M748 255L757 179M791 236L818 156M843 184L817 121M839 191L918 137',
    ]) {
      line(d, black, 14)
      line(d, gold, 10)
      line(d, ivory, 4)
    }
    for (let i = 0; i < 43; i++)
      line(`M${721 + roll() * 27} ${348 + roll() * 47}l-10 27`, i % 2 ? ochre : ivory, 2.5)
  }
  // Crossed stems carry roses, turned foliage and alternating blue and
  // madder cartouches. A narrow inner guard separates them from the field.
  for (const [edge, color, width] of [
    [39, black, 80],
    [40, wine, 68],
    [39, ochre, 59],
    [39, indigo, 54],
    [71, gold, 4],
    [76, black, 3],
    [7, gold, 5],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.strokeRect(edge, edge, 1200 - edge * 2, 900 - edge * 2)
  }
  function border(length, count) {
    const pitch = length / count
    for (let i = 0; i < count; i++)
      at(i * pitch, 0, 0, pitch / 100, () => {
        for (const sign of [-1, 1]) {
          const vine = `M0 0Q25 ${sign * 43} 50 0T100 0`
          line(vine, ochre, 6)
          line(vine, gold, 2.5)
          sprig(50, 0, 1.08 * sign, 0.88, leaf)
          sprig(0, 0, 1.93 * sign, 0.7, leaf)
        }
        rose(0, 0, 14, ivory)
        if (i % 2) rose(50, 0, 18, red)
        else lily(50, 0, 0.68)
      })
  }
  at(40, 40, 0, 1, () => border(1120, 11))
  at(1160, 860, PI, 1, () => border(1120, 11))
  at(1160, 40, PI / 2, 1, () => border(820, 8))
  at(40, 860, -PI / 2, 1, () => border(820, 8))
  for (const x of [41, 1159])
    for (const y of [41, 859]) {
      oval(x, y, 34, 34, wine, gold, 4)
      rose(x, y, 26, red)
    }

  // Stagger the weft over and under the warp. Uneven dye and scattered
  // pale threads soften the outlines. Mipmaps average them at a distance.
  yield
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height)
  const data = pixels.data
  const warp = Array.from(
    { length: canvas.width },
    (_, x) => 0.96 + 0.09 * roll() - (x % 3 === 0 ? 0.075 : 0),
  )
  for (let y = 0, p = 0; y < canvas.height; y++) {
    if (y % 72 === 0) yield
    const weft = 0.96 + 0.1 * roll() - (y % 3 === 0 ? 0.11 : 0)
    for (let x = 0; x < canvas.width; x++, p += 4) {
      const light = weft * warp[x] * (0.94 + 0.19 * roll() + ((x + y) % 4 === 0 ? 0.16 : 0))
      const dye = roll()
      const square = dye * dye, fourth = square * square
      const fibre = fourth * fourth * 27
      for (let i = 0; i < 3; i++) data[p + i] = data[p + i] * light + fibre
    }
  }
  // Reuse the canvas to draw the reverse. Slubs and loose lengths of yarn
  // interrupted the pattern where the weaver changed colours. Put this
  // relief in the spare alpha channel of the opaque cloth.
  yield
  c.fillStyle = '#777'
  c.fillRect(0, 0, 1200, 900)
  for (let i = 0; i < 460; i++) {
    const x = i * 2.62
    line(`M${x} 0v900`, i % 2 ? '#4c4c4c' : '#595959', 0.89)
    line(`M${x + 0.9} 0v900`, '#919191', 0.71)
  }
  for (let i = 0; i < 4100; i++) {
    if (i % 1024 === 0) yield* pause()
    // Find a place where the dye changes. Most knots follow the outlines.
    const x = Math.floor(roll() * (canvas.width - 7))
    const y = Math.floor(roll() * (canvas.height - 21))
    const q = (x + y * canvas.width) * 4
    if (i > 650 && Math.abs(data[q] - data[q + 24]) < 41) continue
    at(x / 1.5, y / 1.5, roll() - 0.5, 0.45 + roll() * 0.63, () => {
      const length = 3.5 + roll() ** 3 * 20
      const spread = 2 + roll() * 3.5
      const loop = `M0 0q${-spread} ${length} 1.9 ${length}Q${spread} ${length} 2 0`
      line(loop, '#282828', 3.1)
      line(loop, i % 4 ? '#bcbcbc' : '#efefef', 1.41)
      if (i % 5 === 1) line('M1 1Q5 4 7 13T13 23', '#e4e4e4', 1.15)
    })
  }
  yield* pause()
  const relief = c.getImageData(0, 0, canvas.width, canvas.height).data
  for (let p = 0; p < data.length; p += 4) data[p + 3] = relief[p]
  const map = new T.DataTexture(new Uint8Array(data.buffer), canvas.width, canvas.height)
  map.flipY = true
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}

// One mesh and one shadow. On the back of the cloth the undyed warp
// shows through the design. Let that surface catch less reflected light.
export function twoSidedWeave(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <map_fragment>',
      `
    #include <map_fragment>
    if (!gl_FrontFacing) {
      float warp = diffuseColor.a;
      float dye = dot(diffuseColor.rgb, vec3(.28,.58,.14));
      vec3 yarn = vec3(.063,.037,.018) + .32 * mix(diffuseColor.rgb, vec3(dye), .55);
      diffuseColor.rgb = yarn * (.24 + 1.72 * warp)
                        + vec3(.33,.24,.15) * smoothstep(.59,.99,warp);
    }
    diffuseColor.a = 1.;
    `,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `
    #include <roughnessmap_fragment>
    if (!gl_FrontFacing) roughnessFactor = 1.;
    `,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    if (!gl_FrontFacing) totalEmissiveRadiance = diffuseColor.rgb * .057;
    `,
    )
}
