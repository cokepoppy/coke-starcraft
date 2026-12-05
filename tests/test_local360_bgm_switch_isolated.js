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
    G, SFX, initMatch, openGameMenu, finishMatch, getLocalAssetAuditReport
  };
})();`
);

const audioInstances = [];
const activeBufferNodes = new Set();
let oscCount = 0;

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
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { return Promise.resolve(); }
    createOscillator() { oscCount++; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() {
      const node = {
        onended: null,
        connect() {},
        start() { activeBufferNodes.add(node); },
        stop() { if (activeBufferNodes.delete(node) && typeof node.onended === 'function') node.onended(); }
      };
      return node;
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

// NOTE: Direct SFX.unlock() below is Node VM unit-test setup, NOT proof of a real browser user gesture.
T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();
T.SFX.bgmOn = true;

const dummyBuf = { duration: 1.5 };
for (const slot of ['rifle', 'click', 'voice_marine_what']) {
  T.SFX.customBuffers[slot] = dummyBuf;
  T.SFX.customPools[slot] = [dummyBuf];
}
T.SFX.customBgmUrls.bgm_terran = 'blob:fixture-terran-bgm';
T.SFX.customBgmPools.bgm_terran = ['blob:fixture-terran-bgm'];
T.SFX.customBgmUrls.bgm_protoss = 'blob:fixture-protoss-bgm';
T.SFX.customBgmPools.bgm_protoss = ['blob:fixture-protoss-bgm'];

const activeBgmCount = () => audioInstances.filter(a => !a.paused).length;

// 1. Start BGM (terran) + rifle SFX + UI click + Marine voice simultaneously
T.SFX.trackMode = 'terran';
T.SFX.startBgm(); T.SFX.stepBgm();
T.SFX.rifle();
T.SFX.click();
T.SFX.playUnitVoice('marine', 'what');
assert.strictEqual(activeBgmCount(), 1, 'Terran BGM must be playing');
assert.strictEqual(T.SFX.customBgmKey, 'bgm_terran');
assert.strictEqual(activeBufferNodes.size, 3, 'Expected 3 active SFX/voice nodes');

// 2. Switching BGM track (stopBgm + startBgm) MUST replace BGM cleanly WITHOUT interrupting active SFX/voice!
T.SFX.trackMode = 'protoss';
T.SFX.stopBgm();
T.SFX.startBgm(); T.SFX.stepBgm();
assert.strictEqual(activeBgmCount(), 1, 'Exactly 1 BGM track (protoss) must be playing after switch');
assert.strictEqual(T.SFX.customBgmKey, 'bgm_protoss', 'BGM key must switch to bgm_protoss');
assert.strictEqual(activeBufferNodes.size, 3, `Switching BGM must NOT stop in-flight weapon/UI/voice nodes (remaining=${activeBufferNodes.size})`);

// 3. Global stops (mute, masterVol=0, sfxVol=0, pause menu, restart) STILL stop ALL in-flight SFX/voice AND BGM!
T.SFX.setEnabled(false);
assert.strictEqual(activeBufferNodes.size, 0, 'Mute must still stop all active SFX/voice nodes');
assert.strictEqual(activeBgmCount(), 0, 'Mute must stop BGM');
T.SFX.setEnabled(true);

// 4. finishMatch(true) and finishMatch(false) stop BGM cleanly and run victoryFanfare/defeatFanfare without regression
oscCount = 0;
T.SFX.startBgm(); T.SFX.stepBgm();
assert.strictEqual(activeBgmCount(), 1);
T.finishMatch(true);
assert.strictEqual(activeBgmCount(), 0, 'finishMatch(true) must stop BGM');
assert.strictEqual(oscCount, 0, 'finishMatch(true) must remain silent when victory fanfare is unimported & allowSynthFallback=false');

// With custom victory/defeat test buffers imported, finishMatch plays them cleanly
T.SFX.customBuffers.victory = dummyBuf; T.SFX.customPools.victory = [dummyBuf];
T.SFX.customBuffers.defeat = dummyBuf; T.SFX.customPools.defeat = [dummyBuf];
T.G.running = true; T.SFX.startBgm(); T.SFX.stepBgm();
T.SFX.lastEvent = null;
T.finishMatch(true);
assert.strictEqual(activeBgmCount(), 0);
assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === 'victory' && T.SFX.lastEvent.source === 'local_custom', 'finishMatch(true) should route custom victory fanfare when imported');

T.G.running = true; T.SFX.startBgm(); T.SFX.stepBgm();
T.SFX.lastEvent = null;
T.finishMatch(false);
assert.strictEqual(activeBgmCount(), 0);
assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === 'defeat' && T.SFX.lastEvent.source === 'local_custom', 'finishMatch(false) should route custom defeat fanfare when imported');

const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-361', `Expected version local-361, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);

console.log('LOCAL_360_BGM_SWITCH_ISOLATED_TEST=PASS');
