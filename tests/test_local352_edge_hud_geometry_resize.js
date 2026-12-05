const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

const gamePath = fs.existsSync(path.resolve(__dirname, '../src/game.js'))
  ? path.resolve(__dirname, '../src/game.js')
  : path.resolve(__dirname, 'repo_work/src/game.js');

let js = fs.readFileSync(gamePath, 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, initMatch, updateSimulation, resizeCanvas, getMapViewportHeight,
    getEdgeScrollCandidate, clearPointerViewport,
    isPointerOverVisibleHudOverlay: (typeof isPointerOverVisibleHudOverlay === 'function') ? isPointerOverVisibleHudOverlay : null
  };
})();`
);

const winListeners = {};
const canvasListeners = {};
// Offset + 2x CSS-scaled canvas: logical 960x640 rendered into 480x320 CSS box at (50, 30)
let canvasRect = { left: 50, top: 30, right: 530, bottom: 350, width: 480, height: 320 };
// Console occupies bottom 89 CSS px (= 178 logical px): top = 350 - 89 = 261
let consoleRect = { left: 50, top: 261, right: 530, bottom: 350, width: 480, height: 89 };
// #cmd-tooltip sits right above #console-shell on the right side (bottom map strip!)
let cmdTooltipRect = { left: 380, top: 220, right: 525, bottom: 260, width: 145, height: 40 };
let cmdTooltipDisplay = 'none';
let mockHitElement = null; // null or 'canvas' simulates real Chrome pointer-events:none pass-through!

const elCache = new Map();
function makeEl(tag = 'div', id = '') {
  const ctx2d = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clearRect() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 20 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {}, drawImage() {},
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
  const el = {
    tagName: tag.toUpperCase(), id,
    style: id === 'cmd-tooltip' ? { get display() { return cmdTooltipDisplay; }, set display(v) { cmdTooltipDisplay = v; } } : {},
    dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640,
    get clientWidth() { return id === 'viewport-wrap' ? Math.round(canvasRect.width * 2) : 960; },
    get clientHeight() { return id === 'viewport-wrap' ? Math.round(canvasRect.height * 2) : 640; },
    children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener(ev, fn) {
      if (id === 'game-canvas') (canvasListeners[ev] = canvasListeners[ev] || []).push(fn);
    },
    removeEventListener() {},
    setPointerCapture() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest(sel) {
      if (!sel) return null;
      const parts = sel.split(',').map(s => s.trim());
      if (id && parts.includes('#' + id)) return this;
      return null;
    },
    getContext: () => ctx2d,
    getBoundingClientRect() {
      if (id === 'console-shell') return consoleRect;
      if (id === 'cmd-tooltip') return cmdTooltipDisplay === 'none' ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : cmdTooltipRect;
      return canvasRect;
    },
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); else this.children.shift(); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {}
  };
  return el;
}

const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' },
  elementFromPoint() {
    if (mockHitElement) return mockHitElement;
    return elCache.get('game-canvas') || makeEl('canvas', 'game-canvas');
  },
  getElementById(id) {
    if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id));
    return elCache.get(id);
  },
  createElement: (t) => makeEl(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};

let mockNow = 1000;
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => mockNow }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: class {},
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 1024, innerHeight: 700, devicePixelRatio: 2,
  getComputedStyle(el) {
    if (el && el.id === 'cmd-tooltip') return { display: cmdTooltipDisplay, visibility: 'visible', opacity: '1' };
    return { display: 'none', visibility: 'hidden', opacity: '0' };
  },
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

function firePointerMove(cx, cy, hitEl = null) {
  mockHitElement = hitEl;
  for (const fn of (winListeners.pointermove || [])) fn({ clientX: cx, clientY: cy, isTrusted: false, buttons: 0 });
}
function step(steps = 12, dt = 1 / 30) {
  for (let i = 0; i < steps; i++) { mockNow += Math.round(dt * 1000); T.updateSimulation(dt, dt); }
}

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.G.viewW = 960; T.G.viewH = 640;

// 1. REAL pointer-events:none tooltip test:
//    #cmd-tooltip is VISIBLE at bottom-right above #console-shell (left:380..525, top:220..260).
//    In real Chrome, elementFromPoint() passes through pointer-events:none and returns #game-canvas!
//    Hovering (450, 258) inside visible #cmd-tooltip MUST NOT scroll camera!
cmdTooltipDisplay = 'block';
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
firePointerMove(450, 258, document.getElementById('game-canvas'));
step(12);
assert.strictEqual(T.G.camY, 500, `Visible pointer-events:none #cmd-tooltip must block bottom edge-scroll even when elementFromPoint returns canvas (got camY=${T.G.camY})`);

// 2. Bare bottom map edge OUTSIDE visible #cmd-tooltip (x=200, y=258 -> logical sy=456 inside 450..462 strip) MUST still scroll down!
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
firePointerMove(200, 258, document.getElementById('game-canvas'));
step(12);
assert(T.G.camY > 500, `Bare bottom map strip outside tooltip must still scroll downward (got camY=${T.G.camY})`);

// 3. All 4 edges & 4 corners on 2x CSS-scaled offset canvas scroll cleanly; bottom console button never scrolls
cmdTooltipDisplay = 'none';
const edgeCases = [
  { name: 'LEFT', cx: 52, cy: 140, dx: -1, dy: 0 },
  { name: 'RIGHT', cx: 528, cy: 140, dx: 1, dy: 0 },
  { name: 'TOP', cx: 290, cy: 32, dx: 0, dy: -1 },
  { name: 'BOTTOM', cx: 290, cy: 259, dx: 0, dy: 1 },
  { name: 'TOP-LEFT', cx: 52, cy: 32, dx: -1, dy: -1 },
  { name: 'TOP-RIGHT', cx: 528, cy: 32, dx: 1, dy: -1 },
  { name: 'BOT-LEFT', cx: 52, cy: 259, dx: -1, dy: 1 },
  { name: 'BOT-RIGHT', cx: 528, cy: 259, dx: 1, dy: 1 }
];
for (const ec of edgeCases) {
  T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
  firePointerMove(ec.cx, ec.cy, document.getElementById('game-canvas'));
  step(12);
  if (ec.dx < 0) assert(T.G.camX < 600, `${ec.name} must scroll left`);
  if (ec.dx > 0) assert(T.G.camX > 600, `${ec.name} must scroll right`);
  if (ec.dy < 0) assert(T.G.camY < 500, `${ec.name} must scroll up`);
  if (ec.dy > 0) assert(T.G.camY > 500, `${ec.name} must scroll down`);
}
// Bottom console button inside #console-shell (clientY=300 >= 261) must NEVER scroll
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
firePointerMove(480, 300, document.getElementById('cmd-panel'));
step(12);
assert.strictEqual(T.G.camX, 600); assert.strictEqual(T.G.camY, 500);

// 4. Resize re-projection: hovering right edge (cx=528), then window resizes wider (canvas right becomes 700 -> cx=528 is now interior!)
//    resizeCanvas() MUST re-project pointer coords and stop edge-scroll!
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
firePointerMove(528, 140, document.getElementById('game-canvas'));
step(3);
assert(T.G.camX > 600, 'Pre-resize right edge must scroll');
const camAfterPreResize = T.G.camX;
canvasRect = { left: 50, top: 30, right: 750, bottom: 350, width: 700, height: 320 };
consoleRect = { left: 50, top: 261, right: 750, bottom: 350, width: 700, height: 89 };
T.resizeCanvas();
step(8);
assert.strictEqual(T.G.camX, camAfterPreResize, `After resize moves pointer into map interior, camera must stop scrolling (before=${camAfterPreResize}, after=${T.G.camX})`);

// Restore 2x scaled rect for drag & wheel tests
canvasRect = { left: 50, top: 30, right: 530, bottom: 350, width: 480, height: 320 };
consoleRect = { left: 50, top: 261, right: 530, bottom: 350, width: 480, height: 89 };
T.resizeCanvas();

// 5. CSS-scaled middle-mouse drag panning must scale client delta by viewW/rect.width (=2x)
T.G.camX = 600; T.G.camY = 500;
for (const fn of (canvasListeners.pointerdown || [])) fn({ button: 1, clientX: 250, clientY: 150, pointerId: 1, isTrusted: false, buttons: 4 });
for (const fn of (winListeners.pointermove || [])) fn({ clientX: 200, clientY: 120, isTrusted: false, buttons: 4 });
assert.strictEqual(T.G.camX, 700, `2x CSS-scaled drag -50px X must pan +100 world px (got ${T.G.camX})`);
assert.strictEqual(T.G.camY, 560, `2x CSS-scaled drag -30px Y must pan +60 world px (got ${T.G.camY})`);
// blur must clear stuck drag state so edge-scroll is not permanently blocked
for (const fn of (winListeners.blur || [])) fn({ type: 'blur' });
assert.strictEqual(T.G.drag.active, false, 'window blur must clear G.drag.active');

// 6. Wheel while paused must NOT scroll camera; wheel while running clears followId
T.G.paused = true; T.G.camY = 500;
for (const fn of (canvasListeners.wheel || [])) fn({ deltaX: 0, deltaY: 100, shiftKey: false, preventDefault() {} });
assert.strictEqual(T.G.camY, 500, 'Wheel while paused must NOT scroll camera');
T.G.paused = false; T.G.followId = 99;
for (const fn of (canvasListeners.wheel || [])) fn({ deltaX: 0, deltaY: 100, shiftKey: false, preventDefault() {} });
assert(T.G.camY > 500 && T.G.followId === null, 'Wheel while running must scroll camera and clear followId');

console.log('LOCAL_352_EDGE_HUD_GEOMETRY_RESIZE_TEST=PASS');
