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
    G, SFX, ART_SHEET, LOCAL_SPRITE_PROVENANCE, TEAM_PLAYER, TEAM_ENEMY,
    initMatch, spawnEntity, updateSimulation, resizeCanvas, fireWeapon, dealDamage,
    resolveUnitAnimationState, resolveBuildingAnimationState, resolveDeathAnimationFrame,
    getLocalAssetAuditReport
  };
})();`
);

const winListeners = {};
let oscCount = 0;
let bufferSourcePlays = 0;
let winW = 1280, winH = 720;
let canvasRect = { left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720 };
let consoleRect = { left: 0, top: 542, right: 1280, bottom: 720, width: 1280, height: 178 };
let cmdTooltipRect = { left: 1080, top: 496, right: 1270, bottom: 540, width: 190, height: 44 };
let cmdTooltipDisplay = 'none';
let mockHitElement = null;

function setWindowSize(w, h) {
  winW = w; winH = h;
  canvasRect = { left: 0, top: 0, right: w, bottom: h, width: w, height: h };
  consoleRect = { left: 0, top: h - 178, right: w, bottom: h, width: w, height: 178 };
  cmdTooltipRect = { left: w - 200, top: h - 224, right: w - 10, bottom: h - 180, width: 190, height: 44 };
}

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
  return {
    tagName: tag.toUpperCase(), id,
    style: id === 'cmd-tooltip' ? { get display() { return cmdTooltipDisplay; }, set display(v) { cmdTooltipDisplay = v; } } : {},
    dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    get width() { return winW; }, set width(_) {},
    get height() { return winH; }, set height(_) {},
    get clientWidth() { return winW; }, get clientHeight() { return winH; },
    children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {}, setPointerCapture() {},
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
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' },
  elementFromPoint() { return mockHitElement || elCache.get('game-canvas') || makeEl('canvas', 'game-canvas'); },
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (t) => makeEl(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
class MockImage { constructor(tag) { this.tag = tag; this.naturalWidth = 512; this.naturalHeight = 1088; this.src = `blob:fixture/${tag}.png`; } }
let mockNow = 1000;
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => mockNow }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { return Promise.resolve(); }
    createOscillator() { oscCount++; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() { return { connect() {}, start() { bufferSourcePlays++; }, stop() {} }; }
    createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
  },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  get innerWidth() { return winW; }, get innerHeight() { return winH; }, devicePixelRatio: 1,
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

function fireMove(cx, cy, hitEl = null) {
  mockHitElement = hitEl;
  for (const fn of (winListeners.pointermove || [])) fn({ clientX: cx, clientY: cy, isTrusted: false, buttons: 0 });
}
function stepMs(totalMs, stepSizeMs = 33) {
  const n = Math.max(1, Math.round(totalMs / stepSizeMs));
  for (let i = 0; i < n; i++) { mockNow += stepSizeMs; T.updateSimulation(stepSizeMs / 1000, stepSizeMs / 1000); }
}

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();

// === PART 1: Bottom-Right & Bottom-Left Corner Pass-Through Anti-Jerk Dwell (< 140ms) ===
setWindowSize(1280, 720);
T.resizeCanvas();

// Sweeping downward-right toward #cmd-panel for 99ms (< 140ms dwell) MUST NOT jerk camX OR camY!
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
fireMove(1276, 538, document.getElementById('game-canvas')); // dx=+1, dy=+1 in bottom strip
stepMs(99, 33);
assert.strictEqual(T.G.camX, 600, `Brief pass-through (<140ms) at bottom-right corner above #cmd-panel must NOT jerk camX (got ${T.G.camX})`);
assert.strictEqual(T.G.camY, 500, `Brief pass-through (<140ms) at bottom-right corner above #cmd-panel must NOT jerk camY (got ${T.G.camY})`);

// Holding deliberately at bottom-right corner past 140ms MUST still scroll diagonally (camX > 600 && camY > 500)
stepMs(200, 33);
assert(T.G.camX > 600 && T.G.camY > 500, `Deliberate hold (>140ms) at bottom-right corner must scroll diagonally (got ${T.G.camX}, ${T.G.camY})`);

// Same for bottom-left corner above #minimap-frame
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
fireMove(4, 538, document.getElementById('game-canvas')); // dx=-1, dy=+1
stepMs(99, 33);
assert.strictEqual(T.G.camX, 600, `Brief pass-through (<140ms) at bottom-left corner above #minimap-frame must NOT jerk camX (got ${T.G.camX})`);
assert.strictEqual(T.G.camY, 500, `Brief pass-through (<140ms) at bottom-left corner above #minimap-frame must NOT jerk camY (got ${T.G.camY})`);
stepMs(200, 33);
assert(T.G.camX < 600 && T.G.camY > 500, `Deliberate hold (>140ms) at bottom-left corner must scroll diagonally`);

// === PART 2: Multi-Window-Size Matrix (640x420, 1280x720, 1920x1080) ===
for (const [w, h] of [[640, 420], [1280, 720], [1920, 1080]]) {
  setWindowSize(w, h);
  T.resizeCanvas();
  const mapH = h - 178;

  // Bare right edge scrolls right
  cmdTooltipDisplay = 'none';
  T.G.camX = 400; T.G.camY = 400; T.G.edgeScrollCandidate = '';
  fireMove(w - 4, Math.floor(mapH / 2), document.getElementById('game-canvas'));
  stepMs(132, 33);
  assert(T.G.camX > 400, `${w}x${h}: bare right edge must scroll right`);

  // Visible #cmd-tooltip locks bottom edge even when elementFromPoint returns canvas
  cmdTooltipDisplay = 'block';
  T.G.camX = 400; T.G.camY = 400; T.G.edgeScrollCandidate = '';
  fireMove(w - 60, mapH - 4, document.getElementById('game-canvas'));
  stepMs(300, 33);
  assert.strictEqual(T.G.camY, 400, `${w}x${h}: visible #cmd-tooltip must lock bottom edge-scroll`);

  // Hovering #minimap-frame and #cmd-panel never scrolls
  cmdTooltipDisplay = 'none';
  for (const hudId of ['minimap-frame', 'cmd-panel']) {
    T.G.camX = 400; T.G.camY = 400; T.G.edgeScrollCandidate = '';
    fireMove(hudId === 'minimap-frame' ? 40 : w - 40, h - 40, document.getElementById(hudId));
    stepMs(300, 33);
    assert.strictEqual(T.G.camX, 400, `${w}x${h}: hovering #${hudId} must not scroll X`);
    assert.strictEqual(T.G.camY, 400, `${w}x${h}: hovering #${hudId} must not scroll Y`);
  }
}

// === PART 3: Protoss Cannon, Zerg Mutalisk, Zerg Sunken 4-State Animation & Weapon SFX Linkage ===
function installFixture4State(key, ox = 2, oy = -4) {
  const mk = (s) => new MockImage(`${key}_${s}`);
  T.ART_SHEET[key] = {
    idle:   { img: mk('idle'),   maskImg: mk('idle_m'),   frames: 1, rows: 17, fw: 64, fh: 64, fps: 8,  scale: 1, offsetX: ox, offsetY: oy },
    walk:   { img: mk('walk'),   maskImg: mk('walk_m'),   frames: 8, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: ox, offsetY: oy },
    attack: { img: mk('attack'), maskImg: mk('attack_m'), frames: 6, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: ox, offsetY: oy },
    death:  { img: mk('death'),  maskImg: mk('death_m'),  frames: 8, rows: 17, fw: 64, fh: 64, fps: 10, scale: 1, offsetX: ox, offsetY: oy }
  };
  for (const st of ['idle', 'walk', 'attack', 'death']) {
    T.LOCAL_SPRITE_PROVENANCE[`${key}:${st}`] = {
      slot: key, kind: 'sprite', animState: st,
      isTestFixture: true, provenanceStatus: 'test_fixture_non_original'
    };
  }
}
const dummyBuf = { duration: 0.2 };
for (const s of ['photon', 'acid', 'burrow']) {
  T.SFX.customBuffers[s] = dummyBuf; T.SFX.customPools[s] = [dummyBuf];
}

for (const [key, isBldg, expectedSfx] of [['cannon', true, 'photon'], ['mutalisk', false, 'acid'], ['sunken', true, 'burrow']]) {
  installFixture4State(key, 2, -4);
  T.G.entities = []; T.G.deathAnims = [];
  const e = T.spawnEntity(key, 400, 400, T.TEAM_PLAYER);
  if (isBldg) { e.underConstruction = false; e.hp = e.maxHp; }
  const foe = T.spawnEntity('marine', 320, 400, T.TEAM_ENEMY); // West

  T.SFX.lastEvent = null;
  T.fireWeapon(e, foe);
  assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === expectedSfx && T.SFX.lastEvent.source === 'local_custom',
    `${key} fireWeapon must trigger ${expectedSfx} SFX (got ${JSON.stringify(T.SFX.lastEvent)})`);

  foe.x = 1500;
  T.updateSimulation(0.30, 0.30);
  const st = isBldg ? T.resolveBuildingAnimationState(e) : T.resolveUnitAnimationState(e);
  assert.strictEqual(st.animState, 'attack', `${key} must stay in attack at 0.30s`);
  assert.strictEqual(st.rowIdx, 8, `${key} West shot rowIdx=8`);
  assert.strictEqual(st.mirrored, true, `${key} West shot mirrored=true`);
  assert.strictEqual(st.hasMask, true, `${key} must expose team-color mask`);

  T.dealDamage(foe, e, 9999);
  assert.strictEqual(T.G.deathAnims.length, 1, `${key} death must spawn 1 deathAnim`);
  assert.strictEqual(T.resolveDeathAnimationFrame(T.G.deathAnims[0]).hasMask, true);
  T.updateSimulation(1.0, 1.0);
  assert.strictEqual(T.G.deathAnims.length, 0, `${key} deathAnim must clean up`);
}

const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-361', `Expected version local-361, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);

console.log('LOCAL_356_EDGE_CORNER_DWELL_MULTIWINDOW_ANIM_TEST=PASS');
