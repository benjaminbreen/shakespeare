import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
export function setupStreet() {
  $('laneView').innerHTML = `
    <canvas id="walkCanvas" aria-label="Move with WASD. Hold Shift to run. Drag to look, scroll to zoom." tabindex="0"></canvas>
    <div id="laneTop">
     <div><small id="period">Bankside · 1593</small><h2 id="streetName">The Street</h2></div>
     <div class="laneGroup">
      <button id="resetCamera" title="Reset camera (0)" aria-label="Reset camera">${icon('rotate')}</button>
      <button id="hour" title="Change the light (T)" aria-label="Change the light">${icon('sun')}</button>
      <button id="ears" title="Sound (M)" aria-label="Sound">${icon('quiet')}</button>
     </div>
    </div>
    <button id="keep" hidden>${icon('quill')}<div><small id="caught"></small><span id="caption"></span></div><kbd>G</kbd></button>
    <div id="stick"><div></div></div>
    <button id="sprint">Run</button>
    <div id="laneBar">
     <div id="timeBox">
       <button id="hold" title="Pause or resume (Space)" aria-label="Pause">${icon('pause')}</button>
       <button data-rate=".25">¼×</button><button data-rate=".5">½×</button><button data-rate="1">1×</button>
       <button id="step" title="Advance one frame (.)" aria-label="Advance one frame">${icon('frame')}</button>
     </div>
     <div id="walkHints"><kbd>WASD</kbd> Walk <kbd>Shift</kbd> Run <kbd>Drag</kbd> Look</div>
     <div id="reel" hidden><input id="scrub" type="range" min="0" max="100" step="1" aria-label="Scrub replay"><button id="live">${icon('x')} Back</button></div>
    </div>
    <div id="busy">Setting the scene…</div>`
  $('director').innerHTML = `
  <div id="lead">
   ${icon('person')}
   <div><small>Walk as</small><label><select id="walker" aria-label="Walk as"></select>${icon('down')}</label></div>
   <button id="editActor" title="Edit this figure in Solo">Edit ${icon('up')}</button>
  </div>
  <nav id="streetTabs">
   <button id="practice">Street tests</button>
   <button id="book">${icon('book')} Notebook <span id="total"></span></button>
  </nav>
  <div id="directScroll">
   <div id="drills">
    <div class="streetRow" id="exercise"><h3>Free walk</h3><button id="restart" title="Return to the head of the lane (X)">${icon('reset')} Start over</button></div>
    <p id="instruction">Walk into the crowd. Press G to keep a reaction for your play.</p>
    <div class="ruled"><h3>Shoulder bump</h3></div>
    <label>Meet<select id="other"></select></label>
    <div class="streetRow">Approach<div class="pair" id="approach"><button data-fast="0">Walk</button><button data-fast="1">Run</button></div></div>
    <div class="streetRow">Contact<div class="pair" id="side"><button data-side="-1">Left</button><button data-side="0">Centre</button><button data-side="1">Right</button></div></div>
    <div class="streetRow" id="trials">
     <button id="crash">${icon('go')} Bump</button>
     <button id="reverse" title="Test a sprint, stop, half-turn and return">${icon('cw')} Run &amp; turn</button>
    </div>
    <div class="ruled"><h3>Last encounters</h3></div>
    <div id="observed"></div>
   </div>
   <div id="memoryPage" hidden>
    <div class="ruled"><h3>Collected gestures</h3></div>
    <p>Replay a meeting, or cast <span id="as"></span> in the other person’s part.</p>
    <div id="entries"></div>
    <button id="exportBook">${icon('save')} Save notebook</button>
    <button id="importBook">${icon('open')} Load notebook</button><input type="file" id="importData" accept=".json,application/json" hidden>
   </div>
  </div>
  <footer id="testBar"><button id="marks">${icon('steps')} Plant marks</button><button id="replay">${icon('ccw')} Replay <kbd>R</kbd></button></footer>`
}
