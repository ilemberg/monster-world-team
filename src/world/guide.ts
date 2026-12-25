// Leads the way: arrows on the ground, a tall beam of light where it ends. It remembers what the child
// picked on the map until they get there (or pick it again): a game, a ride, a talk or a mission step
// in between only borrows the arrows. On foot the way goes round everything that stands there
// (engine/walkway.ts); in a car it follows the streets. A place far away comes in legs: first the
// plane, the train or the door, then on from there.
import * as THREE from 'three';
import type { World } from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Walkway, type P3 } from '../engine/walkway';

import type { R } from '../engine/physics';
type P2 = { x: number; z: number };
/** who wants to go there: a job or a story going on now, the child (picked on the map), the mission, a hint */
export type Why = 'job' | 'pick' | 'hint' | 'mission';
const ORDER: Why[] = ['job', 'pick', 'mission', 'hint'];
/** how the child gets about now */
export type By = 'foot' | 'car' | 'boat' | 'air' | 'ride' | /** inside a building: no arrows, but being there counts */ 'in';
export interface Goal { name: string; icon: string; readonly p: THREE.Vector3; /** how near counts as there */ r?: number; /** the height matters (a room with floors, a rock in the sky) */ high?: boolean }
/** the next piece of a long way: where to go first, and what to do there */
export interface Leg { id: string; p: THREE.Vector3; say: string }

/** what games, jobs and missions get to lead the way with */
export interface Lead { go(g: Goal): void; clear(): void }

const STEP = 3.4, N = 9, VIEW = 60;
const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

export class Guide {
  private goals: Record<Why, Goal | null> = { job: null, pick: null, hint: null, mission: null };
  /** what the arrows lead to in the end */
  get why(): Why | null { return this.on ? (this.goals.job ? 'job' : null) : ORDER.find((w) => this.goals[w]) ?? null; }
  get dest(): Goal | null { const w = this.why; return w && this.goals[w]; }
  /** a story or a job is going on: only its own places count until it is over */ private on = false; set only(v: boolean) { if (v !== this.on) { this.on = v; this.fresh(); } }
  has(w: Why) { return !!this.goals[w]; }
  get picked() { return this.goals.pick; }
  /** where a story, a job or the mission wants the child */ get task() { return this.goals.job ?? this.goals.mission; }
  /** the piece of the way the child is on now (null: straight to the end) */ leg: Leg | null = null;
  /** what is first on the way from here */ legs: (g: Goal, at: THREE.Vector3, by: By) => Leg | null = () => null;
  /** the child is there */ onArrive: (name: string, why: Why) => void = () => {};
  onLeg: (l: Leg) => void = () => {};
  /** something changed that a map should show */ onChange: () => void = () => {};
  /** corners of the way still ahead (for the maps) */ readonly ahead: P2[] = [];

  private walk: Walkway; private beam = new THREE.Group(); private ring: THREE.Mesh; private arrows: THREE.Mesh[] = [];
  private way: P3[] = []; private cum: number[] = []; private s = 0; private rest: P2[] = []; private to = new THREE.Vector3(); private key = ''; private lost = 0; private saidLeg = ''; private t = 0; private whole = false; private legT = 0; private tries = 0;

  constructor(private scene: THREE.Object3D, RAPIER: R, private world: World, private k: {
    /** the way along the streets (ui/map.ts) */ route: (a: P2, b: P2) => P2[]; /** big buildings outside the city that a car has to drive round: x from, z from, x to, z to */ blocks: number[][]; /** is a parked car there (asked again for every new way) */ cars: (at: P2) => ((x: number, z: number) => boolean) | null; /** the way across the sea (sail.ts) */ sail: (a: P2, b: P2) => P2[];
    /** ground or water, where the physics has nothing to stand on */ land: (x: number, z: number, y: number) => number | null; wet: (x: number, z: number, y: number) => boolean; ground: (x: number, z: number) => number;
  }) {
    this.walk = new Walkway(RAPIER, world, k.land, k.wet); this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.fixed = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
    const glow = (col: number, o: number) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const pole = (r: number, col: number, o: number, n: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, n, 1, true).translate(0, 0.5, 0), glow(col, o)); this.beam.add(m); return m; };
    pole(1.1, 0xffd23f, 0.35, 20); pole(0.4, 0xffffff, 0.5, 12);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), glow(0xffd23f, 0.8)); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.15; this.beam.add(this.ring); this.beam.visible = false; scene.add(this.beam);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.9); sh.lineTo(1.0, -0.1); sh.lineTo(1.0, -0.75); sh.lineTo(0, 0.25); sh.lineTo(-1.0, -0.75); sh.lineTo(-1.0, -0.1); sh.closePath();
    // a yellow arrow with a dark edge, so it shows on sand, grass and snow alike
    const paint = (s: THREE.Shape, k: number, y: number, c: number[]) => { const g = new THREE.ShapeGeometry(s); g.translate(0, -0.08, 0).scale(k, k, 1); g.rotateX(Math.PI / 2); g.translate(0, y, 0); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const g = mergeGeometries([paint(sh, 1.62, 0, [0.02, 0.03, 0.11]), paint(sh, 1.3, 0.02, [1, 0.64, 0.05])])!;
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.visible = false; m.renderOrder = 6; m.rotation.order = 'YXZ'; m.userData.n = -1; scene.add(m); this.arrows.push(m); }
  }

  /** Lead somewhere. The child's own pick stays until they are there, whatever else wants the arrows in between. */
  go(g: Goal, why: Why = 'pick') { if (why === 'pick' && !this.on) this.goals.job = null; const o = this.goals[why]; if (o && o.name === g.name && dist(o.p, g.p) < 3) return; this.goals[why] = g; this.fresh(); }
  /** Forget it. */
  clear(why: Why = 'pick') { if (this.goals[why]) { this.goals[why] = null; this.fresh(); } }
  clearAll() { for (const w of ORDER) this.goals[w] = null; this.fresh(); }
  private fresh() { this.key = ''; this.saidLeg = ''; this.legT = 0; this.tries = 0; this.way = []; this.cum = []; this.onChange(); }

  /** Inside a room the arrows are drawn there. */
  private moveTo(s: THREE.Object3D) { if (s === this.scene) return; this.scene = s; s.add(this.beam, ...this.arrows); this.fresh(); }

  /** Each frame. at: the child (or their car, boat, plane). show: the place where the arrows lie is on screen. */
  update(dt: number, at: THREE.Vector3, by: By, scene: THREE.Object3D, show: boolean, inRoom: boolean) {
    this.t += dt; this.moveTo(scene);
    // what is waiting behind the child's own pick can be reached on the way
    if (!this.on && by !== 'ride') for (const w of ['hint', 'mission'] as Why[]) { const q = this.goals[w]; if (q && w !== this.why && dist(at, q.p) < (q.r ?? 12) && (by !== 'air' || at.y - q.p.y < 40)) { this.goals[w] = null; this.onArrive(q.name, w); } }
    const g = this.dest;
    if (!g) { this.hide(); return; }
    // where to first (looked at now and then: planes and trains do not move about)
    this.legT -= dt; if (this.legT <= 0) { this.legT = 0.5; const l = this.legs(g, at, by); if (l?.id !== this.leg?.id) { this.key = ''; this.way = []; this.cum = []; this.onChange(); } this.leg = l; }
    const goal = this.leg?.p ?? g.p, y0 = this.leg || !g.high ? null : goal.y;
    // there?
    const near = dist(at, goal);
    if (this.leg) { if (near < 9 && this.saidLeg !== this.leg.id && by !== 'ride') { this.saidLeg = this.leg.id; this.onLeg(this.leg); } else if (near > 45) this.saidLeg = ''; }
    else if (near < (g.r ?? 12) && (y0 === null || Math.abs(at.y - y0) < (by === 'air' ? 14 : 6)) && !(by === 'air' && at.y - this.to.y > 40) && by !== 'ride') { const w = this.why!; this.goals[w] = null; this.fresh(); this.onArrive(g.name, w); return; }
    if (dist(goal, this.to) > 3 || this.key === '') { this.key = this.leg?.id ?? g.name; this.to.copy(goal); if (y0 === null) this.to.y = inRoom ? goal.y : this.k.ground(goal.x, goal.z); this.plan(at, by); }
    else this.follow(dt, at, by);
    if (this.walk.busy && this.walk.step(this.way.length < 2 ? 3 : 1.6)) this.take();
    // the beam and the arrows
    this.beam.visible = show && by !== 'ride' && by !== 'in'; this.beam.position.copy(this.to); const h = inRoom && by !== 'air' ? 7 : 160; this.beam.children[0].scale.y = this.beam.children[1].scale.y = h; const k = (1 + (this.t * 0.8 % 1) * 0.6) * (inRoom || (g.r ?? 12) < 6 ? 0.55 : 1); this.ring.scale.set(k, k, k);
    this.look.copy(at); const land = by === 'foot' || by === 'car' || by === 'boat';
    let back = false; if (show && this.view && this.fast && land && this.way.length > 1) { const L = this.cum[this.cum.length - 1], p = this.spot(Math.min(L, this.s + 14), this.b); back = L - this.s > 16 && Math.abs(this.turn(at, p).d) > (this.back ? 0.6 : 0.85); if (back) this.a2.set(p.x, at.y, p.z).sub(at).setLength(200).add(at); } this.back = back;
    this.lay(at, show && land && !back, by); if (show && this.view && by === 'air') this.sky(at, this.to, true); else if (back) this.sky(at, this.a2, false); // the way goes on behind the child: arrows that bend round to it
    this.ahead.length = 0; for (let i = 0; i < this.way.length; i++) if (this.cum[i] > this.s + 1) this.ahead.push(this.way[i]); this.ahead.push(...this.rest); if (!this.ahead.length) this.ahead.push(this.to);
  }
  /** Where the arrows end just now: the place itself, or the lift, the plane, the door on the way there. */ get end(): THREE.Vector3 { return this.to; }
  /** A spot on the way, so many metres ahead of the child, at the height of the ground (in the air: straight on). For Boo, who
   *  flies in front. Says how far it still is, or -1 when there is no way to show, -2 while it still looks for one. */
  front(ahead: number, at: THREE.Vector3, by: By, o: THREE.Vector3): number {
    if (!this.dest || by === 'ride' || by === 'in' || this.key === '') return -1;
    if (by !== 'air' && this.way.length < 2 && this.walk.busy) return -2; // still looking for the way round
    if (by === 'air' || this.way.length < 2) {
      const d = dist(at, this.to), u = Math.min(1, ahead / (d || 1)); o.set(at.x + (this.to.x - at.x) * u, at.y, at.z + (this.to.z - at.z) * u);
      if (by === 'air') o.y += Math.max(-14, Math.min(14, (this.to.y + 3 - at.y) * u)); else o.y = this.floor(o.x, at.y, o.z); return d;
    }
    const L = this.cum[this.cum.length - 1], p = this.spot(Math.min(L, this.s + ahead), this.a); let left = L - this.s, q: P2 = this.way[this.way.length - 1]; for (const r of this.rest) { left += dist(q, r); q = r; }
    o.set(p.x, this.floor(p.x, Number.isNaN(p.y) ? at.y : p.y, p.z), p.z); return left;
  }
  private hide() { this.beam.visible = false; for (const m of this.arrows) m.visible = false; this.leg = null; this.way = []; this.cum = []; this.ahead.length = 0; this.walk.stop(); }

  // ---------- which way ----------
  private set(way: P3[]) { this.way = way; this.cum = [0]; for (let i = 1; i < way.length; i++) this.cum.push(this.cum[i - 1] + dist(way[i], way[i - 1])); this.s = 0; this.lost = 0; for (const m of this.arrows) m.userData.n = -1; }
  private from: P2 = { x: 0, z: 0 }; private far: P2[] = [];
  private plan(at: THREE.Vector3, by: By) {
    this.from = { x: at.x, z: at.z }; this.walk.stop(); const far = this.far = by === 'boat' ? this.k.sail(at, this.to) : this.k.route(at, this.to), end = this.to;
    if (by === 'in' || by === 'ride') { this.set([]); return; }
    if (by !== 'foot') {
      this.rest = []; this.whole = true; const w: P2[] = [{ x: at.x, z: at.z }]; for (const p of far) { if (by === 'car') w.push(...round4(w[w.length - 1], p, this.k.blocks)); w.push(p); }
      this.set(w.map((p) => ({ x: p.x, y: NaN, z: p.z }))); return;
    }
    // on foot: look for a way round things, all the way if it is not too far, else up to the next corner
    let aim: P3 = { x: end.x, y: end.y, z: end.z }; this.whole = far.length === 1 && dist(at, end) < 430; this.rest = [];
    if (!this.whole) {
      // a stretch never ends in the water: then it is a bit longer
      for (let more = 0; more <= 96; more += 8) {
        let left = VIEW + more, a: P2 = at; this.rest = []; aim = { x: end.x, y: end.y, z: end.z }; for (let i = 0; i < far.length; i++) { const l = dist(a, far[i]); if (l > left) { const u = left / l; aim = { x: a.x + (far[i].x - a.x) * u, y: at.y, z: a.z + (far[i].z - a.z) * u }; this.rest = far.slice(i); break; } left -= l; a = far[i]; }
        this.whole = !this.rest.length; if (this.rest.length) { const e = this.k.land(aim.x, aim.z, at.y); if (e !== null) aim.y = e; } if (this.whole || !this.k.wet(aim.x, aim.z, aim.y)) break;
      }
    }
    this.walk.full = this.k.cars(at); this.walk.begin(at, aim, this.whole ? 1.6 : 4, !this.dest?.high || !this.whole);
  }
  /** a new way is ready */
  private take() {
    const p = this.walk.path; if (!this.walk.found) { this.tries++; const e = p[p.length - 1]; if (this.whole && dist(e, this.to) > 3) p.push({ x: this.to.x, y: this.to.y, z: this.to.z }); } else this.tries = 0;
    // no way at all, up on a roof for one: then along the streets, once the child is down
    if (!this.walk.found && p.length < 3 && this.far.length > 1) { this.rest = []; this.set([p[0], ...this.far.map((q) => ({ x: q.x, y: this.to.y, z: q.z }))]); return; }
    this.set(p.length > 1 ? round(p) : [p[0], { ...this.to }]);
  }
  private follow(dt: number, at: THREE.Vector3, by: By) {
    if (this.way.length < 2) { if (by === 'ride' || by === 'in') this.by = by; else if (!this.walk.busy) this.plan(at, by); return; }
    // how far along: the nearest spot on the way, not far from where the child was on it before
    let best = 1e9, s = this.s; for (let i = 1; i < this.way.length; i++) { if (this.cum[i] < this.s - 12) continue; if (this.cum[i - 1] > this.s + 45) break; const a = this.way[i - 1], b = this.way[i], l = this.cum[i] - this.cum[i - 1] || 1e-6, u = Math.max(0, Math.min(1, ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / (l * l))), d = Math.hypot(at.x - a.x - (b.x - a.x) * u, at.z - a.z - (b.z - a.z) * u) + Math.max(0, Math.abs((Number.isNaN(a.y) || Number.isNaN(b.y) ? at.y : a.y + (b.y - a.y) * u) - at.y) - 2.5) * 3; if (d < best - 0.01) { best = d; s = this.cum[i - 1] + l * u; } }
    this.s = s; const L = this.cum[this.cum.length - 1], wide = by === 'foot' ? 7 : by === 'car' ? 15 : 12; this.lost = best > wide ? this.lost + dt : 0;
    if (this.walk.busy) return;
    if (this.lost > (by === 'foot' ? 0.6 : 1.2) || (by === 'boat' && best > 5) || (!this.whole && L - s < 26) || (this.by !== by)) { this.by = by; this.lost = 0; if (this.tries < 4 || dist(at, this.from) > 12) this.plan(at, by); }
  }
  private by: By = 'foot';

  // ---------- the arrows ----------
  private ray: InstanceType<R['Ray']>; private fixed: number;
  private spot(s: number, o: P3) { let i = 1; while (i < this.cum.length - 1 && this.cum[i] < s) i++; const a = this.way[i - 1], b = this.way[i], u = Math.max(0, Math.min(1, (s - this.cum[i - 1]) / (this.cum[i] - this.cum[i - 1] || 1))); o.x = a.x + (b.x - a.x) * u; o.z = a.z + (b.z - a.z) * u; const ya = Number.isNaN(a.y) ? NaN : a.y; o.y = Number.isNaN(b.y) ? ya : (Number.isNaN(ya) ? b.y : ya + (b.y - ya) * u); return o; }
  private back = false; private a2 = new THREE.Vector3();
  private floor(x: number, y: number, z: number) { const o = this.ray.origin; o.x = x; o.y = y + 1.8; o.z = z; const h = this.world.castRay(this.ray, 6, true, this.fixed); return h && h.timeOfImpact > 0.02 ? o.y - h.timeOfImpact : this.k.land(x, z, y) ?? y; }
  private a: P3 = { x: 0, y: 0, z: 0 }; private b: P3 = { x: 0, y: 0, z: 0 };
  /** the camera, and whether the child rides, drives, sails or flies something (set each frame) */ view: THREE.Camera | null = null; fast = false; private look = new THREE.Vector3();
  /** how far the camera stands behind: the arrows grow with it, so they look the same from every vehicle */
  private get big() { const v = this.view; return v ? v.position.distanceTo(this.look) : 8; }
  /** which way to turn from where the camera looks: 0 straight on, + to the left */
  private turn(at: THREE.Vector3, to: P2) { const e = this.view!.matrixWorld.elements, h = Math.atan2(-e[8], -e[10]), d = Math.atan2(to.x - at.x, to.z - at.z) - h; return { h, d: Math.atan2(Math.sin(d), Math.cos(d)) }; }
  /** A row of arrows in the air that begins in the middle of the picture and bends to where it goes, even when that is behind the child. */
  private sky(at: THREE.Vector3, to: THREE.Vector3, air: boolean) {
    const D = Math.hypot(to.x - at.x, to.z - at.z), { h, d } = this.turn(at, to), c = this.big, z = Math.max(0.9, Math.min(5, c / 9)), gap = 4.4 * z, first = 5 + c * 0.35, run = this.t * 1.3 % 1, dy = air ? Math.max(-0.07, Math.min(0.14, (to.y + 4 - at.y) / Math.max(D, 1))) : 0, bend = Math.max(-1.9, Math.min(1.9, d)), n = 6;
    let x = at.x, up = Math.asin(Math.max(-1, Math.min(1, (this.view!.position.y - at.y) / Math.max(c, 1)))), tilt = Math.max(0.12, 0.85 - up), y = at.y + (air ? c * 0.2 : 1.4), q = at.z, yaw = h + bend * 0.12; const go = (m: number) => { x += Math.sin(yaw) * m; q += Math.cos(yaw) * m; y += dy * m; }; go(first + run * gap);
    this.arrows.forEach((m, k) => {
      m.userData.n = -1; const s = first + (k + run) * gap; m.visible = k < n && s < D - 4; if (!m.visible) return; const u = Math.min(1, (k + run + 0.4) / 3.2);
      yaw = h + bend * (0.12 + 0.88 * u); m.position.set(x, y, q); m.rotation.y = yaw; m.rotation.x = -Math.atan(dy) - tilt; m.scale.setScalar(z); go(gap);
      (m.material as THREE.MeshBasicMaterial).depthTest = !air; (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, (k + run) * 2, n - k - run) * 0.85; // a little see-through: the world stays in the picture
    });
  }
  private lay(at: THREE.Vector3, show: boolean, by: By) {
    if (this.way.length < 2) show = false; const L = this.cum[this.cum.length - 1] ?? 0, n0 = Math.floor((this.s + 1.6) / STEP) + 1;
    for (let k = 0; k < N; k++) {
      const n = n0 + k, m = this.arrows[n % N], s = n * STEP; if (!show || s > L - 0.8) { m.visible = false; m.userData.n = -1; continue; }
      if (m.userData.n !== n) { // it stays where it lies until the child has walked over it
        m.userData.n = n; const p = this.spot(s, this.a), q = this.spot(Math.min(L, s + 1), this.b), y = Number.isNaN(p.y) ? at.y : p.y, f = this.floor(p.x, y, p.z), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, e = by === 'boat' ? f : this.floor(p.x + dx / l * 0.8, f, p.z + dz / l * 0.8), c = by === 'boat' ? f : this.floor(p.x - dx / l * 0.8, f, p.z - dz / l * 0.8), up = Math.max(-1.2, Math.min(1.2, e - c));
        m.position.set(p.x, Math.max(f, (e + c) / 2) + 0.14, p.z); m.rotation.y = Math.atan2(dx, dz); m.rotation.x = -Math.atan2(up, 1.6);
      }
      m.visible = true; (m.material as THREE.MeshBasicMaterial).depthTest = true; m.scale.setScalar(this.fast ? Math.max(1, Math.min(1.9, this.big / 8)) : 1); (m.material as THREE.MeshBasicMaterial).opacity = (0.35 + 0.6 * Math.max(0, Math.sin(this.t * 6 - n * 0.8))) * (k === N - 1 ? Math.min(1, ((this.s + 1.6) / STEP) % 1 + 0.15) : 1);
    }
  }
}

/** the corners to drive round when a big building stands between a and b */
function round4(a: P2, b: P2, blocks: number[][], deep = 0): P2[] {
  const M = 6; let hit: number[] | null = null, near = 2;
  for (const q of blocks) {
    const [x0, z0, x1, z1] = [q[0] - M + 0.5, q[1] - M + 0.5, q[2] + M - 0.5, q[3] + M - 0.5], within = (p: P2) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; if (within(a) || within(b)) continue;
    let u0 = 0, u1 = 1; for (const [p, d, lo, hi] of [[a.x, b.x - a.x, x0, x1], [a.z, b.z - a.z, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) u1 = -1; continue; } const t0 = (lo - p) / d, t1 = (hi - p) / d; u0 = Math.max(u0, Math.min(t0, t1)); u1 = Math.min(u1, Math.max(t0, t1)); }
    if (u0 < u1 && u0 < near) { near = u0; hit = q; }
  }
  if (!hit || deep > 3) return [];
  // round it by one side or by the other, whichever is shorter
  const [x0, z0, x1, z1] = [hit[0] - M, hit[1] - M, hit[2] + M, hit[3] + M], c: P2[] = [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], ways: P2[][] = [];
  for (let i = 0; i < 4; i++) for (const d of [1, 3]) for (let n = 1; n <= 3; n++) ways.push(Array.from({ length: n }, (_, k) => c[(i + k * d) % 4]));
  const len = (w: P2[]) => { let l = 0, p = a; for (const q of [...w, b]) { if (crosses(p, q, hit!)) return 1e9; l += dist(p, q); p = q; } return l; };
  let best = ways[0], bl = 1e9; for (const w of ways) { const l = len(w); if (l < bl) { bl = l; best = w; } } if (bl > 1e8) return [];
  const o: P2[] = []; let p = a; for (const q of [...best, b]) { o.push(...round4(p, q, blocks.filter((k) => k !== hit), deep + 1)); if (q !== b) o.push(q); p = q; } return o;
}
/** does the line go through the middle of that building */
function crosses(a: P2, b: P2, q: number[]) { for (let i = 1; i < 40; i++) { const x = a.x + (b.x - a.x) * i / 40, z = a.z + (b.z - a.z) * i / 40; if (x > q[0] - 2 && x < q[2] + 2 && z > q[1] - 2 && z < q[3] + 2) return true; } return false; }

/** soft corners */
function round(p: P3[]): P3[] {
  if (p.length < 3) return p; const o: P3[] = [p[0]]; const mix = (a: P3, b: P3, u: number): P3 => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
  for (let i = 1; i < p.length - 1; i++) { const a = dist(p[i - 1], p[i]), b = dist(p[i], p[i + 1]), r = Math.min(1.5, a * 0.4, b * 0.4); o.push(mix(p[i], p[i - 1], r / (a || 1)), mix(p[i], p[i + 1], r / (b || 1))); } o.push(p[p.length - 1]); return o;
}
