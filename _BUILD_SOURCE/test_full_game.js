/* FULL-GAME SMOKE HARNESS (1211).
   test_fl.js boots game.js plus a hand-picked 16 scripts, so its BUILD OK says nothing about the
   ~745 other layers the browser runs. This harness loads EVERY script index.html loads, in the same
   order, in a vm with permissive DOM/canvas/audio stubs, then for every stage x difficulty:
   starts the stage the way tools/qa/stages_1206 does, steps updatePlay + the frame draw, forces the
   miniboss and boss in, and records every exception and every missing file the stage asks for.

   Usage:  node _BUILD_SOURCE/test_full_game.js [--stages 1,2,..] [--diffs normal,hard,furious]
                                                [--seconds 20] [--golden out.json] [--quiet]
   Exit 0 = no load errors, no thrown frames, no missing stage assets.

   It is a smoke test, not a play test: stubs draw nothing and images "load" instantly. It catches
   thrown errors, dangling references, missing files and stuck states, fast (no browser). */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const STAGES = opt('stages', '1,2,3,4,5,6,7,8,9').split(',').map(Number);
const DIFFS = opt('diffs', 'easy,normal,hard,furious').split(',');
const SECONDS = Number(opt('seconds', '20'));
const GOLDEN = opt('golden', null);
const QUIET = argv.includes('--quiet');

/* ---------- permissive stubs ---------- */
// ANY: a callable object that answers every property with itself, so unknown APIs never throw.
function mkAny(name) {
  const f = function () { return any; };
  const any = new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return h => (h === 'number' ? 0 : '');
      if (k === 'then') return undefined;           // not a thenable
      if (k === Symbol.iterator) return function* () {};
      if (k === 'length') return 0;
      if (k in t) return t[k];
      return any;
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return any; },
    construct() { return any; },
  });
  return any;
}
const ANY = mkAny('any');
let drawCalls = 0;
// Real browsers expose CanvasRenderingContext2D.prototype, and several layers patch it (pixel_glow, projectile_fx).
// Methods live on this prototype so those patches take effect on every context the stubs hand out.
function CanvasRenderingContext2D() {}
function mkCtx(canvas) {
  const noop = () => {};
  const base = {
    canvas, save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, ellipse: noop,
    roundRect: noop, rect: noop, fill: noop, stroke: noop, clip: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    drawImage: () => { drawCalls++; }, setTransform: noop, resetTransform: noop, transform: noop,
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, invertSelf() { return this; }, inverse() { return this; } }),
    measureText: s => ({ width: String(s || '').length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
    createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }),
    getImageData: (x, y, w, h) => ({ width: w | 0, height: h | 0, data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)) }),
    createImageData: (w, h) => ({ width: w | 0, height: h | 0, data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)) }),
    putImageData: noop, setLineDash: noop, getLineDash: () => [], isPointInPath: () => false, drawFocusIfNeeded: noop,
    globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none', fillStyle: '#000', strokeStyle: '#000',
    lineWidth: 1, lineJoin: '', lineCap: '', lineDashOffset: 0, shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    font: '', textAlign: '', textBaseline: '', letterSpacing: '0px', imageSmoothingEnabled: true, imageSmoothingQuality: 'low',
  };
  const P = CanvasRenderingContext2D.prototype;
  if (!P.__stubbed) { for (const k of Object.keys(base)) if (typeof base[k] === 'function' && k !== 'canvas') P[k] = base[k]; P.__stubbed = true; }
  const obj = Object.create(P);
  for (const k of Object.keys(base)) if (typeof base[k] !== 'function' || k === 'canvas') obj[k] = base[k];
  obj.canvas = canvas;
  return new Proxy(obj, { get(t, k) { return k in t ? t[k] : ANY; }, set(t, k, v) { t[k] = v; return true; } });
}
function mkElement(tag) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(), style: {}, dataset: {}, children: [], childNodes: [], innerHTML: '', textContent: '',
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(c) { this.children.push(c); return c; }, removeChild(c) { return c; }, remove() {}, append() {}, prepend() {},
    insertBefore(c) { return c; }, replaceChildren() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, focus() {}, blur() {}, click() {},
    querySelector: () => null, querySelectorAll: () => [], closest: () => null, contains: () => false,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 480, bottom: 512, width: 480, height: 512, x: 0, y: 0 }),
    requestFullscreen: () => Promise.resolve(), play: () => Promise.resolve(), pause() {}, load() {},
    offsetWidth: 480, offsetHeight: 512, clientWidth: 480, clientHeight: 512,
  };
  if (el.tagName === 'CANVAS') {
    el.width = 480; el.height = 512;
    el.getContext = () => (el._ctx || (el._ctx = mkCtx(el)));
    el.toDataURL = () => 'data:image/png;base64,'; el.toBlob = cb => cb && cb(null);
    el.captureStream = () => ANY; el.transferControlToOffscreen = () => mkElement('canvas');
  }
  return new Proxy(el, { get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : ANY); }, set(t, k, v) { t[k] = v; return true; } });
}
function pngSize(abs) {
  try {
    const fd = fs.openSync(abs, 'r'); const b = Buffer.alloc(32); fs.readSync(fd, b, 0, 32, 0); fs.closeSync(fd);
    if (b[1] === 0x50 && b[2] === 0x4e) return [b.readUInt32BE(16), b.readUInt32BE(20)];                 // PNG
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {                // WEBP
      const fmt = b.toString('ascii', 12, 16);
      if (fmt === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (fmt === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
      if (fmt === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    }
  } catch (e) {}
  return null;
}
const missing = new Map();          // rel path -> first context that asked for it
let curCase = 'boot';
function relOf(src) {
  let s = String(src || ''); if (!s || s.startsWith('data:') || s.startsWith('blob:')) return null;
  s = s.replace(/^https?:\/\/[^/]+\//, '').replace(/^\.?\//, '').split('?')[0].split('#')[0];
  try { s = decodeURIComponent(s); } catch (e) {}
  return s;
}
function noteFile(src) {
  const rel = relOf(src); if (!rel || /^(https?:|file:)/.test(rel)) return null;
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { if (!missing.has(rel)) missing.set(rel, curCase); return null; }
  return abs;
}
const timers = [];       // [due, fn, args]
let clock = 0;
function addTimer(fn, ms, args) { if (typeof fn === 'function') timers.push([clock + Math.max(0, +ms || 0), fn, args || []]); return timers.length; }
function runTimers(limit) {
  let n = 0;
  for (;;) {
    timers.sort((a, b) => a[0] - b[0]);
    if (!timers.length || timers[0][0] > clock || n > (limit || 2000)) break;
    const [, fn, args] = timers.shift(); n++;
    try { fn.apply(null, args); } catch (e) { noteErr('timer', e); }
  }
}
class FakeImage {
  constructor() { this._src = ''; this.naturalWidth = this.width = 64; this.naturalHeight = this.height = 64; this.complete = false; this.onload = null; this.onerror = null; this.decoding = 'async'; }
  set src(v) {
    this._src = v; const abs = noteFile(v);
    if (abs) { const d = pngSize(abs); if (d) { this.naturalWidth = this.width = d[0]; this.naturalHeight = this.height = d[1]; } this.complete = true; addTimer(() => this.onload && this.onload({ target: this }), 0); }
    else if (!String(v).startsWith('data:')) { this.complete = true; this.naturalWidth = 0; addTimer(() => this.onerror && this.onerror({ target: this }), 0); }
    else { this.complete = true; addTimer(() => this.onload && this.onload({ target: this }), 0); }
  }
  get src() { return this._src; }
  decode() { return Promise.resolve(); }
  addEventListener(t, f) { if (t === 'load') this.onload = f; if (t === 'error') this.onerror = f; }
  removeEventListener() {}
  setAttribute(k, v) { if (k === 'src') this.src = v; }
}
class HTMLMediaElement { play() { return Promise.resolve(); } pause() {} load() {} addEventListener() {} removeEventListener() {} }
class FakeAudio extends HTMLMediaElement {
  constructor(src) { super(); this.volume = 1; this.currentTime = 0; this.duration = 1; this.playbackRate = 1; this.loop = false; this.preload = ''; this.paused = true; if (src) this.src = src; }
  set src(v) { this._src = v; noteFile(v); } get src() { return this._src; }
  play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } load() {}
  addEventListener() {} removeEventListener() {} cloneNode() { return new FakeAudio(this._src); }
}
function fakeFetch(url) {
  const abs = noteFile(url);
  if (!abs) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error('404')), text: () => Promise.resolve(''), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)), blob: () => Promise.resolve({}) });
  const buf = fs.readFileSync(abs);
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(buf.toString('utf8'))), text: () => Promise.resolve(buf.toString('utf8')), arrayBuffer: () => Promise.resolve(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), blob: () => Promise.resolve({ size: buf.length }) });
}

/* ---------- error bookkeeping ---------- */
const errs = new Map();   // "where: message" -> {n, first case, stack}
function noteErr(where, e) {
  const msg = (e && e.message) || String(e);
  const top = ((e && e.stack) || '').split('\n').find(l => /assets\//.test(l)) || '';
  const at = (top.match(/(assets\/[^:)]+:\d+)/) || [])[1] || '';
  const key = where + ' | ' + msg.slice(0, 160) + (at ? ' @ ' + at : '');
  const r = errs.get(key); if (r) r.n++; else errs.set(key, { n: 1, case: curCase });
}
const realConsoleError = console.error;
const fakeConsole = Object.assign({}, console, {
  log: () => {}, info: () => {}, debug: () => {}, warn: () => {}, table: () => {}, group: () => {}, groupEnd: () => {},
  error: (...a) => { const e = a.find(x => x instanceof Error); noteErr('console.error', e || a.map(String).join(' ').slice(0, 200)); },
});

/* ---------- sandbox ---------- */
const els = {};
const doc = {
  readyState: 'complete', hidden: false, visibilityState: 'visible', fullscreenElement: null, title: '',
  getElementById: id => els[id] || (els[id] = mkElement(id === 'screen' || id === 'hud' || /canvas|cv/.test(id) ? 'canvas' : 'div')),
  createElement: t => mkElement(t), createElementNS: (_, t) => mkElement(t), createTextNode: () => mkElement('text'),
  querySelector: () => null, querySelectorAll: () => [], getElementsByTagName: () => [], getElementsByClassName: () => [],
  addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, exitFullscreen: () => Promise.resolve(),
  write() {}, hasFocus: () => true,
  body: mkElement('body'), head: mkElement('head'), documentElement: mkElement('html'),
  fonts: { load: () => Promise.resolve([]), ready: Promise.resolve(), add() {}, check: () => true, forEach() {} },
};
const store = new Map();
const sandbox = {
  document: doc, Image: FakeImage, HTMLImageElement: FakeImage, HTMLCanvasElement: function () {}, ImageBitmap: function () {},
  Audio: FakeAudio, HTMLAudioElement: FakeAudio, HTMLMediaElement, CanvasRenderingContext2D, AudioContext: function () { return ANY; }, webkitAudioContext: function () { return ANY; },
  OffscreenCanvas: function (w, h) { const c = mkElement('canvas'); c.width = w; c.height = h; return c; },
  createImageBitmap: (src) => Promise.resolve(Object.assign(mkElement('canvas'), { width: (src && src.width) || 64, height: (src && src.height) || 64, close() {} })),
  ImageData: function (w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); },
  Path2D: function () { return ANY; }, DOMMatrix: function () { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, invertSelf() { return this; }, multiply() { return this; }, translate() { return this; }, scale() { return this; }, rotate() { return this; } }; },
  FontFace: function () { this.load = () => Promise.resolve(this); }, MediaRecorder: function () { return ANY; },
  ResizeObserver: function () { this.observe = () => {}; this.disconnect = () => {}; }, MutationObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
  PerformanceObserver: function () { this.observe = () => {}; this.disconnect = () => {}; }, Worker: function () { return ANY; },
  Blob: function () { return {}; }, URL: Object.assign(function (u) { return new URL(u, 'http://127.0.0.1/'); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }),
  URLSearchParams, TextEncoder, TextDecoder, AbortController, structuredClone, queueMicrotask,
  fetch: fakeFetch, XMLHttpRequest: function () { return ANY; }, WebSocket: function () { return ANY; }, Event: function (t) { this.type = t; }, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; }, KeyboardEvent: function (t) { this.type = t; },
  requestAnimationFrame: fn => addTimer(fn, 16, [clock + 16]), cancelAnimationFrame() {}, requestIdleCallback: fn => addTimer(fn, 0, [{ timeRemaining: () => 10, didTimeout: false }]),
  setTimeout: (fn, ms, ...a) => addTimer(fn, ms, a), clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  performance: { now: () => clock, mark() {}, measure() {}, getEntriesByType: () => [], memory: { usedJSHeapSize: 0 } },
  localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i] || null, get length() { return store.size; } },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} },
  location: { search: '', hash: '', pathname: '/index.html', origin: 'http://127.0.0.1', protocol: 'http:', host: '127.0.0.1', hostname: '127.0.0.1', href: 'http://127.0.0.1/index.html', reload() {} },
  history: { replaceState() {}, pushState() {} },
  navigator: { userAgent: 'node-full-game', languages: ['en-US'], language: 'en-US', getGamepads: () => [], maxTouchPoints: 0, hardwareConcurrency: 4, vibrate() {}, clipboard: { writeText: () => Promise.resolve() } },
  screen: { width: 1920, height: 1080, orientation: { lock: () => Promise.resolve() } },
  matchMedia: () => ({ matches: false, addListener() {}, addEventListener() {}, removeEventListener() {} }),
  getComputedStyle: () => new Proxy({}, { get: () => '' }), scrollTo() {}, alert() {}, confirm: () => true, prompt: () => null, open: () => null, focus() {},
  innerWidth: 1100, innerHeight: 860, devicePixelRatio: 1, isSecureContext: true,
  console: fakeConsole, Math, Date, JSON, Promise, Symbol, Map, Set, WeakMap, WeakSet, Proxy, Reflect, Intl, Array, Object, Number, String, Boolean, RegExp, Error, TypeError, RangeError, Float32Array, Float64Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, Uint8ClampedArray, ArrayBuffer, DataView, BigInt, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, encodeURI, decodeURI, escape, unescape, atob, btoa,
  addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox; sandbox.top = sandbox; sandbox.parent = sandbox;
const ctxv = vm.createContext(sandbox);
const R = code => vm.runInContext(code, ctxv);

/* ---------- boot every script in index.html order ---------- */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [];
for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  const src = (m[1].match(/src="([^"]+)"/) || [])[1];
  if (src) scripts.push({ file: src.split('?')[0] });
  else if (m[2].trim() && !/document\.write/.test(m[2])) scripts.push({ inline: m[2] });
}
const loadErrors = [];
let inl = 0;
const t0 = Date.now();
for (const s of scripts) {
  const label = s.file || ('inline#' + (++inl));
  let code;
  if (s.file) { const abs = path.join(ROOT, s.file); if (!fs.existsSync(abs)) { loadErrors.push(label + ': FILE MISSING'); continue; } code = fs.readFileSync(abs, 'utf8'); }
  else code = s.inline;
  curCase = 'load:' + label;
  try { vm.runInContext(code, ctxv, { filename: label }); }
  catch (e) { loadErrors.push(label + ': ' + ((e && e.message) || e)); }
  runTimers(200);
}
// let async boot (image onloads, fetch().then, deferred registries) settle
for (let i = 0; i < 400; i++) { clock += 16; runTimers(); }
const bootMs = Date.now() - t0;

/* ---------- per-stage smoke ---------- */
R(`window.__FG = {
  start(stage, diff){
    try{ localStorage.clear(); }catch(e){}
    const pi = PILOTS.findIndex(p => p.key === 'cole'); if (pi >= 0) pilotIndex = pi;
    diffKey = diff; DIFF = difficultyForRun('campaign', diff); run.mode = 'campaign'; coopOn = false;
    campaign.unlockedMax = Math.max(campaign.unlockedMax || 1, stage);
    startRun(stage); run.mode = 'campaign'; diffKey = diff; DIFF = difficultyForRun('campaign', diff); curStage = STAGES[stage - 1];
    run.wlevel = 3; run.wlevels = WEAPONS.map(() => 3); run.shield = 0;
    const gate = typeof nf100Ends === 'function' ? nf100Ends : null;
    try { if (gate) nf100Ends = () => false; beginStage(stage); } finally { if (gate) nf100Ends = gate; }
    try { BOFCinematicDirector.cancel(); } catch (e) {} try { storySkip(); } catch (e) {}
    setState(GS.PLAY); player.reset(); run.wlevel = 3; run.wlevels = WEAPONS.map(() => 3);
    if (stage === 6) { try { if (typeof GP4 !== 'undefined') { GP4.route = 'left'; GP4.routeReady = true; GP4.stage6Only = true; } s6WingInit(); s6Wing.route = 'left'; } catch (e) {} }
    for (const k of Object.keys(Input.keys)) Input.keys[k] = false;
    return { state, stage: run.stage, diff: diffKey };
  },
  god(){ try{ player.inv = 9; player.invuln = 9; if('god' in player) player.god = true; }catch(e){} },
  keys(stage){ try{ const i = stageLoadInfo(stage); return (i && (i.keys || i.queue || i.list)) ? [...(i.keys || i.queue || i.list)].map(String).sort() : null; }catch(e){ return 'ERR ' + e.message; } },
  snap(){ return { state, stage: run.stage, lives: run.lives, enemies: (enemies||[]).length, eBullets: (eBullets||[]).length, pBullets: (pBullets||[]).length,
    particles: (typeof particles!=='undefined' && particles) ? particles.length : 0,
    boss: (typeof bossActive!=='undefined' && bossActive) ? 1 : 0, sub: (typeof subBossActive!=='undefined' && subBossActive) ? 1 : 0,
    bossKind: (typeof boss!=='undefined' && boss) ? (boss.kind || boss.type || boss.name || '?') : null }; },
};`);
const FG = sandbox.__FG;
function stepFrames(n, fire) {
  for (let i = 0; i < n; i++) {
    clock += 1000 / 60;
    try { R('for(const k in Input.keys)Input.keys[k]=false;'); if (fire) R(`try{Input.keys[keybind&&keybind.fire||'KeyZ']=true;Input.keys.KeyZ=true;Input.keys.Space=true;}catch(e){}`); } catch (e) {}
    FG.god();
    try { R('loop(performance.now())'); } catch (e) { noteErr('loop', e); }
    runTimers(500);
  }
}
// loop() swallows its own exceptions and reports once per session; reset that latch each frame batch
function resetLoopLatch() { try { R('loop._uReported=false;'); } catch (e) {} }

const results = [];
const golden = { scripts: scripts.length, stages: {} };
for (const stage of STAGES) {
  for (const diff of DIFFS) {
    curCase = `S${stage}-${diff}`;
    const before = errs.size; const r = { case: curCase };
    try { r.start = FG.start(stage, diff); } catch (e) { noteErr('start', e); r.start = 'THREW'; }
    for (let i = 0; i < 300 && !R(`(()=>{try{stageLoadTick();return stageLoadReady(${stage});}catch(e){return true;}})()`); i++) { clock += 16; runTimers(); }
    if (diff === DIFFS[0] || diff === 'normal') golden.stages[stage] = golden.stages[stage] || { keys: FG.keys(stage) };
    resetLoopLatch(); stepFrames(Math.round(SECONDS * 60 * 0.6), true);
    r.waves = FG.snap();
    // force the miniboss, then the boss, and run each a while
    resetLoopLatch();
    try { R('if(typeof spawnSubBoss==="function"&&!subBossActive)spawnSubBoss();'); } catch (e) { noteErr('spawnSubBoss', e); }
    stepFrames(Math.round(SECONDS * 60 * 0.2), true); r.mini = FG.snap();
    resetLoopLatch();
    try { R('if(typeof subBossActive!=="undefined"&&subBossActive&&subBoss){try{subBoss.hp=0;}catch(e){}}'); R('if(typeof spawnBoss==="function"&&!bossActive)spawnBoss();'); } catch (e) { noteErr('spawnBoss', e); }
    stepFrames(Math.round(SECONDS * 60 * 0.2), true); r.bossRun = FG.snap();
    r.newErrors = errs.size - before;
    results.push(r);
    if (!QUIET) console.log(`${curCase.padEnd(12)} start=${r.start && r.start.state} waves:e${r.waves.enemies}/b${r.waves.eBullets} mini=${r.mini.sub} boss=${r.bossRun.boss}(${r.bossRun.bossKind}) newErrorKinds=${r.newErrors}`);
  }
}

/* ---------- report ---------- */
console.log('\n==== FULL GAME SMOKE ====');
console.log(`scripts loaded: ${scripts.length} (boot ${bootMs} ms), cases: ${results.length}`);
console.log(`load errors: ${loadErrors.length}`); loadErrors.slice(0, 60).forEach(e => console.log('  LOAD  ' + e));
const errList = [...errs.entries()].sort((a, b) => b[1].n - a[1].n);
console.log(`runtime error kinds: ${errList.length}`);
errList.slice(0, 80).forEach(([k, v]) => console.log(`  x${String(v.n).padEnd(5)} [${v.case}] ${k}`));
const miss = [...missing.entries()];
console.log(`missing files requested: ${miss.length}`);
miss.slice(0, 80).forEach(([k, v]) => console.log(`  MISSING [${v}] ${k}`));
if (GOLDEN) { fs.writeFileSync(GOLDEN, JSON.stringify(golden, null, 1)); console.log('golden written: ' + GOLDEN); }
const bad = loadErrors.length + errList.length + miss.length;
console.log(bad ? `==== FULL GAME: ${bad} PROBLEMS ====` : '==== FULL GAME OK, 0 PROBLEMS ====');
process.exit(bad ? 1 : 0);
