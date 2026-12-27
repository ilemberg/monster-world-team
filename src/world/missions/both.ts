// What the games of missions 10 to 12 need when two children play them at the same time (the words of the stage, `S.pair`,
// `S.meet`, `S.count` and `S.same`, are underneath):
//   side(S)                 which of the two places is ours: 0 or 1, the other one is the friend's
//   stand(S, x, z, yaw)     puts the child there, and beside the friend when there is one
//   together(S, 'cups')     both have to be this far, but nobody waits long; goes on in both at nearly the same moment
//   new Duo(S, 'beam')      a game both are in: `step(dt, mine)` tells the friend a few numbers (where the hand is, how the
//                           lamp is turned) and gives back theirs, smooth, or null while they are not in this game
//   figure(S, place)        puts the friend's figure somewhere itself (on the same train, at the same table)
//   heave(S, {...})         only two can do it: both hold the button at the same moment
//   new Shared(S, 'x', ...) one thing both work on in turns nobody has to wait for (one copy, one row of cards): what each does is
//                           put in one order by one of the two browsers, so both always have the same
//   alike(S, 'x', () => ..) makes something out of chances (pick, shuffle, Math.random), and in both browsers the same
// Everything works alone too, and with a friend who does nothing or leaves in the middle.
import type * as THREE from 'three';
import { say } from '../../audio/voice';
import type { Mate } from '../../net/friends';
import type { Film } from '../beach/house';
import { shuffle, V, type Stage } from '../tales/stage';

/** set in main.ts: the picture of a friend, by the id of their browser */
export const bothTools: { mate: (id: string) => Mate | null } = { mate: () => null };

/** 0 or 1. The two never get the same one, and it stays the same when the other one leaves. */
export const side = (S: Stage) => { const b = S.pair?.friend; return b && b.name !== S.L.p.name ? (S.L.p.name > b.name ? 0 : 1) : S.math ? 0 : 1; };
/** where the friend stands in our picture (feet), or null */
export const friendAt = (S: Stage): THREE.Vector3 | null => { const b = S.pair?.here, m = b ? bothTools.mate(b.f.id) : null; return m?.kid && m.kid.g.visible ? m.kid.g.position : null; };
/** a place beside the friend: `gap` meters between the two, 0 when our child is alone */
export const beside = (S: Stage, gap = 1.2) => (S.mate ? (side(S) ? 0.5 : -0.5) * gap : 0);
export function stand(S: Stage, x: number, z: number, yaw: number, y?: number, gap = 1.2) { const d = beside(S, gap), X = x + Math.cos(yaw) * d, Z = z - Math.sin(yaw) * d; S.k.player.teleport(X, y ?? S.k.ground(X, Z) + 0.1, Z, yaw); return V(X, 0, Z); }
/** mixed, and in both browsers the same way */
export const mixed = <T,>(S: Stage, what: string, l: readonly T[]) => { const D = S.same(what), b = [...l]; for (let i = b.length - 1; i > 0; i--) { const j = (D() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const oneOf = <T,>(S: Stage, what: string, l: readonly T[]) => l[(S.same(what)() * l.length) | 0];
export { shuffle };

/** when a wait for the friend last ran out, and they got nothing done since: the next waits are short */
let ranOut = -1e9;
export const waited = () => { ranOut = performance.now(); };
export const still = (S: Stage) => { const b = S.pair?.here; return !!b && ranOut > 0 && b.idle * 1000 > performance.now() - ranOut + 500; };

/** Both have to come this far. A friend who gets nothing done for `calm` seconds is not waited for, and never longer than `most`. True = the friend is here. */
export async function together(S: Stage, name: string, calm = 14, most = 50, text?: (n: string) => string) {
  const P = S.pair; if (!P) return false; P.mark('=' + name); const from = S.t; if (still(S)) calm = Math.min(calm, 3); let told = 1.2; const behind = () => { const b = P.here; return !!b && !P.marked('=' + name); };
  if (behind()) await S.until(() => { const b = P.here, s = S.t - from; if (!b || !behind()) return true; if (s > told) { told = s + 7; S.k.ui.toast(text?.(b.name) ?? `⏳ ${b.name} is still at it. Almost!`, 2.4); } if (s > calm && b.idle > calm || s > most) { waited(); return true; } return false; });
  return !!P.here && P.marked('=' + name) > 0;
}

// ---------- a game both are in ----------
interface Line { act: string; heard: Map<string, { n: number[]; at: number }>; ears: Map<string, (d: any) => void> }
const lines = new WeakMap<Stage, Line>();
const line = (S: Stage) => { let l = lines.get(S); const P = S.pair, act = P ? `${P.story}:${P.act}` : ''; if (l && l.act === act) return l; l = { act, heard: new Map(), ears: new Map() }; const q = l; lines.set(S, l); P?.on('duo', ([name, n]: [string, number[]]) => { q.heard.set(name, { n, at: performance.now() }); }); P?.on('duo!', ([name, d]: [string, unknown]) => q.ears.get(name)?.(d)); S.after(() => { if (lines.get(S) === q) lines.delete(S); }); return q; };
export class Duo {
  private l: Line; private at: number[] | null = null; private was = ''; private next = 0;
  constructor(private S: Stage, private name: string) { this.l = line(S); }
  /** `mine` = a few numbers. Back come the friend's, or null. `fast` = how quickly the picture follows (per second). */
  step(dt: number, mine: number[], fast = 14): number[] | null {
    const P = this.S.pair, now = performance.now(); if (!P?.here) { this.at = null; return null; }
    if (now > this.next) { const n = mine.map((x) => Math.round(x * 1000) / 1000), s = n.join(); if (s !== this.was || now > this.next + 700) { this.was = s; this.next = now + 90; P.tell('duo', [this.name, n]); } }
    const h = this.l.heard.get(this.name); if (!h || now - h.at > 3500) { this.at = null; return null; } if (!this.at || this.at.length !== h.n.length) return (this.at = [...h.n]); const k = Math.min(1, dt * fast); for (let i = 0; i < h.n.length; i++) this.at[i] += (h.n[i] - this.at[i]) * k; return this.at;
  }
  /** the friend's numbers as they came in, not smoothed */ get raw() { const h = this.l.heard.get(this.name); return this.S.pair?.here && h && performance.now() - h.at < 3500 ? h.n : null; }
  /** something happened just now */ tell(d: unknown) { this.S.pair?.tell('duo!', [this.name, d]); }
  on(f: (d: any) => void) { this.l.ears.set(this.name, f); return this; }
}

/** The friend's figure is put by us while `place` says true (it is asked every frame). Ends with the scene, or with the function given back. */
export function figure(S: Stage, place: (m: Mate, g: THREE.Object3D) => boolean) {
  let cur: Mate | null = null; const drop = () => { if (cur) { cur.place = null; cur = null; } }, f = (m: Mate) => { if (m.kid) place(m, m.kid.g); };
  const off = S.every(() => { const b = S.pair?.here, m = b ? bothTools.mate(b.f.id) : null; if (m !== cur) { drop(); if (m) { cur = m; m.place = f; } } }); S.after(drop); return () => { off(); drop(); };
}

/** What `make` makes with chances is the same in both browsers. It has to be done at once, no waiting inside. */
export function alike<T>(S: Stage, what: string, make: () => T): T { if (!S.pair) return make(); const old = Math.random; Math.random = S.same(what); try { return make(); } finally { Math.random = old; } }

// ---------- one thing both work on ----------
/** `st` is plain numbers and words. `act` changes it (the same in both browsers), `seen` hears of every change. */
export class Shared<T extends object, D> {
  n = 0; private heard = -1e9; private beat = 0; private asked = 0; private D: Duo;
  constructor(private S: Stage, name: string, public st: T, private act: (st: T, d: D, who: number) => void, private seen: (d: D | null, who: number) => void) {
    this.D = new Duo(S, 's:' + name).on(([k, n, a, d, who]: [string, number, T | D, D, number]) => { this.heard = performance.now(); if (k === 'ask') { if (this.boss) this.put(a as D, n); return; } if (n > this.n || n === this.n && !this.S.pair?.lead && k === 'now') { this.n = n; this.asked = 0; this.st = a as T; this.seen(k === 'now' ? null : d, who); } });
  }
  /** the friend is in this very game */ get mate() { return !!this.S.pair?.here && performance.now() - this.heard < 3000; }
  private get boss() { return !this.mate || !!this.S.pair?.lead; }
  private put(d: D, who: number) { this.act(this.st, d, who); this.n++; this.D.tell(['did', this.n, this.st, d, who]); this.seen(d, who); }
  /** our child does something */ do(d: D) { if (this.boss) this.put(d, side(this.S)); else { this.asked = performance.now(); this.last = d; this.D.tell(['ask', side(this.S), d]); } } private last: D | null = null;
  /** waiting for the answer of the other browser */ get busy() { return this.asked > 0; }
  /** every frame */ step() { const now = performance.now(); if (this.asked && now - this.asked > 900) { this.asked = 0; if (this.boss && this.last !== null) this.put(this.last, side(this.S)); } if (this.S.pair?.here && now > this.beat) { this.beat = now + 800; this.D.tell(['now', this.n, this.st]); } }
}

// ---------- only two can do it ----------
export interface Heave { name: string; how: string; /** seconds of holding */ secs?: number; at: THREE.Vector3; html: string; speak: string; shot: (k: number) => Film; /** each frame: how far it is, whether ours and the friend's button are down */ step?: (k: number, me: boolean, mate: boolean, dt: number) => void; /** who helps when the friend does nothing */ helper?: string; /** let go when it is full (a shout) */ release?: boolean }
/** Both hold the button at the same moment: it only goes on while both do. Alone the child does it alone; with a friend who does nothing somebody else helps after a while. */
export async function heave(S: Stage, o: Heave) {
  const P = S.pair, D = new Duo(S, 'h:' + o.name), key = 'h:' + o.name, secs = o.secs ?? 2.6; let k = 0, was = true, lone = 0, hint = 0, help = false, over = false, full = false, held = false, late = 0; S.group.userData.heave = true; S.show(o.html); void say(o.speak);
  await S.held({ get how() { return o.how; }, lift: 99, shot: () => o.shot(k), step: (dt, _x, _y, push) => {
    const me = push && !was; if (!push) was = false; if (held && !me && k > 0.15 && !full && o.release) { void say('Almost! Hold it longer!'); S.k.ui.toast('Almost! Hold it longer!', 2); } held = me; const n = S.mate, r = D.step(dt, [me ? 1 : 0, k]) ? D.raw : null, mate = !!r && r[0] > 0.5; S.fullNow = k; S.latNow = 1; S.spotNow = o.at;
    if (r && !mate || n && !r) lone += me ? dt : 0; else if (mate) lone = 0; if (n && lone > (still(S) ? 3 : 9) && !help) { help = true; const t = `${o.helper ?? 'Somebody'} helps you!`; S.k.ui.toast(`💪 ${t}`, 2.2); void say(t); }
    const go = me && (!n || mate || help); if (go) k = Math.min(1, k + dt / secs); else if (me) k = Math.max(k - dt * 0.3, Math.min(0.22, k + dt * 0.3)); else k = Math.max(0, k - dt * 0.8); if (r && go && r[1] > k) k += (r[1] - k) * Math.min(1, dt * 4); if (k > 0.97) full = true; if (full) k = 1;
    if (me && n && !mate && !help && (hint += dt) > 2.2) { hint = -5; const t = `${n}, hold it too! Both together!`; void say(t); S.k.ui.toast(`🤝 ${t}`, 2.4); }
    o.step?.(k, me, mate, dt); if (full) { if (o.release && !late) { void say('Now! Let go!'); S.k.ui.toast('🖐️ Now! Let go!', 2.4); } late += dt; if (!o.release || !push || late > 5) over = true; } if (P?.here && P.marked(key) > 0) over = true; return !over; } });
  P?.mark(key); delete S.group.userData.heave; S.show(null); S.spotNow = null; S.score(true);
}
