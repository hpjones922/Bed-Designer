/* Bed Designer engine: rules and scoring, no network.
   Works in plan coordinates (feet). y = 0 is the back of the bed (house side),
   y grows toward the viewing edge. Tune the numbers in RULES. */
(function (root) {
'use strict';

const RULES = {
  wallClear: 1.0,        // ft from wall to shrub edge (half width + this)
  wallClearTight: 0.5,   // used when the bed is too shallow for the full clearance
  fill: 0.88,            // spacing = mature width x fill (10-15% overlap)
  rowGap: 0.75,          // neighbouring rows may overlap this much of half widths
  minBackH: 3.5,         // back-row plants reach at least this tall
  frontMaxH: 2,          // front-row plants stay at or under this
  depthRule: 0.67,       // tallest plant about 2/3 of bed depth (soft)
  candidates: 50,        // seeded layouts tried per Generate
  marginalPenalty: 2.5,
  edgeIn: 0.5            // plant center at least this share of its radius inside the outline
};

// ---------- helpers ----------
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const mean = a => (a[0] + a[1]) / 2;
const hOf = p => mean(p.h), wOf = p => mean(p.w);

function polyArea(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
function polyPerim(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function inside(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function edgeDist(P, x, y) {
  let m = 1e9;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l));
    m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return m;
}
function scan(P, x) { // longest vertical segment of the bed at x
  const ys = [];
  for (let i = 0; i < P.length; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
    if ((x1 <= x && x2 > x) || (x2 <= x && x1 > x)) ys.push(y1 + (x - x1) * (y2 - y1) / (x2 - x1));
  }
  ys.sort((a, b) => a - b);
  let best = null;
  for (let i = 0; i + 1 < ys.length; i += 2) if (!best || ys[i + 1] - ys[i] > best[1] - best[0]) best = [ys[i], ys[i + 1]];
  return best;
}

// ---------- light ----------
function lightBand(sun) {
  const h = sun.when === 'dappled' ? sun.hrs * 0.6 : sun.hrs;
  if (h >= 6) return {key: 'full', label: 'Full sun'};
  if (h >= 3) return {key: 'part', label: 'Part sun / part shade'};
  return {key: 'shade', label: 'Shade'};
}
// 'ok' | 'marginal' | 'no'
function sunFit(p, sun) {
  const h = sun.when === 'dappled' ? sun.hrs * 0.6 : sun.hrs;
  const maxPM = sun.when === 'morning' || sun.when === 'dappled' ? p.s[2] + 2 : p.s[2];
  if (h > maxPM) return 'no';
  if (h < p.s[0]) return 'no';
  if (h < p.s[1]) return 'marginal';
  return 'ok';
}

// ---------- roles ----------
function roleOK(p, role, lim) {
  const h = hOf(p), w = wOf(p);
  if (role === 'accent') return lim.accentTypes.includes(p.t) && w <= lim.accentW;
  if (p.t === 'tree') return false;
  if (p.t === 'columnar' && role !== 'back') return false;
  if (role === 'back') return p.h[1] >= RULES.minBackH && p.t !== 'ground' && p.t !== 'fern' && (!lim.maxH || h <= lim.maxH) && w <= lim.wBack;
  if (role === 'mid') return h >= 1.5 && h <= Math.min(4, lim.maxH || 99) && p.t !== 'ground' && w <= lim.wMid;
  if (role === 'single') return h <= Math.min(4, lim.maxH || 99) && w <= lim.wMid && p.t !== 'columnar';
  if (role === 'front') return p.h[1] <= RULES.frontMaxH && w <= lim.wFront;
  return false;
}

function baseScore(p, role, o, lim) {
  const th = o.theme;
  let s = 0;
  p.tg.forEach(t => { s += th.w[t] || 0; });
  if (o.mine && p.mine) s += 1;
  if (o.nativePref && p.nat) s += 2;
  const evT = o.evShare;
  s += (p.ev ? evT : 1 - evT) * 2;
  if (o.favor.includes(p.bc)) s += 1.5;
  const f = sunFit(p, o.sun);
  if (f === 'marginal') s -= RULES.marginalPenalty;
  const h = hOf(p);
  if (role === 'back') {
    const cap = lim.maxH || 8;
    s += 1.5 * Math.min(h / cap, 1);
    const soft = RULES.depthRule * lim.depth + 1.5;
    if (h > soft) s -= (h - soft);
  }
  if (role === 'front' && h <= 1) s += 0.3;
  return s;
}

function passes(p, o) {
  if (sunFit(p, o.sun) === 'no') return false;
  if (!p.so.includes(o.soil)) return false;
  if (!p.mo.includes(o.moist)) return false;
  if (o.deerOnly && !p.dr) return false;
  if (p.mt > o.maint) return false;
  if (p.bc && o.avoid.includes(p.bc)) return false;
  return true;
}

function candidatesFor(role, o, lim) {
  return o.plants.filter(p => passes(p, o) && roleOK(p, role, lim))
    .map(p => ({p, s: baseScore(p, role, o, lim)}))
    .sort((a, b) => b.s - a.s);
}

// ---------- layout ----------
function buildRows(P, bb, rowsSpec, widths, backdrop, step) {
  // returns {role: [run, ...]}, run = [{x,y,s}] with arc length s
  const tracks = {};
  const add = (key, x, y) => { (tracks[key] = tracks[key] || []).push({x, y}); };
  for (let x = bb.x0 + step / 2; x < bb.x1; x += step) {
    const seg = scan(P, x); if (!seg) continue;
    const [yb, yf] = seg, d = yf - yb;
    const g = RULES.rowGap;
    if (backdrop === 'island') {
      const wc = widths.back, wm = widths.mid, wf = widths.front;
      const yc = (yb + yf) / 2;
      const ya = yb + wf / 2 * 0.9, yz = yf - wf / 2 * 0.9;
      if (rowsSpec.includes('back') && d >= wc * 0.8) add('back', x, yc);
      if (rowsSpec.includes('front') && yc - ya >= (wc + wf) / 2 * g) { add('frontA', x, ya); add('frontZ', x, yz); }
      if (rowsSpec.includes('mid')) {
        const ma = (ya + yc) / 2, mz = (yz + yc) / 2;
        if (ma - ya >= (wm + wf) / 2 * g && yc - ma >= (wm + wc) / 2 * g) { add('midA', x, ma); add('midZ', x, mz); }
      }
      continue;
    }
    if (rowsSpec.length === 1) { // single row
      const w = widths.single;
      if (d >= w * 0.7) add('single', x, (yb + yf) / 2);
      continue;
    }
    const wb = widths.back, wf = widths.front, wm = widths.mid;
    let clr = backdrop === 'wall' ? RULES.wallClear : 0.1;
    if (backdrop === 'wall' && d < wb + wf + 1.5) clr = RULES.wallClearTight;
    const yB = yb + wb / 2 + clr;
    const yF = yf - wf / 2 * 0.9;
    const backFits = yF - yB >= (wb + wf) / 2 * g;
    if (backFits) add('back', x, yB);
    if (rowsSpec.includes('front')) add('front', x, backFits ? yF : (yb + yf) / 2);
    if (rowsSpec.includes('mid') && backFits) {
      const yM = (yB + yF) / 2;
      if (yM - yB >= (wb + wm) / 2 * g && yF - yM >= (wm + wf) / 2 * g) add('mid', x, yM);
    }
  }
  // split tracks into runs at gaps, add arc length
  const out = {};
  Object.entries(tracks).forEach(([k, pts]) => {
    const runs = []; let cur = [];
    pts.forEach((pt, i) => {
      if (i && pt.x - pts[i - 1].x > step * 1.5) { runs.push(cur); cur = []; }
      cur.push(pt);
    });
    if (cur.length) runs.push(cur);
    runs.forEach(r => { let s = 0; r.forEach((pt, i) => { if (i) s += Math.hypot(pt.x - r[i - 1].x, pt.y - r[i - 1].y); pt.s = s; }); });
    out[k] = runs;
  });
  return out;
}
function at(run, s) {
  let i = 1; while (i < run.length - 1 && run[i].s < s) i++;
  const a = run[i - 1], b = run[i] || a, span = (b.s - a.s) || 1, t = Math.max(0, Math.min(1, (s - a.s) / span));
  return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
}
function sequence(ids, role, theme, R) {
  // returns a function giving the species for the i-th plant in a row
  if (ids.length === 1) return () => ids[0];
  if (role === 'back') return i => ids[i % ids.length];       // shrubs repeat evenly
  const seq = []; let k = 0;
  while (seq.length < 400) { const g = theme.drift[Math.floor(R() * theme.drift.length)]; for (let j = 0; j < g; j++) seq.push(ids[k % ids.length]); k++; }
  return i => seq[i];
}

function layoutOnce(P, o, lim, rowsSpec, picks, R) {
  const placed = o.locked.map(l => ({sp: l.sp, x: l.x, y: l.y, r: wOf(o.byId[l.sp]) / 2, role: 'locked', lock: true}));
  const clash = (x, y, r, k) => placed.some(q => Math.hypot(q.x - x, q.y - y) < (r + q.r) * k);
  // accents first
  if (picks.accent) {
    const pa = o.byId[picks.accent], ra = wOf(pa) / 2;
    const ends = (o.theme.sym || lim.length >= 22) ? [0, 1] : [0];
    ends.forEach(e => {
      const x = e ? lim.bb.x1 - ra - 0.3 : lim.bb.x0 + ra + 0.3;
      const seg = scan(P, x); if (!seg) return;
      const y = o.backdrop === 'island' ? (seg[0] + seg[1]) / 2 : Math.min(seg[0] + ra + 0.75, (seg[0] + seg[1]) / 2);
      if (inside(P, x, y) && edgeDist(P, x, y) >= ra * RULES.edgeIn && !clash(x, y, ra, 0.8)) placed.push({sp: pa.id, x, y, r: ra, role: 'accent'});
    });
  }
  const widths = {};
  ['back', 'mid', 'front', 'single'].forEach(r => { if (picks[r]) widths[r] = Math.max(...picks[r].map(id => wOf(o.byId[id]))); });
  const runs = buildRows(P, lim.bb, rowsSpec, widths, o.backdrop, 0.1);
  const order = ['back', 'single', 'midA', 'midZ', 'mid', 'frontA', 'frontZ', 'front'];
  order.forEach(key => {
    const role = key.replace(/[AZ]$/, '');
    if (!runs[key] || !picks[role]) return;
    const next = sequence(picks[role], role, o.theme, R);
    let idx = 0;
    runs[key].forEach(run => {
      const L = run[run.length - 1].s;
      const items = []; let s = null;
      for (;;) {
        const sp = o.byId[next(idx + items.length)], w = wOf(sp);
        const ns = s === null ? w / 2 : s + (items[items.length - 1].w + w) / 2 * o.fill;
        if (ns + w / 2 * 0.8 > L) break;
        items.push({sp, w, s: ns}); s = ns;
        if (items.length > 300) break;
      }
      if (!items.length) {
        const sp = o.byId[next(idx)];
        if (L >= wOf(sp) * 0.6) items.push({sp, w: wOf(sp), s: wOf(sp) / 2});
      }
      if (!items.length) return;
      const last = items[items.length - 1];
      const first = items[0].s - items[0].w / 2, span = last.s + last.w / 2 - first;
      const shift = (L - span) / 2 - first;
      items.forEach(it => {
        const pt = at(run, it.s + shift), r = it.w / 2;
        if (!inside(P, pt.x, pt.y) || edgeDist(P, pt.x, pt.y) < r * RULES.edgeIn) return;
        if (clash(pt.x, pt.y, r, 0.6)) return;
        placed.push({sp: it.sp.id, x: pt.x, y: pt.y, r, role});
      });
      idx += items.length;
    });
  });
  return placed;
}

function scoreLayout(placed, area, o, picksFit, picks) {
  if (!placed.length) return -1e9;
  let empty = 0;
  Object.keys(picks).forEach(r => { if (r !== 'accent' && !placed.some(q => q.role === r)) empty++; });
  let cov = 0; placed.forEach(q => { cov += Math.PI * q.r * q.r; });
  cov = Math.min(cov / area, 1.6);
  let s = -Math.abs(cov - 0.95) * 3 - empty * 4;
  const sp = [...new Set(placed.map(q => q.sp))].map(id => o.byId[id]);
  const months = new Set(); sp.forEach(p => p.bm.forEach(m => months.add(m)));
  let mc = 0; for (let m = 3; m <= 11; m++) if (months.has(m)) mc++;
  s += mc / 9 * 3;
  [[3, 4, 5], [6, 7, 8], [9, 10, 11]].forEach(g => { if (g.some(m => months.has(m))) s += 0.5; });
  const evFrac = placed.filter(q => o.byId[q.sp].ev).length / placed.length;
  s -= Math.abs(evFrac - o.evShare) * 3;
  const nT = Math.max(3, Math.min(8, Math.round(area / 20) + 2));
  s -= Math.abs(sp.length - nT) * 0.4;
  s += picksFit * 0.5;
  return s;
}

function design(input) {
  const o = Object.assign({
    backdrop: 'wall', sun: {hrs: 6, when: 'all'}, soil: 'c', moist: 'm', themeKey: 'native',
    maxH: 0, deerOnly: false, nativePref: false, maint: 3, evShare: null, favor: [], avoid: [],
    accent: true, fill: RULES.fill, seed: 1, locked: [], overrides: {}, plants: root.PLANTS || []
  }, input);
  o.theme = (root.THEMES || {})[o.themeKey] || Object.values(root.THEMES)[0];
  if (o.evShare === null || o.evShare === undefined || o.evShare === '') o.evShare = o.theme.ev;
  o.byId = {}; o.plants.forEach(p => { o.byId[p.id] = p; });
  o.locked = (o.locked || []).filter(l => o.byId[l.sp]);
  const P = o.poly;
  const res = {placed: [], rows: [], warnings: [], light: lightBand(o.sun), flags: {}, stats: {}};
  if (!P || P.length < 3) { res.warnings.push('Outline the bed first.'); return res; }

  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const bb = {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
  const area = polyArea(P), perim = polyPerim(P);
  // median local depth
  const ds = []; for (let x = bb.x0 + 0.05; x < bb.x1; x += 0.25) { const g = scan(P, x); if (g) ds.push(g[1] - g[0]); }
  ds.sort((a, b) => a - b);
  const depth = ds.length ? ds[Math.floor(ds.length / 2)] : 0;
  const length = bb.x1 - bb.x0;
  let backEdge = 0;
  if (o.backdrop === 'wall') P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (Math.abs(a[1] - bb.y0) < 0.75 && Math.abs(b[1] - bb.y0) < 0.75) backEdge += Math.hypot(b[0] - a[0], b[1] - a[1]); });
  res.stats = {area, perim, edging: Math.max(0, perim - backEdge), mulchCY: area * 0.25 / 27, depth, length};

  const island = o.backdrop === 'island';
  const dEff = island ? depth / 2 : depth;
  let rowsSpec;
  if (island) rowsSpec = depth >= 7 ? ['back', 'mid', 'front'] : depth >= 4 ? ['back', 'front'] : ['single'];
  else rowsSpec = depth < 2.5 ? ['single'] : depth < 8 ? ['back', 'front'] : ['back', 'mid', 'front'];

  const lim = {
    depth, length, bb, maxH: +o.maxH || 0,
    wBack: island ? Math.max(2, depth * 0.5) : Math.max(2, depth * (rowsSpec.length === 2 ? 0.75 : 0.6)),
    wMid: rowsSpec[0] === 'single' ? Math.max(1, depth) : Math.max(1.5, dEff * 0.38),
    wFront: Math.min(3, Math.max(1, dEff * 0.38)),
    accentTypes: o.theme.accent, accentW: Math.min(Math.max(4, depth * 1.4), length * 0.25)
  };
  const roles = rowsSpec.slice();
  const cands = {};
  roles.forEach(r => { cands[r] = candidatesFor(r, o, lim); });
  if (o.accent && o.theme.accent.length && length >= 10 && dEff >= 3) cands.accent = candidatesFor('accent', o, lim).filter(c => sunFit(c.p, o.sun) === 'ok');
  roles.forEach(r => { if (!cands[r].length) res.warnings.push(`No plant in the list fits the ${r === 'single' ? 'row' : r + ' row'} with these settings.`); });

  // try seeded layouts, keep the best
  let best = null;
  for (let i = 0; i < RULES.candidates; i++) {
    const R = rng(o.seed * 1009 + i * 7919);
    const used = new Set(o.locked.map(l => l.sp));
    const picks = {}; let fit = 0, nf = 0;
    const pickRole = (r, k) => {
      if (o.overrides[r] && o.overrides[r].every(id => o.byId[id])) { picks[r] = o.overrides[r].slice(); o.overrides[r].forEach(id => used.add(id)); return; }
      const list = (cands[r] || []).map(c => ({c, j: c.s + R() * 1.6})).sort((a, b) => b.j - a.j).map(x => x.c).filter(c => !used.has(c.p.id));
      const sel = list.slice(0, k);
      if (sel.length) { picks[r] = sel.map(c => c.p.id); sel.forEach(c => { used.add(c.p.id); fit += c.s; nf++; }); }
    };
    if (cands.accent && cands.accent.length) {
      if (o.overrides.accent) picks.accent = o.overrides.accent[0];
      else { const a = cands.accent.map(c => ({c, j: c.s + R() * 1.6})).sort((x, y) => y.j - x.j)[0]; picks.accent = a.c.p.id; used.add(a.c.p.id); }
    }
    roles.forEach(r => {
      let k = r === 'single' ? Math.max(o.theme.spr.mid, 1) : o.theme.spr[r] || 1;
      const runLen = length;
      const w = cands[r] && cands[r][0] ? wOf(cands[r][0].p) : 2;
      k = Math.max(1, Math.min(k, Math.floor(runLen / (w * 2.5)) || 1));
      pickRole(r, k);
    });
    const placed = layoutOnce(P, o, lim, rowsSpec, picks, R);
    const sc = scoreLayout(placed, area, o, nf ? fit / nf : 0, picks);
    if (!best || sc > best.sc) best = {sc, placed, picks};
  }
  res.placed = best.placed;
  const nameRole = {back: island ? 'Center' : 'Back', mid: 'Middle', front: island ? 'Edges' : 'Front', single: 'Row', accent: 'Accent'};
  ['accent'].concat(roles).forEach(r => {
    const ids = r === 'accent' ? (best.picks.accent ? [best.picks.accent] : []) : best.picks[r] || [];
    if (!ids.length) return;
    const live = ids.filter(id => best.placed.some(q => q.sp === id && q.role === r));
    if (!live.length) return;
    res.rows.push({role: r, label: nameRole[r], ids: live, alts: (cands[r] || []).slice(0, 12).map(c => c.p.id)});
  });
  // sun flags for everything placed
  res.placed.forEach(q => { const f = sunFit(o.byId[q.sp], o.sun); if (f !== 'ok') res.flags[q.sp] = f; });
  res.rowsSpec = rowsSpec;
  res.picks = best.picks;
  return res;
}

// plants that suit a spot, for manual adds and swaps
function suitable(input) {
  const o = Object.assign({sun: {hrs: 6, when: 'all'}, soil: 'c', moist: 'm', themeKey: 'native', deerOnly: false, nativePref: false, maint: 3, favor: [], avoid: [], evShare: null, plants: root.PLANTS || []}, input);
  o.theme = root.THEMES[o.themeKey] || Object.values(root.THEMES)[0];
  if (o.evShare === null || o.evShare === undefined || o.evShare === '') o.evShare = o.theme.ev;
  const lim = {depth: 6, maxH: 0};
  return o.plants.filter(p => passes(p, o)).map(p => ({p, s: baseScore(p, 'mid', o, lim), fit: sunFit(p, o.sun)})).sort((a, b) => b.s - a.s);
}

const api = {design, suitable, sunFit, lightBand, polyArea, inside, RULES};
root.BedEngine = api;
if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
