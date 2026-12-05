const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, spawnEntity, initMatch, updateSimulation, queueUnitTraining,
    getCommandsForSelection, toggleSiegeMode, updateSupply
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
    createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {}, drawImage() {},
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
  return {
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); else this.children.shift(); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {}
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' }, elementFromPoint: () => null,
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
class MockImage { constructor() { this.naturalWidth = 64; this.naturalHeight = 64; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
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
T.G.minerals = 500; T.G.gas = 200; T.G.supplyMax = 50;

// 1. Destroyed producing building MUST refund 100% mineral & gas cost of all queued units (Brood War rule)
const rax = T.spawnEntity('barracks', 420, 420, 0);
T.G.selectedIds = new Set([rax.id]); T.queueUnitTraining('marine'); T.queueUnitTraining('medic');
const minAfterQueue = T.G.minerals;
const gasAfterQueue = T.G.gas;
rax.hp = 0;
T.updateSimulation(1 / 30, 1 / 30);
assert.strictEqual(T.G.minerals, minAfterQueue + 100, `Destroyed barracks must refund 100% queued minerals (expected ${minAfterQueue + 100}, got ${T.G.minerals})`);
assert.strictEqual(T.G.gas, gasAfterQueue + 25, `Destroyed barracks must refund 100% queued gas (expected ${gasAfterQueue + 25}, got ${T.G.gas})`);

// 2. Destroyed researching building MUST refund 75% (floor) of active research cost (Brood War rule)
const fac = T.spawnEntity('factory', 500, 420, 0);
T.G.minerals = 100; T.G.gas = 50;
T.G.activeResearch = { bldId: fac.id, key: 'atk', label: '武器升级', level: 1, costM: 125, costG: 125, t: 1, dur: 10 };
fac.hp = 0;
T.updateSimulation(1 / 30, 1 / 30);
assert.strictEqual(T.G.activeResearch, null, 'Destroyed researching building must cancel activeResearch');
assert.strictEqual(T.G.minerals, 100 + Math.floor(125 * 0.75), 'Destroyed researching building must refund 75% floor minerals');
assert.strictEqual(T.G.gas, 50 + Math.floor(125 * 0.75), 'Destroyed researching building must refund 75% floor gas');

// 3. Terran building Lift-Off blocked while queue.length > 0
const rax2 = T.spawnEntity('barracks', 420, 500, 0);
T.G.minerals = 300;
const liftSlotIdle = T.getCommandsForSelection([rax2])[8];
assert(liftSlotIdle && liftSlotIdle.key === 'KeyL', 'Idle barracks must expose Lift Off (KeyL)');
T.G.selectedIds = new Set([rax2.id]); T.queueUnitTraining('marine');
const slotWhileTraining = T.getCommandsForSelection([rax2])[8];
assert(slotWhileTraining && slotWhileTraining.key === 'Escape', 'Training barracks slot[8] must be Cancel (Escape), not Lift Off');
// Even if stale lift fn is called while training, it must refuse to lift off
liftSlotIdle.fn();
assert.strictEqual(rax2.lifted, false, 'Barracks with active training queue must refuse to lift off');

// 4. Siege Tank command card disabled during siegeTrans & updates label/active state cleanly
const tk = T.spawnEntity('tank', 340, 340, 0);
T.G.selectedIds = new Set([tk.id]);
const s0 = T.getCommandsForSelection([tk])[7];
assert.strictEqual(s0.label, '架设'); assert.strictEqual(!!s0.disabled, false);
s0.fn();
assert.strictEqual(tk.sieged, true, 'Siege button must switch tank to sieged=true');
assert(tk.siegeTrans > 0, 'Siege transition timer must be active');
const sTrans = T.getCommandsForSelection([tk])[7];
assert.strictEqual(sTrans.disabled, true, 'Siege button must be disabled while tank is mid-transition (siegeTrans > 0)');
tk.siegeTrans = 0;
const sSieged = T.getCommandsForSelection([tk])[7];
assert.strictEqual(sSieged.label, '机动'); assert.strictEqual(sSieged.active, true); assert.strictEqual(!!sSieged.disabled, false);

// 5. Multi-Vulture Spider Mines command card aggregates mines across selected Vultures (v1=0, v2=3 -> enabled with 3 mines!)
const v1 = T.spawnEntity('vulture', 300, 300, 0); v1.minesLeft = 0;
const v2 = T.spawnEntity('vulture', 330, 300, 0); v2.minesLeft = 3;
T.G.selectedIds = new Set([v1.id, v2.id]);
const mSlot = T.getCommandsForSelection([v1, v2])[6];
assert.strictEqual(mSlot.label, '蜘蛛雷(3)', `Multi-Vulture mine label must sum to 3, got ${mSlot.label}`);
assert.strictEqual(!!mSlot.disabled, false, 'Multi-Vulture mine button must stay enabled when v2 has mines');
mSlot.fn();
assert.strictEqual(v2.minesLeft, 2, 'Planting spider mine must decrement v2.minesLeft to 2');

console.log('LOCAL_344_QUEUE_TANK_VULTURE_TEST=PASS');
