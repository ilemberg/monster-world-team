// Surprises: now and then something simply happens to the child, without a question first. A thief
// grabs a sock and runs, somebody shouts "Tag!", a monster in a bathtub takes the child along, a friend
// hides, five ducklings think the child is their mother. One comes every 20 to 40 minutes of play
// (`EVERY`), only while the child is on foot outside with nothing else going on. They are played on the
// stage of the mini adventures (tales/stage.ts), so everything that waits for those waits for these too.
// Nobody can lose: what was stolen always comes back, and whoever does not want to play walks away.
import { own } from '../net/home';
import * as THREE from 'three';
import { thin } from '../engine/thin';
import { sfx } from '../audio/sfx';
import type { Tales } from './tales/tales';
import { monster, Mold, pick, PI, rand, shuffle, TAU, V, type Actor, type Rig, type Stage, type StageTools } from './tales/stage';
import { eye } from './tales/rigs';
import { decoMat } from './year/deco';
// @ts-ignore preview code is plain JS
import { riverDist, roadY } from './v2/geo.js';

export type SurpriseId = 'thief' | 'tag' | 'ride' | 'hide' | 'ducks';
const ALL: SurpriseId[] = ['thief', 'tag', 'ride', 'hide', 'ducks'];
/** minutes of play between two of them: at least, at most */
const EVERY = [20, 40];
/** `?surprise` in the address: one every half a minute, to try them out */
const QUICK = typeof location !== 'undefined' && /[?&]surprise\b/.test(location.search);
const COINS = 5, B = 44;

export interface SurpriseTools {
  /** cars in the streets, moving and parked: the bathtub hops over them */ cars(): { x: number; z: number; y: number }[];
  /** whatever is under the feet goes away (board, skates) */ feet(): void;
}

type P3 = { x: number; y: number; z: number };
const flat = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), smooth = (u: number) => u * u * (3 - 2 * u);

/** A round yellow duck; `s` = how big. */
function duck(s: number, coat: number, bow = false): Rig {
  const g = new THREE.Group(), b = new THREE.Group(), q = new Mold(); g.add(b); b.scale.setScalar(s);
  q.ball(0.34, coat, 0, 0.42, -0.05, { sy: 0.86, sz: 1.25, seg: 16 }).ball(0.14, coat, 0, 0.55, -0.48, { sz: 1.2, rx: 0.6 }).ball(0.24, coat, 0, 0.86, 0.2, { seg: 16 }).ball(0.12, 0xff9a2e, 0, 0.8, 0.45, { sx: 1.1, sy: 0.35, sz: 1.2 }).ball(0.05, coat, 0, 1.1, 0.16, { sy: 1.8, rx: -0.4 });
  eye(q, -0.1, 0.92, 0.36, 0.065); eye(q, 0.1, 0.92, 0.36, 0.065); if (bow) { for (const k of [-1, 1]) q.ball(0.11, 0xff5ca8, k * 0.11, 1.12, 0.12, { sy: 0.8, sz: 0.5 }); q.ball(0.055, 0xffffff, 0, 1.12, 0.15); }
  const part = (m: Mold, x: number, y: number, z: number, to: THREE.Object3D = b) => { const o = new THREE.Mesh(m.geo(), decoMat()); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o; }; part(q, 0, 0, 0);
  const wing = (k: number) => part(new Mold().ball(0.2, coat, 0, -0.08, -0.05, { sx: 0.35, sy: 0.8, sz: 1.2 }), k * 0.33, 0.52, -0.05), foot = (k: number) => part(new Mold().ball(0.1, 0xff9a2e, 0, 0, 0.05, { sy: 0.35, sz: 1.4 }), k * 0.13, 0.04, 0.02), L = wing(-1), R = wing(1), l = foot(-1), r = foot(1);
  return { g, top: 1.2 * s, size: 0.45 * s, seed: 700 + s * 10 + Math.random(), pose(t, p) {
    const w = p.walk ? 1 : 0, k = (p.step ?? 0) * 2.4, c = p.cheer ?? 0, h = p.hop ?? 0; b.position.y = h + c * Math.abs(Math.sin(t * 9)) * 0.25; b.rotation.z = w * Math.sin(k) * 0.24 + Math.sin(t * 1.6) * 0.03; const f = Math.max(c, h > 0.12 ? 1 : 0) * (1.1 + Math.sin(t * 26) * 0.5) + w * 0.15; L.rotation.z = -f; R.rotation.z = f;
    l.position.y = 0.04 + w * Math.max(0, Math.sin(k)) * 0.12; r.position.y = 0.04 + w * Math.max(0, -Math.sin(k)) * 0.12;
  } };
}

/** Somebody on their own legs who runs after the child or away from them, round everything that stands there. */
class Runner {
  dir = 0; v = 0; stride = 0; /** nowhere to go */ stuck = 0; private think = 0; readonly from = V();
  constructor(private W: Surprises, readonly a: Actor) { a.fly = true; this.from.copy(a.at); this.dir = a.yaw; }
  /** `goal` = the way it wants to go; close to `from` it stays anyway when `home` is set */
  step(dt: number, goal: number, speed: number, home = 0) {
    const a = this.a, W = this.W; if ((this.think -= dt) <= 0) {
      this.think = 0.18; let best = -1e9, dir = this.dir, any = false; const far = flat(a.at, this.from), back = Math.atan2(this.from.x - a.at.x, this.from.z - a.at.z);
      for (let i = 0; i < 16; i++) { const q = goal + (i / 16) * TAU, c = W.clear(a.at, q, 6); if (c < 1.1) continue; const s = c * 0.8 + Math.cos(q - goal) * 4 + Math.cos(q - this.dir) * 1.5 + (home && far > home ? Math.cos(q - back) * Math.min(6, (far - home) * 0.4) : 0); if (s > best) { best = s; dir = q; any = true; } }
      this.stuck = any ? 0 : this.stuck + 0.18; if (any) this.want = dir;
    }
    const d = Math.atan2(Math.sin(this.want - this.dir), Math.cos(this.want - this.dir)); this.dir += clamp(d, -dt * 9, dt * 9); this.v += ((this.stuck ? 0 : speed) - this.v) * Math.min(1, dt * 6);
    const s = this.v * dt, x = a.at.x + Math.sin(this.dir) * s, z = a.at.z + Math.cos(this.dir) * s, y = W.floor(x, z, a.at.y); if (y == null || Math.abs(y - a.at.y) > 0.9 || !W.dry(x, z, y)) { this.think = 0; this.v *= 0.5; this.want = this.dir + PI * 0.6; } else { a.at.x = x; a.at.z = z; a.at.y += (y - a.at.y) * Math.min(1, dt * 14); }
    a.look = this.dir; this.stride += dt * this.v * 1.7; return this.v;
  }
  private want = 0;
  /** the legs, for its pose */ get legs() { return { step: this.stride, walk: this.v, hop: this.v > 0.6 ? Math.abs(Math.sin(this.stride)) * 0.2 : 0 }; }
}

/** where the bathtub goes, one point a metre, round and back to the start */
interface Way { p: THREE.Vector3[]; /** how high it flies (0 = on the street) */ high: number }

export class Surprises {
  /** seconds of play until the next one */ left = 0; private who = ''; private saveT = 0; private calm = 0; private bag: SurpriseId[] = []; private ray: InstanceType<StageTools['RAPIER']['Ray']>; private flags: number;
  private loot: { m: THREE.Mesh; name: string; icon: string }[]; private bushes: THREE.Mesh[]; private tub: THREE.Group; private wheels: THREE.Mesh; private gold: THREE.InstancedMesh; private m4 = new THREE.Matrix4();
  private thief: Actor; private tagger: Actor; private driver: Actor; private hider: Actor; private mother: Actor; private kids: Actor[];
  /** for tests: what is going on */ now: SurpriseId | null = null;

  constructor(private T: Tales, private S2: SurpriseTools) {
    const k = T.k, c = T.cast; this.ray = new k.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.flags = k.RAPIER.QueryFilterFlags.ONLY_FIXED | k.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
    const wear = (r: Rig, f: (q: Mold, top: number, eyeY: number) => void) => { const q = new Mold(); f(q, r.m.top, r.m.eyeY); const m = new THREE.Mesh(q.geo(), decoMat()); m.castShadow = true; r.m.inner.add(m); return r; };
    this.thief = c.add('swipe', 'Swipe', '🥷', wear(monster({ color: 0x8a93b8, shape: 'pear', eyes: 2, top: 'ears', teeth: 'grin', size: 0.78, pattern: 'stripes', tail: 'cone' }), (q, _t, e) => { q.tor(0.68, 0.2, 0x23263a, 0, e, 0.05, { rx: PI / 2, sz: 1.5, n: 26, seg: 8 }).ball(0.12, 0x23263a, -0.16, e, -0.82).ball(0.2, 0x23263a, -0.3, e - 0.22, -0.9, { sx: 0.5, sy: 1.3, sz: 0.4, rz: -0.4 }).ball(0.2, 0x23263a, 0.02, e - 0.24, -0.9, { sx: 0.5, sy: 1.3, sz: 0.4, rz: 0.3 }); }), undefined, { pitch: 1.5, rate: 1.2 });
    this.tagger = c.add('tagalong', 'Taggy', '🏃', wear(monster({ color: 0x4fd08a, shape: 'bean', eyes: 1, top: 'none', teeth: 'one', size: 0.82, pattern: 'spots' }), (q, t) => { q.tor(0.5, 0.09, 0xff4d6d, 0, t - 0.24, 0, { rx: PI / 2, n: 26 }).tor(0.5, 0.04, 0xffffff, 0, t - 0.24, 0, { rx: PI / 2, n: 26, sx: 1.12, sy: 1.12 }); for (let i = 0; i < 5; i++) q.cone(0.12, 0.4, 0x2fae68, 0, t + 0.1 - i * 0.04, 0.2 - i * 0.14, { rx: -0.3 - i * 0.2 }); }), undefined, { pitch: 1.6, rate: 1.2 });
    this.driver = c.add('sudsy', 'Captain Sudsy', '🛁', wear(monster({ color: 0xff8fc7, shape: 'round', eyes: 2, top: 'none', teeth: 'grin', size: 0.72 }), (q, t) => { q.ball(0.5, 0x5ce1ff, 0, t - 0.06, -0.04, { sy: 0.62, seg: 18 }).tor(0.48, 0.07, 0xffffff, 0, t - 0.12, 0, { rx: PI / 2, n: 26 }); for (let i = 0; i < 7; i++) q.ball(0.07, 0xffffff, Math.sin(i * 2.4) * 0.36, t + 0.1 + (i % 2) * 0.06, Math.cos(i * 2.4) * 0.34); }), undefined, { pitch: 1.15, rate: 1.15, who: 'captain' });
    this.hider = c.add('peekie', 'Peekie', '🙈', monster({ color: 0xffb03a, shape: 'egg', eyes: 3, top: 'antenna', teeth: 'fang', size: 0.76, fur: true }), undefined, { pitch: 1.8, rate: 1.15 });
    this.mother = c.add('quackmama', 'Mama Duck', '🦆', duck(1.5, 0xf6f2e6, true), undefined, { pitch: 1.2, rate: 1, who: 'she' });
    this.kids = Array.from({ length: 5 }, (_, i) => c.add('quack' + i, 'Duckling', '🐥', duck(0.55 + (i % 2) * 0.07, 0xffd83a), undefined, { pitch: 1.9, rate: 1.3 }));
    // everything they need is made now, so nothing has to be built in the middle of the game
    const put = (q: Mold) => { const m = new THREE.Mesh(q.geo(), decoMat()); m.castShadow = true; m.visible = false; m.userData.noCollide = true; c.group.add(m); return m; };
    this.loot = [
      { name: 'smelly sock', icon: '🧦', m: put(new Mold().cyl(0.17, 0.16, 0.5, 0xffffff, 0, 0.42, 0, { seg: 14 }).ball(0.19, 0xff4d6d, 0, 0.13, 0.02, { seg: 14 }).ball(0.17, 0xffffff, 0, 0.12, 0.2, { sz: 1.2, seg: 14 }).ball(0.15, 0xff4d6d, 0, 0.12, 0.36, { seg: 14 }).cyl(0.176, 0.174, 0.09, 0x3d8bff, 0, 0.5, 0, { seg: 14 }).cyl(0.176, 0.172, 0.09, 0xff4d6d, 0, 0.35, 0, { seg: 14 })) },
      { name: 'sandwich', icon: '🥪', m: put((() => { const q = new Mold(), tri = [[-0.36, -0.2], [0.36, -0.2], [0, 0.36]]; q.slab(tri, 0.1, 0xf0c98a, 0, 0.3, -0.13, { bevel: 0.03 }).slab(tri, 0.1, 0xf0c98a, 0, 0.3, 0.13, { bevel: 0.03 }).slab([[-0.4, -0.22], [0.4, -0.22], [0, 0.4]], 0.05, 0x6fce4a, 0, 0.3, -0.04).slab([[-0.38, -0.23], [0.38, -0.23], [0, 0.36]], 0.05, 0xff5a4a, 0, 0.3, 0.04); return q; })()) },
      { name: 'rubber duck', icon: '🦆', m: put(new Mold().ball(0.26, 0xffd83a, 0, 0.24, -0.04, { sy: 0.8, sz: 1.2, seg: 16 }).ball(0.18, 0xffd83a, 0, 0.54, 0.12, { seg: 16 }).ball(0.09, 0xff8a2e, 0, 0.5, 0.31, { sy: 0.4, sz: 1.2 }).ball(0.035, 0x1d1d2b, -0.08, 0.59, 0.27).ball(0.035, 0x1d1d2b, 0.08, 0.59, 0.27)) },
    ];
    const leaves = () => { const q = new Mold(); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.2; q.ball(0.5, i % 2 ? 0x3f9e42 : 0x57b84f, Math.sin(a) * r, 0.45 + (i % 5) * 0.23, Math.cos(a) * r, { seg: 9 }); } for (let i = 0; i < 9; i++) q.ball(0.09, [0xff5ca8, 0xffd83a, 0xffffff][i % 3], Math.sin(i * 0.7) * 1.18, 0.5 + (i % 4) * 0.22, Math.cos(i * 0.7) * 1.18, { seg: 6 }); return q; };
    { const m = put(leaves()); this.bushes = [m, ...Array.from({ length: 4 }, () => { const o = new THREE.Mesh(m.geometry, m.material); o.castShadow = true; o.visible = false; o.userData.noCollide = true; c.group.add(o); return o; })]; }
    // the bathtub: a rim, foam, taps and four little wheels
    const tub = (this.tub = new THREE.Group()), q = new Mold(), W = 0xf4f8ff; q.spin([[0, 0.2], [0.5, 0.2], [0.72, 0.4], [0.8, 0.86], [0.88, 0.92], [0.8, 0.96], [0.72, 0.86], [0.6, 0.45], [0, 0.4]], W, 0, 0, 0, { sz: 1.75, seg: 30 }).tor(0.845, 0.05, 0xff5ca8, 0, 0.93, 0, { rx: PI / 2, sy: 1.75, n: 36 });
    for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * 0.62; q.ball(0.17 + (i % 3) * 0.04, i % 4 ? 0xffffff : 0xdff3ff, Math.sin(a) * r, 0.82, Math.cos(a) * r * 1.75, { sy: 0.7, seg: 8 }); }
    q.cyl(0.05, 0.05, 0.45, 0xffc928, 0, 1.1, 1.36).tube([[0, 1.3, 1.36], [0, 1.42, 1.25], [0, 1.36, 1.08]], 0.05, 0xffc928).ball(0.09, 0xff4d6d, -0.17, 1.12, 1.36).ball(0.09, 0x3d8bff, 0.17, 1.12, 1.36).box(0.4, 0.05, 0.05, 0xffc928, 0, 1.12, 1.36); for (const s of [-1, 1]) q.ball(0.15, 0xffffff, s * 0.38, 0.66, 1.2, { seg: 14 }).ball(0.08, 0x1d1d2b, s * 0.38, 0.67, 1.32);
    const body = new THREE.Mesh(q.geo(), decoMat()), w = new Mold(); for (const x of [-0.72, 0.72]) for (const z of [-0.85, 0.85]) w.cyl(0.27, 0.27, 0.16, 0x2a2a35, x, 0.27, z, { rz: PI / 2, seg: 16 }).cyl(0.13, 0.13, 0.18, 0xffc928, x, 0.27, z, { rz: PI / 2, seg: 10 }); this.wheels = new THREE.Mesh(w.geo(), decoMat()); body.castShadow = this.wheels.castShadow = true; tub.add(body, this.wheels); tub.visible = false; tub.traverse((o) => { o.userData.noCollide = true; }); c.group.add(tub);
    this.gold = new THREE.InstancedMesh(new Mold().ball(0.34, 0xffc21f, 0, 0, -0.05, { sy: 0.8, sz: 1.2, seg: 12, g: 0.4 }).ball(0.23, 0xffd23f, 0, 0.38, 0.16, { seg: 12, g: 0.4 }).ball(0.11, 0xff8a2e, 0, 0.34, 0.4, { sy: 0.4, sz: 1.2 }).ball(0.045, 0x1d1d2b, -0.1, 0.45, 0.35, { seg: 6 }).ball(0.045, 0x1d1d2b, 0.1, 0.45, 0.35, { seg: 6 }).geo(), decoMat(), 14); this.gold.count = 0; this.gold.frustumCulled = false; this.gold.userData.noCollide = this.gold.userData.noHide = true; c.group.add(this.gold);
  }

  // ---------- the ground here ----------
  /** how high one stands here, looked for from `y` (so it works on islands, bridges and stairs) */
  floor(x: number, z: number, y: number, up = 1.6, down = 5): number | null { const o = this.ray.origin, d = this.ray.dir; o.x = x; o.y = y + up; o.z = z; d.x = 0; d.y = -1; d.z = 0; const h = this.T.k.world.castRay(this.ray, up + down, true, this.flags, undefined, undefined, undefined, (c) => !thin.has(c.handle)); return h ? y + up - h.timeOfImpact : null; }
  dry(x: number, z: number, y: number) { return this.T.k.free(x, z) && !(this.T.k.sea(x, z) && y < -0.9); }
  /** how far one can run this way (`max` at most) */
  clear(p: P3, a: number, max: number) {
    const o = this.ray.origin, d = this.ray.dir, sx = Math.sin(a), sz = Math.cos(a); o.x = p.x; o.y = p.y + 0.75; o.z = p.z; d.x = sx; d.y = 0; d.z = sz; const h = this.T.k.world.castRay(this.ray, max, true, this.flags); let c = h ? h.timeOfImpact - 0.5 : max, y = p.y;
    for (const r of [1.3, 2.6, 4.2, max]) { if (r > c) break; const f = this.floor(p.x + sx * r, p.z + sz * r, y); if (f == null || Math.abs(f - y) > 0.9 || !this.dry(p.x + sx * r, p.z + sz * r, f)) { c = r - 1.3; break; } y = f; } return c;
  }
  /** can one walk straight from here to there? the height at the end, or null */
  private line(p: P3, x: number, z: number): number | null { const L = Math.hypot(x - p.x, z - p.z), a = Math.atan2(x - p.x, z - p.z); let y = p.y; for (let r = 0; r < L; r += 1.5) { const q = { x: p.x + Math.sin(a) * r, y, z: p.z + Math.cos(a) * r }; if (this.clear(q, a, Math.min(1.6, L - r)) < Math.min(1.4, L - r - 0.55)) return null; const f = this.floor(p.x + Math.sin(a) * Math.min(L, r + 1.5), p.z + Math.cos(a) * Math.min(L, r + 1.5), y); if (f == null) return null; y = f; } return y; }
  /** a spot between `r0` and `r1` from here that one can walk to; `yaw` = roughly this way */
  spot(p: P3, r0: number, r1: number, away: P3[] = [], gap = 5, yaw: number | null = null) { for (let i = 0; i < 90; i++) { const a = yaw == null ? rand(0, TAU) : yaw + rand(-1, 1) * (0.3 + i * 0.04), r = rand(r0, r1), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (away.some((q) => Math.hypot(q.x - x, q.z - z) < gap)) continue; const y = this.line(p, x, z); if (y != null) return V(x, y, z); } return null; }
  /** enough room round the child to run about */
  private roomy() { const p = this.T.k.player.position, f = this.floor(p.x, p.z, p.y); if (f == null || Math.abs(f - p.y) > 0.5) return false; let n = 0; for (let i = 0; i < 12; i++) if (this.clear(p, (i / 12) * TAU, 6) > 5) n++; return n >= 7; }

  // ---------- when ----------
  /** none for at least this many minutes (something else big just happened) */
  hush(minutes: number) { this.left = Math.max(this.left, minutes * 60); }
  private key() { return own(`mw.surprise.${this.who}`); }
  private save() { this.saveT = 10; if (QUICK) return; try { localStorage.setItem(this.key(), JSON.stringify({ left: Math.round(this.left), bag: this.bag })); } catch { /* then it only counts until the game is closed */ } }
  private load(name: string) { this.who = name; this.left = this.again(); this.bag = []; if (QUICK) return; try { const q = JSON.parse(localStorage.getItem(this.key()) ?? 'null'); if (q && q.left >= 0) { this.left = Math.min(EVERY[1] * 60, Math.max(120, q.left)); this.bag = (q.bag ?? []).filter((b: SurpriseId) => ALL.includes(b)); } } catch { /* a new count */ } }
  private again() { return QUICK ? 30 : rand(EVERY[0], EVERY[1]) * 60; }
  /** Every frame. `free`: the child is on foot outside and nothing else is going on. */
  update(dt: number, free: boolean) {
    const L = this.T.k.learner(); if (!L) return; if (L.p.name !== this.who) this.load(L.p.name); if (this.now) return;
    this.left = Math.max(0, this.left - dt); if ((this.saveT -= dt) <= 0) this.save(); this.calm = free ? this.calm + dt : 0; if (this.left > 0 || this.calm < 4 || this.T.busy) return;
    this.calm = 1; if (!this.roomy()) return; if (!this.bag.length) this.bag = shuffle(ALL); for (const id of this.bag) if (this.fits(id)) { void this.start(id); return; }
  }
  private way: Way | null = null;
  private fits(id: SurpriseId) { if (id !== 'ride') return true; this.way = this.street() ?? this.sky(); return !!this.way; }

  /** One of them, now. */
  async start(id: SurpriseId) {
    const T = this.T; if (T.busy || !T.k.learner()) return false; if (id === 'ride' && !this.way && !this.fits(id)) return false; this.now = id; this.bag = this.bag.filter((b) => b !== id); this.left = this.again(); this.save(); const S = T.stage, play = { thief: this.steal, tag: this.tag, ride: this.ride, hide: this.hide, ducks: this.follow }[id];;
    return S.run('surprise:' + id, null, async (s) => { s.bye = '👋 See you next time!'; s.after(() => this.tidy()); await play.call(this, s); });
  }
  /** it is over, however it ended (a story that is stopped in the middle never comes to its last line) */
  private tidy() { this.now = null; this.way = null; this.runner = null; this.spotNow = null; this.left = QUICK ? 30 : Math.max(this.left, EVERY[0] * 60); this.save(); for (const l of this.loot) { l.m.visible = false; this.T.cast.group.add(l.m); } for (const b of this.bushes) b.visible = false; this.tub.visible = false; this.gold.count = 0; }
  private smoke(S: Stage, p: P3) { S.puff(V(p.x, p.y + 0.7, p.z), 26, [0xffffff, 0xd9d4ff, 0xb9b2e6]); sfx('puff', { at: p }); }
  private leave(S: Stage, a: Actor) { this.smoke(S, a.at); a.show = 0; }
  private pay(S: Stage, icon: string, text: string) { S.coins(COINS); S.k.ui.toast(`${icon} ${text} +${COINS} 🪙`, 2.8); S.confetti(V(S.kid.x, S.kid.y + 1.8, S.kid.z), 50, 4); }
  /** on its feet beside the child: comes from a little way off, running; gives up looking for a way and just appears */
  private async come(S: Stage, a: Actor, speed: number, reach: number) {
    const k = S.k, f = k.player.facing, at = this.spot(S.kid, 11, 16, [], 0, f + pick([-0.5, 0.5])) ?? this.spot(S.kid, 3, 9) ?? S.kid.clone(); a.look = 'kid'; S.bring(a, at.x, at.z, Math.atan2(S.kid.x - at.x, S.kid.z - at.z), at.y); this.smoke(S, at); const r = new Runner(this, a); let t = 0;
    await S.until((dt) => { t += dt; r.step(dt, Math.atan2(S.kid.x - a.at.x, S.kid.z - a.at.z), speed); a.pose = { ...r.legs, emo: 'happy', waveR: 1 }; return flat(a.at, k.where()) < reach || t > 6; });
    if (flat(a.at, S.kid) > reach + 1) { const p = this.spot(S.kid, 1.4, 2.4) ?? S.kid.clone(); this.leave(S, a); await S.wait(0.3); a.at.copy(p); a.show = 1; this.smoke(S, p); } a.pose = {}; a.look = 'kid'; return r;
  }
  /** a step back, so the two do not stand in each other */
  private apart(S: Stage, a: Actor) { const p = S.kid, d = Math.atan2(a.at.x - p.x, a.at.z - p.z); for (let i = 0; i < 9; i++) { const q = d + Math.ceil(i / 2) * (i % 2 ? 0.7 : -0.7); if (this.clear(p, q, 2.6) < 1.9) continue; const y = this.floor(p.x + Math.sin(q) * 1.8, p.z + Math.cos(q) * 1.8, p.y); if (y == null) continue; void a.walk([V(p.x + Math.sin(q) * 1.8, y, p.z + Math.cos(q) * 1.8)], 5); return; } }
  /** The two of them, seen from the side. */
  private two(S: Stage, a: Actor, secs: number) { const k = S.kid.clone(), o = a.at.clone(), m = k.clone().add(o).multiplyScalar(0.5), d = Math.atan2(o.x - k.x, o.z - k.z); let side = d + PI / 2; if (this.clear(m, side, 5) < this.clear(m, side + PI, 5)) side += PI; const r = clamp(this.clear(m, side, 5.4), 2.8, 5); return S.film(secs, (t) => ({ eye: V(m.x + Math.sin(side + 0.25 - t * 0.06) * r, m.y + 1.9, m.z + Math.cos(side + 0.25 - t * 0.06) * r), at: V(m.x, m.y + 1.05, m.z) })); }

  /** `a` runs away from the child until it is caught. It gets tired, trips over its own feet and waits when it is far ahead. */
  private async flee(S: Stage, a: Actor, r: Runner, o: { speed: number; tease: string[]; card: string; max: number; hold?: boolean }) {
    let t = 0, trip = rand(6, 8), down = 0, said = 3, caught = false; r.from.copy(a.at); S.show(o.card); const thing = { p: a.at, reach: 0, arrow: a.tall + 0.9 + (o.hold ? 0.9 : 0) }; S.things = [thing]; this.runner = r;
    await S.until((dt) => {
      const me = S.k.where(), d = flat(a.at, me), wheels = S.k.how() === 'foot' ? 0 : 1.6; t += dt; const cheer = o.hold ? 1 : 0;
      if (d < 1.45 + wheels && Math.abs(me.y - a.at.y) < 2.6 && t > 1.8) { caught = true; return true; } if (t > o.max) return true;
      if (down > 0) { down -= dt; a.pose = { emo: 'wow', lean: 1.15, squash: 0.12, cheer }; if (down <= 0) { trip = rand(4.5, 7); a.pose = {}; } return false; }
      if (d > 15) { r.v = 0; a.look = 'kid'; a.pose = { emo: 'laugh', cheer, waveR: 1, hop: Math.abs(Math.sin(t * 8)) * 0.3 }; if ((said -= dt) <= 0) { said = 7; void S.say(a, pick(o.tease)).catch(() => {}); } return false; }
      if ((trip -= dt) <= 0 && r.v > 1) { down = 1.7; r.v = 0; sfx('thump', { at: a.at }); S.puff(V(a.at.x, a.at.y + 0.3, a.at.z), 14); return false; }
      const tired = clamp(1.12 - t / 80, 0.5, 1); r.step(dt, Math.atan2(a.at.x - me.x, a.at.z - me.z), t < 1.6 ? 14 : o.speed * tired, 26); a.pose = { ...r.legs, emo: d < 5 ? 'wow' : 'laugh', cheer, lean: 0.16 }; return false;
    }); this.runner = null; S.things = []; S.show(null); return caught;
  }
  /** for tests: who is running */ runner: Runner | null = null;

  // ---------- the thief ----------
  private async steal(S: Stage) {
    const a = this.thief, l = pick(this.loot), kid = S.k.player, r = await this.come(S, a, 11, 1.5), up = () => { a.g.add(l.m); l.m.position.set(0, a.rig.top + 0.12, 0.1); l.m.rotation.set(0, 0.5, 0); l.m.visible = true; };
    sfx('swish', { at: a.at }); up(); a.pose = { cheer: 1, emo: 'laugh' }; kid.act = { emo: 'wow', hop: 0.12 }; S.k.cam.kick(0.04, 0.2); S.k.startle(a.at, 9); S.sparkle(V(a.at.x, a.at.y + 1.6, a.at.z), 20); void this.two(S, a, 2.9).catch(() => {});
    await S.say(a, `Hee hee! Your ${l.name} is MINE now!`, -0.3); kid.act = null;
    let caught = false; for (let n = S.math ? 2 : 1; n > 0; n--) {
      caught = await this.flee(S, a, r, { speed: S.math ? 9.7 : 7.2, hold: true, max: 75, card: `🏃 Catch ${a.name}! &nbsp; ${l.icon}`, tease: ['Nah nah! Over here!', 'You can not catch me!', 'I am waiting! Hee hee!'] }); if (!caught) break; S.k.player.knock(0, 0); sfx('boing', { at: a.at });
      if (n > 1) { a.pose = { emo: 'wow', cheer: 1, twist: 0.5 }; void S.say(a, 'Whoa! Too slippery! Try again!').catch(() => {}); let t = 0; await S.until((dt) => { t += dt; r.step(dt, Math.atan2(a.at.x - S.kid.x, a.at.z - S.kid.z), 11, 40); a.pose = { ...r.legs, emo: 'laugh', cheer: 1 }; return t > 1.1; }); }
    }
    // it comes back, whatever happened
    r.v = 0; a.look = 'kid'; this.apart(S, a); a.pose = { emo: caught ? 'laugh' : 'sad' }; const from = V(); l.m.getWorldPosition(from); this.T.cast.group.add(l.m); l.m.position.copy(from); l.m.scale.setScalar(1); const back = async () => { let t = 0; await S.until((dt) => { t += dt / 0.8; const p = S.kid, u = Math.min(1, t), k = V(p.x, p.y + 1.7, p.z); l.m.position.lerpVectors(from, k, u); l.m.position.y += Math.sin(u * PI) * 1.4; l.m.rotation.y += dt * 9; return u >= 1; }); }; const hold = S.every(() => { if (done) { l.m.position.set(S.kid.x, S.kid.y + 1.95, S.kid.z); l.m.rotation.y += 0.05; } }); let done = false;
    void S.say(a, caught ? pick(['Okay, okay! You are too fast! Here!', 'Got me! You run like the wind! Take it back!']) : 'You do not want to run? Okay. Here, you can have it back.').catch(() => {}); await back(); done = true; sfx('find'); kid.act = { emo: 'laugh', cheer: 1 }; this.pay(S, l.icon, `You got your ${l.name} back!`); await S.wait(2.4); kid.act = null;
    a.pose = { waveR: 1, emo: 'happy' }; await S.say(a, pick([`Phew! That ${l.name} is really stinky anyway! Bye!`, 'That was fun! Next time I will be faster! Bye!'])); hold(); l.m.visible = false; this.leave(S, a); await S.wait(0.5);
  }

  // ---------- tag ----------
  private async tag(S: Stage) {
    const a = this.tagger, kid = S.k.player, r = await this.come(S, a, 10, 1.5), hit = () => { sfx('pop', { at: a.at }); S.sparkle(V((a.at.x + S.kid.x) / 2, S.kid.y + 1.2, (a.at.z + S.kid.z) / 2), 26); S.k.cam.kick(0.03, 0.18); };
    hit(); kid.act = { emo: 'wow', hop: 0.15 }; a.pose = { cheer: 1, emo: 'laugh' }; void this.two(S, a, 2.2).catch(() => {}); await S.say(a, 'TAG! You are it! Catch me!', -0.4); kid.act = null;
    const run = () => this.flee(S, a, r, { speed: S.math ? 9.5 : 7, max: 60, card: `🏃 You are it! Tag ${a.name}!`, tease: ['Come and get me!', 'Over here! Hee hee!', 'You are it! You are it!'] });
    let mine = await run(); if (mine) {
      hit(); a.look = 'kid'; this.apart(S, a); a.pose = { emo: 'wow', cheer: 1 }; await S.say(a, 'You got me! Now I am it! Run! Three, two, one...', 0.3);
      // now the other way round
      S.show(`😱 Run away from ${a.name}!`); let t = 0, got = false, rest = 0; r.from.copy(a.at); S.things = [{ p: a.at, reach: 0, arrow: a.tall + 0.9 }]; this.runner = r; const LONG = 22, fast = S.math ? 7.6 : 5.1;
      await S.until((dt) => { t += dt; const me = S.k.where(), d = flat(a.at, me); if (d < 1.3 && Math.abs(me.y - a.at.y) < 1.2 && S.k.how() === 'foot') { got = true; return true; } if (rest > 0) rest -= dt; else if (t % 7 < dt) { rest = 1.1; r.v = 0; } if (rest > 0) { a.look = 'kid'; a.pose = { emo: 'happy', squash: 0.06 + Math.sin(t * 12) * 0.05 }; } else { r.step(dt, Math.atan2(me.x - a.at.x, me.z - a.at.z), d > 14 ? fast * 1.5 : fast); a.pose = { ...r.legs, emo: 'happy', cheer: 0.6 }; } return t > LONG; }); this.runner = null; S.things = []; S.show(null); r.v = 0; a.look = 'kid'; this.apart(S, a);
      if (got) { hit(); a.pose = { cheer: 1, emo: 'laugh' }; await S.say(a, 'Tag! Got you! You are fun to play with!'); } else { a.pose = { emo: 'wow', squash: 0.1 }; await S.say(a, 'Puff, puff! You are too fast for me!'); }
    } else { r.v = 0; a.look = 'kid'; a.pose = { emo: 'happy' }; }
    this.pay(S, '🏃', 'Thanks for playing tag!'); a.pose = { waveR: 1, emo: 'happy' }; await S.say(a, 'Bye bye! See you soon!'); this.leave(S, a); await S.wait(0.5);
  }

  // ---------- hide and seek ----------
  private async hide(S: Stage) {
    const a = this.hider, kid = S.k.player; await this.come(S, a, 8, 2.2); a.pose = { cheer: 1, emo: 'laugh' }; await S.say(a, 'Hide and seek! You count to five, and I hide!'); a.pose = {};
    const N = S.math ? 5 : 4, at: THREE.Vector3[] = []; for (let i = 0; i < N; i++) { const p = this.spot(S.kid, 8, 20, at, 6) ?? this.spot(S.kid, 4, 14, at, 3); if (p) at.push(p); } if (at.length < 2) { await S.say(a, 'Hmm, no good place to hide here. Next time! Bye!'); this.leave(S, a); return; }
    const right = Math.floor(rand(0, at.length)), k = S.kid.clone(); let f = kid.facing, c = this.clear(k, f, 4); for (let i = 1; i < 8 && c < 3; i++) { const q = this.clear(k, kid.facing + i * 0.785, 4); if (q > c) { c = q; f = kid.facing + i * 0.785; } } const far = clamp(c, 1.8, 3.4); kid.teleport(k.x, k.y + 0.05, k.z, f); kid.act = { emo: 'happy' }; kid.arms = (m) => { for (let i = 0; i < 2; i++) { const e = i ? 1 : -1; m.arms[i].rotation.set(-2.42, 0, -e * 0.3); m.elbows[i].rotation.set(-0.15, 0, 0); } }; const open = () => { kid.arms = null; }; S.after(open);
    void S.film(5.4, () => ({ eye: V(k.x + Math.sin(f) * far, k.y + 1.5, k.z + Math.cos(f) * far), at: V(k.x, k.y + 1.1, k.z) })).catch(() => {}); await S.wait(0.4); this.leave(S, a);
    for (let i = 1; i <= 5; i++) { S.show(`🙈 <b>${i}</b>`); void import('../audio/voice').then((v) => { if (S.on) void v.say(['One', 'Two', 'Three', 'Four', 'Five'][i - 1] + '!', { who: 'kid' }); }); if (i <= at.length) { const b = this.bushes[i - 1], p = at[i - 1]; b.position.copy(p); b.scale.setScalar(1.05); b.rotation.set(0, rand(0, TAU), 0); b.visible = true; } await S.wait(0.95); } kid.act = null; open();
    void S.say(a, 'Ready! Where am I?').catch(() => {}); S.show('🌳 Which bush?'); this.spotNow = at[right]; let t = 0, wrong = 0, next = 0; const gone = new Set<number>();
    S.every((dt) => { t += dt; const b = this.bushes[right], w = Math.max(0, Math.sin(t * 0.9)) ** 6 * (0.05 + wrong * 0.03 + Math.min(0.12, t * 0.003)); if (!found) b.rotation.z = Math.sin(t * 24) * w; for (const i of gone) { const g = this.bushes[i]; g.scale.y += (0.12 - g.scale.y) * Math.min(1, dt * 9); if (g.scale.y < 0.16) g.visible = false; } if (t > next && !found) { next = t + 5; if (flat(b.position, S.kid) < 30) sfx('pop', { at: b.position, rate: 1.5, vol: 0.6 }); } }); let found = false;
    while (!found) {
      let hit = -1; await S.until(() => { hit = at.findIndex((p, i) => !gone.has(i) && flat(p, S.k.where()) < 1.9 && Math.abs(p.y - S.k.where().y) < 2.5); return hit >= 0 || t > 70; }); if (hit < 0) break /* nobody comes: out he pops */; if (hit === right) { found = true; break; }
      gone.add(hit); wrong++; S.puff(V(at[hit].x, at[hit].y + 0.8, at[hit].z), 34, [0x57b84f, 0xa8e08a, 0xff9ecb]); sfx(pick(['toot', 'boing']), { at: at[hit] }); void S.say(a, pick(['Not there! Hee hee!', 'Nope! Try another one!', 'Only a toot in that bush!'])).catch(() => {});
    }
    this.spotNow = null; S.show(null); const b = this.bushes[right], p = at[right]; b.rotation.z = 0; S.puff(V(p.x, p.y + 1, p.z), 44, [0x57b84f, 0xa8e08a, 0xffffff]); b.visible = false; a.at.copy(p); a.show = 1; a.look = 'kid'; a.pose = { cheer: 1, emo: 'laugh' }; sfx('boing', { at: p }); await S.say(a, !found ? 'Boo! Here I am! I won!' : wrong ? 'You found me! Good eyes!' : 'WOW! Found me at once! You have super eyes!'); this.pay(S, '🙈', found ? `You found ${a.name}!` : 'Hide and seek!'); a.pose = { waveR: 1, emo: 'happy' }; await S.say(a, 'I love this game! Bye!'); this.leave(S, a); await S.wait(0.5);
  }
  /** for tests: where the hider is, where the ducks want to go */ spotNow: THREE.Vector3 | null = null;

  // ---------- the ducklings ----------
  private async follow(S: Stage) {
    const kid = S.k.player, f = kid.facing, m = this.mother, ducks = this.kids; let where = this.spot(S.kid, 26, 48) ?? this.spot(S.kid, 14, 30) ?? this.spot(S.kid, 6, 14); if (!where) where = S.kid.clone();
    ducks.forEach((d, i) => { const p = S.kid; S.bring(d, p.x - Math.sin(f) * (1.3 + i * 0.55) + Math.cos(f) * (i % 2 ? 0.45 : -0.45), p.z - Math.cos(f) * (1.3 + i * 0.55) - Math.sin(f) * (i % 2 ? 0.45 : -0.45), f, p.y); d.pose = { cheer: 1 }; S.puff(V(d.at.x, p.y + 0.4, d.at.z), 8, [0xffe14d, 0xffffff]); }); let air = false, hop = 0, q = 1; S.every((dt) => { if (!kid.grounded) air = true; else if (air) { air = false; hop = 0.7; sfx('pop', { at: ducks[0].at, rate: 1.7 }); } hop = Math.max(0, hop - dt); if ((q -= dt) <= 0) { q = rand(1.6, 3.6); sfx('pop', { at: pick(ducks).at, rate: rand(1.8, 2.3), vol: 0.5 }); } ducks.forEach((d, i) => { if (d.chain != null) d.pose = hop > 0 ? { hop: Math.abs(Math.sin((0.7 - hop) * 9 - i * 0.5)) * 0.45 } : {}; }); });
    kid.act = { emo: 'wow' }; const o = S.kid.clone(), side = f + 2.1, r = clamp(this.clear(o, side, 6), 2.8, 5.2); void S.film(4.4, (t) => ({ eye: V(o.x + Math.sin(side + t * 0.08) * r, o.y + 1.7, o.z + Math.cos(side + t * 0.08) * r), at: V(o.x - Math.sin(f) * 1.4, o.y + 0.6, o.z - Math.cos(f) * 1.4) })).catch(() => {});
    await S.say(ducks[0], 'Quack! Mama? Mama! MAMA!'); await S.say(ducks[1], 'We go where you go! Quack!', -0.3); kid.act = null; ducks.forEach((d, i) => { d.fly = false; d.pose = {}; d.chain = i; });
    S.bring(m, where.x, where.z, undefined, where.y); m.range = 260; m.pose = { cheer: 1 }; this.spotNow = where; S.show('🐥🐥🐥🐥🐥 ➡️ 🦆'); S.aim('Bring the ducklings to their mama', '🐥', where, 'Follow the arrows. The ducklings walk behind you. Jump, and they jump too!'); void S.say(m, 'QUACK! Where are my babies?').catch(() => {});
    let wait = 0; await S.until((dt) => (wait += dt) > 150 || (flat(S.kid, where!) < 4.6 && S.k.how() === 'foot'));
    if (wait > 150) { where = this.spot(S.kid, 3, 6) ?? S.kid.clone(); this.smoke(S, where); m.at.copy(where); } // she finds them herself
    this.spotNow = null; S.show(null); S.quiet(); ducks.forEach((d, i) => { const a = (i / 5) * TAU, p = V(where!.x + Math.sin(a) * 1.9, where!.y, where!.z + Math.cos(a) * 1.9); d.chain = null; d.fly = true; d.pose = {}; void d.walk([p], 5).then(() => { d.look = m.at; d.pose = { cheer: 1 }; }); });
    m.pose = { cheer: 1 }; await S.say(m, 'My babies! There you are! Thank you, thank you!'); this.pay(S, '🐥', 'The ducklings are home!'); await S.say(m, 'They say you are the best mama in the world! After me. Quack!'); for (const d of [...ducks, m]) { S.puff(V(d.at.x, d.at.y + 0.4, d.at.z), 9); d.show = 0; } sfx('puff', { at: m.at }); await S.wait(0.6);
  }

  // ---------- come and ride with me ----------
  /** Round some blocks of the city in the right lane, starting next to the child. */
  private street(): Way | null {
    const p = this.T.k.player.position; if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 215 || Math.abs(p.y) > 1) return null; let best: Way | null = null, bd = 24; const i0 = Math.round(p.x / B), k0 = Math.round(p.z / B);
    for (let i = i0 - 2; i <= i0; i++) for (let k = k0 - 2; k <= k0; k++) for (const [w, h] of [[2, 2], [2, 1], [1, 2]]) {
      if (i < -5 || k < -5 || i + w > 5 || k + h > 5) continue; const x0 = i * B + 2, x1 = (i + w) * B - 2, z0 = k * B + 2, z1 = (k + h) * B - 2, R = 5, l: THREE.Vector3[] = [], side = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L); for (let q = 0; q < n; q++) l.push(V(ax + ((bx - ax) * q) / n, 0, az + ((bz - az) * q) / n)); }, turn = (cx: number, cz: number, a: number) => { const n = Math.round((R * PI) / 2); for (let q = 0; q < n; q++) { const b = a + (q / n) * (PI / 2); l.push(V(cx + Math.cos(b) * R, 0, cz + Math.sin(b) * R)); } };
      side(x0 + R, z0, x1 - R, z0); turn(x1 - R, z0 + R, -PI / 2); side(x1, z0 + R, x1, z1 - R); turn(x1 - R, z1 - R, 0); side(x1 - R, z1, x0 + R, z1); turn(x0 + R, z1 - R, PI / 2); side(x0, z1 - R, x0, z0 + R); turn(x0 + R, z0 + R, PI);
      let n = 0, d = 1e9; l.forEach((q, j) => { const e = flat(q, p); if (e < d) { d = e; n = j; } }); if (d >= bd) continue;
      if (l.some((q) => Math.hypot(q.x, q.z) < 27)) continue; let wet = 0; for (const q of l) { q.y = roadY(q.x, q.z); if (riverDist(q.x, q.z) < 9) wet++; } if (wet > 60) continue; // (a street that runs along the river)
      if (l.some((q, j) => { if (j % 4) return false; const f = this.floor(q.x, q.z, q.y, 3); if (f == null || Math.abs(f - q.y) > 0.6) return true; const o = l[(j + 4) % l.length], ray = this.ray; ray.origin = { x: q.x, y: q.y + 1, z: q.z }; const L = Math.hypot(o.x - q.x, o.z - q.z) || 1; ray.dir = { x: (o.x - q.x) / L, y: 0, z: (o.z - q.z) / L }; const hit = this.T.k.world.castRay(ray, L, true, this.flags, undefined, undefined, undefined, (c) => !thin.has(c.handle)); return !!hit; })) continue;
      bd = d; best = { p: [...l.slice(n), ...l.slice(0, n)], high: 0 };
    } return best;
  }
  /** Outside the streets it flies: once round in the air, over everything that stands there. */
  private sky(): Way | null {
    const p = this.T.k.player.position, f = this.T.k.player.facing; for (let i = 0; i < 6; i++) {
      const y = this.line(p, p.x + Math.sin(f + i) * 3, p.z + Math.cos(f + i) * 3); if (y == null) continue; const a0 = V(p.x + Math.sin(f + i) * 3, y, p.z + Math.cos(f + i) * 3); if (this.floor(a0.x, a0.z, a0.y + 60, 0, 58) != null) continue; // something overhead
      const R = 48, dir = f + i, c = V(a0.x + Math.sin(dir + PI / 2) * R, 0, a0.z + Math.cos(dir + PI / 2) * R), n = Math.round(TAU * R), l = Array.from({ length: n }, (_, j) => { const b = dir - PI / 2 + (j / n) * TAU, r = R + Math.sin((j / n) * TAU * 3) * 6 * Math.sin((j / n) * PI); return V(c.x + Math.sin(b) * r, y, c.z + Math.cos(b) * r); }); let top = y; for (let j = 0; j < n; j += 5) { const h = this.floor(l[j].x, l[j].z, y + 170, 0, 230); if (h != null) top = Math.max(top, h); } const high = Math.max(Math.max(Math.abs(p.x), Math.abs(p.z)) > 235 ? 34 : 20, top - y + 11); if (high < 100) return { p: l, high };
    } return null;
  }
  /** the button does nothing else: nobody starts a pie duel in the middle of a chase */ get alone() { return !!this.now && this.now !== 'ducks'; }
  private async ride(S: Stage) {
    const w = this.way ?? this.street() ?? this.sky(); if (!w) return; const a = this.driver, kid = S.k.player, tub = this.tub, N = w.p.length, sky = w.high > 0, home = V(), P = V(), Q = V(), G = V(), me = V();
    const at = (s: number, lat: number, o: THREE.Vector3) => { const m = ((s % N) + N) % N, i = Math.floor(m), u = m - i, p = w.p[i], q = w.p[(i + 1) % N], z = w.p[(i + 3) % N], y0 = w.p[(i + N - 2) % N]; P.lerpVectors(p, q, u); Q.set(z.x - y0.x, 0, z.z - y0.z).normalize(); return o.set(P.x + Q.z * lat, P.y, P.z - Q.x * lat); }, yaw = () => Math.atan2(Q.x, Q.z);
    let s = sky ? 0 : -46, v = 0, lat = 0, lift = sky ? w.high : 0, hop = 0, hopV = 0, tilt = 0, t = 0, turn = 0, h = 0, mode: 'come' | 'wait' | 'go' | 'away' = 'come'; const nose = () => { let g = 0; for (const c of this.S2.cars()) { if (Math.abs(c.x - me.x) > 16 || Math.abs(c.z - me.z) > 16 || c.y < -5) continue; const dx = c.x - me.x, dz = c.z - me.z, on = dx * Math.sin(h) + dz * Math.cos(h), off = Math.abs(dx * Math.cos(h) - dz * Math.sin(h)); if (off < 2.3 && on > -3.6 && on < 8) g = 1; } return g; };
    const place = (dt: number) => { at(s, lat, me); h = yaw() + turn; if (!sky) { if (nose() && hop < 0.05 && v > 2) { hopV = 8.6; sfx('boing', { at: me }); } hopV -= dt * 13; hop = Math.max(0, hop + hopV * dt); if (!hop) hopV = Math.max(0, hopV); if (nose() && hop < 2.3 && hopV < 0) hopV = 0; } me.y += lift + hop + (sky && lift > 0.3 ? Math.sin(t * 2.3) * 0.16 : 0); tub.position.copy(me); tub.rotation.set(sky ? -clamp(climb * 0.04, -0.3, 0.3) : -clamp(hopV * 0.035, -0.3, 0.3) * (hop > 0 ? 1 : 0), h, tilt, 'YXZ'); this.wheels.rotation.set(0, 0, 0); a.at.set(me.x + Math.sin(h) * 0.42, me.y + 0.22, me.z + Math.cos(h) * 0.42); a.look = h; a.yaw = h; if (Math.random() < dt * (6 + v)) S.k.sp.burst(V(me.x - Math.sin(h) * 1.5 + rand(-0.4, 0.4), me.y + 1, me.z - Math.cos(h) * 1.5), 1, [0xffffff, 0xbfe9ff, 0xffd0ea], 1.2, 0.2, 0.6); }; let climb = 0;
    const lower = (dt: number, to: number, by: number) => { const o = lift, d = to - lift; lift += Math.sign(d) * Math.min(Math.abs(d), by * dt * clamp(Math.abs(d) * 0.25 + 0.15, 0.15, 1) * clamp((w.high - Math.abs(d)) * 0.3 + 0.2, 0.2, 1)); climb = (lift - o) / Math.max(dt, 1e-3); };
    // here it comes
    at(s, 0, me); S.bring(a, me.x, me.z, yaw(), me.y + lift); a.range = 260; tub.visible = true; a.pose = { waveR: 1, emo: 'laugh' }; const by = S.every((dt) => { if (mode === 'go') return; t += dt; if (mode === 'come') { if (sky) { lower(dt, 0, 13); turn = lift * 0.07; } else { v = clamp((-s) * 0.9, 0, 14); s += Math.max(0.6, v) * dt; if (s > -0.05) s = 0; } if (sky ? lift < 0.02 : s === 0) { mode = 'wait'; v = 0; } } else if (mode === 'away') { lower(dt, Math.max(30, w.high), 16); s += dt * 5; tub.scale.setScalar(Math.max(0.01, Math.min(1, 1.25 - lift / 40))); a.scale = a.base * tub.scale.x; } place(dt); }); S.after(() => { tub.scale.setScalar(1); });
    sfx('honk', { at: V(S.kid.x, S.kid.y, S.kid.z), rate: 1.3 }); void S.say(a, sky ? 'Ahoy! Look up! Here comes my flying bathtub!' : 'Honk honk! Out of the way! Here comes my bathtub!').catch(() => {}); await S.until(() => mode === 'wait' || t > 14);
    if (flat(S.kid, me) > 34 || S.k.how() !== 'foot') { await S.say(a, 'Oh, you are busy! Next time you ride with me!'); mode = 'away'; await S.wait(3); return; }
    await S.say(a, 'You! Hop in! We need one more pair of hands!', -0.6); await S.until(() => !S.k.ui.open && S.k.how() === 'foot'); this.S2.feet(); home.copy(S.kid); const face = kid.facing;
    // golden ducks to catch by leaning
    const M = 12, step = (N - 60) / M, ducks = Array.from({ length: M }, (_, i) => { const l = [-1.5, 0, 1.5][Math.floor(rand(0, 3))], p = V(); at(34 + i * step, l, p); return { s: 34 + i * step, l, p: p.clone(), got: false }; }); let got = 0; const paint = () => S.show(`<span class="pic">🦆</span> <b>${got}</b> / ${M}`), seat = (o: THREE.Vector3) => o.set(me.x - Math.sin(h) * 0.5, me.y + 1.02, me.z - Math.cos(h) * 0.5), from = V(home.x, home.y + 0.82, home.z), to = V(); let u = 0, over = false, clean = false; mode = 'go'; const wide = sky ? 3 : 1.6; S.after(() => { this.gold.count = 0; });
    const ride = S.held({ verb: '', view: () => ({ p: V(me.x, me.y + 0.6, me.z), h, v: Math.max(4, v), far: 2.2, chase: true }), off: () => { over = true; kid.act = null; if (!clean) { kid.seat = null; kid.teleport(home.x, home.y + 0.1, home.z, face); } }, step: (dt, x, _y, push) => {
      if (over) return false; t += dt; u += dt; seat(to); if (u < 0.9) { const k = u / 0.9; kid.seat = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + Math.sin(k * PI) * 1.5, z: from.z + (to.z - from.z) * k, facing: h }; kid.act = { emo: 'wow', cheer: 1 }; place(dt); return true; }
      if (u - dt < 0.9) { sfx('splash1', { at: me }); S.puff(V(me.x, me.y + 1.1, me.z), 26, [0xffffff, 0xbfe9ff]); paint(); void S.say(a, sky ? 'Up, up and away! Lean and catch the golden ducks!' : 'Hold on! Lean and catch the golden ducks!').catch(() => {}); a.pose = { cheer: 0.6, emo: 'laugh' }; }
      const end = s > N - 1.2; if (sky) { if (!end) { lower(dt, w.high, 15); } else lower(dt, 0, 15); } const top = sky ? (lift < w.high * 0.7 && !end ? 0 : 17) : 14, brake = Math.min(1, (N - s) / 16); v += (Math.max(end ? 0 : top ? 1.2 : 0, top * brake) - v) * Math.min(1, dt * 2.2); s = Math.min(N, s + v * dt); lat = clamp(lat - x * dt * 6, -wide, wide) * (s > N - 14 ? Math.max(0, 1 - dt * 3) : 1); tilt += (x * 0.28 - tilt) * Math.min(1, dt * 6);
      if (push && !sky && hop < 0.05 && hopV <= 0) { hopV = 6.4; sfx('boing', { at: me }); } place(dt); seat(to); kid.seat = { x: to.x, y: to.y, z: to.z, facing: h }; kid.act = { emo: 'laugh', cheer: Math.abs(x) > 0.3 ? 0 : 1 }; if (!sky) S.k.startle(me, 7);
      let n = 0; for (const g of ducks) { if (g.got) continue; if (Math.abs(g.s - s) < 1.8 && Math.abs(g.l - lat) < 1.25) { g.got = true; got++; paint(); sfx('coin'); G.set(g.p.x, g.p.y + (sky ? w.high : 0) + 1.2, g.p.z); S.sparkle(G, 22, [0xffe14d, 0xffffff]); continue; } if (g.s < s - 6) continue; this.gold.setMatrixAt(n++, this.m4.makeRotationY(t * 2 + g.s).setPosition(g.p.x, g.p.y + (sky ? w.high : 0) + 1.15 + Math.sin(t * 3 + g.s) * 0.12, g.p.z)); } this.gold.count = n; if (n) this.gold.instanceMatrix.needsUpdate = true;
      this.latNow = lat; this.wantLat = ducks.find((g) => !g.got && g.s > s)?.l ?? 0; if (end && (!sky || lift < 0.03) && v < 1.6) { clean = true; return false; } return true;
    } }); S.after(() => { kid.seat = null; }); await ride;
    mode = 'wait'; v = 0; S.show(null); this.gold.count = 0; seat(to); await S.fly(0.8, S.arc(to.clone(), V(home.x, home.y + 0.82, home.z), 1.3), 0); kid.teleport(home.x, home.y + 0.1, home.z, Math.atan2(me.x - home.x, me.z - home.z)); a.pose = { cheer: 1, emo: 'laugh' };
    await S.say(a, got > 8 ? `${got} golden ducks! You are the best helper on the seven streets!` : 'That was wild! You are a brave sailor!'); S.coins(got); S.k.ui.toast(`🛁 +${got} 🪙`, 2.6); a.pose = { waveR: 1, emo: 'happy' }; void S.say(a, 'Bye bye! And wash behind your ears!').catch(() => {}); mode = 'away'; await S.wait(3.4); this.smoke(S, me); tub.visible = false; a.show = 0; by(); await S.wait(0.3);
  }
  /** for tests: how far to the side the bathtub is, and where the next duck is */ latNow = 0; wantLat = 0;
}
