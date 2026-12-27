// BLOCKO for two: how he stands, as a row of numbers. The browser that moves him tells ten rows a second, the other
// one shows him a fifth of a second later, smoothly between two rows.
import type { Body } from './body';
import { wrap } from './body';

/** what the other browser says about him */
export type Said = ['wake'] | ['row', number, string, Row] | ['say', string, number] | ['stomp', number, number, number, number] | ['gag', number] | ['off'] | ['bye'] | ['pal', string] | ['mine'];
/** the first ones are the game's own numbers (HEAD of them), the rest is the body */
export type Row = number[];
export const HEAD = 12;
/** numbers that are angles: the short way round */
const TURNS = new Set([HEAD + 3, HEAD + 13, HEAD + 18]);
const r2 = (n: number) => Math.round(n * 100) / 100, r3 = (n: number) => Math.round(n * 1000) / 1000;
export function pack(b: Body, head: number[]): Row {
  const o = [...head.map(r2), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), r3(b.yaw), r2(b.hip), r2(b.sway), r2(b.hipZ), r3(b.lean), r3(b.twist), r3(b.roll)];
  for (const f of b.feet) o.push(r2(f.p.x), r2(f.p.y), r2(f.p.z), r3(f.yaw), r3(f.pitch)); for (const a of b.arms) o.push(r2(a.to.x), r2(a.to.y), r2(a.to.z), r2(a.flat), r2(a.rod), r2(a.grip)); o.push(r3(b.headYaw), r3(b.headPitch), r2(b.look.x), r2(b.look.y)); return o;
}
export function unpack(b: Body, r: Row) {
  let i = HEAD; b.pos.set(r[i++], r[i++], r[i++]); b.yaw = r[i++]; b.hip = r[i++]; b.sway = r[i++]; b.hipZ = r[i++]; b.lean = r[i++]; b.twist = r[i++]; b.roll = r[i++];
  for (const f of b.feet) { f.p.set(r[i++], r[i++], r[i++]); f.yaw = r[i++]; f.pitch = r[i++]; } for (const a of b.arms) { a.to.set(r[i++], r[i++], r[i++]); a.flat = r[i++]; a.rod = r[i++]; a.grip = r[i++]; } b.headYaw = r[i++]; b.headPitch = r[i++]; b.look.set(r[i++], r[i++], 0);
}
/** the last rows, and how he stood at a time of the family's clock */
export class Rows {
  private l: { t: number; r: Row }[] = []; private o: Row = [];
  get empty() { return !this.l.length; }
  clear() { this.l.length = 0; }
  add(t: number, r: Row) { const e = this.l[this.l.length - 1]; if (e && t <= e.t) return; this.l.push({ t, r }); if (this.l.length > 12) this.l.shift(); }
  /** null = nothing was told yet; the first number (what he is doing) is never mixed */
  at(t: number): Row | null {
    const l = this.l; if (!l.length) return null; while (l.length > 2 && l[1].t <= t) l.shift(); const a = l[0], b = l[1]; if (!b || t <= a.t) return a.r; const u = Math.min(1.25, (t - a.t) / (b.t - a.t)), o = this.o; if (Math.hypot(b.r[HEAD] - a.r[HEAD], b.r[HEAD + 2] - a.r[HEAD + 2]) > 60) return u < 1 ? a.r : b.r;
    for (let i = 0; i < b.r.length; i++) { const x = a.r[i], y = b.r[i]; o[i] = i < 2 ? (u < 1 ? x : y) : TURNS.has(i) ? x + wrap(y - x) * u : x + (y - x) * u; } o.length = b.r.length; return o;
  }
}
