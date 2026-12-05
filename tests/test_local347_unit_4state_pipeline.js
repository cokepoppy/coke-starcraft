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
                const stored = Object.assign({}, val);
                if (stored.blob && stored.blob._isEphemeralFileInputHandle) {
                  stored.blob = { name: stored.blob.name, size: stored.blob.size, arrayBuffer: async () => { throw new Error('NotReadableError: ephemeral File handle lost'); } };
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
    G, ART_SHEET, LOCAL_SPRITE_PROVENANCE, LOCAL_ASSET_DB,
    importLocalAssetBatch, restoreLocalAssetsFromDb, getLocalAssetAuditReport,
    getUnitAnimationInventory, resolveUnitAnimationState, resolveDeathAnimationFrame,
    spawnEntity, initMatch, fireWeapon, moveToward, dealDamage, updateSimulation, drawEntity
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
      createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {},
      drawCalls: [],
      drawImage(...args) { this.drawCalls.push(args); },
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
      click() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, focus() {}, remove() {}, blur() {},
      _ctx2d: ctx2d
    };
  }
  const document = {
    body: makeEl('body'), documentElement: makeEl('html', 'docEl'),
    activeElement: { tagName: 'BODY' }, elementFromPoint: () => null,
    getElementById(id) { if (!elCache.has(id)) elCache.set(id, makeEl(id.includes('canvas') || id === 'minimap' ? 'canvas' : 'div', id)); return elCache.get(id); },
    createElement: (tag) => makeEl(tag), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
  };
  class MockImage {
    constructor() { this.naturalWidth = 512; this.naturalHeight = 1088; } // 8 frames (64px) x 17 rows (64px)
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
  return { T: sandbox.__TEST__, document };
}

function makeFixtureFile(name, content, isJson = false) {
  const buf = Buffer.from(content, 'utf8');
  return {
    _isEphemeralFileInputHandle: true,
    name, webkitRelativePath: '',
    type: isJson ? 'application/json' : 'image/png',
    size: buf.length,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createStrictChromeMockIDB();
  const { T } = boot(sharedIdb);

  // Explicitly labeled NON-ORIGINAL test fixtures for Marine 4-state (idle/walk/attack/death) + team-color masks
  // Deliberately place masks BEFORE sprites to verify maskImg is NEVER overwritten by subsequent sprite load!
  const spriteManifest = JSON.stringify({
    sourceType: 'test_fixture_non_original',
    license: 'TEST-FIXTURE-ONLY',
    sprites: [
      { file: 'marine_walk_mask_17dir.png',   unit: 'marine', state: 'walk',   isMask: true },
      { file: 'marine_attack_mask_17dir.png', unit: 'marine', state: 'attack', isMask: true },
      { file: 'marine_death_mask_17dir.png',  unit: 'marine', state: 'death',  isMask: true },
      { file: 'marine_idle_17dir.png',   unit: 'marine', state: 'idle',   frames: 1, directions: 17, fps: 8,  scale: 1,    offsetX: 0, offsetY: -2 },
      { file: 'marine_walk_17dir.png',   unit: 'marine', state: 'walk',   frames: 8, directions: 17, fps: 12, scale: 1,    offsetX: 1, offsetY: -3 },
      { file: 'marine_attack_17dir.png', unit: 'marine', state: 'attack', frames: 6, directions: 17, fps: 12, scale: 1,    offsetX: 2, offsetY: -4 },
      { file: 'marine_death_17dir.png',  unit: 'marine', state: 'death',  frames: 8, directions: 17, fps: 10, scale: 1.1,  offsetX: 3, offsetY: -5 }
    ]
  });

  const res = await T.importLocalAssetBatch([
    makeFixtureFile('sprites_manifest.json', spriteManifest, true),
    makeFixtureFile('marine_walk_mask_17dir.png', 'PNG_MASK_WALK'),
    makeFixtureFile('marine_attack_mask_17dir.png', 'PNG_MASK_ATK'),
    makeFixtureFile('marine_death_mask_17dir.png', 'PNG_MASK_DEATH'),
    makeFixtureFile('marine_idle_17dir.png', 'PNG_IDLE'),
    makeFixtureFile('marine_walk_17dir.png', 'PNG_WALK'),
    makeFixtureFile('marine_attack_17dir.png', 'PNG_ATK'),
    makeFixtureFile('marine_death_17dir.png', 'PNG_DEATH')
  ]);

  assert.strictEqual(res.spriteOk, 4, `Expected 4 marine sprite states imported, got ${res.spriteOk}`);
  assert.strictEqual(res.maskOk, 3, `Expected 3 marine team-color masks imported, got ${res.maskOk}`);
  assert.strictEqual(res.skipped, 0, 'Expected 0 skipped files');

  // 1. Verify masks were NOT wiped out when sprites loaded after masks!
  assert(T.ART_SHEET.marine && T.ART_SHEET.marine.walk && T.ART_SHEET.marine.walk.maskImg, 'Marine walk maskImg must be preserved even when mask loads before sprite');
  assert(T.ART_SHEET.marine.attack && T.ART_SHEET.marine.attack.maskImg, 'Marine attack maskImg must be preserved');
  assert(T.ART_SHEET.marine.death && T.ART_SHEET.marine.death.maskImg, 'Marine death maskImg must be preserved');

  // 2. Verify full 4-state animation lifecycle (idle -> walk -> attack -> death) with 17-row direction, fps, anchors & team-color
  T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
  const m = T.spawnEntity('marine', 400, 400, 0);
  const tgt = T.spawnEntity('hatchery', 260, 400, 1); // due WEST
  assert.strictEqual(T.resolveUnitAnimationState(m).animState, 'idle');

  T.moveToward(m, 480, 400, 0.25); // walk EAST
  const ws = T.resolveUnitAnimationState(m);
  assert.strictEqual(ws.animState, 'walk');
  assert.strictEqual(ws.rowIdx, 8); assert.strictEqual(ws.mirrored, false);
  assert.strictEqual(ws.sheet.offsetX, 1); assert.strictEqual(ws.sheet.offsetY, -3);

  T.fireWeapon(m, tgt); m.cd = 5; // fire WEST
  T.updateSimulation(0.25, 0.25);
  const as = T.resolveUnitAnimationState(m);
  assert.strictEqual(as.animState, 'attack');
  assert.strictEqual(as.rowIdx, 8); assert.strictEqual(as.mirrored, true);
  assert.strictEqual(as.sheet.offsetX, 2); assert.strictEqual(as.sheet.offsetY, -4);

  m.hp = 1; T.dealDamage(null, m, 50, 0);
  const da = T.G.deathAnims[T.G.deathAnims.length - 1];
  assert(Math.abs(da.maxT - 0.8) < 1e-6, `8-frame@10fps death sheet must set maxT=0.8, got ${da.maxT}`);
  da.t = 0.45;
  const ds = T.resolveDeathAnimationFrame(da);
  assert.strictEqual(ds.hasSheet, true); assert.strictEqual(ds.frameIdx, 4);
  assert.strictEqual(ds.rowIdx, 8); assert.strictEqual(ds.mirrored, true);
  assert(ds.sheet.maskImg, 'Death animation frame must retain team-color maskImg');

  // 3. Reload recovery from IndexedDB MUST restore all 4 sprite states + all 3 team-color masks (7 records total)!
  const { T: T2 } = boot(sharedIdb);
  const restored = await T2.restoreLocalAssetsFromDb();
  assert.strictEqual(restored, 7, `Reload must restore 4 sprites + 3 team-color masks = 7 records, got ${restored}`);
  assert(T2.ART_SHEET.marine && T2.ART_SHEET.marine.idle && T2.ART_SHEET.marine.walk && T2.ART_SHEET.marine.attack && T2.ART_SHEET.marine.death, 'All 4 marine states must restore after reload');
  assert(T2.ART_SHEET.marine.walk.maskImg && T2.ART_SHEET.marine.attack.maskImg && T2.ART_SHEET.marine.death.maskImg, 'All 3 team-color masks must restore after reload');

  const inv = T2.getUnitAnimationInventory().find(x => x.key === 'marine');
  assert(inv.states.idle.status === 'loaded_local_sheet' && inv.states.walk.hasMask && inv.states.attack.hasMask && inv.states.death.hasMask, 'Inventory must reflect all 4 states + masks after reload');

  console.log('LOCAL_347_UNIT_4STATE_PIPELINE_TEST=PASS (4 states + 3 masks imported, animated & reloaded)');
})().catch(err => { console.error(err); process.exit(1); });
