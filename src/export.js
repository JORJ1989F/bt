// MP4 writer: H.264 picture + AAC sound through WebCodecs (mediabunny, MPL-2.0). Falls back to a built-in AAC encoder where the browser has none.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, canEncodeVideo, canEncodeAudio, QUALITY_HIGH } from 'mediabunny';
import { registerAacEncoder } from '@mediabunny/aac-encoder';
import { SR, BLK } from './audio.js';
// finished sound from `from` (seconds) for `len` seconds, as consecutive buffers
export async function* pcm(eng, from, len, fadeEnd) {
  const end = from + len; for (let i = Math.floor(from / BLK); i * BLK < end; i++) {
    if (i >= eng.blocks) { const a = Math.max(from, i * BLK), n = Math.round((Math.min(end, (i + 1) * BLK) - a) * SR); if (n > 0) yield new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR }); continue; }
    const b = await eng.block(i), a = Math.max(0, Math.round((from - i * BLK) * SR)), z = Math.min(BLK * SR, Math.round((end - i * BLK) * SR)); if (z <= a) continue; const o = new AudioBuffer({ numberOfChannels: 2, length: z - a, sampleRate: SR });
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c).slice(a, z); if (a || from % BLK === 0 && i * BLK === from && from > 0) for (let k = 0; k < 960 && k < x.length; k++) x[k] *= k / 960; if (fadeEnd) for (let k = 0; k < x.length; k++) { const r = len - ((a + k) / SR + i * BLK - from); if (r < 1) x[k] *= Math.max(0, r) ** 1.5; } o.copyToChannel(x, c); } yield o;
  }
}
export async function exportMp4({ renderer, engine, song, fps = 30, onp, live = () => true }) {
  const cv = renderer.cv, W = cv.width, H = cv.height, rate = Math.round(W * H * (fps > 40 ? 4.6 : 3.1));
  if (!('VideoEncoder' in globalThis) || !(await canEncodeVideo('avc', { width: W, height: H, bitrate: rate }))) throw new Error('This browser cannot write MP4 video. Use a current Chrome or Edge on a computer.');
  if (!(await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 192e3 }))) registerAacEncoder();
  const target = new BufferTarget(), out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }), vs = new CanvasSource(cv, { codec: 'avc', bitrate: rate, keyFrameInterval: 4, latencyMode: 'quality' }), as = new AudioBufferSource({ codec: 'aac', bitrate: 192e3 });
  out.addVideoTrack(vs, { frameRate: fps }); out.addAudioTrack(as); out.setMetadataTags?.({ title: song.title, artist: 'Produced by Jack Orville Rose Jr', comment: 'Made with ChalkTab' }); await out.start();
  const N = Math.round(song.len * fps), it = pcm(engine, song.t0, N / fps, song.r1 < song.S.end - 1); let aT = 0; engine.reset();
  for (let f = 0; f < N; f++) {
    if (!live()) { await out.cancel(); return null; }
    while (aT <= f / fps + .5) { const r = await it.next(); if (r.done) { aT = 1e9; break; } await as.add(r.value); aT += r.value.duration; }
    renderer.draw(song.t0 + f / fps); await vs.add(f / fps, 1 / fps); if (f % 15 === 0) { onp?.(f / N); await new Promise(r => setTimeout(r)); }
  }
  for (;;) { const r = await it.next(); if (r.done) break; await as.add(r.value); }
  await out.finalize(); onp?.(1); return new Blob([target.buffer], { type: 'video/mp4' });
}

// seconds for one frame, drawn and encoded, measured on frames spread through the song
export async function trial({ renderer, song, frames }) {
  const cv = renderer.cv, W = cv.width, H = cv.height, rate = Math.round(W * H * 3.1); if (!('VideoEncoder' in globalThis) || !(await canEncodeVideo('avc', { width: W, height: H, bitrate: rate }))) return .05;
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), vs = new CanvasSource(cv, { codec: 'avc', bitrate: rate, keyFrameInterval: 4, latencyMode: 'quality' }); out.addVideoTrack(vs, { frameRate: 30 }); await out.start(); let t0 = 0, n = 0;
  for (let k = 0; k < 4; k++) { const at = song.t0 + song.len * (.12 + k * .22); for (let i = 0; i < frames / 4; i++) { renderer.draw(at + i / 30); await vs.add(n / 30, 1 / 30); if (!n) t0 = performance.now(); n++; } await new Promise(r => setTimeout(r)); } await out.finalize(); return (performance.now() - t0) / 1000 / (n - 1);
}
