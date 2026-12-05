const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, SFX, LOCAL_AUDIO_SLOTS,
    matchOriginalAudioSlot, importLocalAssetBatch, getLocalAssetAuditReport,
    classifyAudioSlotCategory: (typeof classifyAudioSlotCategory === 'function') ? classifyAudioSlotCategory : null,
    initMatch
  };
})();`
);

const elCache = new Map();
let audioInstances = [];
let bufferPlays = 0;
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
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; },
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
class MockAudio {
  constructor(url) { this.src = url; this.paused = true; this.volume = 1; this.playCalls = 0; this.pauseCalls = 0; audioInstances.push(this); }
  play() { this.paused = false; this.playCalls++; return Promise.resolve(); }
  pause() { this.paused = true; this.pauseCalls++; }
}
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: (f) => 'blob:fixture/' + (f.name || 'x'), revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: MockAudio,
  AudioContext: class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
    resume() { return Promise.resolve(); }
    decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, byteLength: ab.byteLength }); }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() { return { connect() {}, start() { bufferPlays++; }, stop() {} }; }
    createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
  },
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

function makeFixtureAudio(name) {
  const buf = Buffer.from(`TEST_FIXTURE_NON_ORIGINAL:${name}`);
  return {
    name,
    webkitRelativePath: `fixtures/${name}`,
    type: 'audio/mpeg',
    size: buf.length,
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  // 1. Cross-slot isolation: BGM, weapon SFX, UI SFX, and unit voices MUST NOT collide!
  assert.strictEqual(T.matchOriginalAudioSlot('voice_templar_storm.wav'), 'voice_templar', 'voice_templar_storm.wav must stay in unit voice, NOT combat storm SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('voice_marine_rifle.wav'), 'voice_marine', 'voice_marine_rifle.wav must stay in unit voice, NOT rifle weapon SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('voice_tank_siege.wav'), 'voice_tank', 'voice_tank_siege.wav must stay in unit voice, NOT siege SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('bgm_terran_storm.mp3'), 'bgm_terran', 'bgm_terran_storm.mp3 must stay in bgm_terran, NOT storm SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('terran_1.mp3'), 'bgm_terran', 'terran_1.mp3 must match bgm_terran');
  assert.strictEqual(T.matchOriginalAudioSlot('protoss 2.mp3'), 'bgm_protoss', 'protoss 2.mp3 must match bgm_protoss');
  assert.strictEqual(T.matchOriginalAudioSlot('tmafir00.wav'), 'rifle', 'tmafir00.wav must match rifle weapon SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('mousedown2.wav'), 'click', 'mousedown2.wav must match click UI SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('build_place.wav'), 'place', 'build_place.wav must match place UI SFX');
  assert.strictEqual(T.matchOriginalAudioSlot('job_complete.wav'), 'ready', 'job_complete.wav must match ready UI SFX');

  // 2. Category classifier
  assert(typeof T.classifyAudioSlotCategory === 'function', 'classifyAudioSlotCategory must exist');
  assert.strictEqual(T.classifyAudioSlotCategory('bgm_terran'), 'bgm');
  assert.strictEqual(T.classifyAudioSlotCategory('rifle'), 'weapon_sfx');
  assert.strictEqual(T.classifyAudioSlotCategory('click'), 'ui_sfx');
  assert.strictEqual(T.classifyAudioSlotCategory('voice_scv_yes'), 'unit_voice');
  assert.strictEqual(T.classifyAudioSlotCategory('voice_community_terran_yes'), 'community_voice');

  // 3. Load explicitly labeled non-original test fixtures into BGM, weapon SFX, and UI SFX
  const okBgm = await T.SFX.loadLocalAudioFile('bgm_terran', makeFixtureAudio('terran_1.mp3'), 'test_fixture_non_original', {
    sourceUrl: 'local://test-fixture', rightsHolder: 'test_fixture_only', manifestLicense: 'TEST-FIXTURE-ONLY'
  });
  const okWpn = await T.SFX.loadLocalAudioFile('rifle', makeFixtureAudio('tmafir00.wav'), 'test_fixture_non_original', {
    sourceUrl: 'local://test-fixture', rightsHolder: 'test_fixture_only', manifestLicense: 'TEST-FIXTURE-ONLY'
  });
  const okUi = await T.SFX.loadLocalAudioFile('click', makeFixtureAudio('mousedown2.wav'), 'test_fixture_non_original', {
    sourceUrl: 'local://test-fixture', rightsHolder: 'test_fixture_only', manifestLicense: 'TEST-FIXTURE-ONLY'
  });
  assert(okBgm && okWpn && okUi, 'Fixture loading into bgm/weapon/ui slots must succeed');

  // 4. BGM preview must stop previous preview (no overlap) and respect mute (enabled=false / bgmVol=0)
  const bgmSlot = T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'bgm_terran');
  audioInstances = [];
  bgmSlot.preview();
  bgmSlot.preview();
  assert.strictEqual(audioInstances.length, 2, 'Two BGM preview calls should create two Audio instances');
  assert.strictEqual(audioInstances[0].paused, true, 'Second BGM preview must pause first preview (no overlap)');
  T.SFX.enabled = false;
  const countBeforeMute = audioInstances.length;
  bgmSlot.preview();
  assert.strictEqual(audioInstances.length, countBeforeMute, 'Muted SFX.enabled=false must block BGM preview');
  T.SFX.enabled = true;

  // 5. Weapon & UI SFX preview playback
  const beforeBuf = bufferPlays;
  T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'rifle').preview();
  T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'click').preview();
  assert.strictEqual(bufferPlays, beforeBuf + 2, 'Weapon and UI SFX previews must play decoded custom buffers');

  // 6. Audit report: version === local-341, category breakdown present, SHA-256 digest & isTestFixture recorded, never claims Blizzard original
  const rep = T.getLocalAssetAuditReport();
  assert.strictEqual(rep.version, 'local-351', `Audit report version must be local-341, got ${rep.version}`);
  assert(rep.audioByCategory && rep.audioByCategory.bgm && rep.audioByCategory.weaponSfx && rep.audioByCategory.uiSfx, 'Audit report must expose audioByCategory');
  assert.strictEqual(rep.audioByCategory.bgm.loaded, 1);
  assert.strictEqual(rep.audioByCategory.weaponSfx.loaded, 1);
  assert.strictEqual(rep.audioByCategory.uiSfx.loaded, 1);
  const bgmRec = rep.records.find(r => r.slot === 'bgm_terran');
  assert(bgmRec && bgmRec.digest && bgmRec.digest.length >= 16, 'Provenance record must include SHA-256 digest');
  assert.strictEqual(bgmRec.isTestFixture, true, 'Fixture sample must be explicitly flagged isTestFixture=true');
  assert.strictEqual(bgmRec.rightsHolder, 'test_fixture_only');
  assert.strictEqual(rep.originalBlizzardAudioComplete, false, 'Audit report must explicitly report originalBlizzardAudioComplete=false');

  console.log('LOCAL_341_AUDIO_PIPELINE_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
