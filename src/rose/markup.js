import { glyph } from '../lab/icons.js'

// The Rose's interface. The page and the form opened inside the game both
// mount this one copy.

// The seal draws one petal five times. The copies are written out rather
// than linked with <use>, so the seal never depends on ids outside the Rose.
const petal = (turn) =>
  '<g stroke="#ffd78a" stroke-width="1.7"' +
  (turn ? ' transform="rotate(' + turn + ')"' : '') +
  '>' +
  '<path d="M-6-18 Q-4-34-26-37 Q-2-37 6-18" fill="#55614a" />' +
  '<path d="M0-6C-37-15-27-47-7-42Q0-51 9-42C31-46 34-15 0-6" fill="#9e362a" />' +
  '<path d="M-15-34Q-24-28-11-20M0-40V-26M8-33L6-23" stroke-width="1.3" fill="none" />' +
  '<path d="M0-8C-17-8-18-26-6-26C-1-33 13-28 13-20Q15-12 0-8" fill="#ffe3a1" stroke="#802e20" />' +
  '</g>'

const html = `
  <canvas id="scene" aria-label="Explore the Rose. Drag to look, WASD to walk."></canvas>
  <main id="hud">
    <header>
      <div id="brand">
        <svg viewBox="-50 -50 100 100" id="seal" aria-hidden="true">
          ${[0, 72, 144, 216, 288].map(petal).join('')}
          <circle r="12" fill="#df9735" stroke="#70251e" stroke-width="3" />
          <circle r="6.5" fill="none" stroke="#722c18" stroke-dasharray="2 3.1" stroke-width="4" />
        </svg>
        <div>
          <small>Bankside &nbsp; · &nbsp; 1593</small>
          <h1>The Rose</h1>
        </div>
      </div>
      <nav>
        <button id="date" aria-label="Choose a date">
          <i data-i="ink"></i><span>October</span><i data-i="down"></i>
        </button>
        <button
          id="labels"
          aria-label="Show evidence labels"
          title="Evidence labels (C)"
          aria-pressed="false"
        >
          <i
            ><svg viewBox="0 0 24 24">
              <path d="M12 22Q-3 3 12 2Q27 3 12 22M9 9a3 3 0 1 1 6 0a3 3 0 1 1-6 0" /></svg></i
          ><span>Labels</span>
        </button>
        <button id="plan" title="Measured plan (P)">
          <i
            ><svg viewBox="0 0 24 24"><path d="M9 18l-7 3V6l7-3 6 3 7-3v15l-7 3zM9 3v15m6-12v15" /></svg></i
          >Plan
        </button>
        <button id="records" title="Sources and reconstruction notes (I)">
          <i data-i="book"></i>Sources
        </button>
        <button id="settings" aria-label="More controls" title="Controls and alternatives (H)">
          <i
            ><svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg
          ></i>
        </button>
      </nav>
    </header>
    <div id="dates" hidden>
      <button id="quiet">
        <small>October 1593</small><b>The empty house</b>No public performance is recorded.
      </button>
      <button id="company">
        <small>1 February 1593</small><b>The Jew of Malta</b>Lord Strange’s Men. The staging and crowd are
        imagined.
      </button>
    </div>
    <div id="pins"></div>
    <div id="touch"><b></b></div>
    <div id="alert" role="status"></div>
    <div id="focus">
      <button id="act" hidden><kbd>E</kbd><span></span></button>
      <button id="learn"><i data-i="book"></i><span></span><i data-i="right"></i></button>
    </div>
    <footer>
      <div id="location">
        <small id="period">October · Between seasons</small>
        <h2 id="title">The yard</h2>
      </div>
      <div id="tour"></div>
      <div id="utility">
        <button id="eye" aria-label="Switch view" title="First or third person (V)">
          <i
            ><svg viewBox="0 0 24 24">
              <path d="M1 12Q12-4 23 12Q12 28 1 12M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0" /></svg
          ></i>
        </button>
        <button id="sun" title="Cycle lighting (T)" aria-label="Change lighting">
          <i data-i="sun"></i>
        </button>
        <button id="expand" title="Hide controls (F)" aria-label="Hide interface">
          <i
            ><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" /></svg
          ></i>
        </button>
      </div>
    </footer>
    <div id="legend">
      <span><kbd>WASD</kbd> Walk</span><span>Drag to look</span><span>Scroll to zoom</span
      ><span><kbd>H</kbd> Controls</span>
    </div>
  </main>
  <button id="restore" hidden>Show controls</button>
  <dialog id="leaf">
    <button aria-label="Close" id="exit"><i data-i="x"></i></button>
    <div id="sheet"></div>
  </dialog>
  <aside id="loading"><span>Entering the Rose…</span></aside>
`

export const markup = html.replace(/<i data-i="(\w+)"><\/i>/g, (_, k) => '<i data-i="' + k + '">' + glyph(k) + '</i>')
