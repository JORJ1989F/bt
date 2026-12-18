// Opening things: single files, whole folders, dropped folders and zip packs. Finds songs, matching MP3s and song sheets.
export async function fromDrop(dt) { const L = [], es = [...dt.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!es.length) return [...dt.files].map(f => ({ path: f.name, file: f })); const walk = async (e, p) => { if (e.isFile) { const f = await new Promise((a, b) => e.file(a, b)); L.push({ path: p + f.name, file: f }); } else { const r = e.createReader(); for (;;) { const b = await new Promise((a, c) => r.readEntries(a, c)); if (!b.length) break; for (const x of b) await walk(x, p + e.name + '/'); } } }; for (const e of es) await walk(e, ''); return L; }
async function unzip(f, pre) {
  const tail = await f.slice(Math.max(0, f.size - 66000)).arrayBuffer(), d = new DataView(tail); let p = -1; for (let i = tail.byteLength - 22; i >= 0; i--) if (d.getUint32(i, true) === 0x06054b50) { p = i; break; } if (p < 0) throw new Error(f.name + ' is not a readable zip.');
  const n = d.getUint16(p + 10, true), sz = d.getUint32(p + 12, true), at = d.getUint32(p + 16, true), cd = await f.slice(at, at + sz).arrayBuffer(), c = new DataView(cd), L = []; let q = 0;
  for (let i = 0; i < n; i++) { const m = c.getUint16(q + 10, true), cs = c.getUint32(q + 20, true), nl = c.getUint16(q + 28, true), xl = c.getUint16(q + 30, true), cl = c.getUint16(q + 32, true), off = c.getUint32(q + 42, true), name = new TextDecoder().decode(new Uint8Array(cd, q + 46, nl)); q += 46 + nl + xl + cl; if (name.endsWith('/')) continue;
    L.push({ path: pre + name, file: { name: name.split('/').pop(), async arrayBuffer() { const h = new DataView(await f.slice(off, off + 30).arrayBuffer()), a = off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = f.slice(a, a + cs); return m === 0 ? b.arrayBuffer() : new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); } } }); }
  return L;
}
export const SONG = /\.(mid|midi|kar|gp|gp3|gp4|gp5|gpx)$/i, AUDIO = /\.(mp3|wav|m4a|ogg|flac)$/i;
const stem = p => p.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().trim();
export async function collect(list) {
  let A = []; for (const x of list) if (/\.zip$/i.test(x.path)) A.push(...await unzip(x.file, x.path.replace(/\.zip$/i, '') + '/')); else A.push(x); A = A.filter(x => !/(^|\/)(__MACOSX|\._)/.test(x.path));
  const audio = new Map(A.filter(x => AUDIO.test(x.path)).map(x => [stem(x.path), x])), sheets = []; for (const x of A) if (/song\s*sheets?.*\.txt$/i.test(x.path)) sheets.push({ dir: x.path.split('/').slice(0, -1).join('/'), text: new TextDecoder().decode(await x.file.arrayBuffer()) });
  const by = new Map(); for (const x of A) if (SONG.test(x.path)) { const k = stem(x.path), tab = !/\.(midi?|kar)$/i.test(x.path), e = by.get(k); if (e) { if (tab) e.tab = x; else { e.tab = e.src; e.src = x; } } else by.set(k, { src: x }); }
  const songs = [...by.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true })).map(([k, e]) => ({ name: e.src.file.name, path: e.src.path, file: e.src.file, alt: e.tab?.file, audio: audio.get(k)?.file, dir: e.src.path.split('/').slice(0, -2).join('/') }));
  return { songs, sheets, audio: [...audio.values()] };
}
