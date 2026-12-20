// Painted borders and a repeat of pomegranates, rose leaves and carnations.
// Use the same set of curves in red ochre, soot black and faded lead white.
const { PI } = Math
export function vine(g, border) {
  const line = '#44271e', milk = '#f0dfb5', red = '#a23720', ochre = '#e1a44d'
  function stem(x, y, u, v, a, b, c, d, stroke, width) {
    g.beginPath()
    g.moveTo(x, y)
    g.bezierCurveTo(a, b, c, d, u, v)
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
  function leaf(x, y, size, angle, color) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(size, size)
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-8, -16, 16, -19, 27, -8)
    g.bezierCurveTo(21, -8, 20, -4, 18, -2)
    g.quadraticCurveTo(12, 2, 14, -3)
    g.quadraticCurveTo(8, 4, 7, -2)
    g.quadraticCurveTo(1, 2, 0, 0)
    g.fillStyle = color
    g.fill()
    stem(0, 0, 21, -9, 8, -8, 11, -8, color === milk ? red : milk, 1.4)
    g.restore()
  }
  function bloom(x, y, size, petals) {
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    for (let j = 0; j < petals; j++) {
      g.rotate(2 * PI / petals)
      g.fillStyle = red
      g.strokeStyle = line
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(-17,-14,-11,-28,0,-22)
      g.bezierCurveTo(10,-28,17,-14,0,0)
      g.fill()
      g.stroke()
      leaf(0,-3,0.47,-1.18,milk)
    }
    for (const [r, c] of [[8,line],[6,ochre],[2.5,line]]) {
      g.beginPath()
      g.arc(0,0,r,0,PI*2)
      g.fillStyle = c
      g.fill()
    }
    g.restore()
  }
  g.lineCap = 'round'
  if (border) {
    g.scale(1, 4)
    for (const [y, h, c] of [[0,64,red],[3,58,line],[5,54,ochre],[8,48,milk]]) {
      g.fillStyle = c
      g.fillRect(0,y,256,h)
    }
    for (let i = 0; i < 4; i++) {
      g.save()
      g.translate(i*64,32)
      g.scale(1,i%2 ? -1 : 1)
      stem(0,0,64,0,21,-27,45,-22,line,3)
      leaf(10,-8,0.67,1.26,line)
      leaf(53,-8,0.67,2.39,line)
      bloom(32,5,0.62,6)
      g.restore()
    }
    return
  }
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) {
    const x = 128 * i + (j % 2 ? 64 : 0), y = 128 * j
    for(const side of [-1,1]){
      g.save()
      g.translate(x,y)
      g.scale(side,1)
      stem(0,0,64,128,93,17,-12,110,line,4.7)
      stem(0,0,64,128,93,17,-12,110,ochre,1.6)
      stem(38,33,8,56,28,15,5,33,line,2.9)
      leaf(29,16,0.95,-0.64,line)
      leaf(32,35,0.85,2.12,red)
      leaf(23,83,0.98,0.32,line)
      leaf(27,102,0.81,-0.18,red)
      leaf(30,103,0.88,2.18,line)
      g.restore()
    }
    bloom(x,y+65,0.93,6)
    bloom(x,y,0.48,5)
  }
}

// Interlaced rushes. The direction reverses between adjoining plaits.
// The thin dark ends are where a strip passes below its neighbour.
export function plait(g, r) {
  for (let j = 0; j < 24; j++) {
    const x = 256 * j / 24
    for (let i = -1; i < 46; i++) {
      const y = 5.8 * i, d = j % 2 ? 4 : -4
      g.save()
      g.translate(x,y)
      g.transform(1,d / 11,0,1,0,-d/2)
      const t = g.createLinearGradient(0,0,0,6)
      const v = r()
      t.addColorStop(0, '#64431f')
      t.addColorStop(.23, v < .5 ? '#c79654' : '#d2a860')
      t.addColorStop(.42, v < .3 ? '#d3b57c' : '#edcd87')
      t.addColorStop(1, '#976436')
      g.fillStyle = t
      g.fillRect(0,0,11,6.2)
      g.fillStyle = '#59381855'
      g.fillRect(0,0,1.2,5.8)
      g.fillRect(3.1,r()*3,6.2,.65)
      g.restore()
    }
  }
  for (const y of [4,10,245,251]) {
    g.fillStyle = '#6f411dc4'
    g.fillRect(0,y,256,2)
    for(let i=0;i<256;i+=5.3){
      g.fillStyle='#e7bd7e'
      g.fillRect(i,y,1.45,2.2)
    }
  }
}
