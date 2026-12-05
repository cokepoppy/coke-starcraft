'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const repoRoot = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const code = fs.readFileSync(path.join(repoRoot, 'src/game.js'), 'utf8');

// 1. Static initial HTML check for #original-audio-status (Codex local-364 review finding)
const statusMatch = html.match(/<div[^>]*id="original-audio-status"[^>]*>([\s\S]*?)<\/div>/i);
assert(statusMatch, 'index.html must contain #original-audio-status');
const statusHtml = statusMatch[1];
assert(!statusHtml.includes('占位提示音'), `Initial index.html #original-audio-status must NOT claim 占位提示音: ${statusHtml.trim()}`);
assert(statusHtml.includes('静音'), `Initial index.html #original-audio-status must explicitly state 静音: ${statusHtml.trim()}`);
assert(statusHtml.includes('0/63'), `Initial index.html #original-audio-status must reflect 0/63 slots: ${statusHtml.trim()}`);
assert(!statusHtml.includes('0/49'), `Initial index.html #original-audio-status must not have stale 0/49 count: ${statusHtml.trim()}`);
console.log('CHECK 1 PASS: index.html initial #original-audio-status honestly states silence & 0/63 slots');

// 2. Building animation & gameplay state linkage (test_fixture_non_original fixtures only)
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
    canvas: { width: 960, height: 640 },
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

function createHarness() {
  const elements = new Map();
  function makeEl(tag, id = '') {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      classList: makeClassList(id === 'overlay-screen' ? ['hidden'] : []),
      style: {}, dataset: {}, children: [], parentElement: null,
      textContent: '', innerHTML: '', value: '', disabled: false,
      width: 960, height: 640, clientWidth: 960, clientHeight: 640,
      get firstChild() { return this.children[0] || null; },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; },
      remove() { if (this.parentElement) this.parentElement.removeChild(this); },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      addEventListener() {},
      getContext() { return makeCtx2d(); },
      getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 640, right: 960, bottom: 640 }; }
    };
    if (id) elements.set(id, el);
    return el;
  }

  const document = {
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    activeElement: null,
    hidden: false,
    getElementById(id) {
      if (!elements.has(id)) makeEl(id.includes('canvas') ? 'canvas' : id.startsWith('btn-') ? 'button' : 'div', id);
      return elements.get(id);
    },
    createElement(tag) { return makeEl(tag); },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const storage = new Map();
  const windowObj = {
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1, document,
    performance: { now: () => 10000 },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); }
    },
    requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
    setTimeout() { return 1; }, clearTimeout() {},
    setInterval() { return 1; }, clearInterval() {},
    addEventListener() {}
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;

  const sandbox = {
    window: windowObj, document,
    navigator: { userAgent: 'node-vm-test' },
    performance: windowObj.performance, localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame, cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout: windowObj.setTimeout, clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval, clearInterval: windowObj.clearInterval,
    Image: function Image() {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: function Blob() {},
    console,
    Math, Date, JSON, Array, Object, Set, Map, Promise, Number, String, Boolean, RegExp, Error, TypeError,
    Uint8Array, Uint8ClampedArray, Float32Array, Int32Array,
    parseInt, parseFloat, isNaN, isFinite
  };

  vm.createContext(sandbox);
  const hooked = code.replace(
    /\}\)\(\);\s*$/,
    '  window.__SC_BLDG_API__ = { G, ART_SHEET, initMatch, spawnEntity, updateBuilding, updateFog, isBuildingPowered, resolveBuildingAnimationState, getLocalAssetAuditReport };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });
  return windowObj.__SC_BLDG_API__;
}

function makeFixtureBundle(key) {
  const mk = (frames, fps, rows = 17) => ({
    img: { width: frames * 48, height: rows * 48, naturalWidth: frames * 48, naturalHeight: rows * 48 },
    frames, rows, fw: 48, fh: 48, fps, scale: 1, offsetX: 0, offsetY: 0,
    sourceType: 'test_fixture_non_original',
    filename: `${key}_test_fixture_non_original.png`
  });
  return { idle: mk(4, 8, 1), attack: mk(6, 12, 17), death: mk(5, 10, 1) };
}

const api = createHarness();
const { G, ART_SHEET } = api;
G.scenario = 'practice';
G.race = 'protoss';
api.initMatch('standard');

ART_SHEET.cannon = makeFixtureBundle('cannon');
ART_SHEET.bunker = makeFixtureBundle('bunker');

// 2a. Unpowered Protoss Photon Cannon (far from any Pylon) freezes idle animation
const cannon = api.spawnEntity('cannon', 2200, 1800, 0);
assert.strictEqual(api.isBuildingPowered(cannon), false, 'Cannon far from Pylon must be unpowered');
G.time = 1.0;
const cF1 = api.resolveBuildingAnimationState(cannon).frameIdx;
G.time = 1.375;
const cF2 = api.resolveBuildingAnimationState(cannon).frameIdx;
assert.strictEqual(cF1, 0, 'Unpowered cannon idle frame must freeze at 0');
assert.strictEqual(cF2, 0, 'Unpowered cannon idle frame must not cycle with G.time');

// 2b. Building in Stasis freezes idle animation even when powered
api.spawnEntity('pylon', 2240, 1800, 0);
assert.strictEqual(api.isBuildingPowered(cannon), true, 'Cannon near Pylon must be powered');
cannon.stasisTimer = 5.0;
G.time = 1.0;
const sF1 = api.resolveBuildingAnimationState(cannon).frameIdx;
G.time = 1.375;
const sF2 = api.resolveBuildingAnimationState(cannon).frameIdx;
assert.strictEqual(sF1, 0, 'Stasis building idle frame must freeze at 0');
assert.strictEqual(sF2, 0, 'Stasis building idle frame must not cycle with G.time');
cannon.stasisTimer = 0;

// 2c. Building underConstruction freezes idle animation
const constructingCannon = api.spawnEntity('cannon', 2240, 1840, 0, true);
assert.strictEqual(constructingCannon.underConstruction, true);
G.time = 1.375;
assert.strictEqual(api.resolveBuildingAnimationState(constructingCannon).frameIdx, 0, 'Under-construction building must freeze idle frame at 0');
console.log('CHECK 2 PASS: Unpowered / Stasis / under-construction buildings freeze idle animation');

// 3. Terran Bunker firing at an enemy aims angle/renderAngle toward target for directional attack sheet
const bunker = api.spawnEntity('bunker', 1200, 1200, 0);
const marine = api.spawnEntity('marine', 1200, 1200, 0);
bunker.cargo = [marine];
bunker.cd = 0;
bunker.angle = 0; bunker.renderAngle = 0;
const enemyWest = api.spawnEntity('zergling', 1100, 1200, 1); // due West (Math.PI)
api.updateFog();
api.updateBuilding(bunker, 0.05);
assert.strictEqual(bunker.attackAnimActive, true, 'Loaded Bunker must trigger attack animation when firing');
assert(Math.abs(Math.abs(bunker.renderAngle) - Math.PI) < 0.05, `Bunker must orient renderAngle toward west target (~PI), got ${bunker.renderAngle}`);
const bState = api.resolveBuildingAnimationState(bunker);
assert.strictEqual(bState.animState, 'attack', 'Bunker must enter attack animState');
assert.strictEqual(bState.mirrored, true, 'West-facing 17-row Bunker attack sheet must mirror');
console.log('CHECK 3 PASS: Bunker firing aims directional attack sheet toward target');

const audit = api.getLocalAssetAuditReport();
assert.strictEqual(audit.verifiedOriginalSpriteRecords, 0);
assert.strictEqual(audit.originalBlizzardSpritesComplete, false);
console.log('LOCAL_365_HTML_COPY_AND_BUILDING_ANIM_TEST=PASS (test_fixture_non_original; real Chrome UNVERIFIED)');
