// BIBI'S WAY HOME: the way through the sea, numbers only. The two children ride side by side on sea creatures and
// bring a lost baby whale home. The way is one line, one point a meter: `s` = meters from the pier, `x` = meters to
// the right of it, `h` = meters over it. Where the group is comes from the family's clock alone (`sAt`), so both
// browsers always agree and nothing about it is sent.
import * as THREE from 'three';

export const TOP = -1.25, /** how high the way lies when the creatures swim on top of the water */ S = -1.5;
/** the little pier on the beach where it starts */
export const PIER = { x: 320, z0: 402, z1: 474, half: 2.6, y: 0.55 };
/** the same on Mama's back */ export const BACK = 2;
/** corners of the way: x, height, z */
const P: [number, number, number][] = [
  [320, S, 486], [324, S, 514], [350, S, 545], [410, S, 562], [470, S, 562], // 0..4 on top of the waves
  [530, -5, 566], [600, -8, 582], [690, -9.2, 606], [775, -11, 648], [850, -12, 692], [898, -12.5, 757], // 5..10 the coral garden
  [912, -13, 850], [908, -14, 950], [892, -14, 1085], // 11..13 the dark cave
  [842, -13, 1188], [740, -12, 1233], [600, -12, 1232], [475, -12, 1223], [388, -12, 1168], [353, -12, 1085], // 14..19 the kelp forest, the ship and the crab
  [347, -5, 1015], [344, 15, 960], [342, 31, 905], [340, 22, 850], // 20..23 through the air
  [339, BACK, 795], [336, BACK, 690], [332, BACK, 612], // 24..26 on Mama's back
  [328, 19, 556], [322, 1, 508], [320, S, 492], // 27..29 up on her fountain and down at the pier
];
const curve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), STEPS = 6000;
const raw = Array.from({ length: STEPS + 1 }, (_, i) => curve.getPoint(i / STEPS)), run = [0]; for (let i = 1; i <= STEPS; i++) run.push(run[i - 1] + raw[i].distanceTo(raw[i - 1]));
/** how long the way is */ export const LEN = Math.floor(run[STEPS]);
const LINE: THREE.Vector3[] = []; for (let m = 0, i = 0; m <= LEN; m++) { while (i < STEPS - 1 && run[i + 1] < m) i++; const k = (m - run[i]) / (run[i + 1] - run[i] || 1); LINE.push(raw[i].clone().lerp(raw[i + 1], k)); }
/** the meter of a corner of the way (4.5 = half way between corner 4 and 5) */
export const mark = (i: number) => run[Math.round((i / (P.length - 1)) * STEPS)];

export interface Frame { /** the spot */ p: THREE.Vector3; /** along the way */ t: THREE.Vector3; /** to the right */ r: THREE.Vector3; yaw: number; /** how steep, up is plus */ pitch: number }
export const frame = (): Frame => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3(), yaw: 0, pitch: 0 });
const a = new THREE.Vector3(), b = new THREE.Vector3();
const point = (s: number, o: THREE.Vector3) => { const q = Math.max(0, Math.min(LEN - 0.001, s)), i = Math.floor(q); return o.lerpVectors(LINE[i], LINE[Math.min(LEN, i + 1)], q - i); };
/** the place `x` to the right of meter `s` and `h` over it */
export function on(s: number, x = 0, h = 0, f: Frame = frame()): Frame {
  point(s - 3, a); point(s + 3, b); f.t.subVectors(b, a).normalize(); f.yaw = Math.atan2(f.t.x, f.t.z); f.pitch = Math.asin(f.t.y); f.r.set(-Math.cos(f.yaw), 0, Math.sin(f.yaw)); point(s, f.p); if (s > LEN) f.p.addScaledVector(f.t, s - LEN); if (s < 0) f.p.addScaledVector(f.t, s); f.p.addScaledVector(f.r, x); f.p.y += h; return f;
}

/** half the way's width, how far up and down */ export const WIDE = 6.6, HIGH = 3.1;
export const MARK = { reef: mark(5), cave0: mark(10.6), cave1: mark(12.75), kelp: mark(14), ship: mark(16), crab: mark(19.1), fly: mark(20), splash: mark(24) - 6, mama0: mark(24), mama1: mark(26.1), spout: mark(26.1), end: LEN - 2 };
/** the question clams, and what each one is */
export const GATES = [mark(3.6), mark(7.7), mark(10.35), mark(15.2), mark(18.55)];
/** meters before a gate where the question comes up, and the seconds everybody has to read and to choose */
export const SEE = 54, READ = 12;
/** the three clams, left to right */ export const LANES = [-4.6, 0, 4.6];
/** the crab sits this far ahead of where everybody stops */ export const AHEAD = 20;

/** what part of the adventure this is */
export type Part = 'waves' | 'reef' | 'cave' | 'kelp' | 'crab' | 'air' | 'mama' | 'spout';
export const partAt = (s: number): Part => s < MARK.reef - 24 ? 'waves' : s < MARK.cave0 ? 'reef' : s < MARK.cave1 ? 'cave' : s < MARK.crab - 1 ? 'kelp' : s < MARK.fly ? 'crab' : s < MARK.splash ? 'air' : s < MARK.mama1 ? 'mama' : 'spout';
/** the creatures swim on top of the water here, and can leap */ export const top = (s: number) => s < mark(4) + 6 || s > MARK.end - 4;

// ---------- how fast: one table from seconds to meters ----------
const speed = (s: number) => {
  let v = s < 40 ? 4 + s * 0.2 : s < MARK.reef ? 12 : s < MARK.cave0 ? 12.5 : s < MARK.cave1 ? 12 : s < MARK.crab ? 13.5 : s < MARK.fly - 20 ? 17 : s < MARK.splash ? 21 : s < MARK.mama1 ? 14 : 19;
  for (const g of GATES) { const d = g - s; if (d >= 0 && d < SEE) v = SEE / READ; else if (d >= SEE && d < SEE + 16) v = Math.min(v, SEE / READ + ((d - SEE) / 16) * (v - SEE / READ)); else if (d < 0 && d > -10) v = Math.min(v, 5 - d); }
  if (s < MARK.crab && s > MARK.crab - 16) v = Math.min(v, 2.5 + (MARK.crab - s) * 0.7); if (s > LEN - 30) v = Math.min(v, 4 + (LEN - s) * 0.5); return v;
};
const TICK = 0.1, WAY: number[] = [0]; while (WAY[WAY.length - 1] < LEN - 0.5) WAY.push(WAY[WAY.length - 1] + speed(WAY[WAY.length - 1]) * TICK);
const read = (t: number) => { const i = Math.max(0, t / TICK), k = Math.floor(i); return k >= WAY.length - 1 ? LEN : WAY[k] + (WAY[k + 1] - WAY[k]) * (i - k); };
/** the second at which the group is at a meter */ export const when = (s: number) => { let lo = 0, hi = WAY.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (WAY[m] < s) lo = m + 1; else hi = m; } return lo * TICK; };
export const T_CRAB = when(MARK.crab), T_ALL = (WAY.length - 1) * TICK;
/** Where the group is `t` seconds after the start. `free` = the second at which the crab was happy (0 = not yet). */
export const sAt = (t: number, free: number) => t <= 0 ? 0 : t <= T_CRAB ? read(t) : free ? read(T_CRAB + Math.max(0, t - free - 2.6)) : MARK.crab;

// ---------- what lies on the way ----------
const noise = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** pearls: [s, x, h, only seen by a bright light] */
export const PEARLS: [number, number, number, boolean][] = [];
/** two hearts side by side: each child swims through one */
export const HEARTS: { s: number; h: number }[] = [mark(1.7), mark(5.6), mark(6.7), mark(9.4), mark(11.2), mark(12.3), mark(14.2), mark(16.3)].map((s, i) => ({ s, h: i === 0 ? 0 : (noise(i) - 0.5) * 3 }));
export const HEART_X = 3.7, HEART_R = 2.4;
/** puffer fish that sit in the way: [s, x, h] */
export const PUFFS: [number, number, number][] = [];
{
  const clear = (s: number, d = 9) => GATES.every((g) => s < g - SEE + 4 || s > g + 6) && HEARTS.every((q) => Math.abs(q.s - s) > d) && Math.abs(s - MARK.crab) > 26;
  let i = 0; for (let s = 34; s < LEN - 60; s += 26, i++) {
    const part = partAt(s); if (part === 'crab') continue; const up = top(s) || part === 'mama', x0 = (noise(i * 3) - 0.5) * 8, h0 = up ? 0 : (noise(i * 3 + 1) - 0.5) * 3.6, bend = noise(i * 3 + 2) * 6, two = i % 3 === 1;
    for (let k = 0; k < 6; k++) { const q = s + k * 2.3; if (!clear(q, 4)) continue; const w = x0 + Math.sin(k * 0.5 + bend) * 2, h = up ? 0 : h0 + Math.sin(k * 0.6 + bend * 2) * 0.9; if (two) for (const e of [-1, 1]) PEARLS.push([q, e * (2 + Math.abs(w) * 0.6), h, part === 'cave']); else PEARLS.push([q, w, up && k > 1 && k < 5 && i % 2 ? 1.9 : h, part === 'cave']); }
    if ((part === 'reef' || part === 'kelp') && i % 2 && clear(s + 19)) for (const e of i % 4 === 1 ? [-1, 1] : [0]) PUFFS.push([s + 19, e * 3 + (noise(i * 7) - 0.5) * 3, (noise(i * 7 + 1) - 0.5) * 4]);
  }
}
/** the crab's itchy spots: right, up from his middle */
export const SPOTS: [number, number][] = [[-5.6, 1.5], [-4.2, -1.4], [-2.5, 2.3], [-1.6, -0.6], [0, 1.3], [0.3, -2], [2, -0.4], [2.7, 2.2], [4.3, -1.5], [5.6, 1.4]];
export const ALL_SPOTS = (1 << SPOTS.length) - 1;
/** a starfish the crab scratches off, by its number: where it flies and when (seconds after the group came) */
export const star = (n: number) => ({ t: 3 + n * 1.7, x: (noise(n * 5 + 2) - 0.5) * 11, h: (noise(n * 5 + 3) - 0.5) * 5 }), STAR_FLY = 2.6;
