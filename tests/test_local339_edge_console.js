const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, spawnEntity, initMatch, updateSimulation,
    getCommandsForSelection, getMapViewportHeight, getMaxCameraY,
    openAssetsModal
  };
})();`
);

const winListeners = {};
const docListeners = {};
const elListeners = {};
let mockRect = { left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 };
let consoleRect = { left: 0, top: 462, right: 960, bottom: 640, width: 960, height: 178 };
let mockHitSelector = null;

function makeHitNode(sel) {
  return {
    tagName: 'DIV',
    id: sel && sel.startsWith('#') ? sel.slice(1) : '',
    className: sel && sel.startsWith('.') ? sel.slice(1) : '',
    closest(query) {
      if (!sel) return null;
      return query.split(',').map(s => s.trim()).some(part => sel === part || sel.includes(part)) ? this : null;
    }
  };
}

function makeEl(tag = 'div', id = '') {
  const ctx2d = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clearRect() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 20 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {},
    drawImage() {},
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
  return {
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener(ev, fn) { const k = `${id}:${ev}`; (elListeners[k] = elListeners[k] || []).push(fn); },
    removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => (id === 'console-shell' ? consoleRect : (id === 'minimap-canvas' ? { left: 12, top: 486, right: 150, bottom: 620, width: 138, height: 134 } : mockRect)),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {}
  };
}

const elCache = new Map();
let mockActiveEl = { tagName: 'BODY' };
const document = {
  body: makeEl('body'),
  documentElement: makeEl('html', 'docEl'),
  get activeElement() { return mockActiveEl; },
  elementFromPoint: () => makeHitNode(mockHitSelector),
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [],
  addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); }
};
class MockImage { constructor() { this.naturalWidth = 64; this.naturalHeight = 64; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
let mockNow = 1000;
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => mockNow }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

function firePointer(cx, cy, hitSel = null) {
  mockHitSelector = hitSel;
  for (const fn of (winListeners.pointermove || [])) fn({ clientX: cx, clientY: cy, isTrusted: false, buttons: 0 });
}
function step(steps = 12, dt = 1 / 30) {
  for (let i = 0; i < steps; i++) { mockNow += Math.round(dt * 1000); T.updateSimulation(dt, dt); }
}

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.G.viewW = 960; T.G.viewH = 640;

// 1. Bottom console (#console-shell, #cmd-panel bottom lip, left/right console edges, #top-bar) MUST NEVER scroll camera!
const forbiddenCases = [
  ['CONSOLE-BOTTOM-LIP',   850, 637, '#cmd-panel'],
  ['CONSOLE-SHELL-GAP',    480, 637, '#console-shell'],
  ['CONSOLE-LEFT-EDGE',    4,   560, '#console-shell'],
  ['CONSOLE-RIGHT-EDGE',   956, 560, '#console-shell'],
  ['CONSOLE-MINIMAP-LIP',  80,  637, '#minimap-frame'],
  ['CONSOLE-INFO-LIP',     480, 637, '#info-panel'],
  ['TOP-BAR-RESOURCE-HUD', 850, 8,   '#top-bar'],
  ['CG-TABS-BAR',          480, 458, '#cg-tabs'],
];
for (const [label, x, y, hit] of forbiddenCases) {
  T.G.camX = 600; T.G.camY = 500;
  firePointer(x, y, hit);
  step(12);
  assert.strictEqual(T.G.camX, 600, `${label} must NOT scroll horizontally (got camX=${T.G.camX})`);
  assert.strictEqual(T.G.camY, 500, `${label} must NOT scroll vertically (got camY=${T.G.camY})`);
}

// 2. Quick downward sweep across map bottom edge (mapH-4 = 458) for 60ms into #cmd-panel must NOT drift camera downward!
T.G.camX = 600; T.G.camY = 500;
firePointer(850, 458, null);
step(2, 1 / 30); // ~66ms pass-through
firePointer(850, 560, '.cmd-btn');
step(6, 1 / 30);
assert.strictEqual(T.G.camY, 500, `Passing downward into #cmd-panel must NOT drag map down (got camY=${T.G.camY})`);

// 3. Deliberate hold inside effective map viewport (0 <= sy < mapH=462) at all 4 edges & 4 corners MUST scroll smoothly!
const validCases = [
  ['MAP-LEFT',         4,   230, (dx, dy) => dx < 0 && dy === 0],
  ['MAP-RIGHT',        956, 230, (dx, dy) => dx > 0 && dy === 0],
  ['MAP-TOP',          480, 4,   (dx, dy) => dx === 0 && dy < 0],
  ['MAP-BOTTOM',       480, 458, (dx, dy) => dx === 0 && dy > 0],
  ['MAP-TOP-LEFT',     4,   4,   (dx, dy) => dx < 0 && dy < 0],
  ['MAP-TOP-RIGHT',    956, 4,   (dx, dy) => dx > 0 && dy < 0],
  ['MAP-BOTTOM-LEFT',  4,   458, (dx, dy) => dx < 0 && dy > 0],
  ['MAP-BOTTOM-RIGHT', 956, 458, (dx, dy) => dx > 0 && dy > 0],
];
for (const [label, x, y, check] of validCases) {
  T.G.camX = 600; T.G.camY = 500;
  firePointer(480, 230, null); step(1); // reset candidate cleanly
  firePointer(x, y, null);
  step(12); // 400ms hold -> clears 140ms bottom dwell and scrolls smoothly
  const dx = T.G.camX - 600, dy = T.G.camY - 500;
  assert(check(dx, dy), `${label} inside effective map viewport must scroll (dx=${dx}, dy=${dy})`);
}

// 4. Minimap drag stays independent: pointerdown sets G.miniDragging=true immediately; pointerup clears it immediately
const mmDown = elListeners['minimap-canvas:pointerdown'] || [];
const winUp = winListeners.pointerup || [];
assert(mmDown.length > 0, 'minimap-canvas pointerdown listener must exist');
mmDown.forEach(fn => fn({ button: 0, altKey: false, clientX: 80, clientY: 550 }));
assert.strictEqual(T.G.miniDragging, true, 'Minimap pointerdown must set G.miniDragging=true immediately');
winUp.forEach(fn => fn({}));
assert.strictEqual(T.G.miniDragging, false, 'Window pointerup must clear G.miniDragging=false immediately');

// 5. Pointer leave / blur clears viewport & edgeScrollCandidate cleanly
firePointer(4, 230, null); step(3);
for (const fn of (winListeners.blur || [])) fn({ type: 'blur' });
assert.strictEqual(T.G.mouseInViewport, false, 'blur must clear mouseInViewport');
assert.strictEqual(T.G.edgeScrollCandidate, '', 'blur must reset edgeScrollCandidate');
assert.strictEqual(T.G.edgeScrollArmed, false, 'blur must reset edgeScrollArmed');

// 6. Camera boundary clamping on resize / fullscreen change
T.G.camX = 99999; T.G.camY = 99999;
mockRect = { left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720 };
consoleRect = { left: 0, top: 542, right: 1280, bottom: 720, width: 1280, height: 178 };
for (const fn of (docListeners.fullscreenchange || [])) fn({});
step(1);
assert(T.G.camX <= Math.max(0, 2400 - T.G.viewW), 'camX must clamp within MAP_W - viewW');
assert(T.G.camY <= T.getMaxCameraY(), 'camY must clamp within MAP_H - mapViewportH');

console.log('LOCAL_339_EDGE_CONSOLE_TEST=PASS');
