// Standard MIDI file reader. Returns ticks-based tracks (one per MIDI track + channel), tempo, meter, key and markers.
export function parseMidi(buf) {
  const d = new DataView(buf), u = new Uint8Array(buf); let p = 0;
  const str = (a, n) => String.fromCharCode(...u.subarray(a, a + n)), dec = new TextDecoder('utf-8');
  if (str(0, 4) === 'RIFF') { for (let i = 12; i < 200; i++) if (str(i, 4) === 'MThd') { p = i; break; } }
  if (str(p, 4) !== 'MThd') throw new Error('This is not a MIDI file.');
  const hl = d.getUint32(p + 4), nt = d.getUint16(p + 10), div = d.getUint16(p + 12); p += 8 + hl;
  if (div & 0x8000) throw new Error('SMPTE-timed MIDI files are not supported.');
  const S = { tpb: div, title: '', tempos: [], sigs: [], markers: [], keys: [], tracks: [], end: 0 };
  for (let k = 0; k < nt && p + 8 <= u.length; k++) {
    if (str(p, 4) !== 'MTrk') { p += 8 + d.getUint32(p + 4); k--; continue; }
    const end = Math.min(u.length, p + 8 + d.getUint32(p + 4)); p += 8;
    let t = 0, run = 0, name = ''; const ch = {}, vl = () => { let v = 0, b; do { b = u[p++]; v = v << 7 | b & 127; } while (b & 128 && p < end); return v; };
    const C = c => ch[c] ??= { c, prog: 0, notes: [], pedal: [], on: {} };
    while (p < end) {
      t += vl(); let s = u[p];
      if (s & 128) { p++; if (s < 0xf0) run = s; } else s = run;
      if (s === 0xff) {
        const ty = u[p++], n = vl(), a = p; p += n; const tx = () => dec.decode(u.subarray(a, a + n)).replace(/\0/g, '').trim();
        if (ty === 3) name = tx(); else if (ty === 6) S.markers.push({ t, text: tx() });
        else if (ty === 0x51) S.tempos.push({ t, us: u[a] << 16 | u[a + 1] << 8 | u[a + 2] });
        else if (ty === 0x58) S.sigs.push({ t, n: u[a], d: 1 << u[a + 1] });
        else if (ty === 0x59) S.keys.push({ t, sf: d.getInt8(a), minor: u[a + 1] === 1 });
        else if (ty === 0x2f) break;
      } else if (s === 0xf0 || s === 0xf7) { const n = vl(); p += n; }
      else if (s >= 0xf0) { /* system: ignore */ }
      else {
        const h = s >> 4, c = C(s & 15), a = u[p++], b = h === 12 || h === 13 ? 0 : u[p++];
        if (h === 9 && b) { if (c.on[a]) c.on[a].d = t - c.on[a].t; const n = { t, d: 0, p: a, v: b / 127 }; c.on[a] = n; c.notes.push(n); }
        else if (h === 8 || h === 9) { if (c.on[a]) { c.on[a].d = Math.max(1, t - c.on[a].t); delete c.on[a]; } }
        else if (h === 12 && !c.notes.length) c.prog = a;
        else if (h === 11 && a === 64) c.pedal.push({ t, on: b >= 64 });
      }
    }
    for (const c of Object.values(ch)) { for (const n of Object.values(c.on)) n.d = Math.max(1, t - n.t); if (c.notes.length) S.tracks.push({ name: name || 'Track ' + (k + 1), prog: c.prog, drums: c.c === 9, notes: c.notes.filter(n => n.d > 0), pedal: c.pedal, ch: c.c }); }
    if (!Object.keys(ch).length && name && !S.title) S.title = name;
    p = end;
  }
  if (!S.tracks.length) throw new Error('There are no notes in this file. Try another copy, or save it again from the program that made it.');
  if (!S.tempos.length || S.tempos[0].t > 0) S.tempos.unshift({ t: 0, us: 500000 });
  if (!S.sigs.length || S.sigs[0].t > 0) S.sigs.unshift({ t: 0, n: 4, d: 4 });
  S.end = Math.max(...S.tracks.flatMap(q => [q.notes.reduce((m, n) => Math.max(m, n.t + n.d), 0)]));
  return S;
}
