// Studio engine: real instrument samples and a few built sounds, rendered in 12-second blocks so any length works.
import { isSus } from './perform.js';
import { chain, RECIPES, autoRecipe } from './polish.js';
export const SR = 48000, BLK = 12, TAIL = 10;
const hz = p => 440 * 2 ** ((p - 69) / 12), rnd = s => { let a = s | 0; return () => { a = Math.imul(a ^ a >>> 15, 2246822519) + 0x9E3779B9 | 0; return ((a ^ a >>> 13) >>> 0) / 4294967296; }; };
const PACK = { shaku: 'flute', dist: 'eguitar', atmos: 'strings', pad: 'strings', choir: 'strings', crystal: 'glock', drums: 'drums' };
const LEVEL = { piano: 1.05, strings: .5, pad: .42, atmos: .4, choir: .42, sub: .75, bowl: .75, bells: .5, glock: .32, crystal: .34, vibes: .8, flute: .75, shaku: .8, recorder: .6, ocarina: .6, koto: .85, nylon: .95, steel: .9, eguitar: .75, dist: .34, ebass: 1.05, upright: 1.15, violin: .7, cello: .85, drums: 1.15, harp: .9, lead: .34, organ: .45, epiano: .6, kalimba: .9 };
const SEND = { piano: .3, strings: .55, pad: .6, atmos: .7, choir: .7, sub: .04, bowl: .6, bells: .6, glock: .6, crystal: .75, vibes: .5, flute: .55, shaku: .65, ocarina: .6, recorder: .55, koto: .42, nylon: .3, steel: .25, eguitar: .28, dist: .1, ebass: .02, upright: .06, drums: .1, violin: .5, cello: .45, harp: .45 };
export class Engine {
  constructor(load) { this.load = load; this.packs = {}; this.ir = {}; }           // load(name) -> ArrayBuffer of the mp3; load('index') -> object
  async pack(name) {
    if (this.packs[name]) return this.packs[name]; this.idx ??= await this.load('index'); const I = this.idx[name]; if (!I) return null;
    const c = new OfflineAudioContext(2, 1, 44100), b = await c.decodeAudioData(await this.load(name)), ch = [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i)), fs = b.sampleRate;
    let on = 0; while (on < ch[0].length && Math.abs(ch[0][on]) < .004) on++; const d0 = on / fs - I.notes[0].t, shift = d0 > 0 && d0 < .09 ? Math.max(0, d0 - .002) : 0;       // the decoder's own delay
    const Z = I.notes.map(n => {
      const a = Math.round((n.t + shift) * fs), len = Math.round(n.d * fs), o = new AudioBuffer({ numberOfChannels: ch.length, length: len, sampleRate: fs }); let ls = 0, le = 0;
      ch.forEach((x, k) => o.copyToChannel(x.slice(a, a + len), k));
      if (I.sus) { ls = Math.round(len * .28); le = Math.round(len * .9); const xf = Math.min(Math.round(.45 * fs), Math.round((le - ls) * .45)); for (let k = 0; k < ch.length; k++) { const y = o.getChannelData(k); for (let i = 0; i < xf; i++) { const u = i / xf; y[le - xf + i] = y[le - xf + i] * Math.cos(u * Math.PI / 2) + y[ls - xf + i] * Math.sin(u * Math.PI / 2); } } }
      return { p: n.p, v: n.v, n: n.n, b: o, ls: ls / fs, le: le / fs };
    });
    return (this.packs[name] = { Z, sus: I.sus, gain: I.gain });
  }
  impulse(kind) {
    if (this.ir[kind]) return this.ir[kind]; const [dur, damp, pre] = kind === 'wash' ? [6.5, 5, .03] : [.3 + 4.7 * kind / 100, 3.6, .015], n = Math.round(dur * SR), b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR });
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), r = rnd(c * 77 + 5); let lp = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / SR; if (t < pre) continue; const k = Math.min(.96, .12 + t / dur * .2 * damp), w = r() * 2 - 1; lp += (w - lp) * (1 - k); x[i] = lp * Math.exp(-6.9 * (t - pre) / dur) * Math.min(1, (t - pre) / .012) / Math.sqrt(1 - k + .05); }
      for (let j = 0; j < 9; j++) { const i = Math.round((pre + .004 + r() * .055) * SR); x[i] += (r() - .5) * 1.4; } for (const v of x) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= g; }
    return (this.ir[kind] = b);
  }
  // set up a performance. file: {buf, mode: 'bed' | 'main', offset}
  async set(P, o = {}) {
    this.P = P; this.rc = new Map(); this.file = o.file || null; this.gain = this.post = 1; this.next = null; this.mix = o.mix || {}; this.sf = o.sf || null; const rc = o.polish === 'auto' || !o.polish ? autoRecipe(P) : o.polish; this.recipe = rc; this.pz = o.dry ? {} : rc === 'off' ? { size: P.drums ? 18 : 60, wet: P.drums ? 14 : 22 } : rc === 'custom' ? { ...o.custom } : { ...RECIPES[rc][1] }; const need = new Set(); for (const t of P.tracks) need.add(PACK[t.patch] || t.patch);
    if (!(this.file && this.file.mode === 'main') && !this.sf) for (const n of need) await this.pack(n); this.len = Math.max(P.end + 4.5, this.file?.mode === 'main' ? this.file.buf.duration - (this.file.offset || 0) : 0, 1); this.blocks = Math.ceil(this.len / BLK);
    const eq = {}; P.tracks.forEach((t, i) => { (eq[t.patch] ??= []).push(i); }); P.tracks.forEach((t, i) => { const L = eq[t.patch], k = L.indexOf(i); t.pan = /drums|sub|ebass|upright/.test(t.patch) ? 0 : L.length > 1 ? (k / (L.length - 1) - .5) * 1.2 : { piano: 0, strings: .12, eguitar: -.2, dist: .25, nylon: -.22, steel: .2, flute: .1, koto: -.16 }[t.patch] ?? (i % 2 ? .18 : -.18); if (t.patch === 'piano' && L.length > 1) t.pan = (k ? -1 : 1) * .12; });
    let best = [0, 0]; const D = new Float32Array(this.blocks + 1); for (const n of P.notes) D[Math.floor(n.t / BLK)] += n.v; const ord = [...D.keys()].sort((a, b) => D[b] - D[a]).slice(0, 1), L = []; if (o.at != null) this.warm(o.at); for (const i of ord) { const X = await this.raw2(i); L.push([loud(...X, BLK * SR), X.map(x => x.slice(0, BLK * SR)), i]); } void best;
    const top = L.sort((a, b) => b[0] - a[0])[0], want = P.drums ? -11.5 : -13.5; this.gain = Math.min(30, Math.max(.02, 10 ** ((-15 - top[0]) / 20))); for (const x of top[1]) for (let k = 0; k < x.length; k++) x[k] *= this.gain; const f = this.polisher(); f?.(top[1], top[2] * BLK); this.post = Math.min(4, Math.max(.2, 10 ** ((want - loud(...top[1], BLK * SR)) / 20))); this.reset();
  }
  polisher() { return this.recipe === 'off' ? null : chain(this.pz, SR); }
  remix(m) { this.mix = m; this.rc = new Map(); this.reset(); }
  reset() { this.next = null; this.tok = (this.tok || 0) + 1; }
  async raw(i) {
    const a = i * BLK, c = new OfflineAudioContext(2, (BLK + TAIL) * SR, SR), P = this.P, master = c.createGain(); master.connect(c.destination); const pz = this.pz, kind = pz.size ?? 25;
    const rv = c.createConvolver(); rv.normalize = false; rv.buffer = this.impulse(kind); const rg = c.createGain(); rg.gain.value = (pz.wet ?? 0) / 28; const rh = c.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 170; rh.connect(rv); rv.connect(rg); rg.connect(master);
    const onlyFile = this.file && this.file.mode === 'main';
    if (!onlyFile) {
      const bus = P.tracks.map((t, k) => {
        const g = c.createGain(), pn = c.createStereoPanner(), sd = c.createGain(); pn.pan.value = t.pan; g.gain.value = (LEVEL[t.patch] ?? .7) * (this.mix[k] ?? 1) * (t.lead ? 1.15 : 1); sd.gain.value = SEND[t.patch] ?? .35; let inp = g;
        if (t.patch === 'dist') { const pre = c.createGain(), ws = c.createWaveShaper(), hp = c.createBiquadFilter(), l1 = c.createBiquadFilter(), l2 = c.createBiquadFilter(), pk = c.createBiquadFilter(); pre.gain.value = 9 + 22 * t.drive; const cv = new Float32Array(2049); for (let j = 0; j < 2049; j++) { const x = j / 1024 - 1; cv[j] = Math.tanh(x * 3.2 + .12) - Math.tanh(.12); } ws.curve = cv; ws.oversample = '4x'; hp.type = 'highpass'; hp.frequency.value = 95; l1.type = l2.type = 'lowpass'; l1.frequency.value = 4600; l2.frequency.value = 5200; pk.type = 'peaking'; pk.frequency.value = 2300; pk.gain.value = 4; pk.Q.value = .8; const th = c.createBiquadFilter(); th.type = 'highpass'; th.frequency.value = 110; pre.connect(th).connect(ws).connect(hp).connect(pk).connect(l1).connect(l2).connect(g); inp = pre; }
        g.connect(pn).connect(master); pn.connect(sd).connect(rh); return inp;
      });
      const N = P.notes; let lo = 0, hi = N.length; while (lo < hi) { const m = (lo + hi) >> 1; if (N[m].t < a) lo = m + 1; else hi = m; } for (let j = lo; j < N.length && N[j].t < a + BLK; j++) this.voice(c, bus[N[j].k], N[j], P.tracks[N[j].k], N[j].t - a);
      // long sustained notes carry on from earlier blocks
      for (let j = lo - 1; j >= 0 && N[j].t > a - 90; j--) { const n = N[j], t = P.tracks[n.k]; if (isSus(t.patch) && n.e > a + .02 && n.e - n.t > TAIL - 1.2) this.voice(c, bus[n.k], n, t, n.t - a); }
    }
    if (this.file) { const s = c.createBufferSource(); s.buffer = this.file.buf; const o = a + (this.file.offset || 0), g = c.createGain(), w = c.createGain(); w.gain.setValueAtTime(i ? 0 : 1, 0); if (i) w.gain.linearRampToValueAtTime(1, .004); w.gain.setValueAtTime(1, BLK); w.gain.linearRampToValueAtTime(0, BLK + .004); if (o < s.buffer.duration) s.start(Math.max(0, -o), Math.max(0, o), BLK + .05); s.connect(w);
      const hs = c.createBiquadFilter(), lw = c.createBiquadFilter(); if (onlyFile) { w.connect(master); const sd = c.createGain(); sd.gain.value = .26; w.connect(sd).connect(rh); }
      else { hs.type = 'highpass'; hs.frequency.value = 220; lw.type = 'lowpass'; lw.frequency.value = 4200; const ws = c.createConvolver(); ws.normalize = false; ws.buffer = this.impulse('wash'); w.connect(hs).connect(lw).connect(ws); g.gain.value = .34; ws.connect(g).connect(master); } }
    const b = await c.startRendering(); return [b.getChannelData(0), b.getChannelData(1)];
  }
  voice(c, out, n, T, t) {
    const patch = T.patch, r = rnd(Math.round(n.t * 1000) * 31 + n.p), dur = n.e - n.t, rel = { piano: .28, pad: 1.6, atmos: 1.8, choir: 1.1, strings: .55, sub: .5, flute: .16, shaku: .2, bowl: 5, bells: 3, vibes: 1.2, glock: 2, crystal: 2.5, harp: 1.1, koto: .9, kalimba: 1 }[patch] ?? .14, at0 = Math.max(0, t), skip = at0 - t, end = t + dur;
    if (this.sf) { if (skip > 0 && !isSus(patch)) return; for (const z of this.sf.find(patch === 'drums', patch === 'drums' ? 0 : T.prog, n.p, Math.max(1, Math.round(n.v * 127)))) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), pn = c.createStereoPanner(), amp = .5 * n.v * n.v * 10 ** (-z.att / 20), at = Math.min(.4, z.atk), rl = Math.min(4, Math.max(.05, z.rel)); s.buffer = z.buf; s.playbackRate.value = 2 ** (((n.p - z.root) * z.scale + z.cents) / 1200); if (z.loop) { s.loop = true; s.loopStart = (z.s.ls + z.ls - z.s.a) / z.buf.sampleRate; s.loopEnd = (z.s.le + z.le - z.s.a) / z.buf.sampleRate; } f.type = 'lowpass'; f.frequency.value = Math.min(20000, z.fc); pn.pan.value = Math.max(-1, Math.min(1, z.pan)); g.gain.setValueAtTime(skip > 0 ? amp : 0, at0); g.gain.linearRampToValueAtTime(amp, at0 + at); if (patch !== 'drums') g.gain.setTargetAtTime(0, Math.max(at0 + at, end), rl / 4); if (n.fx?.bend) for (const [u, b] of n.fx.bend) s.detune.linearRampToValueAtTime(b * 100, at0 + Math.max(.02, u * dur * .9)); s.connect(f).connect(g).connect(pn).connect(out); s.start(at0, Math.max(0, z.a) / z.buf.sampleRate); s.stop(Math.min(BLK + TAIL, (patch === 'drums' ? at0 + 4 : Math.max(at0 + at, end) + rl * 1.5))); } return; }
    if (patch === 'drums') return this.drum(c, out, n, at0);
    if (patch === 'sub' || patch === 'lead' || patch === 'epiano' || patch === 'bowl') return this.synth(c, out, n, patch, t, at0, end, rel, r);
    const pk = this.packs[PACK[patch] || patch]; if (!pk) return; let v = n.v, best = null, bd = 1e9; const trans = patch === 'crystal' && n.p < 72 ? 12 : 0, p = n.p + trans;
    for (const z of pk.Z) { const d = Math.abs(z.p - p) + (z.p < p ? .2 : 0) + Math.abs(z.v - (patch === 'piano' ? v * 1.02 : v)) * (patch === 'piano' ? 9 : 5) + (n.u * 7 % 1) * (Math.abs(z.p - p) > .5 ? 0 : 1.7); if (d < bd) { bd = d; best = z; } }
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = best.b; const cents = (p - best.p) * 100 + (r() - .5) * (patch === 'piano' ? 2 : 6); s.detune.value = 0; s.playbackRate.value = 2 ** (cents / 1200);
    f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = n.fx?.pm ? 900 + 900 * v : patch === 'piano' ? 1500 + 11000 * v * v + hz(p) * 2 : patch === 'shaku' ? 3800 : patch === 'pad' || patch === 'atmos' ? 1500 + hz(p) : patch === 'choir' ? 1900 : 3200 + 12000 * v;
    const amp = pk.gain * (patch === 'piano' ? .35 + 1.15 * v * v : .28 + .95 * v * v) * (trans ? .5 : 1), sus = pk.sus, A = { strings: .22, pad: 1.1, atmos: 1.4, choir: .7, cello: .09, violin: .07, flute: .045, shaku: .06 }[patch] ?? (sus ? .03 : .0015);
    let e = end; if (n.fx?.dead) e = t + .045; if (n.fx?.pm) e = Math.min(e, t + .24);
    if (sus) { s.loop = true; s.loopStart = best.ls; s.loopEnd = best.le; const a = Math.min(A, dur * .5), sw = dur > 1.4 ? 1.12 : 1; if (skip > 0) { g.gain.setValueAtTime(amp, 0); } else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * .9, t + a); if (dur > 1.4) g.gain.linearRampToValueAtTime(amp * sw, t + a + (dur - a) * .5); } g.gain.setTargetAtTime(0, Math.max(at0, e), rel / 3.2); const sp = Math.min(BLK + TAIL, e + rel * 1.6); 
      if (/flute|shaku|violin|cello|ocarina|recorder|oboe|sax|trumpet|clarinet|harmonica/.test(patch) && dur > .45) { const o = c.createOscillator(), og = c.createGain(), vs = Math.max(0, t + .28); o.frequency.value = 4.7 + r() * .9; og.gain.setValueAtTime(0, 0); og.gain.setValueAtTime(0, vs); og.gain.linearRampToValueAtTime(patch === 'shaku' ? 20 : 13, vs + .5); o.connect(og).connect(s.detune); o.start(0); o.stop(sp); if (patch === 'shaku' && skip <= 0) { s.detune.setValueAtTime(-70, t); s.detune.linearRampToValueAtTime(0, t + .13); } }
      if (patch === 'shaku' && skip <= 0) { const b = this.noise(c), bf = c.createBiquadFilter(), bg = c.createGain(); bf.type = 'bandpass'; bf.frequency.value = hz(p) * 2; bf.Q.value = 1.4; bg.gain.setValueAtTime(.05 * v, t); bg.gain.setTargetAtTime(.008 * v, t + .03, .07); bg.gain.setTargetAtTime(0, e, .05); b.connect(bf).connect(bg).connect(out); b.start(t, r() * 2, dur + .3); }
      s.start(at0, skip > 0 ? best.ls + (skip * .37) % Math.max(.1, best.le - best.ls) : r() * .05); s.stop(sp);
    } else {
      g.gain.setValueAtTime(amp, t); if (n.fx?.legato) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .012); } g.gain.setTargetAtTime(0, e, rel / 3.5); s.start(t, n.fx?.legato ? .012 : 0); s.stop(Math.min(BLK + TAIL, e + rel * 2));
      if (n.fx?.harm) { f.type = 'highpass'; f.frequency.value = hz(p) * .9; }
    }
    if (n.fx?.bend) { const B = n.fx.bend; s.detune.setValueAtTime(B[0][1] * 100, at0); for (const [u, b] of B) s.detune.linearRampToValueAtTime(b * 100, Math.max(at0, t + Math.max(.02, u * dur * .9))); } else if (n.fx?.vib && !sus) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = 5.2; og.gain.value = 18; o.connect(og).connect(s.detune); o.start(t + .08); o.stop(e + .2); }
    if (n.fx?.slide) s.detune.setTargetAtTime(n.p % 2 ? -120 : 120, Math.max(at0, e - .07), .05);
    s.connect(f).connect(g).connect(out);
    if ((patch === 'pad' || patch === 'atmos' || patch === 'choir')) for (const [dt, pn] of [[-7, -.5], [6, .5]]) { const o = c.createOscillator(), og = c.createGain(), lf = c.createBiquadFilter(), q = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(p); o.detune.value = dt + r() * 2; lf.type = patch === 'choir' ? 'bandpass' : 'lowpass'; lf.Q.value = patch === 'choir' ? 1.1 : .5; lf.frequency.setValueAtTime(patch === 'choir' ? 780 : 380 + hz(p) * .8, at0); lf.frequency.linearRampToValueAtTime(patch === 'choir' ? 900 : 700 + hz(p) * 1.4, at0 + Math.max(.5, dur * .5)); const pkA = .035 * (.4 + v); og.gain.setValueAtTime(skip > 0 ? pkA : 0, at0); og.gain.linearRampToValueAtTime(pkA, at0 + Math.min(A, dur * .6)); og.gain.setTargetAtTime(0, Math.max(at0, e), rel / 3); q.pan.value = pn; o.connect(lf).connect(og).connect(q).connect(out); o.start(at0); o.stop(Math.min(BLK + TAIL, e + rel * 1.8)); }
  }
  noise(c) { this.nz ??= (() => { const b = new AudioBuffer({ length: SR * 3, sampleRate: SR, numberOfChannels: 1 }), x = b.getChannelData(0), r = rnd(9); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return b; })(); const s = c.createBufferSource(); s.buffer = this.nz; s.loop = true; return s; }
  drum(c, out, n, t) {
    const M = { 35: 'kick', 36: 'kick', 37: 'stick', 38: 'snare', 39: 'clap', 40: 'snare', 41: 'tom3', 42: 'hat', 43: 'tom3', 44: 'hat', 45: 'tom2', 46: 'hato', 47: 'tom2', 48: 'tom1', 49: 'crash', 50: 'tom1', 51: 'ride', 52: 'crash', 53: 'bell', 54: 'tamb', 55: 'crash', 56: 'cow', 57: 'crash', 59: 'ride', 60: 'quinto', 61: 'conga', 62: 'quinto', 63: 'quinto', 64: 'conga', 69: 'shaker', 70: 'shaker', 75: 'clave', 76: 'wood', 77: 'wood', 80: 'tri', 81: 'tri', 82: 'shaker', 85: 'stick' }, RT = { 35: .94, 40: 1.06, 41: .86, 47: 1.1, 50: 1.1, 52: .8, 55: 1.5, 57: 1.1, 59: 1.05, 44: .92 };
    let nm = M[n.p] || 'wood'; if (nm === 'snare' && n.v < .4) nm = 'ghost'; const pk = this.packs.drums, z = pk.Z.find(q => q.n === nm); if (!z) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), pn = c.createStereoPanner(); s.buffer = z.b; s.playbackRate.value = (RT[n.p] || 1) * (1 + (n.u - .5) * .025); f.type = 'lowpass'; f.frequency.value = 5000 + 13000 * n.v; pn.pan.value = { hat: .3, hato: .3, ride: -.35, bell: -.35, crash: n.p === 57 ? .4 : -.4, tom1: .18, tom2: -.08, tom3: -.3 }[nm] || 0; g.gain.value = pk.gain * (.25 + 1.0 * n.v * n.v) * ({ kick: 1.35, hat: .55, hato: .5, ride: .5, crash: .5 }[nm] || 1); s.connect(f).connect(g).connect(pn).connect(out); s.start(t);
  }
  synth(c, out, n, patch, t, at0, end, rel, r) {
    const f0 = hz(n.p), v = n.v, stop = Math.min(BLK + TAIL, end + rel * 1.5), skip = at0 > t;
    if (patch === 'sub') { for (const [m, a] of [[1, .22], [2, .07], [3, .025]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f0 * m; o.detune.value = m === 2 ? 4 : 0; g.gain.setValueAtTime(skip ? a * v : 0, at0); g.gain.linearRampToValueAtTime(a * v, at0 + (skip ? .01 : .5)); g.gain.setTargetAtTime(0, Math.max(at0, end), rel / 3); o.connect(g).connect(out); o.start(at0); o.stop(stop); } return; }
    if (patch === 'bowl') { if (skip) return; for (const [m, a, d] of [[1, .3, 4.2], [1.0035, .18, 4.6], [2.71, .13, 2.6], [2.718, .07, 2.4], [5.15, .05, 1.3], [8.3, .02, .6]]) { if (f0 * m > 15000) continue; const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f0 * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (.3 + v), t + (m < 1.01 ? .035 : .006)); g.gain.setTargetAtTime(0, t + .04, d * .55); o.connect(g).connect(out); o.start(t); o.stop(Math.min(BLK + TAIL, t + d * 3)); } return; }
    if (patch === 'epiano') { if (skip) return; const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(); o.frequency.value = f0; m.frequency.value = f0 * 14; mg.gain.setValueAtTime(f0 * 1.1 * v, t); mg.gain.setTargetAtTime(f0 * .05, t, .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24 * (.3 + v), t + .003); g.gain.setTargetAtTime(.05 * v, t + .01, 1.1); g.gain.setTargetAtTime(0, end, .08); m.connect(mg).connect(o.frequency); o.connect(g).connect(out); o.start(t); m.start(t); o.stop(stop); m.stop(stop); return; }
    for (const d of [-6, 5]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f0; o.detune.value = d; f.type = 'lowpass'; f.frequency.value = 900 + 3600 * v; g.gain.setValueAtTime(0, at0); g.gain.linearRampToValueAtTime(.16 * (.3 + v), at0 + .02); g.gain.setTargetAtTime(0, Math.max(at0, end), .06); o.connect(f).connect(g).connect(out); o.start(at0); o.stop(stop); }
  }
  // finished stereo block i (in order, or after a jump): tails carried over, levelled, limited
  // raw sound is kept for a moment, so Play starts at once and nothing is worked out twice
  async raw2(i) { this.rc ??= new Map(); if (!this.rc.has(i)) { this.rc.set(i, this.raw(i)); for (const k of this.rc.keys()) if (this.rc.size > 3 && k !== i) this.rc.delete(k); } return this.rc.get(i); }
  warm(t) { if (this.P) this.raw2(Math.max(0, Math.min(this.blocks - 1, Math.floor(t / BLK)))).catch(() => { }); }
  async block(i) {
    const tok = this.tok, rest = () => new Promise(r => setTimeout(r));
    if (!this.next || this.next.i !== i) { this.next = { i, L: new Float32Array(TAIL * SR), R: new Float32Array(TAIL * SR), env: 1, fx: this.polisher() }; if (i > 0) { const [a, b] = await this.raw2(i - 1); this.next.L.set(a.subarray(BLK * SR)); this.next.R.set(b.subarray(BLK * SR)); } }
    const q = this.next, [a, b] = await this.raw2(i), n = BLK * SR, m = TAIL * SR, L = new Float32Array(n), R = new Float32Array(n), tl = new Float32Array(m), tr = new Float32Array(m), g = this.gain;
    for (let k = 0; k < n; k++) { L[k] = (a[k] + (k < m ? q.L[k] : 0)) * g; R[k] = (b[k] + (k < m ? q.R[k] : 0)) * g; } for (let k = 0; k < m; k++) { tl[k] = a[n + k]; tr[k] = b[n + k]; }
    await rest(); if (q.fx) for (const f of q.fx.steps) { f([L, R], i * BLK); await rest(); } if (this.post !== 1) for (let k = 0; k < n; k++) { L[k] *= this.post; R[k] *= this.post; }
    await rest(); let e = q.env; const ahead = 96, rl = 1 - Math.exp(-1 / (.12 * SR)), C = .84; for (let k = 0; k < n; k++) { const j = Math.min(n - 1, k + ahead), p = Math.max(Math.abs(L[j]), Math.abs(R[j])), w = p > C ? C / p : 1; e = w < e ? e + (w - e) * .06 : e + (1 - e) * rl; let x = L[k] * e, y = R[k] * e; L[k] = Math.abs(x) > C ? Math.sign(x) * (C + .1 * Math.tanh((Math.abs(x) - C) / .1)) : x; R[k] = Math.abs(y) > C ? Math.sign(y) * (C + .1 * Math.tanh((Math.abs(y) - C) / .1)) : y; }
    const fs = this.len - i * BLK; if (fs < BLK) { const s = Math.max(0, Math.round((fs - 2) * SR)), z = Math.round(fs * SR); for (let k = s; k < n; k++) { const u = Math.max(0, 1 - (k - s) / (z - s)); L[k] *= u * u; R[k] *= u * u; } }
    if (this.tok === tok) this.next = { i: i + 1, L: tl, R: tr, env: e, fx: q.fx }; const o = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR }); o.copyToChannel(L, 0); o.copyToChannel(R, 1); return o;
  }
}
function loud(x, y, n) { // K-weighted level of one block
  const f = (s, b, a) => { const o = new Float64Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = b[0] * s[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = s[i]; y2 = y1; y1 = v; o[i] = v; } return o; }; let e = 0;
  for (const s of [x, y]) { const z = f(f(s, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), [1, -2, 1], [-1.99004745483398, .99007225036621]); for (let i = 0; i < n; i++) e += z[i] * z[i]; } return -.691 + 10 * Math.log10(e / n + 1e-12);
}
