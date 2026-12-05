const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const path = require('path');
const MARINE_ZIP = process.env.MARINE_ZIP_PATH || '';
const zipDump = (MARINE_ZIP && fs.existsSync(MARINE_ZIP))
  ? JSON.parse(execFileSync('python3', ['-c', `
import zipfile, json, hashlib, sys
zp = sys.argv[1]
out = {'manifest': None, 'mp3s': []}
with zipfile.ZipFile(zp) as zf:
    for n in sorted(zf.namelist()):
        if n.endswith('manifest.json'):
            out['manifest'] = {'relPath': n, 'text': zf.read(n).decode('utf-8')}
        elif n.lower().endswith('.mp3'):
            raw = zf.read(n)
            out['mp3s'].append({'relPath': n, 'name': n.split('/')[-1], 'size': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()})
print(json.dumps(out))
`, MARINE_ZIP], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }))
  : JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/marine_metadata_fixture.json'), 'utf8'));

// Mock Blob class that stores its bytes cleanly (simulating self-contained Blob in Chrome IndexedDB)
class MockBlob {
  constructor(parts = [], opts = {}) {
    this.type = opts.type || '';
    const bufs = parts.map(p => Buffer.isBuffer(p) ? p : (p instanceof ArrayBuffer ? Buffer.from(p) : Buffer.from(String(p))));
    this._buf = Buffer.concat(bufs);
    this.size = this._buf.length;
  }
  async arrayBuffer() { return this._buf.buffer.slice(this._buf.byteOffset, this._buf.byteOffset + this._buf.byteLength); }
  async text() { return this._buf.toString('utf8'); }
}

// Simulate Chrome IndexedDB where raw ephemeral File objects become unreadable after reload,
// whereas self-contained Blob objects (cloned from ArrayBuffer) survive reload intact!
function createStrictChromeMockIDB() {
  const stores = new Map();
  return {
    _stores: stores,
    open() {
      const req = {};
      setImmediate(() => {
        const db = {
          objectStoreNames: { contains: (s) => stores.has(s) },
          createObjectStore(s) { if (!stores.has(s)) stores.set(s, new Map()); },
          close() {},
          transaction(s) {
            if (!stores.has(s)) stores.set(s, new Map());
            const map = stores.get(s);
            const tx = { oncomplete: null, onerror: null };
            const store = {
              put(val) {
                // Clone record; if val.blob is an ephemeral File handle (not a self-contained MockBlob), mark it detached on reload!
                const stored = Object.assign({}, val);
                if (stored.blob && stored.blob._isEphemeralFileInputHandle) {
                  stored.blob = { name: stored.blob.name, size: stored.blob.size, arrayBuffer: async () => { throw new Error('NotReadableError: ephemeral File handle lost across reload'); } };
                }
                map.set(val.id, stored);
                setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); });
              },
              getAll() { const r = { result: Array.from(map.values()) }; setImmediate(() => { if (r.onsuccess) r.onsuccess({ target: r }); }); return r; },
              clear() { map.clear(); setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); }); }
            };
            tx.objectStore = () => store;
            return tx;
          }
        };
        req.result = db;
        if (req.onupgradeneeded) req.onupgradeneeded({ target: req });
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    }
  };
}

function boot(sharedIdb) {
  let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
  js = js.replace(
    /\}\)\(\);\s*$/,
    `  globalThis.__TEST__ = {
    G, SFX, LOCAL_ASSET_DB, LOCAL_AUDIO_SLOTS,
    importLocalAssetBatch, restoreLocalAssetsFromDb, getLocalAssetAuditReport,
    getVoiceSlotSummary, openAssetsModal, renderAssetsModal, renderAssetAuditPanel,
    LAST_IMPORT_SKIPPED: () => LAST_IMPORT_SKIPPED
  };
})();`
  );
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
      addEventListener() {}, removeEventListener() {},
      querySelector: () => null, querySelectorAll: () => [],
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
    createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
  };
  class MockImage { constructor() { this.naturalWidth = 64; this.naturalHeight = 64; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
  const sandbox = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
    Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
    performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
    indexedDB: sharedIdb,
    URL: { createObjectURL: (f) => 'blob:mock/' + (f.name || 'x'), revokeObjectURL() {} },
    Blob: MockBlob,
    Image: MockImage,
    Audio: class { play() { return Promise.resolve(); } pause() {} },
    AudioContext: class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
      resume() { return Promise.resolve(); }
      decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, byteLength: ab.byteLength }); }
      createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
      createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
      createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
    },
    document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {}
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return { T: sandbox.__TEST__, document };
}

function makeEphemeralFile(name, webkitRelativePath, content, isJson = false) {
  const buf = Buffer.from(content, 'utf8');
  return {
    _isEphemeralFileInputHandle: true,
    name,
    webkitRelativePath,
    type: isJson ? 'application/json' : 'audio/mpeg',
    size: buf.length,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createStrictChromeMockIDB();
  // Seed 121 existing CESP records in IndexedDB (must NEVER be cleared or lost!)
  const cespMap = new Map();
  for (let i = 0; i < 121; i++) {
    const id = `audio::voice_scv_yes::sc_scv/sounds/clip_${i}.mp3`;
    cespMap.set(id, {
      id, kind: 'audio', slot: 'voice_scv_yes', filename: `clip_${i}.mp3`,
      relPath: `sc_scv/sounds/clip_${i}.mp3`, sourceType: 'user_local_cesp_manifest',
      manifestLicense: 'CC-BY-NC-4.0', manifestAuthor: 'harrymunro', packName: 'sc_scv',
      blob: new MockBlob([`CESP_BYTES_${i}`], { type: 'audio/mpeg' })
    });
  }
  sharedIdb._stores.set('assets', cespMap);

  const { T, document } = boot(sharedIdb);
  const preRestored = await T.restoreLocalAssetsFromDb();
  assert.strictEqual(preRestored, 121, '121 existing CESP records must restore before Marine import');

  // Test real Chrome multi-file picker (webkitRelativePath === "") with manifest.json + 18 Marine MP3s
  const pickerFiles = [
    makeEphemeralFile('manifest.json', '', zipDump.manifest.text, true),
    ...zipDump.mp3s.map(m => makeEphemeralFile(m.name, '', `MARINE_MP3:${m.name}`, false))
  ];
  const res = await T.importLocalAssetBatch(pickerFiles);
  assert.strictEqual(res.skipped, 0, `File picker import must skip 0 files, got ${res.skipped}`);
  assert.strictEqual(res.audioOk, 18, `File picker import must import 18 Marine/Stim files, got ${res.audioOk}`);

  // Verify UI summary shows voice_marine 16段 (ready:1/what:4/yes:4/pissed:7) & stim 2段
  const marineSummary = T.getVoiceSlotSummary('voice_marine');
  assert(marineSummary && marineSummary.includes('16段') && marineSummary.includes('pissed:7') && marineSummary.includes('ready:1') && marineSummary.includes('what:4') && marineSummary.includes('yes:4'),
    `voice_marine UI summary must show 16段 with exact subcounts, got ${marineSummary}`);
  const stimSummary = T.getVoiceSlotSummary('stim');
  assert(stimSummary && stimSummary.includes('2段'), `stim UI summary must show 2段, got ${stimSummary}`);

  // Verify openAssetsModal refreshes audit panel showing 121 CESP + 18 Marine = 139 records
  T.openAssetsModal();
  const auditHtml = document.getElementById('assets-audit-list').innerHTML;
  assert(auditHtml.includes('TMaPss00.mp3') && auditHtml.includes('tmaSti00.mp3'), 'Audit panel must display imported TMa*.mp3 & tmaSti*.mp3 records');

  // Test mismatched subfolder path (manifest at root, MP3s in subfolder)
  const { T: Tsub } = boot(createStrictChromeMockIDB());
  const subFiles = [
    makeEphemeralFile('manifest.json', 'manifest.json', zipDump.manifest.text, true),
    ...zipDump.mp3s.map(m => makeEphemeralFile(m.name, `marine/${m.name}`, `MARINE_MP3:${m.name}`, false))
  ];
  const subRes = await Tsub.importLocalAssetBatch(subFiles);
  assert.strictEqual(subRes.audioOk, 18, 'Subfolder MP3s with root manifest.json must still map all 18 files');
  assert.strictEqual(Tsub.SFX.customProvenanceList['voice_marine_pissed::marine/TMaPss00.mp3']?.sourceType, 'user_local_audio_manifest',
    'Subfolder MP3 must match manifest by basename fallback when path prefix differs');

  // Simulate full browser reload: ALL 121 CESP + 18 Marine/Stim = 139 records MUST survive reload!
  const { T: T2, document: doc2 } = boot(sharedIdb);
  const reloaded = await T2.restoreLocalAssetsFromDb();
  assert.strictEqual(reloaded, 139, `Reload must restore 121 CESP + 18 Marine = 139 records (no ephemeral File handle loss), got ${reloaded}`);
  assert.strictEqual(T2.getLocalAssetAuditReport().verifiedOriginalAudioRecords, 0, 'verifiedOriginalAudioRecords must remain 0');
  const marineAfterReload = T2.getVoiceSlotSummary('voice_marine');
  assert(marineAfterReload && marineAfterReload.includes('16段'), `Reloaded voice_marine must still show 16段, got ${marineAfterReload}`);
  T2.SFX.unlock();
  if (typeof T2.SFX.flushPendingAudioDecodes === 'function') await T2.SFX.flushPendingAudioDecodes();
  assert.strictEqual(T2.SFX.playUnitVoice('marine', 'pissed'), true, 'Reloaded Marine voice must play');

  console.log('LOCAL_346_REAL_FILEPICKER_IDB_TEST=PASS (reloaded=139: 121 CESP + 18 Marine/Stim)');
})().catch(err => { console.error(err); process.exit(1); });
