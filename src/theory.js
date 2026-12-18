// Chords, scales, fingerings, lead and bass.
export const SH = 'C C# D D# E F F# G G# A A# B'.split(' '), FL = 'C Db D Eb E F Gb G Ab A Bb B'.split(' ');
const mod = (a, n = 12) => ((a % n) + n) % n;
export const pcOf = s => { const m = /^([A-G])([#b]*)/.exec(s); if (!m) return null; return mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2].split('#').length - 1) - (m[2].split('b').length - 1)); };
// quality -> intervals; `need`: the notes a guitar voicing must keep
export const Q = {
  '': { i: [0, 4, 7], need: [4] }, m: { i: [0, 3, 7], need: [3] }, 7: { i: [0, 4, 7, 10], need: [4, 10] }, maj7: { i: [0, 4, 7, 11], need: [4, 11] }, m7: { i: [0, 3, 7, 10], need: [3, 10] },
  9: { i: [0, 4, 7, 10, 14], need: [4, 10, 14] }, maj9: { i: [0, 4, 7, 11, 14], need: [4, 11, 14] }, m9: { i: [0, 3, 7, 10, 14], need: [3, 10, 14] }, add9: { i: [0, 4, 7, 14], need: [4, 14] }, madd9: { i: [0, 3, 7, 14], need: [3, 14] },
  sus4: { i: [0, 5, 7], need: [5, 7] }, sus2: { i: [0, 2, 7], need: [2, 7] }, '7sus4': { i: [0, 5, 7, 10], need: [5, 10] }, 6: { i: [0, 4, 7, 9], need: [4, 9] }, m6: { i: [0, 3, 7, 9], need: [3, 9] }, '6/9': { i: [0, 4, 7, 9, 14], need: [4, 9, 14] },
  dim: { i: [0, 3, 6], need: [3, 6] }, dim7: { i: [0, 3, 6, 9], need: [3, 6, 9] }, m7b5: { i: [0, 3, 6, 10], need: [3, 6, 10] }, aug: { i: [0, 4, 8], need: [4, 8] }, '7#9': { i: [0, 4, 7, 10, 15], need: [4, 10, 15] }, '7b9': { i: [0, 4, 7, 10, 13], need: [4, 10, 13] },
  11: { i: [0, 4, 7, 10, 14, 17], need: [10, 14, 17] }, m11: { i: [0, 3, 7, 10, 14, 17], need: [3, 10, 17] }, 13: { i: [0, 4, 7, 10, 14, 21], need: [4, 10, 21] }, mmaj7: { i: [0, 3, 7, 11], need: [3, 11] }, 5: { i: [0, 7], need: [7] }, '7alt': { i: [0, 4, 8, 10, 15], need: [4, 10, 15] },
};
const ALIAS = { M: '', maj: '', min: 'm', '-': 'm', M7: 'maj7', min7: 'm7', '-7': 'm7', min9: 'm9', 'maj7#11': 'maj7', 2: 'sus2', sus: 'sus4', '+': 'aug', o: 'dim', '°': 'dim', o7: 'dim7', '°7': 'dim7', 'm7b5': 'm7b5', 'ø': 'm7b5', 69: '6/9', '6add9': '6/9', '9sus4': '7sus4', 'm(add9)': 'madd9', '(add9)': 'add9', maj13: 'maj9', m13: 'm9', '7b5': '7', '7#5': '7', 'mMaj7': 'mmaj7', 'maj6': '6' };
export function parseChord(s) {
  const m = /^([A-G][#b]?)([^/]*(?:6\/9)?)(?:\/([A-G][#b]?))?$/.exec(s.trim().replace(/♯/g, '#').replace(/♭/g, 'b')); if (!m) return null;
  let q = m[2].replace(/[()\s]/g, ''); if (!(q in Q)) q = m[2] in ALIAS ? ALIAS[m[2]] : q in ALIAS ? ALIAS[q] : null;
  if (q == null) { const b = Object.keys(Q).filter(k => k && m[2].startsWith(k)).sort((a, b) => b.length - a.length)[0]; q = b ?? (/^m(?!aj)/.test(m[2]) ? 'm' : ''); }
  return mk(pcOf(m[1]), q, m[1], m[3] ? pcOf(m[3]) : null, m[3]);
}
export function mk(root, q, rn, bass = null, bn = null) {
  const c = { root, q, rn, bass, bn }; c.name = rn + q + (bass != null && bass !== root ? '/' + bn : ''); if (bass === root) c.bass = null;
  c.notes = Q[q].i.map(i => spell(rn, i, q)); c.pcs = Q[q].i.map(i => mod(root + i)); return c;
}
const LET = 'CDEFGAB', NATPC = [0, 2, 4, 5, 7, 9, 11];
const DEG = { 0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6, 13: 1, 14: 1, 15: 1, 17: 3, 21: 5 };
export function named(rn, semis, deg) {
  const l = mod(LET.indexOf(rn[0]) + deg, 7), want = mod(pcOf(rn) + semis); let a = mod(want - NATPC[l]); if (a > 6) a -= 12;
  if (Math.abs(a) > 1) return (rn.includes('b') ? FL : SH)[want]; return LET[l] + (a > 0 ? '#' : a < 0 ? 'b' : '');
}
export const spell = (rn, i, q = '') => named(rn, i, i === 9 && q === 'dim7' ? 6 : i === 8 && q === 'aug' ? 4 : DEG[i] ?? 0);

// ---- scales: one for every chord
export const SC = { major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], locrian: [0, 1, 3, 5, 6, 8, 10],
  'harmonic minor': [0, 2, 3, 5, 7, 8, 11], 'phrygian dominant': [0, 1, 4, 5, 7, 8, 10], 'whole tone': [0, 2, 4, 6, 8, 10], diminished: [0, 2, 3, 5, 6, 8, 9, 11], 'major pentatonic': [0, 2, 4, 7, 9], 'minor pentatonic': [0, 3, 5, 7, 10], 'melodic minor': [0, 2, 3, 5, 7, 9, 11], blues: [0, 3, 5, 6, 7, 10], 'major blues': [0, 2, 3, 4, 7, 9], 'lydian dominant': [0, 2, 4, 6, 7, 9, 10], altered: [0, 1, 3, 4, 6, 8, 10], 'half-whole diminished': [0, 1, 3, 4, 6, 7, 9, 10], 'harmonic major': [0, 2, 4, 5, 7, 8, 11], 'hungarian minor': [0, 2, 3, 6, 7, 8, 11], 'double harmonic': [0, 1, 4, 5, 7, 8, 11], 'mixolydian b6': [0, 2, 4, 5, 7, 8, 10], 'bebop dominant': [0, 2, 4, 5, 7, 9, 10, 11], hirajoshi: [0, 2, 3, 7, 8] };
// letter to use for each note of scales that do not have exactly one note per letter
const SD = { 'major pentatonic': [0, 1, 2, 4, 5], 'minor pentatonic': [0, 2, 3, 4, 6], blues: [0, 2, 3, 4, 4, 6], 'major blues': [0, 1, 2, 2, 4, 5], altered: [0, 1, 1, 2, 4, 5, 6], 'half-whole diminished': [0, 1, 1, 2, 3, 4, 5, 6], diminished: [0, 1, 2, 3, 4, 5, 5, 6], 'whole tone': [0, 1, 2, 3, 4, 6], 'bebop dominant': [0, 1, 2, 3, 4, 5, 6, 6], hirajoshi: [0, 1, 2, 4, 5] };
export const mkScale = (rn, n) => { const r = pcOf(rn); return { root: r, rn, name: rn + ' ' + n, kind: n, pcs: SC[n].map(i => mod(r + i)), notes: SC[n].map((i, k) => named(rn, i, SD[n] ? SD[n][k] : k)) }; };
export const DEGN = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const MODES = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian'];
export function scaleFor(c, key, mode = 'mode') {
  const K = SC.major.map(i => mod(key.maj + i)), minorish = /^(m(?!aj)|dim)/.test(c.q), mkS = (n, r = c.root, rn = c.rn) => ({ root: r, rn, name: rn + ' ' + n, kind: n, pcs: SC[n].map(i => mod(r + i)), notes: SC[n].map((i, k) => SC[n].length === 7 ? named(rn, i, k) : spell(rn, i)) });
  if (mode === 'key') return mkS(key.minor ? 'minor' : 'major', key.root, key.name);
  if (mode === 'pent') return mkS(minorish ? 'minor pentatonic' : 'major pentatonic');
  if (c.pcs.every(p => K.includes(p)) && K.includes(c.root)) return mkS(MODES[SC.major.indexOf(mod(c.root - key.maj))]);
  const tonic = mod(key.maj + 9), dom = /^(7|9|11|13|7sus4|7b9|7#9)$/.test(c.q);
  if ((dom || c.q === '') && c.root === mod(tonic + 7) && key.minor && !c.pcs.includes(mod(c.root + 14))) return mkS('phrygian dominant');
  if (c.q === '7b9') return mkS('phrygian dominant'); if (dom) return mkS('mixolydian');
  if (c.q === 'dim' || c.q === 'dim7') return mkS('diminished'); if (c.q === 'm7b5') return mkS('locrian'); if (c.q === 'aug') return mkS('whole tone'); if (c.q === 'mmaj7') return mkS('melodic minor');
  if (minorish) return mkS(c.pcs.includes(mod(c.root + 9)) ? 'dorian' : K.filter(p => SC.minor.includes(mod(p - c.root))).length > K.filter(p => SC.dorian.includes(mod(p - c.root))).length ? 'minor' : 'dorian');
  const fit = ['major', 'lydian', 'mixolydian'].filter(n => c.pcs.every(p => SC[n].includes(mod(p - c.root)))).map(n => [K.filter(p => SC[n].includes(mod(p - c.root))).length, n]).sort((a, b) => b[0] - a[0]);
  return mkS(fit[0]?.[1] || 'major');
}

// ---- key
const KP = [[6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]];
export function findKey(S) {
  const w = Array(12).fill(0); for (const t of S.tracks) if (!t.drums) for (const n of t.notes) w[n.p % 12] += Math.min(n.d / S.tpb, 4) * (.4 + n.v);
  const cor = (r, m) => { const k = KP[m], a = w.reduce((x, y) => x + y, 0) / 12, b = k.reduce((x, y) => x + y, 0) / 12; let s = 0, q = 0, z = 0; for (let i = 0; i < 12; i++) { const x = w[mod(i + r)] - a, y = k[i] - b; s += x * y; q += x * x; z += y * y; } return s / Math.sqrt(q * z || 1); };
  let best = [-9]; for (let r = 0; r < 12; r++) for (const m of [0, 1]) { const c = cor(r, m); if (c > best[0]) best = [c, r, m]; }
  let root = best[1], minor = !!best[2]; const ks = S.keys[0];
  if (ks) { const maj = mod(ks.sf * 7); if (ks.sf || S.keys.length) { minor = ks.minor; root = minor ? mod(maj + 9) : maj; } }
  return mkKey(root, minor);
}
export function mkKey(root, minor) { const maj = minor ? mod(root + 3) : root, flat = [5, 10, 3, 8, 1].includes(maj) || (maj === 6 && false); return { root, minor, maj, flat, name: (flat ? FL : SH)[root], label: (flat ? FL : SH)[root] + (minor ? ' minor' : ' major') }; }

// ---- time grid
export function bars(S) {
  const B = []; let t = 0, i = 0; while (t < S.end - S.tpb * .12 && B.length < 4000) { while (i + 1 < S.sigs.length && S.sigs[i + 1].t <= t + 1) i++; const s = S.sigs[i], beat = S.tpb * 4 / s.d, len = beat * s.n, comp = s.d === 8 && s.n % 3 === 0; B.push({ t, len, beats: comp ? s.n / 3 : s.n, beat: comp ? beat * 3 : beat }); t += len; } return B;
}

// ---- chords from the notes
const PRI = { '': .02, m: .02, 7: 0, maj7: 0, m7: 0, 9: -.02, maj9: -.03, m9: -.02, add9: -.015, madd9: -.03, sus4: -.03, sus2: -.04, 6: -.06, m6: -.06, dim: -.06, dim7: -.06, m7b5: -.05, aug: -.08, '7sus4': -.05, 5: -.12, mmaj7: -.1 };
function bestChord(w, bass) {
  const tot = w.reduce((a, b) => a + b, 0); if (tot < 1e-6) return null; let best = [-9];
  for (let r = 0; r < 12; r++) { if (w[r] <= 0) continue; for (const q in PRI) {
    const iv = [...new Set(Q[q].i.map(i => i % 12))]; let s = PRI[q], inn = 0; for (const i of iv) { const x = w[mod(r + i)] / tot; inn += x; if (x < .03) s -= i === 7 ? .05 : .16; }
    s += inn - (1 - inn) * .9 - iv.length * .012; if (bass === r) s += .22; else if (bass != null && !iv.includes(mod(bass - r))) s -= .1;
    if (s > best[0]) best = [s, r, q]; } }
  return best;
}
export function findChords(S, B, key, leadIdx) {
  const N = []; S.tracks.forEach((t, i) => { if (!t.drums) for (const n of t.notes) N.push({ t: n.t, e: n.t + Math.max(n.d, S.tpb / 4), p: n.p, w: (.3 + n.v) * (i === leadIdx ? .3 : 1) }); });
  N.sort((a, b) => a.t - b.t); const A = (a, b) => { const w = Array(12).fill(0); let lo = null, g = S.tpb * .08; for (const n of N) { if (n.t >= b - g) break; const o = Math.min(n.e, b) - Math.max(n.t, a); if (o > g * 1.5) { w[n.p % 12] += n.w * Math.sqrt(o / S.tpb); if (!lo || n.p < lo.p || (n.p === lo.p && n.t < lo.t)) lo = n; } } return bestChord(w, lo && lo.p % 12); };
  const nm = r => (key.flat ? FL : SH)[r], out = []; let prev = null;
  for (const b of B) {
    const full = A(b.t, b.t + b.len), h = b.beats % 2 === 0 && b.len > S.tpb * 1.5 ? [A(b.t, b.t + b.len / 2), A(b.t + b.len / 2, b.t + b.len)] : null; let L;
    if (h && h[0] && h[1] && full && (h[0][1] !== h[1][1]) && (h[0][0] + h[1][0]) / 2 > full[0] + .17) L = [[0, h[0]], [.5, h[1]]]; else L = [[0, full]];
    for (const [f, c] of L) { if (!c) { if (!prev) continue; out.push({ t: b.t + f * b.len, c: prev }); continue; } prev = mk(c[1], c[2], nm(c[1])); out.push({ t: b.t + f * b.len, c: prev }); }
  }
  return out;
}
// "E | Bsus4 | C#m7 A | %": one cell per bar
export function chordsFromCells(cells, B) { const out = []; let last = null; B.forEach((b, i) => { const s = cells[i]; if (!s || s === '%') return; const L = s.trim().split(/\s+/).map(parseChord).filter(Boolean); L.forEach((c, k) => out.push({ t: b.t + b.len * k / L.length, c: last = c })); }); return out; }
export function cellsOf(ev, B) { return B.map(b => { const L = ev.filter(e => e.t >= b.t - 1 && e.t < b.t + b.len - 1); return L.map(e => e.c.name).join(' ') || '%'; }); }
// merge repeats into segments, at most 2 bars each
export function segments(ev, B, end) {
  const barAt = t => { let i = 0; while (i + 1 < B.length && B[i + 1].t <= t + 1) i++; return i; }, L = [];
  ev.forEach((e, i) => { const b = i + 1 < ev.length ? ev[i + 1].t : end, l = L[L.length - 1]; if (l && l.c.name === e.c.name && barAt(b - 2) - barAt(l.t) < 2 && Math.abs(B[barAt(l.t)].t - l.t) < 2) l.e = b; else L.push({ t: e.t, e: b, c: e.c }); });
  if (L.length) L[0].t = 0; return L;
}

// ---- song sheets in the ManicRulesGuitar format
export function parseSheet(txt) {
  const songs = []; let cur = null, sec = null;
  for (const ln of txt.split(/\r?\n/)) {
    let m; if ((m = /^\s{0,3}(\d{1,4})\.\s+(.+?)(?:\s+-\s+(.+))?$/.exec(ln))) { songs.push(cur = { no: +m[1], title: m[2].trim(), style: m[3], sec: {}, order: [] }); sec = null; continue; }
    if (!cur) continue;
    if ((m = /^\s+([A-G][#b]?\s+\w+.*?),\s*(\d+)\s*bpm/i.exec(ln))) { cur.key = m[1].trim(); cur.bpm = +m[2]; continue; }
    if ((m = /^\s+Arrangement:\s*(.+)$/.exec(ln))) { cur.order = m[1].split('>').map(s => s.trim()); continue; }
    if (ln.includes('|')) { const [h, ...c] = ln.split('|'); if (h.trim()) { sec = h.trim(); cur.sec[sec] = []; } if (sec) cur.sec[sec].push(...c.map(s => s.trim()).filter(Boolean)); }
  }
  return songs;
}
export function sheetCells(song, S, B) {
  const base = s => s.replace(/\s*\d+$/, ''), sec = k => song.sec[k] || song.sec[base(k)] || song.sec[Object.keys(song.sec).find(q => base(q) === base(k))], cells = Array(B.length).fill(null);
  const mk = S.markers.length ? S.markers : null; if (!mk) { const L = song.order.flatMap(k => sec(k) || []); return L.length ? B.map((_, i) => L[i] || (song.sec.End || [])[0] || '%') : null; }
  mk.forEach((m, i) => { const L = sec(m.text), a = B.findIndex(b => b.t >= m.t - 2), z = i + 1 < mk.length ? B.findIndex(b => b.t >= mk[i + 1].t - 2) : B.length; if (!L || a < 0) return; const E = i === mk.length - 1 ? [...L, ...(song.sec.End || [])] : L; for (let k = a; k < z; k++) cells[k] = k - a < E.length ? E[k - a] : i === mk.length - 1 ? E[E.length - 1] : E[(k - a) % L.length]; });
  return cells.every(Boolean) ? cells : null;
}

// ---- who plays the tune, who plays the bass
export const isBassProg = p => (p >= 32 && p <= 39) || p === 43 || p === 58;
export function stats(S) { return S.tracks.map((t, i) => { const n = t.notes; let ov = 0, e = -1; for (const x of n) { if (x.t < e - S.tpb * .12) ov++; e = Math.max(e, x.t + x.d); } const avg = n.reduce((a, x) => a + x.p, 0) / n.length, on = new Set(n.map(x => Math.round(x.t / (S.tpb / 8)))).size; return { i, avg, poly: 1 - on / n.length, ov: ov / n.length, n: n.length, len: n.reduce((a, x) => a + x.d, 0) / n.length / S.tpb, cover: new Set(n.map(x => Math.floor(x.t / S.tpb / 4))).size }; }); }
export function pickLead(S) {
  const st = stats(S); let best = [-1e9, -1];
  for (const s of st) { const t = S.tracks[s.i]; if (t.drums) continue; let k = 0; if (/melod|lead|vocal|voice|solo|tune|theme/i.test(t.name)) k += 4; if (/left|bass|pad|drone|chord|rhythm|comp|string|choir|atmos/i.test(t.name)) k -= 3; if (isBassProg(t.prog)) k -= 5; if (t.prog >= 88 && t.prog <= 95) k -= 3;
    k += (s.avg - 60) / 10 - s.poly * 4 - s.ov * 2 + Math.min(1.5, s.cover / 20) - Math.max(0, s.len - 2) * .8; if (k > best[0]) best = [k, s.i]; }
  return best[0] > -2.4 ? best[1] : -1;
}
export function pickBass(S, lead) {
  const st = stats(S).filter(s => !S.tracks[s.i].drums && s.i !== lead); const b = st.filter(s => isBassProg(S.tracks[s.i].prog) || /bass|left hand|low koto|low drone/i.test(S.tracks[s.i].name)).sort((a, b) => a.avg - b.avg)[0] || st.sort((a, b) => a.avg - b.avg)[0];
  return b ? b.i : lead;
}
// top voice of the lead track; when it rests for a bar or more, the busiest other tune takes over
export function leadLine(S, idx) {
  if (idx < 0) return []; const N = [...S.tracks[idx].notes].sort((a, b) => a.t - b.t || b.p - a.p), o = [], g = S.tpb * .1;
  for (const n of N) { const l = o[o.length - 1]; if (l && Math.abs(n.t - l.t) < g) { if (n.p > l.p) o[o.length - 1] = { ...n }; continue; } if (l && l.t + l.d > n.t) { if (n.p < l.p - 4 && l.t + l.d > n.t + n.d * .8 && l.d > S.tpb) continue; l.d = Math.max(1, n.t - l.t); } o.push({ ...n }); }
  return o;
}
// the bass line: the bass part itself, or the lowest note under each half bar of a left hand
export function bassLine(S, idx, B) {
  if (idx < 0) return []; const t = S.tracks[idx], st = stats(S)[idx];
  if (isBassProg(t.prog) || (st.avg < 50 && st.poly < .1)) return leadLine({ ...S, tracks: [{ ...t, notes: t.notes.map(n => ({ ...n, p: -n.p })) }] }, 0).map(n => ({ ...n, p: -n.p }));
  const o = [], N = [...t.notes].sort((a, b) => a.t - b.t), g = S.tpb * .1;
  for (const b of B) { const L = N.filter(n => n.t >= b.t - g && n.t < b.t + b.len - g); if (!L.length) continue; const h = b.beats % 2 === 0 ? 2 : 1;
    for (let k = 0; k < h; k++) { const a = b.t + k * b.len / h, z = a + b.len / h, H = L.filter(n => n.t >= a - g && n.t < z - g); if (!H.length) continue; const m = H.reduce((p, n) => n.p < p.p ? n : p), l = o[o.length - 1]; if (k && l && m.p >= l.p && l.t >= b.t - g) continue; if (l) l.d = Math.min(l.d, m.t - l.t); o.push({ ...m, d: b.t + b.len - m.t }); } }
  return o;
}
// fretboard positions: shortest path through all the places each note can be played
export function positions(line, tuning, maxFret, shift = 0) {
  let prev = null; const back = [];
  for (const n of line) {
    let C = []; if (n.sf && !shift && n.sf[1] <= maxFret && n.sf[0] < tuning.length) C = [n.sf]; else tuning.forEach((o, s) => { const f = n.p + shift - o; if (f >= 0 && f <= maxFret) C.push([s, f]); });
    if (!C.length) { const p = n.p + shift; tuning.forEach((o, s) => { const f = mod(p - o); if (f <= maxFret) C.push([s, f]); }); }
    const row = C.map(c => { let b = 0, bi = -1, own = c[1] * .05 + (c[1] === 0 ? .25 : 0) + Math.max(0, c[1] - 12) * .3; if (prev) { b = 1e9; prev.forEach((q, i) => { const mv = c[1] && q.c[1] ? Math.max(0, Math.abs(c[1] - q.c[1]) - 2) : Math.abs(c[1] - q.c[1]) * .35, x = q.v + mv + Math.abs(c[1] - q.c[1]) * .12 + Math.abs(c[0] - q.c[0]) * .28; if (x < b) { b = x; bi = i; } }); } return { c, v: b + own, bi }; });
    back.push(row); prev = row;
  }
  const out = []; let i = prev ? prev.reduce((b, q, k) => q.v < prev[b].v ? k : b, 0) : 0; for (let k = back.length - 1; k >= 0; k--) { out[k] = back[k][i].c; i = back[k][i].bi; } return out;
}
export function octaveShift(line, lo, hi) { if (!line.length) return 0; let b = [1e9, 0]; for (const s of [0, -12, 12, -24, 24, 36]) { const out = line.filter(n => n.p + s < lo || n.p + s > hi).length / line.length + Math.abs(s) / 1200; if (out < b[0] - 1e-9) b = [out, s]; } return b[1]; }

// ---- guitar chord shapes: search every playable grip, keep the best
export const GTR = [40, 45, 50, 55, 59, 64], BASS = [28, 33, 38, 43]; const VC = new Map();
export function voicing(c) {
  const id = c.name; if (VC.has(id)) return VC.get(id);
  const pcs = [...new Set(c.pcs)], low = c.bass ?? c.root, need = Q[c.q].need.map(i => mod(c.root + i)), ok = new Set([...pcs, low]); let best = [-1e9, null];
  for (let w = 0; w <= 10; w++) {
    const hi = w === 0 ? 4 : w + 3, opt = GTR.map(o => { const L = [-1]; if (ok.has(o % 12)) L.push(0); for (let f = Math.max(1, w); f <= hi; f++) if (ok.has((o + f) % 12)) L.push(f); return L; }), f = [];
    const rec = s => {
      if (s === 6) return score(f);
      for (const x of opt[s]) { if (x >= 0 && f.every(q => q < 0) && (GTR[s] + x) % 12 !== low) continue; if (x < 0 && f.some(q => q >= 0) && s < 4) continue; if (x >= 0 && s && f[s - 1] < 0 && f.some(q => q >= 0)) continue; f.push(x); rec(s + 1); f.pop(); }
    };
    const score = f => {
      const P = f.filter(x => x >= 0); if (P.length < 4 && !(P.length === 3 && pcs.length <= 2)) return; const fr = P.filter(x => x > 0), mn = fr.length ? Math.min(...fr) : 0, mx = fr.length ? Math.max(...fr) : 0; if (mx - mn > 3) return; if (w > 0 && mn !== w) return;
      const snd = f.map((x, s) => x < 0 ? null : GTR[s] + x).filter(x => x != null), have = new Set(snd.map(x => x % 12)); if (!need.every(p => have.has(p)) || !have.has(c.root)) return;
      const open = P.length - fr.length, first = f.findIndex(x => x === mn), lst = 5 - [...f].reverse().findIndex(x => x === mn), bar = fr.filter(x => x === mn).length > 1 && !f.slice(first, lst + 1).some(x => x >= 0 && x < mn), fing = fr.length - (bar ? fr.filter(x => x === mn).length - 1 : 0); if (fing > 4) return; if (open && mn > 4) return;
      if (open && bar && mn > 2) return;
      let s = P.length * 1.15 + open * .55 - fing * .55 - mn * .42 - (mx - mn) * .35 - (bar ? .25 : 0) - (mn > 3 && open ? 3 : 0) - (f[5] < 0 ? .5 : 0); for (const p of pcs) if (!have.has(p)) s -= 1.1;
      const cnt = p => snd.filter(x => x % 12 === p).length; if (need[0] != null) s -= Math.max(0, cnt(need[0]) - 1) * .5; s += Math.min(2, cnt(c.root)) * .35; if (snd.length > 1 && snd[1] - snd[0] < 4) s -= 1.5;
      for (let i = 1; i < snd.length; i++) if (snd[i] - snd[i - 1] < 3) s -= .3; if (snd.some((x, i) => i && x <= snd[i - 1])) s -= 1.2;
      if (s > best[0]) best = [s, [...f]];
    };
    rec(0);
  }
  const f = KNOWN[c.name] || best[1] || [-1, -1, -1, -1, -1, -1], fr = f.filter(x => x > 0), base = Math.max(...fr, 0) <= 4 ? 1 : Math.min(...fr); const r = { f, base }; VC.set(id, r); return r;
}
const k = s => s.split('').map(x => x === 'x' ? -1 : +x);
export const KNOWN = { C: k('x32010'), D: k('xx0232'), E: k('022100'), F: k('133211'), G: k('320003'), A: k('x02220'), B: k('x24442'), Am: k('x02210'), Bm: k('x24432'), Dm: k('xx0231'), Em: k('022000'), 'F#m': k('244222'), Cmaj7: k('x32000'), Fmaj7: k('xx3210'), Gmaj7: k('320002'), Amaj7: k('x02120'), Dmaj7: k('xx0222'), Emaj7: k('021100'), Am7: k('x02010'), Dm7: k('xx0211'), Em7: k('022030'), G7: k('320001'), C7: k('x32310'), D7: k('xx0212'), E7: k('020100'), A7: k('x02020'), B7: k('x21202'), Dsus4: k('xx0233'), Asus4: k('x02230'), Esus4: k('022200'), Asus2: k('x02200'), Dsus2: k('xx0230'), Cadd9: k('x32030'), Eadd9: k('024100'), Gadd9: k('320203'), Bm7: k('x24232'), Fm: k('133111'), Gsus4: k('330013'), Bsus4: k('x24452') };
// piano: close position from the root, folded to stay inside two octaves starting at C
export function pianoKeys(c) { const r = c.root, o = []; for (const i of Q[c.q].i) { let x = r + i; while (x > 23) x -= 12; if (!o.includes(x)) o.push(x); } if (c.bass != null) { const b = c.bass; if (b < r && !o.includes(b)) o.push(b); else if (!o.some(x => x % 12 === b)) o.push(b); } return o.sort((a, b) => a - b); }

// ---- the other instruments the lessons are shown on
export const INSTR = { gtr: { id: 'gtr', name: 'guitar', tune: GTR, frets: 24 }, bass: { id: 'bass', name: 'bass', tune: BASS, frets: 24 }, uke: { id: 'uke', name: 'ukulele', tune: [67, 60, 64, 69], frets: 15 }, mando: { id: 'mando', name: 'mandolin or violin', tune: [55, 62, 69, 76], frets: 20 }, banjo: { id: 'banjo', name: 'banjo (open G)', tune: [50, 55, 59, 62], frets: 22 } };
// two notes at once on two different strings, as close together as possible (any octave)
export function pairOn(P, tune, max, hand) { const lo = Math.min(...P), iv = Math.max(...P) - lo; let b = null, bs = 1e9; tune.forEach((o, i) => tune.forEach((q, j) => { if (i === j) return; for (let f = mod(lo - o); f <= max; f += 12) { const g = o + f + iv - q; if (g < 0 || g > max) continue; const s = Math.abs(g - f) * 1.1 + Math.abs(i - j) * .6 + f * .06 + (hand != null ? Math.abs(f - hand) * .1 : 0) + (f && g && Math.abs(g - f) > 4 ? 9 : 0); if (s < bs) { bs = s; b = [[i, f], [j, g]]; } } })); return b && (P[0] > P[1] ? [b[1], b[0]] : b); }
// one finger shape for a chord on four strings: all its notes if they fit, low on the neck, the same note on top as the guitar
const GC = new Map(); export function grip(tune, pcs, c, top, id) { const k = [id, pcs.join(), top].join('|'); if (GC.has(k)) return GC.get(k); let b = null, bs = 1e9; const n = tune.length, hiS = tune.indexOf(Math.max(...tune)); for (let w = 0; w <= 11; w++) { const opt = tune.map(o => { const L = []; for (const f of new Set([0, w, w + 1, w + 2, w + 3])) if (pcs.includes((o + f) % 12) && (f || w < 3)) L.push(f); return L.length ? L : [-1]; }); const rec = (i, f) => { if (i === n) { const snd = f.map((x, s) => x < 0 ? -1 : (tune[s] + x) % 12), have = new Set(snd.filter(x => x >= 0)), fr = f.filter(x => x > 0), s = (pcs.length - have.size) * 6 + (have.has(c.root) ? 0 : pcs.includes(c.root) ? 3 : 0) + (snd[hiS] === top ? 0 : 1.6) + w * .22 + (fr.length ? Math.max(...fr) - Math.min(...fr) : 0) * .5 + f.filter(x => x < 0).length * 2; if (s < bs) { bs = s; b = f; } return; } for (const x of opt[i]) rec(i + 1, [...f, x]); }; rec(0, []); } GC.set(k, b); return b; }
