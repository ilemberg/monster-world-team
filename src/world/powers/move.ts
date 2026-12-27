// Powers that move the child: flying, lightning speed, growing as big as a house, and an own bubble.
import * as THREE from 'three';
import { Power, V, cl, pick, airy, TAU, type Hand } from './tools';
import type { Mate } from '../../net/friends';
import { say } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
// @ts-ignore preview code is plain JS
import { poseKid } from '../v2/actors.js';

const KID = { pitch: 1.35, rate: 1.05 };
/** in the air like a superhero: `k` 0 = hovering, 1 = fast; `hand` = the arm that holds somebody (-1 none) */
export function airPose(kid: any, t: number, k: number, hand = -1) {
  poseKid(kid, t, { emo: 'laugh' }); kid.inner.position.y = 0; kid.g.rotation.x = 1.15 * k; kid.head.rotation.x = -0.8 * k;
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, w = Math.sin(t * 3 + i * 2) * 0.08; if (i === hand) kid.arms[i].rotation.set(0, 0, s * 1.5); else kid.arms[i].rotation.set(-2.9 * k, 0, s * (1.0 * (1 - k) + 0.12 + w)); kid.elbows[i].rotation.set(0, 0, 0); kid.legs[i].rotation.set(0.12 + w * (1 - k * 0.5), 0, s * 0.06); kid.knees[i].rotation.x = 0.35 * (1 - k); }
}

const CEIL = 140;
export class Fly extends Power {
  private t = 0; private land = false; private k0 = 0; private y = 0; private puff = 0; /** somebody holds this hand */ hand = -1;
  step(dt: number, h: Hand) {
    const P = this.k.player, p = this.p; if (h.press) { if (!this.on) { this.k.stopRides(); this.on = true; this.land = false; this.t = 0; this.y = p.y + 2.4; if (P.grounded || P.swimming) P.bounce(P.swimming ? 9 : 6); this.k.sp.burst(V(p.x, p.y + 0.4, p.z), 30, [0xffffff, 0x9fe4ff, 0x7fd8ff], 4, 0.13, -1); say(pick(['Up, up and away!', 'I can fly!', 'Wheee!']), KID); } else this.land = !this.land; }
    if (!this.on) return; this.t += dt; if (h.up && this.t > 0.6) this.land = false; const down = this.land || h.down;
    // no button: it stays as high as it is, and never sinks into a hill
    const g = this.k.below(p.x, p.y + 0.6, p.z), w = this.k.water(p.x, p.z), floor = Math.max(g, w ?? -99), v = Math.hypot(P.vel.x, P.vel.z);
    if (this.t < 0.6) P.floatV = 4.5; else if (h.up && p.y < CEIL) { P.floatV = 10; this.y = p.y; } else if (down) { P.floatV = p.y - floor < 3 ? -3.5 : -11; this.y = p.y; } else { this.y = Math.max(this.y, floor + 1.6); P.floatV = cl((this.y + Math.sin(this.t * 2) * 0.15 - p.y) * 3, -6, 14); }
    P.power = { speed: 2.4, jump: 0, more: 0, size: 1, fly: 1 };
    if (this.t > 0.8 && down && (P.grounded || P.swimming || p.y - floor < 0.15)) { this.stop(); this.k.sp.burst(V(p.x, p.y + 0.2, p.z), 12, [0xffffff, 0x9fe4ff], 3, 0.1, -2); return; }
    this.k0 += (Math.min(1, v / 16) - this.k0) * Math.min(1, dt * 5); airPose(P.kid, this.t, this.k0, this.hand);
    if (v > 6 && (this.puff -= dt) <= 0) { this.puff = 0.05; const f = P.facing; this.k.sp.burst(V(p.x - Math.sin(f) * 1.2, p.y + 0.9, p.z - Math.cos(f) * 1.2), 2, [0xffffff, 0x9fe4ff, 0xffe14d], 0.7, 0.1, -0.4); }
  }
  get fast() { return this.k0; }
  stop() { if (!this.on) return; this.on = false; this.k0 = 0; this.hand = -1; const P = this.k.player; P.floatV = null; P.power = null; }
}

/** how much faster than running, and how far behind the other one is still pulled along */
const ZOOM = 3.1, PULL = 15;
export class Speed extends Power {
  private puff = 0; private pulled = 0; private said = 0;
  step(_dt: number, h: Hand) {
    const P = this.k.player, was = this.on; this.on = h.fire && !P.swimming; if (this.on && !was) { this.k.stopRides(); sfx('zap', { at: P.mesh.position, vol: 0.6 }); }
    if (this.on) { P.power = { speed: ZOOM, jump: 10, more: 0, size: 1, fly: 1 }; if (Math.hypot(P.vel.x, P.vel.z) > 14) this.near(this.p, 3, (w) => { this.silly(w, 'wobble', 1.6); this.line(w, ['Whoa! What was that?', 'Was that a rocket?', 'So fast!', 'My hair!']); }); } else if (was) P.power = null;
  }
  stop() { if (this.on) this.k.player.power = null; this.on = false; }
  /** lightning behind everybody who is that fast */
  trail(dt: number, me: boolean, runners: Mate[]) {
    if ((this.puff -= dt) > 0) return; this.puff = 0.03; const one = (p: THREE.Vector3, f: number, v: number) => { if (v > 9) this.fx.burst(V(p.x - Math.sin(f) * 0.6, p.y + 0.5, p.z - Math.cos(f) * 0.6), 'bolt', 2, 0.42); }; const P = this.k.player;
    if (me || this.pulled > 0) one(P.mesh.position, P.facing, Math.hypot(P.vel.x, P.vel.z)); for (const m of runners) one(m.pos, m.facing, m.speed);
  }
  /** Behind a friend with lightning feet this child is just as fast, as long as it runs too. True while it is. */
  follow(dt: number, runners: Mate[], may: boolean) {
    const P = this.k.player, p = P.position, was = this.pulled > 0, v = Math.hypot(P.vel.x, P.vel.z); let m: Mate | null = null;
    if (may && v > 3) for (const r of runners) { const dx = r.pos.x - p.x, dz = r.pos.z - p.z, d = Math.hypot(dx, dz); if (r.speed > 9 && d < PULL * (was ? 1.6 : 1) && Math.abs(r.pos.y - p.y) < 6 && (d < 3 || (dx * P.vel.x + dz * P.vel.z) / (d * v) > 0.2)) m = r; }
    this.pulled = m ? 0.5 : Math.max(0, this.pulled - dt); if (this.pulled > 0) {
      if (!was) { this.k.stopRides(); if (performance.now() > this.said) { this.said = performance.now() + 20000; this.k.ui.toast(`⚡ ${m?.name ?? 'Lightning'} pulls you along!`, 2.4); } } P.power = { speed: ZOOM * 1.06, jump: 10, more: 0, size: 1, fly: 1 };
      if (m) { const d = m.pos.distanceTo(p); if (d > 2.5) { const k = Math.min(1, dt * 1.6), s = Math.max(v, 1); P.vel.x += ((m.pos.x - p.x) / d * s - P.vel.x) * k; P.vel.z += ((m.pos.z - p.z) / d * s - P.vel.z) * k; } }
    } else if (was) P.power = null; return this.pulled > 0;
  }
}

/** as big as a house */
export const BIG = 5;
export class Giant extends Power {
  /** how big the child is drawn just now */ size = 1; private foot = 0; private arms = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => V(Math.sin((i / 8) * TAU), 0, Math.cos((i / 8) * TAU)));
  private ray = new this.k.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  private cast(x: number, y: number, z: number, d: THREE.Vector3, len: number) { const r = this.ray; r.origin = { x, y, z }; r.dir = { x: d.x, y: d.y, z: d.z }; return this.k.world.castRay(r, len, true, this.k.RAPIER.QueryFilterFlags.ONLY_FIXED, 0xfffffffd /* not trees and lamps */, this.k.player.collider)?.timeOfImpact ?? null; }
  /** no roof overhead, and no walls close by on two sides */
  private room() { const p = this.p; if (this.cast(p.x, p.y + 1.6, p.z, V(0, 1, 0), BIG * 1.9) != null) return false; const h = this.arms.map((d) => this.cast(p.x, p.y + 3, p.z, d, 2) != null); return ![0, 1, 2, 3].some((i) => h[i] && h[i + 4]); }
  step(dt: number, h: Hand) {
    const P = this.k.player, p = this.p; if (h.press) { if (this.on) { this.on = false; sfx('pop'); } else if (P.swimming) this.k.ui.toast('🦶 First get out of the water, then grow!', 2.6); else if (!this.room()) this.k.ui.toast('🦶 You need more room here. Go to an open place!', 3); else { this.k.stopRides(); this.on = true; sfx('boing', { rate: 0.6 }); say(pick(['I am growing!', 'Fee, fi, fo, fum!', 'Look how BIG I am!']), { pitch: 0.8, rate: 0.9 }); this.k.sp.burst(V(p.x, p.y + 1, p.z), 60, [0xffb347, 0xffe14d, 0xffffff], 7, 0.18, -3); } }
    const goal = this.on ? BIG : 1; if (this.size === goal && goal === 1) return; this.size += (goal - this.size) * Math.min(1, dt * 3.2); if (Math.abs(this.size - goal) < 0.02) this.size = goal;
    const s = this.size; if (s === 1) { P.power = null; return; } P.power = { speed: 1 + (s - 1) * 0.25, jump: s > 1.3 ? 9 + s : 0, more: 0, size: s, fly: 1 };
    // the body is only as wide as a child: a giant keeps its shoulders out of the walls
    const wide = 0.42 * s; if (s > 1.5) for (const y of [2.2, 0.8 * s]) for (const d of this.arms) { const t = this.cast(p.x, p.y + y, p.z, d, wide); if (t == null || t < 0.02) continue; const into = P.vel.x * d.x + P.vel.z * d.z, out = Math.max(0, into) + (wide - t) * 5; P.vel.x -= d.x * out; P.vel.z -= d.z * out; }
    const v = Math.hypot(P.vel.x, P.vel.z); if (s > 3 && P.grounded && v > 2) { this.foot -= dt * Math.min(2.4, 0.6 + v / 9); if (this.foot <= 0) { this.foot = 1; this.stomp(p, 1); } } if (s > 3 && P.landed > 6) this.stomp(p, 2.2);
  }
  /** the ground shakes and everybody small hops */
  stomp(at: THREE.Vector3, k: number) { const d = at.distanceTo(this.p); if (d > 40) return; this.k.cam.kick(0.035 * k * (1 - d / 45), 0.22); sfx('thump', { at, vol: 0.6 }); this.near(at, 7 + k * 3, (w) => { if (w.silly?.kind === 'bounce') return; this.silly(w, 'bounce', 0.9); this.line(w, ['A giant! A nice giant!', 'Mind my toes!', 'Hello up there!', 'Whoa! The ground is hopping!']); }); }
  /** small again, not at once */ end() { this.on = false; sfx('pop'); }
  stop() { if (this.size !== 1 || this.on) this.k.player.power = null; this.on = false; this.size = 1; }
}

const NB = 10, SOAP = [0xd9f6ff, 0xffffff, 0xffc4f0], /** nobody floats longer than this */ FLOAT = 40;
export class Bubble extends Power {
  private balls: THREE.InstancedMesh; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = V(); private a = V(); private t = 0; private cool = 0;
  private up: { w: Walker; t: number }[] = []; /** this child floats in one: whose, and since when */ mine: { t: number; y: number; by: string; /** a friend's bubble pops after so many seconds; the own one with the magic */ max: number } | null = null; /** other players who float in one */ others = new Map<string, number>();
  constructor(...a: ConstructorParameters<typeof Power>) {
    super(...a); this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 26, 18), new THREE.MeshPhysicalMaterial({ color: 0xe0faff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0, iridescence: 1, iridescenceIOR: 1.4, depthWrite: false, emissive: 0x7ad8e8, emissiveIntensity: 0.14 }), NB); this.balls.count = 0; this.balls.frustumCulled = false; this.balls.renderOrder = 6; this.group.add(airy(this.balls));
    this.k.team.on('pw:blow', ([x, y, z, secs]: number[], f) => { const at = V(x, y, z); this.blow(at); const P = this.k.player; if (this.may && !this.mine && P.position.distanceTo(at) < 15) this.into(f.name, secs); });
    this.k.team.on('pw:float', (on: boolean, f) => { const m = this.k.mates.mates.get(f.id); if (on) this.others.set(f.id, 0); else if (this.others.delete(f.id) && m) this.pop(m.pos); });
  }
  /** this child stands free outside and can be lifted */ may = false; /** told when a friend's bubble takes this child */ onGuest: () => void = () => {};
  step(_dt: number, h: Hand) {
    if (this.mine) return; this.on = false; const p = this.p; if (h.press && this.cool <= 0) { this.cool = 0.8; this.cost = 0.25; this.blow(p); this.k.team.tell('pw:blow', [p.x, p.y, p.z, this.secs].map((v) => Math.round(v * 10) / 10)); } if (h.held > 0.4) this.into('', FLOAT);
  }
  private pop(p: THREE.Vector3) { sfx('pop', { at: p }); this.k.sp.burst(V(p.x, p.y + 0.9, p.z), 40, SOAP, 4, 0.13, -1); }
  /** monsters close to the one who blows float up too */
  private blow(at: THREE.Vector3) { this.k.sp.burst(V(at.x, at.y + 1.2, at.z), 40, SOAP, 5, 0.14, 1.4); let n = 0; this.near(at, 14, (w) => { if (this.up.length > NB - 4 || this.up.some((q) => q.w === w)) return; this.up.push({ w, t: -0.14 * n }); if (!n++) this.line(w, ['I am flying! Hee hee!', 'Whoa! Where is the floor?', 'I am a balloon!', 'Look at me! Up, up, up!']); }); }
  private into(by: string, max: number) { if (by) this.onGuest(); const P = this.k.player; this.k.stopRides(); this.mine = { t: 0, y: P.position.y, by, max }; P.bounce(P.swimming ? 9 : 5); this.k.team.tell('pw:float', true); if (by) { this.k.ui.toast(this.k.pad() ? `🫧 ${by} put you in a bubble! ✕ pops it` : `🫧 ${by} put you in a bubble! Space pops it`, 3); } say(pick(['Wheee!', 'I am floating!', 'Up I go!']), KID); }
  /** once a frame while the child is in a bubble; `pops` = a new push of jump or the power button */
  float(dt: number, pops: boolean) {
    const b = this.mine!, P = this.k.player, p = P.position; b.t += dt; this.on = !b.by; const top = Math.max(this.k.below(p.x, p.y + 0.5, p.z), this.k.water(p.x, p.z) ?? -99) + 9;
    P.power = { speed: 1.3, jump: 0, more: 0, size: 1, fly: 1 }; P.floatV = cl((Math.max(b.y + 3, top) - p.y) * 1.5, -2.5, 4.6) + Math.sin(this.t * 2) * 0.35; airPose(P.kid, this.t, 0);
    if (pops && b.t > 0.7 || b.t > b.max) this.out();
  }
  /** it pops, and the child floats down softly (`soft` in index.ts) */
  out() { if (!this.mine) return; this.mine = null; this.on = false; this.cool = 0.5; const P = this.k.player; P.floatV = null; P.power = null; this.k.team.tell('pw:float', false); this.pop(P.position); this.onOut(); } onOut: () => void = () => {};
  stop() { this.out(); this.on = false; }
  always(dt: number) {
    this.t += dt; this.cool -= dt; let n = 0; const put = (x: number, y: number, z: number, r: number) => { if (n >= NB) return; const q = r * (1 + Math.sin(this.t * 3 + n) * 0.03); this.balls.setMatrixAt(n++, this.m4.compose(this.a.set(x, y, z), this.q, this.s.set(q, 2 * r - q, q))); };
    if (this.mine) { const m = this.k.player.mesh.position; put(m.x, m.y + 0.85, m.z, 1.45 * Math.min(1, this.mine.t * 3 + 0.2)); }
    for (const [id, t] of this.others) { const m = this.k.mates.mates.get(id); if (!m || t > FLOAT + 3) { this.others.delete(id); continue; } this.others.set(id, t + dt); if (m.here) put(m.pos.x, m.pos.y + 0.85, m.pos.z, 1.45 * Math.min(1, t * 3 + 0.2)); }
    this.up = this.up.filter((q) => { const { w } = q; q.t += dt; if (q.t < 0) return true; const g = w.m.g.position, h = (w.m.top ?? 1.6) * 0.5; if (q.t > 6.4 || w.duel) { this.k.sp.burst(V(g.x, g.y + h, g.z), 13, SOAP, 4, 0.12, -1); return false; } const u = Math.min(1, q.t / 1.8); w.lift = 4.4 * u * u * (3 - 2 * u) + Math.sin(q.t * 2.2) * 0.3 * u + 0.05; this.silly(w, 'dance', 6); put(g.x, g.y + h, g.z, (h * 1.55 + 0.25) * Math.min(1, q.t * 4 + 0.1)); return true; });
    this.balls.count = n; if (n) this.balls.instanceMatrix.needsUpdate = true;
  }
}
type Walker = import('../../actors/crowd').Walker;
