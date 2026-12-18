// Guitar Pro 3-8 reader: alphaTab (MPL-2.0) parses the score and unrolls repeats; the tab's own string/fret choices are kept.
import * as at from '../vendor/alphatab.mjs';
import { parseMidi } from './midi.js';
export function parseGp(buf) {
  const st = new at.Settings(), score = at.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(buf), st);
  const mf = new at.midi.MidiFile(), gen = new at.midi.MidiFileGenerator(score, st, new at.midi.AlphaSynthMidiFileHandler(mf, true)); gen.generate();
  const b = mf.toBinary(), S = parseMidi(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  S.title = score.title || S.title; S.artist = score.artist || ''; S.markers = []; S.keys = [];
  // every written note, at each place it is played: pitch, string, fret and how it is played
  const W = score.tracks.map(() => []);
  for (const L of gen.tickLookup.masterBars) {
    const mb = L.masterBar; if (mb.section) S.markers.push({ t: L.start, text: (mb.section.text || mb.section.marker || 'Section').trim() });
    score.tracks.forEach((tr, i) => { for (const s of tr.staves) { const bar = s.bars[mb.index]; if (!bar) continue; const ns = s.tuning.length;
      for (const v of bar.voices) for (const bt of v.beats) for (const n of bt.notes) if (n.isStringed) W[i].push({ t: L.start + bt.playbackStart, d: bt.playbackDuration, p: n.realValue, sf: [ns - n.string, n.fret], tie: n.isTieDestination, fx: effects(n) }); } });
  }
  for (const t of S.tracks) {
    const i = score.tracks.findIndex(q => q.playbackInfo.primaryChannel === t.ch || q.playbackInfo.secondaryChannel === t.ch); if (i < 0) continue;
    const q = score.tracks[i], sg = q.staves.find(s => s.isStringed); t.name = (q.name || t.name).trim(); t.prog = q.playbackInfo.program; t.drums = q.playbackInfo.primaryChannel === 9 || q.staves.some(s => s.isPercussion); t.gi = i;
    if (!sg || t.drums) continue;
    t.tuning = [...sg.tuning]; const L = W[i].sort((a, b) => a.t - b.t); let lo = 0; const maxD = L.reduce((m, x) => Math.max(m, x.d), 0);
    for (const n of t.notes) {
      while (lo < L.length && L[lo].t < n.t - maxD - 60) lo++;
      let best = null, bs = 1e9;
      for (let k = lo; k < L.length && L[k].t <= n.t + 60; k++) { const w = L[k], dt = Math.abs(w.t - n.t), inside = n.t >= w.t - 30 && n.t < w.t + w.d; if (dt > 60 && !inside) continue; const c = (w.p === n.p ? 0 : 40 + Math.min(30, Math.abs(w.p - n.p))) + (dt > 60 ? 12 + dt / 4000 : dt / 60) + (w.hit && dt <= 60 ? 25 : 0) + (w.tie ? 5 : 0); if (c < bs) { bs = c; best = w; } }
      if (best) { n.sf = best.sf; const tf = n.p - t.tuning[n.sf[0]]; if (!best.fx?.harm && tf !== n.sf[1] && tf >= 0 && tf <= 24) n.sf = [n.sf[0], tf];        // trills: show the fret that is sounding
      if (best.fx && Math.abs(best.t - n.t) <= 60) n.fx = best.fx; if (Math.abs(best.t - n.t) <= 60) best.hit = 1; }
    }
  }
  const M = {}; S.tracks = S.tracks.filter(t => { if (t.gi == null) return true; if (M[t.gi]) { M[t.gi].notes.push(...t.notes); M[t.gi].notes.sort((a, b) => a.t - b.t); return false; } return (M[t.gi] = t); });
  return S;
}

function effects(n) {
  const f = {}; if (n.isDead) f.dead = 1; if (n.isPalmMute || n.beat.isPalmMute) f.pm = 1; if (n.harmonicType) f.harm = 1; if (n.isLetRing) f.ring = 1; if (n.vibrato || n.beat.vibrato) f.vib = 1;
  if (n.bendPoints && n.bendPoints.some(b => b.value)) f.bend = n.bendPoints.map(b => [b.offset / 60, b.value / 2]); if (n.slideOutType) f.slide = 1; if (n.isHammerPullDestination) f.legato = 1; if (n.slideOrigin) f.legato = 1;
  return Object.keys(f).length ? f : null;
}
