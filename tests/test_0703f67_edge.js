const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, SFX, spawnEntity, openAssetsModal, getCommandsForSelection,
    initMatch, updateSimulation, drawPixelCursor, canLandBuildingAt, confirmBuildingLand
  };
})();`
);

const winListeners = {};
let mockRect = { left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 };
const consoleRect = { left: 0, top: 462, right: 960, bottom: 640, width: 960, height: 178 };
let mockHitSelector = null;

function makeHitNode(sel) {
  return {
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
    createPattern: () => ({}),
    setLineDash() {}, clip() {}, rect() {},
    drawCalls: [],
    drawImage(...args) { this.drawCalls.push(args); },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
  return {
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { if (f === undefined) { if (this._s.has(c)) this._s.delete(c); else this._s.add(c); } else if (f) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null,
    getContext: () => ctx2d,
    getBoundingClientRect: () => (id === 'console-shell' ? consoleRect : mockRect),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const idx = this.children.indexOf(c); if (idx >= 0) this.children.splice(idx, 1); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {},
    _ctx2d: ctx2d
  };
}

const elCache = new Map();
let mockActiveEl = { tagName: 'BODY' };
const document = {
  body: makeEl('body'),
  documentElement: makeEl('html', 'docEl'),
  get activeElement() { return mockActiveEl; },
  elementFromPoint: () => makeHitNode(mockHitSelector),
  getElementById(id) {
    if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id));
    return elCache.get(id);
  },
  createElement: (tag) => makeEl(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {}
};

class MockImage {
  constructor() { this.naturalWidth = 64; this.naturalHeight = 64; this.width = 64; this.height = 64; }
  set src(v) { this._src = v; if (this.onload) this.onload(); }
  get src() { return this._src; }
}
class MockAudioContext {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
  resume() { return Promise.resolve(); }
  decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, length: ab.byteLength }); }
  createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
}

let mockNow = 1000;
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => mockNow },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: (f) => 'blob:mock/' + (f.name || 'x'), revokeObjectURL() {} },
  Blob: class { constructor(parts) { this.parts = parts; } },
  Image: MockImage,
  Audio: class { constructor(u) { this.src = u; this.paused = true; } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } },
  AudioContext: MockAudioContext,
  document,
  navigator: { userAgent: 'node-vm' },
  crypto: require('crypto').webcrypto,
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
  for (const fn of (winListeners.pointermove || [])) fn({ clientX: cx, clientY: cy });
}
function runCase(label, cx, cy, hitSel = null, steps = 10) {
  T.G.camX = 600; T.G.camY = 500; T.G.paused = false; T.G.edgeScrollCandidate = ''; T.G.edgeScrollSince = 0; mockActiveEl = { tagName: 'BODY' };
  document.getElementById('overlay-screen').classList.add('hidden');
  firePointer(cx, cy, hitSel);
  for (let i = 0; i < steps; i++) { mockNow += 33; T.updateSimulation(1 / 30, 1 / 30); }
  return { label, dx: Math.round((T.G.camX - 600) * 10) / 10, dy: Math.round((T.G.camY - 500) * 10) / 10 };
}

(async () => {
  T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
  T.G.viewW = 960; T.G.viewH = 640;

  const cases = [
    ['LEFT',             4,   250, null,              r => r.dx < 0 && r.dy === 0],
    ['RIGHT',            956, 250, null,              r => r.dx > 0 && r.dy === 0],
    ['TOP',              480, 4,   null,              r => r.dx === 0 && r.dy < 0],
    ['MAP-BOTTOM-HOLD',  480, 458, null,              r => r.dx === 0 && r.dy > 0],
    ['TOP-LEFT',         4,   4,   null,              r => r.dx < 0 && r.dy < 0],
    ['TOP-RIGHT',        956, 4,   null,              r => r.dx > 0 && r.dy < 0],
    ['BOTTOM-LEFT',      4,   458, null,              r => r.dx < 0 && r.dy > 0],
    ['BOTTOM-RIGHT',     956, 458, null,              r => r.dx > 0 && r.dy > 0],
    ['CONSOLE-BOT-LIP',  480, 636, '#console-shell',  r => r.dx === 0 && r.dy === 0],
    ['INTERIOR',         480, 250, null,              r => r.dx === 0 && r.dy === 0],
    ['CONSOLE-INFO',     480, 560, '#info-panel',     r => r.dx === 0 && r.dy === 0],
    ['CMD-BARRACKS-BTN', 850, 580, '.cmd-btn',        r => r.dx === 0 && r.dy === 0],
    ['CMD-BOTTOM-ROW',   850, 632, '.cmd-btn',        r => r.dx === 0 && r.dy === 0],
    ['MINIMAP',          80,  560, '#minimap-canvas', r => r.dx === 0 && r.dy === 0],
  ];
  const summary = [];
  for (const [label, x, y, hit, check] of cases) {
    const r = runCase(label, x, y, hit, 10);
    assert(check(r), `Failed ${label}: dx=${r.dx}, dy=${r.dy}`);
    summary.push(`${label}:(${r.dx},${r.dy})`);
  }

  // Test Barracks Train Marine button & SCV Build button actually work with ZERO camera movement
  T.G.minerals = 500;
  const rax = T.spawnEntity('barracks', 320, 320, 0); T.G.selectedIds = new Set([rax.id]);
  T.G.camX = 600; T.G.camY = 500;
  firePointer(850, 580, '.cmd-btn');
  for (let i = 0; i < 6; i++) { mockNow += 33; T.updateSimulation(1 / 30, 1 / 30); }
  assert.strictEqual(T.G.camX, 600); assert.strictEqual(T.G.camY, 500);
  const raxCmds = T.getCommandsForSelection([rax]);
  const trainMarine = raxCmds.find(c => c && c.key === 'KeyM');
  assert(trainMarine, 'Barracks train marine command must exist');
  trainMarine.fn();
  assert.strictEqual(rax.queue.length, 1, 'Clicking Barracks train marine must enqueue marine');

  const scv = T.G.entities.find(u => u.team === 0 && u.type === 'scv');
  T.G.selectedIds = new Set([scv.id]);
  firePointer(850, 628, '.cmd-btn');
  for (let i = 0; i < 6; i++) { mockNow += 33; T.updateSimulation(1 / 30, 1 / 30); }
  assert.strictEqual(T.G.camX, 600); assert.strictEqual(T.G.camY, 500);
  const scvCmds = T.getCommandsForSelection([scv]);
  const buildMenu = scvCmds.find(c => c && c.key === 'KeyB');
  assert(buildMenu, 'SCV build command must exist');
  buildMenu.fn();
  assert.strictEqual(T.G.buildSubMenu, true, 'Clicking SCV build button must open build submenu');

  // Test Modal open, Paused, and Input focused -> ZERO scroll
  T.G.camX = 600; T.G.camY = 500;
  T.openAssetsModal();
  firePointer(4, 250, null);
  for (let i = 0; i < 10; i++) { mockNow += 33; T.updateSimulation(1 / 30, 1 / 30); }
  assert.strictEqual(T.G.camX, 600, 'Modal open must not scroll');
  document.getElementById('modal-assets').style.display = 'none';
  document.getElementById('overlay-screen').classList.add('hidden');
  T.G.paused = false;

  T.G.camX = 600; T.G.camY = 500;
  mockActiveEl = { tagName: 'INPUT' };
  firePointer(4, 250, null);
  for (let i = 0; i < 10; i++) { mockNow += 33; T.updateSimulation(1 / 30, 1 / 30); }
  assert.strictEqual(T.G.camX, 600, 'Focused input must not scroll');
  mockActiveEl = { tagName: 'BODY' };

  // Test 0.5x CSS-scaled viewport
  mockRect = { left: 0, top: 0, right: 480, bottom: 320, width: 480, height: 320 };
  const scaledR = runCase('SCALED-RIGHT', 478, 125, null, 10);
  assert(scaledR.dx > 0 && scaledR.dy === 0, `Scaled viewport right scroll failed: ${JSON.stringify(scaledR)}`);
  mockRect = { left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 };

  // Baseline Core Regression
  T.G.race = 'terran'; T.G.scenario = 'skirmish'; T.initMatch('standard');
  const cc = T.G.entities.find(e => e.team === 0 && e.type === 'cc');
  const minNode = T.G.resources.find(r => r.kind === 'mineral' || r.type === 'mineral') || T.G.resources[0];
  assert.strictEqual(T.canLandBuildingAt(cc, minNode.x, minNode.y), false);
  cc.lifted = true; cc.x = 480; cc.y = 330; cc.state = 'idle';
  T.G.selectedIds = new Set([cc.id]); T.confirmBuildingLand(368, 368);
  for (let i = 0; i < 105; i++) T.updateSimulation(1 / 30, 1 / 30);
  assert.strictEqual(cc.lifted, false);
  T.drawPixelCursor(document.getElementById('game-canvas')._ctx2d, 200, 200, 'default');

  console.log('NODE_SIM_OFFSETS:', summary.join(' | '));
  console.log('EDGE_0703F67_REGRESSION=PASS');
})().catch(err => { console.error(err); process.exit(1); });
