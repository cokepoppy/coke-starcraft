'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(repoRoot, 'src/game.js'), 'utf8');

function makeClassList(initial = []) {
  const s = new Set(initial);
  return {
    add(...a) { a.forEach(x => s.add(x)); },
    remove(...a) { a.forEach(x => s.delete(x)); },
    toggle(x, f) { if (f === undefined) { if (s.has(x)) { s.delete(x); return false; } s.add(x); return true; } if (f) s.add(x); else s.delete(x); return !!f; },
    contains(x) { return s.has(x); }
  };
}

function makeCtx2d() {
  return {
    canvas: { width: 1280, height: 720 },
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

function makeFakeWav(tag) {
  const b = Buffer.alloc(64, 0);
  b.write('RIFF', 0); b.writeUInt32LE(56, 4); b.write('WAVE', 8);
  b.write(String(tag || 'CESP').slice(0, 4).padEnd(4, '_'), 16);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

function loadCespFilesFromEnvOrFixture() {
  const zipPath = process.env.CESP_ZIP_PATH;
  if (zipPath && fs.existsSync(zipPath)) {
    // Extract real CESP manifests & MP3s from user-supplied CC-BY-NC-4.0 archive via python3 zipfile
    const py = `
import zipfile, json, base64, sys
zp = sys.argv[1]
out = []
with zipfile.ZipFile(zp) as z:
    for info in z.infolist():
        if info.is_dir(): continue
        n = info.filename
        low = n.lower()
        if low.endswith('openpeon.json') or low.endswith('.mp3'):
            raw = z.read(info)
            out.append({
                'relPath': n,
                'name': n.split('/')[-1],
                'isJson': low.endswith('.json'),
                'text': raw.decode('utf-8-sig') if low.endswith('.json') else None,
                'size': len(raw)
            })
print(json.dumps(out))
`;
    const rawJson = execFileSync('python3', ['-c', py, zipPath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const entries = JSON.parse(rawJson);
    return {
      sourceMode: 'real_cesp_zip',
      files: entries.map((e, idx) => {
        if (e.isJson) {
          return { name: e.name, webkitRelativePath: e.relPath, _relPath: e.relPath, type: 'application/json', size: e.size, async text() { return e.text; } };
        }
        const ab = makeFakeWav(`C${idx % 999}`);
        return { name: e.name, webkitRelativePath: e.relPath, _relPath: e.relPath, type: 'audio/mpeg', size: e.size, async arrayBuffer() { return ab.slice(0); } };
      })
    };
  }
  // Portable metadata-only fixture (0 audio bytes bundled) matching CESP CC-BY-NC-4.0 schema
  const packs = [
    ['sc_scv', 'scv'], ['sc_firebat', 'firebat'], ['sc_medic', 'medic'],
    ['sc_tank', 'tank'], ['sc_vessel', 'vessel'], ['sc_battlecruiser', 'battlecruiser'],
    ['sc_terran', 'terran'], ['sc_kerrigan', 'kerrigan']
  ];
  const files = [];
  for (const [packName, tag] of packs) {
    const mf = {
      name: packName,
      license: 'CC-BY-NC-4.0',
      author: 'PeonPing Community Fixture',
      categories: {
        'session.start': { sounds: [{ file: `sounds/${tag}_rdy.mp3` }] },
        'input.required': { sounds: [{ file: `sounds/${tag}_wht.mp3` }] },
        'task.acknowledge': { sounds: [{ file: `sounds/${tag}_yes.mp3` }] },
        'user.spam': { sounds: [{ file: `sounds/${tag}_pss.mp3` }] }
      }
    };
    files.push({ name: 'openpeon.json', webkitRelativePath: `${packName}/openpeon.json`, _relPath: `${packName}/openpeon.json`, type: 'application/json', size: 120, async text() { return JSON.stringify(mf); } });
    for (const suf of ['rdy', 'wht', 'yes', 'pss']) {
      const fn = `${tag}_${suf}.mp3`;
      const rel = `${packName}/sounds/${fn}`;
      const ab = makeFakeWav(`${tag.slice(0, 2)}${suf.slice(0, 2)}`);
      files.push({ name: fn, webkitRelativePath: rel, _relPath: rel, type: 'audio/mpeg', size: ab.byteLength, async arrayBuffer() { return ab.slice(0); } });
    }
  }
  return { sourceMode: 'portable_cesp_metadata_fixture', files };
}

function createHarness() {
  const elements = new Map();
  const winListeners = {};
  let nowMs = 500; // Intentionally < 1100ms to test first-order voice cooldown initialization
  let elementFromPointTarget = null;
  const playCustomCalls = [];

  function makeEl(tag, id = '', classes = [], rect = { left: 0, top: 0, width: 1280, height: 720 }) {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      classList: makeClassList(classes),
      style: {}, dataset: {}, children: [], parentElement: null,
      textContent: '', innerHTML: '', value: '', disabled: false,
      width: rect.width || 1280, height: rect.height || 720,
      clientWidth: rect.width || 1280, clientHeight: rect.height || 720,
      _rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.left + rect.width, bottom: rect.top + rect.height },
      _listeners: {},
      get firstChild() { return this.children[0] || null; },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; },
      remove() { if (this.parentElement) this.parentElement.removeChild(this); },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
      dispatchEvent(ev) { (this._listeners[ev.type] || []).forEach(fn => fn(ev)); },
      setPointerCapture() {},
      getContext() { return makeCtx2d(); },
      getBoundingClientRect() { const r = this._rect; return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.left + r.width, bottom: r.top + r.height }; },
      closest(sel) {
        const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
        let cur = this;
        while (cur) {
          for (const p of parts) {
            if (p.startsWith('#') && cur.id === p.slice(1)) return cur;
            if (p.startsWith('.') && cur.classList && cur.classList.contains(p.slice(1))) return cur;
            if (/^[a-z]+$/i.test(p) && cur.tagName === p.toUpperCase()) return cur;
          }
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (id) elements.set(id, el);
    return el;
  }

  const canvas = makeEl('canvas', 'game-canvas', [], { left: 0, top: 0, width: 1280, height: 720 });
  const consoleShell = makeEl('div', 'console-shell', [], { left: 0, top: 542, width: 1280, height: 178 });
  const minimapCanvas = makeEl('canvas', 'minimap-canvas', [], { left: 14, top: 574, width: 138, height: 134 });
  const cmdTooltip = makeEl('div', 'cmd-tooltip', [], { left: 1005, top: 496, width: 265, height: 40 });
  const cgTooltip = makeEl('div', 'cg-tooltip', [], { left: 540, top: 490, width: 210, height: 70 });
  cgTooltip.style.display = 'none';
  const overlayScreen = makeEl('div', 'overlay-screen', ['hidden'], { left: 0, top: 0, width: 1280, height: 720 });

  function FakeAudioContext() {
    this.state = 'running'; this.currentTime = 1; this.destination = {};
    this.resume = () => Promise.resolve();
    this.createGain = () => ({ gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} });
    this.createBiquadFilter = () => ({ type: 'lowpass', frequency: { value: 1000 }, connect() {} });
    this.createOscillator = () => ({ type: 'sine', frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} });
    this.createBuffer = (ch, len, sr) => ({ numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => new Float32Array(len) });
    this.decodeAudioData = async (ab) => ({ duration: 0.4, sampleRate: 44100, byteLength: ab ? ab.byteLength : 0 });
    this.createBufferSource = () => ({ buffer: null, onended: null, connect() {}, start() {}, stop() {} });
  }

  const document = {
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    activeElement: null, hidden: false,
    getElementById(id) { if (!elements.has(id)) makeEl(id.includes('canvas') ? 'canvas' : 'div', id); return elements.get(id); },
    createElement(tag) { return makeEl(tag); },
    querySelectorAll() { return []; },
    addEventListener() {},
    elementFromPoint() { return elementFromPointTarget; }
  };
  document.activeElement = document.body;

  const storage = new Map();
  const windowObj = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, document,
    AudioContext: FakeAudioContext,
    Audio: function FakeAudio(url) { this.src = url; this.paused = true; this.play = () => { this.paused = false; return Promise.resolve(); }; this.pause = () => { this.paused = true; }; },
    performance: { now: () => nowMs },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
    requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
    setTimeout() { return 1; }, clearTimeout() {},
    setInterval() { return 1; }, clearInterval() {},
    addEventListener(ev, fn) { (winListeners[ev] ||= []).push(fn); }
  };
  windowObj.window = windowObj; windowObj.self = windowObj;

  const sandbox = {
    window: windowObj, document, AudioContext: FakeAudioContext, Audio: windowObj.Audio,
    navigator: { userAgent: 'node-vm-test' }, performance: windowObj.performance, localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame, cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout: windowObj.setTimeout, clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval, clearInterval: windowObj.clearInterval,
    Image: function Image() {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: function Blob(parts, opts) { const ab = (parts && parts[0] instanceof ArrayBuffer) ? parts[0] : makeFakeWav('B'); this.size = ab.byteLength; this.type = (opts && opts.type) || 'audio/mpeg'; this.arrayBuffer = async () => ab.slice(0); },
    TextDecoder, console,
    Math, Date, JSON, Array, Object, Set, Map, Promise, Number, String, Boolean, RegExp, Error, TypeError,
    Uint8Array, Uint8ClampedArray, Float32Array, Int32Array, parseInt, parseFloat, isNaN, isFinite
  };

  vm.createContext(sandbox);
  const hooked = code.replace(
    /\}\)\(\);\s*$/,
    '  window.__SC_366_API__ = { G, SFX, initMatch, spawnEntity, updateSimulation, importLocalAssetBatch, issueSmartCommand, classifyAudioSlotCategory, getLocalAssetAuditReport };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });
  const api = windowObj.__SC_366_API__;
  const origPlayCustom = api.SFX.playCustom.bind(api.SFX);
  api.SFX.playCustom = function(key, vol) {
    const res = origPlayCustom(key, vol);
    playCustomCalls.push({ key, res });
    return res;
  };

  return {
    api, canvas, consoleShell, minimapCanvas, cmdTooltip, cgTooltip, winListeners, playCustomCalls,
    setNow: ms => { nowMs = ms; },
    advanceNow: ms => { nowMs += ms; },
    setHit: el => { elementFromPointTarget = el; },
    firePointerMove: (x, y, hitEl) => { elementFromPointTarget = hitEl; (winListeners.pointermove || []).forEach(fn => fn({ type: 'pointermove', clientX: x, clientY: y, isTrusted: false, buttons: 0 })); }
  };
}

(async () => {
  const h = createHarness();
  const { api, canvas, minimapCanvas, cmdTooltip, cgTooltip, playCustomCalls } = h;
  const { G, SFX } = api;

  G.scenario = 'practice';
  G.race = 'terran';
  G.viewW = 1280; G.viewH = 720;
  api.initMatch('standard');
  SFX.unlock(); // unit-test harness setup (NOT real Chrome user gesture)

  // 1. Import CESP community voice pack (real archive if CESP_ZIP_PATH set, else portable metadata fixture)
  const cesp = loadCespFilesFromEnvOrFixture();
  const imp = await api.importLocalAssetBatch(cesp.files);
  assert(imp.audioOk > 0, `Expected imported CESP clips > 0, got ${imp.audioOk}`);

  // Verify EVERY imported record is strictly in voice_* slots with CC-BY-NC-4.0 license & 0 cross-slot into BGM/weapon/UI
  const provEntries = Object.values(SFX.customProvenanceList || {});
  assert(provEntries.length > 0, 'Expected provenance records for imported CESP voices');
  for (const r of provEntries) {
    assert(String(r.slot).startsWith('voice_'), `CESP file ${r.filename} cross-slotted into non-voice slot: ${r.slot}`);
    assert.strictEqual(r.manifestLicense, 'CC-BY-NC-4.0', `CESP file ${r.filename} missing CC-BY-NC-4.0 license`);
    const cat = api.classifyAudioSlotCategory(r.slot);
    assert(cat === 'unit_voice' || cat === 'community_voice', `Unexpected category ${cat} for ${r.slot}`);
  }
  assert.strictEqual(Object.keys(SFX.customBgmUrls || {}).length, 0, 'CESP must NEVER populate BGM slots');
  for (const nonVoice of ['rifle', 'cannon', 'click', 'order', 'error', 'alert', 'victory', 'defeat']) {
    assert(!SFX.customBuffers[nonVoice], `CESP must NEVER populate ${nonVoice}`);
  }
  const audit = api.getLocalAssetAuditReport();
  assert.strictEqual(audit.verifiedOriginalAudioRecords, 0, 'CESP community voices must never inflate verifiedOriginalAudioRecords');
  assert.strictEqual(SFX.allowSynthFallback, false, 'allowSynthFallback must remain false');

  // 2. Single-click unit selection on map MUST request matching unit voice slot (what & 4th-click pissed),
  //    and issuing a command MUST request matching unit voice_yes slot (even at t=500ms < 1100ms!)
  const unitsToTest = ['scv', 'firebat', 'medic', 'tank', 'vessel', 'battlecruiser'];
  G.camX = 0; G.camY = 0;
  for (let i = 0; i < unitsToTest.length; i++) {
    const uType = unitsToTest[i];
    const ux = 260 + i * 90, uy = 260;
    const u = api.spawnEntity(uType, ux, uy, 0);
    playCustomCalls.length = 0;
    // Simulate single click on canvas over unit u
    canvas.dispatchEvent({ type: 'pointerdown', button: 0, clientX: ux, clientY: uy, pointerId: 1, isTrusted: false, buttons: 1 });
    canvas.dispatchEvent({ type: 'pointerup', button: 0, clientX: ux, clientY: uy, pointerId: 1, pointerType: 'mouse', isTrusted: false, buttons: 0 });
    const selVoice = playCustomCalls.find(c => c.res && c.key.startsWith(`voice_${uType}`));
    assert(selVoice, `Single-clicking ${uType} on map must request imported voice_${uType}_* slot, calls=${JSON.stringify(playCustomCalls)}`);

    // Issue move command -> must request voice_<uType>_yes
    playCustomCalls.length = 0;
    h.advanceNow(1200);
    api.issueSmartCommand(ux + 40, uy + 40, 'move', false);
    const ordVoice = playCustomCalls.find(c => c.res && c.key.startsWith(`voice_${uType}_yes`));
    assert(ordVoice, `Issuing move command to ${uType} must request voice_${uType}_yes, calls=${JSON.stringify(playCustomCalls)}`);
  }
  console.log(`CHECK 1 PASS: CESP (${cesp.sourceMode}, ${imp.audioOk} entries, CC-BY-NC-4.0) isolated to voice_* & requested on single-click selection + command`);

  // 3. Keyboard arrow-key panning must suppress opposite-edge mouse edge-scroll
  G.camX = 900; G.camY = 700;
  G.keys['ArrowLeft'] = true;
  h.firePointerMove(1276, 260, canvas); // mouse resting on right edge
  h.advanceNow(100);
  api.updateSimulation(0.04, 0.04);
  const diagKey = globalThis.window ? undefined : null;
  assert(G.camX < 900, `ArrowLeft must pan left cleanly without right-edge fight, got camX=${G.camX}`);
  // Verify edge scroll was blocked by key-pan
  G.keys['ArrowLeft'] = false;
  const camAfterKey = G.camX;
  // Compare pure ArrowLeft distance vs ArrowLeft+right-edge distance
  G.camX = 900; G.keys['ArrowLeft'] = true;
  h.firePointerMove(640, 260, canvas); // mouse in interior
  api.updateSimulation(0.04, 0.04);
  const pureLeftCamX = G.camX;
  G.keys['ArrowLeft'] = false;
  assert.strictEqual(Math.round(camAfterKey * 10), Math.round(pureLeftCamX * 10), `Opposite edge hover must not cancel/slow ArrowLeft pan (${camAfterKey} vs ${pureLeftCamX})`);
  console.log('CHECK 2 PASS: Keyboard arrow-key pan suppresses opposing edge-scroll');

  // 4. Minimap click dismisses active HUD tooltips & clears armed edge-scroll state
  cmdTooltip.classList.add('visible');
  cgTooltip.style.display = 'block';
  G.edgeScrollCandidate = '-1,0';
  G.edgeScrollSince = 1000;
  G.edgeScrollArmed = true;
  minimapCanvas.dispatchEvent({ type: 'pointerdown', button: 0, altKey: false, clientX: 14 + 69, clientY: 574 + 67 });
  assert.strictEqual(cmdTooltip.classList.contains('visible'), false, 'Clicking minimap must hide #cmd-tooltip');
  assert.strictEqual(cgTooltip.style.display, 'none', 'Clicking minimap must hide #cg-tooltip');
  assert.strictEqual(G.edgeScrollCandidate, '', 'Clicking minimap must clear edgeScrollCandidate');
  assert.strictEqual(G.edgeScrollArmed, false, 'Clicking minimap must clear edgeScrollArmed');
  (h.winListeners.pointerup || []).forEach(fn => fn({ type: 'pointerup' }));
  console.log('CHECK 3 PASS: Minimap click clears tooltips & armed edge-scroll state');

  console.log(`LOCAL_366_CESP_VOICE_SELECTION_AND_EDGE_INTERACTION_TEST=PASS (mode=${cesp.sourceMode}; real Chrome/speaker UNVERIFIED)`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
