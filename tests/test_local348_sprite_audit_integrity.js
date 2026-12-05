const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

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

function createMockIDB() {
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
    G, ART_SHEET, LOCAL_SPRITE_PROVENANCE,
    importLocalAssetBatch, restoreLocalAssetsFromDb,
    getLocalAssetAuditReport, getUnitAnimationInventory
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
  class MockImage {
    constructor() { this.naturalWidth = 512; this.naturalHeight = 1088; }
    set src(v) { this._src = v; setImmediate(() => { if (this.onload) this.onload(); }); }
    get src() { return this._src; }
  }
  const sandbox = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
    Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
    performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
    indexedDB: sharedIdb,
    URL: { createObjectURL: (f) => 'blob:fixture/' + (f.name || 'x'), revokeObjectURL() {} },
    Blob: MockBlob, Image: MockImage,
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
  return { T: sandbox.__TEST__ };
}

function makeFixture(name, content, isJson = false) {
  const buf = Buffer.from(content, 'utf8');
  return {
    name, webkitRelativePath: '', type: isJson ? 'application/json' : 'image/png', size: buf.length,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createMockIDB();
  const { T } = boot(sharedIdb);

  const manifest = JSON.stringify({
    sourceType: 'test_fixture_non_original',
    sourceUrl: 'local://test-fixture/marine-4state',
    rightsHolder: 'test_fixture_only',
    license: 'TEST-FIXTURE-ONLY',
    sprites: [
      { file: 'marine_idle_17dir.png',   unit: 'marine', state: 'idle',   frames: 1, directions: 17, fps: 8 },
      { file: 'marine_walk_17dir.png',   unit: 'marine', state: 'walk',   frames: 8, directions: 17, fps: 12 },
      { file: 'marine_attack_17dir.png', unit: 'marine', state: 'attack', frames: 6, directions: 17, fps: 12 },
      { file: 'marine_death_17dir.png',  unit: 'marine', state: 'death',  frames: 8, directions: 17, fps: 10 },
      { file: 'marine_walk_mask_17dir.png', unit: 'marine', state: 'walk', isMask: true }
    ]
  });

  await T.importLocalAssetBatch([
    makeFixture('manifest.json', manifest, true),
    makeFixture('marine_idle_17dir.png', 'IDLE'),
    makeFixture('marine_walk_17dir.png', 'WALK'),
    makeFixture('marine_attack_17dir.png', 'ATK'),
    makeFixture('marine_death_17dir.png', 'DEATH'),
    makeFixture('marine_walk_mask_17dir.png', 'MASK')
  ]);

  const rep = T.getLocalAssetAuditReport();
  // 1. spriteAnimStatesLoaded MUST be 4 (NOT 5 — masks must NOT be double-counted as anim states!)
  assert.strictEqual(rep.spriteAnimStatesLoaded, 4, `spriteAnimStatesLoaded must count only 4 anim states (not masks), got ${rep.spriteAnimStatesLoaded}`);
  assert.strictEqual(rep.spriteMasksLoaded, 1, `spriteMasksLoaded must be 1, got ${rep.spriteMasksLoaded}`);
  // 2. Test fixture sprites MUST set hasTestFixtures=true, verifiedOriginalSpriteRecords=0, originalBlizzardSpritesComplete=false
  assert.strictEqual(rep.hasTestFixtures, true, 'hasTestFixtures must detect non-original sprite test fixtures');
  assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0, 'Test fixture sprites must NEVER count as verifiedOriginalSpriteRecords');
  assert.strictEqual(rep.originalBlizzardSpritesComplete, false, 'originalBlizzardSpritesComplete must be false');
  // 3. Sprite provenance & inventory must preserve sourceUrl / rightsHolder / provenanceStatus / isTestFixture across reload
  const inv = T.getUnitAnimationInventory().find(x => x.key === 'marine');
  assert.strictEqual(inv.states.walk.isTestFixture, true, 'Inventory must explicitly flag walk state as isTestFixture=true');
  assert.strictEqual(inv.states.walk.provenanceStatus, 'test_fixture_non_original');

  const { T: T2 } = boot(sharedIdb);
  await T2.restoreLocalAssetsFromDb();
  const rep2 = T2.getLocalAssetAuditReport();
  const walkRec = rep2.records.find(r => r.kind === 'sprite' && r.slot === 'marine' && r.animState === 'walk');
  assert(walkRec, 'Walk sprite record must survive reload');
  assert.strictEqual(walkRec.sourceUrl, 'local://test-fixture/marine-4state', 'Sprite sourceUrl must persist across reload');
  assert.strictEqual(walkRec.rightsHolder, 'test_fixture_only', 'Sprite rightsHolder must persist across reload');
  assert.strictEqual(walkRec.provenanceStatus, 'test_fixture_non_original', 'Sprite provenanceStatus must persist across reload');
  assert.strictEqual(rep2.verifiedOriginalSpriteRecords, 0, 'Restored test fixture sprites must keep verifiedOriginalSpriteRecords=0');

  console.log('LOCAL_348_SPRITE_AUDIT_INTEGRITY_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
