const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

const repoRoot = fs.existsSync(path.resolve(__dirname, '../src/game.js'))
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, 'repo_work');

const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const gameJs = fs.readFileSync(path.join(repoRoot, 'src/game.js'), 'utf8');

// === PART 1: Favicon present (no /favicon.ico 404) & Start Menu Copy Honesty ===
assert(/<link[^>]+rel=["']icon["'][^>]+href=["']data:image\/svg\+xml,/i.test(html),
  'index.html must include an inline SVG data-URI favicon to prevent /favicon.ico 404');

const forbiddenOverclaims = ['48 项预渲染原画', '三族完整版', '三族专属配乐', '原版微操全实装'];
for (const phrase of forbiddenOverclaims) {
  assert(!html.includes(phrase), `index.html start menu must NOT contain overclaimed copy: "${phrase}"`);
}
assert(html.includes('原版') && (html.includes('缺失') || html.includes('静音')),
  'index.html start menu must honestly disclose missing original assets / silent empty slots');

// === PART 2: Zero AudioContext creation/resume on startup IndexedDB restore before a real user gesture ===
let js = gameJs.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, SFX, LOCAL_ASSET_DB, restoreLocalAssetsFromDb,
    getLocalAssetAuditReport
  };
})();`
);

let acCreatedCount = 0;
let acResumeCount = 0;
let decodeCount = 0;
let bufferPlayCount = 0;

class MockBlob {
  constructor(parts = [], opts = {}) {
    this.type = opts.type || 'audio/mpeg';
    const bufs = parts.map(p => Buffer.isBuffer(p) ? p : (p instanceof ArrayBuffer ? Buffer.from(p) : Buffer.from(String(p))));
    this._buf = Buffer.concat(bufs);
    this.size = this._buf.length;
  }
  async arrayBuffer() { return this._buf.buffer.slice(this._buf.byteOffset, this._buf.byteOffset + this._buf.byteLength); }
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

// Mock IndexedDB pre-populated with 18 cached audio rows (mirroring real Chrome reload!)
const cachedRows = [];
for (let i = 0; i < 18; i++) {
  cachedRows.push({
    key: `audio:voice_marine_what:fixture_${i}.mp3`,
    kind: 'audio',
    slot: i < 16 ? 'voice_marine_what' : 'stim',
    filename: `fixture_${i}.mp3`,
    relPath: `marine/fixture_${i}.mp3`,
    sourceType: 'test_fixture_non_original',
    blob: new MockBlob([`FAKE_MP3_BYTES_${i}`])
  });
}

const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: MockBlob, Image: class {},
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class {
    constructor() { acCreatedCount++; this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { acResumeCount++; this.state = 'running'; return Promise.resolve(); }
    async decodeAudioData(ab) { decodeCount++; return { duration: 0.4, byteLength: ab.byteLength }; }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() { return { connect() {}, start() { bufferPlayCount++; }, stop() {} }; }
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

(async () => {
  // Stub LOCAL_ASSET_DB.getAll() to return the 18 cached rows
  T.LOCAL_ASSET_DB.enabled = true;
  T.LOCAL_ASSET_DB.getAll = async () => cachedRows;

  // 1. Startup restore BEFORE any user gesture -> MUST create 0 AudioContexts and call resume 0 times!
  const restored = await T.restoreLocalAssetsFromDb();
  assert.strictEqual(restored, 18, `Expected 18 restored cached rows, got ${restored}`);
  assert.strictEqual(acCreatedCount, 0, `Startup restore before user gesture must create 0 AudioContexts (got ${acCreatedCount})`);
  assert.strictEqual(acResumeCount, 0, `Startup restore before user gesture must call resume() 0 times (got ${acResumeCount})`);
  assert.strictEqual(T.SFX.customPools.voice_marine_what.length, 16, 'Pool count must still reflect 16 restored marine records immediately');
  assert.strictEqual(T.SFX.customPools.stim.length, 2, 'Pool count must still reflect 2 restored stim records immediately');

  // 2. First real user gesture calls SFX.unlock() -> creates AudioContext ONCE, resumes ONCE, and decodes pending buffers!
  T.SFX.unlock();
  T.SFX.unlock(); // repeated unlock must NOT recreate or re-resume running context
  await new Promise(r => setTimeout(r, 10));
  assert.strictEqual(acCreatedCount, 1, `User gesture must create AudioContext exactly once (got ${acCreatedCount})`);
  assert.strictEqual(acResumeCount, 1, `User gesture must resume suspended AudioContext once (got ${acResumeCount})`);
  assert.strictEqual(decodeCount, 18, `Deferred decode must decode all 18 pending buffers after user gesture (got ${decodeCount})`);

  // 3. Playback after user gesture works cleanly, while empty original BGM/SFX slots stay silent
  bufferPlayCount = 0;
  const played = T.SFX.playCustom('stim', 0.8);
  assert.strictEqual(played, true, 'Stim should play after user gesture decode');
  assert.strictEqual(bufferPlayCount, 1);
  assert.strictEqual(T.SFX.allowSynthFallback, false);

  const rep = T.getLocalAssetAuditReport();
  assert.strictEqual(rep.version, 'local-359', `Expected version local-359, got ${rep.version}`);
  assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);

  console.log('LOCAL_357_AUDIO_GESTURE_FAVICON_COPY_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
