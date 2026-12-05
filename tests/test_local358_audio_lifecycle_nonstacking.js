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
    G, SFX, initMatch, openGameMenu, getLocalAssetAuditReport
  };
})();`
);

const audioInstances = [];
let activeVoiceSources = 0;
let acCreated = 0;

class MockAudio {
  constructor(url) {
    this.src = url;
    this.paused = true;
    this.loop = false;
    this.volume = 1;
    this.playCount = 0;
    this.pauseCount = 0;
    audioInstances.push(this);
  }
  play() { this.paused = false; this.playCount++; return Promise.resolve(); }
  pause() { this.paused = true; this.pauseCount++; }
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
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:fixture-bgm', revokeObjectURL() {} }, Blob: class {}, Image: class {},
  Audio: MockAudio,
  AudioContext: class {
    constructor() { acCreated++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { return Promise.resolve(); }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() {
      let stopped = false;
      return {
        connect() {},
        start() { activeVoiceSources++; },
        stop() { if (!stopped) { stopped = true; activeVoiceSources = Math.max(0, activeVoiceSources - 1); } }
      };
    }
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

// 1. Before any user gesture, AudioContext must NOT have been created
assert.strictEqual(acCreated, 0, 'Booting game without user gesture must create 0 AudioContexts');
assert.strictEqual(typeof T.SFX.stopAllPlayback, 'function', 'SFX.stopAllPlayback() must exist');

// 2. Load explicit non-original test fixture BGM & SFX/Voice slots and verify non-stacking across preview / game BGM / mute / pause / restart
T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();
T.SFX.bgmOn = true;
T.SFX.customBgmUrls.bgm_terran = 'blob:fixture-terran-bgm';
T.SFX.customBgmPools.bgm_terran = ['blob:fixture-terran-bgm'];
T.SFX.customBuffers.rifle = { duration: 0.2 };
T.SFX.customPools.rifle = [{ duration: 0.2 }];
T.SFX.customBuffers.voice_marine_what = { duration: 0.5 };
T.SFX.customPools.voice_marine_what = [{ duration: 0.5 }];

// Start in-game BGM -> exactly 1 active Audio element
T.SFX.syncCustomBgm(true);
const activeAfterBgm = () => audioInstances.filter(a => !a.paused).length;
assert.strictEqual(activeAfterBgm(), 1, 'In-game BGM must have exactly 1 active Audio instance');

// Previewing BGM slot MUST pause in-game customBgmAudio so 2 BGM tracks NEVER stack!
const prevRes = T.SFX.previewBgmSlot('bgm_terran');
assert.strictEqual(prevRes.played, true);
assert.strictEqual(activeAfterBgm(), 1, `previewBgmSlot while in-game BGM is playing must NOT stack 2 Audio tracks (active=${activeAfterBgm()})`);

// Resuming in-game BGM via syncCustomBgm MUST stop previewAudio so 2 tracks NEVER stack!
T.SFX.syncCustomBgm(false);
assert.strictEqual(activeAfterBgm(), 1, `syncCustomBgm must stop previewAudio so 2 tracks never stack (active=${activeAfterBgm()})`);

// Previewing SFX when muted (sfxVol=0 or enabled=false) must NOT play
T.SFX.enabled = false;
const mutedSfx = T.SFX.previewSfxSlot('rifle', () => T.SFX.rifle());
assert.strictEqual(mutedSfx.played, false, 'previewSfxSlot must NOT play when SFX.enabled=false');
T.SFX.enabled = true;

// Zero BGM volume must pause active BGM cleanly
T.SFX.setMixVolumes(0, 0.9);
T.SFX.syncCustomBgm(false);
assert.strictEqual(activeAfterBgm(), 0, 'bgmVol=0 must pause active BGM');
T.SFX.setMixVolumes(0.65, 0.9);
T.SFX.syncCustomBgm(false);
assert.strictEqual(activeAfterBgm(), 1);

// Opening pause menu MUST pause all active BGM & preview audio
T.openGameMenu();
assert.strictEqual(activeAfterBgm(), 0, 'Pausing via openGameMenu() must stop/pause active BGM & preview audio');

// Restarting match via initMatch() MUST stop active voice & preview audio with 0 stacking
T.G.paused = false;
T.SFX.playUnitVoice('marine', 'what');
T.SFX.previewBgmSlot('bgm_terran');
assert(activeVoiceSources >= 1 && activeAfterBgm() === 1);
T.initMatch('standard');
assert.strictEqual(activeVoiceSources, 0, 'initMatch() restart must stop any active voice source');
assert.strictEqual(activeAfterBgm(), 0, 'initMatch() restart must stop preview/old BGM without stacking');

// Verify empty original slots stay silent and audit report stays honest
assert.strictEqual(T.SFX.allowSynthFallback, false);
const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-361', `Expected version local-361, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);

console.log('LOCAL_358_AUDIO_LIFECYCLE_NONSTACKING_TEST=PASS');
