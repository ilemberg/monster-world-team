// What missions 3 to 6 share for two children who play the same act: chances that are the same in both browsers,
// something that only one of them has to find, and numbers that both push up.
import type * as THREE from 'three';
import { V, type Actor, type Stage, type Thing } from '../tales/stage';

/** `int`, `pick` and `shuffle` with the same results in both browsers (`what` = a name of its own in this act) */
export function chances(S: Stage, what: string) {
  const r = S.same(what), int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  return { r, int, pick: <T>(l: readonly T[]) => l[int(0, l.length - 1)], shuffle: <T>(l: readonly T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
}
/** a list with the right one at this place, so that both have the same place right with other words on the signs */
export function put<T>(l: readonly T[], right: T, at: number) { const a = l.filter((x) => x !== right); a.splice(at, 0, right); return a; }
/** the friend's name while a friend plays this story (for "Caleb found it!") */
export const pal = (S: Stage) => S.pair?.friend?.name ?? 'Your friend';
/** short words about what the friend just did */
export function told(S: Stage, text: string, at?: { x: number; y: number; z: number }) { S.k.ui.toast(`🙌 ${pal(S)} ${text}`, 2.4); if (at) S.sparkle(V(at.x, at.y + 1.2, at.z), 24); }
/** Like `S.choose`, but the right one counts for both: the number that was taken, and whether the friend was the one who did it. */
export async function find(S: Stage, key: string, l: Thing[], right: number): Promise<{ i: number; friend: boolean }> {
  let hit = -1, friend = false; const P = S.pair; S.quizNow = right; S.things = l.map((q, i) => ({ ...q, on: () => { hit = i; } }));
  await S.until(() => { if (hit < 0 && P?.marked(key)) { hit = right; friend = true; } return hit >= 0; }); S.things = []; S.quizNow = null; if (hit === right) P?.mark(key); return { i: hit, friend };
}
/** The friend's numbers of this act, kept when the friend leaves: what was done together stays done. */
export function kept(S: Stage) { const m = new Map<string, number>(); return (k: string) => { const v = S.pair?.marked(k) ?? 0, w = Math.max(m.get(k) ?? 0, v === Infinity ? 0 : v); m.set(k, w); return w; }; }
/** Both push the same number up. `n` = by both (the friend's part stays when they leave). */
export function pool(S: Stage, key: string) { const far = kept(S); let own = 0; return { add(n = 1) { own += n; S.pair?.add(key, n); }, get mine() { return own; }, get theirs() { return far(key); }, get n() { return own + far(key); } }; }

/** the friend's child as it stands in this picture (set in main.ts) */
type Figure = { readonly pos: THREE.Vector3; readonly facing: number; readonly kid: { g: THREE.Object3D }; place: ((m: any) => void) | null }; let figures: (id: string) => Figure | null = () => null;
export const setFigures = (f: typeof figures) => { figures = f; };
export const figure = (S: Stage) => { const b = S.pair?.here; return b ? figures(b.f.id) : null; };
/** which side is ours when both are put somewhere: -1 or 1 (0 when alone) */
export const side = (S: Stage) => (S.mate ? (S.pair!.lead ? -1 : 1) : 0);

/** what of a list our child may do next */
export interface Jobs { /** it is done, by whom ever */ done(i: number): boolean; /** the friend is at it right now */ theirs(i: number): boolean; /** how many are done */ readonly n: number; /** how many our child did */ readonly own: number; readonly full: boolean; /** what nobody does or did yet */ free(): number[]; take(i: number): void; finish(i: number): void;
  /** Waits until our child takes one of the free ones (`thing` = where and how); -1 = all are done. `idle` is told when only the friend has something to do. */ next(thing: (i: number) => Thing, goal: () => void, idle: () => void): Promise<number> }
/** A list of things that two share: what one has taken the other one leaves alone, unless they stand about for too long.
 *  Marks: 1 = at it, 2 = done. In a later act the friend has done everything. */
export function jobs(S: Stage, key: string, count: number): Jobs {
  const far = kept(S), mine = new Set<number>(), k = (i: number) => key + i, all = Array.from({ length: count }, (_, i) => i);
  const J: Jobs = {
    done: (i) => mine.has(i) || far(k(i)) >= 2 || S.pair?.marked(k(i)) === Infinity, theirs: (i) => { const P = S.pair, b = P?.here; return !!b && b.idle < SLOW && P!.marked(k(i)) === 1; }, get n() { return all.filter(J.done).length; }, get own() { return mine.size; }, get full() { return all.every(J.done); }, free: () => all.filter((i) => !J.done(i) && !J.theirs(i)),
    take: (i) => { S.pair?.mark(k(i), 1); }, finish: (i) => { mine.add(i); S.pair?.mark(k(i), 2); },
    async next(thing, goal, idle) {
      let hit = -1, was = ''; await S.until(() => { if (hit >= 0 || J.full) return true; const f = J.free(), w = f.join() || '-'; if (w !== was) { was = w; S.things = f.map((i) => ({ ...thing(i), on: () => { hit = i; } })); if (f.length) goal(); else idle(); } return false; }); S.things = []; if (hit >= 0) J.take(hit); return hit;
    },
  }; return J;
}
/** so long (seconds without a step forward) the friend may think about something before our child may do it for them */
export const SLOW = 25;
/** may our child do one more of a shared number, or is it the friend's turn to do some? `most` = so many alone */
export const mayMore = (S: Stage, mine: number, most: number) => { const b = S.pair?.here; return !b || mine < most || b.idle > SLOW; };
/** An actor goes behind the friend's child in our picture, as number `n` of the row (behind our own child: `chain`). */
export function row(S: Stage) {
  const trail: THREE.Vector3[] = [], l: Actor[] = []; const off = S.every(() => {
    const f = figure(S); if (!f) return; const a = trail[0]; if (!a || a.distanceTo(f.pos) > 25) { trail.length = 0; trail.push(f.pos.clone()); } else if (a.distanceTo(f.pos) > 0.3) { trail.unshift(f.pos.clone()); if (trail.length > 60) trail.pop(); }
    l.forEach((q, n) => { const want = 1.5 + n * 1.25, i = Math.round(want / 0.3), t = trail[i] ?? V(f.pos.x - Math.sin(f.facing) * want, f.pos.y, f.pos.z - Math.cos(f.facing) * want), d = Math.hypot(t.x - q.at.x, t.z - q.at.z); q.side = q.chain = null; if (d > 25) { q.at.copy(t); q.path = []; } else if (d > 0.35) { q.path = [t.clone()]; q.speed = Math.min(13, 1.5 + d * 3); } });
  });
  return { /** joins the row */ add(a: Actor) { if (!l.includes(a)) l.push(a); }, drop(a: Actor) { const i = l.indexOf(a); if (i >= 0) l.splice(i, 1); a.path = []; }, get all() { return [...l]; }, off };
}
/** Puts the friend's child in a seat of our picture, each frame (`f` = where, the same numbers as `kid.seat`, null = where they say they are): what they sit on moves a little differently here. */
export function seatPal(S: Stage, f: () => { x: number; y: number; z: number; facing: number } | null) {
  let on: Figure | null = null; const put = (m: Figure) => { const q = f(); if (!q) return; m.kid.g.position.set(q.x, q.y - 0.82, q.z); m.kid.g.rotation.set(0, q.facing, 0); m.pos.copy(m.kid.g.position); }, free = () => { if (on?.place === put) on.place = null; on = null; };
  const off = S.every(() => { const m = figure(S); if (m !== on) { free(); on = m; } if (on && !on.place) on.place = put; }); S.after(free); return () => { off(); free(); };
}
