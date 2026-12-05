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
    G, ART_SHEET, LOCAL_SPRITE_PROVENANCE, TEAM_PLAYER, TEAM_ENEMY,
    initMatch, spawnEntity, updateSimulation, fireWeapon, dealDamage,
    renderGame, resolveUnitAnimationState, resolveDeathAnimationFrame,
    getEntityDeathClipDuration, getLocalAssetAuditReport
  };
})();`
);

const canvasCalls = [];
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
class MockImage {
  constructor(tag) { this.tag = tag; this.naturalWidth = 512; this.naturalHeight = 1088; this.src = `blob:fixture/${tag}.png`; }
}
const sandbox = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Promise,
  Uint8Array, Uint8ClampedArray, Float32Array, ArrayBuffer, Int32Array,
  performance: { now: () => 1000 }, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); } },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} }, Blob: class {}, Image: MockImage,
  Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; } resume() { return Promise.resolve(); } createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } createBiquadFilter() { return { frequency: { value: 1000 }, connect() {} }; } },
  document, navigator: { userAgent: 'node-vm' }, crypto: crypto.webcrypto,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox);
const T = sandbox.__TEST__;

T.G.race = 'terran'; T.G.scenario = 'practice'; T.initMatch('standard');

// Install explicit non-original test_fixture_non_original 4-state 17-row Marine sprite sheets with scale=1.5 & anchors + team-color masks
const mkImg = (n) => new MockImage(n);
T.ART_SHEET.marine = {
  idle:   { img: mkImg('m_idle'),   maskImg: mkImg('m_idle_mask'),   frames: 1, rows: 17, fw: 64, fh: 64, fps: 8,  scale: 1.5, offsetX: 4, offsetY: -6 },
  walk:   { img: mkImg('m_walk'),   maskImg: mkImg('m_walk_mask'),   frames: 8, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1.5, offsetX: 4, offsetY: -6 },
  attack: { img: mkImg('m_attack'), maskImg: mkImg('m_attack_mask'), frames: 6, rows: 17, fw: 64, fh: 64, fps: 12, scale: 1.5, offsetX: 4, offsetY: -6 },
  death:  { img: mkImg('m_death'),  maskImg: mkImg('m_death_mask'),  frames: 8, rows: 17, fw: 64, fh: 64, fps: 10, scale: 1.5, offsetX: 4, offsetY: -6 }
};
for (const st of ['idle', 'walk', 'attack', 'death']) {
  T.LOCAL_SPRITE_PROVENANCE['marine:' + st] = {
    slot: 'marine', kind: 'sprite', animState: st,
    isTestFixture: true, provenanceStatus: 'test_fixture_non_original'
  };
}

T.G.entities = [];
const marine = T.spawnEntity('marine', 400, 400, T.TEAM_PLAYER);
const enemy = T.spawnEntity('zergling', 460, 400, T.TEAM_ENEMY); // directly East
T.G.camX = 0; T.G.camY = 0;
T.G.selectedIds.add(marine.id);

// 1. IDLE state (1-frame sprite sheet, scale=1.5, offsetX=4, offsetY=-6):
//    - resolveUnitAnimationState must expose hasSpriteSheet=true, hasMask=true, and scaled drawX/drawY:
//      dw=96, dh=96, drawX = floor(-48 + 4) = -44, drawY = floor(-48 + -6) = -54
//    - Even when facing North (angle = -Math.PI/2), 1-frame idle sprite must NOT receive procedural dirOffY (-1.5) vertical snap!
marine.state = 'idle'; marine.movedThisTick = false; marine.angle = -Math.PI / 2; marine.renderAngle = -Math.PI / 2;
const uaIdle = T.resolveUnitAnimationState(marine);
assert.strictEqual(uaIdle.animState, 'idle');
assert.strictEqual(uaIdle.hasSpriteSheet, true, 'resolveUnitAnimationState must expose hasSpriteSheet=true for 1-frame idle sheet');
assert.strictEqual(uaIdle.hasMask, true, 'resolveUnitAnimationState must expose hasMask=true');
assert.strictEqual(uaIdle.dw, 96);
assert.strictEqual(uaIdle.drawX, -44, `Scaled anchor drawX must be -44 (got ${uaIdle.drawX})`);
assert.strictEqual(uaIdle.drawY, -54, `Scaled anchor drawY must be -54 (got ${uaIdle.drawY})`);
assert.strictEqual(uaIdle.rowIdx, 0, 'North must map to rowIdx=0');
assert.strictEqual(uaIdle.mirrored, false);

// Render idle facing North and confirm drawImage uses scaled drawX=-44, drawY=-54 AND NO dirOffY offset on translate
canvasCalls.length = 0;
T.renderGame();
const idleSpriteDraw = canvasCalls.find(c => c[0] === 'drawImage' && c[1] && c[1].tag === 'm_idle');
assert(idleSpriteDraw, 'renderGame must draw marine idle sprite');
assert.strictEqual(idleSpriteDraw[6], -44, `Idle drawImage dx must use scaled anchor -44 (got ${idleSpriteDraw[6]})`);
assert.strictEqual(idleSpriteDraw[7], -54, `Idle drawImage dy must use scaled anchor -54 (got ${idleSpriteDraw[7]})`);
// Verify translate right before m_idle draw has y = 400 - 4 = 396 (no procedural -1.5 dirOffY -> 394!)
const idleIdx = canvasCalls.indexOf(idleSpriteDraw);
const idleTrans = canvasCalls.slice(0, idleIdx).reverse().find(c => c[0] === 'translate');
assert.strictEqual(idleTrans[2], 396, `1-frame idle sprite must NOT get procedural dirOffY wobble (expected y=396, got ${idleTrans[2]})`);

// 2. WALK state facing West (angle = Math.PI): 17-row rowIdx=8, mirrored=true, frames advance at 12fps
marine.state = 'move'; marine.tx = 200; marine.ty = 400;
for (let i = 0; i < 6; i++) T.updateSimulation(1 / 24, 1 / 24); // 0.25s => frameIdx = floor(0.25 * 12) = 3
const uaWalk = T.resolveUnitAnimationState(marine);
assert.strictEqual(uaWalk.animState, 'walk');
assert.strictEqual(uaWalk.rowIdx, 8, `West walk must map to rowIdx=8 (got ${uaWalk.rowIdx})`);
assert.strictEqual(uaWalk.mirrored, true, 'West walk must be horizontally mirrored');
assert(uaWalk.frameIdx >= 2 && uaWalk.frameIdx <= 4, `Walk 12fps after 0.25s should be around frame 3 (got ${uaWalk.frameIdx})`);

// 3. ATTACK state facing East toward enemy: snaps angle=0 (rowIdx=8, mirrored=false), advances 6 frames at 12fps (0.5s), then returns to idle!
marine.state = 'idle'; marine.movedThisTick = false; marine.x = 400; marine.y = 400;
T.fireWeapon(marine, enemy);
const uaAtk0 = T.resolveUnitAnimationState(marine);
assert.strictEqual(uaAtk0.animState, 'attack');
assert.strictEqual(uaAtk0.rowIdx, 8);
assert.strictEqual(uaAtk0.mirrored, false);
assert.strictEqual(uaAtk0.frameIdx, 0);
T.updateSimulation(0.25, 0.25); // 0.25s at 12fps -> frame 3
const uaAtkMid = T.resolveUnitAnimationState(marine);
assert.strictEqual(uaAtkMid.animState, 'attack');
assert.strictEqual(uaAtkMid.frameIdx, 3, `Attack mid-clip frame must be 3 (got ${uaAtkMid.frameIdx})`);
// Move enemy out of range so Marine doesn't auto-fire a second shot; after clip finishes (>0.5s), returns cleanly to idle
enemy.x = 1400;
for (let i = 0; i < 10; i++) T.updateSimulation(0.1, 0.1);
const uaPostAtk = T.resolveUnitAnimationState(marine);
assert.strictEqual(uaPostAtk.animState, 'idle', `Marine must return to idle after attack clip ends (got ${uaPostAtk.animState})`);

// 4. DEATH state + mask + scaled anchor + clean removal after clip duration (8 frames / 10 fps = 0.8s)
marine.angle = Math.PI; marine.renderAngle = Math.PI; // West facing at death
T.dealDamage(enemy, marine, 9999);
assert.strictEqual(T.G.deathAnims.length, 1, 'Killing marine must spawn 1 deathAnim');
const da = T.G.deathAnims[0];
assert.strictEqual(da.maxT, 0.8, `Death clip duration must be 8/10=0.8s (got ${da.maxT})`);
const df0 = T.resolveDeathAnimationFrame(da);
assert.strictEqual(df0.hasSheet, true);
assert.strictEqual(df0.hasMask, true, 'resolveDeathAnimationFrame must expose hasMask=true');
assert.strictEqual(df0.rowIdx, 8, 'West death must map to rowIdx=8');
assert.strictEqual(df0.mirrored, true, 'West death must be horizontally mirrored');
assert.strictEqual(df0.drawX, -44, `Death scaled anchor drawX must be -44 (got ${df0.drawX})`);
assert.strictEqual(df0.drawY, -54, `Death scaled anchor drawY must be -54 (got ${df0.drawY})`);

// Advance 0.45s -> frame 4 of 8; renderGame must draw BOTH base death sheet and team-color mask
T.updateSimulation(0.45, 0.45);
assert.strictEqual(T.resolveDeathAnimationFrame(T.G.deathAnims[0]).frameIdx, 4);
canvasCalls.length = 0;
T.renderGame();
const deathDrawIdx = canvasCalls.findIndex(c => c[0] === 'drawImage' && c[1] && c[1].tag === 'm_death');
assert(deathDrawIdx >= 0, 'renderGame must draw marine death sprite sheet');
assert(canvasCalls[deathDrawIdx + 1] && canvasCalls[deathDrawIdx + 1][0] === 'drawImage', 'renderGame must composite team-color mask right after death sprite');

// Advance past 0.8s -> deathAnim cleanly removed, marine removed from G.entities & G.selectedIds
T.updateSimulation(0.5, 0.5);
assert.strictEqual(T.G.deathAnims.length, 0, 'Finished deathAnim must be removed after maxT');
assert(!T.G.entities.some(e => e.id === marine.id), 'Dead marine must be removed from G.entities');
assert(!T.G.selectedIds.has(marine.id), 'Dead marine must be removed from G.selectedIds');

// 5. Audit integrity: test fixtures NEVER count as verified original Blizzard sprites
const rep = T.getLocalAssetAuditReport();
assert.strictEqual(rep.version, 'local-354', `Expected version local-354, got ${rep.version}`);
assert.strictEqual(rep.verifiedOriginalSpriteRecords, 0);
assert.strictEqual(rep.originalBlizzardSpritesComplete, false);
assert.strictEqual(rep.hasTestFixtures, true);

console.log('LOCAL_353_MARINE_4STATE_RUNTIME_TEST=PASS');
