const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, spawnEntity, initMatch, updateBuilding, updateUnit, updateSimulation,
    getCommandsForSelection, refreshHud, renderPortrait
  };
})();`
);

const winListeners = {};
const elCache = new Map();
function makeEl(tag = 'div', id = '') {
  const listeners = {};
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
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '', checked: true, textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v); if (v === '') this.children = []; },
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { if (f === undefined) { if (this._s.has(c)) this._s.delete(c); else this._s.add(c); } else if (f) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    dispatchClick(evObj = {}) { for (const fn of (listeners.click || [])) fn(Object.assign({ shiftKey: false, ctrlKey: false, metaKey: false, preventDefault() {}, stopPropagation() {} }, evObj)); },
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const idx = this.children.indexOf(c); if (idx >= 0) this.children.splice(idx, 1); return c; },
    click() { this.dispatchClick(); }, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {}
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' },
  elementFromPoint: () => null,
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
  createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [],
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); }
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
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.G.minerals = 500; T.G.gas = 200; T.G.supplyMax = 50;

// 1. Terran building <33% HP burns at 1.875 HP/s (20/256 HP/frame), NOT 6.5 HP/s and NOT at 33.5% HP
const rax = T.spawnEntity('barracks', 420, 420, 0);
rax.hp = rax.maxHp * 0.335; // 33.5% HP -> MUST NOT burn
T.updateBuilding(rax, 1.0);
assert.strictEqual(rax.hp, rax.maxHp * 0.335, 'Terran building at 33.5% HP must NOT burn');
assert.strictEqual(!!rax.burning, false, 'Terran building at 33.5% HP must not be flagged burning');

rax.hp = 300; // < 33% of 1000
T.updateBuilding(rax, 1.0);
assert(Math.abs(rax.hp - (300 - 1.875)) < 1e-6, `Terran building <33% HP must burn at 1.875 HP/s, got delta=${300 - rax.hp}`);
assert.strictEqual(rax.burning, true, 'Terran building <33% HP must set burning=true');

// Lifted Terran building <33% HP must also burn in update(dt)
const liftedRax = T.spawnEntity('barracks', 520, 420, 0);
liftedRax.lifted = true;
liftedRax.hp = 200;
T.updateSimulation(1.0);
assert(Math.abs(liftedRax.hp - (200 - 1.875)) < 1e-6, `Lifted Terran building <33% HP must burn at 1.875 HP/s, got delta=${200 - liftedRax.hp}`);

// Protoss, Zerg, underConstruction Terran, and Stasis Terran buildings must NOT burn
const gw = T.spawnEntity('gateway', 620, 420, 0); gw.hp = gw.maxHp * 0.2;
const hatch = T.spawnEntity('hatchery', 720, 420, 0); hatch.hp = hatch.maxHp * 0.2;
const wipRax = T.spawnEntity('barracks', 420, 520, 0, true); wipRax.hp = wipRax.maxHp * 0.2;
const stasisRax = T.spawnEntity('barracks', 520, 520, 0); stasisRax.hp = stasisRax.maxHp * 0.2; stasisRax.stasisTimer = 5;
const gwBefore = gw.hp, hatchBefore = hatch.hp, wipBefore = wipRax.hp, stasisBefore = stasisRax.hp;
T.updateBuilding(gw, 1.0); T.updateBuilding(hatch, 1.0); T.updateBuilding(wipRax, 1.0); T.updateBuilding(stasisRax, 1.0);
assert.strictEqual(gw.hp, gwBefore, 'Protoss building must not burn');
assert.strictEqual(hatch.hp, hatchBefore, 'Zerg building must not burn');
assert.strictEqual(wipRax.hp, wipBefore, 'underConstruction Terran building must not burn');
assert.strictEqual(stasisRax.hp, stasisBefore, 'Stasis Terran building must not burn');

// Repairing burning building back >= 33% stops burning
rax.hp = rax.maxHp * 0.34;
T.updateBuilding(rax, 1.0);
assert.strictEqual(rax.hp, rax.maxHp * 0.34, 'Repaired Terran building >=33% must stop burning');
assert.strictEqual(rax.burning, false, 'Repaired Terran building >=33% must clear burning flag');

// 2. SCV repair exclusivity: cannot repair underConstruction Terran building
const scv = T.G.entities.find(u => u.team === 0 && u.type === 'scv');
scv.x = wipRax.x + 10; scv.y = wipRax.y;
scv.state = 'repair'; scv.targetId = wipRax.id;
const minBefore = T.G.minerals;
const wipHpBefore = wipRax.hp;
T.updateUnit(scv, 0.5);
assert.strictEqual(scv.state, 'idle', 'SCV ordered to repair underConstruction building must abort to idle');
assert.strictEqual(scv.targetId, null, 'SCV repair targetId must clear for underConstruction building');
assert.strictEqual(wipRax.hp, wipHpBefore, 'underConstruction building HP must not be repaired');
assert.strictEqual(T.G.minerals, minBefore, 'Repairing underConstruction building must not spend minerals');

// 3. Multi-selection #multi-grid Shift+click / Ctrl+click / Shift+Ctrl+click consistency
const m1 = T.spawnEntity('marine', 320, 320, 0);
const m2 = T.spawnEntity('marine', 350, 320, 0);
T.G.selectedIds = new Set([scv.id, m1.id, m2.id]);
T.G.activeSubType = 'scv';
T.G.buildSubMenu = true;
T.G.cmdMode = 'attack';
T.refreshHud();

const grid = document.getElementById('multi-grid');
assert.strictEqual(grid.children.length, 3, 'multi-grid should render 3 selected unit cells');

// 3a. Shift+click on SCV (cell 0) removes SCV -> activeSubType='marine', buildSubMenu=false, cmdMode='normal'
grid.children[0].dispatchClick({ shiftKey: true });
assert.deepStrictEqual([...T.G.selectedIds], [m1.id, m2.id], 'Shift+click SCV must leave [m1, m2]');
assert.strictEqual(T.G.activeSubType, 'marine', 'Shift+click removing lead SCV must sync activeSubType to marine');
assert.strictEqual(T.G.buildSubMenu, false, 'Shift+click must reset stale buildSubMenu');
assert.strictEqual(T.G.cmdMode, 'normal', 'Shift+click must reset stale cmdMode');
const cmdsAfterShift = T.getCommandsForSelection([...T.G.selectedIds].map(id => T.G.entities.find(e => e.id === id)));
assert(!cmdsAfterShift.some(c => c && c.key === 'KeyB' && c.label && c.label.includes('建造')), 'Command card after Shift+click must not show SCV build menu');

// 3b. Ctrl+click on Marine (cell 1) from [scv, m1, m2] filters strictly to Marines
T.G.selectedIds = new Set([scv.id, m1.id, m2.id]);
T.G.activeSubType = 'scv'; T.G.buildSubMenu = true;
T.refreshHud();
grid.children[1].dispatchClick({ ctrlKey: true });
assert.deepStrictEqual([...T.G.selectedIds], [m1.id, m2.id], 'Ctrl+click Marine must select only Marines');
assert.strictEqual(T.G.activeSubType, 'marine', 'Ctrl+click Marine must sync activeSubType to marine');
assert.strictEqual(T.G.buildSubMenu, false, 'Ctrl+click Marine must clear buildSubMenu');

// 3c. Shift+Ctrl+click on Marine (cell 1) from [scv, m1, m2] removes all Marines -> leaves [scv]
T.G.selectedIds = new Set([scv.id, m1.id, m2.id]);
T.G.activeSubType = 'marine'; T.G.cmdMode = 'patrol';
T.refreshHud();
grid.children[1].dispatchClick({ shiftKey: true, ctrlKey: true });
assert.deepStrictEqual([...T.G.selectedIds], [scv.id], 'Shift+Ctrl+click Marine must leave only [scv]');
assert.strictEqual(T.G.activeSubType, 'scv', 'Shift+Ctrl+click must sync activeSubType to scv');
assert.strictEqual(T.G.cmdMode, 'normal', 'Shift+Ctrl+click must reset cmdMode');

console.log('LOCAL_337_BURN_MULTIGRID_TEST=PASS');
