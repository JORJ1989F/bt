// Turns a score into a performance: time that breathes, phrased dynamics, rolled chords, real pedalling.
import { isBassProg } from './theory.js';
const rnd = s => { let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export function timeMap(S, B, amount) {
  const st = S.tpb / 2, N = Math.ceil((S.end + S.tpb * 8) / st) + 2, tab = new Float64Array(N); let ti = 0, sec = 0; const R = rnd(41); let drift = 0;
  const edges = S.markers.map(m => m.t).filter(t => t > 0).concat(S.end); let bi = 0;
  for (let i = 0; i < N; i++) {
    tab[i] = sec; const t = i * st; while (ti + 1 < S.tempos.length && S.tempos[ti + 1].t <= t + 1) ti++;
    // split the step if the tempo changes inside it
    let left = st, at = t, s = 0, k = ti; while (left > 0) { const nx = k + 1 < S.tempos.length ? S.tempos[k + 1].t : Infinity, d = Math.min(left, Math.max(0, nx - at)); s += d / S.tpb * S.tempos[k].us / 1e6; left -= d; at += d; if (left > 0) k++; }
    let f = 1;
    if (amount > 0) {
      while (bi + 1 < B.length && B[bi + 1].t <= t) bi++; const b = B[bi], ph = ((bi % 4) + Math.min(1, (t - b.t) / b.len)) / 4;
      drift = drift * .97 + (R() - .5) * .006; f += amount * (.022 * Math.sin(Math.PI * ph) - .011 - (ph > .9 ? .045 * (ph - .9) / .1 : 0) + drift);
      const e = edges.find(x => x > t); if (e != null && e - t < S.tpb * 2) f -= amount * .05 * (1 - (e - t) / (S.tpb * 2));
    }
    sec += s / f;
  }
  return t => { const x = Math.max(0, t / st), i = Math.min(N - 2, Math.floor(x)); return tab[i] + (tab[i + 1] - tab[i]) * Math.min(1, x - i); };
}
export function patchOf(t) {
  const p = t.prog, n = t.name.toLowerCase(); if (t.drums) return 'drums';
  if (/bowl/.test(n) && !/vibra/.test(n)) return 'bowl'; if (/bowl/.test(n)) return 'vibes'; if (/shaku/.test(n)) return 'shaku'; if (/choir|voice|vocal|aah|ooh/.test(n) && p >= 50 && p < 96) return 'choir';
  const R = [[4, 'piano'], [6, 'epiano'], [7, 'zither'], [8, 'epiano'], [11, 'glock'], [12, 'vibes'], [14, 'marimba'], [15, 'bells'], [16, 'zither'], [21, 'organ'], [22, 'accordion'], [23, 'harmonica'], [24, 'accordion'], [25, 'nylon'], [26, 'steel'], [29, 'eguitar'], [31, 'dist'], [32, 'eguitar'], [33, 'upright'], [38, 'ebass'], [40, 'sub'], [42, 'violin'], [43, 'cello'], [44, 'strings'], [45, 'strings'], [47, 'harp'], [48, 'marimba'], [52, 'strings'], [55, 'choir'], [56, 'strings'], [60, 'trumpet'], [64, 'brass'], [68, 'sax'], [71, 'oboe'], [72, 'clarinet'], [74, 'flute'], [75, 'recorder'], [76, 'flute'], [77, 'flute'], [78, 'shaku'], [80, 'ocarina'], [88, 'lead'], [98, 'pad'], [99, 'crystal'], [100, 'atmos'], [104, 'pad'], [106, 'zither'], [108, 'koto'], [109, 'kalimba'], [110, 'accordion'], [112, 'violin'], [113, 'bowl'], [115, 'marimba'], [128, 'marimba']];
  return R.find(r => p < r[0])[1];
}
const SUS = new Set(['strings', 'cello', 'violin', 'flute', 'shaku', 'recorder', 'ocarina', 'clarinet', 'oboe', 'sax', 'trumpet', 'brass', 'harmonica', 'accordion', 'organ', 'pad', 'atmos', 'choir', 'lead', 'sub']);
export const isSus = p => SUS.has(p);
// EasyMix's "Clean up notes": exact doubles, specks and same-pitch overlaps are tidied before playing
function tidy(N, tpb) { const seen = new Set(), out = [], last = {}; for (const n of N) { const k = Math.round(n.t / 4) + ':' + n.p; if (seen.has(k)) continue; seen.add(k); const m = { ...n }, p = last[n.p]; if (p && p.t + p.d > m.t) p.d = Math.max(tpb * .03, m.t - p.t); last[n.p] = m; out.push(m); } return out; }
export function perform(S, B, T, lead, human, o = {}) {
  const ms = (o.ms ?? 0) / 1000, va = (o.vel ?? 0) / 127;
  const out = [], drums = S.tracks.some(t => t.drums), R = rnd(7), g = () => (R() + R() + R() - 1.5) / 1.5, barOf = []; { let i = 0; const st = S.tpb; for (let t = 0; t <= S.end + st; t += st) { while (i + 1 < B.length && B[i + 1].t <= t) i++; barOf.push(i); } }
  const tracks = S.tracks.map((t, ti) => {
    const patch = patchOf(t), sus = isSus(patch), N = tidy([...t.notes].sort((a, b) => a.t - b.t || a.p - b.p), S.tpb), h = human * (drums ? .45 : 1), isL = ti === lead, flat = (() => { let lo = 1, hi = 0; for (const n of N) { lo = Math.min(lo, n.v); hi = Math.max(hi, n.v); } return hi - lo < .14; })();
    let lean = 0, prev = null;
    for (let i = 0; i < N.length;) {
      let j = i; while (j < N.length && N[j].t - N[i].t < S.tpb * .04) j++; const ch = N.slice(i, j), n0 = N[i], bi = barOf[Math.floor(n0.t / S.tpb)] ?? 0, b = B[bi], pos = (n0.t - b.t) / b.beat, ph = ((bi % 4) + pos / b.beats) / 4;
      lean = lean * .85 + g() * .0035 * h; const on = Math.abs(pos - Math.round(pos)) < .06, acc = on && Math.round(pos) === 0 ? .07 : on ? .015 : -.05, arc = .1 * Math.sin(Math.PI * Math.min(1, ph * 1.12)) - .05, top = Math.max(...ch.map(n => n.p));
      ch.forEach((n, k) => {
        let v = n.v; if (human) { v += h * ((flat ? 1 : .5) * acc + arc * (patch === 'drums' ? .3 : 1) + g() * .05); if (ch.length > 1 && patch !== 'drums' && patch !== 'dist') v += n.p === top ? .05 * h : -.07 * h; if (isL && prev != null) v += Math.max(-.05, Math.min(.06, (n.p - prev) * .012)) * h; if (n.fx?.legato) v -= .08; }
        let off = lean + g() * .003 * h; if (patch === 'piano' || patch === 'harp' || patch === 'koto') off += k * .011 * h; else if (/nylon|steel|eguitar|dist/.test(patch)) off += k * .007 * h; if (isL && !drums) off += .012 * h; else if (ch.length > 1 && !drums) off -= .006 * h; off += g() * ms * (t.drums ? .4 : 1); v += g() * va;
        const t0 = T(n.t), t1 = T(n.t + n.d); let e = t1; if ((sus || o.legato) && !t.drums && !n.fx?.pm && !n.fx?.dead) { const nx = N[j]; if (nx && nx.t - (n.t + n.d) < S.tpb * (o.legato ? 2 : .3)) e = Math.max(e, T(nx.t) + .05); }
        out.push({ t: Math.max(0, t0 + off), e: Math.max(t0 + .05, e), p: n.p, v: Math.max(.08, Math.min(1, v)), k: ti, fx: n.fx, u: R() });
      });
      prev = top; i = j;
    }
    // sustain pedal: the file's own, or a fresh pedal on every bar for piano parts that have none
    const ped = []; if (/piano|harp|kalimba|vibes|bells|bowl|koto|crystal/.test(patch)) { if (t.pedal.length) { let on = null; for (const q of t.pedal) { if (q.on && on == null) on = q.t; else if (!q.on && on != null) { ped.push([T(on), T(q.t)]); on = null; } } if (on != null) ped.push([T(on), T(S.end) + 5]); } else if (patch !== 'piano' || !drums) for (const b of B) ped.push([T(b.t) + .03, T(b.t + b.len) - .01]); }
    const st = t.notes.reduce((a, n) => a + n.p, 0) / t.notes.length;
    return { patch, ped, prog: t.prog, name: t.name, avg: st, bass: isBassProg(t.prog), drive: t.prog === 30 ? 1 : .6 };
  });
  for (const n of out) { const P = tracks[n.k].ped; if (!P.length) continue; let lo = 0, hi = P.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (P[m][0] <= n.e) lo = m; else hi = m - 1; } if (P[lo][0] <= n.e && P[lo][1] > n.e) n.e = P[lo][1]; }
  out.sort((a, b) => a.t - b.t); return { notes: out, tracks, drums, end: T(S.end) };
}
