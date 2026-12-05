'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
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

function loadRealCespPayloadsOrFixture() {
  const zipPath = process.env.CESP_ZIP_PATH;
  if (zipPath && fs.existsSync(zipPath)) {
    // Read REAL MP3 bytes from sc_tank pack + manifests (to verify real MP3 payload bytes & digests without mocking payload bytes)
    const py = `
import zipfile, json, base64, sys
zp = sys.argv[1]
out = []
with zipfile.ZipFile(zp) as z:
    for info in z.infolist():
        if info.is_dir(): continue
        n = info.filename
        low = n.lower()
        if '/sc_tank/' in low and (low.endswith('openpeon.json') or low.endswith('.mp3')):
            raw = z.read(info)
            out.append({
                'relPath': n,
                'name': n.split('/')[-1],
                'isJson': low.endswith('.json'),
                'text': raw.decode('utf-8-sig') if low.endswith('.json') else None,
                'b64': None if low.endswith('.json') else base64.b64encode(raw).decode('ascii'),
                'size': len(raw)
            })
print(json.dumps(out))
`;
    const rawJson = execFileSync('python3', ['-c', py, zipPath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const entries = JSON.parse(rawJson);
    const expectedDigests = new Map();
    const files = entries.map(e => {
      if (e.isJson) {
        return { name: e.name, webkitRelativePath: e.relPath, _relPath: e.relPath, type: 'application/json', size: e.size, async text() { return e.text; } };
      }
      const buf = Buffer.from(e.b64, 'base64');
      assert(buf.length > 1000, `Real MP3 ${e.name} must be >1000 bytes, got ${buf.length}`);
      const isMp3Hdr = (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) || (buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0);
      assert(isMp3Hdr, `Real MP3 ${e.name} must start with valid ID3/MPEG sync header`);
      expectedDigests.set(e.relPath, { size: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return { name: e.name, webkitRelativePath: e.relPath, _relPath: e.relPath, type: 'audio/mpeg', size: buf.length, async arrayBuffer() { return ab.slice(0); } };
    });
    return { sourceMode: 'real_cesp_mp3_payloads', files, expectedDigests };
  }
  const mf = {
    name: 'sc_tank', license: 'CC-BY-NC-4.0', author: 'PeonPing Community Fixture',
    categories: {
      'input.required': { sounds: [{ file: 'sounds/tank_wht.mp3' }] },
      'task.acknowledge': { sounds: [{ file: 'sounds/tank_yes.mp3' }] }
    }
  };
  const b1 = Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00TANK_WHT_FIXTURE_PAYLOAD_NON_ORIGINAL');
  const b2 = Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00TANK_YES_FIXTURE_PAYLOAD_NON_ORIGINAL');
  const expectedDigests = new Map([
    ['sc_tank/sounds/tank_wht.mp3', { size: b1.length, sha256: crypto.createHash('sha256').update(b1).digest('hex') }],
    ['sc_tank/sounds/tank_yes.mp3', { size: b2.length, sha256: crypto.createHash('sha256').update(b2).digest('hex') }]
  ]);
  return {
    sourceMode: 'portable_cesp_fixture',
    expectedDigests,
    files: [
      { name: 'openpeon.json', webkitRelativePath: 'sc_tank/openpeon.json', _relPath: 'sc_tank/openpeon.json', type: 'application/json', size: 120, async text() { return JSON.stringify(mf); } },
      { name: 'tank_wht.mp3', webkitRelativePath: 'sc_tank/sounds/tank_wht.mp3', _relPath: 'sc_tank/sounds/tank_wht.mp3', type: 'audio/mpeg', size: b1.length, async arrayBuffer() { return b1.buffer.slice(b1.byteOffset, b1.byteOffset + b1.byteLength); } },
      { name: 'tank_yes.mp3', webkitRelativePath: 'sc_tank/sounds/tank_yes.mp3', _relPath: 'sc_tank/sounds/tank_yes.mp3', type: 'audio/mpeg', size: b2.length, async arrayBuffer() { return b2.buffer.slice(b2.byteOffset, b2.byteOffset + b2.byteLength); } }
    ]
  };
}

function createHarness() {
  const elements = new Map();
  const playCustomCalls = [];

  function makeEl(tag, id = '', classes = []) {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      classList: makeClassList(classes),
      style: {}, dataset: {}, children: [], parentElement: null,
      textContent: '', innerHTML: '', value: '', disabled: false,
      width: 1280, height: 720, clientWidth: 1280, clientHeight: 720,
      _listeners: {},
      get firstChild() { return this.children[0] || null; },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; },
      remove() { if (this.parentElement) this.parentElement.removeChild(this); },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
      click() { (this._listeners.click || []).forEach(fn => fn({ type: 'click', target: this, preventDefault() {}, stopPropagation() {} })); },
      focus() {},
      getContext() { return makeCtx2d(); },
      getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 }; }
    };
    if (id) elements.set(id, el);
    return el;
  }

  const cgTab1 = makeEl('button', 'cg-tab-1', ['cg-tab']);
  cgTab1.dataset.cg = '1';
  const cmdTooltip = makeEl('div', 'cmd-tooltip', []);
  const cgTooltip = makeEl('div', 'cg-tooltip', []);
  cgTooltip.style.display = 'none';
  makeEl('div', 'overlay-screen', ['hidden']);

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
    querySelectorAll(sel) { return sel === '.cg-tab' ? [cgTab1] : []; },
    addEventListener() {}
  };

  const storage = new Map();
  const windowObj = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, document,
    AudioContext: FakeAudioContext,
    Audio: function FakeAudio(url) { this.src = url; this.paused = true; this.play = () => Promise.resolve(); this.pause = () => { this.paused = true; }; },
    performance: { now: () => 5000 },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
    requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
    setTimeout() { return 1; }, clearTimeout() {},
    setInterval() { return 1; }, clearInterval() {},
    addEventListener() {}
  };
  windowObj.window = windowObj; windowObj.self = windowObj;

  const sandbox = {
    window: windowObj, document, AudioContext: FakeAudioContext, Audio: windowObj.Audio,
    crypto: { subtle: crypto.webcrypto ? crypto.webcrypto.subtle : undefined },
    navigator: { userAgent: 'node-vm-test' }, performance: windowObj.performance, localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame, cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout: windowObj.setTimeout, clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval, clearInterval: windowObj.clearInterval,
    Image: function Image() {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: function Blob(parts, opts) { const ab = (parts && parts[0] instanceof ArrayBuffer) ? parts[0] : new ArrayBuffer(16); this.size = ab.byteLength; this.type = (opts && opts.type) || 'audio/mpeg'; this.arrayBuffer = async () => ab.slice(0); },
    TextDecoder, console,
    Math, Date, JSON, Array, Object, Set, Map, Promise, Number, String, Boolean, RegExp, Error, TypeError,
    Uint8Array, Uint8ClampedArray, Float32Array, Int32Array, parseInt, parseFloat, isNaN, isFinite
  };

  vm.createContext(sandbox);
  const hooked = code.replace(
    /\}\)\(\);\s*$/,
    '  window.__SC_367_API__ = { G, SFX, initMatch, spawnEntity, centerCameraOn, importLocalAssetBatch, openObjectivesModal, closeObjectivesModal, openMessageLogModal, closeMessageLogModal };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });
  const api = windowObj.__SC_367_API__;
  const origPlayCustom = api.SFX.playCustom.bind(api.SFX);
  api.SFX.playCustom = function(key, vol) {
    const res = origPlayCustom(key, vol);
    playCustomCalls.push({ key, res });
    return res;
  };
  return { api, cgTab1, cmdTooltip, cgTooltip, playCustomCalls };
}

(async () => {
  const h = createHarness();
  const { api, cgTab1, cmdTooltip, cgTooltip, playCustomCalls } = h;
  const { G, SFX } = api;

  G.scenario = 'practice';
  G.race = 'terran';
  G.viewW = 1280; G.viewH = 720;
  api.initMatch('standard');
  SFX.unlock();

  // 1. Import sc_tank CESP pack with REAL MP3 payloads (when CESP_ZIP_PATH set) & verify payload sizes/digests
  const cesp = loadRealCespPayloadsOrFixture();
  const imp = await api.importLocalAssetBatch(cesp.files);
  assert(imp.audioOk >= 2, `Expected >=2 imported sc_tank clips, got ${imp.audioOk}`);
  const provs = Object.values(SFX.customProvenanceList || {});
  let verifiedDigests = 0;
  for (const r of provs) {
    assert(String(r.slot).startsWith('voice_tank'), `sc_tank must stay in voice_tank* slot, got ${r.slot}`);
    const exp = cesp.expectedDigests.get(r.relPath);
    if (exp) {
      assert.strictEqual(r.sizeBytes, exp.size, `Payload byte size mismatch for ${r.relPath}`);
      if (r.digest && r.digest.startsWith('sha256:')) {
        assert.strictEqual(r.digest, `sha256:${exp.sha256}`, `SHA-256 digest mismatch for real payload ${r.relPath}`);
        verifiedDigests++;
      }
    }
  }
  assert(verifiedDigests >= 2, `Expected >=2 verified SHA-256 digests on payloads, got ${verifiedDigests}`);
  console.log(`CHECK 1 PASS: CESP sc_tank (${cesp.sourceMode}, verifiedDigests=${verifiedDigests}; Node vm mock decode, NOT real Chrome MP3 decode/speaker)`);

  // 2. Clicking bottom .cg-tab bound to Siege Tank MUST request voice_tank_* slot
  const tank = api.spawnEntity('tank', 400, 400, 0);
  G.controlGroups[1] = [tank.id];
  playCustomCalls.length = 0;
  cgTab1.click();
  const cgVoice = playCustomCalls.find(c => c.res && c.key.startsWith('voice_tank'));
  assert(cgVoice, `Clicking .cg-tab for Siege Tank must request voice_tank_* slot, calls=${JSON.stringify(playCustomCalls)}`);
  console.log('CHECK 2 PASS: Bottom .cg-tab click requests imported unit voice slot');

  // 3. openObjectivesModal / closeObjectivesModal & openMessageLogModal / closeMessageLogModal clear tooltips & armed edge/drag state
  for (const pair of [
    ['Objectives', api.openObjectivesModal, api.closeObjectivesModal],
    ['MessageLog', api.openMessageLogModal, api.closeMessageLogModal]
  ]) {
    const [label, openFn, closeFn] = pair;
    cmdTooltip.classList.add('visible');
    cgTooltip.style.display = 'block';
    G.edgeScrollCandidate = '1,0'; G.edgeScrollSince = 1000; G.edgeScrollArmed = true;
    G.drag.active = true; G.miniDragging = true;
    openFn();
    assert.strictEqual(cmdTooltip.classList.contains('visible'), false, `${label} open must hide #cmd-tooltip`);
    assert.strictEqual(cgTooltip.style.display, 'none', `${label} open must hide #cg-tooltip`);
    assert.strictEqual(G.edgeScrollCandidate, '', `${label} open must clear edgeScrollCandidate`);
    assert.strictEqual(G.edgeScrollArmed, false, `${label} open must clear edgeScrollArmed`);
    assert.strictEqual(G.drag.active, false, `${label} open must clear drag.active`);
    assert.strictEqual(G.miniDragging, false, `${label} open must clear miniDragging`);

    G.edgeScrollCandidate = '-1,0'; G.edgeScrollArmed = true;
    closeFn();
    assert.strictEqual(G.edgeScrollCandidate, '', `${label} close must clear edgeScrollCandidate`);
    assert.strictEqual(G.edgeScrollArmed, false, `${label} close must clear edgeScrollArmed`);
  }
  console.log('CHECK 3 PASS: Objectives & MessageLog modals clean tooltips & edge/drag state on open/close');

  // 4. centerCameraOn clears armed edge-scroll state
  G.edgeScrollCandidate = '0,1'; G.edgeScrollSince = 2000; G.edgeScrollArmed = true;
  api.centerCameraOn(900, 800);
  assert.strictEqual(G.edgeScrollCandidate, '', 'centerCameraOn must clear edgeScrollCandidate');
  assert.strictEqual(G.edgeScrollSince, 0, 'centerCameraOn must reset edgeScrollSince');
  assert.strictEqual(G.edgeScrollArmed, false, 'centerCameraOn must clear edgeScrollArmed');
  console.log('CHECK 4 PASS: centerCameraOn resets armed edge-scroll state');

  console.log(`LOCAL_367_CONTROLGROUP_MODAL_AND_CESP_PAYLOAD_TEST=PASS (mode=${cesp.sourceMode}; real Chrome/speaker UNVERIFIED)`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
