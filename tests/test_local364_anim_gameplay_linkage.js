'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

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
    innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
    document,
    performance: { now: () => 10000 },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); }
    },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {},
    addEventListener() {}
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;

  const sandbox = {
    window: windowObj, document,
    navigator: { userAgent: 'node-vm-test' },
    performance: windowObj.performance,
    localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame,
    cancelAnimationFrame: windowObj.cancelAnimationFrame,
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
    '  window.__SC_ANIM_API__ = { G, ART_SHEET, initMatch, spawnEntity, fireWeapon, updateSimulation, resolveUnitAnimationState, resolveDeathAnimationFrame, getCommandsForSelection, getLocalAssetAuditReport };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });
  const api = windowObj.__SC_ANIM_API__;
  assert(api, 'Failed to attach __SC_ANIM_API__');
  return api;
}

function makeFixtureBundle(unitKey) {
  const mk = (frames, fps) => ({
    img: { width: frames * 32, height: 17 * 32, naturalWidth: frames * 32, naturalHeight: 17 * 32 },
    frames, rows: 17, fw: 32, fh: 32, fps, scale: 1, offsetX: 0, offsetY: 0,
    sourceType: 'test_fixture_non_original',
    filename: `${unitKey}_test_fixture_non_original.png`
  });
  return { idle: mk(4, 8), walk: mk(8, 12), attack: mk(6, 12), death: mk(5, 10) };
}

const api = createHarness();
const { G, ART_SHEET } = api;
G.scenario = 'practice';
G.race = 'terran';
api.initMatch('standard');

// Install explicitly labeled non-original test fixtures (NEVER original Blizzard .grp)
ART_SHEET.marine = makeFixtureBundle('marine');
ART_SHEET.hydralisk = makeFixtureBundle('hydralisk');
ART_SHEET.scourge = makeFixtureBundle('scourge');

// 1. Disruption Web disables ground unit attacks BEFORE triggering attack animation or muzzle flash
const marine = api.spawnEntity('marine', 500, 500, 0);
const enemy = api.spawnEntity('zergling', 560, 500, 1);
G.dwebs.push({ x: 500, y: 500, r: 95, life: 5 });
const particlesBeforeWeb = G.particles.length;
api.fireWeapon(marine, enemy);
assert.strictEqual(!!marine.attackAnimActive, false, 'Unit inside Disruption Web must NOT start attackAnimActive');
assert.strictEqual(marine.recoil, 0, 'Unit inside Disruption Web must NOT set recoil');
assert.strictEqual(G.particles.length, particlesBeforeWeb, 'Unit inside Disruption Web must NOT emit muzzle flash particles');
const webState = api.resolveUnitAnimationState(marine);
assert.strictEqual(webState.animState, 'idle', `Unit inside Disruption Web must stay idle, got ${webState.animState}`);
G.dwebs = [];
console.log('CHECK 1 PASS: Disruption Web blocks attack animation & muzzle flash');

// 2. Hard-CC (Stasis Field & Lockdown) freezes walk/attack/idle animation progression
const frozenMarine = api.spawnEntity('marine', 700, 500, 0);
frozenMarine.state = 'move';
frozenMarine.tx = 900; frozenMarine.ty = 500;
frozenMarine.attackAnimActive = true;
frozenMarine.attackAnimTime = 0.25;
frozenMarine.recoil = 0.7;
frozenMarine.stasisTimer = 6.0;

const stBefore = api.resolveUnitAnimationState(frozenMarine);
assert.strictEqual(stBefore.moving, false, 'Stasis unit must NOT be moving');
assert.strictEqual(stBefore.stride, 0, 'Stasis unit must have stride=0');
const atkTimeBefore = frozenMarine.attackAnimTime;
const recoilBefore = frozenMarine.recoil;
api.updateSimulation(0.1, 0.1);
assert.strictEqual(frozenMarine.attackAnimTime, atkTimeBefore, 'Stasis must freeze attackAnimTime');
assert.strictEqual(frozenMarine.recoil, recoilBefore, 'Stasis must freeze recoil');

// Also verify frozen idle frame does NOT advance with G.time under Lockdown
const lockedMarine = api.spawnEntity('marine', 760, 500, 0);
lockedMarine.state = 'idle';
lockedMarine.lockdownTimer = 5.0;
G.time = 1.0;
const lockF1 = api.resolveUnitAnimationState(lockedMarine).frameIdx;
G.time = 1.375;
const lockF2 = api.resolveUnitAnimationState(lockedMarine).frameIdx;
assert.strictEqual(lockF1, lockF2, `Lockdown must freeze idle frame cycling (${lockF1} vs ${lockF2})`);
console.log('CHECK 2 PASS: Stasis Field & Lockdown freeze walk/attack/idle animation');

// 3. Burrow toggle clears active attack animation / recoil / movedThisTick
const hydra = api.spawnEntity('hydralisk', 820, 500, 0);
hydra.attackAnimActive = true;
hydra.attackAnimTime = 0.2;
hydra.recoil = 0.9;
hydra.movedThisTick = true;
G.selectedIds = new Set([hydra.id]);
const cmds = api.getCommandsForSelection([hydra]).filter(Boolean);
const burrowCmd = cmds.find(c => c.key === 'KeyU');
assert(burrowCmd && typeof burrowCmd.fn === 'function', 'Hydralisk must expose Burrow (U) command');
burrowCmd.fn();
assert.strictEqual(hydra.burrowed, true, 'Hydralisk must enter burrowed state');
assert.strictEqual(hydra.attackAnimActive, false, 'Burrowing must clear attackAnimActive');
assert.strictEqual(hydra.attackAnimTime, 0, 'Burrowing must reset attackAnimTime');
assert.strictEqual(hydra.recoil, 0, 'Burrowing must clear recoil');
assert.strictEqual(hydra.movedThisTick, false, 'Burrowing must clear movedThisTick');
console.log('CHECK 3 PASS: Burrow toggle clears stale attack/walk animation state');

// 4. Suicide unit (Scourge) detonation spawns G.deathAnims and resolves death sprite frame
const scourge = api.spawnEntity('scourge', 900, 500, 0);
const airEnemy = api.spawnEntity('wraith', 910, 500, 1);
const deathCountBefore = G.deathAnims.length;
api.fireWeapon(scourge, airEnemy);
assert.strictEqual(scourge.hp, 0, 'Scourge must self-detonate (hp=0)');
assert.strictEqual(G.deathAnims.length, deathCountBefore + 1, 'Scourge self-detonation must push a G.deathAnims entry');
const da = G.deathAnims[G.deathAnims.length - 1];
assert.strictEqual(da.type, 'scourge', 'Death anim type must be scourge');
da.t = 0.25;
const dFrame = api.resolveDeathAnimationFrame(da);
assert.strictEqual(dFrame.hasSheet, true, 'Scourge death anim must resolve test_fixture_non_original death sheet');
assert.strictEqual(dFrame.frameIdx, 2, `Expected death frameIdx=2 at t=0.25s @10fps, got ${dFrame.frameIdx}`);
console.log('CHECK 4 PASS: Suicide unit (Scourge) spawns death anim & resolves death sprite frames');

// 5. Audit honesty: test_fixture_non_original must NEVER count as original Blizzard sprites
const audit = api.getLocalAssetAuditReport();
assert.strictEqual(audit.verifiedOriginalSpriteRecords, 0);
assert.strictEqual(audit.originalBlizzardSpritesComplete, false);
console.log('LOCAL_364_ANIM_GAMEPLAY_LINKAGE_TEST=PASS (test_fixture_non_original; real Chrome UNVERIFIED)');
