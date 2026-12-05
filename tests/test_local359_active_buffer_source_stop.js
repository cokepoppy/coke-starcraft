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
const activeBufferNodes = new Set();
const elListeners = {};
const winListeners = {};

class MockAudio {
  constructor(url) { this.src = url; this.paused = true; this.loop = false; this.volume = 1; audioInstances.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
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
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, value: '85', checked: true, textContent: '', innerHTML: '',
    width: 960, height: 640, clientWidth: 960, clientHeight: 640, children: [],
    get firstChild() { return this.children[0] || null; },
    classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener(ev, fn) { if (id) (elListeners[`${id}:${ev}`] = elListeners[`${id}:${ev}`] || []).push(fn); },
    removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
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
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { return Promise.resolve(); }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() {
      const node = {
        onended: null,
        connect() {},
        start() { activeBufferNodes.add(node); },
        stop() {
          if (activeBufferNodes.delete(node) && typeof node.onended === 'function') node.onended();
        }
      };
      return node;
    }
    createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
  },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
  removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

// NOTE: Direct SFX.unlock() below is a Node VM unit-test harness setup, NOT proof of a real browser user gesture.
T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();
T.SFX.bgmOn = true;

// Load explicit non-original test fixture buffers into weapon, UI, voice, and BGM slots
const dummyBuf = { duration: 1.5 };
for (const slot of ['rifle', 'cannon', 'click', 'voice_marine_what']) {
  T.SFX.customBuffers[slot] = dummyBuf;
  T.SFX.customPools[slot] = [dummyBuf];
}
T.SFX.customBgmUrls.bgm_terran = 'blob:fixture-terran-bgm';
T.SFX.customBgmPools.bgm_terran = ['blob:fixture-terran-bgm'];

function startAllSounds() {
  T.SFX.rifle();
  T.SFX.cannon();
  T.SFX.click();
  T.SFX.playUnitVoice('marine', 'what');
  T.SFX.syncCustomBgm(true);
}
const activeBgmCount = () => audioInstances.filter(a => !a.paused).length;

// 1. Clicking #btn-audio (mute toggle) MUST immediately stop ALL in-flight weapon/UI/voice AudioBufferSourceNodes AND BGM
startAllSounds();
assert.strictEqual(activeBufferNodes.size, 4, `Expected 4 active buffer nodes (rifle+cannon+click+voice), got ${activeBufferNodes.size}`);
assert.strictEqual(activeBgmCount(), 1);
for (const fn of (elListeners['btn-audio:click'] || [])) fn({});
assert.strictEqual(T.SFX.enabled, false);
assert.strictEqual(activeBufferNodes.size, 0, `Muting via #btn-audio must immediately stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
assert.strictEqual(activeBgmCount(), 0, 'Muting via #btn-audio must pause BGM');

// Re-enable via #btn-audio
for (const fn of (elListeners['btn-audio:click'] || [])) fn({});
assert.strictEqual(T.SFX.enabled, true);

// 2. Setting #vol-slider to 0 MUST immediately stop ALL in-flight weapon/UI/voice nodes AND BGM
startAllSounds();
assert.strictEqual(activeBufferNodes.size, 4);
const slider = document.getElementById('vol-slider');
slider.value = '0';
for (const fn of (elListeners['vol-slider:input'] || [])) fn({ target: slider });
assert.strictEqual(activeBufferNodes.size, 0, `Setting #vol-slider to 0 must immediately stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
assert.strictEqual(activeBgmCount(), 0, 'Setting #vol-slider to 0 must pause BGM');

// Restore volume
slider.value = '85';
for (const fn of (elListeners['vol-slider:input'] || [])) fn({ target: slider });

// 3. Setting SFX mix volume to 0 via setMixVolumes(0.65, 0) MUST immediately stop ALL in-flight weapon/UI/voice nodes
startAllSounds();
assert.strictEqual(activeBufferNodes.size, 4);
T.SFX.setMixVolumes(0.65, 0);
assert.strictEqual(activeBufferNodes.size, 0, `setMixVolumes(_, 0) must immediately stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
T.SFX.setMixVolumes(0.65, 0.9);

// 4. Opening pause menu (openGameMenu) MUST immediately stop ALL in-flight weapon/UI/voice nodes AND BGM
startAllSounds();
assert.strictEqual(activeBufferNodes.size, 4);
T.openGameMenu();
assert.strictEqual(activeBufferNodes.size, 0, `openGameMenu() must stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
assert.strictEqual(activeBgmCount(), 0);

// 5. Restarting match (initMatch) MUST immediately stop ALL in-flight weapon/UI/voice nodes AND preview/old BGM
T.G.paused = false;
startAllSounds();
T.SFX.previewBgmSlot('bgm_terran');
assert.strictEqual(activeBufferNodes.size, 4);
assert.strictEqual(activeBgmCount(), 1);
T.initMatch('standard');
assert.strictEqual(activeBufferNodes.size, 0, `initMatch() restart must stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
assert.strictEqual(activeBgmCount(), 0);

// 6. Ctrl+S mute hotkey MUST immediately stop ALL in-flight weapon/UI/voice nodes AND BGM
startAllSounds();
assert.strictEqual(activeBufferNodes.size, 4);
for (const fn of (winListeners.keydown || [])) fn({ ctrlKey: true, code: 'KeyS', preventDefault() {} });
assert.strictEqual(T.SFX.enabled, false);
assert.strictEqual(activeBufferNodes.size, 0, `Ctrl+S mute hotkey must stop ALL in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);
assert.strictEqual(activeBgmCount(), 0);

const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-361', `Expected version local-361, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);

console.log('LOCAL_359_ACTIVE_BUFFER_SOURCE_STOP_TEST=PASS');
