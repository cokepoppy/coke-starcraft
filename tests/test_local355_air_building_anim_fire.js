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
    resolveBuildingAnimationState: (typeof resolveBuildingAnimationState === 'function') ? resolveBuildingAnimationState : null,
    getLocalAssetAuditReport
  };
})();`
);

const canvasCalls = [];
let oscCount = 0;
let bufferSourcePlays = 0;
function makeCtx() {
  return {
    save() { canvasCalls.push(['save']); },
    restore() { canvasCalls.push(['restore']); },
    translate(x, y) { canvasCalls.push(['translate', x, y]); },
    rotate(a) { canvasCalls.push(['rotate', a]); },
    scale(x, y) { canvasCalls.push(['scale', x, y]); },
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clearRect() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 20 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}), setLineDash() {}, clip() {}, rect() {},
    drawImage(...args) { canvasCalls.push(['drawImage', ...args]); },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray((w || 4) * (h || 4) * 4) }),
    putImageData() {}
  };
}
const elCache = new Map();
function makeEl(tag = 'div', id = '') {
  const ctx2d = id === 'game-canvas' ? makeCtx() : {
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

function installFixture4State(key, ox = 2, oy = -4) {
  const mk = (s) => new MockImage(`${key}_${s}`);
  T.ART_SHEET[key] = {
    idle:   { img: mk('idle'),   maskImg: mk('idle_m'),   frames: 1, rows: 17, fw: 64, fh: 64, fps: 8,  scale: 1, offsetX: ox, offsetY: oy },
    walk:   { img: mk('walk'),   maskImg: mk('walk_m'),   frames: 8, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: ox, offsetY: oy },
    attack: { img: mk('attack'), maskImg: mk('attack_m'), frames: 6, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1, offsetX: ox, offsetY: oy },
    death:  { img: mk('death'),  maskImg: mk('death_m'),  frames: 8, rows: 17, fw: 64, fh: 64, fps: 10, scale: 1, offsetX: ox, offsetY: oy }
  };
  for (const st of ['idle', 'walk', 'attack', 'death']) {
    T.LOCAL_SPRITE_PROVENANCE[`${key}:${st}`] = {
      slot: key, kind: 'sprite', animState: st,
      isTestFixture: true, provenanceStatus: 'test_fixture_non_original'
    };
  }
}

installFixture4State('wraith', 2, -4);
installFixture4State('turret', 3, -5);

// === PART 1: Air Unit (Wraith) 4-State Runtime Animation & Ground/Air Weapon SFX Linkage ===
T.G.entities = []; T.G.deathAnims = [];
const wraith = T.spawnEntity('wraith', 400, 400, T.TEAM_PLAYER);
const groundFoe = T.spawnEntity('marine', 480, 400, T.TEAM_ENEMY);
const airFoe = T.spawnEntity('mutalisk', 320, 400, T.TEAM_ENEMY);

// Empty weapon slots -> firing produces 0 synth oscillators
oscCount = 0; bufferSourcePlays = 0;
T.fireWeapon(wraith, groundFoe);
assert.strictEqual(oscCount, 0, 'Empty laser slot must stay silent (0 synth oscillators)');
assert.strictEqual(T.resolveUnitAnimationState(wraith).animState, 'attack');
assert.strictEqual(T.resolveUnitAnimationState(wraith).mirrored, false, 'East shot must not be mirrored');

// Import test fixture buffers for laser & missile -> firing triggers exact custom slots
const dummyBuf = { duration: 0.2 };
T.SFX.customBuffers.laser = dummyBuf; T.SFX.customPools.laser = [dummyBuf];
T.SFX.customBuffers.missile = dummyBuf; T.SFX.customPools.missile = [dummyBuf];

T.SFX.lastEvent = null;
T.fireWeapon(wraith, groundFoe);
assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === 'laser' && T.SFX.lastEvent.source === 'local_custom', 'Wraith vs ground must trigger laser SFX');

T.SFX.lastEvent = null;
T.fireWeapon(wraith, airFoe); // West air target
assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === 'missile' && T.SFX.lastEvent.source === 'local_custom', 'Wraith vs air must trigger missile SFX');
assert.strictEqual(T.resolveUnitAnimationState(wraith).mirrored, true, 'Wraith shooting West must mirror');

// Wraith death + mask + cleanup
T.dealDamage(airFoe, wraith, 9999);
assert.strictEqual(T.G.deathAnims.length, 1);
assert.strictEqual(T.resolveDeathAnimationFrame(T.G.deathAnims[0]).hasMask, true);
T.updateSimulation(1.0, 1.0);
assert.strictEqual(T.G.deathAnims.length, 0);

// === PART 2: Defensive Building (Missile Turret) Direction, Full Attack Clip, Team-Color Mask & Death Animation ===
assert.strictEqual(typeof T.resolveBuildingAnimationState, 'function', 'resolveBuildingAnimationState must exist');

T.G.entities = []; T.G.deathAnims = [];
const turret = T.spawnEntity('turret', 400, 400, T.TEAM_PLAYER);
turret.underConstruction = false; turret.hp = turret.maxHp;
const airTargetW = T.spawnEntity('mutalisk', 300, 400, T.TEAM_ENEMY); // West

T.SFX.lastEvent = null;
T.fireWeapon(turret, airTargetW);
assert(T.SFX.lastEvent && T.SFX.lastEvent.kind === 'missile' && T.SFX.lastEvent.source === 'local_custom', 'Turret firing must trigger missile SFX');

// Advance 0.30s -> recoil has decayed below 0.08, BUT 6-frame/12fps (0.5s) attack clip MUST STILL BE PLAYING at frame 3!
airTargetW.x = 1500; // move out of range so it doesn't auto-fire again
T.updateSimulation(0.30, 0.30);
const baMid = T.resolveBuildingAnimationState(turret);
assert.strictEqual(baMid.animState, 'attack', `Turret attack clip (0.5s) must stay in attack at 0.30s even after recoil decays (got ${baMid.animState})`);
assert.strictEqual(baMid.frameIdx, 3, `Turret attack frame at 0.30s/12fps must be 3 (got ${baMid.frameIdx})`);
assert.strictEqual(baMid.rowIdx, 8, `Turret facing West must map to rowIdx=8 (got ${baMid.rowIdx})`);
assert.strictEqual(baMid.mirrored, true, 'Turret facing West must be horizontally mirrored');
assert.strictEqual(baMid.hasMask, true, 'Turret must expose team-color mask');

// Render turret and confirm BOTH base turret_attack sprite AND team-color mask are drawn
canvasCalls.length = 0;
T.renderGame();
const tDrawIdx = canvasCalls.findIndex(c => c[0] === 'drawImage' && c[1] && c[1].tag === 'turret_attack');
assert(tDrawIdx >= 0, 'renderGame must draw turret attack sprite sheet');
assert(canvasCalls[tDrawIdx + 1] && canvasCalls[tDrawIdx + 1][0] === 'drawImage', 'renderGame must composite team-color mask right after turret sprite');

// Destroying turret with loaded death sprite sheet MUST spawn G.deathAnims and clean up after maxT!
T.dealDamage(airTargetW, turret, 9999);
assert.strictEqual(T.G.deathAnims.length, 1, 'Destroyed building with loaded death sprite sheet must spawn deathAnim');
const tdf = T.resolveDeathAnimationFrame(T.G.deathAnims[0]);
assert.strictEqual(tdf.hasSheet, true);
assert.strictEqual(tdf.hasMask, true);
assert.strictEqual(tdf.rowIdx, 8);
assert.strictEqual(tdf.mirrored, true);
T.updateSimulation(1.0, 1.0);
assert.strictEqual(T.G.deathAnims.length, 0, 'Finished building deathAnim must clean up after maxT');

// Audit stays strictly honest
const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-355', `Expected version local-355, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalAudioRecords, 0);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);

console.log('LOCAL_355_AIR_BUILDING_ANIM_FIRE_TEST=PASS');
