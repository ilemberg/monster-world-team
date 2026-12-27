// A story for two (the big missions, the mini adventures). Both browsers play the same act at the same time, each with
// its own child and its own questions; `Together` tells each of them how far the friend is. What is told is a state and
// never an event ("I am in act 3 and these marks are made"), so a lost message or a late friend does no harm.
//   T.at('lights:3')            this child is in act 3 of the mission "lights" (null = in no story)
//   T.friend                    the friend in the same story, or null; T.friend.act
//   T.mark('fuse', n)           made here: a number that only grows; T.marked('fuse') = what the friend has
//   T.sum('fuse')               both together
//   T.tell / T.on               something happens now (a throw, a note), only for the friend in the same act
//   T.dice('spots')             the same chances in both browsers
import type * as THREE from 'three';
import type { Friend, Team } from './team';

interface State { /** story and act */ a: string | null; /** marks of this act */ m: Record<string, number> }
export interface Buddy { readonly f: Friend; readonly name: string; readonly act: number; /** seconds since they last got further */ readonly idle: number }
/** how long nobody has to wait: seconds without a step forward, and in all */
export const GRACE = 40, MOST = 150;
const split = (a: string | null): [string, number] => { const i = (a ?? '').lastIndexOf(':'); return i < 0 ? ['', 0] : [a!.slice(0, i), +a!.slice(i + 1)]; };
/** numbers between 0 and 1 that are the same everywhere for the same words */
export function dice(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Together {
  private me: State = { a: null, m: {} }; private far = new Map<string, State & { t: number }>(); private sayT = 0; private dirty = false; private ears = new Map<string, ((d: any) => void)[]>();
  /** the friend just began a story, or came to another act of one */ onAct: (b: Buddy, story: string) => void = () => {};
  constructor(private team: Team, private key: string) {
    team.on(key, (s: State, f) => { const o = this.far.get(f.id), same = o?.a === s.a, more = !same || Object.keys(s.m).some((k) => s.m[k] > (o!.m[k] ?? 0)); this.far.set(f.id, { ...s, t: more ? performance.now() : o!.t }); if (!same && s.a) this.onAct(this.buddy(f)!, split(s.a)[0]); });
    team.on(key + ':', ([a, w, d]: [string, string, unknown]) => { if (a === this.me.a) for (const e of this.ears.get(w) ?? []) e(d); });
  }
  /** where the friend's child is, when it can be seen from here */ where: (f: Friend) => THREE.Vector3 | null = () => null;
  private buddy(f: Friend): Buddy | null { const s = this.far.get(f.id); return s?.a ? { f, name: f.name, act: split(s.a)[1], idle: (performance.now() - s.t) / 1000 } : null; }
  get story() { return split(this.me.a)[0]; } get act() { return split(this.me.a)[1]; }
  /** where our child is now; the marks and the ears of the act before are gone */
  at(a: string | null) { if (a === this.me.a) return; this.me = { a, m: {} }; this.ears.clear(); this.push(); }
  private push() { this.dirty = true; }
  /** the friend in the same story who is awake, in whatever act */
  get friend(): Buddy | null { for (const f of this.team.friends.values()) { const s = this.far.get(f.id); if (s?.a && !f.asleep && split(s.a)[0] === this.story && this.story) return this.buddy(f); } return null; }
  /** the same, but only in the same act */ get here(): Buddy | null { const b = this.friend; return b && b.act === this.act ? b : null; }
  /** what a friend is in, also in another story */ in(f: Friend) { return this.far.get(f.id)?.a ?? null; }
  mark(k: string, n = 1) { if ((this.me.m[k] ?? 0) >= n) return; this.me.m[k] = n; this.push(); }
  /** one more */ add(k: string, n = 1) { this.mark(k, (this.me.m[k] ?? 0) + n); }
  /** grows with everything our child gets done */ get steps() { return this.mine('~'); }
  mine(k: string) { return this.me.m[k] ?? 0; }
  /** The friend's mark. In a later act they have done everything of this one. */
  marked(k: string) { const b = this.friend; if (!b || b.act < this.act) return 0; return b.act > this.act ? Infinity : this.far.get(b.f.id)!.m[k] ?? 0; }
  sum(k: string) { const o = this.marked(k); return this.mine(k) + (o === Infinity ? 0 : o); }
  tell(what: string, d?: unknown) { const b = this.here; if (b) this.team.tell(this.key + ':', [this.me.a, what, d], b.f); }
  on(what: string, f: (d: any) => void) { let l = this.ears.get(what); if (!l) this.ears.set(what, (l = [])); l.push(f); }
  /** one of the two works something out for both: true in exactly one browser (also when alone) */
  get lead() { const b = this.here; return !b || this.team.me.born < b.f.born || this.team.me.born === b.f.born && this.team.me.id < b.f.id; }
  now() { return this.team.now(); }
  dice(what: string) { return dice(`${this.me.a}|${what}|${Math.floor(this.now() / 1.08e7)}`); } // (other ones every three hours)
  /** each frame: a change goes out at once, the whole state every three seconds */
  update() { for (const id of this.far.keys()) if (!this.team.friends.has(id)) this.far.delete(id); const t = performance.now(); if (!this.team.friends.size || !this.dirty && (t < this.sayT || !this.me.a)) return; this.dirty = false; this.sayT = t + 3000; this.team.tell(this.key, this.me); }
}

