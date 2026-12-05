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

assert(zipDump.manifest, 'Marine ZIP must contain manifest.json');
assert.strictEqual(zipDump.mp3s.length, 18, 'Marine ZIP must contain 18 MP3 files');
const parsedManifest = JSON.parse(zipDump.manifest.text);
assert.strictEqual(parsedManifest.files.length, 18, 'Manifest must list 18 files');
for (const mf of parsedManifest.files) {
  const actual = zipDump.mp3s.find(x => x.relPath.endsWith('/' + mf.filename));
  assert(actual, `Manifest file missing from ZIP: ${mf.filename}`);
  assert.strictEqual(actual.sha256, mf.sha256, `SHA-256 mismatch for ${mf.filename}`);
  assert.strictEqual(actual.size, mf.sizeBytes, `Size mismatch for ${mf.filename}`);
}

function createMockIndexedDB() {
  const stores = new Map();
  return {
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
              put(val) { map.set(val.id, val); setImmediate(() => { if (tx.oncomplete) tx.oncomplete(); }); },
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
    G, DEFS, SFX, LOCAL_ASSET_DB,
    importLocalAssetBatch, restoreLocalAssetsFromDb, getLocalAssetAuditReport,
    matchOriginalAudioSlot, initMatch, spawnEntity, updateBuilding,
    queueUnitTraining, canPlaceBuilding, isOnFriendlyCreep, isBuildingPowered,
    LAST_IMPORT_SKIPPED: () => LAST_IMPORT_SKIPPED
  };
})();`
  );
  const elCache = new Map();
  let resumeCalls = 0;
  const activeSources = [];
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
    URL: { createObjectURL: (f) => 'blob:mock/' + (f.name || 'x'), revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
    Audio: class { play() { return Promise.resolve(); } pause() {} },
    AudioContext: class {
      constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
      resume() { resumeCalls++; this.state = 'running'; return Promise.resolve(); }
      decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, byteLength: ab.byteLength }); }
      createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
      createBufferSource() {
        const src = { started: false, stopped: false, connect() {}, start() { this.started = true; }, stop() { this.stopped = true; } };
        activeSources.push(src);
        return src;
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
  return { T: sandbox.__TEST__, getResumeCalls: () => resumeCalls, activeSources };
}

function makeMockFile(relPath, contentOrSize, isJson = false) {
  const buf = isJson ? Buffer.from(contentOrSize, 'utf8') : Buffer.from(`MARINE_PERSONAL_TEST:${relPath}`);
  return {
    name: relPath.split('/').pop(),
    webkitRelativePath: relPath,
    type: isJson ? 'application/json' : 'audio/mpeg',
    size: isJson ? buf.length : contentOrSize,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createMockIndexedDB();
  const { T, getResumeCalls, activeSources } = boot(sharedIdb);

  // 1. Direct filename fallback for tmaSti00/01 must map to 'stim' (NOT voice_marine)
  assert.strictEqual(T.matchOriginalAudioSlot('tmaSti00.mp3'), 'stim', 'tmaSti00.mp3 must map to stim slot');
  assert.strictEqual(T.matchOriginalAudioSlot('tmaSti01.mp3'), 'stim', 'tmaSti01.mp3 must map to stim slot');
  assert.strictEqual(T.matchOriginalAudioSlot('TMaRdy00.mp3'), 'voice_marine_ready');
  assert.strictEqual(T.matchOriginalAudioSlot('TMaWht00.mp3'), 'voice_marine_what');
  assert.strictEqual(T.matchOriginalAudioSlot('TMaYes00.mp3'), 'voice_marine_yes');
  assert.strictEqual(T.matchOriginalAudioSlot('TMaPss00.mp3'), 'voice_marine_pissed');

  // 2. Import all 18 Marine MP3s + manifest.json from the uploaded ZIP
  const files = [
    makeMockFile(zipDump.manifest.relPath, zipDump.manifest.text, true),
    ...zipDump.mp3s.map(m => makeMockFile(m.relPath, m.size, false))
  ];
  const res = await T.importLocalAssetBatch(files);
  assert.strictEqual(res.skipped, 0, `Expected 0 skipped Marine files, got ${res.skipped}: ${JSON.stringify(T.LAST_IMPORT_SKIPPED())}`);
  assert.strictEqual(res.audioOk, 18, `Expected 18 Marine audio files imported, got ${res.audioOk}`);

  // Verify exact pool counts and ZERO cross-slot into BGM / weapon / UI SFX
  assert.strictEqual((T.SFX.customPools.voice_marine_pissed || []).length, 7);
  assert.strictEqual((T.SFX.customPools.voice_marine_ready || []).length, 1);
  assert.strictEqual((T.SFX.customPools.voice_marine_what || []).length, 4);
  assert.strictEqual((T.SFX.customPools.voice_marine_yes || []).length, 4);
  assert.strictEqual((T.SFX.customPools.stim || []).length, 2);
  assert.strictEqual(Object.keys(T.SFX.customBgmUrls).length, 0, 'Marine voices must NEVER populate BGM');
  assert(!T.SFX.customPools.rifle && !T.SFX.customPools.click && !T.SFX.customPools.ready, 'Marine voices must NEVER populate weapon/UI SFX');

  // Provenance: verifiedOriginalAudioRecords MUST remain 0 (mirror has no license grant!)
  const rep = T.getLocalAssetAuditReport();
  assert.strictEqual(rep.verifiedOriginalAudioRecords, 0, 'Unlicensed community mirror must NOT count as verifiedOriginalAudioRecords');
  const rdyRec = rep.records.find(r => r.filename === 'TMaRdy00.mp3');
  assert(rdyRec && rdyRec.sourceUrl && rdyRec.sourceUrl.includes('daumcdn.net'), `Expected per-file sourceUrl preserved, got ${rdyRec && rdyRec.sourceUrl}`);
  assert.strictEqual(rdyRec.provenanceStatus, 'unverified_local', 'Mirror audio without license grant must stay unverified_local');

  // 3. Gesture unlock + playback + NO-OVERLAP on repeated voice clicks + mute/volume=0
  T.SFX.unlock();
  assert(getResumeCalls() >= 1, 'User gesture unlock must resume suspended AudioContext');
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'ready'), true);
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'what'), true);
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'yes'), true);
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'pissed'), true);
  // Previous voice sources must have been stopped to prevent overlapping voice audio!
  const startedVoices = activeSources.filter(s => s.started);
  assert(startedVoices.length >= 4, 'All 4 marine voice categories must play');
  assert.strictEqual(startedVoices[0].stopped, true, 'Repeated voice playback must stop previous active voice source (no overlap)');
  assert.strictEqual(startedVoices[1].stopped, true, 'Repeated voice playback must stop previous active voice source (no overlap)');
  assert.strictEqual(startedVoices[2].stopped, true, 'Repeated voice playback must stop previous active voice source (no overlap)');
  // Stim playback
  const beforeStim = activeSources.length;
  T.SFX.stim();
  assert(activeSources.length === beforeStim + 1 && activeSources[beforeStim].started, 'SFX.stim() must play imported stim pool');
  // Mute & zero-volume
  T.SFX.enabled = false;
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'what'), false, 'Muted SFX must block marine voice');
  T.SFX.enabled = true; T.SFX.sfxVol = 0;
  assert.strictEqual(T.SFX.playUnitVoice('marine', 'what'), false, 'Zero sfxVol must block marine voice');
  T.SFX.sfxVol = 0.9;

  // 4. Reload recovery from IndexedDB (without clearing cache)
  const { T: T2 } = boot(sharedIdb);
  const restored = await T2.restoreLocalAssetsFromDb();
  assert.strictEqual(restored, 18, `IndexedDB reload must restore all 18 Marine entries, got ${restored}`);
  T2.SFX.unlock(); if (typeof T2.SFX.flushPendingAudioDecodes === 'function') await T2.SFX.flushPendingAudioDecodes();
  assert.strictEqual(T2.SFX.playUnitVoice('marine', 'pissed'), true, 'Restored Marine pissed voice must play after reload');

  // 5. Protoss Pylon power placement & power-loss production freeze
  T.G.race = 'protoss'; T.G.scenario = 'practice'; T.initMatch('standard');
  T.G.minerals = 1000; T.G.gas = 500; T.G.supplyMax = 50;
  // Far from any Pylon -> Gateway placement MUST be rejected
  assert.strictEqual(T.canPlaceBuilding('gateway', 1200, 1200), false, 'Protoss Gateway outside Pylon psi field must be rejected');
  const py = T.spawnEntity('pylon', 1200, 1200, 0);
  assert.strictEqual(T.canPlaceBuilding('gateway', 1290, 1200), true, 'Protoss Gateway inside Pylon psi field must be allowed');
  const gw = T.spawnEntity('gateway', 1290, 1200, 0);
  T.G.selectedIds = new Set([gw.id]);
  T.queueUnitTraining('zealot');
  assert.strictEqual(gw.queue.length, 1);
  // Destroy Pylon -> Gateway becomes unpowered & training progress freezes
  py.hp = 0;
  assert.strictEqual(T.isBuildingPowered(gw), false, 'Gateway without nearby live Pylon must be unpowered');
  const progBefore = gw.trainProgress || 0;
  T.updateBuilding(gw, 1.0);
  assert.strictEqual(gw.trainProgress || 0, progBefore, 'Unpowered Gateway must pause training progress');

  // 6. Zerg Hatchery larva cap (<=3) & Creep placement validation (sunken boolean creep must NOT act as creep!)
  T.G.race = 'zerg'; T.G.scenario = 'practice'; T.initMatch('standard');
  const hatch = T.spawnEntity('hatchery', 1500, 1500, 0);
  hatch.larvaCount = 3;
  T.updateBuilding(hatch, 20.0);
  assert.strictEqual(hatch.larvaCount, 3, 'Hatchery larvaCount must never exceed 3');
  assert.strictEqual(T.canPlaceBuilding('pool', 1620, 1500), true, 'Spawning Pool on Hatchery creep must be allowed');
  assert.strictEqual(T.canPlaceBuilding('pool', 2000, 1500), false, 'Spawning Pool off-creep must be rejected');
  const sk = T.spawnEntity('sunken', 2000, 1500, 0);
  assert.strictEqual(T.isOnFriendlyCreep(2000, 1500, 0), false, 'Sunken Colony boolean creep:true must NOT falsely generate creep');

  console.log('LOCAL_345_MARINE_AUDIO_PZ_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
