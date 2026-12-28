// Everybody who plays in the family's world right now. No browser is the boss: each runs its own child, tells the
// others what changed, and all of them follow the same few rules, so they agree without asking:
//   tell / on     something happened (a wave, a lit firework)
//   put / world   something about the world that lasts (which month, the weather): the latest word counts
//   take / leave  something only one child can have (a car, the wheel of a boat): the first one has it
//   now           one clock for everybody
//   lead          the one who has been here longest, for things one browser has to work out for all
import { homeLock, seal, unseal, type Lock } from './family';
import { own } from './home';
import { tidyName } from '../learn/save';
import { Meeting, type Hello, type Link } from './link';
import * as server from './server';

declare const __BUILT__: number;
export const BUILT = typeof __BUILT__ === 'undefined' ? 0 : __BUILT__;

export interface Friend { id: string; name: string; born: number; build: number; link: Link; /** the window is hidden or closed: the child sleeps */ asleep: boolean; /** how far their clock is from ours (ms), once it was measured */ ahead: number | null; best: number }
interface Word { v: unknown; t: number; by: string }
type Msg = { m: string; d?: unknown };
const WORLD = own('mw.world'), SHIFT = own('mw.clock');

export class Team {
  readonly me: Hello;
  friends = new Map<string, Friend>();
  /** the same player began to play in another window */ replaced = false;
  asleep = false;
  private meet: Meeting | null = null; private lock: Lock | null = null;
  private ears = new Map<string, ((d: any, f: Friend) => void)[]>();
  private words = new Map<string, Word>(); private wordEars = new Map<string, (v: any, own: boolean) => void>();
  private have = new Map<string, { by: string; t: number }>();
  /** our clock to the family's clock, in ms */ private shift = 0;
  onQuick: (f: Friend, b: ArrayBuffer) => void = () => {};
  onJoin: (f: Friend) => void = () => {}; onLeft: (f: Friend) => void = () => {};
  onReplaced: () => void = () => {}; /** somebody plays a newer game than this one */ onNewer: () => void = () => {};
  /** something we had goes to somebody who took it a moment earlier */ onLost: (key: string) => void = () => {};

  constructor() {
    this.me = { id: [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join(''), born: Date.now(), name: '', build: BUILT };
    try { for (const [k, w] of Object.entries(JSON.parse(localStorage.getItem(WORLD) ?? '{}') as Record<string, Word>)) this.words.set(k, w); } catch { /* a new world */ }
    this.shift = Number(localStorage.getItem(SHIFT)) || 0;
    const sleep = () => { this.asleep = document.visibilityState === 'hidden'; this.tell('sleep', this.asleep); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sleep);
    this.on('sleep', (d, f) => { f.asleep = !!d; });
    this.on('all', (d: { words: [string, Word][]; have: [string, number][]; asleep: boolean }, f) => { f.asleep = d.asleep; for (const [k, w] of d.words) this.hear(k, w, false); for (const [k, t] of d.have) this.taken(k, f.id, t); });
    this.on('word', (d: [string, Word]) => this.hear(d[0], d[1], false));
    this.on('take', (d: [string, number], f) => this.taken(d[0], f.id, d[1]));
    this.on('drop', (k: string, f) => { if (this.have.get(k)?.by === f.id) this.have.delete(k); });
    this.on('ping', (t: number, f) => this.tell('pong', [t, Date.now(), this.shift], f));
    this.on('pong', ([t, theirs, shift]: [number, number, number], f) => {
      const now = Date.now(), trip = now - t; if (trip > f.best * 1.5 + 20) return; f.best = Math.min(f.best, trip);
      // the family's clock is the one of whoever has been here longest
      if (this.lead !== f) return; const want = theirs + shift + trip / 2 - now; if (Math.abs(want - this.shift) > 60) this.setShift(want);
    });
  }
  private setShift(ms: number) { this.shift = ms; localStorage.setItem(SHIFT, String(Math.round(ms))); }
  /** The family's clock, in ms: the same in every browser. */
  now() { return Date.now() + this.shift; }

  /** Into the family's world, as this player. Without internet the child plays alone. */
  async enter(name: string) {
    if (this.me.name === name && this.meet) return; this.meet?.close(); this.meet = null; for (const f of [...this.friends.values()]) this.left(f);
    this.replaced = false; Object.assign(this.me, { name, born: Date.now() }); this.have.clear(); this.known = !server.online; if (!server.online) return;
    this.lock = await homeLock(); if (this.me.name !== name) return;
    const m = (this.meet = new Meeting(this.lock, this.me));
    m.onHi = (l) => this.joined(l); m.onBye = (l) => { const f = this.friends.get(l.hello.id); if (f) this.left(f); };
    m.onSay = (l, x) => { const f = this.friends.get(l.hello.id), q = x as Msg; if (f && q && typeof q.m === 'string') for (const e of this.ears.get(q.m) ?? []) e(q.d, f); };
    m.onQuick = (l, b) => { const f = this.friends.get(l.hello.id); if (f) this.onQuick(f, b); };
    void this.fetchWorld();
  }
  leaveWorld() { this.meet?.close(); this.meet = null; }
  private joined(l: Link) {
    const h = l.hello; if (typeof h.name !== 'string' || !h.name || tidyName(h.name) !== h.name) return; // (names are put into the page)
    if (h.name === this.me.name) { if (h.born > this.me.born || h.born === this.me.born && h.id > this.me.id) { this.replaced = true; this.leaveWorld(); this.onReplaced(); } return; } // (the older window goes away by itself)
    const f: Friend = { id: h.id, name: h.name, born: h.born, build: h.build, link: l, asleep: false, ahead: null, best: 1e4 }; this.friends.set(f.id, f);
    this.tell('all', { words: [...this.words], have: [...this.have].filter(([, w]) => w.by === this.me.id).map(([k, w]) => [k, w.t]), asleep: this.asleep }, f);
    if (h.build > this.me.build && this.me.build) this.onNewer(); this.pingT = 0; this.onJoin(f);
  }
  private left(f: Friend) { if (!this.friends.delete(f.id)) return; for (const [k, w] of this.have) if (w.by === f.id) this.have.delete(k); this.onLeft(f); }

  // ---------- telling ----------
  on(m: string, f: (d: any, from: Friend) => void) { let l = this.ears.get(m); if (!l) this.ears.set(m, (l = [])); l.push(f); }
  tell(m: string, d?: unknown, to?: Friend) { const x: Msg = { m, d }; if (to) to.link.say(x); else for (const f of this.friends.values()) f.link.say(x); }
  move(b: Uint8Array<ArrayBuffer>) { this.meet?.move(b); }
  private pingT = 0;
  /** once a frame */
  update() { const now = performance.now(); if (now > this.pingT && this.friends.size) { this.pingT = now + 5000; this.tell('ping', Date.now()); } }

  // ---------- who leads ----------
  /** The one who has been here longest and is awake; null = we do. */
  get lead(): Friend | null { let l: Friend | null = null, b = this.asleep ? Infinity : this.me.born, id = this.me.id; for (const f of this.friends.values()) if (!f.asleep && (f.born < b || f.born === b && f.id < id)) { l = f; b = f.born; id = f.id; } return l; }
  get leading() { return !this.lead; }

  // ---------- what lasts ----------
  /** Something about the world that lasts, for everybody and for tomorrow. `f` hears it now (if there is something) and whenever it changes. */
  word<T>(key: string, f: (v: T, own: boolean) => void) { this.wordEars.set(key, f); const w = this.words.get(key); if (w) f(w.v as T, false); }
  get<T>(key: string) { return this.words.get(key)?.v as T | undefined; }
  put(key: string, v: unknown) { const w: Word = { v, t: Math.max(this.now(), (this.words.get(key)?.t ?? 0) + 1), by: this.me.id }; this.hear(key, w, true); this.tell('word', [key, w]); this.sendWorld(); }
  private hear(key: string, w: Word, own: boolean) { const o = this.words.get(key); if (o && (o.t > w.t || o.t === w.t && o.by >= w.by)) return; this.words.set(key, w); try { localStorage.setItem(WORLD, JSON.stringify(Object.fromEntries(this.words))); } catch { /* no space: it is online too */ } if (JSON.stringify(o?.v) !== JSON.stringify(w.v)) this.wordEars.get(key)?.(w.v, own); }
  /** what is online was read (or there is nothing to wait for): only then a word that only grows may be put */ known = false;
  private worldT: ReturnType<typeof setTimeout> | null = null; private worldV = 0;
  private async fetchWorld() { try { const l = this.lock!, r = await server.read(l.fam, await l.id('/world')); this.worldV = r?.v ?? 0; const all = r?.body ? await unseal<[string, Word][]>(l, r.body) : []; for (const [k, w] of all) this.hear(k, w, false); this.known = true;
    const there = new Map(all); if ([...this.words].some(([k, w]) => (there.get(k)?.t ?? 0) < w.t)) this.sendWorld(); /* said while there was no internet, or before this browser was in the family's world */ return true; } catch { return false; } }
  private sendWorld() { this.untold = true; if (this.worldT || !this.lock || !server.online) return; this.worldT = setTimeout(() => void this.writeWorld(), 4000); }
  /** True when all of it is online (when not, the next change takes it along). */
  private async writeWorld() {
    if (this.worldT) clearTimeout(this.worldT); this.worldT = null; const l = this.lock; if (!l) return false; this.untold = false;
    try { for (let i = 0; i < 3; i++) { const v = await server.write(l.fam, await l.id('/world'), this.worldV, await seal(l, [...this.words])); if (v) { this.worldV = v; return true; } if (!(await this.fetchWorld())) break; } } catch { /* no internet */ } this.untold = true; return false;
  }
  /** Before this browser quits the family: what the world is like goes online now. */
  async allTold() { return !this.untold || this.writeWorld(); } private untold = false;

  // ---------- what only one can have ----------
  /** Take it (a car, a seat). False when somebody has it. */
  take(key: string) { const w = this.have.get(key); if (w && w.by !== this.me.id) return false; if (!w) { const t = this.now(); this.have.set(key, { by: this.me.id, t }); this.tell('take', [key, t]); } return true; }
  leave(key: string) { if (this.have.get(key)?.by !== this.me.id) return; this.have.delete(key); this.tell('drop', key); }
  /** this browser has it */ mine(key: string) { return this.have.get(key)?.by === this.me.id; }
  /** at a table (net/table.ts): this child, or with `both` this child and somebody else at the same one */ sits(both = false) { const l = [...this.have].filter(([k]) => k.startsWith('play:')), key = (k: string) => k.slice(0, k.lastIndexOf(':')); return l.some(([k, w]) => w.by === this.me.id && (!both || l.some(([q, v]) => v.by !== w.by && key(q) === key(k)))); }
  /** who has something of this kind, the first one first */ holders(pre: string) { return [...this.have].filter(([k]) => k.startsWith(pre)).map(([key, w]) => ({ key, by: w.by, t: w.t })).sort((a, b) => a.t - b.t || (a.by < b.by ? -1 : 1)); }
  /** the friend who has it */
  whose(key: string) { const w = this.have.get(key); return w && w.by !== this.me.id ? this.friends.get(w.by) ?? null : null; }
  private taken(key: string, by: string, t: number) { const w = this.have.get(key); if (w && w.by !== by && (w.t < t || w.t === t && w.by < by)) return; this.have.set(key, { by, t }); if (w?.by === this.me.id) this.onLost(key); }
}
