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
    G, SFX, initMatch, finishMatch, getLocalAssetAuditReport
  };
})();`
);

const audioInstances = [];
const activeBufferNodes = new Set();
let nodeSeq = 0;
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
        _id: ++nodeSeq,
        buffer: null,
        stopped: false,
        onended: null,
        connect() {},
        start() { activeBufferNodes.add(node); },
        stop() {
          node.stopped = true;
          if (activeBufferNodes.delete(node) && typeof node.onended === 'function') node.onended();
        }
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

const rifleBuf = { tag: 'rifle', duration: 1.0 };
const clickBuf = { tag: 'click', duration: 0.4 };
const voiceBuf = { tag: 'voice_marine_what', duration: 1.2 };
const victoryBuf = { tag: 'victory_fanfare', duration: 2.0 };
const defeatBuf = { tag: 'defeat_fanfare', duration: 2.0 };

T.SFX.customBuffers.rifle = rifleBuf; T.SFX.customPools.rifle = [rifleBuf];
T.SFX.customBuffers.click = clickBuf; T.SFX.customPools.click = [clickBuf];
T.SFX.customBuffers.voice_marine_what = voiceBuf; T.SFX.customPools.voice_marine_what = [voiceBuf];
T.SFX.customBgmUrls.bgm_terran = 'blob:fixture-terran-bgm';
T.SFX.customBgmPools.bgm_terran = ['blob:fixture-terran-bgm'];

const activeBgmCount = () => audioInstances.filter(a => !a.paused).length;
function launchPreEndgameAudio() {
  T.G.running = true; T.G.paused = false;
  T.SFX.trackMode = 'terran';
  T.SFX.startBgm(); T.SFX.stepBgm();
  T.SFX.rifle();
  T.SFX.click();
  T.SFX.playUnitVoice('marine', 'what');
  const pre = new Set(activeBufferNodes);
  assert.strictEqual(activeBgmCount(), 1, 'Pre-endgame BGM must be playing');
  assert.strictEqual(pre.size, 3, `Expected 3 distinct pre-endgame SFX/voice nodes, got ${pre.size}`);
  return pre;
}

// === CASE 1: Empty fanfare slots + allowSynthFallback=false (Victory & Defeat) ===
assert.strictEqual(T.SFX.allowSynthFallback, false);
for (const isVictory of [true, false]) {
  oscCount = 0;
  const preNodes = launchPreEndgameAudio();
  T.finishMatch(isVictory);
  assert.strictEqual(activeBgmCount(), 0, `finishMatch(${isVictory}) must stop BGM`);
  for (const n of preNodes) {
    assert.strictEqual(n.stopped, true, `finishMatch(${isVictory}) must stop pre-endgame node #${n._id} (${n.buffer && n.buffer.tag})`);
    assert(!activeBufferNodes.has(n), `Pre-endgame node #${n._id} must not remain active after finishMatch(${isVictory})`);
  }
  assert.strictEqual(activeBufferNodes.size, 0, `With empty fanfare slot, finishMatch(${isVictory}) must leave 0 active buffer nodes`);
  assert.strictEqual(oscCount, 0, `With empty fanfare slot & allowSynthFallback=false, finishMatch(${isVictory}) must create 0 synth oscillators`);
}

// === CASE 2: Custom fanfare test buffers loaded (Victory & Defeat) ===
T.SFX.customBuffers.victory = victoryBuf; T.SFX.customPools.victory = [victoryBuf];
T.SFX.customBuffers.defeat = defeatBuf; T.SFX.customPools.defeat = [defeatBuf];

for (const [isVictory, expectedBuf, expectedKind] of [
  [true, victoryBuf, 'victory'],
  [false, defeatBuf, 'defeat']
]) {
  const preNodes = launchPreEndgameAudio();
  T.SFX.lastEvent = null;
  T.finishMatch(isVictory);
  assert.strictEqual(activeBgmCount(), 0, `finishMatch(${isVictory}) must stop BGM`);
  for (const n of preNodes) {
    assert.strictEqual(n.stopped, true, `finishMatch(${isVictory}) must stop pre-endgame node #${n._id} (${n.buffer && n.buffer.tag}) before fanfare`);
    assert(!activeBufferNodes.has(n), `Pre-endgame node #${n._id} must not overlap fanfare`);
  }
  assert.strictEqual(activeBufferNodes.size, 1, `Exactly 1 NEW ${expectedKind} fanfare node must remain active (got ${activeBufferNodes.size})`);
  const [fanfareNode] = [...activeBufferNodes];
  assert(!preNodes.has(fanfareNode), `Active node must be a newly created fanfare node, not a pre-endgame node`);
  assert.strictEqual(fanfareNode.buffer, expectedBuf, `Active fanfare node must use ${expectedKind} buffer`);
  assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === expectedKind && T.SFX.lastEvent.source === 'local_custom');
  // Clean up fanfare node before next iteration
  T.SFX.stopAllPlayback(false);
}

const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-361', `Expected version local-361, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);

console.log('LOCAL_361_FINISHMATCH_AUDIO_ISOLATION_TEST=PASS');
