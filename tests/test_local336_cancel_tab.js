const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, spawnEntity, initMatch, queueUnitTraining,
    getCommandsForSelection, refreshHud, updateTopHud
  };
})();`
);

const winListeners = {};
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
    drawImage() {},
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
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const idx = this.children.indexOf(c); if (idx >= 0) this.children.splice(idx, 1); return c; },
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {}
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
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

function fireKey(code, extra = {}) {
  const ev = Object.assign({ code, key: code, target: document.body, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }, extra);
  for (const fn of (winListeners.keydown || [])) fn(ev);
}

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.G.minerals = 100; T.G.gas = 0; T.G.supplyMax = 50;

// Test 1: Building underConstruction cancel (75% floor refund, SCV release + waypoints cleared, ghost ID removed from controlGroups, cmdMode/buildSubMenu reset, top HUD updated, no typo)
const bld = T.spawnEntity('turret', 420, 420, 0, true); // turret minCost = 75 -> floor(75*0.75) = 56 (Math.round would wrongly give 56, test 150 or 75: 75*0.75=56.25->56; let's test 125 or custom 75 + check 150/125)
const scv = T.G.entities.find(u => u.team === 0 && u.type === 'scv');
scv.state = 'build'; scv.buildTargetId = bld.id; scv.waypoints = [{ x: 500, y: 500 }];
T.G.controlGroups[3] = [bld.id, scv.id];
T.G.cmdMode = 'attack'; T.G.buildSubMenu = true; T.G.pendingBuild = 'depot';
T.G.selectedIds = new Set([bld.id]);

// Use Engineering Bay-like odd cost 125 (or turret 75 -> 56.25; let's check floor on 75 and verify no 退还还 typo + controlGroups prune + cmdMode reset)
const cancelCmd = T.getCommandsForSelection([bld])[8];
assert(cancelCmd && cancelCmd.key === 'Escape', 'Cancel construction command must exist');
assert(!cancelCmd.tip.includes('退还还'), 'Cancel tooltip must not contain garbled 退还还');
cancelCmd.fn();
assert.strictEqual(T.G.minerals, 100 + Math.floor(bld.def.minCost * 0.75), '75% floor mineral refund expected');
assert.strictEqual(document.getElementById('res-minerals').textContent, 100 + Math.floor(bld.def.minCost * 0.75), 'Top mineral bar must update immediately');
assert.strictEqual(scv.state, 'idle', 'Constructing SCV must be released to idle');
assert.strictEqual(scv.buildTargetId, null, 'SCV buildTargetId must be cleared');
assert.strictEqual(scv.waypoints.length, 0, 'SCV waypoints must be cleared on cancel');
assert(!T.G.controlGroups[3].includes(bld.id), 'Cancelled building ghost ID must be purged from controlGroups');
assert.strictEqual(T.G.cmdMode, 'normal', 'cmdMode must reset on cancel');
assert.strictEqual(T.G.buildSubMenu, false, 'buildSubMenu must reset on cancel');

// Test 2: Multi-selection Tab subgroup switching (SCV with buildSubMenu open + Barracks -> Tab switches to Barracks, resets buildSubMenu, sets activeSubType, updates command card & hotkey target)
T.G.minerals = 500;
const rax = T.spawnEntity('barracks', 340, 340, 0);
T.G.selectedIds = new Set([scv.id, rax.id]);
T.G.buildSubMenu = true;
fireKey('Tab');
const firstId = [...T.G.selectedIds][0];
assert.strictEqual(firstId, rax.id, 'Tab must advance lead subgroup to Barracks');
assert.strictEqual(T.G.activeSubType, 'barracks', 'G.activeSubType must sync to barracks after Tab');
assert.strictEqual(T.G.buildSubMenu, false, 'Tab switching away from SCV must close buildSubMenu');
const cmdsAfterTab = T.getCommandsForSelection([...T.G.selectedIds].map(id => T.G.entities.find(e => e.id === id)));
assert(cmdsAfterTab.some(c => c && c.key === 'KeyM'), 'Command card after Tab must expose Barracks Train Marine (KeyM)');
fireKey('KeyM');
assert.strictEqual(rax.queue.length, 1, 'Pressing KeyM after Tab must enqueue Marine in Barracks');

console.log('LOCAL_336_CANCEL_TAB_TEST=PASS');
