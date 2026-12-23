// The voice itself: sounds in, speech out (Kokoro, an open voice model, 82 million numbers). Used by the
// worker in the game (worker.ts) and by the tool that says the reading words in advance (tools/voice).
import { pieces, toNumbers, isSign, type Piece } from './text';

export const RATE = 24000;
const FRAME = 600; // one step of the model is 600 samples
/** the voices in public/voice/voices.bin, in this order: 510 rows (one per length of text) of 256 half-size numbers each */
export const VOICES = ['af_heart', 'af_bella', 'af_nicole', 'af_aoede', 'af_kore', 'af_sarah', 'af_nova', 'af_sky', 'af_jessica', 'am_fenrir', 'am_michael', 'am_puck', 'am_echo', 'am_eric', 'am_onyx', 'am_santa', 'bf_emma', 'bf_isabella', 'bm_george', 'bm_fable', 'bm_lewis'] as const;
export type VoiceName = (typeof VOICES)[number];
/** several voices stirred together make a new one: 'af_bella:2+am_puck:1' */
export type Mix = string;

const SHORT = 13, LEAD = 'jˈɛs. ', LEAD_LOUD = 'jˈɛs! ';
const half = (h: number) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
export type Run = (tokens: BigInt64Array, style: Float32Array, speed: number) => Promise<{ audio: Float32Array; durations: ArrayLike<number> }>;
export interface Said { pcm: Float32Array; /** [place in the text, seconds] for each word */ words: [number, number][]; gap: number }

export class Speech {
  private rows: Uint16Array;
  constructor(private run: Run, voices: ArrayBuffer) { this.rows = new Uint16Array(voices); }
  private style(mix: Mix, len: number) {
    const s = new Float32Array(256), list = mix.split('+').map((x) => { const [n, w] = x.split(':'); return [VOICES.indexOf(n as VoiceName), Number(w ?? 1)] as const; }), sum = list.reduce((a, x) => a + x[1], 0);
    for (const [v, w] of list) { if (v < 0) throw new Error(`no voice ${mix}`); const o = (v * 510 + Math.min(509, len)) * 256; for (let i = 0; i < 256; i++) s[i] += (half(this.rows[o + i]) * w) / sum; }
    return s;
  }
  /** Alone, a very short word comes out unclear ("the cat" for "cat"). So it is said behind another word, and that one is cut off. */
  async one(q: Piece, mix: Mix, speed: number): Promise<Said> {
    const lead = q.ph.length < SHORT ? (q.ph.includes('!') ? LEAD_LOUD : LEAD) : '', p = lead ? { ...q, ph: lead + q.ph, words: q.words.map((w) => ({ ...w, ph: w.ph + lead.length })) } : q;
    const n = toNumbers(p.ph), t = new BigInt64Array(n.length + 2); n.forEach((x, i) => { t[i + 1] = BigInt(x); });
    let { audio, durations } = await this.run(t, this.style(mix, n.length), speed);
    // when each sound starts, in samples
    const at: number[] = []; let sum = 0; for (let i = 0; i < durations.length; i++) { at.push(sum); sum += durations[i] * FRAME; }
    if (lead) { // cut in the quietest moment of the pause between the two
      const from = at[lead.length - 1], to = Math.min(audio.length, (at[lead.length] + at[lead.length + 1]) / 2), w = 240; let low = Infinity, cut = to; for (let i = from; i + w <= to; i += 60) { let e = 0; for (let k = i; k < i + w; k++) e += audio[k] * audio[k]; if (e < low) { low = e; cut = i + w / 2; } }
      cut = Math.round(cut); audio = audio.slice(cut); for (let i = 0; i < at.length; i++) at[i] -= cut; sum -= cut;
    }
    // cut the silence off both ends, softly
    let peak = 0; for (const x of audio) { const a = Math.abs(x); if (a > peak) peak = a; } const lim = Math.max(0.006, peak * 0.02);
    let a = 0, b = audio.length - 1; while (a < b && Math.abs(audio[a]) < lim * 0.4) a++; while (b > a && Math.abs(audio[b]) < lim) b--;
    a = Math.max(0, a - 700); b = Math.min(audio.length, b + 1900); const pcm = audio.slice(a, b);
    // the same loudness for every voice: measured where it speaks, never over the top
    let e = 0, c = 0; for (const x of pcm) if (Math.abs(x) > lim * 2) { e += x * x; c++; } const g = Math.min(0.13 / Math.max(1e-4, Math.sqrt(e / Math.max(1, c))), 0.93 / Math.max(1e-4, peak)), fade = 240;
    for (let i = 0; i < pcm.length; i++) pcm[i] *= g * Math.min(1, i / fade, (pcm.length - i) / (fade * 3));
    const words = p.words.map((w) => { let k = w.ph; while (k < p.ph.length && isSign(p.ph[k])) k++; return [w.at, Math.max(0, ((at[k + 1] ?? sum) - a) / RATE)] as [number, number]; });
    return { pcm, words, gap: p.gap };
  }
  /** all the pieces of a text, one by one as they get ready */
  async *say(text: string, mix: Mix, speed: number, stop?: () => boolean) { const ps = await pieces(text, !!stop); for (let i = 0; i < ps.length; i++) { if (stop?.()) return; yield { ...(await this.one(ps[i], mix, speed)), last: i === ps.length - 1 }; } }
}
