// The board: which diagrams are on it, where they sit, and every chalk mark they make, as a timeline.
// Board units: 3200 x 1700 slate. A style supplies the look (see styles.js); this file only says what is drawn and when.
import * as I from './ink.js';
import * as T from './theory.js';
export const DRUM = [['hat', 'hi-hat', [42, 44, 46]], ['crash', 'crash', [49, 55]], ['tom1', 'tom', [48, 50]], ['tom2', 'tom', [45, 47]], ['ride', 'ride', [51, 53, 59]], ['crash2', 'crash', [57, 52]], ['snare', 'snare', [37, 38, 40]], ['kick', 'kick', [35, 36]], ['floor', 'floor tom', [41, 43]]];
const KIT = { hat: [.1, .5, 1.1, .3, 1], crash: [.21, .16, 1.35, .34, 1], tom1: [.385, .3, .72, .58], tom2: [.575, .3, .76, .6], ride: [.885, .42, 1.4, .36, 1], crash2: [.74, .14, 1.35, .34, 1], snare: [.265, .7, .86, .62], kick: [.48, .76, 1.15, .78], floor: [.7, .7, 1, .74] };
export const PERC = { 54: 'tamb', 56: 'cowbell', 69: 'cabasa', 70: 'maracas', 81: 'triangle', 80: 'triangle', 85: 'sticks', 39: 'clap', 60: 'bongo', 61: 'bongo', 62: 'conga', 63: 'conga', 64: 'conga', 75: 'claves', 76: 'block', 77: 'block', 82: 'shaker' };
const fam = t => t.drums ? 'drums' : t.prog < 24 && !/guitar|bass/i.test(t.name) ? 'keys' : t.tuning || (t.prog >= 24 && t.prog < 40) ? 'neck' : 'keys';

// ---------- default arrangements
export function layoutFor(song, kind = 'auto', ids = null) {
  const L = [], add = (id, type, x, y, w, h, o = {}) => L.push({ id, type, x, y, w, h, on: true, ...o });
  const tabs = song.tabs, parts = [];
  if (tabs) song.S.tracks.forEach((t, i) => { if (song.active(i) && (!ids || ids.includes(i))) parts.push({ id: 't' + i, type: fam(t), k: i }); });
  else { if (song.lead.length) parts.push({ id: 'lead', type: 'neck', role: 'lead' }); if (song.bass.length) parts.push({ id: 'bass', type: 'neck', role: 'bass' }); }
  add('title', 'title', 70, 75, 1480, 105); add('info', 'info', 1560, 75, 900, 105); add('key', 'key', 2500, 75, 640, 105);
  if (kind === 'original' || (kind === 'auto' && !parts.length)) { add('chords', 'chords', 75, 215, 3050, 755); add('scaleG', 'scaleG', 170, 1030, 1930, 640); add('scaleP', 'scaleP', 2265, 1030, 865, 640); }
  else if (parts.length <= 2) {
    add('chords', 'chords', 75, 200, 3050, 560); add('scaleG', 'scaleG', 60, 785, 1540, 440); const a = parts[0], b = parts[1]; add(a.id, a.type, 1650, 785, 1500, 440, a); if (b) add(b.id, b.type, 60, 1240, 1540, 430, b); add('scaleP', 'scaleP', b ? 1690 : 60, 1240, b ? 1440 : 1540, 430);
  } else {
    const cells = [...parts]; if (cells.length < 8) cells.push({ id: 'scaleG', type: 'scaleG' }); if (cells.length < 6 && cells.length !== 4) cells.push({ id: 'scaleP', type: 'scaleP' }); const rows = Math.ceil(cells.length / 2), ch = rows > 2 ? 285 : 440; add('chords', 'chords', 75, 190, 3050, ch, { boxes: rows > 2 ? 'guitar' : undefined });
    const y0 = 190 + ch + 22, h = (1684 - y0) / rows; cells.forEach((c, i) => add(c.id, c.type, i % 2 ? 1650 : 60, y0 + (i >> 1) * h, cells.length % 2 && i === cells.length - 1 ? 1500 : 1500, h - 10, c));
  }
  for (const c of ['scaleG', 'scaleP']) if (!L.find(q => q.id === c)) add(c, c, 60, 1240, 1500, 420, { on: false });
  song.S.tracks.forEach((t, i) => { if (!L.find(q => q.id === 't' + i)) L.push({ id: 't' + i, type: fam(t), k: i, x: 60 + (i % 5) * 60, y: 800 + (i % 5) * 50, w: 1500, h: t.drums ? 420 : 430, on: false }); });
  for (const r of ['lead', 'bass']) if (!L.find(q => q.id === r) && song[r].length) L.push({ id: r, type: 'neck', role: r, x: 250, y: 950, w: 1500, h: 430, on: false });
  return L;
}
export const label = (w, song) => ({ title: 'Song title', info: 'Key, tempo, section', key: 'Colour key', chords: 'Chords', scaleG: 'Scale on guitar', scaleP: 'Scale on piano' }[w.type]) || (w.role === 'lead' ? 'Lead line neck' : w.role === 'bass' ? 'Bass line neck' : song.S.tracks[w.k]?.name || w.id);

// ---------- marks on the board
export function build(song, layout, opt = {}) {
  const pg = opt.page || { a: song.t0, b: song.t1 }, K = pg.a > song.t0 + .05 ? .1 : 1, T0 = pg.a, T1 = pg.b, EN = T1 + 99, items = [], paint = []; let n = 0;
  const g0 = song.segs.findIndex(q => q.e > T0 + .05), g1 = song.segs.findIndex(q => q.t >= T1 - .05), base = Math.max(0, g0), segs = song.segs.slice(base, (g1 < 0 ? song.segs.length : g1) + (T1 < song.t1 - .05 ? 3 : 0)).map((q, i) => i || q.t >= T0 ? q : { ...q, t: T0, beats: q.beats.filter(b => b >= T0 - .02).length ? q.beats.filter(b => b >= T0 - .02) : [T0] });
  const mark = (s, x, y, t0, t1, off = EN, dy) => { if (s) items.push({ s, x, y, t0, t1, off, dy, z: n++ }); };
  const one = (S, x, y, t0, d, off, dy) => { const k = S.length; S.forEach((s, i) => mark(s, x, y, t0 + d * i / k, t0 + d * (i + 1) / k, off, dy)); };
  const text = (t, x, by, cap, t0, d, o = {}) => { let X = o.center ? x - I.tw(t, cap) / 2 : o.right ? x - I.tw(t, cap) : x; const tot = t.length || 1, c = [...t]; c.forEach((q, i) => { if (q !== ' ') one(I.glyph(q, cap, o.color || 'white', o.lw ?? .075, i % 2), X, by, t0 + d * i / tot, d / tot * .95, o.off, o.dy); X += I.adv(q, cap); }); return X; };
  const spot = (x, y, r, t0, off, open) => items.push({ patch: r, open, x, y, t0, t1: t0 + .001, off, z: n++ });        // clears the guide lines behind a note
  const fit = (t, cap, w) => Math.min(cap, cap * w / Math.max(1, I.tw(t, cap)));
  // runs of equal values over the chords: f(seg) -> key or null  =>  [t0, t1, key, seg]
  const runs = f => { const o = []; for (const s of segs) { const k = f(s), l = o[o.length - 1]; if (l && l[2] === k && Math.abs(l[1] - s.t) < .02) l[1] = s.e; else o.push([s.t, s.e, k, s]); } const l = o[o.length - 1]; if (l) l[1] = EN; return o.filter(r => r[2] != null); };
  const tIn = (t, x, lead = .1, sw = .22) => t <= T0 + .01 ? T0 + K * (.75 + 1.35 * x / 3200) : t - lead + sw * x / 3200;        // first time: written in the opening; later: just ahead of the chord
  const tOut = (t, x) => t >= EN ? EN : t - .16 + .2 * x / 3200;
  const noteLab = (p, name) => name || (song.key.flat ? T.FL : T.SH)[((p % 12) + 12) % 12];
  const inLab = (s, x, y, r, t0, d, o = {}) => { const cap = Math.round(Math.min(r * 1.25, r * 1.95 * 40 / Math.max(40, I.tw(s, 40)))); text(s, x + cap * .02, y + cap / 2, cap, t0, d, { center: 1, lw: .1, ...o }); };

  // a fretboard with any tuning. tune: low to high
  const neckGeo = (w, ns, frets, title) => { const tight = w.h < 500, tiny = w.h < 400, top = title ? (tiny ? 78 : tight ? 92 : 128) : 34, bot = tiny ? 66 : tight ? 80 : 95, nx = w.x + 75 + (tight ? 60 : 72), fw = (w.x + w.w - nx - 8) / frets, sy = (w.h - top - bot) / (ns - 1), r = Math.max(12, Math.min(sy * .455, fw * .43, 45)); return { top, nx, fw, sy, r, ns, frets, y0: w.y + top, cap: tiny ? 40 : tight ? 46 : 58, x: f => f ? nx + (f - .5) * fw : nx - r - 22, y: s => w.y + top + (ns - 1 - s) * sy }; };
  const neckPaint = g => paint.push({ k: 'neck', g });
  const nums = (g, w) => [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].filter(f => f <= g.frets).forEach((f, i) => text('' + f, g.x(f), w.y + w.h - 4, Math.min(46, g.sy * .45 + 10), T0 + K * 2.3 + i * .04, .05, { center: 1, lw: .092 }));

  for (const w of layout) { if (!w.on) continue;
    if (w.type === 'title') { const cap = fit(song.title, Math.min(74, w.h * .72), w.w - 70); text(song.title, w.x + 6, w.y + w.h * .82, cap, T0 + K * 1.2, .7, { lw: .08 }); }
    else if (w.type === 'info') { const cap = Math.min(60, w.h * .58), R = []; for (const b of song.info) { if (b.e <= T0 + .05 || b.t >= T1 - .05) continue; const s = `${b.key}  ${b.bpm} bpm${b.sec ? '  ' + b.sec : ''}`, l = R[R.length - 1]; if (l && l.s === s) l.e = b.e; else R.push({ s, t: b.t, e: b.e }); }
      R.forEach((r, i) => { const f = fit(r.s, cap, w.w); text(r.s, w.x, w.y + w.h * .82, f, i ? r.t : T0 + K * 1.8, i ? .35 : .4, { lw: .08, off: i === R.length - 1 ? EN : r.e - .05 }); }); }
    else if (w.type === 'key') { const cap = Math.min(50, w.h * .5), y = w.y + w.h * .82 - cap / 2; one(I.disc(24, 'orange', 0), w.x + 26, y, T0 + K * 2.5, .12); let x = text('root', w.x + 66, y + cap / 2, cap, T0 + K * 2.55, .2, { lw: .085 }) + 74; one(I.ring(26, 'orange', 4.8, 1), x, y, T0 + K * 2.75, .12); text('chord note', x + 44, y + cap / 2, cap, T0 + K * 2.8, .35, { lw: .085 }); }
    else if (w.type === 'chords') chords(w);
    else if (w.type === 'scaleG') scaleNeck(w);
    else if (w.type === 'scaleP') scaleKeys(w);
    else if (w.type === 'neck') trackNeck(w);
    else if (w.type === 'keys') trackKeys(w);
    else if (w.type === 'drums') kit(w);
  }

  // ---- four chord cards; a card is rewritten with the next new chord as soon as it has been played
  function chords(w) {
    const n = 4, pitch = (w.w + 60) / n, cw = pitch - 70, both = w.h > 345 && w.boxes !== 'guitar', u = w.h / 735, ph = both ? w.h * .285 : 0, boxB = w.h - ph - (both ? 96 * Math.min(1, u + .1) : 58), by = 112 * Math.min(1, u * 1.12), sy = (boxB - by) / 4, sx = Math.min(50, sy * .74), bw = sx * 5, bdx = cw - bw - 22, r = Math.min(22, sx * .46, sy * .42), kw = cw / 14, GT = song.gtr;
    const geo = []; for (let k = 0; k < n; k++) { const x = w.x + k * pitch; geo.push(x); paint.push({ k: 'box', x: x + bdx, y: w.y + by, sx, sy }); if (both) paint.push({ k: 'keys', x, y: w.y + w.h - ph - 40, w: cw / 14, h: ph, from: 0, n: 14 }); }
    const col = [[], [], [], []]; segs.forEach((s, i) => { const L = col[(i + base) % 4], l = L[L.length - 1], name = s.c.name; if (l && l.name === name) { l.i.push(i); } else { const pv = l ? l.i[l.i.length - 1] : -1, at = l ? Math.min(segs[i].t - .5, segs[pv].e + Math.min(.5, (segs[pv + 1].e - segs[pv + 1].t) * .3)) : T0 + K * [.05, 1.15, 1.75, 2.35][(i + base) % 4]; if (l) l.off = Math.max(segs[pv].e - .05, at - .12); L.push({ name, c: s.c, at: l ? Math.max(segs[pv].e, at) : at, i: [i], off: EN, first: !l }); } });
    col.forEach((L, k) => L.forEach(q => {
      const x = geo[k], t = q.at, z = q.first ? (k ? .8 : 1.15) : Math.min(.75, Math.max(.2, (segs[q.i[0]].t - t) * .8 + .25)), off = q.off, cap = Math.round(fit(q.name, 118 * Math.min(1, u * 1.15), bdx - 34)), by0 = w.y + by + Math.min(70 * u + 14, 90), nt = q.c.notes.join(' ');
      const nx = text(q.name, x, by0, cap, t, .42 * z, { lw: .07, off }), nc = Math.round(fit(nt, 60 * Math.min(1, u * 1.2), bdx - 30)); text(nt, x + 6, by0 + (both ? 150 * Math.max(.72, Math.min(1, u)) : 104), nc, t + .42 * z, .25 * z, { lw: .09, off });
      const V = T.voicing(song.shape(q.c)), X = x + bdx, Y = w.y + by, dots = []; let m = 0;
      V.f.forEach((f, s) => { const xx = X + s * sx, tt = t + (.3 + .045 * m++) * z; if (f > 0) { const yy = Y + (f - V.base + .5) * sy; dots.push([xx, yy, r]); one(I.disc(r, 'white', s % 3), xx, yy, tt, .07, off); } else one(I.small(f < 0 ? 'x' : 'o', Math.round(Math.min(13, sx * .26)), 'white', 3.2), xx, Y - Math.min(30, sx * .62), tt, .05, off); });
      if (V.base > 1) text(V.base + 'fr', X + bw + r + 5, Y + sy * .62, Math.min(32, sy * .55), t + .5 * z, .1, { lw: .095, off, right: 0 });
      if (both) { const K = T.pianoKeys(q.c), kr = Math.min(kw * .4, 20); K.forEach((p, j) => { const g = keyAt(p, x, w.y + w.h - ph - 40, kw, ph, 0); dots.push([g.x, g.y, g.b ? kr * .86 : kr]); one(I.disc(g.b ? kr * .86 : kr, 'white', j % 3), g.x, g.y, t + (.5 + .05 * j) * z, .07, off); }); }
      for (const i of q.i) { const s = segs[i], a = Math.max(s.t - .1, i ? 0 : t + .5), e = i === segs.length - 1 ? EN : s.e - .1; dots.forEach(([dx, dy, dr], j) => one(I.disc(dr, 'orange', j % 3), dx, dy, a + j * .015, .08, e));
        const wn = nx - x; one(I.ring(wn / 2 + 30, 'orange', 6, i % 2, cap * .82), x + wn / 2 - 2, by0 - cap * .37, a, .28, e);
        const bt = s.beats, dl = (cw - 8) / bt.length, next = i + 4 < segs.length ? s.e + Math.min(.5, (segs[i + 1].e - segs[i + 1].t) * .3) - .12 : EN; bt.forEach((b, j) => { const L = Math.max(12, dl - Math.min(26, dl * .25)), bx = x + 4 + j * dl, byy = w.y + w.h - 12; one(I.seg(L, 0, 'white', 6.6, j % 4), bx, byy, b, .1, next); one(I.seg(L, 0, 'orange', 7, j % 4), bx, byy, b, .1, e); }); }
    }));
  }
  function keyAt(p, x, y, kw, h, from) { const o = p - from, oc = Math.floor(o / 12), m = ((o % 12) + 12) % 12, W = [0, .5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6][m] + oc * 7, b = [1, 3, 6, 8, 10].includes(m); return { b, x: x + (W + .5) * kw, y: b ? y + h * .42 : y + h - Math.min(kw * .62, h * .2) }; }

  // ---- the scale for this chord
  function scaleNeck(w) {
    const g = neckGeo(w, 6, 12, 1), GT = song.gtr, N = [];
    GT.forEach((o, s) => { for (let f = 0; f <= 12; f++) N.push({ p: (o + f) % 12, x: g.x(f), y: g.y(s), o: !f }); }); neckPaint(g); nums(g, w);
    runs(s => s.sc.name).forEach(([a, b, nm]) => text(`${nm} on guitar`, w.x + 10, w.y + g.cap * 1.05, fit(`${nm} on guitar`, g.cap, w.w - 20), a <= T0 + .01 ? T0 + K * 2.1 : a - .1, a <= T0 + .01 ? .6 : .3, { lw: .084, off: b >= EN ? EN : b - .18 }));
    scaleMarks(N, g.r, w);
  }
  function scaleKeys(w) {
    const tight = w.h < 500, top = tight ? 92 : 128, cap = tight ? 46 : 58, h = w.h - top - 14, kw = w.w / 8; paint.push({ k: 'keys', x: w.x, y: w.y + top, w: kw, h, from: 0, n: 8 });
    const N = []; for (let p = 0; p <= 12; p++) { const q = keyAt(p, w.x, w.y + top, kw, h, 0); N.push({ p: p % 12, x: q.x, y: q.y, r: q.b ? Math.min(kw * .29, 40) : Math.min(kw * .42, 45) }); }
    runs(s => s.sc.name).forEach(([a, b, nm]) => text(`${nm} on piano`, w.x + 2, w.y + cap * 1.05, fit(`${nm} on piano`, cap, w.w - 10), a <= T0 + .01 ? T0 + K * 2.35 : a - .05, a <= T0 + .01 ? .6 : .3, { lw: .084, off: b >= EN ? EN : b - .18 }));
    scaleMarks(N, 0, w);
  }
  function scaleMarks(N, r0, w) {
    const L = {}, R = {}, O = {}; for (let p = 0; p < 12; p++) { L[p] = runs(s => { const i = s.sc.pcs.indexOf(p); if (i >= 0) return s.sc.notes[i]; const j = s.c.pcs.indexOf(p); return j >= 0 ? s.c.notes[j] : null; }); R[p] = runs(s => s.c.pcs.includes(p) && s.c.root !== p ? 'r' : null); O[p] = runs(s => s.c.root === p ? s.c.rn : null); }
    for (const q of N) { const r = q.r || r0; for (const [a, b, nm] of L[q.p]) { if (r0) spot(q.x, q.y, r * .93, tIn(a, q.x) - .02, tOut(b, q.x), q.o); inLab(nm, q.x, q.y, r * .92, tIn(a, q.x), .09, { off: tOut(b, q.x) }); }
      for (const [a, b] of R[q.p]) one(I.ring(r, 'orange', r > 34 ? 5.2 : 4.4, Math.round(q.x / 70 + q.y / 50) % 4), q.x, q.y, tIn(a, q.x) + (a <= T0 + .01 ? .12 : 0), .14, tOut(b, q.x));
      for (const [a, b, nm] of O[q.p]) { const t = tIn(a, q.x) + (a <= T0 + .01 ? .12 : 0); one(I.disc(r * 1.1, 'orange', Math.round(q.x / 70) % 3), q.x, q.y, t, .12, tOut(b, q.x)); inLab(nm, q.x, q.y, r * .92, t + .125, .05, { off: tOut(b, q.x), color: 'dark', lw: .1 }); } }
  }

  // ---- one part, note by note
  function part(w) { const P = w.role === 'lead' ? song.leadPart : w.role === 'bass' ? song.bassPart : song.part(w.k); return P && (K === 1 && T1 >= song.t1 - .05 ? P : { ...P, notes: P.notes.filter(q => q.t >= T0 - .03 && q.t < T1 - .03) }); }
  function trackNeck(w) {
    const P = part(w); if (!P) return; const g = neckGeo(w, P.tune.length, P.frets, 1), used = new Map(), N = P.notes; text(P.title, w.x + 10, w.y + g.cap * 1.05, fit(P.title, g.cap, w.w - 20), T0 + K * 2.0, .6, { lw: .084 });
    P.tune.forEach((o, s) => text(noteLab(o), w.x + 14, g.y(s) + 15 * Math.min(1, g.sy / 60), Math.min(32, g.sy * .55), T0 + K * 1.6 + s * .03, .06, { center: 1, lw: .085, color: 'pale' }));
    const prev = previews(N, q => q.s * 100 + q.f), spots = new Map(); nums(g, w);
    for (const q of N) { const k = q.s * 100 + q.f; if (!spots.has(k)) spots.set(k, { x: g.x(q.f), y: g.y(q.s) }); } neckPaint(g);
    for (const [k, a, b, nm] of prev) { const c = spots.get(k), f = k % 100; spot(c.x, c.y, g.r * .96, a, b, !f); one(I.ring(g.r, 'white', 3.4, k % 4), c.x, c.y, a, .12, b); inLab(opt.labels === 'frets' ? '' + f : nm, c.x, c.y, g.r * .9, a + .04, .07, { off: b }); }
    hits(N, q => spots.get(q.s * 100 + q.f), g.r, q => opt.labels === 'frets' ? '' + q.f : q.nm); void used;
    if (P.mono && opt.thread !== false) N.forEach((q, i) => { const z = N[i + 1]; if (!z) return; const d = z.t - q.t; if (d < .24 || d > 6) return; const A = spots.get(q.s * 100 + q.f), B = spots.get(z.s * 100 + z.f), dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy); if (l < g.r * 2.5) return; const ux = dx / l, uy = dy / l, m = g.r * 1.12; one(I.seg(dx - 2 * ux * m, dy - 2 * uy * m, 'orange', 3, i % 2), A.x + ux * m, A.y + uy * m, q.t + Math.min(.12, d * .2), d * .72, z.t + .02); });
  }
  // notes of the bar in white before they are played; a place that comes back next bar stays
  function previews(N, key) { const by = new Map(), o = []; for (const q of N) { const k = key(q), b = song.barAt(q.t + .02), a = Math.max(song.barT[b] - .12, T0 + K * (b === song.barAt(T0 + .05) ? .9 + .9 * Math.min(1, q.f / 12 || 0) : 0)), e = Math.max(song.barT[b + 1] ?? q.e, q.e); const l = by.get(k); if (l && a - l[2] < .25) { l[2] = Math.max(l[2], e); continue; } const r = [k, a, e, q.nm]; by.set(k, r); o.push(r); } o.forEach(r => r[2] += .02); return o; }
  function hits(N, at, r, lab) {
    const last = new Map(); for (let i = N.length - 1; i >= 0; i--) { const q = N[i], k = at(q); const nx = last.get(k) ?? 1e9; last.set(k, q.t); q.off = Math.max(q.t + .07, Math.min(q.e, nx - .035, q.t + 12)); }
    N.forEach((q, i) => { const c = at(q), bend = q.fx?.bend, vib = q.fx?.vib, d = q.e - q.t; let dy; if (bend) dy = t => { const u = Math.min(1, Math.max(0, (t - q.t) / Math.max(.05, d * .9))); let v = bend[0][1]; for (let j = 1; j < bend.length; j++) if (u >= bend[j - 1][0]) { const [a, x] = bend[j - 1], [b, y] = bend[j]; v = x + (y - x) * Math.min(1, (u - a) / Math.max(.001, b - a)); } return -Math.min(1.1, v / 2) * r * 1.05; }; else if (vib) dy = t => Math.sin((t - q.t) * 33) * r * .12;
      if (q.fx?.dead) { one(I.small('x', Math.round(r * .62), 'orange', 5), c.x, c.y, q.t - .01, .05, q.t + .12); return; }
      one(I.disc(r * 1.08, 'orange', i % 3), c.x, c.y, q.t - .02, .05, q.off, dy); inLab(lab(q), c.x, c.y, r * .92, q.t + .032, .03, { off: q.off, color: 'dark', lw: .1, dy }); });
  }
  function trackKeys(w) {
    const P = part(w); if (!P) return; const N = P.notes, tight = w.h < 500, top = tight ? 92 : 128, cap = tight ? 46 : 58, h = w.h - top - 14; const all = (w.role ? N : song.part(w.k).notes); let lo = all.reduce((m, q) => Math.min(m, q.p), 127), hi = all.reduce((m, q) => Math.max(m, q.p), 0); lo = Math.floor(lo / 12) * 12; hi = Math.max(lo + 12, Math.ceil((hi + 1) / 12) * 12); const nk = (hi - lo) / 12 * 7, kw = w.w / nk;
    text(P.title, w.x + 2, w.y + cap * 1.05, fit(P.title, cap, w.w - 10), T0 + K * 2.0, .6, { lw: .084 }); paint.push({ k: 'keys', x: w.x, y: w.y + top, w: kw, h, from: 0, n: nk });
    const sp = new Map(); for (const q of N) if (!sp.has(q.p)) { const a = keyAt(q.p, w.x, w.y + top, kw, h, lo); sp.set(q.p, { x: a.x, y: a.y, r: a.b ? Math.min(kw * .3, 36) : Math.min(kw * .42, 42) }); }
    for (const b of [0, 1]) { const M = N.filter(q => [1, 3, 6, 8, 10].includes(q.p % 12) === !!b); if (M.length) hits(M, q => sp.get(q.p), Math.max(9, sp.get(M[0].p).r), q => q.nm); }
    if (P.notes.length < 4000) for (const [k, a, b] of previews(N, q => q.p)) { const c = sp.get(k); one(I.ring(c.r, 'white', 3, k % 4), c.x, c.y, a, .1, b); }
  }
  function kit(w) {
    const P = part(w), A = song.part(w.k); if (!A) return; const cap = w.h < 400 ? 40 : w.h < 500 ? 46 : 58, top = cap * 1.35; text(A.title, w.x + 10, w.y + cap * 1.05, cap, T0 + K * 2, .5, { lw: .084 }); const used = new Set(A.notes.map(q => q.p)), ex = [...new Set([...used].map(p => PERC[p]).filter(Boolean))].slice(0, 6), X = w.x, Y = w.y + top, W = w.w * (ex.length ? .86 : 1), H = w.h - top - 6, u = Math.min(W / 1500, H / 330) * 100, pc = {};
    const spot = (o, nm, ps) => { paint.push({ k: 'drum', ...o }); const c = Math.max(22, Math.min(32, u * .3)); text(nm, o.x, o.cym ? o.y + o.ry + c * 1.05 : o.y + c / 2, I.tw(nm, c) > o.rx * 1.7 && !o.cym ? c * o.rx * 1.7 / I.tw(nm, c) : c, T0 + K * 1.6, .3, { center: 1, lw: .095, color: 'pale' }); ps.forEach(p => pc[p] = o); };
    for (const [id, nm, ps] of DRUM) { if (!ps.some(p => used.has(p))) continue; const [a, b, rx, ry, cym] = KIT[id]; spot({ x: X + a * W, y: Y + b * H, rx: rx * u, ry: ry * u, cym }, nm, ps); }
    ex.forEach((nm, i) => spot({ x: X + w.w * (.9 + (i % 2) * .07) - 20, y: Y + H * (.16 + .3 * (i >> 1)), rx: 40, ry: 22, cym: 1 }, nm, Object.keys(PERC).filter(p => PERC[p] === nm)));
    const last = new Map(); for (let i = P.notes.length - 1; i >= 0; i--) { const q = P.notes[i], o = pc[q.p]; if (!o) continue; const nx = last.get(o) ?? 1e9; last.set(o, q.t); const off = Math.max(q.t + .05, Math.min(q.t + (q.p === 46 || (o.cym && q.p > 46) ? .38 : .17), nx - .03)), g = .93 + .1 * q.v; one(I.ring(Math.round(o.rx * g / 4) * 4, 'orange', q.v > .55 ? 8 : 5.5, i % 3, Math.round(o.ry * g / 2) * 2), o.x, o.y, q.t - .015, .045, off); if (!o.cym) one(I.disc(o.ry * .5, 'orange', i % 3), o.x, o.y, q.t - .01, .045, off); else one(I.seg(o.rx * 1.1, 0, 'orange', 6, i % 2), o.x - o.rx * .55, o.y, q.t - .01, .045, off); }
  }
  // time index: one bucket per second
  const bk = []; for (const i of items) { if (!(i.t1 > i.t0)) i.t1 = i.t0 + .01; if (i.off < i.t0 + .02) continue; const a = Math.max(0, Math.floor(i.t0 - T0)), b = Math.min(Math.ceil(T1 - T0) + 8, Math.floor(i.off + .14 - T0)); for (let k = a; k <= b; k++) (bk[k] ??= []).push(i); }
  return { bk, paint, count: items.length, T0, T1, first: K === 1, focus: layout.find(w => w.type === 'chords' && w.on) };
}
