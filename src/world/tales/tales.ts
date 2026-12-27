// The mini adventures: monsters with a yellow star over their head who need help. One can be played
// at any time, also in the middle of a big mission (which waits). The first win gives a trophy, and
// it can be played again as often as the child likes. The stories are in one.ts, two.ts and so on.
// The two play them together (both.ts): when one begins, the other one gets a card and may come along, or walks up to
// the same monster and helps, also in the middle.
import * as THREE from 'three';
import type { Usable } from '../interiors';
import { Cast, Mold, pick, PI, Stage, V, type Actor, type StageTools } from './stage';
import { label } from './stage';
import { fillCast } from './who';
import { TALES, type TaleId } from './list';
import { ONE, type Play, type Plays } from './one';
import { TWO } from './two';
import { THREE_TALES } from './three';
import { FOUR } from './four';
import { say } from '../../audio/voice';
import { decoMat } from '../year/deco';
import { Both, type Figure } from './both';
import { dice } from '../../net/story';
import type { Friend } from '../../net/team';
import type { Place } from '../../ui/map';

const PLAYS: Plays = { ...ONE, ...TWO, ...THREE_TALES, ...FOUR };
/** a golden cup with the adventure's picture on it */
export function cup(icon: string) {
  const g = new THREE.Group(), q = new Mold(), gold = 0xffc21f; q.box(0.5, 0.16, 0.5, 0x5a3418, 0, 0.08, 0).box(0.42, 0.1, 0.42, 0x7a4a24, 0, 0.2, 0).spin([[0.16, 0.25], [0.06, 0.32], [0.06, 0.46], [0.16, 0.52], [0.3, 0.72], [0.36, 1.05], [0.31, 1.05], [0.26, 0.76], [0, 0.6]], gold, 0, 0, 0, { seg: 26, g: 0.25 }).tor(0.355, 0.03, 0xffe58a, 0, 1.05, 0, { rx: PI / 2, n: 28, g: 0.3 }); for (const s of [-1, 1]) q.tor(0.15, 0.035, gold, s * 0.4, 0.83, 0, { n: 16, g: 0.2 });
  const m = new THREE.Mesh(q.geo(), decoMat()); m.castShadow = true; g.add(m); for (const s of [1, -1]) { const l = label(icon, 0.34, 0.34, null); l.position.set(0, 0.82, s * 0.36); l.rotation.y = s > 0 ? 0 : PI; g.add(l); } g.traverse((o) => { o.userData.noCollide = true; }); return g;
}

/** what is needed of the friend: their figure, and a way to call them */
export interface TaleFriends { friend(): Friend | null; figure(f: Friend): Figure | undefined; /** a card for the friend: come along! */ call(id: TaleId, name: string): void; add(id: TaleId, place: Place, come: () => void): void }
/** where the friend lands who comes along, when the one who asks stands in the water */ const LAND: Partial<Record<TaleId, THREE.Vector3>> = { whale: V(40, 0.6, 556) };

export class Tales {
  readonly cast: Cast; readonly stage: Stage; private u: Usable = { p: V(), reach: 4, verb: () => '', use: () => {} }; private asking = false; private hosts = new Map<Actor, TaleId>(); /** a trophy was won just now */ onWin: (id: TaleId) => void = () => {}; private cups = new Map<TaleId, THREE.Group>();
  constructor(readonly k: StageTools) {
    this.cast = new Cast(k); fillCast(this.cast); this.stage = new Stage(k, this.cast, 'tale'); for (const [id, p] of Object.entries(PLAYS) as [TaleId, Play][]) this.hosts.set(this.cast.get(p.host), id);
    this.cast.star = (a) => { const id = this.hosts.get(a); return !!id && !this.stage.on && !this.won(id); };
    // one cup stands by from the start, so its paint is known to the graphics card
    for (const t of TALES) if (PLAYS[t.id]) { const c = cup(t.icon); c.visible = false; this.cast.group.add(c); this.cups.set(t.id, c); }
  }
  // ---------- two in one adventure ----------
  private T: TaleFriends | null = null;
  friends(T: TaleFriends) { this.T = T; for (const t of TALES) { const p = PLAYS[t.id]; if (!p) continue; const a = this.cast.get(p.host); T.add(t.id, { name: t.name, icon: t.icon, p: LAND[t.id] ?? a.home!, off: 3.4 }, () => { void this.start(t.id, this.friendIn(t.id) != null); }); } }
  /** the friend plays this one right now */
  private friendIn(id: TaleId) { const f = this.T?.friend(); return f && this.stage.pair?.in(f) === `${id}:1` ? f : null; }
  /** Both browsers roll the same dice in this story: the number of the one who was here first, or the higher one when they begin together. */
  private async seed(S: Stage, id: TaleId) {
    const P = S.pair; let n = P?.marked('seed') || 1 + Math.floor(Math.random() * 1e9); if (P) { const first = !P.marked('seed'); P.mark('seed', n); if (first && this.T?.friend()) { await S.wait(0.5); n = Math.max(n, P.marked('seed')); P.mark('seed', n); } }
    S.same = (what) => dice(`${id}|${n}|${what}`); S.after(() => { delete (S as Partial<Stage>).same; });
  }
  get actors() { return this.cast.all.map((a) => a.g); }
  ready(id: TaleId) { return !!PLAYS[id]; }
  won(id: TaleId) { return !!this.k.learner()?.p.found?.includes(`trophy:${id}`); }
  /** lead the way to the one who needs help */
  leadTo(id: TaleId) { const p = PLAYS[id], t = TALES.find((q) => q.id === id)!; if (!p) return; const a = this.cast.get(p.host); this.k.pick.go({ name: t.name, icon: t.icon, p: a.at }); this.k.ui.toast(`${t.icon} Follow the arrows!`, 2.4); }
  /** the nearest one nobody has helped yet */
  near(p: THREE.Vector3, max: number) { let b: { id: TaleId; a: Actor } | null = null, bd = max; for (const [a, id] of this.hosts) { const d = Math.hypot(a.at.x - p.x, a.at.z - p.z); if (d < bd && !this.won(id) && !a.stage) { bd = d; b = { id, a }; } } return b; }
  get busy() { return !!this.stage.on || this.asking; }

  best(p: THREE.Vector3): { u: Usable; d: number; first?: boolean } | null {
    if (this.stage.on) return this.stage.best(p); if (this.asking || !this.k.learner()) return null; let b: Actor | null = null, bd = 3.6; for (const a of this.hosts.keys()) { const d = Math.hypot(a.at.x - p.x, a.at.z - p.z); if (d < bd && a.show && !a.stage && Math.abs(a.at.y - p.y) < 4) { bd = d; b = a; } } if (!b) return null;
    const a = b; this.u.p.set(a.at.x, a.at.y + a.lift + a.tall + (this.cast.star(a) ? 1.9 : 0.9), a.at.z); const id = this.hosts.get(a)!, f = this.friendIn(id); this.u.verb = () => (f ? `Help ${f.name}` : this.won(id) ? 'Talk' : 'Help'); this.u.name = a.name; this.u.use = () => { void this.start(id, !!f); }; return { u: this.u, d: bd - 1.6 };
  }
  async start(id: TaleId, sure = false) {
    if (this.busy) return; const p = PLAYS[id]!, a = this.cast.get(p.host), t = TALES.find((q) => q.id === id)!;
    if (!sure) { this.asking = true; a.talkT = 4; void say(this.won(id) ? p.again : p.ask, a.voice); const i = await this.k.ui.story(t.icon, `<p style="font-size:26px;font-weight:700;margin:6px 0"><span style="color:#d6336c">${a.name}</span><br>${this.won(id) ? p.again : p.ask}</p>`, [{ text: p.yes }, { text: 'Not now' }], undefined); this.asking = false; if (i !== 0) return; }
    const f = this.friendIn(id); if (f) this.k.ui.toast(`${t.icon} You help ${f.name}!`, 2.4); else if (this.T?.friend()) this.T.call(id, t.name);
    this.k.map.clear(); const ok = await this.stage.run(id, a, async (S) => { const B = new Both(S, (q) => this.T?.figure(q)); await this.seed(S, id); await p.play(S, B); B.pass('end'); await this.trophy(S, id); }); if (ok) this.onWin(id);
  }
  /** the cup comes down from the sky into the child's hands */
  private async trophy(S: Stage, id: TaleId) {
    const L = S.L, f = (L.p.found ??= []), first = !this.won(id), t = TALES.find((q) => q.id === id)!, pl = this.k.player, c = this.cups.get(id)!; S.show(null); if (this.k.how() !== 'foot' && this.k.how() !== 'swim') first && f.push(`trophy:${id}`); else {
      if (first) f.push(`trophy:${id}`); const p = pl.position.clone(), fy = pl.facing, from = S.t; c.visible = true; S.after(() => { c.visible = false; }); pl.act = { emo: 'laugh', cheer: 1 }; S.cheer(4); S.confetti(V(p.x, p.y + 3.4, p.z), 110, 6); this.k.rocket(V(p.x, p.y, p.z)); S.every(() => { c.position.set(pl.position.x, pl.position.y + 2.15 + Math.max(0, 1 - (S.t - from)) * 4, pl.position.z); c.rotation.y = S.t * 2.2; });
      void S.say(S.host!, first ? pick(['You are my hero!', 'This is for you!', 'You earned this!']) : 'Again! You are amazing!').catch(() => {}); await S.film(3.8, (q) => ({ eye: V(p.x + Math.sin(fy + 0.5 - q * 0.12) * 5.2, p.y + 2.1, p.z + Math.cos(fy + 0.5 - q * 0.12) * 5.2), at: V(p.x, p.y + 2.35, p.z) }));
    }
    L.save(); S.coins(first ? 20 : 6); this.k.ui.toast(first ? `🏆 ${t.icon} You won a trophy: ${t.name}! +20 🪙` : `${t.icon} +6 🪙`, 3.4); pl.act = null;
  }
  update(dt: number, out: boolean) { this.stage.update(dt, out); this.cast.update(dt, out); }
}
