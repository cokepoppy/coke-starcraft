const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');

const gamePath = fs.existsSync(path.resolve(__dirname, '../src/game.js'))
  ? path.resolve(__dirname, '../src/game.js')
  : path.resolve(__dirname, 'repo_work/src/game.js');

let js = fs.readFileSync(gamePath, 'utf8');
js = js.replace(
  /\}\)\(\);\s*$/,
  `  globalThis.__TEST__ = {
    G, SFX, ART_SHEET, LOCAL_SPRITE_PROVENANCE, TEAM_PLAYER, TEAM_ENEMY,
    initMatch, spawnEntity, updateSimulation, fireWeapon, dealDamage,
    renderGame, resolveUnitAnimationState, resolveDeathAnimationFrame,
    matchOriginalAudioSlot, classifyAudioSlotCategory, getLocalAssetAuditReport
  };
})();`
);

let oscCount = 0;
let bufferSourcePlays = 0;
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
class MockImage { constructor(tag) { this.tag = tag; this.naturalWidth = 512; this.naturalHeight = 1088; this.src = `blob:fixture/${tag}.png`; } }
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 5000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; }
    resume() { return Promise.resolve(); }
    createOscillator() { oscCount++; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
    createBufferSource() { return { connect() {}, start() { bufferSourcePlays++; }, stop() {} }; }
    createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; }
  },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');
T.SFX.unlock();

// === PART A: BGM, Weapon/Ability & UI/Command SFX Slot Mapping + Strict Silence When Missing ===
assert.strictEqual(T.SFX.allowSynthFallback, false, 'Synth fallback must remain disabled by default');

// 1. Slot matching & category classification for UI/command/ability SFX (non-original test fixture filenames)
const expectedSlots = [
  ['ui_error.wav', 'error', 'ui_sfx'],
  ['tbuerr00.wav', 'error', 'ui_sfx'],
  ['ui_order.wav', 'order', 'ui_sfx'],
  ['ui_alert.wav', 'alert', 'ui_sfx'],
  ['tadrdy00.wav', 'ready', 'ui_sfx'],
  ['tmiscn00.wav', 'scan', 'weapon_sfx'],
  ['twrclo00.wav', 'cloak', 'weapon_sfx'],
  ['tmdhea00.wav', 'heal', 'weapon_sfx'],
  ['terran_theme.mp3', 'bgm_terran', 'bgm'],
  ['protoss_theme.mp3', 'bgm_protoss', 'bgm'],
  ['zerg_theme.mp3', 'bgm_zerg', 'bgm'],
  // Community/unit voices MUST NEVER cross-slot into UI/weapon SFX
  ['voice_marine_error.mp3', 'voice_marine_what', 'unit_voice'],
  ['voice_medic_heal.mp3', 'voice_medic', 'unit_voice']
];
for (const [fn, slot, cat] of expectedSlots) {
  const gotSlot = T.matchOriginalAudioSlot(fn);
  assert.strictEqual(gotSlot, slot, `matchOriginalAudioSlot(${fn}) expected '${slot}', got '${gotSlot}'`);
  assert.strictEqual(T.classifyAudioSlotCategory(gotSlot), cat, `classifyAudioSlotCategory(${gotSlot}) expected '${cat}'`);
}

// 2. When slots are empty, calling SFX.error/alert/order/scan/cloak/heal produces ZERO synth oscillators & ZERO buffer plays
oscCount = 0; bufferSourcePlays = 0;
T.SFX.error(); T.SFX.alert(); T.SFX.order(); T.SFX.scan(); T.SFX.cloak(); T.SFX.heal();
assert.strictEqual(oscCount, 0, 'Empty UI/ability slots must NOT play synth oscillators');
assert.strictEqual(bufferSourcePlays, 0, 'Empty UI/ability slots must NOT play unimported buffers');

// 3. When explicit non-original test fixture buffers are loaded into those slots, each event routes to its imported slot!
const dummyBuf = { duration: 0.25 };
for (const slot of ['error', 'alert', 'order', 'scan', 'cloak', 'heal']) {
  T.SFX.customBuffers[slot] = dummyBuf;
  T.SFX.customPools[slot] = [dummyBuf];
}
bufferSourcePlays = 0;
T.SFX.error(); T.SFX.alert(); T.SFX.order(); T.SFX.scan(); T.SFX.cloak(); T.SFX.heal();
assert.strictEqual(bufferSourcePlays, 6, `All 6 imported UI/ability SFX slots must route through playCustom (got ${bufferSourcePlays})`);

// === PART B: Multi-Race 4-State Runtime Animation (Zealot, Zergling, Siege Tank / tank_siege, Dragoon, Hydralisk) ===
function installFixture4State(unitKey, scale = 1.0, ox = 2, oy = -4) {
  const mk = (s) => new MockImage(`${unitKey}_${s}`);
  T.ART_SHEET[unitKey] = {
    idle:   { img: mk('idle'),   maskImg: mk('idle_m'),   frames: 1, rows: 17, fw: 64, fh: 64, fps: 8,  scale, offsetX: ox, offsetY: oy },
    walk:   { img: mk('walk'),   maskImg: mk('walk_m'),   frames: 8, rows: 17, fw: 64, fh: 64, fps: 12, scale, offsetX: ox, offsetY: oy },
    attack: { img: mk('attack'), maskImg: mk('attack_m'), frames: 6, rows: 17, fw: 64, fh: 64, fps: 12, scale, offsetX: ox, offsetY: oy },
    death:  { img: mk('death'),  maskImg: mk('death_m'),  frames: 8, rows: 17, fw: 64, fh: 64, fps: 10, scale, offsetX: ox, offsetY: oy }
  };
  for (const st of ['idle', 'walk', 'attack', 'death']) {
    T.LOCAL_SPRITE_PROVENANCE[`${unitKey}:${st}`] = {
      slot: unitKey, kind: 'sprite', animState: st,
      isTestFixture: true, provenanceStatus: 'test_fixture_non_original'
    };
  }
}

for (const uType of ['zealot', 'zergling', 'dragoon', 'hydralisk', 'tank']) {
  installFixture4State(uType, 1.0, 2, -4);
  T.G.entities = []; T.G.deathAnims = [];
  const u = T.spawnEntity(uType, 400, 400, T.TEAM_PLAYER);
  const foe = T.spawnEntity('marine', 440, 400, T.TEAM_ENEMY);

  // Idle (1-frame, North)
  u.state = 'idle'; u.movedThisTick = false; u.angle = -Math.PI / 2; u.renderAngle = -Math.PI / 2;
  const uaIdle = T.resolveUnitAnimationState(u);
  assert.strictEqual(uaIdle.animState, 'idle');
  assert.strictEqual(uaIdle.hasSpriteSheet, true);
  assert.strictEqual(uaIdle.hasMask, true);
  assert.strictEqual(uaIdle.drawX, -30);
  assert.strictEqual(uaIdle.drawY, -36);

  // Walk West (rowIdx=8, mirrored=true)
  u.state = 'move'; u.tx = 200; u.ty = 400;
  for (let i = 0; i < 14; i++) T.updateSimulation(1 / 24, 1 / 24);
  const uaWalk = T.resolveUnitAnimationState(u);
  assert.strictEqual(uaWalk.animState, 'walk', `${uType} must enter walk state`);
  assert.strictEqual(uaWalk.rowIdx, 8, `${uType} West walk rowIdx=8`);
  assert.strictEqual(uaWalk.mirrored, true, `${uType} West walk mirrored=true`);

  // Attack East
  u.state = 'idle'; u.movedThisTick = false; u.x = 400; u.y = 400; foe.x = 440; foe.y = 400;
  T.fireWeapon(u, foe);
  const uaAtk = T.resolveUnitAnimationState(u);
  assert.strictEqual(uaAtk.animState, 'attack', `${uType} must enter attack state on fireWeapon`);
  assert.strictEqual(uaAtk.mirrored, false);

  // Siege Tank specific: sieged death falls back to ART_SHEET.tank.death cleanly when tank_siege has no separate sheet
  if (uType === 'tank') { u.sieged = true; }

  // Death + mask + cleanup
  u.angle = Math.PI; u.renderAngle = Math.PI;
  T.dealDamage(foe, u, 9999);
  assert.strictEqual(T.G.deathAnims.length, 1, `${uType} death must spawn 1 deathAnim`);
  const df = T.resolveDeathAnimationFrame(T.G.deathAnims[0]);
  assert.strictEqual(df.hasSheet, true, `${uType} death must resolve sprite sheet`);
  assert.strictEqual(df.hasMask, true, `${uType} death must expose team-color mask`);
  assert.strictEqual(df.rowIdx, 8);
  assert.strictEqual(df.mirrored, true);
  T.updateSimulation(1.0, 1.0);
  assert.strictEqual(T.G.deathAnims.length, 0, `${uType} deathAnim must clean up after maxT`);
}

// Audit report stays strictly honest
const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-359', `Expected version local-359, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);
assert.strictEqual(rep.originalBlizzardSpritesComplete, false);

console.log('LOCAL_354_AUDIO_ROUTING_MULTIRACE_ANIM_TEST=PASS');
