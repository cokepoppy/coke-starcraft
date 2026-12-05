const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, ART_SHEET, LOCAL_SPRITE_PROVENANCE,
    initMatch, updateSimulation,
    previewLoadedSprite, changeSpritePreviewDirection,
    cycleSpritePreviewState: (typeof cycleSpritePreviewState === 'function') ? cycleSpritePreviewState : null,
    buildLocalAssetsManifestTemplate
  };
})();`
);

const winListeners = {};
let mockRect = { left: 40, top: 20, right: 1000, bottom: 660, width: 960, height: 640 }; // non-zero offset canvas rect
let consoleRect = { left: 40, top: 482, right: 1000, bottom: 660, width: 960, height: 178 };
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
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: id === 'sprite-preview-canvas' ? 64 : 960,
    height: id === 'sprite-preview-canvas' ? 64 : 640,
    clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => (id === 'console-shell' ? consoleRect : mockRect),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); else this.children.shift(); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {},
    _ctx2d: ctx2d
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' },
  elementFromPoint: () => makeHitNode(mockHitSelector),
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
class MockImage { constructor() { this.naturalWidth = 512; this.naturalHeight = 1088; this.src = 'blob:fixture/mock.png'; } }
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
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 1024, innerHeight: 700, devicePixelRatio: 2,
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

// 1. Hovering HUD overlays near the bottom map edge (#cmd-tooltip, #build-banner, #alert-feed, #radio-sub) MUST NEVER scroll camera!
for (const sel of ['#cmd-tooltip', '#cg-tooltip', '#build-banner', '#alert-feed', '#radio-sub']) {
  T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
  // clientY = 20 + 458 = 478 (4px above consoleRect.top=482 on offset canvas)
  firePointer(860, 478, sel);
  step(12);
  assert.strictEqual(T.G.camY, 500, `Hovering ${sel} at bottom map strip must NOT scroll camera (got camY=${T.G.camY})`);
}

// 2. Offset/scaled canvas effective map right edge still scrolls cleanly when hitting bare canvas
T.G.camX = 600; T.G.camY = 500; T.G.edgeScrollCandidate = '';
firePointer(996, 250, null); // clientX = 40 + 956 = 996
step(8);
assert(T.G.camX > 600, `Offset canvas right edge must scroll right (got camX=${T.G.camX})`);

// 3. 4-state Sprite Previewer: state switching (walk -> death), team-color mask compositing, anchor display & test-fixture badge
const img = new MockImage(), mask = new MockImage();
T.ART_SHEET.marine = {
  idle:   { img, frames: 1, rows: 17, fw: 64, fh: 64, fps: 8,  scale: 1, offsetX: 0, offsetY: -2 },
  walk:   { img, maskImg: mask, frames: 8, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: 2, offsetY: -3 },
  attack: { img, maskImg: mask, frames: 6, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: 1, offsetY: -4 },
  death:  { img, maskImg: mask, frames: 8, rows: 17, fw: 64, fh: 64, fps: 10, scale: 1, offsetX: 3, offsetY: -5 }
};
T.LOCAL_SPRITE_PROVENANCE['marine:death'] = { slot: 'marine', kind: 'sprite', animState: 'death', isTestFixture: true, provenanceStatus: 'test_fixture_non_original' };

const cvs = document.getElementById('sprite-preview-canvas');
cvs._ctx2d.drawCalls = [];
const prevDeath = T.previewLoadedSprite('marine', 'death');
assert(prevDeath && prevDeath.state === 'death', `previewLoadedSprite('marine', 'death') must select death state, got ${JSON.stringify(prevDeath)}`);
assert.strictEqual(prevDeath.hasMask, true, 'Preview must detect team-color mask');
assert(cvs._ctx2d.drawCalls.length >= 2, `Preview canvas must draw BOTH base sprite AND team-color mask (got ${cvs._ctx2d.drawCalls.length} drawImage calls)`);
const infoHtml = document.getElementById('sprite-preview-info').innerHTML;
assert(infoHtml.includes('测试夹具') || infoHtml.includes('test_fixture'), `Preview info must clearly badge non-original test fixture, got ${infoHtml}`);
assert(typeof T.cycleSpritePreviewState === 'function', 'cycleSpritePreviewState helper must exist');

// 4. Manifest template version updated to local-353 with provenance & mask example
const tpl = T.buildLocalAssetsManifestTemplate();
assert.strictEqual(tpl.version, 'local-353', `Manifest template version must be local-353, got ${tpl.version}`);
assert(tpl.sprites.some(s => s.isMask === true), 'Manifest template must include team-color isMask example');

console.log('LOCAL_349_EDGE_HUD_SPRITE_PREVIEW_TEST=PASS');
