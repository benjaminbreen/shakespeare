import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
export function display() {
  $('workroom').innerHTML = `
 <canvas id="work3d" aria-label="Drag to orbit the workbench. Scroll to zoom."></canvas>
 <div id="workTitle">
   <div><small id="place">Workshop · Bankside</small><h2 id="workName"></h2></div>
   <div class="laneGroup">
    <button id="workHome" title="Reset camera (0)" aria-label="Reset camera">${icon('rotate')}</button>
    <button id="workTime" title="Change lighting (T)" aria-label="Change lighting">${icon('sun')}</button>
    <button id="workAudio" title="Sound (M)" aria-label="Sound">${icon('quiet')}</button>
   </div>
 </div>
 <div id="workFilm">
  <div id="lineLabel"><span id="beatTitle"></span><span id="counter"></span></div>
  <div id="filmtrack"><div id="cutmarks"></div><input id="phases" type="range" min="0" max="2400" step="1" value="0" aria-label="Animation timeline"></div>
  <div class="filmrow">
    <div id="spool">
     <button id="workPlay" title="Pause (Space)" aria-label="Pause">${icon('pause')}</button>
     <button id="workStep" title="Next frame (.)" aria-label="Next frame">${icon('frame')}</button>
     <button id="workRepeat" title="Loop sequence" aria-label="Loop sequence">${icon('cw')}</button>
     <select aria-label="Playback speed" id="workSpeed"><option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="1.5">1½×</option><option value="2">2×</option></select>
    </div>
    <div id="workCameras">
     <button data-view="room">Room</button><button data-view="hands">Hands</button>
     <button data-view="detail">Page</button><button data-view="face">Face</button>
    </div>
  </div>
 </div>
 <div id="workBusy">Opening the workshop…</div>`
  $('workpanel').innerHTML = `
 <div id="role"><div>
  <small>Actor</small><label><select aria-label="Workshop actor" id="castAs"></select>${icon('down')}</label></div>
  <button id="same" title="Keep this actor across trades" aria-label="Keep this actor across trades">${icon('pin')}</button>
  <button id="editRole" title="Edit in Solo">Edit ${icon('up')}</button></div>
 <nav id="workNav"><button data-work="cues">Sequence</button><button data-work="jobs">Trades <span>11</span></button><button data-work="kept">Saved <span id="workCount">0</span></button></nav>
 <section id="workScroll">
  <div id="cuepanel">
    <div id="jobnav">
     <button id="prevTrade" title="Previous trade (Q)" aria-label="Previous trade">${icon('left')}</button>
     <button id="tradeMenu" title="Choose a trade"></button>
     <button id="nextTrade" title="Next trade (E)" aria-label="Next trade">${icon('right')}</button>
    </div>
    <div id="cues"></div>
    <div id="draft">
     <button id="leaf" title="Inspect the page"><canvas width="666" height="174" aria-label="The current revisions" id="ink"></canvas></button>
     <div><button id="workLines">${icon('quill')} Your lines</button><button id="keepPage">${icon('save')} Save page</button></div>
    </div>
    <div id="workDescription"><h3>At the bench</h3><p></p></div>
  </div>
  <div id="jobpanel" hidden></div>
  <div id="keptpanel" hidden></div>
 </section>
 <footer id="workFooter">
 <button id="fromStart">${icon('reset')} Restart</button>
 <button id="markCue">${icon('quill')} Keep gesture</button>
 </footer>`
  const dialog = document.createElement('dialog')
  dialog.id = 'lineEditor'
  dialog.innerHTML = `<form id="revise" method="dialog">
   <small>The King in his Shirt</small>
   <h2>A better answer</h2>
   <p>The porter asks the king, “Then where is thy crown?” Write the answer Will strikes out, then the one he keeps.</p>
   <label>First thought<input id="thought" required maxlength="32" autocomplete="off"></label>
   <label>Revision<input id="revision" required maxlength="32" autocomplete="off"></label>
   <p id="lineError">Up to 32 characters each. Use English letters and simple punctuation.</p>
   <div><button type="button" id="useOriginal">Original lines</button><button type="button" id="noEdit">Cancel</button><button id="writeLines" type="submit">Write</button></div>
  </form>`
  document.body.append(dialog)
}
export const captions = {
  sew: 'Follow the thread as the needle returns through the linen and the stitched border grows.',
  bind: 'A gathering of folded sheets rests against the sewing frame. Follow the shuttle of the thread through the folds.',
  print: 'The printer rubs the back of the paper, then lifts it from the block to inspect the impression.',
  paint: 'Watch the brush pick up color and add gold details to the miniature.',
  weigh: 'Watch the beam tilt when the clerk transfers a coin to the pan.',
  baker: 'Look at the heels of the palms. The dough spreads under pressure and gathers again on the return.',
  potter: 'The hands guide the turning clay. Watch the rim widen and the walls of the vessel rise.',
  herbal: 'One hand holds the mortar steady while the other presses the pestle into the herbs.',
  pastry: 'The rolling pin travels back and forth as the dough flattens and spreads.',
  inn: 'The jug tips toward the cup. Watch the surface of the ale as the innkeeper raises it for a taste.',
}
