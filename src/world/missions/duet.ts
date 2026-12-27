// A game of a mission that Logan and Caleb play as one (missions 7 to 9), on top of `S.pair` (net/story.ts).
//   const g = await duet(S, 'swim', () => ({ s, x, ax }))   waits for the friend, then tells this state 10 times a second
//   g.two       the friend plays this game too: `g.far` is what they told last. It can change at any moment.
//   g.slot      0 or 1, another one for each child: who stands or sits where
//   g.lead      true in exactly one browser: the other one lets its numbers glide to those of this one (`g.agree`)
//   g.tell / g.on     something happens now
//   g.seat(f)   the friend's figure sits where `f` says, on this browser's own picture of the thing
// share()       a heap of tasks: each child does its own, at the own level, until all are done together
// both()        both have to know it before it goes on
// Nobody waits long for a friend who does nothing, and when the friend leaves the game goes on from where it is.
import * as THREE from 'three';
import type { Mate } from '../../net/friends';
import { GRACE } from '../../net/story';
import { V, type Stage, type Thing } from '../tales/stage';

/** the picture of the friend who is in the same place as the child (main.ts) */
export const twin: { mate: () => Mate | null } = { mate: () => null };
/** seconds after which nobody waits any more for a friend who gets nothing done */
const SLOW = 22;
/** the friend plays this act, and does something */
export const awake = (S: Stage, secs = SLOW) => { const b = S.pair?.here; return !!b && b.idle < secs; };
/** a child sits here: `p` = the seat (as in `player.seat`), turned by `yaw` or `q` */
export interface Place { p: THREE.Vector3; yaw?: number; q?: THREE.Quaternion; /** stands there with the feet on `p` */ stand?: boolean }
const up = new THREE.Vector3(0, 1, 0), v = V();

export class Duet<T extends object> {
  far: T | null = null; private heard = 0; private sayT = 0; private over = false; private seated: Mate | null = null; private where: (() => Place | null) | null = null; private off: () => void;
  readonly slot: number;
  constructor(private S: Stage, readonly name: string, private state: (() => T) | null, hz = 10) {
    const P = S.pair; this.slot = P && S.mate && !P.lead ? 1 : 0; P?.on('~' + name, (d: T) => { this.far = d; this.heard = performance.now(); });
    this.off = S.every((dt) => { if (this.over) return; if (this.state && (this.sayT -= dt) <= 0) { this.sayT = 1 / hz; P?.tell('~' + name, this.state()); } this.sit(); }); S.after(() => this.end()); this.on('rule', ([k, r]: [string, unknown]) => { this.ruled.set(k, r); });
  }
  /** the friend is in this game right now */
  get two() { return !this.over && !!this.far && performance.now() - this.heard < 4000 && !!this.S.mate; }
  /** seconds since the friend's last word */ get age() { return Math.min(0.5, (performance.now() - this.heard) / 1000); }
  get lead() { return !this.two || this.S.pair!.lead; }
  /** One number for both: this browser's own glides to the leading one's. `speed` = how fast it changes by itself. */
  agree(mine: number, k: keyof T, dt: number, speed = 0, soft = 3, jump = 30) { if (this.lead) return mine; const w = (this.far![k] as number) + speed * this.age, d = w - mine; return Math.abs(d) > jump ? w : mine + d * Math.min(1, dt * soft); }
  /** the same for a direction */ turn(mine: number, k: keyof T, dt: number, soft = 3) { if (this.lead) return mine; const d = (this.far![k] as number) - mine; return mine + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * soft); }
  /** both sticks together */ push(mine: number, k: keyof T) { return Math.max(-1, Math.min(1, mine + (this.two ? (this.far![k] as number) || 0 : 0))); }
  private ruled = new Map<string, unknown>();
  /** What came out has to be the same for both: the leading browser says it, the other one waits a moment for it. */
  async rule<R>(key: string, mine: R, secs = 1.5): Promise<R> { if (this.lead) { this.tell('rule', [key, mine]); return mine; } let t = 0; await this.S.until((dt) => (t += dt) > secs || this.ruled.has(key)); return this.ruled.has(key) ? (this.ruled.get(key) as R) : mine; }
  tell(what: string, d?: unknown) { this.S.pair?.tell(`~${this.name}.${what}`, d ?? 0); }
  on(what: string, f: (d: any) => void) { this.S.pair?.on(`~${this.name}.${what}`, (d) => { if (!this.over) f(d); }); }
  /** the friend sits here (null = lets them go) */
  seat(f: (() => Place | null) | null) { this.where = f; if (!f) this.free(); }
  private free() { if (this.seated?.place === this.put) this.seated.place = null; this.seated = null; }
  private sit() { const m = this.where && this.two ? twin.mate() : null; if (m !== this.seated) this.free(); if (m) { this.seated = m; m.place = this.put; } }
  private put = (m: Mate) => { const w = this.where?.(), g = m.kid?.g as THREE.Object3D | undefined; if (!w || !g) return; if (w.q) g.quaternion.copy(w.q); else if (w.yaw != null) g.quaternion.setFromAxisAngle(up, w.yaw); g.position.copy(w.p); if (!w.stand) g.position.addScaledVector(v.copy(up).applyQuaternion(g.quaternion), -0.82); };
  end() { if (this.over) return; this.over = true; this.off(); this.free(); }
}
/** Both have to be here, as `S.meet`; but a friend who did nothing for a long time is waited for only once, not again at every door. */
export async function come(S: Stage, name: string) { const P = S.pair, b = P?.friend; if (P && b && b.idle > GRACE) { P.mark('@' + name); return; } await S.meet(name); }
/** both come here, then the game begins */
export async function duet<T extends object>(S: Stage, name: string, state: (() => T) | null = null, hz = 10) { await come(S, name); return new Duet<T>(S, name, state, hz); }

/** Both have to know it (or have done it) before it goes on. */
export async function both(S: Stage, key: string, secs = SLOW, text = (n: string) => `⏳ ${n} is still at it!`) {
  const P = S.pair; if (!P) return; P.mark('&' + key); let t = 0, said = false; const n = S.mate;
  await S.until((dt) => { t += dt; if (!S.mate || P.marked('&' + key)) return true; if (t > 1.6 && !said) { said = true; S.k.ui.toast(text(S.mate), 2.4); } return t > secs; }); void n;
}
/** the friend was here too */ export const done = (S: Stage, key: string) => !!S.pair?.marked('&' + key);

/** Tasks for both: `alone` of them, or `two` when there are two; each child does half, and more when the friend is slow or gone. `round(i)` is this child's i-th task. */
export async function share(S: Stage, name: string, alone: number, two: number, round: (i: number, of: number) => Promise<void>, wait?: (n: string) => void) {
  const c = S.count(name, alone, two); let i = 0, said = false;
  while (!c.full) {
    if (S.mate && c.mine >= Math.ceil(two / 2) && awake(S)) { if (!said) { said = true; if (wait) wait(S.mate); else S.k.ui.toast(`⏳ ${S.mate} does the last one!`, 2.6); } await S.wait(0.2); continue; }
    await round(i++, S.mate ? Math.ceil(two / 2) : alone); c.add();
  }
}
/** Is this place built for two? Yes when the friend is here too or comes any moment (still at the end of the act before), but not when they have built it for one. Ask as late as possible, `key` is the name of the place. */
export const pairUp = (S: Stage, key: string) => { const P = S.pair, b = P?.friend, two = !!b && b.act <= P!.act && b.act >= P!.act - 1 && !P!.marked('&1' + key); P?.mark((two ? '&2' : '&1') + key); return two; };
/** in another order, the same one in both browsers */
export const mix = <T,>(a: readonly T[], dice: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** One press is enough for both: walks up to it and presses the button, or the friend does. True = it was this child. */
export async function either(S: Stage, key: string, p: THREE.Vector3, verb: string, o: Partial<Thing> = {}) {
  const P = S.pair, id = '&!' + key; let mine = false; S.things = [{ p, verb, arrow: 2.6, reach: 3, ...o, on: () => { mine = true; } }]; await S.until(() => mine || !!P?.marked(id)); S.things = []; if (mine) P?.mark(id); return mine;
}
/** where the friend's child is, as seen here */ export const them = (S: Stage) => (S.pair?.here ? S.pair.where(S.pair.here.f) : null);
