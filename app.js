/* Bed Designer app: screens, photo tracing, saved jobs. */
{
'use strict';
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const FILL = {std: 0.88, quick: 0.75, roomy: 1.0};
const COLORS = [['white', '#F4F4EE'], ['pink', '#E58FB6'], ['red', '#C8324A'], ['purple', '#8A5BC4'], ['blue', '#6C86D8'], ['yellow', '#EBC33A'], ['orange', '#E68A2E']];
const ROLE_ORDER = {accent: 0, back: 1, single: 2, ai: 2, mid: 3, front: 4, locked: 5, added: 5};
const ROLE_NAME = {accent: 'Accent', back: 'Back row', single: 'Row', ai: 'Claude\'s design', mid: 'Middle row', front: 'Front row', locked: 'Added by you', added: 'Added by you'};

const DEF = {
  v: 1, name: '', photo: null, iw: 0, ih: 0,
  poly: [], closed: false, quad: null, quadAuto: true,
  L: 20, D: 6, backdrop: 'wall',
  sunHrs: 6, sunWhen: 'all', facing: 'East', soil: 'c', moist: 'm', maxH: '', deerOnly: false,
  theme: 'native', maint: 3, fill: 'std', evShare: null, favor: [], avoid: [], nativePref: false, accent: true, useMine: true,
  seed: 1, placed: null, rows: [], warn: [], edited: false, overrides: {}, aiPlants: []
};
let S = clone(DEF);
let img = null;           // loaded photo
let mode = 'outline';
let sel = -1;             // selected plant index in S.placed
let adding = null;        // species id waiting to be placed
let myPlants = [];

// ---------- storage (IndexedDB, falls back to memory) ----------
const Store = {
  db: null, mem: {jobs: {}, kv: {}}, ok: false,
  open() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('bedDesigner', 1);
        rq.onupgradeneeded = () => { const db = rq.result; db.createObjectStore('jobs', {keyPath: 'name'}); db.createObjectStore('kv', {keyPath: 'k'}); };
        rq.onsuccess = () => { this.db = rq.result; this.ok = true; res(); };
        rq.onerror = () => res();
        rq.onblocked = () => res();
      } catch (e) { res(); }
    });
  },
  tx(store, fn, mode2) {
    if (!this.db) return Promise.resolve(fn(null));
    return new Promise(res => {
      try {
        const t = this.db.transaction(store, mode2 || 'readonly'), os = t.objectStore(store);
        const rq = fn(os);
        t.oncomplete = () => res(rq && rq.result);
        t.onerror = () => res(undefined);
      } catch (e) { res(undefined); }
    });
  },
  put(store, val) { if (!this.db) { this.mem[store][val.name || val.k] = clone(val); return Promise.resolve(); } return this.tx(store, os => os.put(val), 'readwrite'); },
  get(store, key) { if (!this.db) return Promise.resolve(this.mem[store][key]); return this.tx(store, os => os.get(key)); },
  all(store) { if (!this.db) return Promise.resolve(Object.values(this.mem[store])); return this.tx(store, os => os.getAll()).then(r => r || []); },
  del(store, key) { if (!this.db) { delete this.mem[store][key]; return Promise.resolve(); } return this.tx(store, os => os.delete(key), 'readwrite'); }
};
let saveT = 0;
function autosave() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { Store.put('kv', {k: 'current', state: S}); }, 600);
}

// ---------- geometry ----------
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    if (Math.abs(A[i][i]) < 1e-12) return null;
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  return solve(A, b);
}
function applyH(h, x, y) { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; }

function dims() { // natural pixel size of the drawing surface
  if (S.photo && S.iw) return [S.iw, S.ih];
  const r = Math.max(0.2, Math.min(1.2, (+S.D || 6) / (+S.L || 20)));
  return [1200, Math.round(1200 * r)];
}
function defaultQuad() { return S.photo ? [[0.15, 0.45], [0.85, 0.45], [0.85, 0.85], [0.15, 0.85]] : [[0.04, 0.06], [0.96, 0.06], [0.96, 0.94], [0.04, 0.94]]; }
function quad() { return S.quad || defaultQuad(); }
function mats() {
  const [W, H] = dims(), L = +S.L || 1, D = +S.D || 1;
  const src = quad().map(p => [p[0] * W, p[1] * H]);
  const dst = [[0, 0], [L, 0], [L, D], [0, D]];
  const toPlan = homography(src, dst), toImg = homography(dst, src);
  return toPlan && toImg ? {toPlan, toImg, W, H} : null;
}
function planPoly() {
  if (!S.closed || S.poly.length < 3) return null;
  const m = mats(); if (!m) return null;
  return S.poly.map(p => applyH(m.toPlan, p[0] * m.W, p[1] * m.H));
}
function fitQuadToPoly() {
  if (!S.quadAuto || S.poly.length < 3) return;
  const xs = S.poly.map(p => p[0]), ys = S.poly.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  S.quad = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// ---------- plants ----------
function allPlants() { return S.useMine ? PLANTS.concat(myPlants) : PLANTS.concat(myPlants.map(p => Object.assign({}, p, {hidden: true}))); }
function byId(id) { return PLANTS.find(p => p.id === id) || myPlants.find(p => p.id === id) || (S.aiPlants || []).find(p => p.id === id); }
function engineOpts() {
  return {
    backdrop: S.backdrop, sun: {hrs: +S.sunHrs, when: S.sunWhen}, soil: S.soil, moist: S.moist, themeKey: S.theme,
    maxH: +S.maxH || 0, deerOnly: S.deerOnly, nativePref: S.nativePref, maint: +S.maint, evShare: S.evShare,
    favor: S.favor, avoid: S.avoid, accent: S.accent, fill: FILL[S.fill], seed: S.seed, overrides: S.overrides,
    plants: S.useMine ? PLANTS.concat(myPlants) : PLANTS.slice(), mine: S.useMine
  };
}
const sunOf = () => ({hrs: +S.sunHrs, when: S.sunWhen});

// ---------- design ----------
function generate(newSeed) {
  const poly = planPoly();
  const msg = $('genMsg');
  if (!poly) { msg.textContent = 'Outline the bed first: tap around its edge on the photo, or use Rectangle.'; msg.className = 'msg err'; return; }
  if (newSeed) { S.seed = 1 + Math.floor(Math.random() * 99999); S.overrides = {}; }
  const locked = (S.placed || []).filter(q => q.lock && byId(q.sp)).map(q => ({sp: q.sp, x: q.x, y: q.y}));
  const r = BedEngine.design(Object.assign(engineOpts(), {poly, locked}));
  S.placed = r.placed.map(q => ({sp: q.sp, x: q.x, y: q.y, role: q.lock ? 'added' : q.role, lock: !!q.lock}));
  S.rows = r.rows; S.warn = r.warnings; S.edited = false; sel = -1;
  msg.textContent = S.placed.length ? `${S.placed.length} plants placed. Tap Try another for a different layout.` : 'No plants fit. Loosen the filters or check the outline.';
  msg.className = S.placed.length ? 'msg' : 'msg err';
  renderAll(); autosave();
}
let settleT = 0;
function settingsChanged(geom) {
  renderSite(); autosave();
  if (!S.placed || !S.placed.length) { drawStage(); drawPlan(); renderList(); return; }
  if (!S.edited) { clearTimeout(settleT); settleT = setTimeout(() => generate(false), geom ? 250 : 120); }
  else { $('genMsg').textContent = 'Settings changed. Design my bed redoes the layout and keeps locked plants.'; $('genMsg').className = 'msg'; renderAll(); }
}

// ---------- drawing ----------
const stage = $('stage'), plan = $('plan');
function sizeCanvas(cv, aspect) {
  const w = cv.parentElement.clientWidth || 600, dpr = window.devicePixelRatio || 1;
  const h = Math.round(w * aspect);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
  return {w, h, dpr};
}
function legend() { // species -> number, in row order
  const ids = [];
  (S.placed || []).slice().sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9)).forEach(q => { if (!ids.includes(q.sp)) ids.push(q.sp); });
  const m = {}; ids.forEach((id, i) => { m[id] = i + 1; });
  return {ids, m};
}
function marker(ctx, x, y, rx, ry, rot, p, n, locked, selected, k) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, 2), Math.max(ry, 2), rot, 0, Math.PI * 2);
  ctx.fillStyle = hexA(p.col, 0.62); ctx.fill();
  ctx.lineWidth = (selected ? 3.5 : 1.6) * k; ctx.strokeStyle = selected ? '#FFD54A' : 'rgba(255,255,255,.95)';
  if (locked) ctx.setLineDash([5 * k, 3 * k]);
  ctx.stroke(); ctx.setLineDash([]);
  const fs = Math.max(10 * k, Math.min(16 * k, Math.min(rx, ry) * 0.9));
  if (Math.min(rx, ry) > 5 * k) {
    ctx.font = `800 ${fs}px -apple-system,Segoe UI,Roboto,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(n, x, y); ctx.fillStyle = '#fff'; ctx.fillText(n, x, y);
  }
  ctx.restore();
}
function hexA(hex, a) { const h = (hex || '#5E8F4A').replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

function drawStage() {
  const [W, H] = dims();
  const {w, h, dpr} = sizeCanvas(stage, H / W);
  const ctx = stage.getContext('2d');
  const sc = w / W * dpr, k = dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, stage.width, stage.height);
  if (img && S.photo) ctx.drawImage(img, 0, 0, stage.width, stage.height);
  else {
    ctx.fillStyle = '#E4E9DF'; ctx.fillRect(0, 0, stage.width, stage.height);
    const m = mats();
    if (m) { // 1 ft grid inside the reference rectangle
      ctx.strokeStyle = 'rgba(63,125,58,.18)'; ctx.lineWidth = 1;
      for (let x = 0; x <= +S.L; x++) { const a = applyH(m.toImg, x, 0), b = applyH(m.toImg, x, +S.D); ctx.beginPath(); ctx.moveTo(a[0] * sc, a[1] * sc); ctx.lineTo(b[0] * sc, b[1] * sc); ctx.stroke(); }
      for (let y = 0; y <= +S.D; y++) { const a = applyH(m.toImg, 0, y), b = applyH(m.toImg, +S.L, y); ctx.beginPath(); ctx.moveTo(a[0] * sc, a[1] * sc); ctx.lineTo(b[0] * sc, b[1] * sc); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(28,43,54,.55)'; ctx.font = `600 ${12 * k}px -apple-system,sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('Back (house side)', stage.width / 2, 14 * k); ctx.fillText('Front (viewing side)', stage.width / 2, stage.height - 6 * k);
  }
  const P = S.poly.map(p => [p[0] * W * sc, p[1] * H * sc]);
  // bed fill
  if (P.length) {
    ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    if (S.closed) { ctx.closePath(); ctx.fillStyle = 'rgba(120,84,45,.22)'; ctx.fill(); }
    ctx.lineWidth = 2.5 * k; ctx.strokeStyle = '#FFD54A'; if (!S.closed) ctx.setLineDash([7 * k, 5 * k]); ctx.stroke(); ctx.setLineDash([]);
  }
  // plants
  const m = mats();
  if (m && S.placed && S.placed.length && S.closed) {
    const lg = legend();
    S.placed.map((q, i) => ({q, i})).sort((a, b) => a.q.y - b.q.y).forEach(({q, i}) => {
      const p = byId(q.sp); if (!p) return;
      const r = (p.w[0] + p.w[1]) / 4;
      const c = applyH(m.toImg, q.x, q.y), ex = applyH(m.toImg, q.x + r, q.y), ey = applyH(m.toImg, q.x, q.y + r);
      const rx = Math.hypot(ex[0] - c[0], ex[1] - c[1]) * sc, ry = Math.hypot(ey[0] - c[0], ey[1] - c[1]) * sc;
      marker(ctx, c[0] * sc, c[1] * sc, rx, ry, Math.atan2(ex[1] - c[1], ex[0] - c[0]), p, lg.m[q.sp], q.lock, i === sel, k);
    });
  }
  // points and corners
  if (mode === 'outline') P.forEach((p, i) => {
    ctx.beginPath(); ctx.arc(p[0], p[1], (i === 0 && !S.closed ? 9 : 7) * k, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 && !S.closed && P.length > 2 ? '#6FAE4E' : '#FFD54A'; ctx.fill(); ctx.lineWidth = 2 * k; ctx.strokeStyle = '#1C2B36'; ctx.stroke();
  });
  if (mode === 'corners' || (S.closed && !S.quadAuto && mode !== 'plants')) {
    const Q = quad().map(p => [p[0] * W * sc, p[1] * H * sc]);
    ctx.beginPath(); Q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.lineWidth = 2 * k; ctx.strokeStyle = mode === 'corners' ? '#6FD3E0' : 'rgba(111,211,224,.5)'; ctx.setLineDash([6 * k, 4 * k]); ctx.stroke(); ctx.setLineDash([]);
    if (mode === 'corners') {
      const lab = ['BL', 'BR', 'FR', 'FL'];
      Q.forEach((p, i) => {
        ctx.beginPath(); ctx.arc(p[0], p[1], 11 * k, 0, Math.PI * 2); ctx.fillStyle = '#6FD3E0'; ctx.fill(); ctx.lineWidth = 2 * k; ctx.strokeStyle = '#1C2B36'; ctx.stroke();
        ctx.fillStyle = '#1C2B36'; ctx.font = `800 ${9 * k}px -apple-system,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab[i], p[0], p[1]);
      });
    }
  }
}

let planView = null; // {ppf, ox, oy}
function drawPlan() {
  const poly = planPoly();
  const L = +S.L || 10, D = +S.D || 5;
  let xs = [0, L], ys = [0, D];
  if (poly) { xs = xs.concat(poly.map(p => p[0])); ys = ys.concat(poly.map(p => p[1])); }
  (S.placed || []).forEach(q => { const p = byId(q.sp); if (!p) return; const r = (p.w[0] + p.w[1]) / 4; xs.push(q.x - r, q.x + r); ys.push(q.y - r, q.y + r); });
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1.6;
  const aspect = Math.max(0.25, Math.min(1.4, (y1 - y0) / (x1 - x0)));
  const {w, dpr} = sizeCanvas(plan, aspect);
  const ctx = plan.getContext('2d'), k = dpr;
  const ppf = Math.min(plan.width / (x1 - x0), plan.height / (y1 - y0));
  const ox = (plan.width - (x1 - x0) * ppf) / 2 - x0 * ppf, oy = (plan.height - (y1 - y0) * ppf) / 2 - y0 * ppf;
  planView = {ppf, ox, oy, k};
  const X = x => ox + x * ppf, Y = y => oy + y * ppf;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#F4F6F1'; ctx.fillRect(0, 0, plan.width, plan.height);
  // grid
  ctx.lineWidth = 1;
  for (let x = Math.ceil(x0); x <= x1; x++) { ctx.strokeStyle = x % 5 ? 'rgba(28,43,54,.07)' : 'rgba(28,43,54,.18)'; ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), plan.height); ctx.stroke(); }
  for (let y = Math.ceil(y0); y <= y1; y++) { ctx.strokeStyle = y % 5 ? 'rgba(28,43,54,.07)' : 'rgba(28,43,54,.18)'; ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(plan.width, Y(y)); ctx.stroke(); }
  // house line
  if (S.backdrop === 'wall' && poly) {
    const yb = Math.min(...poly.map(p => p[1]));
    ctx.fillStyle = '#C9CFD4'; ctx.fillRect(0, Y(yb) - 10 * k, plan.width, 10 * k);
    ctx.fillStyle = '#5A6B78'; ctx.font = `700 ${11 * k}px -apple-system,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('HOUSE / WALL', 8 * k, Y(yb) - 11 * k);
  }
  if (!poly) {
    ctx.fillStyle = '#5A6B78'; ctx.font = `600 ${14 * k}px -apple-system,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Close the outline to see the plan', plan.width / 2, plan.height / 2); return;
  }
  ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.closePath();
  ctx.fillStyle = 'rgba(120,84,45,.16)'; ctx.fill(); ctx.lineWidth = 2.5 * k; ctx.strokeStyle = '#7A5A33'; ctx.stroke();
  const lg = legend();
  (S.placed || []).forEach((q, i) => {
    const p = byId(q.sp); if (!p) return;
    const r = (p.w[0] + p.w[1]) / 4 * ppf;
    marker(ctx, X(q.x), Y(q.y), r, r, 0, p, lg.m[q.sp], q.lock, i === sel, k);
  });
  // scale bar
  const bar = ppf * 5 > plan.width * 0.4 ? 1 : 5;
  ctx.fillStyle = '#1C2B36'; ctx.fillRect(10 * k, plan.height - 14 * k, bar * ppf, 4 * k);
  ctx.font = `700 ${11 * k}px -apple-system,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(bar + ' ft', 10 * k, plan.height - 17 * k);
}

// ---------- pointer interaction ----------
let drag = null;
function stagePt(e) {
  const r = stage.getBoundingClientRect(), [W, H] = dims();
  return {nx: (e.clientX - r.left) / r.width, ny: (e.clientY - r.top) / r.height, px: (e.clientX - r.left) / r.width * W, py: (e.clientY - r.top) / r.height * H, s: W / r.width};
}
function distSeg(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}
stage.addEventListener('pointerdown', e => {
  const pt = stagePt(e), [W, H] = dims(), hit = 24 * pt.s;
  const P = S.poly.map(p => [p[0] * W, p[1] * H]);
  if (mode === 'outline') {
    const idx = P.findIndex(p => Math.hypot(p[0] - pt.px, p[1] - pt.py) < hit);
    if (idx === 0 && !S.closed && P.length >= 3) { S.closed = true; fitQuadToPoly(); afterGeom(); return; }
    if (idx >= 0) { drag = {kind: 'pt', i: idx}; stage.setPointerCapture(e.pointerId); return; }
    if (S.closed) {
      let bi = -1, bd = hit * 0.7;
      P.forEach((a, i) => { const d = distSeg(pt.px, pt.py, a, P[(i + 1) % P.length]); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) { S.poly.splice(bi + 1, 0, [pt.nx, pt.ny]); drag = {kind: 'pt', i: bi + 1}; stage.setPointerCapture(e.pointerId); afterGeom(); }
      return;
    }
    S.poly.push([pt.nx, pt.ny]); afterGeom(); return;
  }
  if (mode === 'corners') {
    const Q = quad().map(p => [p[0] * W, p[1] * H]);
    let bi = -1, bd = hit * 1.3;
    Q.forEach((p, i) => { const d = Math.hypot(p[0] - pt.px, p[1] - pt.py); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) { S.quad = clone(quad()); S.quadAuto = false; drag = {kind: 'q', i: bi}; stage.setPointerCapture(e.pointerId); }
    return;
  }
  // plants mode
  const m = mats(); if (!m) return;
  const pl = applyH(m.toPlan, pt.px, pt.py);
  plantTap(pl[0], pl[1], (q, p) => {
    const c = applyH(m.toImg, q.x, q.y);
    const r = (p.w[0] + p.w[1]) / 4, ex = applyH(m.toImg, q.x + r, q.y);
    return Math.hypot(c[0] - pt.px, c[1] - pt.py) < Math.max(hit, Math.hypot(ex[0] - c[0], ex[1] - c[1]));
  });
});
stage.addEventListener('pointermove', e => {
  if (!drag) return;
  const pt = stagePt(e), nx = Math.max(0, Math.min(1, pt.nx)), ny = Math.max(0, Math.min(1, pt.ny));
  if (drag.kind === 'pt') { S.poly[drag.i] = [nx, ny]; if (S.closed) fitQuadToPoly(); }
  else { S.quad[drag.i] = [nx, ny]; }
  drawStage();
});
const endDrag = () => { if (drag) { drag = null; afterGeom(); } };
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

plan.addEventListener('pointerdown', e => {
  if (!planView || !planPoly()) return;
  const r = plan.getBoundingClientRect(), d = planView;
  const cx = (e.clientX - r.left) / r.width * plan.width, cy = (e.clientY - r.top) / r.height * plan.height;
  const x = (cx - d.ox) / d.ppf, y = (cy - d.oy) / d.ppf, hit = 20 * d.k / d.ppf;
  plantTap(x, y, (q, p) => Math.hypot(q.x - x, q.y - y) < Math.max(hit, (p.w[0] + p.w[1]) / 4));
});

function plantTap(x, y, isHit) {
  if (adding) {
    if (!BedEngine.inside(planPoly(), x, y)) { flash($('genMsg'), 'Tap inside the bed outline.', true); return; }
    S.placed = S.placed || [];
    S.placed.push({sp: adding, x, y, role: 'added', lock: true});
    S.edited = true; sel = S.placed.length - 1; adding = null; $('addBtn').textContent = 'Tap to place';
    renderAll(); autosave(); return;
  }
  if (!S.placed) return;
  let best = -1, bd = 1e9;
  S.placed.forEach((q, i) => { const p = byId(q.sp); if (p && isHit(q, p)) { const dd = Math.hypot(q.x - x, q.y - y); if (dd < bd) { bd = dd; best = i; } } });
  sel = best; renderSel(); drawStage(); drawPlan();
  if (best >= 0 && mode !== 'plants') setMode('plants');
}
function afterGeom() { drawStage(); drawPlan(); renderStats(); settingsChanged(true); }

function setMode(m) {
  mode = m;
  [['outline', 'mOutline'], ['corners', 'mCorners'], ['plants', 'mPlants']].forEach(([k, id]) => $(id).classList.toggle('on', k === m));
  stage.classList.toggle('drawing', m !== 'plants');
  $('outlineTools').classList.toggle('hide', m !== 'outline');
  $('modeHint').textContent = {
    outline: S.closed ? 'Drag points to adjust. Tap an edge to add a point.' : 'Tap around the edge of the bed. Tap the green first point to close it.',
    corners: 'Optional, for angled photos. Drag the 4 corners onto a rectangle on the ground (BL and BR along the back, FL and FR at the front). The length and depth below are that rectangle\'s size.',
    plants: adding ? 'Tap inside the bed to place the plant.' : 'Tap a plant to lock, swap or remove it.'
  }[m];
  drawStage();
}
$('mOutline').onclick = () => setMode('outline');
$('mCorners').onclick = () => setMode('corners');
$('mPlants').onclick = () => setMode('plants');
$('undoPt').onclick = () => { if (S.closed) S.closed = false; else S.poly.pop(); setMode('outline'); afterGeom(); };
$('clearOut').onclick = () => { S.poly = []; S.closed = false; S.quadAuto = true; S.quad = null; S.placed = null; S.rows = []; sel = -1; setMode('outline'); renderAll(); autosave(); };
$('rectOut').onclick = () => { S.poly = clone(quad()); S.closed = true; setMode('outline'); afterGeom(); };

// ---------- photo ----------
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }
async function takeFile(f) {
  if (!f) return;
  try {
    const url = URL.createObjectURL(f);
    const im = await loadImg(url);
    const max = 1600, s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    S.photo = c.toDataURL('image/jpeg', 0.82); S.iw = c.width; S.ih = c.height;
    img = await loadImg(S.photo);
    if (!S.closed) { S.poly = []; S.quad = null; S.quadAuto = true; }
    setMode('outline'); renderAll(); autosave();
    $('view-design').querySelector('.a-stage').scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (e) { flash($('genMsg'), 'That photo could not be opened. Try a JPEG or PNG.', true); }
}
$('camIn').onchange = e => { takeFile(e.target.files[0]); e.target.value = ''; };
$('fileIn').onchange = e => { takeFile(e.target.files[0]); e.target.value = ''; };
$('noPhoto').onclick = () => { S.photo = null; img = null; S.iw = S.ih = 0; S.quad = null; S.quadAuto = true; setMode('outline'); renderAll(); autosave(); };

// ---------- form binding ----------
const NUM = ['L', 'D', 'sunHrs'];
const FIELDS = ['L', 'D', 'backdrop', 'sunHrs', 'sunWhen', 'soil', 'moist', 'facing', 'maxH', 'theme', 'maint', 'fill'];
const CHECKS = ['deerOnly', 'nativePref', 'accent', 'useMine'];
function fillForm() {
  FIELDS.forEach(id => { $(id).value = S[id]; });
  CHECKS.forEach(id => { $(id).checked = !!S[id]; });
  $('evShare').value = Math.round((S.evShare ?? THEMES[S.theme].ev) * 100);
  $('jobName').value = S.name || '';
  renderChips(); renderSite();
}
FIELDS.forEach(id => $(id).addEventListener('input', () => {
  let v = $(id).value;
  if (NUM.includes(id)) { v = parseFloat(v); if (!(v > 0) && id !== 'sunHrs') return; if (isNaN(v)) return; }
  S[id] = v;
  if (id === 'theme') { S.overrides = {}; if (S.evShare === null) $('evShare').value = Math.round(THEMES[S.theme].ev * 100); }
  if (id === 'L' || id === 'D') { if (!S.photo) drawStage(); settingsChanged(true); }
  else settingsChanged(false);
}));
CHECKS.forEach(id => $(id).addEventListener('change', () => { S[id] = $(id).checked; if (id === 'useMine') fillAddList(); settingsChanged(false); }));
$('evShare').addEventListener('input', () => { S.evShare = +$('evShare').value / 100; settingsChanged(false); });
$('evReset').onclick = () => { S.evShare = null; $('evShare').value = Math.round(THEMES[S.theme].ev * 100); settingsChanged(false); };
$('jobName').addEventListener('input', () => { S.name = $('jobName').value; autosave(); });

function renderChips() {
  $('colorChips').innerHTML = COLORS.map(([c, hx]) => `<button type="button" class="chip ${S.favor.includes(c) ? 'fav' : ''} ${S.avoid.includes(c) ? 'avo' : ''}" data-c="${c}"><i style="background:${hx}"></i>${c}</button>`).join('');
}
$('colorChips').addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const c = b.dataset.c;
  if (S.favor.includes(c)) { S.favor = S.favor.filter(x => x !== c); S.avoid.push(c); }
  else if (S.avoid.includes(c)) S.avoid = S.avoid.filter(x => x !== c);
  else S.favor.push(c);
  renderChips(); settingsChanged(false);
});
function renderSite() {
  $('sunVal').textContent = `${S.sunHrs} hours`;
  const b = BedEngine.lightBand(sunOf());
  const note = {full: 'Sun lovers do well.', part: 'Most shrubs do well; full-sun bloomers may bloom less.', shade: 'Shade plants only.'}[b.key];
  $('lightRead').innerHTML = `<b>${b.label}.</b> ${note}`;
  const th = THEMES[S.theme];
  $('themeBlurb').textContent = th.blurb;
  $('evVal').textContent = Math.round((S.evShare ?? th.ev) * 100) + '%' + (S.evShare === null ? ' (style default)' : '');
}

// ---------- plant list ----------
function stats() {
  const poly = planPoly(); if (!poly) return null;
  const area = BedEngine.polyArea(poly);
  let per = 0, back = 0; const yb = Math.min(...poly.map(p => p[1]));
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); per += l; if (Math.abs(a[1] - yb) < 0.75 && Math.abs(b[1] - yb) < 0.75) back += l; });
  return {area, edging: S.backdrop === 'wall' ? per - back : per, mulch: area * 0.25 / 27};
}
function renderStats() {
  const st = stats(), n = (S.placed || []).length;
  const card = (t, v, u) => `<div class="stat"><div class="tag">${t}</div><div class="big">${v}</div><div class="unit">${u}</div></div>`;
  $('stats').innerHTML = st ? card('Plants', n, 'total') + card('Bed area', Math.round(st.area), 'sq ft') + card('Mulch at 3 in', st.mulch.toFixed(1), 'cubic yards') + card('Edging', Math.round(st.edging), 'ft') : '<div class="hint">Outline the bed to see its area, mulch and edging.</div>';
}
function renderList() {
  renderStats();
  const lg = legend(), sun = sunOf();
  const warns = (S.warn || []).slice();
  if (S.edited && !(S.placed || []).every(q => q.role === 'ai')) warns.push('You have edited this layout by hand.');
  const box = $('plantList');
  if (!S.placed || !S.placed.length) { box.innerHTML = '<div class="hint" style="margin-top:12px">Set the site and style, then tap Design my bed.</div>'; $('warns').innerHTML = warns.map(w => `<div class="warnBox">${esc(w)}</div>`).join(''); return; }
  const groups = {};
  S.placed.forEach(q => { const r = q.role === 'locked' ? 'added' : q.role; (groups[r] = groups[r] || {}); groups[r][q.sp] = (groups[r][q.sp] || 0) + 1; });
  const marg = lg.ids.filter(id => BedEngine.sunFit(byId(id), sun) === 'marginal').map(id => byId(id).n);
  if (marg.length) warns.push(`Borderline for this sun: ${marg.join(', ')}. They may grow thin or bloom less.`);
  const bad = lg.ids.filter(id => BedEngine.sunFit(byId(id), sun) === 'no').map(id => byId(id).n);
  if (bad.length) warns.push(`Not suited to this much sun or shade: ${bad.join(', ')}.`);
  const offList = lg.ids.filter(id => byId(id).ai).map(id => byId(id).n);
  if (offList.length) warns.push(`Not in the app's zone 7b list, so not checked: ${offList.join(', ')}.`);
  $('warns').innerHTML = warns.map(w => `<div class="warnBox">${esc(w)}</div>`).join('');
  const roles = Object.keys(groups).sort((a, b) => (ROLE_ORDER[a] ?? 9) - (ROLE_ORDER[b] ?? 9));
  const fill = FILL[S.fill];
  box.innerHTML = roles.map(r => `<div class="roleHead">${ROLE_NAME[r] || r}</div>` + Object.entries(groups[r]).map(([id, qty]) => {
    const p = byId(id); if (!p) return '';
    const fit = BedEngine.sunFit(p, sun);
    const w = (p.w[0] + p.w[1]) / 2;
    const months = p.bm && p.bm.length ? monthSpan(p.bm) : '';
    const row = (S.rows || []).find(x => x.role === r);
    const alts = row ? row.alts.filter(a => a !== id) : [];
    const swap = alts.length ? `<div class="swap"><select data-swap="${esc(id)}" data-role="${r}" aria-label="Swap ${esc(p.n)}"><option value="">Swap for…</option>${alts.map(a => { const ap = byId(a); return ap ? `<option value="${esc(a)}">${esc(ap.n)}</option>` : ''; }).join('')}</select></div>` : '';
    return `<div class="plantRow">
      <div class="num" style="background:${esc(p.col)}">${lg.m[id]}</div>
      <div class="nm"><b>${esc(p.n)}</b> <span class="sci">${esc(p.b || '')}</span>
        <div class="meta">${fmt(p.h)} ft tall × ${fmt(p.w)} ft wide · space ${(w * fill).toFixed(1)} ft${months ? ' · blooms ' + months : ''}</div>
        <div class="meta">${p.ev ? '<span class="badge">Evergreen</span>' : ''}${p.nat ? '<span class="badge nat">Native</span>' : ''}${p.dr ? '<span class="badge">Deer resistant</span>' : ''}${fit === 'marginal' ? '<span class="badge mar">Borderline sun</span>' : ''}${p.mine ? '<span class="badge">My plant</span>' : ''}${p.ai ? '<span class="badge mar">Not in list</span>' : ''} ${esc(p.nt || '')}</div>
      </div>
      <div class="qty">${qty}<span>plants</span></div>
      ${swap}
    </div>`;
  }).join('')).join('');
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function monthSpan(bm) { return bm.length === 1 ? MON[bm[0] - 1] : MON[bm[0] - 1] + '–' + MON[bm[bm.length - 1] - 1]; }
function fmt(a) { return a[0] === a[1] ? String(a[0]) : `${a[0]}–${a[1]}`; }

$('plantList').addEventListener('change', e => {
  const s = e.target.closest('[data-swap]'); if (!s || !s.value) return;
  const from = s.dataset.swap, to = s.value, role = s.dataset.role;
  if (S.edited || role === 'added') {
    S.placed.forEach(q => { if (q.sp === from && (q.role === role || (role === 'added' && q.lock))) q.sp = to; });
    S.edited = true; renderAll(); autosave(); return;
  }
  const row = (S.rows || []).find(x => x.role === role);
  const ids = row ? row.ids.map(id => id === from ? to : id) : [to];
  S.overrides = Object.assign({}, S.overrides, {[role]: ids});
  generate(false);
});

// ---------- selected plant ----------
function renderSel() {
  const card = $('selCard');
  if (sel < 0 || !S.placed || !S.placed[sel]) { card.classList.add('hide'); return; }
  const q = S.placed[sel], p = byId(q.sp), lg = legend();
  const opts = BedEngine.suitable(Object.assign(engineOpts(), {})).filter(o => o.p.id !== q.sp).slice(0, 40);
  card.classList.remove('hide');
  card.innerHTML = `<div class="head"><div class="num" style="background:${esc(p.col)}">${lg.m[q.sp]}</div><div><b>${esc(p.n)}</b><div class="hint" style="margin:0">${ROLE_NAME[q.role] || ''} · ${fmt(p.h)} × ${fmt(p.w)} ft${q.lock ? ' · locked' : ''}</div></div></div>
    <div class="btns">
      <button class="btn" type="button" data-act="lock">${q.lock ? 'Unlock' : 'Lock in place'}</button>
      <button class="btn" type="button" data-act="del">Remove</button>
      <button class="btn" type="button" data-act="close">Done</button>
    </div>
    <div class="field"><label for="selSwap">Swap this plant</label><select id="selSwap"><option value="">Choose a plant…</option>${opts.map(o => `<option value="${esc(o.p.id)}">${esc(o.p.n)}${o.fit === 'marginal' ? ' (borderline sun)' : ''}</option>`).join('')}</select></div>`;
}
$('selCard').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a || sel < 0) return;
  const q = S.placed[sel];
  if (a.dataset.act === 'lock') { q.lock = !q.lock; }
  if (a.dataset.act === 'del') { S.placed.splice(sel, 1); sel = -1; S.edited = true; }
  if (a.dataset.act === 'close') sel = -1;
  renderAll(); autosave();
});
$('selCard').addEventListener('change', e => {
  if (e.target.id !== 'selSwap' || !e.target.value || sel < 0) return;
  S.placed[sel].sp = e.target.value; S.placed[sel].lock = true; S.edited = true;
  renderAll(); autosave();
});
function fillAddList() {
  const list = BedEngine.suitable(engineOpts());
  const fitIds = new Set(list.map(o => o.p.id));
  const rest = allPlants().filter(p => !fitIds.has(p.id) && !p.hidden).sort((a, b) => a.n.localeCompare(b.n));
  $('addSp').innerHTML = `<optgroup label="Suits this site">${list.map(o => `<option value="${esc(o.p.id)}">${esc(o.p.n)}${o.fit === 'marginal' ? ' (borderline sun)' : ''}</option>`).join('')}</optgroup>` +
    `<optgroup label="Other plants">${rest.map(p => `<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('')}</optgroup>`;
}
$('addBtn').onclick = () => {
  if (!planPoly()) { flash($('genMsg'), 'Close the outline first.', true); return; }
  if (adding) { adding = null; $('addBtn').textContent = 'Tap to place'; setMode('plants'); return; }
  adding = $('addSp').value; $('addBtn').textContent = 'Cancel';
  setMode('plants');
  flash($('genMsg'), 'Tap inside the bed on the photo or the plan to place it.');
};

$('genBtn').onclick = () => generate(!S.placed || !S.placed.length ? true : false);
$('regenBtn').onclick = () => generate(true);

// ---------- views ----------
function setView(v) {
  ['design', 'plants', 'jobs'].forEach(k => { $('view-' + k).classList.toggle('hide', k !== v); $('tab' + k[0].toUpperCase() + k.slice(1)).classList.toggle('on', k === v); });
  if (v === 'jobs') renderJobs();
  if (v === 'plants') renderLib();
  if (v === 'design') renderAll();
  try { history.replaceState(null, '', v === 'design' ? location.pathname + location.search : '#' + v); } catch (e) {}
}
$('tabDesign').onclick = () => setView('design');
$('tabPlants').onclick = () => setView('plants');
$('tabJobs').onclick = () => setView('jobs');

// ---------- plant library ----------
function renderLib() {
  const q = $('libQ').value.trim().toLowerCase(), t = $('libT').value, onlyFit = $('libFit').checked, sun = sunOf();
  const list = PLANTS.concat(myPlants).filter(p => (!q || (p.n + ' ' + (p.b || '')).toLowerCase().includes(q)) && (!t || p.t === t))
    .map(p => ({p, fit: BedEngine.sunFit(p, sun) === 'no' || !p.so.includes(S.soil) || !p.mo.includes(S.moist) ? 'no' : BedEngine.sunFit(p, sun)}))
    .filter(o => !onlyFit || o.fit !== 'no');
  $('libCount').textContent = `${list.length} plants`;
  const lbl = {ok: 'Suits site', marginal: 'Borderline', no: 'Not for this site'};
  $('lib').innerHTML = list.map(({p, fit}) => `<div class="libItem"><span class="dot" style="background:${esc(p.col)}"></span>
    <div><b>${esc(p.n)}</b> <span class="hint" style="font-style:italic">${esc(p.b || '')}</span>
    <div class="hint" style="margin:2px 0 0">${fmt(p.h)} × ${fmt(p.w)} ft · ${p.s[0]}+ hrs sun, best ${p.s[1]}+${p.bm && p.bm.length ? ' · blooms ' + monthSpan(p.bm) : ''}</div>
    <div class="hint" style="margin:2px 0 0">${p.ev ? '<span class="badge">Evergreen</span>' : ''}${p.nat ? '<span class="badge nat">Native</span>' : ''}${p.dr ? '<span class="badge">Deer resistant</span>' : ''} ${esc(p.nt || '')}</div>
    ${p.mine ? `<button class="btn" type="button" data-delmine="${esc(p.id)}" style="margin-top:6px;min-height:36px;padding:6px 10px">Remove from my plants</button>` : ''}</div>
    <span class="fit ${fit}">${lbl[fit]}</span></div>`).join('');
}
['libQ', 'libT'].forEach(id => $(id).addEventListener('input', renderLib));
$('libFit').addEventListener('change', renderLib);
$('lib').addEventListener('click', e => {
  const b = e.target.closest('[data-delmine]'); if (!b) return;
  myPlants = myPlants.filter(p => p.id !== b.dataset.delmine);
  Store.put('kv', {k: 'myPlants', list: myPlants}); renderLib(); fillAddList();
});
// my plants form
const STYLE_TAG = Object.keys(THEMES);
let mpStyles = [];
function renderMpStyles() { $('mpStyles').innerHTML = STYLE_TAG.map(k => `<button type="button" class="chip ${mpStyles.includes(k) ? 'fav' : ''}" data-st="${k}">${esc(THEMES[k].name)}</button>`).join(''); }
$('mpStyles').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; const k = b.dataset.st; mpStyles = mpStyles.includes(k) ? mpStyles.filter(x => x !== k) : mpStyles.concat(k); renderMpStyles(); });
$('mpBc').innerHTML = '<option value="">None or not showy</option>' + COLORS.map(([c]) => `<option value="${c}">${c}</option>`).join('');
$('mpSave').onclick = () => {
  const n = $('mpName').value.trim(), h = parseFloat($('mpH').value), w = parseFloat($('mpW').value);
  if (!n || !(h > 0) || !(w > 0)) { flash($('mpMsg'), 'Enter a name, height and width.', true); return; }
  const sun = {full: [6, 6, 12], part: [3, 4, 10], shade: [0, 1, 5]}[$('mpSun').value];
  myPlants.push({id: 'my-' + Date.now().toString(36), n, b: '', t: $('mpType').value, h: [h, h], w: [w, w], s: sun, ev: $('mpEv').checked ? 1 : 0, nat: $('mpNat').checked ? 1 : 0, dr: $('mpDr').checked ? 1 : 0, mt: 1, so: 'cls', mo: 'dmw', bm: [], bc: $('mpBc').value, col: $('mpCol').value, tg: mpStyles.slice(), nt: 'Added by you.', mine: true});
  Store.put('kv', {k: 'myPlants', list: myPlants});
  ['mpName', 'mpH', 'mpW'].forEach(id => { $(id).value = ''; });
  flash($('mpMsg'), `${n} added.`); renderLib(); fillAddList();
};

// ---------- jobs ----------
async function renderJobs() {
  const jobs = (await Store.all('jobs')).sort((a, b) => b.ts - a.ts);
  $('jobCnt').textContent = jobs.length;
  $('jobList').innerHTML = jobs.map(j => {
    const ds = new Date(j.ts).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
    const th = typeof j.thumb === 'string' && j.thumb.startsWith('data:image/') ? j.thumb : '';
    return `<div class="job">${th ? `<img alt="" src="${esc(th)}">` : '<img alt="">'}
      <div class="nm"><b>${esc(j.name)}</b><span>${ds} · ${esc(j.size || '')}</span></div>
      <button class="btn" type="button" data-load="${esc(j.name)}">Load</button>
      <button class="btn" type="button" data-dup="${esc(j.name)}">Duplicate</button>
      <button class="btn" type="button" data-rm="${esc(j.name)}" aria-label="Delete ${esc(j.name)}">✕</button></div>`;
  }).join('') || '<div class="hint">No saved jobs yet. Save one from the Design page.</div>';
  if (!Store.ok) $('jobMsg').textContent = 'Storage is unavailable here, so saves last for this visit only. They persist in the installed app.';
}
function thumb() {
  try {
    const c = document.createElement('canvas'), w = 240, h = Math.round(240 * stage.height / stage.width);
    c.width = w; c.height = h; c.getContext('2d').drawImage(stage, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.7);
  } catch (e) { return ''; }
}
$('saveJob').onclick = async () => {
  const name = $('jobName').value.trim();
  if (!name) { $('jobName').focus(); flash($('saveMsg'), 'Enter a job name first.', true); return; }
  S.name = name;
  const st = stats();
  await Store.put('jobs', {name, ts: Date.now(), state: clone(S), thumb: thumb(), size: st ? `${Math.round(st.area)} sq ft · ${(S.placed || []).length} plants` : ''});
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  flash($('saveMsg'), `Saved “${name}”.`); renderJobs(); autosave();
};
$('jobList').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.load !== undefined) { const j = await Store.get('jobs', b.dataset.load); if (j) { await applyState(j.state); setView('design'); } }
  if (b.dataset.dup !== undefined) {
    const j = await Store.get('jobs', b.dataset.dup); if (!j) return;
    let n = j.name + ' copy', i = 2; const all = await Store.all('jobs');
    while (all.some(x => x.name === n)) n = `${j.name} copy ${i++}`;
    const c = clone(j); c.name = n; c.state.name = n; c.ts = Date.now(); await Store.put('jobs', c); renderJobs();
  }
  if (b.dataset.rm !== undefined) {
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Delete?'; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; b.textContent = '✕'; } }, 3000); return; }
    await Store.del('jobs', b.dataset.rm); renderJobs();
  }
});
async function applyState(st) {
  S = Object.assign(clone(DEF), st || {});
  if (!THEMES[S.theme]) S.theme = DEF.theme;
  img = null; sel = -1; adding = null;
  if (S.photo && /^data:image\//.test(S.photo)) { try { img = await loadImg(S.photo); } catch (e) { S.photo = null; } } else S.photo = null;
  fillForm(); fillAddList(); setMode(S.closed ? 'plants' : 'outline'); renderAll();
}
$('exportBtn').onclick = async () => {
  const data = {app: 'bed-designer', v: 1, exported: new Date().toISOString(), jobs: await Store.all('jobs'), myPlants};
  const blob = new Blob([JSON.stringify(data)], {type: 'application/json'});
  saveBlob(blob, `bed-designer-${new Date().toLocaleDateString('en-CA')}.json`, $('jobMsg'));
};
$('importIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d || d.app !== 'bed-designer' || !Array.isArray(d.jobs)) throw 0;
    let n = 0;
    for (const j of d.jobs) { if (j && typeof j.name === 'string' && j.state && typeof j.state === 'object') { await Store.put('jobs', {name: j.name.slice(0, 120), ts: +j.ts || Date.now(), state: j.state, thumb: typeof j.thumb === 'string' ? j.thumb : '', size: String(j.size || '')}); n++; } }
    if (Array.isArray(d.myPlants)) {
      d.myPlants.forEach(p => { if (p && p.id && !myPlants.some(m => m.id === p.id) && Array.isArray(p.h) && Array.isArray(p.w) && Array.isArray(p.s)) myPlants.push(Object.assign({tg: [], bm: [], so: 'cls', mo: 'dmw', mt: 1, col: '#5E8F4A', mine: true}, p)); });
      Store.put('kv', {k: 'myPlants', list: myPlants});
    }
    flash($('jobMsg'), `Imported ${n} job${n === 1 ? '' : 's'}.`); renderJobs(); fillAddList();
  } catch (err) { flash($('jobMsg'), 'That file is not a Bed Designer export.', true); }
};
function saveBlob(blob, name, msgEl) {
  const file = typeof File === 'function' ? new File([blob], name, {type: blob.type}) : null;
  if (file && navigator.canShare && navigator.canShare({files: [file]})) {
    navigator.share({files: [file], title: name}).catch(() => {});
    return;
  }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    flash(msgEl, 'File saved to your downloads.');
  } catch (e) { flash(msgEl, 'Saving files is blocked here. It works in the installed app.', true); }
}
$('imgBtn').onclick = () => {
  if (!S.placed || !S.placed.length) { flash($('saveMsg'), 'Design the bed first.', true); return; }
  const lg = legend(), pad = 16, lineH = 26;
  const out = document.createElement('canvas'), w = stage.width, rows = lg.ids.length;
  out.width = w; out.height = stage.height + pad * 2 + rows * lineH;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.width, out.height); ctx.drawImage(stage, 0, 0);
  const counts = {}; S.placed.forEach(q => { counts[q.sp] = (counts[q.sp] || 0) + 1; });
  ctx.font = '600 15px -apple-system,Segoe UI,Roboto,sans-serif'; ctx.textBaseline = 'middle';
  lg.ids.forEach((id, i) => {
    const p = byId(id), y = stage.height + pad + i * lineH + lineH / 2;
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(pad + 10, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(lg.m[id], pad + 10, y);
    ctx.fillStyle = '#16222C'; ctx.textAlign = 'left'; ctx.fillText(`${p.n} × ${counts[id]}`, pad + 30, y);
  });
  out.toBlob(b => { if (b) saveBlob(b, `${(S.name || 'bed-design').replace(/[^\w-]+/g, '-')}.png`, $('saveMsg')); }, 'image/png');
};
$('printBtn').onclick = () => { try { window.print(); } catch (e) { flash($('saveMsg'), 'Printing is blocked here. It works in the installed app.', true); } };
$('newBtn').onclick = () => {
  const b = $('newBtn');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Clear everything? Tap again'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'New job'; }, 3000); return; }
  b.dataset.armed = ''; b.textContent = 'New job';
  applyState(clone(DEF)); autosave();
};


// ---------- copy-and-paste design with Claude ----------
function aiPrompt() {
  const poly = planPoly();
  if (!poly) return null;
  const st = stats(), th = THEMES[S.theme], band = BedEngine.lightBand(sunOf());
  const when = {morning: 'mostly morning', afternoon: 'mostly afternoon', all: 'spread through the day', dappled: 'filtered through trees'}[S.sunWhen];
  const behind = {wall: 'house wall or fence along the back edge (y = 0)', open: 'open, viewed from the front', island: 'island, viewed from all sides'}[S.backdrop];
  const pts = poly.map(p => `(${p[0].toFixed(1)}, ${p[1].toFixed(1)})`).join(' ');
  const list = BedEngine.suitable(engineOpts()).map(o => `${o.p.id}: ${o.p.n}, ${fmt(o.p.h)} ft tall x ${fmt(o.p.w)} ft wide${o.fit === 'marginal' ? ' (borderline sun)' : ''}`);
  return [
    'Design a planting plan for a landscape bed in USDA zone 7b (Franklin County, North Carolina Piedmont). My photo of the bed is attached.',
    '',
    'Bed',
    `- Outline in feet. x runs left to right along the front; y runs from the back edge (y = 0) toward the viewing side. Points: ${pts}`,
    `- About ${(+S.L).toFixed(1)} ft long by ${(+S.D).toFixed(1)} ft deep, ${Math.round(st.area)} sq ft`,
    `- Behind the bed: ${behind}`,
    '',
    'Site',
    `- Direct sun: ${S.sunHrs} hours, ${when} (${band.label.toLowerCase()})`,
    `- Soil: ${{c: 'clay', l: 'loam', s: 'sandy'}[S.soil]}, ${{d: 'dry', m: 'average moisture', w: 'wet or slow to drain'}[S.moist]}; the bed faces ${String(S.facing).toLowerCase()}`,
    `- Height limit: ${+S.maxH ? S.maxH + ' ft' : 'none'}`,
    `- Deer-resistant plants only: ${S.deerOnly ? 'yes' : 'no'}`,
    '',
    'Style',
    `- ${th.name}: ${th.blurb}`,
    `- Care level: ${{1: 'low only', 2: 'low to medium', 3: 'any'}[S.maint]}; evergreen share about ${Math.round((S.evShare ?? th.ev) * 100)}%`,
    S.favor.length ? `- Favor bloom colors: ${S.favor.join(', ')}` : null,
    S.avoid.length ? `- Avoid bloom colors: ${S.avoid.join(', ')}` : null,
    S.nativePref ? '- Prefer plants native to the Southeast' : null,
    '',
    'Rules',
    '- Give each plant\'s center point, inside the outline, spaced by mature width with 10 to 15% overlap.',
    `- Tallest plants at the ${S.backdrop === 'island' ? 'center' : 'back'}; shrubs at least half their width plus 1 ft from a wall.`,
    '- Use plants from the list below when you can, and give their id. For any other plant give its name, mature height and width in feet, and sun as "full", "part" or "shade".',
    '- Reply with one JSON code block in exactly this format, then up to 3 short sentences of notes:',
    '{"plants":[{"id":"dist-coppertone","x":3.5,"y":2.5},{"name":"Other plant","h":3,"w":3,"sun":"part","x":6.0,"y":4.0}],"notes":"one or two sentences"}',
    '',
    'Plant list (id: name, size)',
    ...list
  ].filter(l => l !== null).join('\n');
}
$('aiCopy').onclick = () => {
  const t = aiPrompt(), box = $('aiPrompt');
  if (!t) { flash($('aiMsg'), 'Close the bed outline first.', true); return; }
  box.value = t; box.classList.remove('hide');
  const done = () => flash($('aiMsg'), 'Prompt copied. Paste it into the Claude app with your photo.');
  const manual = () => { box.focus(); box.select(); flash($('aiMsg'), 'Copying is blocked here. The prompt is in the box above; select it and copy.', true); };
  try { navigator.clipboard.writeText(t).then(done, manual); } catch (e) { manual(); }
};
function norm(s) { return String(s || '').toLowerCase().replace(/[‘’'"“”]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function parseAi(raw) {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  try { return JSON.parse(body); } catch (e) { return null; }
}
$('aiApply').onclick = () => {
  const poly = planPoly();
  if (!poly) { flash($('aiMsg'), 'Close the bed outline first.', true); return; }
  const data = parseAi($('aiAnswer').value);
  if (!data || !Array.isArray(data.plants) || !data.plants.length) { flash($('aiMsg'), 'No plant list found in that answer. Paste the whole reply, including the JSON block.', true); return; }
  const lib = PLANTS.concat(myPlants), byName = {};
  lib.forEach(p => { byName[norm(p.n)] = p; });
  const custom = {}, placed = []; let outside = 0;
  data.plants.slice(0, 400).forEach(it => {
    if (!it || typeof it !== 'object') return;
    const x = +it.x, y = +it.y;
    if (!isFinite(x) || !isFinite(y)) return;
    let p = typeof it.id === 'string' ? lib.find(q => q.id === it.id) : null;
    const nm = norm(it.name);
    if (!p && nm) p = byName[nm] || (nm.length > 5 ? lib.find(q => norm(q.n).includes(nm)) : null);
    if (!p) {
      const name = String(it.name || it.id || 'Unnamed plant').slice(0, 80), key = norm(name) || 'plant';
      if (!custom[key]) {
        const h = Math.min(30, Math.max(0.2, +it.h || 3)), w = Math.min(30, Math.max(0.2, +it.w || 3));
        const sun = {full: [6, 6, 12], part: [3, 4, 10], shade: [0, 1, 5]}[it.sun] || [0, 3, 12];
        custom[key] = {id: 'ai-' + key.replace(/ /g, '-').slice(0, 40), n: name, b: '', t: h > 6 ? 'tree' : 'shrub', h: [h, h], w: [w, w], s: sun, ev: 0, nat: 0, dr: 0, mt: 1, so: 'cls', mo: 'dmw', bm: [], bc: '', col: '#8A9A5B', tg: [], nt: 'Suggested by Claude.', ai: true};
      }
      p = custom[key];
    }
    if (!BedEngine.inside(poly, x, y)) outside++;
    placed.push({sp: p.id, x, y, role: 'ai', lock: false});
  });
  if (!placed.length) { flash($('aiMsg'), 'The answer had no usable plant positions.', true); return; }
  S.aiPlants = Object.values(custom);
  S.placed = placed; S.rows = []; S.edited = true; sel = -1;
  S.warn = outside ? [`${outside} of Claude's plants sit outside your outline.`] : [];
  const notes = typeof data.notes === 'string' ? data.notes.slice(0, 400) : '';
  flash($('aiMsg'), `Drew ${placed.length} plants from Claude's answer.${notes ? ' Claude says: ' + notes : ''}`);
  setMode('plants'); renderAll(); autosave();
};

// ---------- misc ----------
function flash(el, t, err) { el.textContent = t; el.className = 'msg' + (err ? ' err' : ''); }
function renderAll() { drawStage(); drawPlan(); renderList(); renderSel(); renderSite(); }
$('theme').innerHTML = Object.entries(THEMES).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('');
let roT = 0;
new ResizeObserver(() => { cancelAnimationFrame(roT); roT = requestAnimationFrame(() => { drawStage(); drawPlan(); }); }).observe($('view-design'));
window.claude?.hot?.snapshot?.(() => S);

async function start(hotData) {
  await Store.open();
  const mp = await Store.get('kv', 'myPlants');
  if (mp && Array.isArray(mp.list)) myPlants = mp.list;
  renderMpStyles();
  let st = hotData && hotData.v ? hotData : null;
  if (!st) { const cur = await Store.get('kv', 'current'); if (cur && cur.state) st = cur.state; }
  await applyState(st || clone(DEF));
  renderJobs();
  const h = location.hash.slice(1);
  if (h === 'jobs' || h === 'plants') setView(h);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
