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
    contains(x) { return s.has(x); },
    toString() { return [...s].join(' '); }
  };
}

function makeCtx2d() {
  return {
    canvas: { width: 1280, height: 720 },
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
  const winListeners = {};
  const docListeners = {};
  let nowMs = 10000;
  let elementFromPointTarget = null;

  function makeEl(tag, id = '', classes = [], rect = { left: 0, top: 0, width: 0, height: 0 }) {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      className: classes.join(' '),
      classList: makeClassList(classes),
      style: {},
      dataset: {},
      children: [],
      parentElement: null,
      textContent: '',
      _innerHTML: '',
      value: '',
      disabled: false,
      title: '',
      width: rect.width || 1280,
      height: rect.height || 720,
      clientWidth: rect.width || 1280,
      clientHeight: rect.height || 720,
      _rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.left + rect.width, bottom: rect.top + rect.height },
      _listeners: {},
      get innerHTML() { return this._innerHTML; },
      set innerHTML(v) { this._innerHTML = String(v || ''); if (!v) this.children = []; },
      get firstChild() { return this.children[0] || null; },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentElement = null; return c; },
      remove() { if (this.parentElement) this.parentElement.removeChild(this); },
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k] ?? null; },
      addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
      dispatchEvent(ev) {
        const type = ev.type;
        (this._listeners[type] || []).forEach(fn => fn(ev));
      },
      click() {
        const ev = { type: 'click', target: this, preventDefault() {}, stopPropagation() {} };
        this.dispatchEvent(ev);
      },
      focus() { document.activeElement = this; },
      blur() { if (document.activeElement === this) document.activeElement = document.body; },
      setPointerCapture() {},
      releasePointerCapture() {},
      getContext() { return makeCtx2d(); },
      getBoundingClientRect() {
        const r = this._rect;
        return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.left + r.width, bottom: r.top + r.height };
      },
      setRect(left, top, width, height) {
        this._rect = { left, top, width, height, right: left + width, bottom: top + height };
        this.clientWidth = width;
        this.clientHeight = height;
      },
      closest(sel) {
        const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
        let cur = this;
        while (cur) {
          for (const p of parts) {
            if (p.startsWith('#') && cur.id === p.slice(1)) return cur;
            if (p.startsWith('.') && cur.classList && cur.classList.contains(p.slice(1))) return cur;
            if (p === '[role="button"]' && cur.getAttribute && cur.getAttribute('role') === 'button') return cur;
            if (/^[a-z]+$/i.test(p) && cur.tagName === p.toUpperCase()) return cur;
          }
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (id) elements.set(id, el);
    return el;
  }

  // Create realistic 1280x720 desktop layout geometry matching src/styles.css
  const canvas = makeEl('canvas', 'game-canvas', [], { left: 0, top: 0, width: 1280, height: 720 });
  const consoleShell = makeEl('div', 'console-shell', [], { left: 0, top: 542, width: 1280, height: 178 });
  const hudLeftWing = makeEl('div', 'hud-left-wing', [], { left: 0, top: 542, width: 166, height: 178 });
  const minimapFrame = makeEl('div', 'minimap-frame', [], { left: 12, top: 572, width: 142, height: 138 });
  const minimapCanvas = makeEl('canvas', 'minimap-canvas', [], { left: 14, top: 574, width: 138, height: 134 });
  const hudCenterBay = makeEl('div', 'hud-center-bay', [], { left: 166, top: 590, width: 896, height: 130 });
  const infoPanel = makeEl('div', 'info-panel', [], { left: 174, top: 600, width: 784, height: 112 });
  const portraitCol = makeEl('div', 'portrait-col', [], { left: 966, top: 600, width: 88, height: 112 });
  const btnScMenu = makeEl('button', 'btn-sc-menu', [], { left: 966, top: 600, width: 88, height: 18 });
  const portraitPanel = makeEl('div', 'portrait-panel', [], { left: 966, top: 622, width: 88, height: 90 });
  const portraitCanvas = makeEl('canvas', 'portrait-canvas', [], { left: 972, top: 624, width: 76, height: 76 });
  const hudRightWing = makeEl('div', 'hud-right-wing', [], { left: 1062, top: 542, width: 218, height: 178 });
  const cmdPanel = makeEl('div', 'cmd-panel', [], { left: 1074, top: 554, width: 196, height: 158 });
  const cgTabs = makeEl('div', 'cg-tabs', [], { left: 540, top: 568, width: 200, height: 20 });
  const cgTab1 = makeEl('button', 'cg-tab-1', ['cg-tab'], { left: 540, top: 568, width: 28, height: 20 });
  cgTab1.dataset.cg = '1';
  cgTabs.appendChild(cgTab1);

  consoleShell.appendChild(hudLeftWing);
  hudLeftWing.appendChild(minimapFrame);
  minimapFrame.appendChild(minimapCanvas);
  consoleShell.appendChild(hudCenterBay);
  hudCenterBay.appendChild(infoPanel);
  hudCenterBay.appendChild(portraitCol);
  portraitCol.appendChild(btnScMenu);
  portraitCol.appendChild(portraitPanel);
  portraitPanel.appendChild(portraitCanvas);
  consoleShell.appendChild(hudRightWing);
  hudRightWing.appendChild(cmdPanel);

  const topLeftBar = makeEl('div', 'top-left-bar', [], { left: 8, top: 6, width: 760, height: 24 });
  const topBar = makeEl('div', 'top-bar', [], { left: 930, top: 6, width: 338, height: 22 });
  const cmdTooltip = makeEl('div', 'cmd-tooltip', [], { left: 1005, top: 496, width: 265, height: 40 });
  const cgTooltip = makeEl('div', 'cg-tooltip', [], { left: 540, top: 490, width: 210, height: 70 });
  cgTooltip.style.display = 'none';
  const edgeDiag = makeEl('div', 'edge-diag', [], { left: 8, top: 34, width: 320, height: 20 });
  edgeDiag.style.display = 'none';
  const overlayScreen = makeEl('div', 'overlay-screen', ['hidden'], { left: 0, top: 0, width: 1280, height: 720 });
  const modalStart = makeEl('div', 'modal-start', ['sc-modal'], { left: 385, top: 100, width: 510, height: 500 });
  modalStart.style.display = 'none';
  const modalMenu = makeEl('div', 'modal-menu', ['sc-modal'], { left: 385, top: 120, width: 510, height: 420 });
  modalMenu.style.display = 'none';
  const modalEnd = makeEl('div', 'modal-end', ['sc-modal'], { left: 385, top: 140, width: 510, height: 340 });
  modalEnd.style.display = 'none';
  const btnMenuResume = makeEl('button', 'btn-menu-resume', ['primary-btn'], { left: 405, top: 200, width: 470, height: 36 });
  modalMenu.appendChild(btnMenuResume);
  overlayScreen.appendChild(modalStart);
  overlayScreen.appendChild(modalMenu);
  overlayScreen.appendChild(modalEnd);

  const document = {
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    activeElement: null,
    hidden: false,
    getElementById(id) {
      if (!elements.has(id)) {
        const tag = id.includes('canvas') ? 'canvas' : id.startsWith('btn-') ? 'button' : 'div';
        makeEl(tag, id);
      }
      return elements.get(id);
    },
    createElement(tag) { return makeEl(tag); },
    querySelectorAll(sel) {
      if (sel === '.cg-tab') return [cgTab1];
      return [];
    },
    addEventListener(ev, fn) { (docListeners[ev] ||= []).push(fn); },
    elementFromPoint() { return elementFromPointTarget; }
  };
  document.activeElement = document.body;

  const storage = new Map();
  const windowObj = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    document,
    performance: { now: () => nowMs },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); }
    },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    setTimeout(fn) { return 1; },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {},
    addEventListener(ev, fn) { (winListeners[ev] ||= []).push(fn); },
    getComputedStyle(el) {
      if (!el) return { display: 'none', visibility: 'hidden', opacity: '0' };
      let disp = el.style && el.style.display ? el.style.display : '';
      if (!disp) {
        if (el.id === 'cmd-tooltip') disp = el.classList.contains('visible') ? 'block' : 'none';
        else if (el.id === 'cg-tooltip' || el.id === 'edge-diag') disp = 'none';
        else if (el.id === 'top-bar') disp = 'flex';
        else if (el.classList && el.classList.contains('hidden')) disp = 'none';
        else disp = 'block';
      }
      return { display: disp, visibility: 'visible', opacity: '1' };
    }
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;

  const sandbox = {
    window: windowObj,
    document,
    navigator: { userAgent: 'node-vm-test' },
    performance: windowObj.performance,
    localStorage: windowObj.localStorage,
    requestAnimationFrame: windowObj.requestAnimationFrame,
    cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout: windowObj.setTimeout,
    clearTimeout: windowObj.clearTimeout,
    setInterval: windowObj.setInterval,
    clearInterval: windowObj.clearInterval,
    Image: function Image() { this.onload = null; this.onerror = null; },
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
    '  window.__SC_TEST_API__ = { G, SFX, initMatch, updateSimulation, getEdgeScrollCandidate, isPointerOverVisibleHudOverlay, EDGE_HUD_BLOCK_SELECTOR, openGameMenu, closeGameMenu, refreshHud, updatePointerScreenCoords };\n})();\n'
  );
  vm.runInContext(hooked, sandbox, { filename: 'src/game.js' });

  const api = windowObj.__SC_TEST_API__;
  assert(api, 'Failed to attach __SC_TEST_API__');

  function setNow(ms) { nowMs = ms; }
  function advanceNow(ms) { nowMs += ms; }
  function setHit(el) { elementFromPointTarget = el; }
  function fireWindowPointerMove(clientX, clientY, hitEl) {
    setHit(hitEl);
    const ev = { type: 'pointermove', clientX, clientY, isTrusted: false, buttons: 0 };
    (winListeners.pointermove || []).forEach(fn => fn(ev));
  }
  function stepFrames(n, dtSec = 0.04) {
    for (let i = 0; i < n; i++) {
      advanceNow(Math.round(dtSec * 1000));
      api.updateSimulation(dtSec, dtSec);
    }
  }

  return {
    api, elements, windowObj, document, winListeners,
    canvas, consoleShell, hudLeftWing, minimapFrame, minimapCanvas,
    hudCenterBay, infoPanel, portraitCol, btnScMenu, hudRightWing,
    cmdPanel, cgTabs, cgTab1, topLeftBar, topBar, cmdTooltip, cgTooltip,
    edgeDiag, overlayScreen, modalMenu, btnMenuResume,
    setNow, advanceNow, setHit, fireWindowPointerMove, stepFrames
  };
}

const h = createHarness();
const { api, canvas } = h;
const { G } = api;

// Start a playable match in Practice mode
G.scenario = 'practice';
G.race = 'terran';
G.viewW = 1280;
G.viewH = 720;
api.initMatch('standard');
assert.strictEqual(G.running, true, 'Match must enter running state');
assert.strictEqual(G.paused, false, 'Match must start unpaused');

// 1. Blank map edge pure hover (synthetic Node vm harness, buttons: 0)
const mapH = 542;
const edgeCases = [
  { name: 'L',  x: 4,    y: 260, ex: -1, ey: 0,  dwell: 0 },
  { name: 'R',  x: 1276, y: 260, ex: 1,  ey: 0,  dwell: 0 },
  { name: 'T',  x: 640,  y: 4,   ex: 0,  ey: -1, dwell: 0 },
  { name: 'B',  x: 640,  y: mapH - 4, ex: 0, ey: 1, dwell: 160 },
  { name: 'TL', x: 4,    y: 4,   ex: -1, ey: -1, dwell: 0 },
  { name: 'TR', x: 1276, y: 4,   ex: 1,  ey: -1, dwell: 0 },
  { name: 'BL', x: 4,    y: mapH - 4, ex: -1, ey: 1, dwell: 160 },
  { name: 'BR', x: 1276, y: mapH - 4, ex: 1,  ey: 1, dwell: 160 }
];
for (const c of edgeCases) {
  G.camX = 900; G.camY = 700;
  G.edgeScrollCandidate = ''; G.edgeScrollSince = 0; G.edgeScrollArmed = false;
  h.fireWindowPointerMove(c.x, c.y, canvas);
  if (c.dwell > 0) {
    // Before 140ms dwell, bottom / bottom-corners must NOT move
    h.stepFrames(1, 0.04);
    assert.strictEqual(G.camX, 900, `${c.name} must not jerk horizontally before bottom dwell`);
    assert.strictEqual(G.camY, 700, `${c.name} must not jerk vertically before bottom dwell`);
    h.advanceNow(c.dwell);
  }
  h.stepFrames(3, 0.04);
  const dx = G.camX - 900, dy = G.camY - 700;
  if (c.ex < 0) assert(dx < -10, `${c.name} expected camX decrease, got ${dx}`);
  else if (c.ex > 0) assert(dx > 10, `${c.name} expected camX increase, got ${dx}`);
  else assert.strictEqual(dx, 0, `${c.name} expected camX unchanged, got ${dx}`);
  if (c.ey < 0) assert(dy < -10, `${c.name} expected camY decrease, got ${dy}`);
  else if (c.ey > 0) assert(dy > 10, `${c.name} expected camY increase, got ${dy}`);
  else assert.strictEqual(dy, 0, `${c.name} expected camY unchanged, got ${dy}`);
}
console.log('CHECK 1 PASS: Blank map 8-dir synthetic hover (Node vm harness, NOT real Chrome)');

// 2. HUD / tooltip / minimap / top-bar / edge-diag / sc-modal hover lock
const lockCases = [
  { name: 'minimap-canvas', x: 40,   y: 620, hit: h.minimapCanvas },
  { name: 'minimap-frame',  x: 13,   y: 573, hit: h.minimapFrame },
  { name: 'info-panel',     x: 400,  y: 650, hit: h.infoPanel },
  { name: 'portrait-col',   x: 980,  y: 650, hit: h.portraitCol },
  { name: 'btn-sc-menu',    x: 990,  y: 608, hit: h.btnScMenu },
  { name: 'cmd-panel',      x: 1120, y: 600, hit: h.cmdPanel },
  { name: 'cg-tabs',        x: 552,  y: 575, hit: h.cgTab1 },
  { name: 'top-left-bar',   x: 120,  y: 12,  hit: h.topLeftBar },
  { name: 'top-bar-gap-passthrough', x: 1020, y: 12, hit: canvas }, // pointer-events: none gap inside #top-bar!
  { name: 'cmd-tooltip-passthrough', x: 1120, y: 534, hit: canvas, setup: () => h.cmdTooltip.classList.add('visible'), teardown: () => h.cmdTooltip.classList.remove('visible') },
  { name: 'cg-tooltip-passthrough',  x: 600,  y: 535, hit: canvas, setup: () => { h.cgTooltip.style.display = 'block'; }, teardown: () => { h.cgTooltip.style.display = 'none'; } },
  { name: 'edge-diag-passthrough',   x: 12,   y: 40,  hit: canvas, setup: () => { G.edgeDiagPinned = true; h.edgeDiag.style.display = 'block'; }, teardown: () => { G.edgeDiagPinned = false; h.edgeDiag.style.display = 'none'; } },
  { name: 'sc-modal-direct',         x: 12,   y: 200, hit: h.modalMenu }
];

for (const lc of lockCases) {
  if (lc.setup) lc.setup();
  G.camX = 900; G.camY = 700;
  G.edgeScrollCandidate = ''; G.edgeScrollSince = 0; G.edgeScrollArmed = false;
  h.fireWindowPointerMove(lc.x, lc.y, lc.hit);
  h.advanceNow(200);
  h.stepFrames(4, 0.04);
  if (lc.teardown) lc.teardown();
  assert.strictEqual(G.camX, 900, `HUD lock failed (camX drifted to ${G.camX}) on ${lc.name}`);
  assert.strictEqual(G.camY, 700, `HUD lock failed (camY drifted to ${G.camY}) on ${lc.name}`);
}
console.log('CHECK 2 PASS: All HUD / tooltip / minimap / top-bar / edge-diag / sc-modal hover lock');

// 3. Bottom Command Card button clickable (T SCV 50) with zero camera drift
const cc = G.entities.find(e => e.team === 0 && e.type === 'cc');
assert(cc, 'Expected player Command Center');
G.selectedIds = new Set([cc.id]);
G.minerals = 200;
api.refreshHud();
const scvBtn = h.cmdPanel.children.find(b => (b.getAttribute('aria-label') || '').includes('SCV') || b.children.some(c => (c.textContent || '').includes('SCV')));
assert(scvBtn, 'Expected SCV button rendered in #cmd-panel');
G.camX = 900; G.camY = 700;
scvBtn.dispatchEvent({ type: 'mouseenter' });
assert.strictEqual(h.cmdTooltip.classList.contains('visible'), true, 'Hovering SCV button must show #cmd-tooltip');
h.fireWindowPointerMove(1110, 580, scvBtn);
h.advanceNow(200);
h.stepFrames(2, 0.04);
assert.strictEqual(G.camX, 900, 'Hovering SCV button must not drift camX');
assert.strictEqual(G.camY, 700, 'Hovering SCV button must not drift camY');
const minBefore = G.minerals;
const qBefore = (cc.queue || []).length;
scvBtn.click();
assert.strictEqual(G.minerals, minBefore - 50, 'Clicking SCV button must deduct 50 minerals');
assert.strictEqual((cc.queue || []).length, qBefore + 1, 'Clicking SCV button must enqueue 1 SCV');
console.log('CHECK 3 PASS: Bottom cmd-btn (SCV 50) hover tooltip + click enqueue with zero camera drift');

// 4. Bottom MENU button (#btn-sc-menu) dismisses tooltips, clears armed edge/drag state, locks camera, and resumes cleanly
h.cmdTooltip.classList.add('visible');
h.cgTooltip.style.display = 'block';
G.edgeScrollCandidate = '-1,0';
G.edgeScrollSince = 9500;
G.edgeScrollArmed = true;
G.drag.active = true;
G.drag.panning = true;
G.miniDragging = true;

h.btnScMenu.click();
assert.strictEqual(G.paused, true, 'Clicking #btn-sc-menu must pause game');
assert.strictEqual(h.modalMenu.style.display, 'block', 'Clicking #btn-sc-menu must show #modal-menu');
assert.strictEqual(h.cmdTooltip.classList.contains('visible'), false, 'openGameMenu must dismiss #cmd-tooltip');
assert.strictEqual(h.cgTooltip.style.display, 'none', 'openGameMenu must dismiss #cg-tooltip');
assert.strictEqual(G.edgeScrollCandidate, '', 'openGameMenu must clear edgeScrollCandidate');
assert.strictEqual(G.edgeScrollArmed, false, 'openGameMenu must clear edgeScrollArmed');
assert.strictEqual(G.drag.active, false, 'openGameMenu must clear drag.active');
assert.strictEqual(G.miniDragging, false, 'openGameMenu must clear miniDragging');

// While menu is open, even hovering map edge must not move camera
G.camX = 900; G.camY = 700;
h.fireWindowPointerMove(4, 260, canvas);
h.stepFrames(4, 0.04);
assert.strictEqual(G.camX, 900, 'Camera must stay locked while menu is open');
assert.strictEqual(G.camY, 700, 'Camera must stay locked while menu is open');

// Clicking RESUME closes menu and keeps edge state cleanly reset
G.edgeScrollCandidate = '-1,0';
G.edgeScrollSince = 1000;
G.edgeScrollArmed = true;
h.btnMenuResume.click();
assert.strictEqual(G.paused, false, 'Clicking #btn-menu-resume must unpause game');
assert.strictEqual(h.modalMenu.style.display, 'none', 'Clicking #btn-menu-resume must hide #modal-menu');
assert.strictEqual(G.edgeScrollCandidate, '', 'closeGameMenu must reset stale edgeScrollCandidate');
assert.strictEqual(G.edgeScrollArmed, false, 'closeGameMenu must reset stale edgeScrollArmed');
console.log('CHECK 4 PASS: Bottom MENU open/resume tooltip & edge/drag cleanup');

// 5. Minimap click jumps camera and pointerup clears miniDragging
G.camX = 0; G.camY = 0;
h.minimapCanvas.dispatchEvent({ type: 'pointerdown', button: 0, altKey: false, clientX: 14 + 69, clientY: 574 + 67 });
assert.strictEqual(G.miniDragging, true, 'Minimap pointerdown must set miniDragging');
assert(G.camX > 500 && G.camY > 400, `Minimap center click must move camera near center, got (${G.camX},${G.camY})`);
(h.winListeners.pointerup || []).forEach(fn => fn({ type: 'pointerup' }));
assert.strictEqual(G.miniDragging, false, 'Window pointerup must clear miniDragging');
console.log('CHECK 5 PASS: Minimap click jump & pointerup release');

console.log('ALL LOCAL-362 EDGE/HUD/MENU CHECKS PASSED (Node vm synthetic harness; real Chrome physical hover remains UNVERIFIED)');
