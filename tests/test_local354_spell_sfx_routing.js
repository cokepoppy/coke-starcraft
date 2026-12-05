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
    G, SFX, initMatch,
    matchOriginalAudioSlot, classifyAudioSlotCategory, getLocalAssetAuditReport
  };
})();`
);

let oscCount = 0;
let bufferSourcePlays = 0;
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
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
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
  createElement: (t) => makeEl(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: class {},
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
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();

const spellSlots = ['matrix', 'irradiate', 'swarm', 'plague', 'consume', 'stasis'];

// 1. Empty slots + allowSynthFallback=false -> 0 synth oscillators & 0 buffer plays
assert.strictEqual(T.SFX.allowSynthFallback, false);
oscCount = 0; bufferSourcePlays = 0;
for (const slot of spellSlots) T.SFX[slot]();
assert.strictEqual(oscCount, 0, 'Empty spell SFX slots must produce 0 synth oscillators');
assert.strictEqual(bufferSourcePlays, 0, 'Empty spell SFX slots must produce 0 buffer plays');

// 2. Filename mapping & category classification for all 6 spell SFX slots + voice_* anti-cross-slot isolation
const mappingCases = [
  ['defensive_matrix.wav', 'matrix', 'weapon_sfx'],
  ['tvedef00.wav', 'matrix', 'weapon_sfx'],
  ['irradiate.wav', 'irradiate', 'weapon_sfx'],
  ['tveirr00.wav', 'irradiate', 'weapon_sfx'],
  ['dark_swarm.wav', 'swarm', 'weapon_sfx'],
  ['zdeswa00.wav', 'swarm', 'weapon_sfx'],
  ['plague.wav', 'plague', 'weapon_sfx'],
  ['zdepla00.wav', 'plague', 'weapon_sfx'],
  ['consume.wav', 'consume', 'weapon_sfx'],
  ['zdecon00.wav', 'consume', 'weapon_sfx'],
  ['stasis_field.wav', 'stasis', 'weapon_sfx'],
  ['parsta00.wav', 'stasis', 'weapon_sfx'],
  // voice_* MUST stay strictly in unit_voice and NEVER cross-slot into spell/weapon SFX
  ['voice_vessel_matrix.mp3', 'voice_vessel', 'unit_voice'],
  ['voice_vessel_irradiate.mp3', 'voice_vessel', 'unit_voice'],
  ['voice_defiler_swarm.mp3', 'voice_defiler', 'unit_voice'],
  ['voice_defiler_plague.mp3', 'voice_defiler', 'unit_voice'],
  ['voice_defiler_consume.mp3', 'voice_defiler', 'unit_voice'],
  ['voice_arbiter_stasis.mp3', 'voice_arbiter', 'unit_voice']
];
for (const [fn, expectedSlot, expectedCat] of mappingCases) {
  const got = T.matchOriginalAudioSlot(fn);
  assert.strictEqual(got, expectedSlot, `matchOriginalAudioSlot(${fn}) expected '${expectedSlot}', got '${got}'`);
  assert.strictEqual(T.classifyAudioSlotCategory(got), expectedCat, `classifyAudioSlotCategory(${got}) expected '${expectedCat}'`);
}

// 3. Import explicit non-original test fixture buffers for all 6 slots -> each real SFX.<slot>() must play custom buffer & record exact slot!
const dummyBuf = { duration: 0.3 };
for (const slot of spellSlots) {
  T.SFX.customBuffers[slot] = dummyBuf;
  T.SFX.customPools[slot] = [dummyBuf];
}
for (const slot of spellSlots) {
  const prevPlays = bufferSourcePlays;
  T.SFX.lastEvent = null;
  T.SFX[slot]();
  assert.strictEqual(bufferSourcePlays, prevPlays + 1, `SFX.${slot}() must call playCustom('${slot}') when buffer is imported`);
  assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === slot && T.SFX.lastEvent.source === 'local_custom',
    `SFX.${slot}() must record {kind:'${slot}', source:'local_custom'}, got ${JSON.stringify(T.SFX.lastEvent)}`);
}

console.log('LOCAL_354_SPELL_SFX_ROUTING_TEST=PASS');
