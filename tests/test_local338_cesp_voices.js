const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');

const path = require('path');
const ZIP_PATH = process.env.CESP_ZIP_PATH || '';
const zipDump = (ZIP_PATH && fs.existsSync(ZIP_PATH))
  ? JSON.parse(execFileSync('python3', ['-c', `
import zipfile, json, sys
zp = sys.argv[1]
out = {'manifests': [], 'mp3s': []}
with zipfile.ZipFile(zp) as zf:
    for n in sorted(zf.namelist()):
        if n.endswith('openpeon.json'):
            out['manifests'].append({'relPath': n, 'text': zf.read(n).decode('utf-8')})
        elif n.lower().endswith('.mp3'):
            out['mp3s'].append({'relPath': n, 'size': zf.getinfo(n).file_size})
print(json.dumps(out))
`, ZIP_PATH], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }))
  : JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/cesp_metadata_fixture.json'), 'utf8'));

assert.strictEqual(zipDump.manifests.length, 8, 'ZIP must contain 8 openpeon.json manifests');
assert.strictEqual(zipDump.mp3s.length, 116, 'ZIP must contain 116 MP3 files');

// Build a clean in-memory mock IndexedDB that persists across simulated page reloads
function createMockIndexedDB() {
  const stores = new Map();
  return {
    _stores: stores,
    open(name) {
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
              put(val) { map.set(val.id, val); setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); }); },
              getAll() {
                const r = { result: Array.from(map.values()) };
                setImmediate(() => { if (r.onsuccess) r.onsuccess({ target: r }); });
                return r;
              },
              clear() { map.clear(); setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); }); }
            };
            tx.objectStore = () => store;
            return tx;
          }
        };
        req.result = db; if (req.onupgradeneeded) req.onupgradeneeded({ target: req });
        req.result = db;
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    }
  };
}

function bootGameContext(sharedIdb) {
  let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
  js = js.replace(
    /\}\)\(\);\s*$/,
    `  globalThis.__TEST__ = {
    G, SFX, LOCAL_ASSET_DB, LAST_IMPORT_SKIPPED: () => LAST_IMPORT_SKIPPED,
    importLocalAssetBatch, restoreLocalAssetsFromDb,
    matchOriginalAudioSlot, parseCespOrAudioManifest,
    getLocalAssetAuditReport, initMatch
  };
})();`
  );

  const elCache = new Map();
  let playedBufferSources = 0;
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
    activeElement: { tagName: 'BODY' },
    elementFromPoint: () => null,
    getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
    createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}
  };
  class MockImage { constructor() { this.naturalWidth = 64; this.naturalHeight = 64; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
  const sandbox = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
    Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
    performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
    indexedDB: sharedIdb,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
    Audio: class { play() { return Promise.resolve(); } pause() {} },
    AudioContext: class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
      resume() { return Promise.resolve(); }
      decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, byteLength: ab.byteLength }); }
      createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
      createBufferSource() { return { connect() {}, start() { playedBufferSources++; }, stop() {} }; }
      createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
    },
    document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {}
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return { T: sandbox.__TEST__, getPlayedCount: () => playedBufferSources };
}

function makeMockFile(relPath, contentStrOrSize, isJson = false) {
  const name = relPath.split('/').pop();
  const buf = isJson ? Buffer.from(contentStrOrSize, 'utf8') : Buffer.from(`MOCK_MP3:${relPath}`);
  return {
    name,
    webkitRelativePath: relPath,
    type: isJson ? 'application/json' : 'audio/mpeg',
    size: isJson ? buf.length : contentStrOrSize,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createMockIndexedDB();
  const { T, getPlayedCount } = bootGameContext(sharedIdb);

  // Build FileList from ALL 8 manifests + ALL 116 real MP3 entries in StarCraftCommunityVoices-for-Gemini-20261205.zip
  const files = [
    ...zipDump.manifests.map(m => makeMockFile(m.relPath, m.text, true)),
    ...zipDump.mp3s.map(m => makeMockFile(m.relPath, m.size, false))
  ];

  const res = await T.importLocalAssetBatch(files);
  const provRecords = Object.values(T.SFX.customProvenanceList);

  // 1. ZERO CESP files may ever land in bgm_* or combat/UI SFX (including 'ready')!
  const badSlots = provRecords.filter(r => !r.slot.startsWith('voice_'));
  assert.strictEqual(badSlots.length, 0, `CESP voices must NEVER map to bgm/SFX slots, found: ${JSON.stringify(badSlots.map(r => [r.relPath, r.slot]))}`);
  assert.strictEqual(Object.keys(T.SFX.customBgmUrls).length, 0, 'CESP voices must NEVER populate customBgmUrls');
  assert(!T.SFX.customPools.ready && !T.SFX.customBuffers.ready, 'CESP voices must NEVER populate sfx ready slot');

  // 2. All 116 MP3s (including the 4 unmanifested sc_terran MP3s like sc_terran/sounds/IReadYou.mp3) must be imported into voice_* pools, with 0 skipped!
  assert.strictEqual(res.skipped, 0, `Expected 0 skipped MP3s out of 116, got skipped=${res.skipped}: ${JSON.stringify(T.LAST_IMPORT_SKIPPED())}`);

  // 3. Dedicated regression check for Absolutely.mp3 & IReadYou.mp3 across all packs
  const absRecs = provRecords.filter(r => r.filename === 'Absolutely.mp3');
  const ireadRecs = provRecords.filter(r => r.filename === 'IReadYou.mp3');
  assert(absRecs.length >= 2, `Expected Absolutely.mp3 mapped in sc_tank and sc_terran, got ${absRecs.length}`);
  assert(ireadRecs.length >= 3, `Expected IReadYou.mp3 mapped in sc_kerrigan, sc_scv, and sc_terran, got ${ireadRecs.length}: ${JSON.stringify(ireadRecs.map(r => [r.relPath, r.slot]))}`);
  for (const r of [...absRecs, ...ireadRecs]) {
    assert(r.slot.startsWith('voice_'), `${r.relPath} must map to voice_* slot, got ${r.slot}`);
    assert(!r.slot.startsWith('bgm_') && r.slot !== 'ready', `${r.relPath} must never map to bgm_* or ready`);
    assert.strictEqual(r.manifestLicense, 'CC-BY-NC-4.0', `${r.relPath} must preserve CC-BY-NC-4.0 license`);
    assert(r.manifestAuthor && r.manifestAuthor.length > 0, `${r.relPath} must preserve manifest author attribution`);
  }

  // 4. Playback & unit voice pool routing (specific unit + sc_terran community fallback for Terran units like marine)
  const beforePlay = getPlayedCount();
  assert.strictEqual(T.SFX.playUnitVoice('scv', 'yes'), true, 'SCV unit voice pool must play');
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'yes'), true, 'Marine should fall back to community Terran voice pool');
  assert.strictEqual(T.SFX.playUnitVoice('ghost', 'what'), true, 'Ghost should fall back to community Kerrigan/Terran voice pool');
  assert.strictEqual(getPlayedCount(), beforePlay + 3, 'Three decoded buffer sources must have played');

  // 5. Mute behavior: SFX.enabled=false and sfxVol=0 must suppress playback cleanly
  T.SFX.enabled = false;
  assert.strictEqual(T.SFX.playUnitVoice('scv', 'yes'), false, 'Muted SFX.enabled=false must block playback');
  T.SFX.enabled = true;
  T.SFX.sfxVol = 0;
  assert.strictEqual(T.SFX.playUnitVoice('scv', 'yes'), false, 'Zero sfxVol must block playback');
  T.SFX.sfxVol = 0.9;

  // 6. Reload recovery from IndexedDB (without clearing cache!)
  const { T: T2 } = bootGameContext(sharedIdb);
  const restored = await T2.restoreLocalAssetsFromDb();
  assert(restored >= 116, `IndexedDB reload must restore all imported voice entries (>=116), got ${restored}`);
  const restoredBad = Object.values(T2.SFX.customProvenanceList).filter(r => !r.slot.startsWith('voice_'));
  assert.strictEqual(restoredBad.length, 0, 'Restored CESP records must remain strictly in voice_* slots');
  T2.SFX.unlock(); if (typeof T2.SFX.flushPendingAudioDecodes === 'function') await T2.SFX.flushPendingAudioDecodes();
  assert.strictEqual(T2.SFX.playUnitVoice('scv', 'yes'), true, 'Restored SCV voice must play after reload');
  assert.strictEqual(T2.SFX.playUnitVoice('marine', 'yes'), true, 'Restored community Terran voice must play for Marine after reload');


  // 7. Extra anti-misclassification guard: raw folder import WITHOUT openpeon.json + direct CESP->bgm/ready rejection
  const { T: T3 } = bootGameContext(createMockIndexedDB());
  const rawRes = await T3.importLocalAssetBatch([
    makeMockFile('StarCraftCommunityVoices/sc_terran/sounds/Absolutely.mp3', 12000, false),
    makeMockFile('StarCraftCommunityVoices/sc_terran/sounds/IReadYou.mp3', 11000, false),
    makeMockFile('StarCraftCommunityVoices/sc_terran/sounds/ReadyToRollOut.mp3', 13000, false)
  ]);
  assert.strictEqual(rawRes.skipped, 0, 'Raw sc_terran folder files without manifest must still import cleanly');
  const rawRecs = Object.values(T3.SFX.customProvenanceList);
  assert(rawRecs.length === 3 && rawRecs.every(r => r.slot.startsWith('voice_community_terran')), `Raw sc_terran files must map strictly to voice_community_terran*, got ${JSON.stringify(rawRecs.map(r => [r.filename, r.slot]))}`);
  assert.strictEqual(await T3.SFX.loadLocalAudioFile('bgm_terran', makeMockFile('StarCraftCommunityVoices/sc_terran/sounds/Absolutely.mp3', 12000, false), 'user_local_cesp_manifest'), false, 'CESP manifest source must be rejected from bgm_terran');
  assert.strictEqual(await T3.SFX.loadLocalAudioFile('ready', makeMockFile('StarCraftCommunityVoices/sc_terran/sounds/IReadYou.mp3', 11000, false), 'user_local_cesp_folder'), false, 'CESP folder source must be rejected from ready SFX');
  T3.SFX.masterVol = 0;
  assert.strictEqual(T3.SFX.playUnitVoice('marine', 'yes'), false, 'Zero masterVol must block playback');

  console.log(`LOCAL_338_CESP_VOICES_TEST=PASS (imported=${res.audioOk}, skipped=${res.skipped}, restored=${restored})`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
