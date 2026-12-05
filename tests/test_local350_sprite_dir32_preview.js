const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, ART_SHEET, LOCAL_SPRITE_PROVENANCE,
    resolveSpriteSheetDirection,
    previewLoadedSprite, changeSpritePreviewDirection, cycleSpritePreviewState,
    setSpritePreviewDirection: (typeof setSpritePreviewDirection === 'function') ? setSpritePreviewDirection : null,
    getSpritePreviewDirectionMapping: (typeof getSpritePreviewDirectionMapping === 'function') ? getSpritePreviewDirectionMapping : null,
    stepSpritePreviewFrame: (typeof stepSpritePreviewFrame === 'function') ? stepSpritePreviewFrame : null,
    toggleSpritePreviewPlay: (typeof toggleSpritePreviewPlay === 'function') ? toggleSpritePreviewPlay : null,
    getSpritePreviewState: (typeof getSpritePreviewState === 'function') ? getSpritePreviewState : null,
    getLocalAssetAuditReport
  };
})();`
);

const elCache = new Map();
function makeEl(tag = 'div', id = '') {
  const ctx2d = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clearRect() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 20 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {},
    drawCalls: [],
    drawImage(...args) { this.drawCalls.push(args); },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
  return {
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '0', checked: true, textContent: '', innerHTML: '',
    width: id === 'sprite-preview-canvas' ? 64 : 960,
    height: id === 'sprite-preview-canvas' ? 64 : 640,
    clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); else this.children.shift(); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {},
    _ctx2d: ctx2d
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' }, elementFromPoint: () => null,
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (t) => makeEl(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
class MockImage { constructor() { this.naturalWidth = 512; this.naturalHeight = 1088; this.src = 'blob:fixture/mock.png'; } }
let lastIntervalMs = null;
let lastIntervalFn = null;
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 1000 }, setTimeout: () => 1, clearTimeout() {},
  setInterval: (fn, ms) => { lastIntervalFn = fn; lastIntervalMs = ms; return 42; },
  clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

// 1. Verify getSpritePreviewDirectionMapping exists and matches resolveSpriteSheetDirection across all 32 directions for 17-row GRP sheets
assert.strictEqual(typeof T.getSpritePreviewDirectionMapping, 'function', 'getSpritePreviewDirectionMapping must exist');
assert.strictEqual(typeof T.setSpritePreviewDirection, 'function', 'setSpritePreviewDirection must exist');
assert.strictEqual(typeof T.stepSpritePreviewFrame, 'function', 'stepSpritePreviewFrame must exist');
assert.strictEqual(typeof T.toggleSpritePreviewPlay, 'function', 'toggleSpritePreviewPlay must exist');
assert.strictEqual(typeof T.getSpritePreviewState, 'function', 'getSpritePreviewState must exist');

for (let d = 0; d < 32; d++) {
  const m = T.getSpritePreviewDirectionMapping(d, 17);
  const expectedRow = d <= 16 ? d : 32 - d;
  const expectedMirror = d > 16;
  const gameDir = T.resolveSpriteSheetDirection(m.angleRad, 17);
  assert.strictEqual(m.direction32, d, `dir32 mismatch at ${d}`);
  assert.strictEqual(m.rowIdx, expectedRow, `17-row mapping mismatch at dir32=${d}: got ${m.rowIdx}`);
  assert.strictEqual(m.mirrored, expectedMirror, `mirror flag mismatch at dir32=${d}: got ${m.mirrored}`);
  assert.strictEqual(gameDir.rowIdx, m.rowIdx, `In-game resolveSpriteSheetDirection rowIdx diverged at dir32=${d}`);
  assert.strictEqual(gameDir.mirrored, m.mirrored, `In-game resolveSpriteSheetDirection mirrored diverged at dir32=${d}`);
  assert(typeof m.compassLabel === 'string' && m.compassLabel.length > 0, `compassLabel missing at dir32=${d}`);
}

// 2. Load 4-state non-original test fixture (idle/walk/attack/death) with distinct fps, frames, anchors & masks
const img = new MockImage(), mask = new MockImage();
T.ART_SHEET.marine = {
  idle:   { img, maskImg: mask, frames: 2, rows: 17, fw: 64, fh: 64, fps: 8,  scale: 1, offsetX: 0, offsetY: -2 },
  walk:   { img, maskImg: mask, frames: 8, rows: 17, fw: 64, fh: 64, fps: 14, scale: 1, offsetX: 2, offsetY: -3 },
  attack: { img, maskImg: mask, frames: 4, rows: 17, fw: 64, fh: 64, fps: 16, scale: 1, offsetX: 1, offsetY: -4 },
  death:  { img, maskImg: mask, frames: 6, rows: 17, fw: 64, fh: 64, fps: 10, scale: 1, offsetX: 3, offsetY: -5 }
};
for (const st of ['idle', 'walk', 'attack', 'death']) {
  T.LOCAL_SPRITE_PROVENANCE['marine:' + st] = {
    slot: 'marine', kind: 'sprite', animState: st,
    isTestFixture: true, provenanceStatus: 'test_fixture_non_original'
  };
}

const cvs = document.getElementById('sprite-preview-canvas');
T.previewLoadedSprite('marine', 'walk');
assert.strictEqual(lastIntervalMs, Math.round(1000 / 14), `walk fps=14 should schedule ~71ms interval (got ${lastIntervalMs})`);

// 3. Direct setSpritePreviewDirection(24) -> West (row 8, mirrored=true) WITHOUT advancing frameIdx
const stBeforeRot = T.getSpritePreviewState();
const rot24 = T.setSpritePreviewDirection(24);
assert.strictEqual(rot24.direction32, 24);
assert.strictEqual(rot24.rowIdx, 8, 'West (dir32=24) must map to rowIdx=8');
assert.strictEqual(rot24.mirrored, true, 'West (dir32=24) must be horizontally mirrored');
assert.strictEqual(rot24.frameIdx, stBeforeRot.frameIdx, 'Rotating direction must NOT unexpectedly advance frameIdx');

// 4. Cycling state walk -> attack -> death -> idle MUST preserve direction32=24, update fps/anchors/masks & loopMode
const stAttack = T.cycleSpritePreviewState(1);
assert.strictEqual(stAttack.state, 'attack');
assert.strictEqual(stAttack.direction32, 24, 'Switching state must preserve current preview direction32=24');
assert.strictEqual(stAttack.rowIdx, 8);
assert.strictEqual(stAttack.mirrored, true);
assert.strictEqual(stAttack.loopMode, 'loop');
assert.strictEqual(stAttack.offsetX, 1);
assert.strictEqual(stAttack.offsetY, -4);
assert.strictEqual(stAttack.hasMask, true);

const stDeath = T.cycleSpritePreviewState(1);
assert.strictEqual(stDeath.state, 'death');
assert.strictEqual(stDeath.direction32, 24, 'Switching to death must preserve direction32=24');
assert.strictEqual(stDeath.loopMode, 'once', 'Death preview should default to once (non-looping clamp) mode');
assert.strictEqual(stDeath.isTestFixture, true);

// 5. Frame stepping & play/pause toggle on death (clamps at last frame 5 when stepping past end in once mode, wraps on walk)
const paused = T.toggleSpritePreviewPlay();
assert.strictEqual(paused.playing, false, 'toggleSpritePreviewPlay should pause playback');
for (let i = 0; i < 10; i++) T.stepSpritePreviewFrame(1);
const deathEnd = T.getSpritePreviewState();
assert.strictEqual(deathEnd.frameIdx, 5, `Death once-mode must clamp at final frame 5 (got ${deathEnd.frameIdx})`);

// Switch to idle and verify wrapping loop
const stIdle = T.cycleSpritePreviewState(1);
assert.strictEqual(stIdle.state, 'idle');
assert.strictEqual(stIdle.direction32, 24);
assert.strictEqual(stIdle.loopMode, 'loop');
T.stepSpritePreviewFrame(1);
T.stepSpritePreviewFrame(1);
assert.strictEqual(T.getSpritePreviewState().frameIdx, 0, 'Looping idle (2 frames) must wrap 0->1->0');

// Verify team-color mask compositing ran on preview canvas
cvs._ctx2d.drawCalls = [];
T.setSpritePreviewDirection(24);
assert(cvs._ctx2d.drawCalls.length >= 2, `Preview must draw base + team-color mask (got ${cvs._ctx2d.drawCalls.length})`);

// 6. Audit report remains strictly honest: version local-352, verifiedOriginalSpriteRecords=0
const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-352', `Expected version local-352, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);
assert.strictEqual(rep.originalBlizzardSpritesComplete, false);

console.log('LOCAL_350_SPRITE_DIR32_PREVIEW_TEST=PASS');
