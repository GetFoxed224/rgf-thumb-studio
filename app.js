'use strict';
/* RGF Thumb Studio — a thumbnail maker that works the same on PC and Android.
   Everything is drawn by code: same settings in = same picture out. No AI edits your photo.
   The only AI piece is the optional "hold to cut out" tool, which runs on your own device. */

const W = 1280, H = 720;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = d => d * Math.PI / 180;
const normAng = r => ((((r + 180) % 360) + 360) % 360) - 180;
const hexA = (h, a) => { const n = parseInt((h || '#000000').slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

/* ---------- Fonts ---------- f = family, w = normal weight, b = real bold weight, i = has real italic */
const FONTS = [
  { f: 'Anton', w: 400 }, { f: 'Bebas Neue', w: 400 }, { f: 'Bangers', w: 400 }, { f: 'Luckiest Guy', w: 400 },
  { f: 'Titan One', w: 400 }, { f: 'Lilita One', w: 400 }, { f: 'Bowlby One SC', w: 400 }, { f: 'Archivo Black', w: 400 },
  { f: 'Russo One', w: 400 }, { f: 'Black Ops One', w: 400 }, { f: 'Bungee', w: 400 }, { f: 'Passion One', w: 400, b: 900 },
  { f: 'Montserrat', w: 700, b: 900, i: 1 }, { f: 'Poppins', w: 700, b: 900, i: 1 }, { f: 'Rubik', w: 700, b: 900, i: 1 },
  { f: 'Kanit', w: 800, b: 900, i: 1 }, { f: 'Barlow Condensed', w: 700, b: 900, i: 1 }, { f: 'Oswald', w: 500, b: 700 },
  { f: 'Teko', w: 500, b: 700 }, { f: 'Chakra Petch', w: 700, i: 1 }, { f: 'Fredoka', w: 500, b: 700 },
  { f: 'Staatliches', w: 400 }, { f: 'Squada One', w: 400 }, { f: 'Alfa Slab One', w: 400 }, { f: 'Righteous', w: 400 },
  { f: 'Permanent Marker', w: 400 }, { f: 'Press Start 2P', w: 400 },
  // Added 2026-12: more thumbnail styles (blocky, gaming, retro, scary, handwritten)
  { f: 'Rubik Mono One', w: 400 }, { f: 'Dela Gothic One', w: 400 }, { f: 'Sigmar One', w: 400 }, { f: 'Ultra', w: 400 },
  { f: 'Rammetto One', w: 400 }, { f: 'Paytone One', w: 400 }, { f: 'Carter One', w: 400 }, { f: 'Changa One', w: 400 },
  { f: 'Racing Sans One', w: 400 }, { f: 'Knewave', w: 400 }, { f: 'Shrikhand', w: 400 }, { f: 'Bowlby One', w: 400 },
  { f: 'Fjalla One', w: 400 }, { f: 'Days One', w: 400 }, { f: 'Audiowide', w: 400 }, { f: 'Orbitron', w: 900 },
  { f: 'Exo 2', w: 800, b: 900, i: 1 }, { f: 'Saira Condensed', w: 800, b: 900 }, { f: 'Rajdhani', w: 700 },
  { f: 'Bungee Inline', w: 400 }, { f: 'Bungee Shade', w: 400 }, { f: 'Monoton', w: 400 },
  { f: 'Silkscreen', w: 700 }, { f: 'Pixelify Sans', w: 700 }, { f: 'VT323', w: 400 },
  { f: 'Creepster', w: 400 }, { f: 'Nosifer', w: 400 }, { f: 'Rubik Glitch', w: 400 },
  { f: 'Lobster', w: 400 }, { f: 'Pacifico', w: 400 }, { f: 'Rock Salt', w: 400 }, { f: 'Graduate', w: 400 }
];
const fontInfo = n => FONTS.find(x => x.f === n) || { f: n, w: 400 };

/* ---------- Style packs ---------- widths are a share of the text size, shadow/depth are per 100px of text */
const BASE = { fill: '#ffffff', grad: false, fill2: '#ffcc00', gradAng: 90, s1c: '#000000', s1w: 0.07, s2c: '#ffffff', s2w: 0,
  shc: '#000000', sho: 0, shb: 0, shx: 0, shy: 0, dc: '#000000', dw: 0, da: 45,
  box: false, bline: false, bc: '#e31b23', bpad: 0.25, brad: 0.08, bskew: 0 };
const P = (name, o) => ({ name, style: { ...BASE, ...o } });
const PRESETS = [
  P('Hype Gold', { fill: '#fff35c', grad: true, fill2: '#ff8a00', s1c: '#1a0d00', s1w: 0.06, s2c: '#ffffff', s2w: 0.05, sho: 0.6, shb: 20, shy: 8 }),
  P('Red Banner', { fill: '#ffffff', s1w: 0, box: true, bc: '#e31b23', bpad: 0.22, brad: 0.08, sho: 0.5, shb: 16, shy: 6 }),
  P('Ice Blue', { fill: '#e6fdff', grad: true, fill2: '#1f8bff', s1c: '#ffffff', s1w: 0.045, s2c: '#0a1a3a', s2w: 0.06, sho: 0.5, shb: 16, shy: 6 }),
  P('Yellow on Black', { fill: '#ffe600', s1w: 0, box: true, bline: true, bc: '#000000', bpad: 0.18, brad: 0.03, bskew: -8 }),
  P('Comic Yellow', { fill: '#ffe600', s1c: '#000000', s1w: 0.09, dc: '#000000', dw: 7, da: 45 }),
  P('Clean White', { fill: '#ffffff', s1c: '#000000', s1w: 0.05, sho: 0.75, shb: 24, shy: 6 }),
  P('Fire', { fill: '#fff200', grad: true, fill2: '#ff2a00', s1c: '#000000', s1w: 0.07, sho: 0.6, shb: 18, shy: 6 }),
  P('Neon Pink', { fill: '#ffe3f9', s1c: '#ff2bd6', s1w: 0.03, shc: '#ff2bd6', sho: 1, shb: 40 }),
  P('Toxic Green', { fill: '#39ff14', s1c: '#000000', s1w: 0.08, dc: '#003300', dw: 5, da: 60 }),
  P('Retro Purple', { fill: '#d9a6ff', grad: true, fill2: '#6a00f4', s1c: '#ffffff', s1w: 0.05, s2c: '#1b0033', s2w: 0.05 }),
  P('Price Tag', { fill: '#e31b23', s1w: 0, box: true, bc: '#ffffff', bpad: 0.2, brad: 0.18, sho: 0.5, shb: 14, shy: 5 }),
  P('Sticker Red', { fill: '#ff3b3b', s1c: '#ffffff', s1w: 0.09, s2c: '#000000', s2w: 0.025, sho: 0.5, shb: 12, shy: 6 }),
  P('Cyan Pop', { fill: '#00e5ff', s1c: '#000000', s1w: 0.08, dc: '#003a55', dw: 6, da: 50 }),
  P('Chrome', { fill: '#ffffff', grad: true, fill2: '#7d8590', s1c: '#111111', s1w: 0.06, sho: 0.6, shb: 16, shy: 6 }),
  P('White on Black', { fill: '#ffffff', s1w: 0, box: true, bc: '#000000', bpad: 0.22, brad: 0.06 }),
  P('News Green', { fill: '#22e04b', s1c: '#000000', s1w: 0.08, sho: 0.7, shb: 10, shy: 4 }),
  P('Orange Blast', { fill: '#ffb000', grad: true, fill2: '#ff5a00', s1c: '#ffffff', s1w: 0.06, s2c: '#000000', s2w: 0.04, dc: '#000000', dw: 4, da: 45 }),
  P('Purple Box', { fill: '#ffffff', s1w: 0, box: true, bc: '#7b2cff', bpad: 0.22, brad: 0.14, sho: 0.5, shb: 14, shy: 6 }),
  // Added 2026-12: more colour packs
  P('Gamer RGB', { fill: '#00f0ff', grad: true, fill2: '#ff00d4', gradAng: 0, s1c: '#0b0020', s1w: 0.07, shc: '#8a00ff', sho: 0.8, shb: 30 }),
  P('Gold Chrome', { fill: '#fff6c2', grad: true, fill2: '#b8860b', s1c: '#3a2500', s1w: 0.05, s2c: '#ffffff', s2w: 0.04, dc: '#4a3000', dw: 5, da: 60 }),
  P('Silver', { fill: '#ffffff', grad: true, fill2: '#9aa4b1', s1c: '#1d2330', s1w: 0.06, s2c: '#ffffff', s2w: 0.035, sho: 0.6, shb: 16, shy: 6 }),
  P('Lava', { fill: '#ffd000', grad: true, fill2: '#c00000', s1c: '#200000', s1w: 0.08, shc: '#ff3000', sho: 0.7, shb: 28 }),
  P('Ocean', { fill: '#7ef9ff', grad: true, fill2: '#0047ab', s1c: '#001433', s1w: 0.07, sho: 0.6, shb: 18, shy: 6 }),
  P('Sunset', { fill: '#ffde59', grad: true, fill2: '#ff3c8e', s1c: '#2b0030', s1w: 0.07, s2c: '#ffffff', s2w: 0.035 }),
  P('Matrix', { fill: '#39ff14', s1w: 0, box: true, bc: '#000000', bpad: 0.2, brad: 0.04, shc: '#39ff14', sho: 0.9, shb: 18 }),
  P('Red Outline', { fill: '#ffffff', s1c: '#e60012', s1w: 0.09, s2c: '#000000', s2w: 0.03, sho: 0.5, shb: 12, shy: 6 }),
  P('Blue Outline', { fill: '#ffffff', s1c: '#0070d1', s1w: 0.09, s2c: '#000000', s2w: 0.03, sho: 0.5, shb: 12, shy: 6 }),
  P('Green Box', { fill: '#ffffff', s1w: 0, box: true, bc: '#107c10', bpad: 0.22, brad: 0.1, sho: 0.5, shb: 14, shy: 6 }),
  P('Arcade', { fill: '#ffe600', s1c: '#ff00a8', s1w: 0.06, dc: '#2b00ff', dw: 8, da: 45 }),
  P('Candy', { fill: '#ffd1f0', grad: true, fill2: '#a0e7ff', s1c: '#ffffff', s1w: 0.07, s2c: '#ff4fa3', s2w: 0.04 }),
  P('Blood Red', { fill: '#ff1a1a', grad: true, fill2: '#5c0000', s1c: '#000000', s1w: 0.07, sho: 0.8, shb: 20, shy: 8 }),
  P('Mint', { fill: '#b9ffdf', grad: true, fill2: '#00c27a', s1c: '#00331f', s1w: 0.07 }),
  P('Ghost Glow', { fill: '#ffffff', s1w: 0, shc: '#bfe9ff', sho: 1, shb: 45 }),
  P('Warning', { fill: '#000000', s1w: 0, box: true, bc: '#ffd400', bpad: 0.2, brad: 0.02, bskew: -10, sho: 0.5, shb: 12, shy: 5 }),
  P('Electric', { fill: '#ffffff', s1c: '#7a3cff', s1w: 0.05, shc: '#00d0ff', sho: 1, shb: 38 }),
  P('Black Bold', { fill: '#111111', s1c: '#ffffff', s1w: 0.09, sho: 0.5, shb: 16, shy: 6 }),
  P('Ruby Box', { fill: '#ffe9ee', s1w: 0, box: true, bc: '#b3003c', bpad: 0.22, brad: 0.3, sho: 0.5, shb: 14, shy: 6 }),
  // 2026-12-22: white top line, red bottom line (two-line titles like STICK / SWAP!)
  P('White over Red', { fill: '#ffffff', grad: true, gsplit: true, fill2: '#e8141c', gradAng: 90, s1c: '#ffffff', s1w: 0.03, s2c: '#000000', s2w: 0.05, sho: 0.6, shb: 18, shy: 8 }),
  P('Banana', { fill: '#fff27a', grad: true, fill2: '#ffc400', s1c: '#3b2a00', s1w: 0.08, dc: '#3b2a00', dw: 4, da: 50 })
];

/* ---------- Storage (IndexedDB, on this device only) ---------- */
const DB = {
  db: null,
  open() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('rgf-thumb', 1);
        r.onupgradeneeded = () => { for (const s of ['logos', 'templates', 'styles', 'fonts', 'state']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res();
      } catch (e) { res(); }
    });
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      if (!this.db) return res(mode === 'readonly' ? undefined : null);
      const t = this.db.transaction(store, mode); let out; const q = fn(t.objectStore(store));
      if (q) q.onsuccess = () => { out = q.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
    });
  },
  async all(s) { return (await this.tx(s, 'readonly', st => st.getAll())) || []; },
  get(s, id) { return this.tx(s, 'readonly', st => st.get(id)); },
  // Library, styles, templates and fonts are shared by both screens: tell the other copy to reload them.
  put(s, v) { return this.tx(s, 'readwrite', st => st.put(v)).then(r => { if (s !== 'state') dualSend({ t: 'db', s }); return r; }); },
  del(s, id) { return this.tx(s, 'readwrite', st => st.delete(id)).then(r => { dualSend({ t: 'db', s }); return r; }); }
};

/* ---------- State ---------- */
const S = {
  bg: { img: null, color: '#1b1b1f', color2: '#5b1fb8', grad: false, x: W / 2, y: H / 2, scale: 1, rot: 0, bright: 100, contrast: 100, sat: 100, blur: 0 },
  layers: [], sel: null, moveBg: false, safe: false,
  lastFont: 'Anton', lastStyle: clone(PRESETS[0].style)
};
const IMG = new Map();          // image id -> <img>
let LIB = [];                   // library items {id, name, tags[], blob, added}
let MYSTYLES = [];
let photoBlob = null, photoId = null;
const selLayer = () => S.layers.find(l => l.id === S.sel) || null;

/* ---------- Undo / redo ---------- */
const hist = { stack: [], th: [], i: -1 };
const snap = () => JSON.stringify({ bg: S.bg, layers: S.layers }, (k, v) => (k[0] === '_' ? undefined : v));
// Two screens (Retroid Pocket Duo, AYN Thor): the top screen runs the canvas ("main"), the bottom screen runs a
// second copy of the app showing only the tool tabs ("tools"). The Android app passes messages between them.
// The main copy owns undo history; the tools copy sends it every change and asks it to undo/redo.
const ROLE = new URLSearchParams(location.search).get('role') === 'tools' ? 'tools' : 'main';
let DUAL = false;
function dualSend(m) { if (DUAL && window.RGFAndroid && RGFAndroid.dualSend) RGFAndroid.dualSend(typeof m === 'string' ? m : JSON.stringify(m)); }
const dualState = () => JSON.stringify({ bg: S.bg, layers: S.layers, sel: S.sel, moveBg: S.moveBg, safe: S.safe, lastFont: S.lastFont, lastStyle: S.lastStyle }, (k, v) => (k[0] === '_' ? undefined : v));
let dualLast = '', dualT = 0, dualAt = 0;
// The tools copy stays quiet until the main copy has sent it the current picture, so it never overwrites newer work.
let dualSynced = ROLE === 'main';
function dualFlush(c) {
  if (!DUAL || !dualSynced) return;
  const s = dualState(); dualAt = performance.now();
  if (s === dualLast && !c) return;
  dualLast = s; dualSend('{"t":"state","c":' + !!c + ',"s":' + s + '}');
}
// Called on every redraw: sends at most ~15 times a second while you drag, and always the final state.
function dualPush() {
  if (!DUAL || dualT) return;
  dualT = setTimeout(() => { dualT = 0; dualFlush(false); }, Math.max(0, 66 - (performance.now() - dualAt)));
}
function dualHist() {
  if (!DUAL || ROLE !== 'main') return;
  const from = Math.max(0, hist.stack.length - 40);
  dualSend({ t: 'hist', n: hist.stack.length, i: hist.i, from, th: hist.th.slice(from) });
}
function commit() {
  const L = selLayer();
  if (L && L.type === 'text') { S.lastFont = L.font; S.lastStyle = clone(L.style); }
  if (ROLE === 'tools' && DUAL) { clearTimeout(dualT); dualT = 0; dualFlush(true); autosave(); renderLayers(); return; }
  const s = snap();
  if (hist.stack[hist.i] === s) return;
  hist.stack = hist.stack.slice(0, hist.i + 1); hist.th = hist.th.slice(0, hist.i + 1); hist.stack.push(s); hist.th.push(null);
  if (hist.stack.length > 120) { hist.stack.shift(); hist.th.shift(); }
  hist.i = hist.stack.length - 1;
  autosave(); renderLayers(); histThumbSoon(); dualHist();
}
function restoreSnap(s) {
  const o = JSON.parse(s); S.bg = o.bg; S.layers = o.layers;
  if (!selLayer()) S.sel = null;
  syncUI(); requestDraw(); autosave();
}
function undo() { if (ROLE === 'tools' && DUAL) { dualSend({ t: 'undo' }); return; } if (hist.i > 0) { hist.i--; restoreSnap(hist.stack[hist.i]); renderHist(); } }
function redo() { if (ROLE === 'tools' && DUAL) { dualSend({ t: 'redo' }); return; } if (hist.i < hist.stack.length - 1) { hist.i++; restoreSnap(hist.stack[hist.i]); renderHist(); } }
// History strip (Layers tab): a small picture of each step; tap one to jump back (or forward) to it.
let histT = 0;
function histThumbSoon() { clearTimeout(histT); histT = setTimeout(() => {
  const i = hist.i; if (i < 0 || hist.th[i]) { renderHist(); return; }
  const c = document.createElement('canvas'); c.width = 192; c.height = 108;
  const keep = S.sel; S.sel = null;
  try { render(c.getContext('2d'), 192 / W, false); hist.th[i] = c.toDataURL('image/jpeg', 0.6); } catch (e) {}
  S.sel = keep; c.width = 0; requestDraw(); renderHist(); dualHist();
}, 500); }
function renderHist() {
  const box = $('#histList'); if (!box) return; box.innerHTML = '';
  const from = Math.max(0, hist.stack.length - 40);
  for (let j = hist.stack.length - 1; j >= from; j--) {
    const b = document.createElement('button'); b.className = 'histItem' + (j === hist.i ? ' on' : '') + (j > hist.i ? ' fut' : '');
    b.title = j === hist.i ? 'Now' : j < hist.i ? (hist.i - j) + ' step(s) back' : (j - hist.i) + ' step(s) forward (redo)';
    if (hist.th[j]) { const im = document.createElement('img'); im.src = hist.th[j]; im.alt = ''; b.append(im); } else b.textContent = '…';
    const n = document.createElement('span'); n.textContent = j === hist.i ? 'Now' : (j < hist.i ? '−' + (hist.i - j) : '+' + (j - hist.i)); b.append(n);
    b.onclick = () => { if (j === hist.i) return; if (ROLE === 'tools' && DUAL) { dualSend({ t: 'jump', j }); return; } const back = j < hist.i; hist.i = j; restoreSnap(hist.stack[j]); renderHist(); renderLayers(); toast(back ? 'Went back. Tap a lighter picture to go forward again.' : 'Went forward'); };
    box.append(b);
  }
}
let saveT;
function autosave(now) {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    // Two screens: if the other copy just opened a photo this copy has not loaded yet, leave saving to that copy.
    if (DUAL && S.bg.img && String(S.bg.img).startsWith('photo:') && S.bg.img !== photoId) return;
    DB.put('state', { id: 'current', bg: S.bg, layers: JSON.parse(snap()).layers, photo: photoBlob ? { id: S.bg.img, blob: photoBlob } : null, lastFont: S.lastFont, lastStyle: S.lastStyle }).catch(() => {});
  }, now ? 0 : 700);
}

/* ---------- Drawing ---------- */
const cv = $('#cv'), ctx = cv.getContext('2d');
const mini = $('#mini'), mctx = mini.getContext('2d');
let RS = 1, CK = 1, guides = null, isTouch = false;
const viewScale = () => (cv.clientWidth || W) / W;   // screen px per canvas unit

function setShadow(c, color, alpha, blur, dx, dy) { c.shadowColor = hexA(color, alpha); c.shadowBlur = blur * RS; c.shadowOffsetX = dx * RS; c.shadowOffsetY = dy * RS; }
function noShadow(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, h / 2, w / 2))); }

const fontsAsked = new Set();
function fontKey(L) { const F = fontInfo(L.font); const wt = L.bold && F.b ? F.b : F.w; const it = L.italic && F.i ? 'italic ' : ''; return { it, wt }; }
function textFont(L) {
  const { it, wt } = fontKey(L);
  const k = `${it}${wt} 40px "${L.font}"`;
  if (!fontsAsked.has(k)) { fontsAsked.add(k); document.fonts.load(k).then(() => { requestDraw(); }).catch(() => {}); }
  return `${it}${wt} ${L.size}px "${L.font}"`;
}

function layoutText(c, L) {
  c.font = textFont(L);
  const ls = L.letter || 0; c.letterSpacing = ls + 'px';
  const txt = (L.upper ? (L.text || '').toUpperCase() : (L.text || '')) || ' ';
  const lines = txt.split('\n'); const lh = L.size * (L.lineH || 1);
  const cap = c.measureText('H').actualBoundingBoxAscent || L.size * 0.7;
  const g = []; let w, h;
  if (!L.vertical) {
    const ws = lines.map(t => Math.max(0, c.measureText(t).width - (t.length ? ls : 0)));
    w = Math.max(10, ...ws); const n = lines.length; h = (n - 1) * lh + cap;
    const al = L.align || 'center';
    lines.forEach((t, i) => {
      const x0 = al === 'left' ? -w / 2 : al === 'right' ? w / 2 - ws[i] : -ws[i] / 2;
      g.push({ t, x0, cy: (i - (n - 1) / 2) * lh, lw: ws[i] });
    });
  } else {
    const cols = lines.map(t => [...t]); let cw = 0;
    for (const col of cols) for (const ch of col) cw = Math.max(cw, c.measureText(ch).width - ls);
    cw = Math.max(cw, L.size * 0.5) * 1.12;
    const step = lh * 0.95 + ls, n = cols.length, maxLen = Math.max(1, ...cols.map(x => x.length));
    w = n * cw; h = (maxLen - 1) * step + cap;
    cols.forEach((col, j) => {
      const cx = (j - (n - 1) / 2) * cw;
      col.forEach((ch, k) => { const lw = c.measureText(ch).width - ls; g.push({ t: ch, x0: cx - lw / 2, cy: (k - (col.length - 1) / 2) * step, lw }); });
    });
  }
  return { g, w, h, cap };
}

// Bent text: the straight text (with every effect) is drawn once to a side canvas,
// then laid onto a curve in thin strips. Kept until the text or its look changes, so dragging stays smooth.
function drawTextArc(c, L) {
  const k = RS, s = Math.sign(L.arc), th = Math.abs(L.arc) / 100 * Math.PI; // 100 = half circle
  const key = JSON.stringify([L.text, L.font, L.size, L.bold, L.italic, L.upper, L.underline, L.letter, L.lineH, L.align, L.vertical, L.style, L.arc, k]);
  let A = L._arc;
  if (!A || A.key !== key || !(A.t instanceof HTMLCanvasElement)) {
    const probe = document.createElement('canvas').getContext('2d');
    const Lf = { ...L, arc: 0, x: 0, y: 0, rot: 0 }; drawText(probe, Lf);
    const st = { ...BASE, ...L.style }, u = L.size / 100;
    const m = st.shb * u + Math.abs(st.shx * u) + Math.abs(st.shy * u) + L.size * 0.1;
    const tw = Lf._w + 2 * m, thh = Lf._h + 2 * m;
    const t = document.createElement('canvas'); t.width = Math.ceil(tw * k); t.height = Math.ceil(thh * k);
    const tx = t.getContext('2d'); const keepRS = RS; tx.setTransform(k, 0, 0, k, 0, 0);
    drawText(tx, { ...Lf, x: tw / 2, y: thh / 2 }); RS = keepRS;
    const R = Lf._w / th;
    A = L._arc = { key, t, tw, thh, R, w0: Lf._w, h0: Lf._h };
  }
  const { t, tw, thh, R, w0, h0 } = A, half = (w0 / 2) / R, sag = R - R * Math.cos(half);
  L._w = 2 * R * Math.sin(Math.min(half, Math.PI / 2)) + h0 * Math.sin(Math.min(half, Math.PI / 2)) * 0.9 + 10; L._h = h0 + sag;
  c.save(); c.translate(L.x, L.y); c.rotate(rad(L.rot || 0)); c.translate(0, -s * sag / 2);
  const strip = 2 / k;           // about 2 screen pixels per strip
  for (let u0 = -tw / 2; u0 < tw / 2; u0 += strip) {
    const uc = u0 + strip / 2, a = uc / R;
    c.save(); c.translate(R * Math.sin(a), s * (R - R * Math.cos(a))); c.rotate(s * a);
    c.drawImage(t, (u0 + tw / 2) * k, 0, strip * k + 1, t.height, -strip / 2, -thh / 2, strip + 1 / k, thh);
    c.restore();
  }
  c.restore();
}
function drawText(c, L) {
  if (L.arc && Math.abs(L.arc) >= 1 && !L.vertical) return drawTextArc(c, L);
  const st = { ...BASE, ...L.style }, F = fontInfo(L.font), sz = L.size, u = sz / 100;
  c.save();
  c.translate(L.x, L.y); c.rotate(rad(L.rot || 0));
  const { g, w, h, cap } = layoutText(c, L);
  const o1 = st.s1w * sz, o2 = st.s2w * sz, outer = o1 + o2;
  const fauxI = L.italic && !F.i, fauxB = L.bold && !F.b;
  const padX = st.box ? st.bpad * sz : 0, padY = st.box ? st.bpad * sz * 0.55 : 0;
  const ext = outer + (fauxB ? sz * 0.02 : 0) + st.dw * u;
  L._w = w + 2 * Math.max(ext, padX) + (fauxI ? h * 0.2 : 0) + Math.abs(Math.tan(rad(st.bskew || 0))) * h;
  L._h = h + 2 * Math.max(ext, padY);
  const depth = st.dw * u;
  const hasSh = st.sho > 0 && (st.shb > 0 || st.shx || st.shy);
  const doSh = () => setShadow(c, st.shc, st.sho, st.shb * u, st.shx * u, st.shy * u);

  if (st.box) {
    c.save(); if (hasSh) doSh();
    c.fillStyle = st.bc; c.transform(1, 0, Math.tan(rad(st.bskew || 0)), 1, 0, 0);
    const r = st.brad * sz;
    if (st.bline && !L.vertical) { for (const q of g) { if (!q.t.trim()) continue; rr(c, q.x0 - padX, q.cy - cap / 2 - padY, q.lw + 2 * padX, cap + 2 * padY, r); c.fill(); } }
    else { rr(c, -w / 2 - padX, -h / 2 - padY, w + 2 * padX, h + 2 * padY, r); c.fill(); }
    c.restore();
  }
  if (fauxI) c.transform(1, 0, -0.2, 1, 0, 0);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineCap = 'round'; c.miterLimit = 2;
  const ul = L.underline && !L.vertical;
  const paint = (mode, dx = 0, dy = 0) => {
    for (const q of g) {
      const x = q.x0 + dx, y = q.cy + cap / 2 + dy;
      if (mode === 's') c.strokeText(q.t, x, y); else c.fillText(q.t, x, y);
      if (ul && q.t.trim()) { const uy = y + sz * 0.1, uh = sz * 0.075; if (mode === 's') c.strokeRect(x, uy, q.lw, uh); else c.fillRect(x, uy, q.lw, uh); }
    }
  };
  let shPending = hasSh && !st.box;
  const shOnce = () => { if (shPending) doSh(); };
  const shDone = () => { if (shPending) { noShadow(c); shPending = false; } };

  if (depth > 0) {
    const steps = Math.ceil(depth), ca = Math.cos(rad(st.da)), sa = Math.sin(rad(st.da));
    for (let i = steps; i >= 1; i--) {
      const d = depth * i / steps; shOnce();
      if (outer > 0) { c.strokeStyle = st.dc; c.lineWidth = 2 * outer; paint('s', ca * d, sa * d); }
      c.fillStyle = st.dc; paint('f', ca * d, sa * d); shDone();
    }
  }
  if (o2 > 0) { shOnce(); c.strokeStyle = st.s2c; c.lineWidth = 2 * outer; paint('s'); shDone(); }
  if (o1 > 0) { shOnce(); c.strokeStyle = st.s1c; c.lineWidth = 2 * o1; paint('s'); shDone(); }
  let fs = st.fill;
  if (st.grad) { const a = rad(st.gradAng), dx = Math.cos(a) * w / 2, dy = Math.sin(a) * h / 2; const gr = c.createLinearGradient(-dx, -dy, dx, dy); if (st.gsplit) { gr.addColorStop(0, st.fill); gr.addColorStop(0.5, st.fill); gr.addColorStop(0.5, st.fill2); gr.addColorStop(1, st.fill2); } else { gr.addColorStop(0, st.fill); gr.addColorStop(1, st.fill2); } fs = gr; }
  shOnce(); c.fillStyle = fs; paint('f'); shDone();
  if (fauxB) { c.strokeStyle = fs; c.lineWidth = sz * 0.04; paint('s'); }
  c.restore();
}

const silCache = new Map();
function silhouetteOf(id, im, color) {
  const key = id + color; let s = silCache.get(key);
  if (!s) {
    const k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight));
    s = document.createElement('canvas'); s.width = Math.max(1, Math.round(im.naturalWidth * k)); s.height = Math.max(1, Math.round(im.naturalHeight * k));
    const x = s.getContext('2d'); x.drawImage(im, 0, 0, s.width, s.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, s.width, s.height);
    silCache.set(key, s);
  }
  return s;
}
// Defaults for image settings added later, so older designs still load the same.
const TEXT_DEF = { arc: 0 };
const IMG_DEF = { glow: 0, glowC: '#ffd23f', bright: 100, contrast: 100, sat: 100 };
function drawImg(c, L) {
  const im = IMG.get(L.img);
  const iw = im ? im.naturalWidth : 200, ih = im ? im.naturalHeight : 200;
  // Crop: the part of the picture that is kept (left/right/top/bottom are % cut off each side).
  const cl = (L.cropL || 0) / 100, cr = (L.cropR || 0) / 100, ct = (L.cropT || 0) / 100, cb = (L.cropB || 0) / 100;
  const sx = iw * cl, sy = ih * ct, sw = Math.max(1, iw * (1 - cl - cr)), sh2 = Math.max(1, ih * (1 - ct - cb));
  const w = sw * L.scale, h = sh2 * L.scale, ol = L.outline || 0;
  L._w = w + 2 * ol; L._h = h + 2 * ol;
  c.save(); c.translate(L.x, L.y); c.rotate(rad(L.rot || 0)); c.globalAlpha = L.opacity ?? 1;
  if (L.flip) c.scale(-1, 1);
  if (!im) { c.fillStyle = '#555'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = '#fff'; c.font = '20px system-ui'; c.textAlign = 'center'; c.fillText('missing image', 0, 0); c.restore(); return; }
  let sh = L.shadow > 0;
  const doSh = () => { if (sh) { setShadow(c, '#000000', 0.75, L.shadow, 0, L.shadow * 0.35); sh = false; } else noShadow(c); };
  // Coloured glow around the sticker (drawn first so the edge and picture sit on top).
  if (L.glow > 0) {
    const gc = L.glowC || IMG_DEF.glowC, gs = silhouetteOf(L.img, im, gc), kg = gs.width / iw;
    setShadow(c, gc, 1, L.glow * 1.6, 0, 0);
    for (let i = 0; i < 2; i++) c.drawImage(gs, sx * kg, sy * kg, sw * kg, sh2 * kg, -w / 2 - ol, -h / 2 - ol, w + 2 * ol, h + 2 * ol);
    noShadow(c);
  }
  if (ol > 0) {
    const sil = silhouetteOf(L.img, im, L.outlineC || '#ffffff'), n = 24;
    const ks = sil.width / iw;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; doSh(); c.drawImage(sil, sx * ks, sy * ks, sw * ks, sh2 * ks, -w / 2 + Math.cos(a) * ol, -h / 2 + Math.sin(a) * ol, w, h); }
  }
  // Light / contrast / colour of the sticker, to match it to the photo behind.
  const br = L.bright ?? 100, ctr = L.contrast ?? 100, sat = L.sat ?? 100;
  if (CANVAS_FILTER && (br != 100 || ctr != 100 || sat != 100)) c.filter = `brightness(${br}%) contrast(${ctr}%) saturate(${sat}%)`;
  doSh(); c.drawImage(im, sx, sy, sw, sh2, -w / 2, -h / 2, w, h);
  c.filter = 'none';
  c.restore();
}

// Some browsers (iPhone Safari) ignore canvas filters, so there the photo's Pop settings are done by hand.
const CANVAS_FILTER = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.filter = 'brightness(0)'; x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data[0] < 50; } catch (e) { return false; } })();
let adjCache = null;
function adjustedBg(im, b, dw, dh) {
  const scl = Math.min(1, 4096 / Math.max(dw, dh), im.naturalWidth / dw), cw = Math.max(1, Math.round(dw * scl)), ch = Math.max(1, Math.round(dh * scl));
  const key = [b.img, cw, ch, b.bright, b.contrast, b.sat, b.blur].join('|');
  if (adjCache && adjCache.key === key) return adjCache.c;
  const c = adjCache && adjCache.c || document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, cw, ch);
  if (b.bright != 100 || b.contrast != 100 || b.sat != 100) {
    const id = x.getImageData(0, 0, cw, ch), d = id.data, B = b.bright / 100, C = b.contrast / 100, S2 = b.sat / 100;
    const m = [0.213 + 0.787 * S2, 0.715 - 0.715 * S2, 0.072 - 0.072 * S2, 0.213 - 0.213 * S2, 0.715 + 0.285 * S2, 0.072 - 0.072 * S2, 0.213 - 0.213 * S2, 0.715 - 0.715 * S2, 0.072 + 0.928 * S2];
    const lut = new Float32Array(256); for (let v = 0; v < 256; v++) lut[v] = ((v * B) - 127.5) * C + 127.5;
    for (let i = 0; i < d.length; i += 4) {
      const r = lut[d[i]], g = lut[d[i + 1]], bl = lut[d[i + 2]];
      d[i] = m[0] * r + m[1] * g + m[2] * bl; d[i + 1] = m[3] * r + m[4] * g + m[5] * bl; d[i + 2] = m[6] * r + m[7] * g + m[8] * bl;
    }
    x.putImageData(id, 0, 0);
  }
  if (b.blur > 0) {
    // blur = shrink then grow back smoothly (twice), sized to match the blur amount
    const px = b.blur * (cw / (im.naturalWidth * b.scale)), f = Math.max(1.5, px / 1.2);
    const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(cw / f)); t.height = Math.max(1, Math.round(ch / f));
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high';
    for (let n = 0; n < 2; n++) { tx.drawImage(c, 0, 0, t.width, t.height); x.clearRect(0, 0, cw, ch); x.drawImage(t, 0, 0, cw, ch); }
    t.width = 0;
  }
  adjCache = { key, c }; return c;
}
function render(c, k, overlay) {
  RS = k;
  c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.filter = 'none'; noShadow(c); c.letterSpacing = '0px';
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';   // big phone photos shrink cleanly (default 'low' loses detail)
  const b = S.bg;
  if (b.grad) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, b.color); g.addColorStop(1, b.color2); c.fillStyle = g; } else c.fillStyle = b.color;
  c.fillRect(0, 0, W, H);
  const im = b.img && IMG.get(b.img);
  if (im) {
    c.save();
    const f = [];
    if (b.bright != 100) f.push(`brightness(${b.bright}%)`);
    if (b.contrast != 100) f.push(`contrast(${b.contrast}%)`);
    if (b.sat != 100) f.push(`saturate(${b.sat}%)`);
    if (b.blur > 0) f.push(`blur(${b.blur * k}px)`);
    const w = im.naturalWidth * b.scale, h = im.naturalHeight * b.scale;
    let src = im;
    if (CANVAS_FILTER) c.filter = f.join(' ') || 'none';
    else if (f.length) src = adjustedBg(im, b, w * k, h * k);
    c.translate(b.x, b.y); c.rotate(rad(b.rot || 0)); c.drawImage(src, -w / 2, -h / 2, w, h);
    c.restore();
  }
  for (const L of S.layers) { if (L.hidden) continue; if (L.type === 'text') drawText(c, L); else drawImg(c, L); }
  if (overlay) drawOverlay(c);
}

const ROT_OFF = 34;
function handleR() { return (isTouch ? 22 : 12) / viewScale(); }
function drawOverlay(c) {
  const px = 1 / viewScale();
  if (S.safe) {
    c.save(); c.fillStyle = 'rgba(0,0,0,.8)'; rr(c, W - 118, H - 52, 104, 38, 5); c.fill();
    c.fillStyle = '#fff'; c.font = '600 24px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:34', W - 66, H - 33);
    c.strokeStyle = 'rgba(255,210,63,.8)'; c.lineWidth = 2 * px; c.setLineDash([8 * px, 6 * px]); c.strokeRect(W - 240, H - 80, 236, 76);
    c.restore();
  }
  if (guides) {
    c.save(); c.strokeStyle = '#ff2bd6'; c.lineWidth = 2 * px;
    if (guides.v) { c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); }
    if (guides.h) { c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); }
    c.restore();
  }
  if (S.moveBg) {
    c.save(); c.strokeStyle = '#ffd23f'; c.lineWidth = 6 * px; c.setLineDash([14 * px, 10 * px]); c.strokeRect(3 * px, 3 * px, W - 6 * px, H - 6 * px); c.restore();
    return;
  }
  const L = selLayer(); if (!L || L.hidden) return;
  c.save(); c.translate(L.x, L.y); c.rotate(rad(L.rot || 0));
  const w = L._w || 10, h = L._h || 10, r = handleR() * 0.6;
  c.strokeStyle = L.locked ? '#888' : '#2b8cff'; c.lineWidth = 2 * px; c.setLineDash([8 * px, 5 * px]); c.strokeRect(-w / 2, -h / 2, w, h); c.setLineDash([]);
  if (!L.locked) {
    const ry = -h / 2 - ROT_OFF * px;
    c.beginPath(); c.moveTo(0, -h / 2); c.lineTo(0, ry); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, ry, r, 0, Math.PI * 2); c.fill(); c.stroke();
    for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) { c.fillRect(x - r, y - r, 2 * r, 2 * r); c.strokeRect(x - r, y - r, 2 * r, 2 * r); }
  }
  c.restore();
}

let rafP = false, miniT;
function requestDraw() {
  if (rafP) return; rafP = true;
  requestAnimationFrame(() => {
    rafP = false; dualPush();
    if (ROLE === 'tools' && DUAL) return;   // the picture is on the other screen
    render(ctx, CK, true);
    clearTimeout(miniT);
    miniT = setTimeout(() => { if (mini.offsetParent) { render(mctx, mini.width / W, false); RS = CK; } }, 150);
  });
}
// iPhone Safari can throw away the picture's canvas memory (e.g. while the Photos picker is open). The picture
// then shows only the grey checker behind it. The top-left pixel is always solid once drawn, so check it and
// rebuild the canvas when it has gone see-through.
function healCanvas() {
  if (ROLE === 'tools' && DUAL) return;
  let blank;
  try { blank = (ctx.isContextLost && ctx.isContextLost()) || ctx.getImageData(0, 0, 1, 1).data[3] === 0; } catch (e) { blank = true; }
  if (blank) { const w = cv.width, h = cv.height; cv.width = 1; cv.width = w; cv.height = h; requestDraw(); }
}
const healSoon = () => [300, 1200].forEach(t => setTimeout(healCanvas, t));
cv.addEventListener('contextrestored', () => requestDraw());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { requestDraw(); healSoon(); } });
window.addEventListener('pageshow', () => { requestDraw(); healSoon(); });
window.addEventListener('focus', () => { requestDraw(); healSoon(); });
cv.addEventListener('pointerdown', healCanvas);
function sizeCanvas() {
  const k = clamp((cv.clientWidth || W) * (window.devicePixelRatio || 1) / W, 0.5, 2);
  const nk = Math.round(k * 20) / 20;
  if (nk !== CK || cv.width !== Math.round(W * nk)) { CK = nk; cv.width = Math.round(W * CK); cv.height = Math.round(H * CK); }
  requestDraw();
}

/* ---------- Pointer: drag, handles, pinch, hold-to-cut ---------- */
const ptrs = new Map(); let drag = null, pinch = null, hold = null, lastTap = { t: 0, id: null }, wheelT;
function toCanvas(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function toLocal(L, p) { const dx = p.x - L.x, dy = p.y - L.y, a = -rad(L.rot || 0); return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; }
function hitHandle(L, p) {
  const q = toLocal(L, p), px = 1 / viewScale(), r = handleR() * 1.1, w = L._w, h = L._h;
  if (Math.hypot(q.x, q.y - (-h / 2 - ROT_OFF * px)) <= r) return 'rot';
  for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) if (Math.hypot(q.x - x, q.y - y) <= r) return 'scale';
  return null;
}
function hitLayer(p) {
  for (let i = S.layers.length - 1; i >= 0; i--) {
    const L = S.layers[i]; if (L.hidden || L.locked) continue;
    const q = toLocal(L, p), m = 4 / viewScale();
    if (Math.abs(q.x) <= L._w / 2 + m && Math.abs(q.y) <= L._h / 2 + m) return L;
  }
  return null;
}
const getScale = t => (t === S.bg ? t.scale : t.type === 'text' ? t.size : t.scale);
function setScale(t, v) {
  if (t === S.bg) t.scale = clamp(v, 0.02, 10);
  else if (t.type === 'text') t.size = clamp(Math.round(v), 8, 900);
  else t.scale = clamp(v, 0.01, 20);
}
function snapRot(r, tol) { r = normAng(r); for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(r - s) < tol) return s; return Math.round(r * 10) / 10; }

cv.addEventListener('pointerdown', e => {
  isTouch = e.pointerType === 'touch';
  cv.setPointerCapture(e.pointerId);
  const p = toCanvas(e); ptrs.set(e.pointerId, p); cancelHold();
  if (ptrs.size === 2) { drag = null; startPinch(); return; }
  if (ptrs.size > 2) return;
  if (S.moveBg) {
    // Tapping a "Photo on top" while Move photo is on picks that photo instead of moving the main one.
    const h = hitLayer(p);
    if (h && isPhotoLayer(h)) {
      S.moveBg = false; select(h.id); drag = { m: 'move', L: h, p0: p, x0: h.x, y0: h.y };
      toast('Moving ' + photoName(h) + '. Pick "Main photo" in the Photo tab to move the main one again.');
      return;
    }
    drag = { m: 'bg', p0: p, x0: S.bg.x, y0: S.bg.y }; return;
  }
  const L = selLayer();
  if (L && !L.locked && !L.hidden) {
    const hh = hitHandle(L, p);
    if (hh === 'rot') { drag = { m: 'rot', L, a0: Math.atan2(p.y - L.y, p.x - L.x), r0: L.rot || 0 }; return; }
    if (hh === 'scale') { drag = { m: 'scale', L, d0: Math.hypot(p.x - L.x, p.y - L.y) || 1, s0: getScale(L) }; return; }
  }
  const hit = hitLayer(p);
  if (hit) {
    const now = performance.now();
    if (lastTap.id === hit.id && now - lastTap.t < 380 && hit.type === 'text') { openTab('text'); setTimeout(() => { const t = $('#tText'); t.focus(); t.select(); }, 60); }
    lastTap = { t: now, id: hit.id };
    if (S.sel !== hit.id) select(hit.id);
    drag = { m: 'move', L: hit, p0: p, x0: hit.x, y0: hit.y };
  } else {
    if (S.sel) select(null);
    drag = null;
    if (S.bg.img) startHold(e, p);
  }
  requestDraw();
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) {
    if (e.pointerType === 'mouse') { const p = toCanvas(e), L = selLayer(); const hh = L && !L.locked ? hitHandle(L, p) : null; cv.style.cursor = S.moveBg ? 'grab' : hh === 'rot' ? 'crosshair' : hh === 'scale' ? 'nwse-resize' : hitLayer(p) ? 'move' : 'default'; }
    return;
  }
  const p = toCanvas(e); ptrs.set(e.pointerId, p);
  if (hold && Math.hypot(e.clientX - hold.cx, e.clientY - hold.cy) > 10) cancelHold();
  if (pinch && ptrs.size >= 2) { updatePinch(); return; }
  if (!drag) return;
  if (drag.m === 'bg') { S.bg.x = drag.x0 + p.x - drag.p0.x; S.bg.y = drag.y0 + p.y - drag.p0.y; }
  else if (drag.m === 'move') {
    let nx = drag.x0 + p.x - drag.p0.x, ny = drag.y0 + p.y - drag.p0.y; const sn = 8 / viewScale(); guides = {};
    if (Math.abs(nx - W / 2) < sn) { nx = W / 2; guides.v = 1; }
    if (Math.abs(ny - H / 2) < sn) { ny = H / 2; guides.h = 1; }
    drag.L.x = Math.round(nx * 10) / 10; drag.L.y = Math.round(ny * 10) / 10;
  } else if (drag.m === 'scale') setScale(drag.L, drag.s0 * Math.hypot(p.x - drag.L.x, p.y - drag.L.y) / drag.d0);
  else if (drag.m === 'rot') drag.L.rot = snapRot(drag.r0 + (Math.atan2(p.y - drag.L.y, p.x - drag.L.x) - drag.a0) * 180 / Math.PI, e.shiftKey ? 0 : 4);
  drag.moved = true; requestDraw(); syncFields();
});
function endPtr(e) {
  ptrs.delete(e.pointerId); cancelHold();
  if (pinch && ptrs.size < 2) { pinch = null; drag = null; commit(); }
  if (ptrs.size === 0) { if (drag && drag.moved) commit(); drag = null; guides = null; requestDraw(); syncFields(); }
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('contextmenu', e => e.preventDefault());
// iPhone Safari: stop two-finger pinch from zooming the whole page instead of the text.
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

function startPinch() {
  const [a, b] = [...ptrs.values()];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let t = S.moveBg ? S.bg : selLayer();
  if (!t) { const h = hitLayer(mid); if (h) { select(h.id); t = h; } }
  if (!t || t.locked) { pinch = null; return; }
  pinch = { t, d0: Math.hypot(b.x - a.x, b.y - a.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x), m0: mid, s0: getScale(t), r0: t.rot || 0, x0: t.x, y0: t.y };
}
function updatePinch() {
  const [a, b] = [...ptrs.values()], P = pinch, t = P.t;
  setScale(t, P.s0 * Math.hypot(b.x - a.x, b.y - a.y) / P.d0);
  t.rot = snapRot(P.r0 + (Math.atan2(b.y - a.y, b.x - a.x) - P.a0) * 180 / Math.PI, 3);
  t.x = P.x0 + (a.x + b.x) / 2 - P.m0.x; t.y = P.y0 + (a.y + b.y) / 2 - P.m0.y;
  requestDraw(); syncFields();
}
cv.addEventListener('wheel', e => {
  const t = S.moveBg ? S.bg : selLayer(); if (!t || t.locked) return;
  e.preventDefault();
  const d = e.deltaY || e.deltaX;
  if (e.shiftKey || e.altKey) { t.rot = snapRot((t.rot || 0) + (d > 0 ? 2 : -2), 0); }
  else setScale(t, getScale(t) * Math.exp(-clamp(d, -200, 200) * 0.0015));
  requestDraw(); syncFields(); clearTimeout(wheelT); wheelT = setTimeout(commit, 400);
}, { passive: false });

function startHold(e, p) {
  const ring = $('#holdRing'), r = cv.getBoundingClientRect();
  ring.style.left = (e.clientX - r.left) + 'px'; ring.style.top = (e.clientY - r.top) + 'px';
  ring.classList.remove('on'); void ring.offsetWidth; ring.classList.add('on');
  hold = { p, cx: e.clientX, cy: e.clientY, timer: setTimeout(() => { const pp = hold.p; cancelHold(); ptrs.clear(); openCutFromPhoto(pp); }, 550) };
}
function cancelHold() { if (hold) { clearTimeout(hold.timer); hold = null; } $('#holdRing').classList.remove('on'); }

addEventListener('keydown', e => {
  const a = document.activeElement, typing = a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['range', 'checkbox', 'color'].includes(a.type)) || a.tagName === 'SELECT');
  if (!$('#ytModal').hidden) { if (e.key === 'Escape') $('#ytClose').click(); return; }
  if (!$('#cutModal').hidden || !$('#tagModal').hidden) { if (e.key === 'Escape') { closeCut(); $('#tagModal').hidden = true; } return; }
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    if (typing) return;
    if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (k === 'y') { e.preventDefault(); redo(); }
    else if (k === 'd') { e.preventDefault(); dupSel(); }
    return;
  }
  if (typing) return;
  const L = selLayer(); if (!L) return;
  const st = e.shiftKey ? 10 : 1;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); }
  else if (e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') {
    // ] forward one, [ back one; with Shift: all the way.
    e.preventDefault(); const i = S.layers.indexOf(L), n = S.layers.length, up = e.key === ']' || e.key === '}', all = e.key === '{' || e.key === '}';
    const j = up ? (all ? n - 1 : Math.min(n - 1, i + 1)) : (all ? 0 : Math.max(0, i - 1));
    if (j === i) { toast(up ? 'Already at the front' : 'Already at the back'); return; }
    S.layers.splice(i, 1); S.layers.splice(j, 0, L); commit(); syncUI(); requestDraw(); toast(up ? (all ? 'Brought to front' : 'Forward one') : (all ? 'Sent to back' : 'Back one'));
  }
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (e.key === 'ArrowLeft') L.x -= st; if (e.key === 'ArrowRight') L.x += st; if (e.key === 'ArrowUp') L.y -= st; if (e.key === 'ArrowDown') L.y += st;
    requestDraw(); clearTimeout(wheelT); wheelT = setTimeout(commit, 400);
  } else if (e.key === 'Escape') select(null);
});

/* ---------- Panel controls ---------- */
function openTab(name) {
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + name));
  if (name === 'style') renderPresets();
}
$$('.tabs button').forEach(b => b.onclick = () => openTab(b.dataset.tab));

function out(el) {
  const o = el.parentElement && el.parentElement.querySelector('output'); if (!o) return;
  const v = +el.value; o.textContent = (Math.abs(v) < 10 && v % 1) ? v.toFixed(2) : Math.round(v);
}
function setVal(el, v) {
  if (v === undefined || v === null) return;
  if (el.type === 'checkbox') el.checked = !!v;
  else if (document.activeElement !== el) el.value = v;
  out(el);
}
const readVal = el => el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.type === 'number') ? +el.value : el.value;
function fieldOwner(el) { return el.closest('.needText') ? 'text' : el.closest('.needImage') ? 'image' : null; }
function syncFields() {
  const L = selLayer();
  $$('[data-k]').forEach(el => { if (L && fieldOwner(el) === L.type) setVal(el, L[el.dataset.k] ?? (el.dataset.k.startsWith('crop') ? 0 : IMG_DEF[el.dataset.k] ?? TEXT_DEF[el.dataset.k])); });
  const T = photoTarget();
  $$('[data-bg]').forEach(el => { const k = el.dataset.bg; if (T === S.bg) setVal(el, S.bg[k]); else if (k in PHOTO_KEYS) setVal(el, T[k] ?? PHOTO_KEYS[k]); });
}
// "Photo on top" layers are Photo 2, Photo 3, ... The Photo tab's controls change whichever photo is picked:
// the main photo, or the photo layer that is selected.
const isPhotoLayer = L => !!L && L.type === 'image' && (!!L.photo || ((LIB.find(i => i.id === L.img) || {}).tags || []).includes('photo'));
const photoLayers = () => S.layers.filter(isPhotoLayer);
const photoTarget = () => { const L = selLayer(); return isPhotoLayer(L) ? L : S.bg; };
const photoName = L => 'Photo ' + (photoLayers().indexOf(L) + 2);
const PHOTO_KEYS = { scale: 1, rot: 0, bright: 100, contrast: 100, sat: 100 };   // controls a photo layer has too
function renderPhotoPick() {
  const list = photoLayers(), T = photoTarget();
  $('#photoPickBox').hidden = !list.length;
  $('#bBlank').textContent = T === S.bg ? 'Remove photo' : 'Remove this photo';
  document.body.classList.toggle('photoLayer', T !== S.bg);
  if (!list.length) return;
  const box = $('#photoPick'); box.innerHTML = '';
  const chip = (label, imgId, on, fn) => {
    const b = document.createElement('button'); if (on) b.className = 'on';
    const im = imgId && IMG.get(imgId); if (im) { const i = document.createElement('img'); i.src = im.src; i.alt = ''; b.append(i); }
    b.append(label); b.onclick = fn; box.append(b);
  };
  chip('Main photo', S.bg.img, T === S.bg, () => { S.moveBg = !!S.bg.img; select(null); toast(S.bg.img ? 'Main photo picked. Drag or pinch on the picture to move it.' : 'Main photo picked'); });
  list.forEach(L => chip(photoName(L), L.img, T === L, () => { S.moveBg = false; select(L.id); toast(photoName(L) + ' picked. Drag it on the picture, or use the sliders below.'); }));
  $('#photoPickNote').textContent = T === S.bg
    ? 'The controls below change the main photo.' + (S.moveBg ? ' Dragging on the picture moves it.' : ' Tap Move photo to drag it.')
    : 'The controls below change ' + photoName(T) + '. Drag it on the picture; pinch or use Zoom to size it. Crop, glow and outline are in the Library tab.';
}
function syncUI() {
  const L = selLayer();
  document.body.classList.toggle('hasText', !!L && L.type === 'text');
  document.body.classList.toggle('hasImage', !!L && L.type === 'image');
  renderPhotoPick();
  syncFields();
  if (L && L.type === 'text') $$('[data-s]').forEach(el => setVal(el, { ...BASE, ...L.style }[el.dataset.s]));
  $$('[data-tg]').forEach(b => b.classList.toggle('on', !!(L && L[b.dataset.tg])));
  $$('[data-al]').forEach(b => b.classList.toggle('on', !!L && (L.align || 'center') === b.dataset.al));
  $('#bMoveBg').classList.toggle('on', S.moveBg);
  $('#bSafe').classList.toggle('on', S.safe);
  $$('#fontList button').forEach(b => b.classList.toggle('on', !!L && L.font === b.dataset.f));
  updateFontSamples(); renderLayers();
  if ($('#tab-style').classList.contains('on')) presetsSoon();
}
function select(id) { S.sel = id; syncUI(); requestDraw(); }

$$('[data-k]').forEach(el => {
  el.addEventListener('input', () => {
    const L = selLayer(); if (!L || fieldOwner(el) !== L.type) return;
    if (el.dataset.k.startsWith('crop')) { setCrop(L, el.dataset.k, readVal(el)); el.value = L[el.dataset.k]; out(el); requestDraw(); return; }
    L[el.dataset.k] = readVal(el); out(el); requestDraw();
    if (el.dataset.k === 'text') { updateFontSamples(); presetsSoon(); }
  });
  el.addEventListener('change', commit);
});
$$('[data-s]').forEach(el => {
  el.addEventListener('input', () => { const L = selLayer(); if (!L || L.type !== 'text') return; L.style[el.dataset.s] = readVal(el); out(el); requestDraw(); });
  el.addEventListener('change', commit);
});
$$('[data-bg]').forEach(el => {
  el.addEventListener('input', () => {
    const T = photoTarget(), k = el.dataset.bg;
    if (T !== S.bg && !(k in PHOTO_KEYS)) return;
    T[k] = readVal(el); out(el); requestDraw();
  });
  el.addEventListener('change', commit);
});
$$('[data-tg]').forEach(b => b.onclick = () => { const L = selLayer(); if (!L || L.type !== 'text') return; L[b.dataset.tg] = !L[b.dataset.tg]; commit(); syncUI(); requestDraw(); });
$$('[data-al]').forEach(b => b.onclick = () => { const L = selLayer(); if (!L || L.type !== 'text') return; L.align = b.dataset.al; commit(); syncUI(); requestDraw(); });
$('#bArc0').onclick = e => { e.preventDefault(); const L = selLayer(); if (L) { L.arc = 0; commit(); syncFields(); requestDraw(); } };
$('#bRot0').onclick = e => { e.preventDefault(); const L = selLayer(); if (L) { L.rot = 0; commit(); syncFields(); requestDraw(); } };
// Crop one side, keeping the rest of the picture where it is on the thumbnail.
function cropCenter(L) {
  const im = IMG.get(L.img); if (!im) return { x: 0, y: 0 };
  const iw = im.naturalWidth * L.scale, ih = im.naturalHeight * L.scale;
  let x = ((L.cropL || 0) - (L.cropR || 0)) / 200 * iw; const y = ((L.cropT || 0) - (L.cropB || 0)) / 200 * ih;
  if (L.flip) x = -x;
  const a = rad(L.rot || 0); return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}
function setCrop(L, k, v) {
  const other = { cropL: 'cropR', cropR: 'cropL', cropT: 'cropB', cropB: 'cropT' }[k];
  v = Math.max(0, Math.min(v, 90 - (L[other] || 0)));
  const before = cropCenter(L); L[k] = v; const after = cropCenter(L);
  L.x += after.x - before.x; L.y += after.y - before.y;
}
$('#bCropReset').onclick = () => {
  const L = selLayer(); if (!L || L.type !== 'image') return;
  for (const k of ['cropL', 'cropR', 'cropT', 'cropB']) setCrop(L, k, 0);
  commit(); syncFields(); requestDraw();
};
$('#bImgAdjReset').onclick = () => {
  const L = selLayer(); if (!L || L.type !== 'image') return;
  L.bright = L.contrast = L.sat = 100; commit(); syncFields(); requestDraw();
};
// Quick glow colours (tap one: sets the colour and turns the glow on if it was off).
for (const col of ['#ffd23f', '#ff8a1f', '#ff3b3b', '#ff4fd8', '#8a5cff', '#2ad4ff', '#38e07b', '#ffffff']) {
  const b = document.createElement('button'); b.className = 'sw'; b.style.background = col; b.title = 'Glow ' + col;
  b.onclick = () => { const L = selLayer(); if (!L || L.type !== 'image') return; L.glowC = col; if (!(L.glow > 0)) L.glow = 25; commit(); syncFields(); requestDraw(); };
  $('#glowSw').append(b);
}
$('#bFlip').onclick =() => { const L = selLayer(); if (L && L.type === 'image') { L.flip = !L.flip; commit(); requestDraw(); } };

function addText() {
  const n = S.layers.filter(l => l.type === 'text').length;
  const L = { id: uid(), type: 'text', text: 'YOUR TEXT', font: S.lastFont, size: 130, x: W / 2, y: clamp(150 + n * 160, 100, H - 100), rot: 0,
    bold: false, italic: false, underline: false, vertical: false, upper: true, align: 'center', letter: 0, lineH: 1, style: clone(S.lastStyle) };
  S.layers.push(L); select(L.id); commit(); openTab('text');
  setTimeout(() => { const t = $('#tText'); t.focus(); t.select(); }, 60);
}
$('#bAddText').onclick = addText;
function dupSel() {
  const L = selLayer(); if (!L) return;
  const c = clone(L); c.id = uid(); c.x += 30; c.y += 30; delete c.locked;
  S.layers.splice(S.layers.indexOf(L) + 1, 0, c); select(c.id); commit();
}
function delSel() { const L = selLayer(); if (!L) return; S.layers.splice(S.layers.indexOf(L), 1); select(null); commit(); }
$('#bDup').onclick = dupSel; $('#bDel').onclick = delSel;
$('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
$('#bSafe').onclick = () => { S.safe = !S.safe; syncUI(); requestDraw(); };

/* ---------- Fonts panel ---------- */
function buildFonts() {
  const box = $('#fontList'); box.innerHTML = '';
  for (const F of FONTS) {
    const b = document.createElement('button'); b.dataset.f = F.f;
    b.innerHTML = '<span class="fs"></span><span class="fn"></span>';
    const fs = b.querySelector('.fs'); fs.style.fontFamily = `"${F.f}"`; fs.style.fontWeight = F.w;
    b.querySelector('.fn').textContent = F.f + (F.custom ? ' (mine)' : '');
    b.onclick = () => { const L = selLayer(); if (!L || L.type !== 'text') return; L.font = F.f; commit(); syncUI(); requestDraw(); presetsSoon(); };
    box.appendChild(b);
  }
  updateFontSamples(); syncUI();
}
function updateFontSamples() {
  const L = selLayer(); let s = (L && L.type === 'text' ? L.text : 'Thumbnail').split('\n')[0].slice(0, 16) || 'Aa';
  if (L && L.upper) s = s.toUpperCase();
  $$('#fontList .fs').forEach(e => { if (e.textContent !== s) e.textContent = s; });
}
$('#fFont').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const name = f.name.replace(/\.[^.]+$/, '').replace(/[^\w \-]/g, '').slice(0, 40) || 'My font';
  try { await addFontFace(name, f); await DB.put('fonts', { id: uid(), name, blob: f }); buildFonts(); toast('Font added: ' + name); }
  catch (err) { toast('That font file could not be read.'); }
};
async function addFontFace(name, blob) {
  const ff = new FontFace(name, await blob.arrayBuffer()); await ff.load(); document.fonts.add(ff);
  if (!FONTS.find(x => x.f === name)) FONTS.push({ f: name, w: 400, custom: 1 });
}

/* ---------- Style panel ---------- */
let presetT;
function presetsSoon() { clearTimeout(presetT); presetT = setTimeout(renderPresets, 200); }
function drawSample(c, style, font, word) {
  const x = c.getContext('2d'); const keep = RS; RS = 1;
  const T = { type: 'text', text: word, font, size: 100, x: c.width / 2, y: c.height / 2, rot: 0, upper: true, lineH: 1, letter: 0, align: 'center', style };
  x.save(); x.globalAlpha = 0; drawText(x, T); x.restore();
  T.size = 100 * Math.min((c.width - 24) / T._w, (c.height - 14) / T._h);
  x.clearRect(0, 0, c.width, c.height); drawText(x, T); RS = keep;
}
function styleTile(item, del) {
  const L = selLayer(); const font = L && L.type === 'text' ? L.font : S.lastFont;
  const word = (((L && L.type === 'text' ? L.text : '') || 'WOW').trim().split(/\s+/)[0] || 'WOW').slice(0, 7).toUpperCase();
  const d = document.createElement('div'); d.className = 'st';
  const c = document.createElement('canvas'); c.width = 200; c.height = 90; drawSample(c, item.style, font, word);
  const sp = document.createElement('span'); sp.textContent = item.name;
  d.append(c, sp);
  d.onclick = e => { if (e.target.classList.contains('x')) return; const L2 = selLayer(); if (!L2 || L2.type !== 'text') return; L2.style = { ...BASE, ...clone(item.style) }; commit(); syncUI(); requestDraw(); };
  if (del) { const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.title = 'Delete this style'; x.onclick = async () => { if (!confirm('Delete style "' + item.name + '"?')) return; await DB.del('styles', item.id); MYSTYLES = MYSTYLES.filter(s => s.id !== item.id); renderPresets(); }; d.append(x); }
  return d;
}
function renderPresets() {
  const g = $('#presetGrid'), m = $('#myStyleGrid');
  g.replaceChildren(...PRESETS.map(p => styleTile(p, false)));
  m.replaceChildren(...MYSTYLES.map(p => styleTile(p, true)));
  if (!MYSTYLES.length) { const n = document.createElement('p'); n.className = 'note'; n.textContent = 'Tweak a style below, then save it here.'; m.append(n); }
}
$('#bSaveStyle').onclick = async () => {
  const L = selLayer(); if (!L || L.type !== 'text') return;
  const name = prompt('Name this style', 'My style ' + (MYSTYLES.length + 1)); if (!name) return;
  const it = { id: uid(), name, style: clone(L.style), font: L.font, added: Date.now() };
  await DB.put('styles', it); MYSTYLES.push(it); renderPresets(); toast('Style saved');
};

/* ---------- Photo panel ---------- */
function blobImg(blob) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); }); }
// iPhone HEIC/HEIF photos: Safari reads them itself, Chrome and Android do not.
// Then the decoder in vendor/ (heic-to, LGPL-3.0) is loaded once, only when needed, and turns the photo into a JPEG.
let heicLib = null;
function loadHeic() {
  return heicLib || (heicLib = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'vendor/heic-to.js';
    s.onload = () => window.HeicTo ? res(window.HeicTo) : rej(new Error('no HeicTo'));
    s.onerror = () => { heicLib = null; rej(new Error('HEIC decoder did not load')); };
    document.head.appendChild(s);
  }));
}
async function looksHeic(blob) {
  if (/hei[cf]/i.test(blob.type || '') || /\.(heic|heif)$/i.test(blob.name || '')) return true;
  try { const s = String.fromCharCode(...new Uint8Array(await blob.slice(4, 12).arrayBuffer())); return s.startsWith('ftyp') && /^(hei|hev|mif1|msf1)/.test(s.slice(4)); } catch (e) { return false; }
}
async function decodeImage(blob) {
  try { const b = await createImageBitmap(blob); return { src: b, w: b.width, h: b.height, done: () => b.close && b.close() }; } catch (e) {}
  try { const i = await blobImg(blob); return { src: i, w: i.naturalWidth, h: i.naturalHeight, done: () => URL.revokeObjectURL(i.src) }; }
  catch (e) {
    if (!(await looksHeic(blob))) throw e;
    toast('Opening iPhone photo (HEIC)…');
    const H = await loadHeic();
    return decodeImage(await H({ blob, type: 'image/jpeg', quality: 0.95 }));
  }
}
async function shrink(blob, max, type, q = 0.93) {
  const { src, w, h, done } = await decodeImage(blob);
  const k = Math.min(1, max / Math.max(w, h));
  if (k === 1 && blob.type === type) { done(); return blob; }
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); done();
  const out = await new Promise(r => c.toBlob(r, type, q));
  c.width = c.height = 0;   // iPhone: give the canvas memory back straight away
  if (!out) throw new Error('toBlob gave nothing');
  return out;
}
// Fill = cover the whole thumbnail, Fit = show the whole photo. Works on the main photo or a photo layer.
function fitPhoto(t, mode) {
  const im = IMG.get(t.img); if (!im) return;
  const a = rad(t.rot || 0), iw = Math.abs(im.naturalWidth * Math.cos(a)) + Math.abs(im.naturalHeight * Math.sin(a)), ih = Math.abs(im.naturalWidth * Math.sin(a)) + Math.abs(im.naturalHeight * Math.cos(a));
  t.scale = +(mode === 'fit' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih)).toFixed(4);
  t.x = W / 2; t.y = H / 2;
}
const fitBg = mode => fitPhoto(S.bg, mode);
async function setPhoto(file) {
  try {
    const blob = await shrink(file, LOWMEM ? 2560 : 3840, 'image/jpeg');
    const id = 'photo:' + uid(); IMG.set(id, await blobImg(blob));
    photoBlob = blob; photoId = id; S.bg.img = id; fitBg('fill'); commit(); syncUI(); requestDraw();
    autosave(true);   // the other screen loads the new photo from storage
    healSoon();
    { const pi = IMG.get(id), pw = pi.naturalWidth, ph = pi.naturalHeight;
      toast(Math.max(pw, ph) < 1900 ? `This photo is only ${pw} × ${ph}, so it will look soft. Use the original from the camera, not a copy sent by chat app.` : `Photo in (${pw} × ${ph}). Hold on an object to cut it out.`); }
    setTimeout(preEncodePhoto, 600);
  } catch (e) { toast('That picture could not be opened.'); }
}
$('#fPhoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) setPhoto(f); };
$('#bBlank').onclick = () => {
  const T = photoTarget();
  if (T !== S.bg) {
    const name = photoName(T); S.layers = S.layers.filter(l => l !== T); S.sel = null; commit(); syncUI(); requestDraw();
    toast(name + ' removed. Undo brings it back.'); return;
  }
  if (!S.bg.img) { toast('There is no photo to remove'); return; }
  S.bg.img = null; photoBlob = null; S.moveBg = false; commit(); syncUI(); requestDraw();
  toast('Photo removed. Your cut-outs and text stay. Undo brings it back.');
};
$('#bFill').onclick = () => { fitPhoto(photoTarget(), 'fill'); commit(); syncFields(); requestDraw(); };
const turnBg = d => {
  const T = photoTarget();
  if (T !== S.bg) { T.rot = d == null ? 0 : normAng((T.rot || 0) + d); commit(); syncFields(); requestDraw(); return; }
  S.bg.rot = d == null ? 0 : normAng((S.bg.rot || 0) + d); fitBg('fill'); commit(); syncFields(); requestDraw(); clearTimeout(turnBg.t); turnBg.t = setTimeout(preEncodePhoto, 1500); };
$('#bTurnL').onclick = () => turnBg(-90);
$('#bTurnR').onclick = () => turnBg(90);
$('#bTurn0').onclick = e => { e.preventDefault(); turnBg(null); };
$('#bFit').onclick = () => { fitPhoto(photoTarget(), 'fit'); commit(); syncFields(); requestDraw(); };
$('#bMoveBg').onclick = () => { S.moveBg = !S.moveBg; if (S.moveBg) S.sel = null; syncUI(); requestDraw(); toast(S.moveBg ? 'Drag / pinch / wheel now moves the photo' : 'Photo locked'); };
const stage = $('#stage');
stage.addEventListener('dragover', e => { e.preventDefault(); $('#drop').classList.add('on'); });
stage.addEventListener('dragleave', e => { if (e.target === $('#drop')) $('#drop').classList.remove('on'); });
stage.addEventListener('drop', e => { e.preventDefault(); $('#drop').classList.remove('on'); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) setPhoto(f); });
document.addEventListener('paste', e => {
  const it = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/')); if (!it) return;
  e.preventDefault(); setPhoto(it.getAsFile());
});

/* ---------- Library (logos, cut-outs, arrows) ---------- */
let tagFilter = null, editItem = null;
const parseTags = s => [...new Set((s || '').split(',').map(t => t.trim().toLowerCase()).filter(Boolean))];
async function addLibItem(blob, name, tags) {
  const it = { id: 'lib:' + uid(), name, tags, blob, added: Date.now() };
  IMG.set(it.id, await blobImg(blob)); await DB.put('logos', it); LIB.unshift(it); renderLib(); return it;
}
function renderLib() {
  const q = $('#libSearch').value.trim().toLowerCase();
  const tags = [...new Set(LIB.flatMap(i => i.tags || []))].sort();
  if (tagFilter && !tags.includes(tagFilter)) tagFilter = null;
  $('#tagBar').replaceChildren(...tags.map(t => { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('on', t === tagFilter); b.onclick = () => { tagFilter = tagFilter === t ? null : t; renderLib(); }; return b; }));
  const list = LIB.filter(i => (!tagFilter || (i.tags || []).includes(tagFilter)) && (!q || i.name.toLowerCase().includes(q) || (i.tags || []).some(t => t.includes(q))));
  const grid = $('#libGrid');
  grid.replaceChildren(...list.map(it => {
    const d = document.createElement('div'); d.className = 'li'; d.title = it.name + ((it.tags || []).length ? ' — ' + it.tags.join(', ') : '');
    const im = document.createElement('img'); im.src = IMG.get(it.id)?.src || ''; im.alt = '';
    const sp = document.createElement('span'); sp.textContent = it.name;
    const e = document.createElement('button'); e.className = 'e'; e.textContent = '✎'; e.title = 'Name, tags, delete';
    e.onclick = ev => { ev.stopPropagation(); openTagEditor(it); };
    d.append(im, sp, e); d.onclick = () => addImageLayer(it); return d;
  }));
  if (!list.length) { const n = document.createElement('p'); n.className = 'note'; n.textContent = LIB.length ? 'Nothing matches.' : 'Your library is empty. Add logos, or hold on a photo to cut something out.'; grid.append(n); }
}
$('#libSearch').oninput = renderLib;
function addImageLayer(it, share) {
  const im = IMG.get(it.id); if (!im) return;
  const s = share ? Math.min(W * share / im.naturalWidth, H * share / im.naturalHeight) : Math.min(W * 0.35 / im.naturalWidth, H * 0.45 / im.naturalHeight);
  const L = { id: uid(), type: 'image', img: it.id, name: it.name, x: W / 2, y: H / 2, scale: +s.toFixed(4), rot: 0, opacity: 1, outline: 0, outlineC: '#ffffff', shadow: 0, flip: false };
  if (share) { L.photo = true; S.moveBg = false; }   // "Photo on top": Photo 2, 3... in the Photo tab
  S.layers.push(L); select(L.id); commit(); toast('Added. Drag it into place.');
}
$('#fLogo').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  const tags = parseTags(prompt(`Tags for ${files.length > 1 ? 'these ' + files.length + ' images' : 'this image'}? (optional, comma separated, e.g. console logo, nintendo)`, '') || '');
  for (const f of files) {
    try { const blob = await shrink(f, 1600, 'image/png'); await addLibItem(blob, f.name.replace(/\.[^.]+$/, '').slice(0, 40), tags); }
    catch (err) { toast('Skipped ' + f.name); }
  }
  toast('Added to library');
};
// A second (third…) photo on top of the background: goes in the library tagged "photo" so it survives a reload,
// then lands on the canvas as a layer you can move, size, crop, glow and order like any sticker.
$('#fOverlay').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  for (const f of files) {
    try {
      const png = f.type === 'image/png' || f.type === 'image/webp' || f.type === 'image/gif';
      const blob = await shrink(f, LOWMEM ? 1920 : 2560, png ? 'image/png' : 'image/jpeg', 0.92);
      const it = await addLibItem(blob, f.name.replace(/\.[^.]+$/, '').slice(0, 40), ['photo']);
      addImageLayer(it, 0.5);
    } catch (err) { toast('Could not open ' + f.name); }
  }
  const last = photoLayers().slice(-1)[0];
  toast((last ? photoName(last) : 'Photo') + ' added. Drag it on the picture. Pick which photo to change at the top of the Photo tab.');
};
function openTagEditor(it) {
  editItem = it; $('#tagImg').src = IMG.get(it.id)?.src || ''; $('#tagName').value = it.name; $('#tagTags').value = (it.tags || []).join(', ');
  $('#tagModal').hidden = false;
}
$('#tagCancel').onclick = () => { $('#tagModal').hidden = true; };
$('#tagOk').onclick = async () => {
  const it = editItem; it.name = $('#tagName').value.trim() || it.name; it.tags = parseTags($('#tagTags').value);
  await DB.put('logos', it); $('#tagModal').hidden = true; renderLib();
};
$('#tagDel').onclick = async () => {
  const it = editItem; const used = S.layers.some(l => l.img === it.id);
  if (!confirm(`Delete "${it.name}" from your library?` + (used ? ' It is on the current thumbnail too and will show as missing.' : ''))) return;
  await DB.del('logos', it.id); LIB = LIB.filter(x => x.id !== it.id); $('#tagModal').hidden = true; renderLib(); requestDraw();
};

/* Built-in arrows and a highlight ring, added once on first run */
async function seedBuiltins() {
  if (await DB.get('state', 'seeded')) return;
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return new Promise(r => c.toBlob(r, 'image/png')); };
  const arrowPts = [[30, 115], [390, 115], [390, 40], [575, 150], [390, 260], [390, 185], [30, 185]];
  const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
  const items = [
    ['Arrow orange', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); x.lineWidth = 34; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 16; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#ff8a1f'; x.fill(); })],
    ['Arrow red', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); x.lineWidth = 18; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#e31b23'; x.fill(); })],
    ['Curved arrow', ['arrow'], await mk(520, 420, x => {
      const curve = () => { x.beginPath(); x.moveTo(60, 370); x.quadraticCurveTo(70, 110, 360, 110); };
      curve(); x.lineWidth = 62; x.strokeStyle = '#000'; x.stroke(); curve(); x.lineWidth = 38; x.strokeStyle = '#ffd23f'; x.stroke();
      poly(x, [[345, 25], [495, 112], [345, 200]]); x.lineWidth = 14; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#ffd23f'; x.fill();
    })],
    ['Highlight ring', ['circle', 'arrow'], await mk(520, 340, x => {
      x.beginPath(); x.ellipse(260, 170, 225, 135, -0.08, 0, Math.PI * 2); x.lineWidth = 40; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 22; x.strokeStyle = '#e31b23'; x.stroke();
    })]
  ];
  for (const [n, t, b] of items.reverse()) await addLibItem(b, n, t);
  await DB.put('state', { id: 'seeded', at: Date.now() });
}
// Second set of built-in shapes (added 2026-11-30). Runs once, on top of the first set.
async function seedShapes2() {
  if (await DB.get('state', 'seeded2')) return;
  try { await Promise.race([document.fonts.load('400 100px Anton'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return new Promise(r => c.toBlob(r, 'image/png')); };
  const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
  const outlined = (x, fill, out = '#000', ow = 30, inner = '#fff', iw = 14) => { x.lineWidth = ow; x.strokeStyle = out; x.stroke(); if (inner) { x.lineWidth = iw; x.strokeStyle = inner; x.stroke(); } x.fillStyle = fill; x.fill(); };
  const arrowPts = [[30, 115], [390, 115], [390, 40], [575, 150], [390, 260], [390, 185], [30, 185]];
  const star = (x, cx, cy, n, r1, r2, rot = -Math.PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); };
  const word = (x, t, cx, cy, size, fill, out = '#000', ow = 16) => { x.font = `${size}px Anton, Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = ow; x.strokeStyle = out; x.strokeText(t, cx, cy); x.fillStyle = fill; x.fillText(t, cx, cy); };
  const marker = (x, draw, col, w) => { draw(); x.lineWidth = w + 14; x.strokeStyle = '#000'; x.stroke(); draw(); x.lineWidth = w; x.strokeStyle = col; x.stroke(); };
  const items = [
    ['Arrow green', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); outlined(x, '#22c55e'); })],
    ['Arrow yellow', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); outlined(x, '#ffd23f'); })],
    ['Arrow white', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); outlined(x, '#ffffff', '#000', 22, null); })],
    ['Arrow blue', ['arrow'], await mk(610, 300, x => { poly(x, arrowPts); outlined(x, '#2b8cff'); })],
    ['Hand-drawn arrow', ['arrow', 'marker'], await mk(560, 360, x => {
      marker(x, () => { x.beginPath(); x.moveTo(40, 300); x.bezierCurveTo(120, 220, 250, 260, 330, 170); x.bezierCurveTo(380, 110, 420, 90, 470, 70); }, '#e31b23', 26);
      marker(x, () => { x.beginPath(); x.moveTo(380, 50); x.lineTo(485, 62); x.lineTo(440, 160); }, '#e31b23', 26);
    })],
    ['Double arrow', ['arrow', 'vs'], await mk(700, 300, x => { poly(x, [[25, 150], [170, 40], [170, 110], [530, 110], [530, 40], [675, 150], [530, 260], [530, 190], [170, 190], [170, 260]]); outlined(x, '#ff8a1f'); })],
    ['Circle ring yellow', ['circle', 'highlight'], await mk(520, 520, x => { x.beginPath(); x.arc(260, 260, 220, 0, 7); x.lineWidth = 44; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 26; x.strokeStyle = '#ffd23f'; x.stroke(); })],
    ['Hand-drawn circle', ['circle', 'highlight', 'marker'], await mk(560, 380, x => {
      marker(x, () => { x.beginPath(); for (let i = 0; i <= 64; i++) { const a = -0.6 + i / 64 * Math.PI * 2.15, r = 1 + i / 64 * 0.08; x[i ? 'lineTo' : 'moveTo'](280 + 230 * r * Math.cos(a), 190 + 145 * r * Math.sin(a)); } }, '#e31b23', 18);
    })],
    ['Highlight box', ['box', 'highlight'], await mk(620, 380, x => { x.beginPath(); x.roundRect(30, 30, 560, 320, 28); x.lineWidth = 40; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 22; x.strokeStyle = '#e31b23'; x.stroke(); })],
    ['Glow ring', ['circle', 'highlight', 'glow'], await mk(560, 560, x => { x.shadowColor = '#ffd23f'; x.shadowBlur = 50; x.beginPath(); x.arc(280, 280, 200, 0, 7); x.lineWidth = 22; x.strokeStyle = '#fff3b0'; for (let i = 0; i < 3; i++) x.stroke(); })],
    ['Underline swoosh', ['underline', 'marker'], await mk(700, 180, x => { marker(x, () => { x.beginPath(); x.moveTo(40, 120); x.quadraticCurveTo(350, 40, 660, 95); }, '#e31b23', 30); })],
    ['Red X', ['mark', 'no', 'wrong'], await mk(400, 400, x => { marker(x, () => { x.beginPath(); x.moveTo(70, 70); x.lineTo(330, 330); x.moveTo(330, 70); x.lineTo(70, 330); }, '#e31b23', 60); })],
    ['Green tick', ['mark', 'yes', 'right'], await mk(440, 380, x => { marker(x, () => { x.beginPath(); x.moveTo(60, 200); x.lineTo(170, 310); x.lineTo(380, 70); }, '#22c55e', 60); })],
    ['Exclamation badge', ['badge', 'mark'], await mk(360, 360, x => { x.beginPath(); x.arc(180, 180, 160, 0, 7); outlined(x, '#e31b23', '#000', 24, '#fff', 12); word(x, '!', 180, 190, 250, '#fff', '#000', 14); })],
    ['Question badge', ['badge', 'mark'], await mk(360, 360, x => { x.beginPath(); x.arc(180, 180, 160, 0, 7); outlined(x, '#2b8cff', '#000', 24, '#fff', 12); word(x, '?', 180, 190, 240, '#fff', '#000', 14); })],
    ['Starburst', ['badge', 'burst', 'shape'], await mk(520, 520, x => { star(x, 260, 260, 16, 240, 175); outlined(x, '#ffd23f', '#000', 22, '#fff', 10); })],
    ['NEW burst', ['badge', 'burst', 'new'], await mk(520, 520, x => { star(x, 260, 260, 16, 240, 175); outlined(x, '#e31b23', '#000', 22, '#fff', 10); x.save(); x.translate(260, 265); x.rotate(-0.2); word(x, 'NEW!', 0, 0, 150, '#fff', '#000', 18); x.restore(); })],
    ['VS badge', ['badge', 'vs'], await mk(420, 420, x => { star(x, 210, 210, 10, 200, 150, -0.3); outlined(x, '#ff8a1f', '#000', 22, '#fff', 10); word(x, 'VS', 210, 220, 170, '#fff', '#000', 18); })],
    ['Lightning bolt', ['shape', 'bolt', 'fast'], await mk(320, 520, x => { poly(x, [[200, 20], [40, 300], [150, 300], [100, 500], [290, 200], [175, 200], [250, 20]]); outlined(x, '#ffd23f'); })],
    ['Star', ['shape', 'star', 'rating'], await mk(440, 420, x => { star(x, 220, 225, 5, 200, 85); outlined(x, '#ffd23f'); })],
    ['Speech bubble', ['bubble', 'shape'], await mk(620, 460, x => { x.beginPath(); x.ellipse(310, 190, 270, 160, 0, 0.3, Math.PI * 2 + 0.1); x.lineTo(140, 430); x.closePath(); outlined(x, '#ffffff', '#000', 22, null); })],
    ['Ribbon banner', ['banner', 'shape'], await mk(760, 260, x => {
      poly(x, [[20, 70], [110, 70], [110, 210], [20, 210], [60, 140]]); outlined(x, '#a8141b', '#000', 16, null);
      poly(x, [[740, 70], [650, 70], [650, 210], [740, 210], [700, 140]]); outlined(x, '#a8141b', '#000', 16, null);
      x.beginPath(); x.rect(90, 40, 580, 150); outlined(x, '#e31b23', '#000', 18, '#fff', 8);
    })],
    ['Badge #1 gold', ['badge', 'number', 'rank'], await mk(360, 360, x => { star(x, 180, 180, 20, 170, 150); outlined(x, '#ffcc33', '#000', 20, '#fff6c2', 8); word(x, '1', 180, 192, 200, '#fff', '#000', 16); })],
    ['Badge #2 silver', ['badge', 'number', 'rank'], await mk(360, 360, x => { star(x, 180, 180, 20, 170, 150); outlined(x, '#c9d1d9', '#000', 20, '#fff', 8); word(x, '2', 180, 192, 200, '#fff', '#000', 16); })],
    ['Badge #3 bronze', ['badge', 'number', 'rank'], await mk(360, 360, x => { star(x, 180, 180, 20, 170, 150); outlined(x, '#cd7f32', '#000', 20, '#ffd9b3', 8); word(x, '3', 180, 192, 200, '#fff', '#000', 16); })],
  ];
  for (const [n, t, b] of items.reverse()) await addLibItem(b, n, ['shape', ...t]);
  await DB.put('state', { id: 'seeded2', at: Date.now() });
}

// Third set (2026-12-22): swooping arrows. Runs once.
async function seedShapes3() {
  if (await DB.get('state', 'seeded3')) return;
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return new Promise(r => c.toBlob(r, 'image/png')); };
  // tapered swoop: thin tail, thick end, arrow head; white then black outline like YouTube thumbnails
  const swoop = (x, col, P) => {
    const B = (t, i) => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i];
    const L = [], R = [], N = 60;
    for (let k = 0; k <= N; k++) { const t = k / N, px = B(t, 0), py = B(t, 1), e = Math.min(1, t + 0.01), b = Math.max(0, t - 0.01);
      let tx = B(e, 0) - B(b, 0), ty = B(e, 1) - B(b, 1); const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
      const w = 10 + 26 * t; L.push([px - ty * w, py + tx * w]); R.push([px + ty * w, py - tx * w]); }
    const ex = P[3][0], ey = P[3][1]; let tx = P[3][0] - P[2][0], ty = P[3][1] - P[2][1]; const m = Math.hypot(tx, ty); tx /= m; ty /= m;
    const hw = 95, hl = 130;
    x.beginPath(); L.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b));
    x.lineTo(ex - ty * hw, ey + tx * hw); x.lineTo(ex + tx * hl, ey + ty * hl); x.lineTo(ex + ty * hw, ey - tx * hw);
    for (let i = R.length - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); x.closePath();
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 16; x.shadowOffsetY = 8;
    x.lineWidth = 36; x.strokeStyle = '#000'; x.stroke(); x.shadowColor = 'transparent';
    x.lineWidth = 18; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = col; x.fill();
  };
  const down = [[110, 40], [30, 300], [170, 400], [360, 400]];
  const items = [
    ['Swoop arrow red', ['arrow', 'curve', 'swoop'], await mk(560, 520, x => swoop(x, '#e8141c', down))],
    ['Swoop arrow yellow', ['arrow', 'curve', 'swoop'], await mk(560, 520, x => swoop(x, '#ffd23f', down))],
    ['Swoop arrow up red', ['arrow', 'curve', 'swoop'], await mk(560, 520, x => swoop(x, '#e8141c', [[60, 470], [80, 200], [220, 110], [370, 140]]))],
  ];
  for (const [n, t, b] of items.reverse()) await addLibItem(b, n, ['shape', ...t]);
  await DB.put('state', { id: 'seeded3', at: Date.now() });
}

/* ---------- Hold to cut out (Segment Anything, runs on this device) ---------- */
const Cut = { src: null, pts: [], rect: null, rectPt: null, cands: null, pick: null, strokes: [], hist: [], maskCv: null, inputs: null, emb: null, mode: 'add', token: 0, box: null, drag: null, hover: null };
let samP = null, samForceWasm = false;
const LOWMEM = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const HIRES = LOWMEM ? 2400 : 4096; // biggest side of a saved sticker
const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6';
const SAM_ID = 'Xenova/slimsam-77-uniform';
function cutStatus(t) { $('#cutStatus').textContent = t; }
function getSam() {
  if (!samP) {
    samP = (async () => {
      const T = await import(TRANSFORMERS);
      if (LOWMEM) try { T.env.backends.onnx.wasm.numThreads = 1; } catch (e) {}
      const progress_callback = p => { if (p.status === 'progress' && p.progress != null) cutStatus(`First-time download of the cut-out tool… ${Math.round(p.progress)}%`); };
      let model = null, device = 'wasm';
      let gpuOk = false;
      if (navigator.gpu && !samForceWasm && !LOWMEM) { try { gpuOk = !!(await navigator.gpu.requestAdapter()); } catch (e) {} }
      if (gpuOk) {
        try { model = await T.SamModel.from_pretrained(SAM_ID, { device: 'webgpu', dtype: 'fp32', progress_callback }); device = 'webgpu'; }
        catch (e) { console.warn('WebGPU cut-out failed, using CPU', e); model = null; }
      }
      if (!model) model = await T.SamModel.from_pretrained(SAM_ID, { device: 'wasm', dtype: 'q8', progress_callback });
      const processor = await T.AutoProcessor.from_pretrained(SAM_ID);
      return { T, model, processor, device };
    })();
    samP.catch(() => { samP = null; });
  }
  return samP;
}
// Android app: the heavy "look at the picture" step runs natively (64-bit, all CPU cores).
let nativeSam = !!(window.RGFAndroid && RGFAndroid.samNative), nativeWait = null, nativeId = 0;
window.rgfSamProgress = p => cutStatus(`First-time download of the cut-out tool… ${p}%`);
window.rgfSamDone = (id, meta) => { if (nativeWait && nativeWait.id === id) nativeWait.ok(meta); };
window.rgfSamFail = (id, msg) => { if (nativeWait && nativeWait.id === id) nativeWait.no(new Error(msg)); };
async function samEncodeNative(tok) {
  const sam = await getSam(); if (tok !== Cut.token) return;
  const W0 = Cut.src.width, H0 = Cut.src.height, k = 1024 / Math.max(W0, H0), w = Math.round(W0 * k), h = Math.round(H0 * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(Cut.src, 0, 0, w, h);
  const b64 = await blobB64(new Blob([x.getImageData(0, 0, w, h).data])); c.width = 0;
  cutStatus('Looking at the picture…');
  const id = ++nativeId;
  const meta = await new Promise((ok, no) => { nativeWait = { id, ok, no }; RGFAndroid.samEncode(id, b64, w, h); });
  nativeWait = null; if (tok !== Cut.token) return;
  const emb = {};
  for (const [name, dims] of Object.entries(meta)) {
    if (name === 'ms') continue;
    const buf = await (await fetch('/sam/' + id + '/' + name)).arrayBuffer();
    emb[name] = new sam.T.Tensor('float32', new Float32Array(buf), dims);
  }
  RGFAndroid.samFree(); console.log('native cut-out look took', meta.ms, 'ms');
  if (tok !== Cut.token) return;
  Cut.inputs = { original_sizes: [[H0, W0]], reshaped_input_sizes: [[h, w]] }; Cut.emb = emb;
}
async function samEncode(tok) {
  if (nativeSam) {
    try { return await samEncodeNative(tok); }
    catch (e) { console.warn('native cut-out failed, using the web version', e); nativeSam = false; }
  }
  // Same photo as last time (or read ahead in the background)? Then it is ready straight away.
  const key = Cut.embKey;
  if (key && embCache && embCache.key === key) { const r = await embCache.p.catch(() => null); if (r) { if (tok !== Cut.token) return; Cut.inputs = r.inputs; Cut.emb = r.emb; return; } }
  cutStatus('Looking at the picture…');
  const p = encodeCanvas(Cut.src);
  if (key) embCache = { key, p };
  const r = await p; if (tok !== Cut.token) return;
  Cut.inputs = r.inputs; Cut.emb = r.emb;
  try { localStorage.setItem('rgfCutUsed', '1'); } catch (e) {}
}
// Web version of "look at the whole picture" (the slow half). One at a time.
let embCache = null, encChain = Promise.resolve();
function encodeCanvas(cv) {
  const run = async () => {
    let sam = await getSam();
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const url = URL.createObjectURL(blob);
    try {
      const image = await sam.T.RawImage.read(url);
      const inputs = await sam.processor(image);
      let emb;
      // Some graphics drivers return broken numbers (NaN) instead of failing; check, and redo on the CPU if so.
      const broken = e => { const d = e && e.image_embeddings && e.image_embeddings.data; if (!d) return false; for (let i = 0; i < d.length; i += 1013) if (!Number.isFinite(d[i])) return true; return false; };
      try { emb = await sam.model.get_image_embeddings(inputs); if (sam.device === 'webgpu' && broken(emb)) throw new Error('graphics card gave broken numbers'); }
      catch (e) {
        if (sam.device !== 'webgpu') throw e;
        console.warn('WebGPU run failed, retrying on CPU', e); samForceWasm = true; samP = null; sam = await getSam();
        emb = await sam.model.get_image_embeddings(inputs);
      }
      return { inputs, emb };
    } finally { URL.revokeObjectURL(url); }
  };
  const p = encChain.then(run, run); encChain = p.catch(() => {}); return p;
}
const photoKey = () => S.bg.img ? S.bg.img + '|' + (S.bg.rot || 0) : null;
// On PC (plenty of memory), once you have used the cut-out tool, each new photo is read ahead quietly,
// so press-and-hold is ready the moment it opens.
function preEncodePhoto() {
  if (LOWMEM || ANDROID) return;
  let used = false; try { used = localStorage.getItem('rgfCutUsed') === '1'; } catch (e) {}
  const key = photoKey(); if (!used || !key || (embCache && embCache.key === key)) return;
  const im = IMG.get(S.bg.img); if (!im) return;
  const c = photoCutCanvas(im).c;
  embCache = { key, p: encodeCanvas(c) };
  embCache.p.catch(() => { if (embCache && embCache.key === key) embCache = null; });
}
// Runs the model for a set of taps. Returns its 3 guesses (small part, middle, whole thing) with score, area and bounds.
let samRunId = 0;
async function samRun(pts) {
  const { T, model, processor } = await getSam();
  const [rh, rw] = Cut.inputs.reshaped_input_sizes[0];
  const sw = Cut.src.width, sh = Cut.src.height;
  const P = pts.map(p => [p.x / sw * rw, p.y / sh * rh]);
  const out = await model({ ...Cut.emb,
    input_points: new T.Tensor('float32', P.flat(), [1, 1, P.length, 2]),
    input_labels: new T.Tensor('int64', BigInt64Array.from(pts.map(p => BigInt(p.l))), [1, 1, P.length]) });
  const m = (await processor.post_process_masks(out.pred_masks, Cut.inputs.original_sizes, Cut.inputs.reshaped_input_sizes))[0];
  const h = m.dims[m.dims.length - 2], w = m.dims[m.dims.length - 1], size = w * h, res = [];
  for (let k = 0; k < 3; k++) {
    const data = m.data.subarray(k * size, (k + 1) * size);
    let a = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < size; i++) if (data[i]) { a++; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    res.push({ data, w, h, s: out.iou_scores.data[k], a, b: [x0, y0, x1, y1] });
  }
  res.id = ++samRunId;
  return res;
}
const boxIou = (a, b) => {
  if (a[2] < 0) return 0;
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), I = ix * iy;
  return I / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - I);
};
// How well a guess fits a box: its outline should match the box, and almost none of it should spill outside
// (a guess that spills out is the table/background, even if it fills the box).
function boxFit(m, rect) {
  if (!m.a) return 0;
  if (m.inside == null) {
    const [x0, y0, x1, y1] = rect.map(Math.round); let n = 0;
    for (let y = Math.max(0, y0); y <= Math.min(m.h - 1, y1); y++) { const row = y * m.w; for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++) if (m.data[row + x]) n++; }
    m.inside = n / m.a;
  }
  const fill = m.a / ((rect[2] - rect[0]) * (rect[3] - rect[1]));
  return boxIou(m.b, rect) * m.inside * m.inside * (fill > 0.95 ? 0.3 : 1);
}
// Which guess to show. The model's most "confident" guess is often a small part (a screen, a button),
// so prefer the biggest guess that is nearly as confident. With a box, pick the guess that fits the box best.
function autoPick(c, rect) {
  let best = -1;
  if (rect) { let bv = -1; c.forEach((m, i) => { const v = boxFit(m, rect) * m.s; if (v > bv) { bv = v; best = i; } }); return best; }
  // A tap means "this object": skip guesses that are really the background (nearly all the picture, or touching 3+ edges).
  const bg = m => { const [x0, y0, x1, y1] = m.b, e = (x0 <= 2) + (y0 <= 2) + (x1 >= m.w - 3) + (y1 >= m.h - 3); return m.a > m.w * m.h * 0.8 || e >= 3; };
  const ok = c.map((m, i) => i).filter(i => c[i].a && !bg(c[i])), pool = ok.length ? ok : c.map((m, i) => i);
  const top = Math.max(...pool.map(i => c[i].s));
  for (const i of pool) { const m = c[i]; if (m.a && m.s >= top - 0.1 && (best < 0 || m.a > c[best].a)) best = i; }
  return best < 0 ? 0 : best;
}
// This model has no box input, so try taps on a 3x3 grid inside the box and keep the tap whose guess fits it best.
async function boxSearch(rect) {
  const [x0, y0, x1, y1] = rect, w = x1 - x0, h = y1 - y0;
  let best = null;
  const spots = [[.5, .5], [.35, .35], [.65, .35], [.35, .65], [.65, .65], [.5, .3], [.5, .7], [.3, .5], [.7, .5]];
  for (const [fx, fy] of spots) {
    const pt = { x: x0 + w * fx, y: y0 + h * fy, l: 1 };
    for (const m of await samRun([pt])) { const v = boxFit(m, rect) * m.s; if (!best || v > best.v) best = { v, pt }; }
    if (best.v > 0.7) break; // good enough: stop early (much faster on phones)
  }
  return best.pt;
}
function paintSeg(x, s, a, b) {
  x.save(); x.globalCompositeOperation = s.add ? 'source-over' : 'destination-out';
  x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = s.r * 2; x.lineCap = x.lineJoin = 'round';
  if (!b || (a.x === b.x && a.y === b.y)) { x.beginPath(); x.arc(a.x, a.y, s.r, 0, Math.PI * 2); x.fill(); }
  else { x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
  x.restore();
}
// Colour-edge brush: inside the brush circle, only pixels connected to the centre and close in colour to where the
// stroke started are painted. Going over the edge onto a different colour does nothing, so edges stay clean.
function srcPixels() {
  if (!Cut.srcData) Cut.srcData = Cut.src.getContext('2d').getImageData(0, 0, Cut.src.width, Cut.src.height).data;
  return Cut.srcData;
}
function refColor(p) {
  const d = srcPixels(), w = Cut.src.width, h = Cut.src.height; let r = 0, g = 0, b = 0, n = 0;
  for (let y = Math.round(p.y) - 1; y <= Math.round(p.y) + 1; y++) for (let x = Math.round(p.x) - 1; x <= Math.round(p.x) + 1; x++) {
    if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
  }
  return [r / n, g / n, b / n];
}
function smartDab(md, s, cx, cy) {
  const d = srcPixels(), w = Cut.src.width, h = Cut.src.height, r = Math.max(1, Math.round(s.r));
  const [R, G, B] = s.ref, tol2 = s.tol * s.tol;
  const near = i => { const dr = d[i] - R, dg = d[i + 1] - G, db = d[i + 2] - B; return dr * dr + dg * dg + db * db <= tol2; };
  const x0 = Math.round(cx), y0 = Math.round(cy);
  if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h || !near((y0 * w + x0) * 4)) return;
  const side = 2 * r + 1, seen = new Uint8Array(side * side), st = [x0, y0]; seen[r * side + r] = 1;
  while (st.length) {
    const y = st.pop(), x = st.pop(), i = (y * w + x) * 4;
    md[i + 3] = s.add ? 255 : 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const lx = nx - x0 + r, ly = ny - y0 + r;
      if (lx < 0 || ly < 0 || lx >= side || ly >= side || seen[ly * side + lx]) continue;
      seen[ly * side + lx] = 1;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || (nx - x0) ** 2 + (ny - y0) ** 2 > r * r || !near((ny * w + nx) * 4)) continue;
      st.push(nx, ny);
    }
  }
}
function smartSeg(md, s, a, b) {
  const len = b ? Math.hypot(b.x - a.x, b.y - a.y) : 0, step = Math.max(1, s.r / 3), n = Math.max(1, Math.ceil(len / step));
  for (let k = b ? 1 : 0; k <= (b ? n : 0); k++) { const f = b ? k / n : 0; smartDab(md, s, a.x + ((b ? b.x : a.x) - a.x) * f, a.y + ((b ? b.y : a.y) - a.y) * f); }
}
function paintStroke(x, s) {
  if (s.smart) {
    const id = x.getImageData(0, 0, x.canvas.width, x.canvas.height);
    smartSeg(id.data, s, s.pts[0]); for (let i = 1; i < s.pts.length; i++) smartSeg(id.data, s, s.pts[i - 1], s.pts[i]);
    x.putImageData(id, 0, 0); return;
  } paintSeg(x, s, s.pts[0]); for (let i = 1; i < s.pts.length; i++) paintSeg(x, s, s.pts[i - 1], s.pts[i]); }
function maskBounds(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w = c.width;
  let x0 = w, y0 = c.height, x1 = -1, y1 = -1;
  for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 127) { const x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 >= 0 ? { x0, y0, x1, y1 } : null;
}
// Clean-up of the model's shape: drop stray specks (bits of skin, background) and fill tiny holes.
function cleanMask(x, w, h) {
  const id = x.getImageData(0, 0, w, h), d = id.data, n = w * h, m = new Uint8Array(n);
  let total = 0; for (let i = 0; i < n; i++) if (d[i * 4 + 3] > 127) { m[i] = 1; total++; }
  if (!total) return;
  const lab = new Int32Array(n), q = new Int32Array(n);
  const comps = v => {
    lab.fill(0); const out = [];
    for (let s0 = 0; s0 < n; s0++) {
      if (m[s0] !== v || lab[s0]) continue;
      const idn = out.length + 1; let h0 = 0, t = 0, edge = false; q[t++] = s0; lab[s0] = idn;
      while (h0 < t) {
        const p = q[h0++], px = p % w, py = (p / w) | 0;
        if (px === 0 || py === 0 || px === w - 1 || py === h - 1) edge = true;
        if (px > 0 && m[p - 1] === v && !lab[p - 1]) { lab[p - 1] = idn; q[t++] = p - 1; }
        if (px < w - 1 && m[p + 1] === v && !lab[p + 1]) { lab[p + 1] = idn; q[t++] = p + 1; }
        if (py > 0 && m[p - w] === v && !lab[p - w]) { lab[p - w] = idn; q[t++] = p - w; }
        if (py < h - 1 && m[p + w] === v && !lab[p + w]) { lab[p + w] = idn; q[t++] = p + w; }
      }
      out.push({ cnt: t, edge });
    }
    return out;
  };
  const isl = comps(1), big = Math.max(...isl.map(c => c.cnt));
  for (let i = 0; i < n; i++) if (m[i] && isl[lab[i] - 1].cnt < big * 0.04) { m[i] = 0; d[i * 4 + 3] = 0; }
  const holes = comps(0);
  for (let i = 0; i < n; i++) if (!m[i]) { const c = holes[lab[i] - 1]; if (!c.edge && c.cnt < total * 0.006) d[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0);
}
// Shrink the edge by t pixels, to drop the thin rim of background colour around the object.
function tightenMask(c, t) {
  if (t <= 0) return;
  const cp = document.createElement('canvas'); cp.width = c.width; cp.height = c.height; cp.getContext('2d').drawImage(c, 0, 0);
  const x = c.getContext('2d'), k = t * 0.7071;
  x.save(); x.globalCompositeOperation = 'destination-in';
  for (const [dx, dy] of [[t, 0], [-t, 0], [0, t], [0, -t], [k, k], [-k, k], [k, -k], [-k, -k]]) x.drawImage(cp, dx, dy);
  x.restore();
}
const cutTight = () => +$('#cutTight').value * Math.max(1, Cut.src.width / 1000);
function samShape(w, h) {
  const key = Cut.cands ? [Cut.cands.id, Cut.pick, Cut.rect && Cut.rect.join()].join('|') : '';
  if (Cut.samKey === key && Cut.samCv) return Cut.samCv;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  if (Cut.cands && Cut.pick != null) {
    const x = c.getContext('2d'), m = Cut.cands[Cut.pick], t = document.createElement('canvas'); t.width = m.w; t.height = m.h;
    const tx = t.getContext('2d'), id = tx.createImageData(m.w, m.h);
    for (let i = 0; i < m.data.length; i++) if (m.data[i]) id.data[i * 4 + 3] = 255;
    tx.putImageData(id, 0, 0); x.drawImage(t, 0, 0, w, h);
    if (Cut.rect) {
      const [x0, y0, x1, y1] = Cut.rect, mx = (x1 - x0) * .03, my = (y1 - y0) * .03;
      x.save(); x.globalCompositeOperation = 'destination-in'; x.fillRect(x0 - mx, y0 - my, x1 - x0 + 2 * mx, y1 - y0 + 2 * my); x.restore();
    }
    cleanMask(x, w, h);
  }
  Cut.samCv = c; Cut.samKey = key; return c;
}
// The final shape = the model's cleaned shape, tightened, then the brush strokes in order.
function rebuildMask() {
  const w = Cut.src.width, h = Cut.src.height;
  const c = Cut.maskCv || document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(samShape(w, h), 0, 0);
  tightenMask(c, cutTight());
  for (const st of Cut.strokes) paintStroke(x, st);
  Cut.maskCv = c; Cut.box = maskBounds(c);
}
function objectCanvas() {
  const w = Cut.src.width, h = Cut.src.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.filter = 'blur(0.8px)'; x.drawImage(Cut.maskCv, 0, 0, w, h); x.filter = 'none';
  x.globalCompositeOperation = 'source-in'; x.drawImage(Cut.src, 0, 0);
  return c;
}
function drawCut() {
  const c = $('#cutCv'), x = c.getContext('2d');
  if (!Cut.src) return;
  x.clearRect(0, 0, c.width, c.height); x.drawImage(Cut.src, 0, 0);
  if (Cut.maskCv && Cut.box) {
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, c.width, c.height);
    const o = objectCanvas();
    x.save(); x.shadowColor = '#ffffff'; x.shadowBlur = Math.max(6, c.width / 150); x.drawImage(o, 0, 0); x.drawImage(o, 0, 0); x.restore();
  }
  // Mouse hover preview (PC): what a click here would pick, shown in light blue.
  if (Cut.prev && Cut.prev.cv && Cut.mode === 'add' && Cut.hover && !Cut.drag) {
    x.save(); x.globalAlpha = 0.45; x.drawImage(Cut.prev.cv, 0, 0, c.width, c.height); x.restore();
  }
  const lw = Math.max(2, c.width / 400);
  const dashRect = (r, col) => { x.save(); x.setLineDash([lw * 4, lw * 3]); x.lineWidth = lw; x.strokeStyle = col; x.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.restore(); };
  if (Cut.rect) dashRect(Cut.rect, '#ffd23f');
  if (Cut.drag && Cut.drag.t === 'box') { const { a, b } = Cut.drag; dashRect([Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)], '#2b8cff'); }
  const r = Math.max(8, c.width / 90);
  for (const p of Cut.pts) {
    x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.fillStyle = p.l ? '#22e04b' : '#ff4d5e'; x.fill(); x.lineWidth = r / 3; x.strokeStyle = '#fff'; x.stroke();
    x.fillStyle = '#fff'; x.fillRect(p.x - r * 0.55, p.y - r * 0.12, r * 1.1, r * 0.24); if (p.l) x.fillRect(p.x - r * 0.12, p.y - r * 0.55, r * 0.24, r * 1.1);
  }
  if (Cut.hover && (Cut.mode === 'paint' || Cut.mode === 'erase')) {
    x.beginPath(); x.arc(Cut.hover.x, Cut.hover.y, brushR(), 0, Math.PI * 2); x.lineWidth = lw; x.strokeStyle = Cut.mode === 'paint' ? '#22e04b' : '#ff4d5e'; x.stroke();
  }
}
let cutRaf = 0;
function drawCutSoon() { if (!cutRaf) cutRaf = requestAnimationFrame(() => { cutRaf = 0; drawCut(); }); }
const isTouchDev = () => matchMedia('(pointer: coarse)').matches;
const CUT_HINT = {
  add: isTouchDev() ? 'Tap the object. Tap more spots to add missing parts.' : 'Point at the object: blue shows what a click will pick. Click to take it; click more spots to add parts.',
  sub: 'Tap parts you do not want.',
  box: 'Drag a box around the whole object.',
  paint: 'Start on the part you want and brush over it. It only takes that colour, so it stops at the edge.',
  erase: 'Start on the background you want gone and brush. It only takes that colour, so the object stays.'
};
// Model runs one at a time; if taps pile up, only the newest is worked out.
let decodeQ = Promise.resolve(), decodeGen = 0;
function queueDecode() { const g = ++decodeGen, tok = Cut.token; decodeQ = decodeQ.then(() => g === decodeGen ? runDecode(tok) : null); return decodeQ; }
async function runDecode(tok) {
  if (!Cut.pts.length && !Cut.rect) { Cut.cands = null; Cut.pick = null; rebuildMask(); drawCut(); cutStatus(CUT_HINT[Cut.mode]); return; }
  if (!Cut.emb) { cutStatus('Still getting ready… your tap is saved'); drawCut(); return; }
  cutStatus('Finding the edges…'); drawCut();
  try {
    let prompts = [...Cut.pts];
    if (Cut.rect) { if (!Cut.rectPt) Cut.rectPt = await boxSearch(Cut.rect); if (tok !== Cut.token) return; prompts = [Cut.rectPt, ...prompts]; }
    if (!prompts.some(p => p.l === 1)) { Cut.cands = null; Cut.pick = null; rebuildMask(); drawCut(); cutStatus('First tap the object with "+ Add" or draw a box.'); return; }
    const c = await samRun(prompts); if (tok !== Cut.token) return;
    Cut.cands = c; Cut.pick = autoPick(c, Cut.rect); rebuildMask(); drawCut();
    const weak = Cut.rect && !Cut.pts.length && boxFit(c[Cut.pick], Cut.rect) < 0.5;
    cutStatus(!Cut.box ? 'Nothing found there. Tap the middle of the object or draw a box.' : weak ? 'Not sure what is in that box. Tap the object with + Add, try Bigger/Smaller, or fix it with Paint/Erase.' : 'Happy? Save it. Not right? Try Bigger/Smaller, + Add / − Remove taps, or Paint/Erase.');
  } catch (e) { console.error(e); cutStatus('Cut-out failed: ' + (e.message || e)); }
}
// PC only: as the mouse rests over the picture, quietly work out what a click there would select.
let hoverT = 0, hoverGen = 0;
function hoverPreview(p) {
  clearTimeout(hoverT);
  if (!Cut.emb || Cut.mode !== 'add' || isTouch) return;
  hoverT = setTimeout(() => {
    const g = ++hoverGen, tok = Cut.token;
    decodeQ = decodeQ.then(async () => {
      if (g !== hoverGen || tok !== Cut.token || !Cut.hover) return;
      try {
        const prompts = [...(Cut.rectPt ? [Cut.rectPt] : []), ...Cut.pts, { x: p.x, y: p.y, l: 1 }];
        const c = await samRun(prompts); if (g !== hoverGen || tok !== Cut.token) return;
        const m = c[autoPick(c, Cut.rect)]; if (!m || !m.a) { Cut.prev = null; drawCutSoon(); return; }
        const t = (Cut.prev && Cut.prev.cv) || document.createElement('canvas'); t.width = m.w; t.height = m.h;
        const tx = t.getContext('2d'), id = tx.createImageData(m.w, m.h);
        for (let i = 0; i < m.data.length; i++) if (m.data[i]) { const o = i * 4; id.data[o] = 60; id.data[o + 1] = 170; id.data[o + 2] = 255; id.data[o + 3] = 255; }
        tx.putImageData(id, 0, 0); Cut.prev = { cv: t }; drawCutSoon();
      } catch (e) { /* preview only: ignore */ }
    });
  }, 70);
}
function cutSize(dir) {
  if (!Cut.cands) { toast('Tap the object or draw a box first'); return; }
  const order = [0, 1, 2].filter(i => Cut.cands[i].a > 0).sort((a, b) => Cut.cands[a].a - Cut.cands[b].a);
  const j = order.indexOf(Cut.pick) + dir;
  if (j < 0 || j >= order.length) { toast(dir > 0 ? 'That is the biggest guess. Draw a box, tap more spots, or paint.' : 'That is the smallest guess. Tap "− Remove" on parts, or erase.'); return; }
  Cut.hist.push({ t: 'pick', prev: Cut.pick }); Cut.pick = order[j]; rebuildMask(); drawCut();
}
function cutUndo() {
  const h = Cut.hist.pop(); if (!h) { toast('Nothing to undo'); return; }
  if (h.t === 'pt') { Cut.pts.pop(); queueDecode(); }
  else if (h.t === 'rect') { Cut.rect = h.prev; Cut.rectPt = h.prevPt; queueDecode(); }
  else if (h.t === 'stroke') { Cut.strokes.pop(); rebuildMask(); drawCut(); }
  else if (h.t === 'pick') { Cut.pick = h.prev; rebuildMask(); drawCut(); }
}
const brushR = () => Cut.src.width * (+$('#cutBrush').value) / 200;
async function openCut(srcCanvas, firstPt, full, embKey) {
  const tok = ++Cut.token;
  Object.assign(Cut, { embKey: embKey || null, prev: null, full: full || null, srcData: null, samCv: null, samKey: null, src: srcCanvas, pts: [], rect: null, rectPt: null, cands: null, pick: null, strokes: [], hist: [], maskCv: null, box: null, inputs: null, emb: null, drag: null, hover: null });
  setCutMode('add');
  const cc = $('#cutCv'); cc.width = srcCanvas.width; cc.height = srcCanvas.height;
  $('#cutName').value = ''; $('#cutTags').value = ''; $('#cutModal').hidden = false;
  if (firstPt) { Cut.pts.push({ x: firstPt.x, y: firstPt.y, l: 1 }); Cut.hist.push({ t: 'pt' }); }
  drawCut();
  cutStatus(samP ? 'Getting ready…' : 'Loading the cut-out tool (first time downloads it, then it works offline)…');
  try {
    await samEncode(tok); if (tok !== Cut.token) return;
    if (Cut.pts.length || Cut.rect) await queueDecode(); else cutStatus('Tap the object you want, or pick "Box" and drag around it.');
  } catch (e) {
    console.error(e);
    if (tok === Cut.token) cutStatus(typeof e === 'number' || /^d+$/.test(String(e && e.message || e)) ? 'This device ran out of memory for the cut-out tool. Try a smaller picture, or close other apps.' : 'Could not load the cut-out tool (needs internet the first time): ' + (e.message || e));
  }
}
function closeCut() {
  Cut.token++; $('#cutModal').hidden = true;
  // Hand the memory back straight away (iPhone Safari is strict about canvas memory).
  for (const c of [Cut.src, Cut.maskCv, Cut.samCv]) if (c && c !== $('#cutCv')) { c.width = 0; c.height = 0; }
  Object.assign(Cut, { full: null, src: null, srcData: null, live: null, maskCv: null, samCv: null, samKey: null, cands: null, inputs: null, emb: null });
}
function setCutMode(m) {
  Cut.mode = m;
  document.querySelectorAll('#cutModes [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#cutBrushRow').hidden = !(m === 'paint' || m === 'erase');
  if (Cut.src && Cut.emb) cutStatus(CUT_HINT[m]);
  if (Cut.src) drawCut();
}
document.querySelectorAll('#cutModes [data-m]').forEach(b => b.onclick = () => setCutMode(b.dataset.m));
$('#cutSmaller').onclick = () => cutSize(-1);
$('#cutBigger').onclick = () => cutSize(1);
$('#cutUndo').onclick = cutUndo;
$('#cutReset').onclick = () => { Object.assign(Cut, { pts: [], rect: null, rectPt: null, cands: null, pick: null, strokes: [], hist: [] }); rebuildMask(); setCutMode('add'); cutStatus('Tap the object you want, or pick "Box" and drag around it.'); };
$('#cutCancel').onclick = closeCut;
$('#cutTight').addEventListener('input', () => { if (Cut.src) { rebuildMask(); drawCutSoon(); } });
{
  const cc = $('#cutCv');
  const at = e => { const r = cc.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cc.width, y: (e.clientY - r.top) / r.height * cc.height }; };
  cc.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    e.preventDefault(); try { cc.setPointerCapture(e.pointerId); } catch (err) {}
    const p = at(e);
    hoverGen++; clearTimeout(hoverT); Cut.prev = null;
    if (Cut.mode === 'add' || Cut.mode === 'sub') { Cut.pts.push({ ...p, l: Cut.mode === 'add' ? 1 : 0 }); Cut.hist.push({ t: 'pt' }); queueDecode(); return; }
    if (Cut.mode === 'box') { Cut.drag = { t: 'box', a: p, b: p }; drawCut(); return; }
    const s = { add: Cut.mode === 'paint', r: brushR(), pts: [p] };
    Cut.drag = { t: 'brush', s };
    if (!Cut.maskCv) rebuildMask();
    if (!$('#cutExact').checked) {
      s.smart = true; s.ref = refColor(p); s.tol = +$('#cutTol').value;
      const mx = Cut.maskCv.getContext('2d'); Cut.live = mx.getImageData(0, 0, Cut.maskCv.width, Cut.maskCv.height);
      smartSeg(Cut.live.data, s, p); mx.putImageData(Cut.live, 0, 0);
    } else paintSeg(Cut.maskCv.getContext('2d'), s, p); if (s.add) Cut.box = Cut.box || { x0: 0, y0: 0, x1: 1, y1: 1 };
    drawCutSoon();
  });
  cc.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    const p = at(e); Cut.hover = e.pointerType === 'mouse' ? p : null;
    const d = Cut.drag;
    if (!d && Cut.hover) hoverPreview(p);
    if (d && d.t === 'box') d.b = p;
    else if (d && d.t === 'brush') { const s = d.s, last = s.pts[s.pts.length - 1]; s.pts.push(p);
      if (s.smart) { smartSeg(Cut.live.data, s, last, p); Cut.maskCv.getContext('2d').putImageData(Cut.live, 0, 0); } else paintSeg(Cut.maskCv.getContext('2d'), s, last, p); if (s.add) Cut.box = Cut.box || { x0: 0, y0: 0, x1: 1, y1: 1 }; }
    if (d || Cut.hover) drawCutSoon();
  });
  const end = e => {
    if (!e.isPrimary) return;
    const d = Cut.drag; Cut.drag = null; if (!d) return;
    if (d.t === 'box') {
      const r = [Math.min(d.a.x, d.b.x), Math.min(d.a.y, d.b.y), Math.max(d.a.x, d.b.x), Math.max(d.a.y, d.b.y)];
      const minSide = cc.width / 40;
      if (r[2] - r[0] < minSide || r[3] - r[1] < minSide) { Cut.pts.push({ ...d.a, l: 1 }); Cut.hist.push({ t: 'pt' }); }
      else { Cut.hist.push({ t: 'rect', prev: Cut.rect, prevPt: Cut.rectPt }); Cut.rect = r; Cut.rectPt = null; }
      queueDecode();
    } else { Cut.strokes.push(d.s); Cut.hist.push({ t: 'stroke' }); rebuildMask(); drawCut(); }
  };
  cc.addEventListener('pointerup', end);
  cc.addEventListener('pointercancel', end);
  cc.addEventListener('pointerleave', () => { hoverGen++; clearTimeout(hoverT); Cut.prev = null; if (Cut.hover) { Cut.hover = null; drawCutSoon(); } });
}
// Full-sharpness sticker: the outline found on the small working copy is laid over the original picture.
function hiResCut(x0, y0, sw, sh) {
  const f = Cut.full; if (!f) return null;
  const im = f.im, nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height, a = rad(f.rot || 0);
  const rw = Math.abs(nw * Math.cos(a)) + Math.abs(nh * Math.sin(a));
  let F = rw / Cut.src.width; F = Math.min(F, HIRES / Math.max(sw, sh));
  if (F < 1.1) return null;
  const cw = Math.round(sw * F), ch = Math.round(sh * F), s = F * Cut.src.width / rw;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.save(); x.translate(-x0 * F, -y0 * F); x.translate(Cut.src.width * F / 2, Cut.src.height * F / 2); x.rotate(a);
  x.drawImage(im, -nw * s / 2, -nh * s / 2, nw * s, nh * s); x.restore();
  const m = document.createElement('canvas'); m.width = sw; m.height = sh; const mx = m.getContext('2d');
  mx.filter = 'blur(0.8px)'; mx.drawImage(Cut.maskCv, x0, y0, sw, sh, 0, 0, sw, sh); mx.filter = 'none';
  x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0, sw, sh, 0, 0, cw, ch);
  m.width = 0;
  return c;
}
async function saveCut(place) {
  if (!Cut.box) { toast('Tap the object first'); return; }
  const b = Cut.box, pad = 3, W0 = Cut.src.width, H0 = Cut.src.height;
  const x0 = Math.max(0, b.x0 - pad), y0 = Math.max(0, b.y0 - pad), x1 = Math.min(W0 - 1, b.x1 + pad), y1 = Math.min(H0 - 1, b.y1 + pad);
  let c = null;
  try { c = hiResCut(x0, y0, x1 - x0 + 1, y1 - y0 + 1); } catch (e) { console.warn('full-size cut failed, using working copy', e); c = null; }
  if (!c) {
    const o = objectCanvas(); c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext('2d').drawImage(o, x0, y0, c.width, c.height, 0, 0, c.width, c.height); o.width = 0;
  }
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); c.width = 0;
  const name = $('#cutName').value.trim() || 'Cut-out ' + new Date().toLocaleDateString();
  const it = await addLibItem(blob, name, parseTags($('#cutTags').value));
  closeCut(); toast('Saved to your library');
  if (place) addImageLayer(it);
}
$('#cutSave').onclick = () => saveCut(false);
$('#cutPlace').onclick = () => saveCut(true);
function canvasFromImage(im, max = LOWMEM ? 1024 : 1600) {
  const k = Math.min(1, max / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
  const c = document.createElement('canvas'); c.width = Math.round((im.naturalWidth || im.width) * k); c.height = Math.round((im.naturalHeight || im.height) * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { c, k };
}
// The working copy the cut-out tool looks at: the photo shrunk, and turned the same way as on the canvas.
function photoCutCanvas(im) {
  let { c, k } = canvasFromImage(im);
  const a = rad(S.bg.rot || 0);
  if (a) {
    const r = document.createElement('canvas'), cw = c.width, ch = c.height;
    r.width = Math.round(Math.abs(cw * Math.cos(a)) + Math.abs(ch * Math.sin(a))); r.height = Math.round(Math.abs(cw * Math.sin(a)) + Math.abs(ch * Math.cos(a)));
    const rx = r.getContext('2d'); rx.translate(r.width / 2, r.height / 2); rx.rotate(a); rx.drawImage(c, -cw / 2, -ch / 2); c = r;
  }
  return { c, k };
}
// Main subject: try a spread of spots, score each guess (a solid thing near the middle, not the background,
// not a speck), and keep the best spot as a "+ Add" tap.
async function findSubject(tok) {
  if (tok !== Cut.token || !Cut.emb) return;
  const w = Cut.src.width, h = Cut.src.height, spots = [];
  for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.35], [0.5, 0.65], [0.32, 0.5], [0.68, 0.5]]) spots.push({ x: w * fx, y: h * fy, l: 1 });
  let best = null;
  for (const p of spots) {
    const c = await samRun([p]); if (tok !== Cut.token) return;
    for (const m of c) {
      if (!m.a) continue;
      const share = m.a / (m.w * m.h), [x0, y0, x1, y1] = m.b;
      const edges = (x0 <= 2) + (y0 <= 2) + (x1 >= m.w - 3) + (y1 >= m.h - 3);
      if (share < 0.02 || share > 0.75 || edges >= 2) continue;
      const cx = (x0 + x1) / 2 / m.w - 0.5, cy = (y0 + y1) / 2 / m.h - 0.5;
      const sc = m.s * Math.sqrt(share) * (1 - Math.min(0.8, Math.hypot(cx, cy) * 1.4)) * (edges ? 0.6 : 1);
      if (!best || sc > best.sc) best = { sc, p };
    }
  }
  if (tok !== Cut.token) return;
  if (!best) { cutStatus('Could not spot one main subject. Tap it, or draw a Box round it.'); return; }
  Cut.pts.push(best.p); Cut.hist.push({ t: 'pt' }); await queueDecode();
}
function openCutFromPhoto(p, whole) {
  const im = IMG.get(S.bg.img); if (!im) { toast('Open a photo first'); return; }
  const { c, k } = photoCutCanvas(im);
  let pt = null;
  if (p) {
    const ix = (p.x - S.bg.x) / S.bg.scale * k + c.width / 2, iy = (p.y - S.bg.y) / S.bg.scale * k + c.height / 2;
    if (ix >= 0 && iy >= 0 && ix < c.width && iy < c.height) pt = { x: ix, y: iy };
  }
  if (navigator.vibrate) navigator.vibrate(20);
  const pr = openCut(c, pt, { im, rot: S.bg.rot || 0 }, ANDROID ? null : photoKey());
  if (whole) { const tok = Cut.token; cutStatus('Looking for the main subject…'); pr.then(() => findSubject(tok)); }
  return pr;
}
$('#bCutPhoto').onclick = () => openCutFromPhoto(null);
$('#fCutSrc').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const im = await blobImg(await shrink(f, HIRES, f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.95)); openCut(canvasFromImage(im).c, null, { im, rot: 0 }); } catch (err) { toast('That picture could not be opened.'); }
};

/* ---------- Layers panel ---------- */
function renderLayers() {
  const box = $('#layerList'); box.innerHTML = '';
  if (!S.layers.length) { box.innerHTML = '<p class="empty">No layers yet.</p>'; return; }
  [...S.layers].reverse().forEach(L => {
    const r = document.createElement('div'); r.className = 'layerRow' + (L.id === S.sel ? ' on' : '') + (L.hidden ? ' hid' : '');
    let icon;
    if (L.type === 'text') { icon = document.createElement('span'); icon.className = 'ty'; icon.textContent = 'T'; }
    else { icon = document.createElement('img'); icon.src = IMG.get(L.img)?.src || ''; icon.alt = ''; }
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = L.type === 'text' ? (L.text || '').replace(/\n/g, ' / ') : (L.name || 'Image');
    r.append(icon, nm);
    for (const [a, t, tip] of [['top', '⏫', 'Bring to front'], ['up', '▲', 'Bring forward one'], ['down', '▼', 'Send back one'], ['bottom', '⏬', 'Send to back'], ['vis', L.hidden ? '◌' : '●', 'Hide / show'], ['lock', L.locked ? '🔒' : '🔓', 'Lock / unlock'], ['del', '✕', 'Delete']]) {
      const b = document.createElement('button'); b.textContent = t; b.title = tip; b.dataset.a = a; r.append(b);
    }
    r.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a, i = S.layers.indexOf(L), n = S.layers.length;
      const nameOf = X => X.type === 'text' ? '"' + (X.text || '').split('\n')[0].slice(0, 24) + '"' : (X.name || 'image');
      const to = j => { S.layers.splice(i, 1); S.layers.splice(j, 0, L); };
      if (a === 'up' || a === 'top') {
        if (i >= n - 1) { toast('Already at the front'); return; }
        if (a === 'top') { to(n - 1); toast('Now in front of everything'); }
        else { const past = S.layers[i + 1]; to(i + 1); toast('Moved in front of ' + nameOf(past) + (i + 1 < n - 1 ? '. Press ⏫ to go all the way.' : '')); }
      }
      else if (a === 'down' || a === 'bottom') {
        if (i <= 0) { toast('Already at the back (photo is always behind)'); return; }
        if (a === 'bottom') { to(0); toast('Now behind everything except the photo'); }
        else { const past = S.layers[i - 1]; to(i - 1); toast('Moved behind ' + nameOf(past)); }
      }
      else if (a === 'vis') L.hidden = !L.hidden;
      else if (a === 'lock') L.locked = !L.locked;
      else if (a === 'del') { S.layers.splice(i, 1); if (S.sel === L.id) S.sel = null; }
      else { select(L.id); return; }
      commit(); syncUI(); requestDraw();
    };
    box.append(r);
  });
}

/* ---------- Save: export, templates, backup ---------- */
// Inside the Android app: files go to the phone's Gallery / Downloads through the app.
const ANDROID = !!window.RGFAndroid;
/* ---------- Two screens: picture on top, tools on the bottom screen ---------- */
async function dualImgs() {
  const missing = [S.bg.img, ...S.layers.map(l => l.img)].filter(id => id && !IMG.has(id));
  if (!missing.length) return;
  if (missing.some(id => !String(id).startsWith('photo:'))) await loadLibrary();
  // A photo the other screen just opened: it saves it straight away; read it from storage.
  for (let k = 0; k < 20 && S.bg.img && String(S.bg.img).startsWith('photo:') && !IMG.has(S.bg.img); k++) {
    const st = await DB.get('state', 'current');
    if (st && st.photo && st.photo.id === S.bg.img) { IMG.set(st.photo.id, await blobImg(st.photo.blob)); photoBlob = st.photo.blob; photoId = st.photo.id; break; }
    await new Promise(r => setTimeout(r, 300));
  }
  requestDraw();
}
window.rgfDualRecv = async str => {
  const m = JSON.parse(str);
  if (m.t === 'state') {
    const s = m.s;
    S.bg = s.bg; S.layers = s.layers; S.sel = s.sel; S.moveBg = s.moveBg; S.safe = s.safe;
    if (s.lastFont) S.lastFont = s.lastFont; if (s.lastStyle) S.lastStyle = s.lastStyle;
    if (!selLayer()) S.sel = null;
    dualLast = dualState(); dualSynced = true;
    syncUI(); requestDraw(); renderLayers();
    if (m.c && ROLE === 'main') commit();
    dualImgs();
  } else if (m.t === 'hello' && ROLE === 'main') {
    if (!DUAL) rgfDual(true); else { dualLast = ''; dualFlush(false); dualHist(); }
  } else if (ROLE === 'main' && m.t === 'undo') undo();
  else if (ROLE === 'main' && m.t === 'redo') redo();
  else if (ROLE === 'main' && m.t === 'jump') { if (hist.i !== m.j && hist.stack[m.j]) { hist.i = m.j; restoreSnap(hist.stack[m.j]); renderHist(); renderLayers(); } dualHist(); }
  else if (m.t === 'hist' && ROLE === 'tools') {
    hist.stack = new Array(m.n).fill(''); hist.th = new Array(m.n).fill(null); hist.i = m.i;
    m.th.forEach((t, k) => { hist.th[m.from + k] = t; });
    renderHist();
  } else if (m.t === 'db') {
    if (m.s === 'logos') await loadLibrary();
    else if (m.s === 'styles') { MYSTYLES = (await DB.all('styles')).sort((a, b) => a.added - b.added); renderPresets(); }
    else if (m.s === 'templates') renderTpls();
    else if (m.s === 'fonts') { for (const f of await DB.all('fonts')) { if (!document.fonts.check(`40px "${f.name}"`)) try { await addFontFace(f.name, f.blob); } catch (e) {} } buildFonts(); }
  }
};
// The Android app says whether the other screen is in use (main copy only).
window.rgfDual = on => {
  if (ROLE !== 'main') return;
  DUAL = !!on; document.body.classList.toggle('dualMain', DUAL);
  if (DUAL) { dualLast = ''; dualFlush(false); dualHist(); }
  sizeCanvas(); requestDraw(); rgf2nd();
};
window.rgf2nd = () => {
  if (!ANDROID || !RGFAndroid.screen2 || ROLE !== 'main') return;
  const st = RGFAndroid.screen2(), b = $('#b2nd');
  b.hidden = !st; b.classList.toggle('on', st === 2);
  if ((st === 2) !== DUAL) rgfDual(st === 2);
};
$('#b2nd').onclick = () => {
  const on = !$('#b2nd').classList.contains('on');
  RGFAndroid.screen2On(on);
  toast(on ? 'Tools moved to the bottom screen.' : 'Tools are back on this screen.');
};
if (ANDROID && ROLE === 'tools') {
  document.body.classList.add('dualTools');
  setTimeout(() => appReady.then(() => { DUAL = true; dualSend({ t: 'hello' }); }), 0);   // appReady is set up further down
} else if (ANDROID && RGFAndroid.screen2) setTimeout(rgf2nd, 0);
const blobB64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
function download(blob, name) {
  if (ANDROID) {
    blobB64(blob).then(b => { const where = RGFAndroid.save(b, name, blob.type || 'application/octet-stream'); toast(where ? 'Saved to ' + where : 'Could not save the file.'); });
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}
async function makeExport() {
  const res = +$('#exRes').value, k = res / W, fmt = $('#exFmt').value;
  const c = document.createElement('canvas'); c.width = res; c.height = Math.round(H * k);
  render(c.getContext('2d'), k, false); requestDraw();
  const blob = await new Promise(r => c.toBlob(r, fmt === 'png' ? 'image/png' : 'image/jpeg', 0.95));
  const name = (($('#exName').value.trim() || 'thumbnail').replace(/[^\w\- ]+/g, '') || 'thumbnail') + '.' + fmt;
  const mb = blob.size / 1048576;
  $('#exInfo').textContent = `${name}: ${c.width}×${c.height}, ${mb.toFixed(2)} MB` + (mb > 2 ? '. That is over 2 MB, which YouTube may refuse. Pick JPG or a smaller size.' : '');
  return { blob, name };
}
// iPhone/iPad: a plain download lands in Files, so use the share sheet ("Save Image" puts it in Photos).
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function shareOrDownload(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return true; }
  }
  download(blob, name); return false;
}
$('#bExport').onclick = async () => {
  select(null); const { blob, name } = await makeExport();
  if (IOS) { if (!(await shareOrDownload(blob, name))) toast('Saved to Files (Downloads).'); }
  else download(blob, name);
};
// YouTube preview: your thumbnail beside blank ones, at the sizes YouTube really shows it.
function ytCard(src, title, sub, ava, cls) {
  const d = document.createElement('div'); d.className = cls || '';
  const th = document.createElement('div'); th.className = 'ytThumb';
  if (src) { const i = document.createElement('img'); i.src = src; i.alt = ''; th.append(i); }
  const du = document.createElement('span'); du.className = 'ytDur'; du.textContent = src ? '12:34' : '8:02'; th.append(du);
  const meta = document.createElement('div'); meta.className = 'ytMeta';
  const tx = document.createElement('div'); const t = document.createElement('div'); t.className = 'ytT'; t.textContent = title;
  const s = document.createElement('div'); s.className = 'ytS'; s.textContent = sub; tx.append(t, s);
  if (ava !== false) { const a = document.createElement('div'); a.className = 'ytAva'; if (ava) a.style.backgroundImage = 'url(' + ava + ')'; meta.append(a); }
  meta.append(tx); d.append(th, meta); return d;
}
let ytSrc = null;
function ytFill() {
  const title = $('#ytTitle').value.trim() || 'Your video title goes here';
  const avaItem = LIB.find(i => i.id === 'lib:brand-retrogodfox-round') || LIB.find(i => i.id === 'lib:brand-retrogodfox');
  const ava = avaItem ? IMG.get(avaItem.id)?.src : '';
  const sub = 'RetroGodFox · 12K views · 2 hours ago', fake = 'Another channel · 98K views · 3 days ago';
  const home = $('#ytHome'); home.innerHTML = '';
  for (let i = 0; i < 6; i++) home.append(i === 1 ? ytCard(ytSrc, title, sub, ava) : ytCard(null, 'Another video title that is quite long', fake, '', 'ytFake'));
  const ph = $('#ytPhone'); ph.innerHTML = ''; ph.append(ytCard(ytSrc, title, sub, ava));
  const sd = $('#ytSide'); sd.innerHTML = '';
  for (let i = 0; i < 4; i++) { const c = i === 1 ? ytCard(ytSrc, title, 'RetroGodFox · 12K views', false) : ytCard(null, 'Another video title', 'Channel', false, 'ytFake'); c.classList.add('ytSideRow'); sd.append(c); }
}
$('#bYtPrev').onclick = async () => {
  const keep = S.sel; S.sel = null;
  const c = document.createElement('canvas'); c.width = W; c.height = H; render(c.getContext('2d'), 1, false);
  S.sel = keep; requestDraw();
  ytSrc = c.toDataURL('image/jpeg', 0.9); c.width = 0;
  try { $('#ytTitle').value = localStorage.getItem('rgfYtTitle') || ''; $('#ytLight').checked = localStorage.getItem('rgfYtLight') === '1'; } catch (e) {}
  $('#ytWrap').classList.toggle('light', $('#ytLight').checked);
  ytFill(); $('#ytModal').hidden = false;
};
$('#ytTitle').oninput = () => { try { localStorage.setItem('rgfYtTitle', $('#ytTitle').value); } catch (e) {} ytFill(); };
$('#ytLight').onchange = () => { $('#ytWrap').classList.toggle('light', $('#ytLight').checked); try { localStorage.setItem('rgfYtLight', $('#ytLight').checked ? '1' : '0'); } catch (e) {} };
$('#ytClose').onclick = () => { $('#ytModal').hidden = true; ytSrc = null; };
$('#ytModal').onclick = e => { if (e.target.id === 'ytModal') $('#ytClose').click(); };
$('#bExportTop').onclick = () => { openTab('save'); $('#bExport').click(); };
$('#bShare').onclick = async () => {
  select(null); const { blob, name } = await makeExport();
  if (ANDROID) { if (!RGFAndroid.share(await blobB64(blob), name, blob.type)) toast('Could not open the share menu.'); return; }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch (e) {} }
  else { download(blob, name); toast('Sharing is not available here, so it was downloaded.'); }
};
async function renderTpls() {
  const list = (await DB.all('templates')).sort((a, b) => b.added - a.added);
  const g = $('#tplGrid');
  g.replaceChildren(...list.map(t => {
    const d = document.createElement('div'); d.className = 'tpl';
    const im = document.createElement('img'); im.src = t.thumb; im.alt = t.name; im.title = 'Use this layout';
    im.onclick = () => {
      if (S.layers.length && !confirm(`Use "${t.name}"? This replaces the text and logos on the current thumbnail (the photo stays).`)) return;
      S.layers = clone(t.layers).map(l => ({ ...l, id: uid() })); S.sel = null; commit(); syncUI(); requestDraw(); toast('Template applied. Tap the text to change the words.');
    };
    const row = document.createElement('div'); const nm = document.createElement('span'); nm.textContent = t.name;
    const del = document.createElement('button'); del.textContent = 'Delete';
    del.onclick = async () => { if (!confirm(`Delete template "${t.name}"?`)) return; await DB.del('templates', t.id); renderTpls(); };
    row.append(nm, del); d.append(im, row); return d;
  }));
  if (!list.length) g.innerHTML = '<p class="note">No templates yet.</p>';
}
$('#bSaveTpl').onclick = async () => {
  if (!S.layers.length) { toast('Add some text or logos first'); return; }
  const name = prompt('Template name', 'My layout'); if (!name) return;
  const c = document.createElement('canvas'); c.width = 320; c.height = 180; render(c.getContext('2d'), 0.25, false); requestDraw();
  await DB.put('templates', { id: uid(), name, layers: JSON.parse(snap()).layers, thumb: c.toDataURL('image/jpeg', 0.75), added: Date.now() });
  renderTpls(); toast('Template saved');
};
const toDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
$('#bBackup').onclick = async () => {
  toast('Packing your library…');
  const data = { app: 'rgf-thumb-studio', v: 1, at: new Date().toISOString(),
    logos: await Promise.all(LIB.map(async i => ({ ...i, blob: await toDataURL(i.blob) }))),
    templates: await DB.all('templates'), styles: await DB.all('styles'),
    fonts: await Promise.all((await DB.all('fonts')).map(async f => ({ ...f, blob: await toDataURL(f.blob) }))) };
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), 'rgf-thumb-library.json');
};
$('#fRestore').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text()); if (data.app !== 'rgf-thumb-studio') throw new Error('not a backup');
    const fromURL = async u => (await fetch(u)).blob();
    let n = 0;
    for (const i of data.logos || []) { const it = { ...i, blob: await fromURL(i.blob) }; await DB.put('logos', it); n++; }
    for (const t of data.templates || []) await DB.put('templates', t);
    for (const s of data.styles || []) await DB.put('styles', s);
    for (const ft of data.fonts || []) { const it = { ...ft, blob: await fromURL(ft.blob) }; await DB.put('fonts', it); try { await addFontFace(it.name, it.blob); } catch (err) {} }
    await loadLibrary(); renderTpls(); buildFonts(); renderPresets(); requestDraw();
    toast(`Loaded ${n} library images, ${(data.templates || []).length} templates, ${(data.styles || []).length} styles`);
  } catch (err) { toast('That file is not a Thumb Studio backup.'); }
};
$('#bNew').onclick = () => {
  if (!confirm('Start a new thumbnail? This clears the current picture (your library, styles and templates stay).')) return;
  S.layers = []; S.sel = null; S.bg.img = null; photoBlob = null; S.moveBg = false; commit(); syncUI(); requestDraw(); openTab('photo');
};

/* ---------- Toast ---------- */
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---------- Start ---------- */
async function loadLibrary() {
  LIB = (await DB.all('logos')).sort((a, b) => (b.added || 0) - (a.added || 0));
  for (const it of LIB) if (!IMG.has(it.id)) { try { IMG.set(it.id, await blobImg(it.blob)); } catch (e) {} }
  renderLib();
}
const appReady = (async function init() {
  await DB.open();
  try {
    for (const f of await DB.all('fonts')) { try { await addFontFace(f.name, f.blob); } catch (e) {} }
    MYSTYLES = (await DB.all('styles')).sort((a, b) => a.added - b.added);
    await seedBuiltins(); await seedShapes2(); await seedShapes3();
    await loadLibrary();
    const st = await DB.get('state', 'current');
    if (st) {
      if (st.photo && st.photo.blob) { IMG.set(st.photo.id, await blobImg(st.photo.blob)); photoBlob = st.photo.blob; photoId = st.photo.id; }
      Object.assign(S.bg, st.bg || {}); S.layers = st.layers || [];
      if (S.bg.img && !IMG.has(S.bg.img)) S.bg.img = null;
      if (st.lastFont) S.lastFont = st.lastFont; if (st.lastStyle) S.lastStyle = st.lastStyle;
    }
  } catch (e) { console.warn('storage', e); }
  buildFonts(); renderTpls(); syncUI();
  sizeCanvas(); new ResizeObserver(sizeCanvas).observe(cv);
  commit();
  Promise.all(FONTS.map(F => document.fonts.load(`${F.w} 40px "${F.f}"`).catch(() => {}))).then(() => { requestDraw(); renderPresets(); });
  if (!ANDROID && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

/* ---------- Android app hooks ---------- */
// Back button: close an open window first.
window.rgfBack = () => {
  if (!$('#ytModal').hidden) { $('#ytClose').click(); return true; }
  for (const id of ['#cutModal', '#tagModal']) if (!$(id).hidden) { if (id === '#cutModal') closeCut(); else $(id).hidden = true; return true; }
  if (S.moveBg) { $('#bMoveBg').click(); return true; }
  if (S.sel) { select(null); requestDraw(); return true; }
  return false;
};
// A picture shared to the app from the Gallery becomes the photo.
window.rgfShared = async url => {
  await appReady;
  try { const r = await fetch(url); await setPhoto(await r.blob()); openTab('photo'); } catch (e) { toast('That picture could not be opened.'); }
  if (window.RGFAndroid) RGFAndroid.sharedDone();
};

// One tap: find the main subject of the whole photo. Opens the cut-out window with it already picked,
// so you can check it, fix it, then "Save + put on thumbnail".
$('#bSubject').onclick = () => { if (!S.bg.img) { toast('Open a photo first'); return; } openCutFromPhoto(null, true); };
