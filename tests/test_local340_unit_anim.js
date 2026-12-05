const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, ART_SHEET, spawnEntity, initMatch, updateSimulation,
    fireWeapon, moveToward, drawEntity, resolveSpriteSheetDirection,
    resolveUnitAnimationState: (typeof resolveUnitAnimationState === 'function') ? resolveUnitAnimationState : null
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
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {},
    _ctx2d: ctx2d
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' }, elementFromPoint: () => null,
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
class MockImage { constructor() { this.naturalWidth = 512; this.naturalHeight = 544; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');

// Attach a synthetic multi-frame 17-row sprite bundle for marine (test fixture only, never claimed as Blizzard art)
const fakeImg = new MockImage();
T.ART_SHEET.marine = {
  idle:   { img: fakeImg, fw: 64, fh: 64, frames: 1, rows: 17, fps: 8,  scale: 1, offsetX: 0, offsetY: 0 },
  walk:   { img: fakeImg, fw: 64, fh: 64, frames: 8, rows: 17, fps: 12, scale: 1, offsetX: 0, offsetY: 0 },
  attack: { img: fakeImg, fw: 64, fh: 64, frames: 6, rows: 17, fps: 12, scale: 1, offsetX: 0, offsetY: 0 } // 0.5s attack clip
};

const m = T.spawnEntity('marine', 400, 400, 0);
const enemy = T.spawnEntity('hatchery', 260, 400, 1); // stationary target directly WEST (angle = PI)
m.angle = Math.PI / 2; m.renderAngle = Math.PI / 2; // initially facing SOUTH

// 1. fireWeapon MUST snap marine facing (angle & renderAngle) toward enemy (WEST = PI)
T.fireWeapon(m, enemy); m.cd = 5;
assert(Math.abs(Math.cos(m.renderAngle) - (-1)) < 0.05 && Math.abs(Math.sin(m.renderAngle)) < 0.05,
  `fireWeapon must face attacker toward target (WEST=PI), got renderAngle=${m.renderAngle}`);

// 2. Attack clip must continue playing past recoil decay (0.20s) up to full 0.50s duration, then cleanly reset attackAnimTime=0
for (let i = 0; i < 10; i++) T.updateSimulation(1 / 30, 1 / 30); // ~0.333s (recoil=0, attack clip frame ~4 of 6)
assert(typeof T.resolveUnitAnimationState === 'function', 'resolveUnitAnimationState helper must be exposed');
const midAtk = T.resolveUnitAnimationState(m);
assert.strictEqual(midAtk.animState, 'attack', `At 0.33s of 0.50s attack clip, animState must still be attack, got ${midAtk.animState}`);
assert(midAtk.frameIdx >= 3 && midAtk.frameIdx <= 5, `Attack frame at 0.33s@12fps must be 3..5, got ${midAtk.frameIdx}`);
assert.strictEqual(midAtk.mirrored, true, 'Westward firing on 17-row sheet must be mirrored');
assert.strictEqual(midAtk.rowIdx, 8, `Westward firing on 17-row sheet must use row 8 (mirrored East), got ${midAtk.rowIdx}`);

for (let i = 0; i < 10; i++) T.updateSimulation(1 / 30, 1 / 30); // total ~0.666s > 0.50s clip
const postAtk = T.resolveUnitAnimationState(m);
assert.strictEqual(postAtk.animState, 'idle', `After attack clip ends, animState must return to idle, got ${postAtk.animState}`);
assert.strictEqual(m.attackAnimTime, 0, `attackAnimTime must reset to 0 after attack clip ends (no leak to 120s), got ${m.attackAnimTime}`);

// 3. Stutter-step / kiting: moving immediately after firing MUST cancel attack clip and transition to walk
T.fireWeapon(m, enemy);
T.updateSimulation(1 / 30, 1 / 30);
m.state = 'move'; m.tx = 520; m.ty = 400; // walk EAST
T.moveToward(m, 520, 400, 1 / 30);
const kiteState = T.resolveUnitAnimationState(m);
assert.strictEqual(kiteState.animState, 'walk', `Moving/kiting after firing must immediately switch to walk, got ${kiteState.animState}`);
assert.strictEqual(m.attackAnimTime, 0, 'Moving must clear stale attackAnimTime');

// 4. Stopping transitions walk -> idle cleanly
m.state = 'idle'; m.movedThisTick = false;
const idleState = T.resolveUnitAnimationState(m);
assert.strictEqual(idleState.animState, 'idle', `Stopped unit must be idle, got ${idleState.animState}`);
assert.strictEqual(idleState.frameIdx, 0, 'Single-frame idle sheet must render frame 0');

console.log('LOCAL_340_UNIT_ANIM_TEST=PASS');
