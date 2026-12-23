// Who speaks how. Every character's voice is a real voice (or a few stirred together), played a little
// slower or faster than it was spoken: that makes the body it comes from bigger or smaller, and it stays a
// natural voice. The child's helper who reads out questions and books is the narrator, never changed.
import type { Mix } from './core';

export interface VoiceStyle {
  /** 0.1 = as deep as a giant, 1 = a grown-up, 2 = tiny */ pitch?: number; /** 1 = normal */ rate?: number;
  /** a voice of its own from `CAST`, or only 'she' / 'he' to pick a woman's or a man's voice of that size */ who?: string;
  /** tells characters with the same pitch apart */ seed?: number;
}
export interface Part { mix: Mix; /** how the voice speaks */ speed: number; /** then played this much faster (smaller) or slower (bigger) */ shift: number; fx?: 'robot' | 'ghost'; loud: number }

type One = { mix: Mix; shift: number; pace?: number; fx?: Part['fx'] };
export const CAST: Record<string, One> = {
  narrator: { mix: 'af_heart', shift: 1 },
  /** the child, when it calls something out */ kid: { mix: 'af_bella:1+am_puck:1', shift: 1.3 },
  boo: { mix: 'af_heart:3+af_nicole:2', shift: 1.14, fx: 'ghost' }, pet: { mix: 'af_jessica:1+am_puck:1', shift: 1.42 },
  granny: { mix: 'bf_emma:3+af_kore:1', shift: 0.95, pace: 0.93 }, queen: { mix: 'bf_isabella', shift: 0.98 }, fairy: { mix: 'af_nicole:1+af_heart:2', shift: 1.18, pace: 0.95 },
  king: { mix: 'bm_george:2+bm_lewis:1', shift: 0.84, pace: 0.95 }, giant: { mix: 'am_onyx:2+am_fenrir:1', shift: 0.74, pace: 0.93 }, rex: { mix: 'am_fenrir:2+am_onyx:1', shift: 0.72, pace: 0.97 }, grumbo: { mix: 'am_fenrir:2+am_puck:1', shift: 0.84 }, oldman: { mix: 'bm_fable:1+bm_lewis:1', shift: 0.9, pace: 0.92 }, santa: { mix: 'am_santa', shift: 0.9, pace: 0.95 },
  /** Dumpling, one year old and as tall as a house */ baby: { mix: 'af_jessica:2+af_bella:1', shift: 1.1, pace: 0.82 },
  /** the weather children, and the thundercloud: huge, and when he has calmed down */
  sol: { mix: 'am_puck', shift: 1.2 }, drip: { mix: 'am_fenrir:1+am_puck:1', shift: 1.33, pace: 0.92 }, flurry: { mix: 'af_bella', shift: 1.22, pace: 1.03 }, whoosh: { mix: 'af_aoede:1+am_puck:1', shift: 1.27, pace: 1.12 }, rumble: { mix: 'am_onyx:2+am_fenrir:1', shift: 0.68, pace: 0.94 }, rumblet: { mix: 'am_puck:1+af_jessica:1', shift: 1.45 },
  /** Gurgle, who lives in the drain of the sea */ gurgle: { mix: 'bm_lewis:1+am_fenrir:1', shift: 0.86, pace: 0.9 },
  /** the ghosts of mission 10: Madam Moan who teaches them, her pupils, and the smallest one */
  moan: { mix: 'bf_isabella:2+bf_emma:1', shift: 0.88, pace: 0.88, fx: 'ghost' }, eek: { mix: 'af_jessica:1+am_puck:1', shift: 1.48, pace: 1.06, fx: 'ghost' }, woo: { mix: 'af_aoede:2+af_heart:1', shift: 1.02, pace: 0.9, fx: 'ghost' }, moo: { mix: 'am_fenrir:1+am_puck:1', shift: 0.96, pace: 0.9, fx: 'ghost' }, mote: { mix: 'af_heart:1+af_jessica:1', shift: 1.36, pace: 0.9 },
  /** mission 12: a page with nothing on it, and the three first colours */ blank: { mix: 'af_nicole:3+am_puck:1', shift: 1.02, pace: 0.86 }, red: { mix: 'am_fenrir:2+am_puck:1', shift: 1.5, pace: 1.18 }, yellow: { mix: 'af_bella:2+af_jessica:1', shift: 1.62, pace: 1.1 }, blue: { mix: 'af_nicole:1+am_puck:1', shift: 1.42, pace: 0.84 },
  /** mission 11: a robot copy of the child, and the shy copy machine */ two: { mix: 'af_bella:1+am_puck:1', shift: 1.3, fx: 'robot' }, coppy: { mix: 'af_nicole:1+am_puck:1', shift: 1.2, pace: 0.92, fx: 'robot' },
  captain: { mix: 'am_michael', shift: 0.98 }, sporty: { mix: 'am_puck:2+am_eric:1', shift: 1.02, pace: 1.06 }, robot: { mix: 'am_echo:1+af_kore:1', shift: 1.08, fx: 'robot' }, bigbot: { mix: 'am_onyx', shift: 0.8, fx: 'robot', pace: 0.95 },
};
type Row = [Mix, number, 'she' | 'he'];
/** the other monsters: a few voices for every size of body, the size on the left is the highest `pitch` it is for */
const SIZES: [number, Row[]][] = [
  [0.4, [['am_onyx', 0.8, 'he'], ['bm_lewis:2+am_onyx:1', 0.8, 'he'], ['am_fenrir:1+am_onyx:1', 0.77, 'he'], ['af_kore:2+bf_emma:1', 0.76, 'she'], ['bm_george', 0.76, 'he']]],
  [0.72, [['am_onyx:1+am_michael:1', 0.9, 'he'], ['am_fenrir', 0.88, 'he'], ['bm_lewis', 0.92, 'he'], ['af_kore', 0.86, 'she'], ['bm_george:2+bm_fable:1', 0.89, 'he'], ['af_nova:1+af_kore:1', 0.84, 'she'], ['am_echo:2+am_puck:1', 0.9, 'he']]],
  [1.06, [['am_puck', 1, 'he'], ['am_michael', 1.01, 'he'], ['af_bella', 0.95, 'she'], ['am_fenrir:1+am_puck:1', 1, 'he'], ['bf_emma', 0.97, 'she'], ['bm_fable', 1.02, 'he'], ['af_nova:1+af_bella:1', 0.97, 'she'], ['bm_george', 1, 'he'], ['af_kore', 1, 'she']]],
  [1.36, [['af_bella', 1.05, 'she'], ['am_puck', 1.15, 'he'], ['af_heart:1+af_jessica:1', 1.05, 'she'], ['am_fenrir', 1.14, 'he'], ['af_sarah', 1.06, 'she'], ['am_michael:1+am_eric:1', 1.14, 'he'], ['bf_isabella', 1.05, 'she'], ['af_aoede', 1.08, 'she'], ['bm_fable:1+am_puck:1', 1.17, 'he'], ['af_sky:1+af_bella:1', 1.1, 'she']]],
  [1.72, [['am_puck', 1.28, 'he'], ['af_bella', 1.17, 'she'], ['am_fenrir:2+am_puck:1', 1.26, 'he'], ['af_aoede', 1.19, 'she'], ['af_jessica:2+af_heart:1', 1.15, 'she'], ['am_michael', 1.28, 'he'], ['bf_emma', 1.19, 'she'], ['af_sarah', 1.17, 'she'], ['bm_george:1+am_puck:1', 1.27, 'he'], ['am_eric:1+am_puck:1', 1.22, 'he']]],
  [9, [['am_puck', 1.42, 'he'], ['af_heart', 1.3, 'she'], ['af_jessica', 1.26, 'she'], ['bm_fable:1+am_puck:1', 1.42, 'he'], ['af_aoede:1+af_bella:1', 1.32, 'she'], ['am_fenrir:1+am_michael:1', 1.4, 'he'], ['bf_isabella', 1.28, 'she']]],
];
const mix01 = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const near = (x: number, by: number) => Math.round(x / by) * by, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function castOf(s: VoiceStyle = {}): Part {
  const own = s.who ? CAST[s.who] : undefined, rate = s.rate ?? 0.95, two = (x: number) => Number(x.toFixed(2));
  // no character: the narrator, at just the speed that was asked for
  if (!own && s.who == null && s.seed == null && (s.pitch == null || (s.pitch === 1.1 && rate <= 0.85)) || s.who === 'narrator') return { mix: CAST.narrator.mix, speed: two(near(clamp(s.rate ?? 0.9, 0.7, 1.1), 0.05)), shift: 1, loud: 1 };
  const pace = clamp(1 + (rate - 1) * 0.5, 0.82, 1.14); let mix: Mix, shift: number, fx: Part['fx'], slow = 1;
  if (own) ({ mix, shift, fx } = own), (slow = own.pace ?? 1);
  else {
    const p = s.pitch ?? 1.1, rows = SIZES.find((x) => p <= x[0])![1], some = s.who ? rows.filter((r) => r[2] === s.who) : rows, n = s.seed != null ? s.seed + 0.37 : p * 31 + rate * 17, r = some[Math.floor(mix01(n) * some.length)];
    mix = r[0]; shift = r[1] * (1 + (mix01(n + 5.3) - 0.5) * 0.07);
  }
  return { mix, speed: two(near(clamp((pace * slow) / shift, 0.66, 1.4), 0.02)), shift, fx, loud: shift < 0.85 ? 1.1 : shift > 1.25 ? 0.88 : 1 };
}

/** A monster's own voice: low for big ones, squeaky for small ones, and always the same one for the same monster. */
export function monsterVoice(seed: number, size: number): VoiceStyle {
  if (seed === 71) return { who: 'kid', pitch: 1.6, rate: 1 }; // 71 is what the child itself says, everywhere
  const f = Math.abs((Math.sin(seed * 12.9898) * 43758.5453) % 1); // -> 0..1
  return { pitch: clamp(1.45 - (size - 1) * 1.5 + (f - 0.5) * 0.5, 0.2, 2), rate: 0.97 + f * 0.12, seed };
}
