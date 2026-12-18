// The whole song drawn on a guitar neck: every fret is a bar, and the melody sits on the strings it is played on.
// The real slider (#seek) lies on top, so the mouse, touch, the keyboard and screen readers all use one control.
import { rowOf } from './drums.js';
const C = { wood: '#3a2721', wire: '#756c64', start: '#efe8d2', inlay: '#7d6a5d', string: '#b0a697', note: '#efe8d2', now: '#ffab59' };
const LANE = { 12: 0, 11: 1, 10: 2, 9: 2 };                                                  // kick, toms, snare, clap. Cymbals and the rest sit above.
export function lanes(song) {
  const pick = P => P && P.notes.length > 3 ? { n: P.tune.length, L: P.notes.map(q => [q.t, q.e, q.s]) } : null;
  if (song.S.loop === 2) { const t = song.S.tracks.find(q => q.drums); return { n: 5, L: t.notes.map(q => { const a = song.T(q.t); return [a, a + .05, LANE[rowOf(q.p)] ?? 3 + (rowOf(q.p) ? 0 : 1)]; }) }; }
  return pick(song.tabPart(null)) || pick(song.bassTab(null)) || { n: 6, L: [] };
}
export class Neck {
  constructor(box, secs, tip, go) { this.box = box; this.secs = secs; this.tip = tip; this.go = go; this.a = box.querySelector('.nk-a'); this.b = box.querySelector('.nk-b'); this.ph = box.querySelector('.nk-ph'); this.song = null; new ResizeObserver(() => { this.draw(); this.at(this.t ?? 0); }).observe(box);
    box.addEventListener('pointermove', e => this.hint(e)); box.addEventListener('pointerleave', () => { tip.hidden = true; }); }
  set(song) { this.song = song; this.data = song ? lanes(song) : null; this.last = -1; this.sec = -1; this.draw(); }
  x(t) { return (t - this.song.t0) / this.song.len * this.w; }
  draw() {
    const r = this.box.getBoundingClientRect(), W = this.w = r.width, H = r.height, k = Math.min(2, devicePixelRatio || 1); if (!W || !H) return; for (const c of [this.a, this.b]) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const g = this.a.getContext('2d'), p = this.b.getContext('2d'); g.scale(k, k); p.scale(k, k); g.fillStyle = C.wood; g.fillRect(0, 0, W, H); this.secs.replaceChildren(); const s = this.song; if (!s) { this.ph.hidden = true; this.b.style.clipPath = 'inset(0 100% 0 0)'; for (let i = 0; i < 6; i++) { g.fillStyle = C.string; g.globalAlpha = .4; g.fillRect(0, H * (.14 + .144 * i), W, .8 + i * .25); } return; } this.ph.hidden = false;
    const bars = s.barT.filter((t, i) => i < s.barT.length - 1 && t >= s.t0 - .05 && t < s.t1 - .05), px = W / s.len * (s.t1 - s.t0) / Math.max(1, bars.length); let st = 1; while (px * st < 7) st *= 2; const starts = s.sections.map(q => ({ t: s.T(q.a), text: q.text })).filter(q => q.t >= s.t0 - .05 && q.t < s.t1 - .05);
    // inlays: one every four bars, two every sixteen
    const mid = H / 2, ir = Math.min(5, H * .065); for (let i = st > 2 ? 15 : 3; i < bars.length; i += st > 2 ? 16 : 4) { const x = (this.x(bars[i]) + (bars[i + 1] ? this.x(bars[i + 1]) : this.x(s.t1))) / 2, two = (i + 1) % 16 === 0; g.fillStyle = C.inlay; for (const y of two ? [mid - H * .18, mid + H * .18] : [mid]) { g.beginPath(); g.arc(x, y, ir, 0, 7); g.fill(); } }
    g.fillStyle = C.wire; bars.forEach((t, i) => { if (i % st === 0) g.fillRect(this.x(t) - .75, 0, 1.5, H); }); g.fillStyle = C.start; for (const q of starts) g.fillRect(this.x(q.t) - 1.25, 0, 2.5, H);
    const n = this.data.n, y = i => H * (.13 + .74 * (n - 1 - i) / Math.max(1, n - 1)); for (let i = 0; i < n; i++) { const w = 2.2 - 1.5 * i / Math.max(1, n - 1); g.fillStyle = C.string; g.globalAlpha = .85; g.fillRect(0, y(i) - w / 2, W, w); } g.globalAlpha = 1;
    const h = Math.max(3, Math.min(7, H / n * .46)); for (const [c, col] of [[g, C.note], [p, C.now]]) { c.fillStyle = col; for (const [a, e, l] of this.data.L) { if (a < s.t0 - .05 || a > s.t1 + .1) continue; const x = this.x(a); c.fillRect(x, y(l) - h / 2, Math.max(2, Math.min(this.x(e) - x - 1, 40)), h); } }
    starts.forEach((q, i) => { const x = this.x(q.t), w = (starts[i + 1] ? this.x(starts[i + 1].t) : W) - x - 3, b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = q.text; b.title = 'Go to ' + q.text; b.style.cssText = `left:${x}px;width:${Math.max(3, w)}px`; b.onclick = () => this.go(q.t); this.secs.append(b); if (w < 46 && b.scrollWidth > b.clientWidth + 1) b.classList.add('sm'); }); this.starts = starts; this.sec = -1; this.last = -1;
  }
  at(t) { this.t = t; const s = this.song; if (!s || !this.w) return; const x = Math.max(0, Math.min(this.w, this.x(t))); if (Math.abs(x - this.last) < .2) return; this.last = x; this.ph.style.transform = `translateX(${x.toFixed(1)}px)`; this.b.style.clipPath = `inset(0 ${(this.w - x).toFixed(1)}px 0 0)`; let i = this.starts.length - 1; while (i > 0 && this.starts[i].t > t + .03) i--; if (i !== this.sec) { this.secs.children[this.sec]?.classList.remove('now'); this.secs.children[i]?.classList.add('now'); this.sec = i; } }
  hint(e) { const s = this.song; if (!s || e.pointerType === 'touch') return; const r = this.box.getBoundingClientRect(), x = Math.max(0, Math.min(r.width, e.clientX - r.left)), t = s.t0 + x / r.width * s.len, m = Math.round(t - s.t0), b = s.barAt(t), q = s.segs.findLast?.(c => c.t <= t + .02); this.tip.textContent = `Bar ${b + 1}${q ? ', ' + q.c.name : ''}, ${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; this.tip.hidden = false; const w = this.tip.offsetWidth; this.tip.style.transform = `translateX(${Math.max(0, Math.min(r.width - w, x - w / 2))}px)`; }
}
