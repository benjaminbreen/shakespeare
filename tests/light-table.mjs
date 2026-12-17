// Pair review/before-* and review/after-* from tests/light.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
const embed = (file) => readFileSync(file).toString('base64')
const pictures = ['morning', 'toward', 'duskrow', 'rain'].map((scene) =>
  ['before', 'after'].map(
    (version) => 'data:image/jpeg;base64,' + embed('review/' + version + '-' + scene + '.jpg'),
  ),
)
const font = embed('public/art/im-fell-english.woff2')
const license = readFileSync('public/art/IM-FELL-LICENSE.txt', 'utf8')
writeFileSync(
  'release/Light on Cheapside.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Light on Cheapside · Shakespeare in Trouble</title>
<style>
@font-face{font-family:Fell;src:url(data:font/woff2;base64,${font})}
*{box-sizing:border-box}
body{margin:0;background:#15151b;color:#ffecd2;font:18px Fell,Georgia,serif;min-height:100svh;display:grid;place-items:center}
main{width:min(96vw,1336px,max(68vw,calc((100svh - 150px)*1.67)));padding-block:12px}
header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:12px}
h1{font-size:clamp(25px,2.7vw,38px);font-weight:400;letter-spacing:-.03em;margin:0}
h1::before{content:"✦";font-size:.7em;margin-right:.48em;color:#e7b474}
button,a{background:none;font:inherit;color:#d1bca3;padding:9px 3px;border:none;cursor:pointer;text-underline-offset:5px;text-decoration-color:#866743}
button[aria-pressed=true],button:hover,a:hover{color:#fff1d1;text-decoration:underline;text-underline-offset:7px;text-decoration-color:#edb969}
section{margin:11px 0 6px;position:relative;aspect-ratio:1336/800;isolation:isolate;outline:1px solid #b79869;overflow:hidden;--line:37%}
img,input{width:100%;height:100%;position:absolute;inset:0;user-select:none;margin:0}
#earlier{clip-path:inset(0 calc(100% - var(--line)) 0 0)}
i{width:2px;background:#fff2d4;position:absolute;top:0;bottom:0;left:var(--line);transform:translateX(-50%);box-shadow:0 0 5px #000b}
i:after{content:"‹  ›";white-space:pre;font:24px Georgia;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:39px;line-height:39px;text-align:center;color:#ffebc2;background:#191719de;border-radius:50%;border:1px solid #f6cd86}
input{appearance:none;opacity:0;cursor:ew-resize;touch-action:pan-y}
input::-webkit-slider-thumb{appearance:none;width:1px;height:100%}
section:focus-within{outline:2px solid #fff2d4}
small{font:12px system-ui;letter-spacing:.12em;text-transform:uppercase;position:absolute;top:13px;left:13px;background:#141015ca;color:#ffedcc;padding:7px 10px;pointer-events:none}
small+small{left:auto;right:13px}
footer span{font:14px system-ui;color:#c8bfb7}footer a{font-size:17px}
@media(max-width:800px){main{width:94vw}header{flex-direction:column;gap:0}nav{width:100%;gap:3px;justify-content:space-evenly}button{font-size:16px}footer{flex-wrap:wrap;justify-content:center;gap:4px 22px}footer span{width:100%;text-align:center;padding-top:8px}small{font-size:10px;top:6px;left:6px;padding:4px}small+small{right:6px}i:after{width:30px;line-height:30px}}
</style>
<main>
<header><h1>Light on Cheapside</h1>
<nav aria-label="View"><button aria-pressed="true">Morning</button><button>Into the sun</button><button>Sundown</button><button>Rain</button></nav></header>
<section>
<img id="revised" alt="Revised lighting and posture"><img id="earlier" alt="Earlier version at the same camera position">
<i aria-hidden="true"></i><small>Earlier</small><small>Revised</small>
<input type="range" min="0" max="100" value="37" step="0.1" aria-label="Percentage of the earlier view visible">
</section>
<footer><span>Drag the line or use the arrow keys to compare.</span><a href="Street life.mp4">Watch the movement</a><a href="The Western Walk.html">Play the walk ↗</a></footer>
</main>
<script>
const scenes=${JSON.stringify(pictures)}
const select=s=>document.querySelector(s)
const buttons=[...document.querySelectorAll('button')]
function show(index){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  select('#earlier').src=scenes[index][0]
  select('#revised').src=scenes[index][1]
}
buttons.forEach((button,index)=>button.onclick=()=>show(index))
const slider=select('input')
slider.oninput=()=>{
  let x=+slider.value
  select('section').style.setProperty('--line',x+'%')
  const margin=88/select('section').clientWidth*100
  select('small').hidden=x<margin
  select('small+small').hidden=100-x<margin
  select('i').hidden=x===0||x===100
}
slider.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault()
  slider.value=Number(slider.value)+(e.key==='ArrowLeft'?-3:3)
  slider.oninput()
 }
}
window.onresize=slider.oninput
show(0)
slider.oninput()
</script>
<!--${license}-->
</html>`,
)
