#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const testsDir = __dirname;
const repoRoot = path.resolve(testsDir, '..');
const gamePath = path.join(repoRoot, 'src/game.js');

console.log('=== 1. Syntax check: node --check src/game.js ===');
execFileSync(process.execPath, ['--check', gamePath], { stdio: 'inherit' });
console.log('SYNTAX_CHECK=PASS');

console.log('=== 2. Running exported specialty & historical regression tests ===');
const localTests = fs.readdirSync(testsDir)
  .filter(f => /^test_local\d+.*\.js$/.test(f))
  .sort()
  .reverse();

let passed = 0;
for (const f of localTests) {
  process.stdout.write(`RUN tests/${f} -> `);
  const out = execFileSync(process.execPath, [path.join(testsDir, f)], { encoding: 'utf8', cwd: repoRoot });
  process.stdout.write(out.trim() + '\n');
  passed++;
}
for (let i = 1; i <= 3; i++) {
  process.stdout.write(`RUN tests/test_0703f67_edge.js (#${i}) -> `);
  const out = execFileSync(process.execPath, [path.join(testsDir, 'test_0703f67_edge.js')], { encoding: 'utf8', cwd: repoRoot });
  process.stdout.write(out.trim() + '\n');
  passed++;
}

console.log('=== 3. Boot & playable state smoke test (Node vm) ===');
let js = fs.readFileSync(gamePath, 'utf8').replace(
  /\}\)\(\);\s*$/,
  '  globalThis.__BOOT__ = { G, SFX, initMatch, updateSimulation, getLocalAssetAuditReport }; })();'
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
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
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
  createElement: (t) => makeEl(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 1000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: class {},
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const B = sandbox.__BOOT__;
B.G.race = 'terran'; B.G.scenario = 'practice'; B.initMatch('standard');
B.updateSimulation(1 / 30, 1 / 30);
const rep = B.getLocalAssetAuditReport();
assert.strictEqual(B.SFX.allowSynthFallback, false);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);
const myEnts = B.G.entities.filter(e => e.team === 0);
const myBldgs = myEnts.filter(e => e.type === 'building' || (e.def && e.def.isBuilding));
const myUnits = myEnts.filter(e => !myBldgs.includes(e));
assert(myUnits.length >= 4 && myBldgs.length >= 1);
console.log(`BOOT_SMOKE=PASS (version=${rep.version}, playerUnits=${myUnits.length}, playerBldgs=${myBldgs.length}, minerals=${B.G.minerals}, gas=${B.G.gas}, allowSynthFallback=${B.SFX.allowSynthFallback})`);
console.log(`ALL_EXPORTED_TESTS_PASS=${passed}`);
