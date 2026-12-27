// What the two do together in a mini adventure. Each browser plays the whole story with its own child, its own copies
// of the monsters and its own questions; `Both` keeps the two at the same thing. Everything it tells is a state that
// only grows (net/story.ts), so nothing breaks when a message is lost, when somebody comes in the middle or goes home:
// who comes later catches up with what is done already, who stays goes on alone.
//   B.luck('toys')             chances that are the same in both browsers: places, orders, who the thief is
//   B.share('riddle', 3, 5)    questions of their own, counted together (3 alone, 5 for two, at least 2 from each)
//   B.jobs('mail', 5, 6, f)    things that are done once, by whoever gets there first; `f` shows what the friend did
//   B.high('node')             how far the two are: the highest number of both
//   B.meet('fly')              both have to be here; nobody waits long for a friend who does something else
//   B.pass / B.past            a part of the story is over: who comes later skips it
//   B.herd('sheep', ...)       things that run about: one browser moves them, the other shows the same
//   B.beside(0.8, 'ride')      the friend sits next to our child on whatever carries both
//   B.side                     -1 for the child on the math track, 1 for the other: who goes left, who goes right
import * as THREE from 'three';
import type { Friend } from '../../net/team';
import { V, type Stage, type Thing } from './stage';

/** the figure of a friend, as far as it is needed here (net/friends.ts) */
export interface Figure { readonly pos: THREE.Vector3; readonly facing: number; readonly kid: any; place: ((m: any) => void) | null }
/** nobody waits longer than this for a friend who does nothing, and never longer than `LONG` in all (seconds) */
export const IDLE = 20, LONG = 75;
export interface Luck { (): number; pick<T>(a: readonly T[]): T; shuffle<T>(a: readonly T[]): T[]; int(a: number, b: number): number; rand(a: number, b: number): number }
export function luck(r: () => number): Luck {
  const f = (() => r()) as Luck; f.rand = (a, b) => a + r() * (b - a); f.int = (a, b) => Math.floor(f.rand(a, b + 1)); f.pick = (a) => a[Math.floor(r() * a.length)];
  f.shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }; return f;
}

export class Both {
  private seen = -1; private seenT = 0;
  constructor(readonly S: Stage, private figure: (f: Friend) => Figure | undefined) { S.every(() => { const P = this.P, n = P?.friend ? P.marked('~') + P.marked('!') : -1; if (n !== this.seen) { this.seen = n; this.seenT = S.t; } }); }
  /** our child did something for both (what is only repeated here from the friend does not count) */ private deed(name: string, n = 1) { this.P?.mark(name, n); this.P?.add('!'); }
  private get P() { return this.S.pair; }
  /** the friend who plays this story too, or null */ get name() { return this.S.mate; }
  /** the friend is here and does something */ get busy() { return !!this.P?.here && this.S.t - this.seenT < IDLE; }
  get side() { return this.S.math ? -1 : 1; }
  /** the friend's figure and where it stands, when it can be seen from here */ get mate(): Figure | null { const b = this.P?.here; return b && this.P!.where(b.f) ? this.figure(b.f) ?? null : null; }
  luck(what: string) { return luck(this.S.same(what)); }

  // ---------- parts of the story ----------
  /** this part is over here */ pass(name: string) { this.P?.mark('ok' + name); }
  /** the friend is through with it: who came later does not have to do it again */ past(name: string) { return !!this.P?.marked('ok' + name); }
  /** Both have to be here. Says so meanwhile, and shows where the friend is. */
  async meet(name: string, text?: string) {
    const P = this.P, S = this.S; if (!P) return; this.deed('@' + name); const behind = () => { const b = P.here; return !!b && !P.marked('@' + name); }; if (!behind()) return;
    const from = S.t, was = S.goal, f = P.here!; S.aim(text ?? `Wait for ${f.name}!`, '⏳', P.where(f.f), `${f.name} comes soon. You can go and help!`); const mine = S.goal;
    await S.until(() => !behind() || S.t - from > 6 && !this.busy || S.t - from > LONG); if (S.goal === mine) { if (was) S.aim(was.text, was.icon, was.at, was.how); else S.quiet(); }
  }

  // ---------- counting together ----------
  /** Each has questions of their own; right answers add up. `on` hears it when the friend got one. */
  share(name: string, alone: number, two: number, on: (theirs: number) => void = () => {}, min = 2) {
    const B = this, S = this.S, P = this.P, k = '#' + name, seen = '=' + name; let own = P ? P.marked(seen) : 0, theirs = 0, over = false; if (own) P!.mark(k, own); // (somebody who was here before goes on where they stopped)
    const look = () => { const n = P?.marked(k) ?? 0; if (n > theirs) { theirs = n; P!.mark(seen, n); on(n); } };
    const c = {
      get mine() { return own; }, get theirs() { return theirs; }, get need() { return S.mate ? two : alone; }, get n() { return Math.min(c.need, own + theirs); },
      add(n = 1) { own += n; B.deed(k, own); look(); void c.full; }, done: () => S.until(() => c.full),
      get full(): boolean { if (over) return true; look(); if (B.past(name) || own + theirs >= c.need && (!B.busy || own >= min && theirs >= min)) { over = true; B.pass(name); } return over; },
    };
    look(); S.every(look); return c;
  }
  /** Things that are there once: whoever does one does it for both. The two begin at both ends, so they meet in the middle. */
  jobs(name: string, alone: number, two: number, show: (i: number, value: number, n: number) => void) {
    const B = this, S = this.S, P = this.P, done = new Map<number, number>(), key = (i: number) => name + i; let friend = 0, own = 0;
    const look = () => { if (P) for (let i = 0; i < two; i++) { const v = done.has(i) ? 0 : P.marked(key(i)); if (v) { done.set(i, v); friend++; P.mark(key(i), v); show(i, v, done.size); } } };
    const j = {
      get n() { return done.size; }, get need() { return S.mate ? two : alone; }, get full() { look(); return done.size >= j.need || B.past(name) && (done.size >= alone); }, has: (i: number) => done.has(i), get(i: number) { return done.get(i) ?? 0; },
      /** the next one for our child; -1 = the last one is left for the friend, who did none yet */
      next() { look(); const l = Array.from({ length: two }, (_, i) => i).filter((i) => !done.has(i)); if (l.length === 1 && !friend && own && B.busy) return -1; return (S.mate && B.side > 0 ? l[l.length - 1] : l[0]) ?? -1; },
      did(i: number, value = 1) { if (done.has(i)) return false; own++; done.set(i, value); B.deed(key(i), value); if (j.full) B.pass(name); return true; },
      /** the last one is the friend's */ async rest(text: string, icon: string) { const at = P?.here ? P.where(P.here.f) : null; S.aim(text, icon, at); await S.until(() => j.full || j.next() >= 0); },
    };
    S.every(look); look(); return j;
  }
  /** How far the two are, as one number: the highest of both. `on` hears it when the friend was first. */
  high(name: string, on: (v: number) => void = () => {}) { const P = this.P; let v = 0; const look = () => { const n = P?.marked(name) ?? 0; if (n > v) { v = n; P!.mark(name, n); on(n); } }; this.S.every(look); look(); return { get v() { look(); return v; }, set: (n: number) => { if (n > v) { v = n; this.deed(name, n); } } }; }
  /** like `S.choose`, but it ends (with -1) as soon as `stop` says so */
  async choose(l: Thing[], right: number | null, stop: () => boolean) { const S = this.S; let hit = -1; S.quizNow = right; S.things = l.map((q, i) => ({ ...q, on: () => { hit = i; } })); await S.until(() => hit >= 0 || stop()); S.things = []; S.quizNow = null; return hit; }

  // ---------- the friend's figure ----------
  /** a few sparks over the friend, and a word: they just got something right */
  hooray(text: string, c?: number[]) { const m = this.mate; if (m) this.S.sparkle(V(m.pos.x, m.pos.y + 1.8, m.pos.z), 22, c); this.S.k.ui.toast(text, 1.8); }
  /** Both browsers know where the friend sits (a carousel, a flying star): put them there exactly, until the function given back is called. */
  seat(f: (g: THREE.Object3D) => void, mark?: string) {
    let m: Figure | null = null; const put = (q: any) => { const g = q.kid.g as THREE.Object3D; f(g); q.pos.copy(g.position); }, off = () => { if (m && m.place === put) m.place = null; m = null; stop(); };
    const stop = this.S.every(() => { const q = !mark || this.P?.marked(mark) ? this.mate : null; if (q !== m) { if (m && m.place === put) m.place = null; m = q; if (q) q.place = put; } }); this.S.after(off); return off;
  }
  /** The friend sits beside our child, `o` meters from the middle each, on something that carries both (our child's own seat is already moved by `side * o`). `name` = the `meet` after which they are really on it. */
  beside(o: number, name: string) { const S = this.S; return this.seat((g) => { const q = S.k.player.seat; if (!q) return; const f = q.facing, d = -2 * o * this.side; g.position.set(q.x - Math.cos(f) * d, q.y - 0.82, q.z + Math.sin(f) * d); g.rotation.set(0, f, 0); }, '@' + name); }

  // ---------- things that run about ----------
  /** One browser moves them and tells it eight times a second, the other one shows them there. Who is further in the story goes first (`part`), else the one who leads; when nothing is heard for a second everybody moves them alone. `mine` = moved here. */
  herd(name: string, part: () => number, get: () => number[], set: (d: number[]) => void) {
    const S = this.S, P = this.P; let heard = -9, sent = 0; P?.on(name, (d: number[]) => { const n = part(); if (d[0] > n || d[0] === n && !P.lead) { heard = S.t; set(d.slice(1)); } });
    const h = { get mine() { return S.t - heard > 1; } }; S.every(() => { if (P?.here && h.mine && S.t - sent > 0.12) { sent = S.t; P.tell(name, [part(), ...get().map((v) => Math.round(v * 100) / 100)]); } }); return h;
  }
}
