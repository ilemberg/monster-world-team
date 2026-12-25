// Makes every sound effect of the game out of sums (no recordings, nothing borrowed) and packs them into
// one file: public/sfx/sounds.ogg (Opus) and sounds.json ({ name: [start, length, loop 0|1] }, in seconds).
//   node tools/sound/make.mjs            needs ffmpeg
//   node tools/sound/make.mjs /tmp/out   also writes every sound as its own .wav, to listen to
// `one('name', secs, level, makers...)` = a sound with one or more versions (the game picks another one
// each time), `loop('name', secs, level, maker)` = goes round without a seam. `level` = how loud (dB RMS of
// its loudest tenth of a second), so everything fits together before the game mixes it (src/audio/sfx.ts).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SR = 48000, TAU = Math.PI * 2, GAP = 0.12, WRAP = 0.1;
const list = [];
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------- tools ----------
const buf = (secs) => new Float32Array(Math.ceil(secs * SR));
/** a sound worked out sample by sample: f(t, i) */
const gen = (secs, f) => { const b = buf(secs); for (let i = 0; i < b.length; i++) b[i] = f(i / SR, i); return b; };
/** put `src` into `dst` at second `at` */
const mix = (dst, src, at = 0, k = 1) => { const o = Math.round(at * SR); for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * k; return dst; };
/** the same, but what runs over the end comes in again at the start (for loops) */
const mixRound = (dst, src, at = 0, k = 1) => { const o = Math.round(at * SR); for (let i = 0; i < src.length; i++) dst[(o + i) % dst.length] += src[i] * k; return dst; };
const white = (secs) => gen(secs, () => rnd() * 2 - 1);
const pink = (secs) => { let a = 0, b = 0, c = 0; return gen(secs, () => { const w = rnd() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; return (a + b + c + w * 0.1848) * 0.3; }); };
/** attack, then fades to nothing: `d` = the time in which it falls to a third */
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
/** a filter whose pitch may move: kind 'lp' | 'bp' | 'hp', f and q numbers or functions of the time */
function filt(src, kind, f, q = 0.7) {
  const out = new Float32Array(src.length); let a = 0, b = 0;
  const ff = typeof f === 'function' ? f : null, qf = typeof q === 'function' ? q : null; let g = Math.tan(Math.PI * clamp(ff ? 0 : f, 10, SR * 0.45) / SR), k = 1 / (qf ? 1 : q);
  for (let i = 0; i < src.length; i++) {
    if (ff && !(i & 7)) g = Math.tan(Math.PI * clamp(ff(i / SR), 10, SR * 0.45) / SR); if (qf && !(i & 7)) k = 1 / qf(i / SR);
    const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, v3 = src[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    out[i] = kind === 'lp' ? v2 : kind === 'bp' ? v1 * k : src[i] - k * v1 - v2;
  }
  return out;
}
const times = (b, f) => { for (let i = 0; i < b.length; i++) b[i] *= f(i / SR); return b; };
const soft = (b, k = 1) => { for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k); return b; };
const add = (...bs) => { const n = Math.max(...bs.map((b) => b.length)), o = new Float32Array(n); for (const b of bs) mix(o, b); return o; };
/** a tone whose pitch moves: hz(t), amp(t), parts = [[times the pitch, loudness], ...] */
function tone(secs, hz, amp, parts = [[1, 1]]) { let ph = 0; const f = typeof hz === 'function' ? hz : () => hz; return gen(secs, (t) => { ph += f(t) / SR; let s = 0; for (const [m, k] of parts) s += Math.sin(TAU * ph * m) * k; return s * amp(t); }); }
/** a buzzing saw without the harsh top (up to `n` overtones) */
const sawParts = (n, fall = 1) => Array.from({ length: n }, (_, i) => [i + 1, 1 / (i + 1) ** fall]);
/** something that rings when it is hit: [[hz, loudness, how long], ...] */
const ring = (secs, modes, a = 0.001) => gen(secs, (t) => { let s = 0; for (const [f, k, d] of modes) s += Math.sin(TAU * f * t) * k * Math.exp(-t / d); return s * Math.min(1, t / a); });
const noiseHit = (secs, f, q, a, d, kind = 'bp') => times(filt(white(secs), kind, f, q), (t) => env(t, a, d));
/** a little bell: a soft, warm chime */
const bell = (hz, d = 0.5, secs = d * 3) => ring(secs, [[hz, 1, d], [hz * 2.0, 0.35, d * 0.6], [hz * 3.01, 0.16, d * 0.35], [hz * 5.4, 0.05, d * 0.12]], 0.002);
/** a marimba: rounder than the bell */
const wood = (hz, d = 0.22) => ring(d * 5, [[hz, 1, d], [hz * 3.93, 0.22, d * 0.28], [hz * 9.2, 0.06, d * 0.1]], 0.002);
/** one bubble: a drop's little singing note that slides up */
const drop = (hz, d, up = 2.2) => tone(d * 5, (t) => hz * (1 + up * t / d * 0.25), (t) => env(t, 0.002, d));
/** a small room around the sound */
function room(b, secs = 0.7, wet = 0.25, bright = 3500) {
  const out = new Float32Array(b.length + Math.ceil(secs * SR)); mix(out, b);
  const taps = 46; let tail = new Float32Array(out.length); for (let i = 0; i < taps; i++) { const t = 0.011 + (i / taps) ** 1.4 * secs * 0.8 + rnd() * 0.006; mix(tail, b, t, (rnd() < 0.5 ? -1 : 1) * Math.exp(-t / (secs * 0.32)) * 0.5); }
  tail = filt(tail, 'lp', bright); return mix(out, tail, 0, wet * 1.6);
}
const N = (n) => 440 * 2 ** ((n - 69) / 12); // a note by its number: 60 = middle C

const fadeEnds = (b, a = 0.001, z = 0.012) => { const A = Math.round(a * SR), Z = Math.round(z * SR); for (let i = 0; i < A && i < b.length; i++) b[i] *= i / A; for (let i = 0; i < Z && i < b.length; i++) b[b.length - 1 - i] *= i / Z; return b; };
/** loudest tenth of a second, in dB */
function loud(b) { const w = Math.round(SR * 0.1), n = Math.min(w, b.length); let s = 0, m = 0; for (let i = 0; i < b.length; i++) { s += b[i] * b[i]; if (i >= n) s -= b[i - n] * b[i - n]; if (i >= n - 1 && s > m) m = s; } return 10 * Math.log10(m / w + 1e-12); }
function level(b, db) {
  const k = 10 ** ((db - loud(b)) / 20); let top = 0; for (let i = 0; i < b.length; i++) { b[i] *= k; top = Math.max(top, Math.abs(b[i])); }
  if (top > 0.9) for (let i = 0; i < b.length; i++) { const x = Math.abs(b[i]); if (x > 0.6) b[i] = Math.sign(b[i]) * (0.6 + 0.35 * Math.tanh((x - 0.6) / 0.35)); } // round the tops off, never clip
  return b;
}
/** cut off the end that nobody can hear any more */
function trim(b) { let top = 0; for (const x of b) top = Math.max(top, Math.abs(x)); let n = b.length; while (n > 480 && Math.abs(b[n - 1]) < top * 0.0025) n--; return b.slice(0, Math.min(b.length, n + 480)); }
function one(name, db, ...makers) { makers.forEach((f, i) => list.push({ name: makers.length > 1 ? `${name}.${i}` : name, b: fadeEnds(level(trim(filt(f(), 'hp', 38)), db)), loop: false })); }
/** A loop: the maker gives `secs` + 0.5 s; the extra half second is laid over the start, so it goes round without a seam. */
function loop(name, db, secs, f) {
  const x = 0.5, src = filt(f(secs + x), 'hp', 30), n = Math.round(secs * SR), m = Math.round(x * SR), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = i / m; b[i] = i < m ? src[i] * Math.sqrt(u) + src[n + i] * Math.sqrt(1 - u) : src[i]; }
  list.push({ name, b: level(b, db), loop: true });
}
/** A loop that is periodic by itself already (tones whose pitch fits, things put in with mixRound). */
const whole = (name, db, b) => list.push({ name, b: level(roundFilt(b, 'hp', 30), db), loop: true });
/** a filter starts from nothing: run periodic things twice and keep the second round, so the seam stays clean */
function roundFilt(b, ...a) { const d = new Float32Array(b.length * 2); d.set(b); d.set(b, b.length); return filt(d, ...a).slice(b.length); }
const again = (n, f) => Array.from({ length: n }, (_, i) => () => f(i));

// ================= feet =================
one('step', -30, ...again(5, () => add(noiseHit(0.09, rr(900, 1500), 0.8, 0.002, 0.014), times(filt(white(0.09), 'lp', rr(210, 300)), (t) => env(t, 0.003, 0.02) * 2.4))));
one('grass', -31, ...again(4, () => { const b = buf(0.17); for (let i = 0; i < 9; i++) mix(b, noiseHit(0.05, rr(2200, 5200), 1.2, 0.004, 0.012), rr(0, 0.09), rr(0.3, 1)); return mix(b, noiseHit(0.12, 240, 0.7, 0.004, 0.022, 'lp'), 0, 1.6); }));
one('snow', -29, ...again(4, () => { const b = buf(0.24); for (let i = 0; i < 26; i++) mix(b, noiseHit(0.03, rr(1100, 3400), 2.5, 0.001, 0.005), 0.01 + i * 0.0062 + rr(0, 0.004), Math.sin((i / 26) * Math.PI) * rr(0.4, 1)); return mix(b, noiseHit(0.2, 500, 0.8, 0.02, 0.04, 'lp'), 0, 0.8); }));
one('floor', -30, ...again(4, () => add(ring(0.16, [[rr(150, 190), 1, 0.028], [rr(330, 400), 0.4, 0.018], [rr(700, 900), 0.14, 0.01]]), noiseHit(0.05, 1800, 0.8, 0.001, 0.006))));
one('hoof', -24, ...again(4, (i) => ring(0.16, [[rr(620, 700) * (i % 2 ? 0.8 : 1), 1, 0.024], [rr(1250, 1400) * (i % 2 ? 0.8 : 1), 0.45, 0.014], [230, 0.7, 0.03]])));
one('jump', -26, ...again(3, (i) => add(tone(0.2, (t) => 260 + i * 25 + 1500 * t ** 0.8, (t) => env(t, 0.012, 0.055), [[1, 1], [2, 0.12]]), noiseHit(0.16, (t) => 700 + t * 6000, 1.4, 0.02, 0.04))));
one('land', -22, ...again(3, () => add(tone(0.22, (t) => 62 + 90 * Math.exp(-t / 0.02), (t) => env(t, 0.002, 0.05)), times(filt(pink(0.2), 'lp', 900), (t) => env(t, 0.002, 0.03) * 1.6))));
one('boing', -18, ...again(3, (i) => tone(0.75, (t) => (150 + i * 28) * (1 + 0.75 * clamp(t / 0.5)) * (1 + 0.23 * Math.exp(-t / 0.3) * Math.sin(TAU * 21 * t)), (t) => env(t, 0.004, 0.2), [[1, 1], [2, 0.5], [3, 0.28], [4, 0.1]])));
one('swish', -26, ...again(3, () => noiseHit(0.34, (t) => 500 + 2600 * Math.sin(clamp(t / 0.3) * Math.PI), 1.5, 0.09, 0.07)));
one('thump', -17, ...again(3, () => add(tone(0.4, (t) => 48 + 110 * Math.exp(-t / 0.03), (t) => env(t, 0.002, 0.095)), times(filt(pink(0.3), 'lp', 420), (t) => env(t, 0.002, 0.05) * 1.6))));

// ================= water =================
const splash = (size) => { const L = 0.35 + size * 0.75, b = buf(L + 0.35); mix(b, times(filt(white(L), 'bp', (t) => 900 + 2300 * Math.exp(-t / 0.12), 0.6), (t) => env(t, 0.006 + size * 0.02, 0.06 + size * 0.16))); mix(b, noiseHit(L, 380, 0.7, 0.008, 0.05 + size * 0.09, 'lp'), 0, 0.8 + size * 1.6); for (let i = 0; i < 6 + size * 30; i++) mix(b, drop(rr(500, 2300), rr(0.007, 0.022)), rr(0.02, 0.1 + L * 0.8), rr(0.05, 0.28)); return b; };
one('splash1', -27, ...again(4, () => splash(0.05))); one('splash2', -21, ...again(3, () => splash(0.4))); one('splash3', -15, ...again(3, () => splash(1)));
one('bubble', -27, ...again(4, () => { const b = buf(0.55); let f = rr(280, 520); for (let i = 0; i < 5; i++) mix(b, drop(f *= rr(0.85, 1.3), rr(0.02, 0.045), 3), i * 0.07 + rr(0, 0.03), rr(0.5, 1)); return b; }));
one('drip', -27, ...again(3, () => room(add(drop(rr(900, 1500), 0.03, 1.5), mix(buf(0.4), drop(rr(1600, 2300), 0.014), 0.05, 0.4)), 1.1, 0.6)));
one('mud', -20, ...again(3, () => { const b = buf(0.5); mix(b, times(filt(white(0.4), 'bp', (t) => 300 + 900 * Math.abs(Math.sin(t * 24)), 3), (t) => env(t, 0.01, 0.09))); for (let i = 0; i < 7; i++) mix(b, drop(rr(150, 420), rr(0.02, 0.04), 1.4), rr(0, 0.22), 0.5); return b; }));
one('splat', -17, ...again(3, () => { const b = buf(0.55); mix(b, noiseHit(0.3, 800, 0.7, 0.002, 0.04, 'lp'), 0, 2); mix(b, times(filt(white(0.45), 'bp', (t) => 1700 * Math.exp(-t / 0.13) + 350, 2.2), (t) => env(t, 0.004, 0.08) * (0.65 + 0.35 * Math.sin(t * 170)))); for (let i = 0; i < 5; i++) mix(b, drop(rr(220, 700), 0.025), 0.08 + rr(0, 0.22), 0.3); return b; }));

// ================= good and bad news =================
const ping = (notes, gap, d, make = bell) => { const b = buf(notes.length * gap + d * 3.2); notes.forEach((n, i) => mix(b, make(N(n), d), i * gap, 0.8 + 0.2 * (i / notes.length))); return b; };
one('coin', -21, () => { const b = buf(0.5); mix(b, bell(N(95), 0.05), 0, 0.8); mix(b, bell(N(100), 0.13), 0.065); return b; });
one('till', -19, () => { const b = buf(1.1); mix(b, noiseHit(0.08, 2400, 1.5, 0.001, 0.012)); mix(b, noiseHit(0.1, 1500, 1.2, 0.001, 0.02), 0.09); mix(b, bell(N(88), 0.24), 0.17); mix(b, bell(N(93), 0.24), 0.2, 0.7); for (let i = 0; i < 7; i++) mix(b, bell(rr(3200, 5200), 0.03), 0.3 + i * 0.045 + rr(0, 0.02), 0.22); return b; });
one('right', -19, () => room(ping([72, 76, 79, 84], 0.075, 0.24), 0.5, 0.15));
one('wrong', -24, () => ping([64, 60], 0.16, 0.12, wood));
one('find', -19, () => room(ping([79, 83, 86, 91, 95], 0.07, 0.3), 0.8, 0.25));
const brass = (n, d, k = 1) => { const f = N(n); return filt(tone(d + 0.18, (t) => f * (1 + 0.004 * Math.sin(TAU * 5.5 * t)), (t) => k * Math.min(1, t / 0.025) * (t < d ? 1 - 0.25 * t / d : 0.75 * Math.exp(-(t - d) / 0.05)), sawParts(9, 1.15)), 'lp', (t) => 900 + 2600 * Math.min(1, t / 0.05) * Math.exp(-t / 0.8), 0.8); };
one('win', -16, () => { const b = buf(2.3); [[60, 0, 0.13], [64, 0.15, 0.13], [67, 0.3, 0.13], [72, 0.45, 0.28], [69, 0.78, 0.12], [72, 0.93, 0.75]].forEach(([n, at, d]) => { mix(b, brass(n, d), at); mix(b, brass(n + 4 - (n === 69 ? 0 : 0), d, 0.5), at); mix(b, brass(n - 12, d, 0.6), at); }); for (let i = 0; i < 9; i++) mix(b, bell(N([84, 88, 91, 96][i % 4]), 0.25), 0.95 + i * 0.07, 0.35); return room(b, 0.9, 0.22); });
one('level', -16, () => { const b = buf(2.6); [[67, 0], [67, 0.13], [67, 0.26], [72, 0.39], [76, 0.62], [79, 0.85]].forEach(([n, at], i) => { const d = i === 5 ? 1.0 : i > 2 ? 0.2 : 0.09; for (const [o, k] of [[0, 1], [-5, 0.5], [-12, 0.6]]) mix(b, brass(n + o, d, k), at); }); for (let i = 0; i < 14; i++) mix(b, bell(N(84 + [0, 4, 7, 12][i % 4] + (i > 7 ? 12 : 0)), 0.22), 0.9 + i * 0.055, 0.3); return room(b, 1, 0.25); });
one('beep', -22, () => tone(0.2, N(69), (t) => env(t, 0.004, 0.06), [[1, 1], [2, 0.3], [3, 0.12]])); one('go', -19, () => tone(0.75, N(81), (t) => env(t, 0.004, 0.22), [[1, 1], [2, 0.3], [3, 0.12]]));

// ================= magic =================
const PENTA = [84, 86, 88, 91, 93, 96, 98, 100, 103];
one('sparkle', -27, ...again(4, () => { const b = buf(0.9); let i0 = (rnd() * 3) | 0; for (let i = 0; i < 6; i++) mix(b, bell(N(PENTA[(i0 + i) % 9]) * rr(0.998, 1.002), rr(0.08, 0.2)), i * 0.045 + rr(0, 0.02), rr(0.4, 1)); return b; }));
one('shimmer', -25, () => { const b = buf(2.6); for (let i = 0; i < 34; i++) mix(b, bell(N(PENTA[(rnd() * 9) | 0] + (rnd() < 0.4 ? 12 : 0)), rr(0.1, 0.3)), (i / 34) * 1.9 + rr(0, 0.05), rr(0.2, 0.8) * (1 - i / 60)); return room(b, 0.8, 0.25); });
one('harp', -20, () => { const b = buf(2.6); [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96].forEach((n, i) => mix(b, ring(1.5, [[N(n), 1, 0.4], [N(n) * 2, 0.4, 0.22], [N(n) * 3, 0.2, 0.12], [N(n) * 4, 0.08, 0.07]], 0.002), i * 0.06, 0.7)); return room(b, 0.9, 0.25); });
one('zap', -20, ...again(2, () => { const b = tone(0.55, (t) => 1700 * Math.exp(-t / 0.16) + 260 + 130 * Math.sin(t * 190), (t) => env(t, 0.004, 0.14), sawParts(6, 1.2)); return add(b, times(filt(white(0.4), 'bp', 5200, 2), (t) => env(t, 0.003, 0.08) * 0.4)); }));
one('hop', -19, () => add(tone(0.9, (t) => 240 + 1300 * (t / 0.7) ** 2 + 60 * Math.sin(TAU * 13 * t), (t) => Math.min(1, t / 0.03) * (t < 0.6 ? 1 : Math.exp(-(t - 0.6) / 0.05)), [[1, 1], [2, 0.3], [3, 0.12]]), mix(buf(1.4), bell(N(96), 0.2), 0.64)));
one('gone', -23, () => noiseHit(0.5, (t) => 400 + 2800 * t, 2, 0.05, 0.12));

// ================= bangs, pops and rude noises =================
one('pop', -17, ...again(3, () => add(noiseHit(0.09, rr(1300, 1900), 0.7, 0.0008, 0.012), tone(0.14, (t) => 160 + 620 * Math.exp(-t / 0.014), (t) => env(t, 0.001, 0.025) * 1.2))));
one('whistle', -30, ...again(2, () => add(tone(1.4, (t) => 900 + 1500 * (t / 1.35) + 25 * Math.sin(TAU * 17 * t), (t) => Math.min(1, t / 0.15) * (1 - clamp((t - 1) / 0.4)) * 0.5), times(filt(white(1.4), 'bp', 3000, 0.8), (t) => 0.7 * Math.min(1, t / 0.1) * (1 - t / 1.4)))));
one('boom', -14, ...again(3, () => { const b = buf(2.4); mix(b, tone(1.2, (t) => 38 + 70 * Math.exp(-t / 0.06), (t) => env(t, 0.003, 0.22)), 0, 1.3); mix(b, times(filt(pink(1.8), 'lp', (t) => 200 + 2400 * Math.exp(-t / 0.12)), (t) => env(t, 0.003, 0.32)), 0, 1.6); for (let i = 0; i < 60; i++) mix(b, noiseHit(0.03, rr(2500, 6000), 1.5, 0.0005, 0.004), 0.3 + rnd() ** 1.5 * 1.7, rr(0.05, 0.3) * 0.6); return b; }));
one('thunder', -14, ...again(2, () => { const L = 4.2, b = buf(L), r = pink(L), knock = Array.from({ length: 9 }, () => [rnd() ** 1.3 * 2.6, rr(0.3, 1), rr(0.12, 0.5)]); knock[0] = [0.02, 1.2, 0.18]; mix(b, times(filt(r, 'lp', (t) => 110 + 900 * Math.exp(-t / 0.5), 0.6), (t) => { let e = 0.12 * Math.exp(-t / 1.5); for (const [a, k, d] of knock) if (t > a) e += k * Math.min(1, (t - a) / 0.02) * Math.exp(-(t - a) / d) * Math.exp(-a * 0.5); return e * Math.min(1, (L - t) / 0.8); })); return b; }));
one('toot', -17, ...again(6, (i) => { const L = [0.35, 0.6, 0.85, 0.45, 1.1, 0.28][i], f0 = [105, 88, 74, 140, 66, 170][i], wob = rr(5, 11); let ph = 0; const b = gen(L + 0.05, (t) => { const u = t / L, f = f0 * (1 + 0.3 * Math.sin(u * Math.PI) - 0.25 * u + 0.07 * Math.sin(TAU * wob * t)) * (1 + (rnd() - 0.5) * 0.5); ph = (ph + f / SR) % 1; const flap = ph < 0.32 ? Math.sin(ph / 0.32 * Math.PI) ** 1.5 : -0.12; return u < 1 ? flap * Math.min(1, t / 0.012) * Math.min(1, (1 - u) / 0.12) * (0.75 + 0.25 * Math.sin(TAU * 23 * t + i)) : 0; }); return add(filt(b, 'bp', (t) => 420 + 260 * Math.sin((t / L) * Math.PI), 0.9), filt(b, 'lp', 260).map((x) => x * 0.8), times(filt(white(L), 'bp', 900, 0.8), (t) => 0.06 * Math.min(1, t / 0.02) * (1 - t / L))); }));
one('crash', -15, ...again(3, () => { const b = buf(0.9); mix(b, add(tone(0.4, (t) => 55 + 90 * Math.exp(-t / 0.03), (t) => env(t, 0.002, 0.08) * 1.2), noiseHit(0.4, 1100, 0.6, 0.001, 0.05))); mix(b, ring(0.8, Array.from({ length: 7 }, () => [rr(380, 2700), rr(0.1, 0.4), rr(0.04, 0.16)]))); return b; }));
one('puff', -21, ...again(3, () => add(noiseHit(0.22, 1100, 0.6, 0.002, 0.03), noiseHit(0.25, 300, 0.7, 0.003, 0.04, 'lp'))));
one('cheer', -20, () => { // forty small monsters shouting yay: voices with moving mouths, each a bit different
  const L = 2.6, b = buf(L); for (let v = 0; v < 26; v++) { const f = rr(190, 520), at = rr(0, 0.25), d = rr(1.2, 2.1), vib = rr(4, 7); const s = tone(d, (t) => f * (1 + 0.22 * Math.sin(clamp(t / d) * Math.PI) + 0.018 * Math.sin(TAU * vib * t)), (t) => Math.min(1, t / 0.08) * Math.min(1, (d - t) / 0.5), sawParts(12, 0.9)); const u = rr(0.85, 1.25); mix(b, add(filt(s, 'bp', (t) => (400 + 500 * clamp(t / 0.3)) * u, 5), filt(s, 'bp', (t) => (2100 - 700 * clamp(t / 0.3)) * u, 7).map((x) => x * 0.7)), at, rr(0.4, 1)); }
  return mix(b, times(filt(white(L), 'bp', 1500, 0.5), (t) => 0.5 * Math.min(1, t / 0.2) * (1 - t / L)), 0, 1); });

// ================= things you use =================
one('click', -27, () => add(wood(N(84), 0.018), noiseHit(0.03, 3000, 1, 0.0005, 0.004).map((x) => x * 0.4)));
one('tap', -27, () => add(wood(N(76), 0.03), mix(buf(0.2), wood(N(81), 0.03), 0.045)));
one('open', -25, () => add(ping([72, 79], 0.055, 0.07, wood), noiseHit(0.22, (t) => 600 + 5000 * t, 1.5, 0.05, 0.05).map((x) => x * 0.5)));
one('close', -26, () => add(ping([79, 72], 0.055, 0.06, wood), noiseHit(0.2, (t) => 1700 - 5000 * t, 1.5, 0.03, 0.04).map((x) => x * 0.5)));
one('doorOpen', -21, () => { const b = buf(0.7); mix(b, ring(0.12, [[900, 0.6, 0.012], [310, 1, 0.02]])); let ph = 0; mix(b, filt(gen(0.42, (t) => { ph = (ph + (95 + 190 * t + 40 * Math.sin(t * 19)) / SR) % 1; return (ph < 0.08 ? 1 : 0) * Math.sin(t / 0.42 * Math.PI); }), 'bp', 900, 3), 0.08, 1.1); return b; });
one('doorClose', -19, () => { const b = buf(0.45); mix(b, tone(0.3, (t) => 70 + 80 * Math.exp(-t / 0.02), (t) => env(t, 0.002, 0.05))); mix(b, noiseHit(0.2, 700, 0.7, 0.001, 0.025), 0, 1.1); mix(b, ring(0.1, [[1300, 0.4, 0.01]]), 0.05); return b; });
one('ding', -20, () => room(ping([84, 79], 0.32, 0.5), 0.6, 0.2));
one('honk', -15, () => { const f = [349, 440]; return filt(gen(0.55, (t) => f.reduce((s, h) => { for (let k = 1; k < 9; k++) s += Math.sin(TAU * h * k * t) / k ** 0.8; return s; }, 0) * Math.min(1, t / 0.015) * Math.min(1, (0.55 - t) / 0.04)), 'bp', 1000, 0.5); });
one('bighonk', -14, () => filt(gen(1.0, (t) => [147, 185, 220].reduce((s, h) => { for (let k = 1; k < 13; k++) s += Math.sin(TAU * h * k * t) / k ** 0.75; return s; }, 0) * Math.min(1, t / 0.05) * Math.min(1, (1 - t) / 0.12)), 'bp', 650, 0.5));
one('flap', -23, ...again(3, () => add(noiseHit(0.36, (t) => 260 + 500 * Math.sin(clamp(t / 0.3) * Math.PI), 0.8, 0.09, 0.07), tone(0.3, (t) => 90 - 80 * t, (t) => env(t, 0.06, 0.05) * 0.5))));
one('chute', -17, () => add(noiseHit(0.7, (t) => 300 + 1500 * Math.exp(-t / 0.1), 0.6, 0.02, 0.13), tone(0.4, (t) => 60 + 60 * Math.exp(-t / 0.05), (t) => env(t, 0.01, 0.09))));
one('ball', -20, ...again(3, () => add(tone(0.25, (t) => 105 + 60 * Math.exp(-t / 0.012), (t) => env(t, 0.001, 0.035)), ring(0.2, [[rr(480, 540), 0.25, 0.03], [rr(960, 1080), 0.1, 0.015]]))));
one('net', -23, () => { const b = buf(0.4); for (let i = 0; i < 18; i++) mix(b, noiseHit(0.05, rr(2500, 5500), 1.4, 0.004, 0.012), i * 0.011 + rr(0, 0.01), Math.sin(i / 18 * Math.PI)); return b; });
one('cast', -23, () => add(noiseHit(0.4, (t) => 900 + 4000 * Math.exp(-((t - 0.1) ** 2) / 0.003), 2, 0.08, 0.05), mix(buf(0.8), (() => { const b = buf(0.6); for (let i = 0; i < 22; i++) mix(b, ring(0.02, [[2600, 1, 0.002]]), 0.01 + (i / 22) ** 1.4 * 0.5, 0.5); return b; })(), 0.15)));
one('bite', -17, () => { const b = buf(0.7); mix(b, drop(330, 0.05, 2)); mix(b, splash(0.2), 0.02, 0.6); mix(b, bell(N(88), 0.08), 0.12, 0.6); mix(b, bell(N(88), 0.08), 0.24, 0.6); return b; });

// ================= animals and weather of the world around =================
const tweet = (f, bits) => { const b = buf(bits.reduce((s, q) => s + q[2] + q[3], 0.1)); let at = 0; for (const [a, z, d, gap] of bits) { mix(b, tone(d, (t) => f * (a + (z - a) * (t / d)) * (1 + 0.02 * Math.sin(TAU * 45 * t)), (t) => Math.sin(clamp(t / d) * Math.PI) ** 0.7, [[1, 1], [2, 0.12]]), at); at += d + gap; } return room(b, 0.8, 0.2, 6000); };
one('bird', -30, () => tweet(3100, [[1, 1.3, 0.07, 0.05], [1.3, 1, 0.07, 0.05], [1, 1.35, 0.09, 0.02]]), () => tweet(2500, [[1.2, 0.9, 0.16, 0.07], [1.2, 0.9, 0.16, 0.07], [1.35, 0.8, 0.22, 0]]), () => tweet(3900, Array.from({ length: 9 }, (_, i) => [1, 1.18 - i * 0.02, 0.035, 0.028])), () => tweet(2100, [[1, 1.02, 0.2, 0.06], [0.8, 0.79, 0.28, 0]]), () => tweet(4300, [[1.1, 0.8, 0.05, 0.09], [1.1, 0.8, 0.05, 0.09], [1.1, 0.8, 0.05, 0.02], [0.9, 1.2, 0.12, 0]]));
one('gull', -28, ...again(2, (i) => { const b = buf(1.5); for (let k = 0; k < 3 + i; k++) mix(b, filt(tone(0.27, (t) => 1150 * (0.75 + 0.55 * Math.sin(clamp(t / 0.27) ** 0.6 * Math.PI)), (t) => Math.sin(clamp(t / 0.27) * Math.PI), sawParts(6, 1)), 'bp', 2300, 1.2), k * 0.33, 1 - k * 0.15); return room(b, 0.8, 0.25); }));
one('owl', -29, () => { const b = buf(2.1), hoo = (d) => tone(d, (t) => 345 - 18 * t / d, (t) => Math.sin(clamp(t / d) * Math.PI) ** 0.8, [[1, 1], [2, 0.08]]); mix(b, hoo(0.3)); mix(b, hoo(0.16), 0.55, 0.8); mix(b, hoo(0.5), 0.78); return room(b, 1.2, 0.35); });
one('chirpNight', -31, ...again(2, (i) => { const b = buf(0.7); for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) mix(b, tone(0.014, 4300 + i * 500, (t) => Math.sin(clamp(t / 0.014) * Math.PI)), k * 0.17 + j * 0.019, 1); return b; }));

// ================= loops =================
/** an engine: `n` puffs of the cylinders in a round, a bit uneven, through a warm box */
const engine = (secs, hz, cyl, rough, top, body) => { const per = Math.round(secs * hz) * cyl, b = buf(secs); for (let i = 0; i < per; i++) { const at = (i + (rnd() - 0.5) * rough * 0.25) / per * secs, k = 1 + ((i % cyl) - cyl / 2) * rough * 0.12 + (rnd() - 0.5) * rough * 0.25; mixRound(b, ring(0.05, [[body, 1, 0.011], [body * 2.3, 0.5, 0.006], [body * 5.1, 0.2, 0.003]], 0.0008), ((at % secs) + secs) % secs, k); } return filt(filt(b, 'lp', top), 'lp', top * 1.4); };
const eng = (secs, hz, cyl, rough, top, body) => { const raw = engine(secs, hz, cyl, rough, 20000, body); return roundFilt(roundFilt(raw, 'lp', top), 'lp', top * 1.4); };
whole('engine', -22, eng(2, 24, 2, 0.5, 900, 95)); whole('motor', -22, eng(2, 46, 1, 0.45, 2300, 190)); whole('boat', -21, eng(2, 15, 2, 0.7, 700, 80)); whole('racer', -20, soft(eng(2, 38, 3, 0.25, 2600, 150), 1.5));
whole('prop', -21, (() => { const L = 2, b = gen(L, (t) => { let s = 0; for (let k = 1; k < 14; k++) s += Math.sin(TAU * 62 * k * t + k * k) / k ** 0.9; return s * (0.75 + 0.25 * Math.sin(TAU * 15.5 * t)); }); return roundFilt(b, 'lp', 1500); })());
whole('whine', -29, gen(2, (t) => Math.sin(TAU * 420 * t + 0.4 * Math.sin(TAU * 6 * t)) + 0.35 * Math.sin(TAU * 840 * t) + 0.18 * Math.sin(TAU * 1265 * t) + 0.3 * Math.sin(TAU * 105 * t)));
whole('hum', -25, gen(3, (t) => (Math.sin(TAU * 110 * t) + 0.6 * Math.sin(TAU * 165 * t + Math.sin(TAU * t)) + 0.35 * Math.sin(TAU * 331 * t) + 0.2 * Math.sin(TAU * 442 * t)) * (0.7 + 0.3 * Math.sin(TAU * 4 * t))));
loop('jet', -21, 4, (s) => add(filt(pink(s), 'bp', 420, 0.5), filt(white(s), 'bp', 2700, 1.2).map((x) => x * 0.16), filt(pink(s), 'lp', 150).map((x) => x * 1.6)));
whole('chopper', -20, (() => { const L = 2, b = buf(L); for (let i = 0; i < 22; i++) mixRound(b, add(noiseHit(0.1, 420, 0.8, 0.012, 0.018), tone(0.09, 72, (t) => env(t, 0.008, 0.02) * 1.4)), i / 11, 1); mix(b, gen(L, (t) => 0.05 * Math.sin(TAU * 780 * t) + 0.03 * Math.sin(TAU * 1330 * t))); return b; })());
loop('fire', -19, 4, (s) => { const wob = pink(s + 0.01), slow = filt(wob, 'lp', 9); return times(add(filt(pink(s), 'lp', 380).map((x) => x * 2.2), filt(white(s), 'bp', 950, 0.6).map((x) => x * 0.4)), (t) => 0.8 + 3 * slow[(t * SR) | 0]); });
loop('wind', -23, 7, (s) => { const n = pink(s); return add(filt(n, 'bp', (t) => 430 + 190 * Math.sin(TAU * t / 3.5) + 90 * Math.sin(TAU * t / 1.75 + 1), 1.4), filt(n, 'lp', 240).map((x) => x * 0.7)); });
loop('rain', -25, 6, (s) => { const b = filt(white(s), 'bp', 3300, 0.4).map((x) => x * 0.42); for (let i = 0; i < s * 85; i++) mix(b, rnd() < 0.7 ? noiseHit(0.02, rr(2500, 7000), 2, 0.0005, 0.002) : drop(rr(1200, 3200), 0.006), rnd() * s, rr(0.1, 0.8)); return b; });
loop('waves', -23, 11, (s) => times(filt(pink(s), 'lp', (t) => 420 + 1500 * Math.max(0, Math.sin(TAU * t / 5.5)) ** 2), (t) => 0.3 + 0.9 * Math.max(0, Math.sin(TAU * t / 5.5 - 0.3)) ** 1.6));
loop('stream', -26, 6, (s) => { const b = filt(pink(s), 'bp', 1200, 0.5).map((x) => x * 0.4); for (let i = 0; i < s * 60; i++) mix(b, drop(rr(380, 1700), rr(0.008, 0.028), 1.8), rnd() * s, rr(0.08, 0.35)); return b; });
loop('crickets', -34, 6, (s) => { const b = buf(s); for (const [f, r, k] of [[4200, 2.6, 0.8], [4750, 3.1, 0.5], [3850, 2.2, 0.6]]) for (let t = rr(0, 0.3); t < s; t += 1 / r) for (let j = 0; j < 5; j++) mix(b, tone(0.012, f, (u) => Math.sin(clamp(u / 0.012) * Math.PI)), t + j * 0.021, k); return room(b, 0.5, 0.3, 7000); });
loop('under', -26, 7, (s) => { const b = filt(pink(s), 'lp', 210).map((x) => x * 1.7); for (let i = 0; i < s * 3; i++) mix(b, drop(rr(170, 460), rr(0.02, 0.05), 2.5), rnd() * s, rr(0.05, 0.2)); return b; });
loop('roll', -26, 3, (s) => { const b = filt(pink(s), 'bp', 620, 0.6); for (let i = 0; i < s * 46; i++) mix(b, noiseHit(0.02, rr(500, 1700), 2, 0.0008, 0.004), rnd() * s, rr(0.1, 0.6)); return add(b, filt(pink(s), 'lp', 170)); });
loop('slide', -26, 4, (s) => { const w = filt(pink(s + 0.01), 'lp', 14); return times(filt(white(s), 'bp', 2100, 0.45), (t) => 0.7 + 3 * w[(t * SR) | 0]); });
loop('grind', -25, 2, (s) => add(filt(white(s), 'bp', 2600, 6), filt(white(s), 'bp', 4100, 9).map((x) => x * 0.8), filt(pink(s), 'bp', 700, 1).map((x) => x * 0.7)));
loop('hose', -23, 4, (s) => add(filt(white(s), 'bp', 2400, 0.5), filt(pink(s), 'bp', 700, 0.6)));
whole('train', -22, (() => { const L = 2.4, b = buf(L); const hit = () => add(ring(0.12, [[210, 1, 0.02], [860, 0.35, 0.012], [1900, 0.12, 0.007]]), noiseHit(0.09, 380, 0.8, 0.001, 0.016, 'lp')); for (let i = 0; i < 4; i++) { mixRound(b, hit(), i * 0.6, 1); mixRound(b, hit(), i * 0.6 + 0.13, 0.75); } const r = filt(pink(L + 0.5), 'lp', 330), n = b.length, m = SR / 2; for (let i = 0; i < n; i++) b[i] += (i < m ? r[i] * Math.sqrt(i / m) + r[n + i] * Math.sqrt(1 - i / m) : r[i]) * 0.55; return b; })());
whole('siren', -22, (() => { let ph = 0; const L = 2; const f = (t) => 620 + 330 * (0.5 - 0.5 * Math.cos(TAU * t / L)); let sum = 0; for (let i = 0; i < L * SR; i++) sum += f(i / SR) / SR; const k = Math.round(sum) / sum; return roundFilt(gen(L, (t) => { ph += f(t) * k / SR; return Math.sin(TAU * ph) + 0.4 * Math.sin(TAU * ph * 2) + 0.25 * Math.sin(TAU * ph * 3); }), 'lp', 2500); })());
whole('reel', -25, (() => { const b = buf(1); for (let i = 0; i < 18; i++) mixRound(b, ring(0.03, [[2300 + (i % 3) * 120, 1, 0.003], [900, 0.6, 0.004]]), i / 18, i % 2 ? 0.8 : 1); return b; })());

// ================= the games on the screen =================
const chip = (secs, hz, d) => tone(secs, hz, (t) => env(t, 0.002, d), [[1, 1], [3, 0.33], [5, 0.2], [7, 0.14]]);
one('blip', -25, () => chip(0.16, (t) => (t < 0.05 ? N(79) : N(84)), 0.05)); one('blop', -28, () => chip(0.1, (t) => 330 + 1500 * t, 0.03)); one('ouch', -21, () => chip(0.5, (t) => 420 * Math.exp(-t / 0.28), 0.16));

// ---------- all in one file ----------
const index = {}; let at = GAP; const parts = [];
for (const s of list) { const pad = s.loop ? WRAP : 0; index[s.name] = [Number((at + pad).toFixed(5)), Number((s.b.length / SR).toFixed(5)), s.loop ? 1 : 0]; parts.push([at, s, pad]); at += s.b.length / SR + pad * 2 + GAP; at = Math.ceil(at * 1000) / 1000; }
const all = new Int16Array(Math.ceil(at * SR)), q = (x) => Math.round(clamp(x, -1, 1) * 32767);
for (const [t, s, pad] of parts) { const o = Math.round(t * SR), p = Math.round(pad * SR), n = s.b.length; for (let i = -p; i < n + p; i++) all[o + p + i] = q(s.b[((i % n) + n) % n]); if (p) for (let i = 0; i < 480; i++) { all[o + i] *= i / 480; all[o + 2 * p + n - 1 - i] *= i / 480; } }
const wav = (pcm) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.byteLength, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.byteLength, 40); return Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)]); };
const root = new URL('../../public/sfx/', import.meta.url).pathname, tmp = `${root}all.wav`; mkdirSync(root, { recursive: true }); writeFileSync(tmp, wav(all));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libopus', '-b:a', '80k', '-vbr', 'on', '-application', 'audio', '-map_metadata', '-1', `${root}sounds.ogg`]); rmSync(tmp);
writeFileSync(`${root}sounds.json`, JSON.stringify(index));
const out = process.argv[2]; if (out) { mkdirSync(out, { recursive: true }); for (const s of list) writeFileSync(`${out}/${s.name}.wav`, wav(Int16Array.from(s.b, q))); }
let odd = 0; for (const s of list) { let top = 0, dc = 0; for (const x of s.b) { top = Math.max(top, Math.abs(x)); dc += x; } const bad = !(top > 0.005) || top > 0.97 || Math.abs(dc / s.b.length) > 0.01; if (bad) odd++; if (out || bad) console.log(`${bad ? 'ODD ' : ''}${s.name.padEnd(13)} ${(s.b.length / SR).toFixed(2)} s  ${loud(s.b).toFixed(1)} dB  top ${top.toFixed(2)}`); }
console.log(`${list.length} sounds, ${at.toFixed(1)} s${odd ? `, ${odd} odd` : ''}`);
