const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, DEFS, spawnEntity, initMatch, queueUnitTraining, cancelQueueItem,
    getCommandsForSelection, updateTopHud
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
    click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}
  };
}
const document = {
  body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
  activeElement: { tagName: 'BODY' },
  elementFromPoint: () => null,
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
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.G.minerals = 500; T.G.gas = 200; T.G.supplyMax = 50;
const cc = T.G.entities.find(e => e.team === 0 && e.type === 'cc');
const rax = T.spawnEntity('barracks', 340, 340, 0);

// 1. Mixed selection (CC + Barracks): training Marine MUST route to Barracks, NEVER CC!
T.G.selectedIds = new Set([cc.id, rax.id]);
T.queueUnitTraining('marine');
assert.strictEqual(cc.queue.length, 0, 'CC must NOT receive a Marine in its queue');
assert.strictEqual(rax.queue.length, 1, 'Barracks must receive the Marine');
assert.strictEqual(rax.queue[0], 'marine');
assert.strictEqual(document.getElementById('res-minerals').textContent, 450, 'Top mineral bar must update immediately on enqueue');

// 2. Cancelling queued Marine refunds 100% minerals and updates #res-minerals immediately
T.cancelQueueItem(rax, 0);
assert.strictEqual(rax.queue.length, 0);
assert.strictEqual(T.G.minerals, 500);
assert.strictEqual(document.getElementById('res-minerals').textContent, 500, 'Top mineral bar must update immediately on cancel');

// 3. Queue-full (5/5) & Stasis disable Train Marine command cleanly
T.G.selectedIds = new Set([rax.id]);
for (let i = 0; i < 5; i++) T.queueUnitTraining('marine');
assert.strictEqual(rax.queue.length, 5);
let mCmd = T.getCommandsForSelection([rax]).find(c => c && c.key === 'KeyM');
assert.strictEqual(mCmd.disabled, true, 'Train Marine button must disable when queue is 5/5 full');
T.cancelQueueItem(rax, 4);
rax.stasisTimer = 5;
mCmd = T.getCommandsForSelection([rax]).find(c => c && c.key === 'KeyM');
assert.strictEqual(mCmd.disabled, true, 'Train Marine button must disable when building is in Stasis');

console.log('LOCAL_335_HUD_QUEUE_TEST=PASS');
