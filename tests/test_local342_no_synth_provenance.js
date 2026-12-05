const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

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
    G, SFX, LOCAL_AUDIO_SLOTS, LOCAL_ASSET_DB,
    importLocalAssetBatch, restoreLocalAssetsFromDb, getLocalAssetAuditReport, initMatch
  };
})();`
  );
  const elCache = new Map();
  let oscStarts = 0, noiseStarts = 0;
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
      classList: { _s: new Set(id === 'overlay-screen' ? ['hidden'] : []), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
      addEventListener() {}, removeEventListener() {},
      querySelector: () => null, querySelectorAll: () => [],
      closest: () => null, getContext: () => ctx2d,
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 960, bottom: 640, width: 960, height: 640 }),
      get firstChild() { return this.children[0] || null; }, appendChild(c) { this.children.push(c); return c; }, removeChild(c) { const idx = this.children.indexOf(c); if (idx >= 0) this.children.splice(idx, 1); else this.children.shift(); return c; },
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
      constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
      resume() { return Promise.resolve(); }
      decodeAudioData(ab) { return Promise.resolve({ duration: 1.0, byteLength: ab.byteLength }); }
      createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() { oscStarts++; }, stop() {} }; }
      createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
      createBufferSource() { return { connect() {}, start() { noiseStarts++; }, stop() {} }; }
      createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
    },
    document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {}
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return { T: sandbox.__TEST__, getSynthCounts: () => ({ oscStarts, noiseStarts }) };
}

function makeMockFile(relPath, content, isJson = false) {
  const buf = Buffer.from(content, 'utf8');
  return {
    name: relPath.split('/').pop(),
    webkitRelativePath: relPath,
    type: isJson ? 'application/json' : 'audio/mpeg',
    size: buf.length,
    text: async () => buf.toString('utf8'),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
}

(async () => {
  const sharedIdb = createMockIndexedDB();
  const { T, getSynthCounts } = boot(sharedIdb);
  T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');

  // 1. Empty BGM / Weapon SFX / UI SFX MUST stay silent (ZERO synthetic tone/noise) and report "原版音频未导入"
  const bgmPrev = T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'bgm_terran').preview();
  const rflPrev = T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'rifle').preview();
  const clkPrev = T.LOCAL_AUDIO_SLOTS.find(s => s.key === 'click').preview();
  T.SFX.rifle(); T.SFX.cannon(); T.SFX.uiClick(); T.SFX.ready(); T.SFX.stepBgm();
  const sc = getSynthCounts();
  assert.strictEqual(sc.oscStarts, 0, `Empty original audio slots must NOT synthesize oscillators (got ${sc.oscStarts})`);
  assert.strictEqual(sc.noiseStarts, 0, `Empty original audio slots must NOT synthesize noise (got ${sc.noiseStarts})`);
  assert(bgmPrev && bgmPrev.played === false && String(bgmPrev.message || '').includes('原版音频未导入'), `Empty BGM preview must report 原版音频未导入, got ${JSON.stringify(bgmPrev)}`);
  assert(rflPrev && rflPrev.played === false && String(rflPrev.message || '').includes('原版音频未导入'), `Empty weapon preview must report 原版音频未导入, got ${JSON.stringify(rflPrev)}`);
  assert(clkPrev && clkPrev.played === false && String(clkPrev.message || '').includes('原版音频未导入'), `Empty UI preview must report 原版音频未导入, got ${JSON.stringify(clkPrev)}`);

  // 2. Provenance propagation: manifest-supplied sourceUrl/rightsHolder/license/author AND missing -> "未核验", preserved across IndexedDB reload & audit export
  const manifestJson = JSON.stringify({
    name: 'fixture_pack',
    sourceUrl: 'https://example.invalid/sc-fixture',
    rightsHolder: 'Test Fixture Rights',
    license: 'TEST-ONLY',
    author: 'fixture_author',
    audio: { slots: { rifle: 'tmafir00.wav' } }
  });
  await T.importLocalAssetBatch([
    makeMockFile('pack/manifest.json', manifestJson, true),
    makeMockFile('pack/tmafir00.wav', 'MOCK_RIFLE'),
    makeMockFile('raw/mousedown2.wav', 'MOCK_CLICK') // no manifest, no user metadata -> must mark 未核验
  ]);

  const rep1 = T.getLocalAssetAuditReport();
  assert.strictEqual(rep1.version, 'local-354', `Audit version must be local-354, got ${rep1.version}`);
  const r1 = rep1.records.find(r => r.slot === 'rifle');
  const c1 = rep1.records.find(r => r.slot === 'click');
  assert.strictEqual(r1.sourceUrl, 'https://example.invalid/sc-fixture', 'Manifest sourceUrl must propagate to audit record');
  assert.strictEqual(r1.rightsHolder, 'Test Fixture Rights', 'Manifest rightsHolder must propagate to audit record');
  assert.strictEqual(r1.manifestLicense, 'TEST-ONLY', 'Manifest license must propagate to audit record');
  assert.strictEqual(r1.manifestAuthor, 'fixture_author', 'Manifest author must propagate to audit record');
  assert.strictEqual(c1.sourceUrl, '未核验', 'Missing sourceUrl must explicitly be marked 未核验');
  assert.strictEqual(c1.rightsHolder, '未核验', 'Missing rightsHolder must explicitly be marked 未核验');
  assert.strictEqual(c1.manifestLicense, '未核验', 'Missing license must explicitly be marked 未核验');
  assert.strictEqual(c1.provenanceStatus, 'unverified_local', 'Unverified local file must not claim authorization');

  // 3. IndexedDB reload recovery preserves sourceUrl / rightsHolder / license / author / provenanceStatus verbatim!
  const { T: T2 } = boot(sharedIdb);
  const restored = await T2.restoreLocalAssetsFromDb();
  assert.strictEqual(restored, 2, `IndexedDB reload must restore 2 audio records, got ${restored}`);
  const rep2 = T2.getLocalAssetAuditReport();
  const r2 = rep2.records.find(r => r.slot === 'rifle');
  const c2 = rep2.records.find(r => r.slot === 'click');
  assert.strictEqual(r2.sourceUrl, 'https://example.invalid/sc-fixture', 'Restored record must keep sourceUrl');
  assert.strictEqual(r2.rightsHolder, 'Test Fixture Rights', 'Restored record must keep rightsHolder');
  assert.strictEqual(r2.manifestAuthor, 'fixture_author', 'Restored record must keep manifestAuthor');
  assert.strictEqual(c2.sourceUrl, '未核验', 'Restored unverified record must keep 未核验');
  assert.strictEqual(c2.rightsHolder, '未核验', 'Restored unverified record must keep 未核验');

  console.log('LOCAL_342_NO_SYNTH_PROVENANCE_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
