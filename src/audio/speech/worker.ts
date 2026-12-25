// The voice runs here, beside the game, on the PC's spare processor cores: never on the graphics card and
// never in the game's own thread, so talking costs no frames. The model (92 MB, public/voice) is fetched
// once and kept by the browser; lines said before are kept too, so they come at once the next time.
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import mjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import { Speech, RATE } from './core';

export const STORE = 'mw-voice-1', LINES = 'mw-voice-lines-2', PARTS = 4, KEEP = 900;
export type Ask = { id: number; text: string; mix: string; speed: number } | { stop: number };
export type Tell = { ready: true; threads: number; /** seconds of work for a second of speech */ pace: number } | { failed: string } | { id: number; i: number; pcm: Float32Array; words: [number, number][]; gap: number; last: boolean } | { id: number; none: true };
const post = (m: Tell, move: Transferable[] = []) => (self as unknown as Worker).postMessage(m, move);

/** a file from the game's own site, kept for the next time */
async function kept(url: string) {
  const c = await caches.open(STORE).catch(() => null), hit = await c?.match(url); if (hit) return hit.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const b = await r.arrayBuffer(); await c?.put(url, new Response(b.slice(0))).catch(() => {}); return b;
}

let voice: Speech | null = null, dropped = -1; const queue: Exclude<Ask, { stop: number }>[] = []; let busy = false;
const lines = caches.open(LINES).catch(() => null); let count = -1;

async function start() {
  void caches.delete('mw-voice-lines-1').catch(() => {}); // lines from before 2026-12-25 still say "suh"
  const bufs = await Promise.all([kept('/voice/voices.bin'), kept('/voice/sounds.bin'), ...Array.from({ length: PARTS }, (_, i) => kept(`/voice/model-${i}.bin`))]);
  const [voices, sounds, ...model] = bufs, all = new Uint8Array(model.reduce((s, b) => s + b.byteLength, 0)); let o = 0; for (const b of model) { all.set(new Uint8Array(b), o); o += b.byteLength; }
  const cores = navigator.hardwareConcurrency || 4, threads = self.crossOriginIsolated ? Math.max(2, Math.min(8, Math.floor(cores / 2) - 1)) : 1;
  ort.env.wasm.numThreads = threads; ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, location.origin).href, mjs: new URL(mjsUrl, location.origin).href };
  // no spinning: threads that wait give their core back to the game
  const s = await ort.InferenceSession.create(all, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', extra: { session: { intra_op: { allow_spinning: '0' } } } });
  const run = async (tokens: BigInt64Array, style: Float32Array, speed: number) => { const r = await s.run({ tokens: new ort.Tensor('int64', tokens, [1, tokens.length]), style: new ort.Tensor('float32', style, [1, 256]), speed: new ort.Tensor('float32', [speed], [1]) }); return { audio: r.audio.data as Float32Array, durations: r.durations.data as Float32Array }; };
  const v = new Speech(run, voices, sounds); for await (const x of v.say('Hello!', 'af_heart', 1)) void x; // the first time is slow
  const t = performance.now(); let secs = 0; for await (const x of v.say('Hello! I am ready to talk to you now.', 'af_heart', 1)) secs += x.pcm.length / RATE;
  voice = v; post({ ready: true, threads, pace: (performance.now() - t) / 1000 / secs }); void next();
}

const nameOf = (q: { text: string; mix: string; speed: number }) => `/said/${encodeURIComponent(`${q.mix}|${q.speed}|${q.text}`)}`;
/** kept lines: a small header with the pieces, then the sound in whole numbers */
async function save(name: string, got: { pcm: Float32Array; words: [number, number][]; gap: number }[]) {
  const c = await lines; if (!c) return; const head = new TextEncoder().encode(JSON.stringify(got.map((g) => ({ n: g.pcm.length, words: g.words, gap: g.gap })))), pad = head.length % 2, body = got.map((g) => Int16Array.from(g.pcm, (x) => x * 32767));
  await c.put(name, new Response(new Blob([new Uint32Array([head.length + pad]), head, pad ? ' ' : '', ...body]))).catch(() => {});
  if (count < 0) count = (await c.keys()).length; else count++; if (count > KEEP) { const k = await c.keys(); for (const r of k.slice(0, 200)) await c.delete(r); count = k.length - 200; }
}
async function again(name: string) {
  const r = await (await lines)?.match(name); if (!r) return null; const b = await r.arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { n: number; words: [number, number][]; gap: number }[]; let o = 4 + n;
  return head.map((h) => { const s = new Int16Array(b, o, h.n); o += h.n * 2; return { pcm: Float32Array.from(s, (x) => x / 32767), words: h.words, gap: h.gap }; });
}

async function next() {
  if (busy || !voice) return; const q = queue.shift(); if (!q) return; if (q.id <= dropped) { void next(); return; } busy = true;
  try {
    const name = nameOf(q), old = await again(name).catch(() => null);
    if (old) old.forEach((g, i) => post({ id: q.id, i, ...g, last: i === old.length - 1 }, [g.pcm.buffer]));
    else {
      const all: { pcm: Float32Array; words: [number, number][]; gap: number }[] = []; let i = 0, whole = false;
      for await (const g of voice.say(q.text, q.mix, q.speed, () => q.id <= dropped)) { all.push({ pcm: g.pcm.slice(), words: g.words, gap: g.gap }); whole = g.last; post({ id: q.id, i: i++, pcm: g.pcm, words: g.words, gap: g.gap, last: g.last }, [g.pcm.buffer]); }
      if (!i) post({ id: q.id, none: true }); if (whole) await save(name, all);
    }
  } catch (e) { console.warn('voice', e); post({ id: q.id, none: true }); }
  busy = false; void next();
}
self.onmessage = (e: MessageEvent<Ask>) => { if ('stop' in e.data) { dropped = Math.max(dropped, e.data.stop); return; } queue.push(e.data); void next(); };
start().catch((e) => post({ failed: String(e) }));
export { RATE };
