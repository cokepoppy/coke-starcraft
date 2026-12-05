'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const repoRoot = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(repoRoot, 'src/game.js'), 'utf8');

function makeClassList(initial = []) {
  const s = new Set(initial);
  return {
    add(...a) { a.forEach(x => s.add(x)); },
    remove(...a) { a.forEach(x => s.delete(x)); },
    toggle(x, f) { if (f === undefined) { if (s.has(x)) { s.delete(x); return false; } s.add(x); return true; } if (f) s.add(x); else s.delete(x); return !!f; },
    contains(x) { return s.has(x); },
    toString() { return [...s].join(' '); }
  };
}

function makeCtx2d() {
  return {
    canvas: { width: 960, height: 640 },
    save() {}, restore() {}, scale() {}, translate() {}, rotate() {}, transform() {}, setTransform() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, ellipse() {}, rect() {}, clip() {}, fill() {}, stroke() {}, fillText() {}, strokeText() {},
    drawImage() {}, setLineDash() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    measureText(t) { return { width: String(t || '').length * 7 }; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {}
  };
}

function makeWavBytes(tag = 'TEST') {
  const b = Buffer.alloc(64, 0);
  b.write('RIFF', 0);
  b.writeUInt32LE(56, 4);
  b.write('WAVE', 8);
  b.write(tag.slice(0, 4).padEnd(4, '_'), 16);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

function makeFakeFile(name, relPath, arrayBuf, type = 'audio/wav') {
  return {
    name,
    webkitRelativePath: relPath || name,
    _relPath: relPath || name,
    type,
    size: arrayBuf.byteLength,
    async arrayBuffer() { return arrayBuf.slice(0); }
  };
}

function createHarness() {
  const elements = new Map();
  let audioCtxCreated = 0;
  let oscCount = 0;
  let nextNodeId = 1;
  const allBufferNodes = [];
  const allAudioInstances = [];
  const idbStore = new Map();

  function makeEl(tag, id = '') {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      classList: makeClassList(id === 'overlay-screen' ? ['hidden'] : []),
      style: {},
      dataset: {},
      children: [],
      parentElement: null,
      textContent: '',
      innerHTML: '',
      value: '',
      disabled: false,
      width: 960, height: 640, clientWidth: 960, clientHeight: 640,
      _listeners: {},
      get firstChild() { return this.children[0] || null; },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; },
      remove() { if (this.parentElement) this.parentElement.removeChild(this); },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
      click() { (this._listeners.click || []).forEach(fn => fn({ type: 'click', target: this, preventDefault() {}, stopPropagation() {} })); },
      getContext() { return makeCtx2d(); },
      getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 640, right: 960, bottom: 640 }; }
    };
    if (id) elements.set(id, el);
    return el;
  }

  function FakeAudioContext() {
    audioCtxCreated++;
    this.state = 'running';
    this.currentTime = 1.0;
    this.destination = {};
    this.resume = () => Promise.resolve();
    this.createGain = () => ({ gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} });
    this.createBiquadFilter = () => ({ type: 'lowpass', frequency: { value: 1000 }, connect() {} });
    this.createOscillator = () => { oscCount++; return { type: 'sine', frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; };
    this.createBuffer = (ch, len, sr) => ({ numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => new Float32Array(len) });
    this.decodeAudioData = async (ab) => ({ duration: 0.5, sampleRate: 44100, byteLength: ab ? ab.byteLength : 0 });
    this.createBufferSource = () => {
      const node = {
        _id: nextNodeId++,
        buffer: null,
        started: false,
        stopped: false,
        onended: null,
        connect() {},
        start() { this.started = true; },
        stop() { this.stopped = true; if (typeof this.onended === 'function') this.onended(); }
      };
      allBufferNodes.push(node);
      return node;
    };
  }

  function FakeAudio(url) {
    this.src = url;
    this.volume = 1;
    this.loop = false;
    this.paused = true;
    this.currentTime = 0;
    this.play = () => { this.paused = false; return Promise.resolve(); };
    this.pause = () => { this.paused = true; };
    allAudioInstances.push(this);
  }

  const document = {
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    activeElement: null,
    hidden: false,
    getElementById(id) {
      if (!elements.has(id)) makeEl(id.includes('canvas') ? 'canvas' : id.startsWith('btn-') ? 'button' : 'div', id);
      return elements.get(id);
    },
    createElement(tag) { return makeEl(tag); },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const storage = new Map();
  const windowObj = {
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
    document,
    AudioContext: FakeAudioContext,
    Audio: FakeAudio,
    performance: { now: () => 10000 },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); }
    },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {},
    addEventListener() {}
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;

  let blobUrlSeq = 1;
  const sandbox = {
    window: windowObj,
    document,
    AudioContext: FakeAudioContext,
    Audio: FakeAudio,
    navigator: { userAgent: 'node-vm-test' },
    performance: windowObj.performance,
    localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame,
    cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout: windowObj.setTimeout,
    clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval,
    clearInterval: windowObj.clearInterval,
    Image: function Image() {},
    URL: { createObjectURL: () => `blob:test-${blobUrlSeq++}`, revokeObjectURL() {} },
    Blob: function Blob(parts, opts) {
      const ab = (parts && parts[0] instanceof ArrayBuffer) ? parts[0] : makeWavBytes('BLOB');
      this.size = ab.byteLength;
      this.type = (opts && opts.type) || 'audio/wav';
      this.arrayBuffer = async () => ab.slice(0);
    },
    TextDecoder,
    console,
    Math, Date, JSON, Array, Object, Set, Map, Promise, Number, String, Boolean, RegExp, Error, TypeError,
    Uint8Array, Uint8ClampedArray, Float32Array, Int32Array,
    parseInt, parseFloat, isNaN, isFinite
  };

  vm.createContext(sandbox);
  const hooked = code.replace(
    /\}\)\(\);\s*$/,
    '  window.__SC_AUDIO_API__ = { G, SFX, LOCAL_AUDIO_SLOTS, LOCAL_ASSET_DB, WEAPON_SFX_KEYS, UI_SFX_KEYS, classifyAudioSlotCategory, matchOriginalAudioSlot, importLocalAssetBatch, restoreLocalAssetsFromDb, renderAssetsModal, getLocalAssetAuditReport };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });
  const api = windowObj.__SC_AUDIO_API__;
  assert(api, 'Failed to attach __SC_AUDIO_API__');

  // Wire in-memory mock for LOCAL_ASSET_DB
  api.LOCAL_ASSET_DB.enabled = true;
  api.LOCAL_ASSET_DB.put = async (rec) => { idbStore.set(rec.id, rec); return true; };
  api.LOCAL_ASSET_DB.getAll = async () => Array.from(idbStore.values());
  api.LOCAL_ASSET_DB.clear = async () => { idbStore.clear(); return true; };

  return {
    api, elements, document, idbStore,
    getAudioCtxCreated: () => audioCtxCreated,
    getOscCount: () => oscCount,
    allBufferNodes, allAudioInstances
  };
}

(async () => {
  const h = createHarness();
  const { api } = h;
  const { SFX, LOCAL_AUDIO_SLOTS, WEAPON_SFX_KEYS, UI_SFX_KEYS } = api;

  // 1. Complete 4-category slot coverage & categorization
  assert.strictEqual(SFX.allowSynthFallback, false, 'allowSynthFallback must remain false');
  assert.strictEqual(api.classifyAudioSlotCategory('victory'), 'ui_sfx', 'victory must classify as ui_sfx');
  assert.strictEqual(api.classifyAudioSlotCategory('defeat'), 'ui_sfx', 'defeat must classify as ui_sfx');

  const slotKeys = new Set(LOCAL_AUDIO_SLOTS.map(s => s.key));
  for (const wk of WEAPON_SFX_KEYS) {
    assert(slotKeys.has(wk), `LOCAL_AUDIO_SLOTS missing routed weapon SFX slot: ${wk}`);
  }
  for (const uk of UI_SFX_KEYS) {
    assert(slotKeys.has(uk), `LOCAL_AUDIO_SLOTS missing routed UI SFX slot: ${uk}`);
  }
  for (const k of ['victory', 'defeat', 'order', 'error', 'alert', 'matrix', 'irradiate', 'swarm', 'plague', 'consume', 'stasis', 'scan', 'cloak', 'heal']) {
    const entry = LOCAL_AUDIO_SLOTS.find(s => s.key === k);
    assert(entry && typeof entry.preview === 'function', `LOCAL_AUDIO_SLOTS must expose preview() for ${k}`);
  }

  // 2. Filename mapping for all 4 categories + anti-cross-slot isolation
  assert.strictEqual(api.matchOriginalAudioSlot('terran_1.mp3'), 'bgm_terran');
  assert.strictEqual(api.matchOriginalAudioSlot('protoss_theme.ogg'), 'bgm_protoss');
  assert.strictEqual(api.matchOriginalAudioSlot('zerg_2.wav'), 'bgm_zerg');
  assert.strictEqual(api.matchOriginalAudioSlot('tvedef00.wav'), 'matrix');
  assert.strictEqual(api.matchOriginalAudioSlot('zdepla00.wav'), 'plague');
  assert.strictEqual(api.matchOriginalAudioSlot('ui_order.wav'), 'order');
  assert.strictEqual(api.matchOriginalAudioSlot('victory.wav'), 'victory');
  assert.strictEqual(api.matchOriginalAudioSlot('defeat.wav'), 'defeat');
  assert.strictEqual(api.matchOriginalAudioSlot('voice_marine_yes.wav'), 'voice_marine_yes');
  assert.strictEqual(api.matchOriginalAudioSlot('voice_zealot_victory.wav'), 'voice_zealot', 'voice_* must NEVER cross-slot into victory');

  // 3. Honest status banner copy when 0 files loaded
  api.renderAssetsModal();
  const statusHtml = h.document.getElementById('original-audio-status').innerHTML;
  assert(!statusHtml.includes('占位提示音'), `Empty audio status banner must not claim placeholder synth tones: ${statusHtml}`);
  assert(statusHtml.includes('静音'), `Empty audio status banner must explicitly state silence: ${statusHtml}`);

  // 4. Batch import -> IDB persist -> memory clear -> deferred restore (0 AudioContext pre-gesture) -> unlock & flush
  const batch = [
    makeFakeFile('terran_1.wav', 'my_sc/music/terran_1.wav', makeWavBytes('BGMT')),
    makeFakeFile('tvedef00.wav', 'my_sc/sfx/tvedef00.wav', makeWavBytes('MTRX')),
    makeFakeFile('ui_order.wav', 'my_sc/ui/ui_order.wav', makeWavBytes('ORDR')),
    makeFakeFile('victory.wav', 'my_sc/ui/victory.wav', makeWavBytes('VICT')),
    makeFakeFile('voice_marine_what.wav', 'my_sc/voices/voice_marine_what.wav', makeWavBytes('VMAR'))
  ];
  // Simulate user gesture for import
  SFX.unlock();
  const impRes = await api.importLocalAssetBatch(batch);
  assert.strictEqual(impRes.audioOk, 5, `Expected 5 imported audio files, got ${impRes.audioOk}`);
  assert.strictEqual(impRes.skipped, 0, `Expected 0 skipped, got ${impRes.skipped}`);
  assert.strictEqual(h.idbStore.size, 5, 'Expected all 5 audio records persisted in IDB');

  // Simulate fresh reload before user gesture
  SFX.clearLocalAssets();
  SFX.ctx = null;
  SFX.hasUserGesture = false;
  const ctxBeforeRestore = h.getAudioCtxCreated();
  const restored = await api.restoreLocalAssetsFromDb();
  assert.strictEqual(restored, 5, `Expected 5 restored audio records, got ${restored}`);
  assert.strictEqual(h.getAudioCtxCreated(), ctxBeforeRestore, 'restoreLocalAssetsFromDb must not create AudioContext before user gesture');

  // Now simulate first user gesture (unit-test harness setup, NOT real Chrome gesture)
  SFX.unlock();
  await SFX.flushPendingAudioDecodes();

  // Audit honesty check
  const audit = api.getLocalAssetAuditReport();
  assert.strictEqual(audit.verifiedOriginalAudioRecords, 0, 'Unverified user files must never inflate verifiedOriginalAudioRecords');

  // 5. Missing slots stay strictly silent; imported slots preview/play cleanly
  const oscBefore = h.getOscCount();
  const missBgm = LOCAL_AUDIO_SLOTS.find(s => s.key === 'bgm_zerg').preview();
  const missSfx = LOCAL_AUDIO_SLOTS.find(s => s.key === 'defeat').preview();
  assert.strictEqual(missBgm.played, false);
  assert.strictEqual(missBgm.missingOriginal, true);
  assert.strictEqual(missSfx.played, false);
  assert.strictEqual(missSfx.missingOriginal, true);
  assert.strictEqual(h.getOscCount(), oscBefore, 'Missing slots must produce 0 synthetic oscillators');

  // 6. Preview BGM + preview SFX inside #modal-assets, then close modal via #btn-assets-close -> ALL previews MUST stop!
  const prevBgm = LOCAL_AUDIO_SLOTS.find(s => s.key === 'bgm_terran').preview();
  assert.strictEqual(prevBgm.played, true, 'Imported bgm_terran preview must play');
  assert(SFX.previewAudio && SFX.previewAudio.paused === false, 'SFX.previewAudio must be playing during preview');

  const prevMat = LOCAL_AUDIO_SLOTS.find(s => s.key === 'matrix').preview();
  assert.strictEqual(prevMat.played, true, 'Imported matrix preview must play');
  assert(SFX.activeBufferSources.size > 0, 'Active buffer source expected during matrix preview');

  const prevVict = LOCAL_AUDIO_SLOTS.find(s => s.key === 'victory').preview();
  assert.strictEqual(prevVict.played, true, 'Imported victory preview must play');

  const activeBgmPreview = SFX.previewAudio;
  const activeNodesBeforeClose = Array.from(SFX.activeBufferSources);
  h.document.getElementById('modal-assets').style.display = 'block';
  h.document.getElementById('btn-assets-close').click();

  assert.strictEqual(activeBgmPreview.paused, true, 'Closing #modal-assets must pause/stop active BGM previewAudio');
  assert.strictEqual(SFX.previewAudio, null, 'Closing #modal-assets must clear SFX.previewAudio');
  assert.strictEqual(SFX.activeBufferSources.size, 0, `Closing #modal-assets must stop all active SFX preview nodes (remaining=${SFX.activeBufferSources.size})`);
  for (const n of activeNodesBeforeClose) {
    assert.strictEqual(n.stopped, true, `Closing #modal-assets must stop preview node #${n._id}`);
  }

  console.log('LOCAL_363_USER_AUDIO_IMPORT_LIFECYCLE_TEST=PASS (Node vm harness; real Chrome audibility remains UNVERIFIED)');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
