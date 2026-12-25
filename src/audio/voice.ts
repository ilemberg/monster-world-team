// Everything that is spoken in the game: the narrator who reads questions and books aloud, and every
// monster's lines. The voices are made on this PC by an open voice model (speech/worker.ts), so any new
// line just works: `say('Hello!', monsterVoice(seed, size))`. Reading words, questions and books were said
// in advance (public/voice/pack-*, made by tools/voice) and start at once. Until the model is there (the
// very first visit), or where it cannot run, Chrome's own voice speaks.
// Who sounds how: speech/cast.ts. How words are pronounced: speech/text.ts.
import { castOf, type Part, type VoiceStyle } from './speech/cast';
import type { Ask, Tell } from './speech/worker';
import { packKey } from './speech/key';
import { plainSounds } from './speech/sounds';

export { monsterVoice, type VoiceStyle } from './speech/cast';
export const PET_VOICE: VoiceStyle = { who: 'pet', pitch: 1.9, rate: 1.1 };

// ---------- Chrome's own voice, the stand-in ----------
let best: SpeechSynthesisVoice | null = null;
function load() {
  const s = window.speechSynthesis; if (!s) return;
  const rank = (v: SpeechSynthesisVoice) =>
    (/natural/i.test(v.name) ? 40 : 0) + (/online/i.test(v.name) ? 10 : 0) + (/aria|jenny|ana|emma|ava/i.test(v.name) ? 8 : 0) +
    (/google us english/i.test(v.name) ? 30 : /google/i.test(v.name) ? 20 : 0) + (/en-US/i.test(v.lang) ? 5 : 0);
  best = s.getVoices().filter((v) => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) { load(); window.speechSynthesis.addEventListener?.('voiceschanged', load); }

// ---------- playing ----------
interface Clip { buf: AudioBuffer; words: [number, number][]; gap: number; last: boolean }
/** one thing being said */
interface Line { id: number; text: string; part: Part; from: number; /** when the last sound so far ends */ end: number; started: boolean; whole: boolean; over: boolean; out: GainNode | null; nodes: AudioBufferSourceNode[]; marks: [number, number][]; onWord?: (at: number) => void; done: (ok: boolean) => void; timer: number }
let ctx: AudioContext | null = null, bus: GainNode | null = null, echo: GainNode | null = null;
let worker: Worker | null = null, state: 'off' | 'loading' | 'ready' | 'failed' = 'off', ids = 0, cur: Line | null = null;
const live = new Set<Line>();

function audio() {
  if (ctx) return ctx; ctx = new AudioContext({ latencyHint: 'interactive' });
  const press = ctx.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 3; press.attack.value = 0.004; press.release.value = 0.18; bus = ctx.createGain(); bus.gain.value = 1.08; bus.connect(press); press.connect(ctx.destination);
  // a small soft echo, for the ghost
  echo = ctx.createGain(); const n = Math.floor(ctx.sampleRate * 0.9), ir = ctx.createBuffer(2, n, ctx.sampleRate), room = ctx.createConvolver(), wet = ctx.createGain(); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } room.buffer = ir; wet.gain.value = 0.22; echo.connect(room); room.connect(wet); wet.connect(bus);
  return ctx;
}
/** the way out for one line: its loudness, and what makes a ghost or a robot of it */
function wayOut(p: Part) {
  const c = audio(), g = c.createGain(); g.gain.value = p.loud;
  if (p.fx === 'ghost') { g.connect(bus!); g.connect(echo!); }
  else if (p.fx === 'robot') { // the clean voice stays on top, so every word can still be understood
    const dry = c.createGain(), ring = c.createGain(), hum = c.createOscillator(), d = c.createDelay(0.05), back = c.createGain(), wet = c.createGain(); dry.gain.value = 0.72; ring.gain.value = 0; hum.type = 'sine'; hum.frequency.value = 62; hum.connect(ring.gain); hum.start(); d.delayTime.value = 0.011; back.gain.value = 0.45; wet.gain.value = 0.4; g.connect(dry); dry.connect(bus!); g.connect(ring); ring.connect(wet); g.connect(d); d.connect(back); back.connect(d); d.connect(wet); wet.connect(bus!); setTimeout(() => hum.stop(), 40000);
  } else g.connect(bus!);
  return g;
}

let last = 0;
/** 0 = quiet .. 1 = somebody speaks (the music steps back meanwhile) */
export const isSpeaking = () => live.size > 0 || speakingNative > 0;
export const voiceLoud = () => (isSpeaking() || performance.now() - last < 350 ? 1 : 0);

function finish(l: Line, ok: boolean, fade = 0) {
  if (l.over) return; l.over = true; clearTimeout(l.timer); live.delete(l); last = performance.now(); if (cur === l) cur = null; if (!l.whole) worker?.postMessage({ stop: l.id } satisfies Ask);
  if (fade && l.out && ctx) { const t = ctx.currentTime; l.out.gain.setValueAtTime(l.out.gain.value, t); l.out.gain.linearRampToValueAtTime(0, t + fade); for (const n of l.nodes) try { n.stop(t + fade); } catch { /* it had not begun */ } }
  l.done(ok);
}
/** put a piece behind what is already playing */
function add(l: Line, c: Clip) {
  if (l.over) return; const a = audio();
  if (!l.started) { l.started = true; for (const o of live) if (o !== l) finish(o, false, 0.07); l.from = l.end = a.currentTime + 0.02; l.out = wayOut(l.part); watch(); }
  const at = Math.max(l.end, a.currentTime + 0.01), n = a.createBufferSource(); n.buffer = c.buf; n.playbackRate.value = l.part.shift; n.connect(l.out!); n.start(at); l.nodes.push(n); for (const [w, s] of c.words) l.marks.push([w, at + s / l.part.shift]); l.end = at + c.buf.duration / l.part.shift + c.gap; if (c.last) l.whole = true;
}
let watching = false;
function watch() {
  if (watching) return; watching = true;
  const go = () => { const t = ctx!.currentTime; let any = false; for (const l of [...live]) { if (!l.started) continue; any = true; while (l.marks.length && l.marks[0][1] <= t + 0.03) { const w = l.marks.shift()!; l.onWord?.(w[0]); } if (l.whole && t >= l.end) finish(l, true); } if (any) setTimeout(go, 30); else watching = false; }; go();
}
const toBuf = (pcm: Float32Array) => { const b = audio().createBuffer(1, Math.max(1, pcm.length), 24000); b.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0); return b; };

// ---------- said in advance ----------
type Index = Record<string, [number, number, [number, number][]?]>;
const packs: { at: Index; bytes: ArrayBuffer }[] = [];
async function loadPack(name: string) { const [i, b] = await Promise.all([fetch(`/voice/pack-${name}.json`), fetch(`/voice/pack-${name}.bin`)]); if (i.ok && b.ok) packs.push({ at: await i.json(), bytes: await b.arrayBuffer() }); }
async function fromPack(text: string, p: Part): Promise<Clip | null> { if (p.shift !== 1) return null; const k = packKey(text, p.mix, p.speed); for (const q of packs) { const e = q.at[k]; if (e) return { buf: await audio().decodeAudioData(q.bytes.slice(e[0], e[0] + e[1])), words: e[2] ?? [], gap: 0, last: true }; } return null; }

/** Get the voices ready. Called once while the game loads; does not hold it up. */
export function startVoices() {
  if (state !== 'off') return; const q = new URLSearchParams(location.search).get('voice');
  if (q === '0' || (navigator.webdriver && q !== '1')) return; // tests are quick and silent unless they ask for it
  state = 'loading'; void Promise.all(['learn', 'books'].map((n) => loadPack(n).catch(() => {})));
  worker = new Worker(new URL('./speech/worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<Tell>) => {
    const m = e.data; if ('ready' in m) { state = 'ready'; info = `${m.threads} threads, ${m.pace.toFixed(2)} s for 1 s of speech`; return; } if ('failed' in m) { console.warn('No voice model:', m.failed); state = 'failed'; return; }
    const l = [...live].find((x) => x.id === m.id); if (!l) return; if ('none' in m) { l.whole = true; if (!l.started) finish(l, true); return; }
    add(l, { buf: toBuf(m.pcm), words: m.words, gap: m.gap, last: m.last });
  };
  worker.onerror = (e) => { console.warn('No voice model:', e.message); state = 'failed'; };
  // sound is allowed once something was pressed
  const wake = () => { if (audio().state === 'suspended') void ctx!.resume(); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);
}
let info = '';
export const voiceState = () => state;
/** for the readout (`): how fast this PC makes the voices */
export const voiceInfo = () => `voice ${state} ${info}`;

function begin(text: string, style: VoiceStyle, onWord?: (at: number) => void): { done: Promise<boolean>; stop(): void } | null {
  if (state === 'off') return null; const part = castOf(style), key = part.shift === 1 && packs.some((p) => packKey(text, part.mix, part.speed) in p.at); if (!key && state !== 'ready') return null;
  let done!: (ok: boolean) => void; const p = new Promise<boolean>((r) => { done = r; }), a = audio(); if (a.state === 'suspended') void a.resume();
  const l: Line = { id: ++ids, text, part, from: 0, end: 0, started: false, whole: false, over: false, out: null, nodes: [], marks: [], onWord, done, timer: 0 };
  native?.(false); window.speechSynthesis?.cancel();
  // Only the newest line that has not begun counts. One that is being said goes on until the new one is
  // ready to start, so nobody is cut off in the middle of a word by silence. The narrator is: a tap wants an answer.
  for (const o of [...live]) if (!o.started || part.mix === 'af_heart') finish(o, false, 0.05);
  cur = l; live.add(l); l.timer = window.setTimeout(() => finish(l, false, 0.1), 9000 + text.length * 130); // never holds up the game
  const ask = () => { if (!l.over) worker!.postMessage({ id: l.id, text, mix: part.mix, speed: part.speed } satisfies Ask); };
  if (key) void fromPack(text, part).then((c) => { if (c) add(l, c); else ask(); }, () => (state === 'ready' ? ask() : finish(l, true))); else ask();
  // before anything was pressed the browser stays silent: let the game go on as if it had been said
  setTimeout(() => { if (ctx!.state !== 'running') finish(l, true); }, 900 + text.length * 60);
  return { done: p, stop: () => finish(l, false, 0.06) };
}

// ---------- the two ways to speak ----------
let speakingNative = 0, native: ((ok: boolean) => void) | null = null;
/** Say something. Takes the place of whatever was being said. Resolves when it was said (or cut off). */
export function say(text: string, style: VoiceStyle = {}): Promise<void> {
  text = text.replace(/<[^>]*>/g, ' '); // (cards have bold words and little pictures in them)
  if (!text) return Promise.resolve(); const b = begin(text, style); if (b) return b.done.then(() => {});
  const s = window.speechSynthesis; if (!s) return Promise.resolve();
  if (!best) load(); s.cancel();
  const u = new SpeechSynthesisUtterance(plainSounds(text)); if (best) u.voice = best; u.rate = Math.max(0.7, style.rate ?? 0.9); u.pitch = style.who === 'pet' ? 1.9 : style.pitch ?? 1.1; speakingNative++;
  return new Promise((res) => { let done = false; const fin = () => { if (done) return; done = true; speakingNative = Math.max(0, speakingNative - 1); res(); }; native = fin; u.onend = fin; u.onerror = fin; setTimeout(fin, 1200 + text.length * 95); s.speak(u); });
}

/** Read a whole page. `onWord` gets the place in the text of each word as it is said. `done` is true when it was read to the end. */
export function readAloud(text: string, onWord: (at: number) => void, style: VoiceStyle = {}): { done: Promise<boolean>; stop(): void } {
  const b = begin(text, style, onWord); if (b) return b;
  const s = window.speechSynthesis, rate = style.rate ?? 0.92; let over = false, told = false, timer = 0, end: (ok: boolean) => void = () => {}; const done = new Promise<boolean>((r) => { end = r; });
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index!, ms: (170 + m[0].length * 46 + (/[.!?]"?$/.test(m[0]) ? 420 : /,$/.test(m[0]) ? 200 : 0)) / rate }));
  const fin = (ok: boolean) => { if (over) return; over = true; clearTimeout(timer); speakingNative = Math.max(0, speakingNative - 1); end(ok); };
  const guess = (i: number) => { if (over || told) return; if (i >= words.length) { if (!s || !best) fin(true); return; } onWord(words[i].at); timer = window.setTimeout(() => guess(i + 1), words[i].ms); };
  speakingNative++;
  if (!best) load(); if (!s || !best) { guess(0); return { done, stop: () => fin(false) }; }
  s.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = best; u.rate = rate; u.pitch = style.pitch ?? 1.08; native = fin;
  u.onstart = () => guess(0); u.onboundary = (e) => { if (e.name && e.name !== 'word') return; told = true; clearTimeout(timer); if (!over) onWord(e.charIndex); }; u.onend = () => fin(true); u.onerror = () => fin(false);
  setTimeout(() => fin(true), 4000 + text.length * 120); s.speak(u);
  return { done, stop: () => { fin(false); s.cancel(); } };
}

export const stopVoice = () => { for (const l of [...live]) finish(l, false, 0.06); window.speechSynthesis?.cancel(); };
