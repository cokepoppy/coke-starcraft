const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let js = fs.readFileSync(require('path').resolve(__dirname, '../src/game.js'), 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, SFX, ART_SHEET, spawnEntity, initMatch, dealDamage,
    importLocalAssetBatch, getLocalAssetAuditReport,
    renderAssetAuditPanel, renderAssetsModal, renderSpriteAssetList,
    resolveDeathAnimationFrame: (typeof resolveDeathAnimationFrame === 'function') ? resolveDeathAnimationFrame : null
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
class MockImage { constructor() { this.naturalWidth = 640; this.naturalHeight = 1088; } set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } }
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: (f) => 'blob:mock/' + (f.name || 'x'), revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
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
  document, navigator: { userAgent: 'node-vm' }, crypto: require('crypto').webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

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
  // 1. Issue A + Issue B: import unverified & user-declared local files containing XSS payloads
  const xss = '<img src=x onerror=alert(1)>';
  const manifestJson = JSON.stringify({
    name: `pack_${xss}`,
    sourceUrl: `https://example.invalid/${xss}`,
    rightsHolder: `Holder ${xss}`,
    license: `LIC-${xss}`,
    author: `Auth ${xss}`,
    audio: { slots: { rifle: `tmafir_${xss}.wav` } }
  });
  await T.importLocalAssetBatch([
    makeMockFile('xss/manifest.json', manifestJson, true),
    makeMockFile(`xss/tmafir_${xss}.wav`, 'FIXTURE_RIFLE'),
    makeMockFile(`xss/mousedown_${xss}.wav`, 'FIXTURE_CLICK')
  ]);

  const rep = T.getLocalAssetAuditReport();
  assert.strictEqual(rep.verifiedOriginalAudioRecords, 0, `Unverified/user-declared local imports MUST NEVER increment verifiedOriginalAudioRecords (got ${rep.verifiedOriginalAudioRecords})`);
  assert.strictEqual(rep.candidateLocalOriginalAudioRecords, 2, `Expected 2 candidateLocalOriginalAudioRecords, got ${rep.candidateLocalOriginalAudioRecords}`);
  assert.strictEqual(rep.version, 'local-351', `Audit version must be local-351, got ${rep.version}`);

  // 2. Issue B: renderAssetAuditPanel & renderAssetsModal MUST escape all HTML injection payloads!
  T.renderAssetAuditPanel();
  T.renderAssetsModal();
  const auditHtml = document.getElementById('assets-audit-list').innerHTML;
  const modalHtml = document.getElementById('assets-slot-list').innerHTML;
  assert(!auditHtml.includes('<img'), `XSS injection in assets-audit-list: found raw <img tag in ${auditHtml}`);
  assert(!/<[^>]+onerror=/i.test(auditHtml), `XSS injection in assets-audit-list: found raw onerror handler`);
  assert(auditHtml.includes('&lt;img'), 'Escaped &lt;img must be present in audit list');
  assert(!modalHtml.includes('<img'), `XSS injection in assets-slot-list: found raw <img tag`);

  // 3. Death animation sprite-sheet duration, 17-row direction mirroring & anchor verification (explicitly non-original test fixture)
  T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
  T.ART_SHEET.marine = {
    death: { img: new MockImage(), fw: 64, fh: 64, frames: 10, rows: 17, fps: 10, scale: 1.25, offsetX: 4, offsetY: -6, isTestFixture: true }
  };
  const m = T.spawnEntity('marine', 400, 400, 0);
  m.angle = Math.PI; m.renderAngle = Math.PI; // facing WEST
  m.hp = 5;
  T.dealDamage(null, m, 50, 0);
  const da = T.G.deathAnims[T.G.deathAnims.length - 1];
  assert(da && da.type === 'marine', 'Killing marine must spawn deathAnim');
  assert(Math.abs(da.maxT - 1.0) < 1e-6, `10-frame@10fps death sheet must set maxT=1.0 (not truncated 0.56), got ${da.maxT}`);
  assert(typeof T.resolveDeathAnimationFrame === 'function', 'resolveDeathAnimationFrame helper must exist');
  da.t = 0.55;
  const df = T.resolveDeathAnimationFrame(da);
  assert.strictEqual(df.hasSheet, true);
  assert.strictEqual(df.frameIdx, 5, `At t=0.55s@10fps, frameIdx must be 5, got ${df.frameIdx}`);
  assert.strictEqual(df.rowIdx, 8, `West-facing 17-row death sheet must use rowIdx=8, got ${df.rowIdx}`);
  assert.strictEqual(df.mirrored, true, 'West-facing 17-row death sheet must mirror horizontally');
  assert.strictEqual(df.dw, 80, '64 * 1.25 scale must yield dw=80');
  assert.strictEqual(df.drawX, Math.floor(-80 / 2 + 4), 'Anchor offsetX must apply cleanly');
  assert.strictEqual(df.drawY, Math.floor(-80 / 2 - 6), 'Anchor offsetY must apply cleanly');

  console.log('LOCAL_343_AUDIT_XSS_DEATH_TEST=PASS');
})().catch(err => { console.error(err); process.exit(1); });
