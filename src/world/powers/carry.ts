// Magic hands (cars, rocks and the other player float through the air) and how one player goes along with the other:
// by the hand of a flying one, on the shoulder of a giant, or held up by magic hands. Whoever is carried works out
// their own place from the picture of the other player, so it needs no messages while it goes on.
import * as THREE from 'three';
import { Power, V, cl, pick, airy, type Hand } from './tools';
import { airPose } from './move';
import type { Mate, Thing } from '../../net/friends';
import type { Car } from '../cars';
import { thin } from '../../engine/thin';
import { say } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { HOW } from '../../ui/hud';

type Body = InstanceType<import('../../engine/physics').R['RigidBody']>;
const FAR = 26, AHEAD = 6.5, ROCKS = 4, VIOLET = [0xc08bff, 0xffffff, 0x8f6bff];
/** what floats in front of somebody's hands: a car, a rock that came out of the ground, or a player (by the id of the browser) */
interface Held { key: string; h: number; /** how far in front */ d: number; g: THREE.Object3D | null; thing: Thing | null; at: THREE.Vector3; yaw: number; down?: number }
export class Hands extends Power {
  /** what this child holds, and what the others hold */ mine: Held | null = null; readonly others = new Map<string, Held>();
  private rocks: { g: THREE.Mesh; body: Body; until: number }[] = []; private falling: Held[] = []; private told = 0; private tellT = 0; private spark = 0; private t = 0;
  /** a friend lifts this child: told where to float */ onLifted: (m: Mate) => void = () => {}; onDropped: () => void = () => {};
  constructor(...a: ConstructorParameters<typeof Power>) {
    super(...a); const { RAPIER, world } = this.k, g = new THREE.IcosahedronGeometry(1.5, 2), P = g.attributes.position as THREE.BufferAttribute, C = new Float32Array(P.count * 3), c = new THREE.Color(), v = V(); // a mossy rock, flat enough on top to stand on
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = 1 + 0.13 * Math.sin(v.x * 3.1 + v.z * 2.3) + 0.1 * Math.sin(v.y * 4.3 + v.x * 2.1); v.multiplyScalar(n); v.y = Math.min(v.y * 0.95, 1.02); P.setXYZ(i, v.x, v.y, v.z); c.set(v.y > 0.8 ? 0x7fc05a : 0x9a94a8).offsetHSL(0, 0, Math.sin(v.x * 9 + v.z * 7) * 0.03).toArray(C, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
    for (let i = 0; i < ROCKS; i++) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.visible = false; this.group.add(airy(m)); const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(i * 6, -480, 0)); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(1.2, 1.35).setTranslation(0, -0.2, 0), body).handle); body.setEnabled(false); this.rocks.push({ g: m, body, until: 0 }); }
    this.k.team.on('pw:hold', ([key, h, d]: [string, number, number], f) => { const q = this.others.get(f.id); if (q && q.key === key) { q.h = h; return; } if (q) this.lose(f.id); const m = this.k.mates.mates.get(f.id); if (!m) return; if (key === 'kid:' + this.k.team.me.id) { this.onLifted(m); this.others.set(f.id, { key, h, d, g: null, thing: null, at: V(), yaw: 0 }); return; } const n = this.grab(key, h, d); if (n) { if (this.mine?.key === key) this.letGo(); this.others.set(f.id, n); } });
    this.k.team.on('pw:drop', (_: unknown, f) => this.lose(f.id));
  }
  /** the thing behind a key, ready to float */
  private grab(key: string, h: number, d: number): Held | null {
    const [kind, id] = key.split(':'); if (kind === 'kid') return { key, h, d, g: null, thing: null, at: V(), yaw: 0 };
    this.falling = this.falling.filter((q) => { if (q.key !== key) return true; q.thing?.hold(false); return false; }); if (kind === 'rock') { const r = this.rocks[Number(id)]; if (!r) return null; r.body.setEnabled(false); r.until = 0; const fresh = !r.g.visible; r.g.visible = true; return { key, h, d, g: r.g, thing: null, at: fresh ? V(0, -999, 0) : r.g.position.clone(), yaw: r.g.rotation.y }; }
    const t = this.k.things.get(key, null); if (!t) return null; t.hold(true); return { key, h, d, g: t.g, thing: t, at: t.g.position.clone(), yaw: t.g.rotation.y };
  }
  private lose(id: string) { const q = this.others.get(id); if (!q) return; this.others.delete(id); if (q.key.startsWith('kid:')) { if (q.key === 'kid:' + this.k.team.me.id) this.onDropped(); } else this.falling.push(q); }
  /** this child does not want to be held any more */ wriggle(m: Mate) { this.others.delete(m.f.id); this.k.team.tell('pw:free', null, m.f); }
  /** height of the hands' friend over the one who lifts */ liftOf(m: Mate) { const q = this.others.get(m.f.id); return q?.key === 'kid:' + this.k.team.me.id ? q : null; }

  private find(): { key: string; car?: Car; d: number } | null {
    const P = this.k.player, p = this.p, fx = Math.sin(P.facing), fz = Math.cos(P.facing); let best: { key: string; car?: Car; d: number } | null = null, bs = 1e9; const see = (q: THREE.Vector3, key: string, car?: Car) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > FAR || Math.abs(q.y - p.y) > 9) return; const c = (dx * fx + dz * fz) / Math.max(d, 0.01); if (c < (d < 5 ? 0.3 : 0.82)) return; const s = d * (1 + (1 - c) * 6); if (s < bs) { bs = s; best = { key, car, d }; } };
    for (const m of this.k.mates.near) if (m.look?.room === '' && !m.look.thing && !m.busy) see(m.pos, 'kid:' + m.f.id); for (const c of this.k.cars) { if (!c.g.visible || c.friend || c.own || c.g.position.y < -10) continue; if (Math.abs(c.g.position.x - p.x) > FAR || Math.abs(c.g.position.z - p.z) > FAR) continue; const n = this.k.things.name({ car: c, boat: null, plane: null, heli: null, ufo: false, dragon: null, beast: null, pet: false }); if (n && !n.make && !this.k.team.whose(n.key)) see(c.g.position, n.key, c); }
    this.rocks.forEach((r, i) => { if (r.g.visible && ![...this.others.values()].some((q) => q.key === 'rock:' + i)) see(r.g.position, 'rock:' + i); }); return best;
  }
  step(dt: number, h: Hand) {
    const P = this.k.player; if (h.press) { if (this.mine) { this.letGo(); return; } if (P.swimming) { this.k.ui.toast('🖐️ First get out of the water!', 2.4); return; } let q = this.find(); if (!q) { let i = this.rocks.findIndex((r) => !r.g.visible); if (i < 0) i = this.rocks.findIndex((r, k) => r.until > 0 && ![...this.others.values()].some((o) => o.key === 'rock:' + k)); if (i < 0) return; this.rocks[i].g.visible = false; q = { key: 'rock:' + i, d: AHEAD }; } // nothing heavy here: a rock comes out of the ground
      if (!q.key.startsWith('kid:') && !this.k.team.take(q.key)) return; const n = this.grab(q.key, 1.2, AHEAD); if (!n) return; this.k.stopRides(); this.mine = n; this.on = true; this.told = n.h; this.k.team.tell('pw:hold', [n.key, n.h, n.d]); sfx('whine', { vol: 0.5 }); sfx('shimmer', { at: P.mesh.position }); say(pick(['Up you go!', 'Abracadabra!', 'Heavy? Not for me!']), { pitch: 1.35, rate: 1 }); }
    const q = this.mine; if (!q) { this.on = false; return; } q.h = cl(q.h + ((h.up ? 1 : 0) - (h.down ? 1 : 0)) * dt * 8, 0.3, 42); P.power = { speed: 1, jump: 0.01, more: 0, size: 1, fly: 1 }; // (Space lifts the thing, not the child)
    if ((this.tellT -= dt) <= 0 && Math.abs(q.h - this.told) > 0.1) { this.tellT = 0.12; this.told = q.h; this.k.team.tell('pw:hold', [q.key, Math.round(q.h * 100) / 100, q.d]); } if (q.key.startsWith('kid:') && !this.k.mates.near.some((m) => 'kid:' + m.f.id === q.key)) this.letGo();
    for (let i = 0; i < 2; i++) { P.kid.arms[i].rotation.set(-1.45 - Math.min(0.9, q.h * 0.05) + Math.sin(this.t * 7 + i * 2) * 0.05, 0, (i ? 1 : -1) * 0.18); P.kid.elbows[i].rotation.set(0, 0, 0); }
  }
  letGo() { const q = this.mine; if (!q) return; this.mine = null; this.on = false; this.k.player.power = null; this.k.team.tell('pw:drop'); if (!q.key.startsWith('kid:')) this.falling.push(q); sfx('puff'); }
  stop() { this.letGo(); this.on = false; }
  /** where it floats for somebody who stands here */
  static spot(p: THREE.Vector3, f: number, q: Held) { return V(p.x + Math.sin(f) * q.d, p.y + q.h, p.z + Math.cos(f) * q.d); }
  private float(q: Held, p: THREE.Vector3, f: number, dt: number) {
    if (!q.g) return; const to = Hands.spot(p, f, q), rock = !q.thing; if (rock) to.y += 0.9; if (q.at.y < -900) { q.at.copy(to); q.at.y = this.k.below(to.x, p.y + 4, to.z) - 1.4; this.k.sp.burst(V(to.x, q.at.y + 1.6, to.z), 40, [0x9a7a5a, 0x7fc05a, 0xd8c8a8], 5, 0.16, -9); sfx('thump', { at: to }); }
    const g = this.k.below(to.x, Math.max(to.y, q.at.y) + 2.5, to.z); to.y = Math.max(to.y, g + (rock ? 1.4 : 0.05)) + Math.sin(this.t * 2) * 0.12; q.at.lerp(to, 1 - Math.exp(-dt * 7)); q.g.position.copy(q.at); q.g.rotation.set(Math.sin(this.t * 1.3) * 0.06, (q.yaw += dt * 0.25), Math.cos(this.t * 1.1) * 0.06);
  }
  always(dt: number) {
    this.t += dt; const P = this.k.player, beam = (p: THREE.Vector3, f: number, to: THREE.Vector3) => { const u = Math.random(), a = V(p.x + Math.sin(f) * 0.7, p.y + 1.15, p.z + Math.cos(f) * 0.7).lerp(to, u); this.k.sp.burst(a, 1, VIOLET, 0.5, 0.13, 0.3); this.k.sp.burst(V(to.x + (Math.random() - 0.5) * 3, to.y + Math.random() * 1.6, to.z + (Math.random() - 0.5) * 3), 1, VIOLET, 0.6, 0.12, 0.6); }, now = (this.spark -= dt) <= 0; if (now) this.spark = 0.035;
    if (this.mine) { this.float(this.mine, P.mesh.position, P.facing, dt); if (now) beam(P.mesh.position, P.facing, this.mine.g ? this.mine.at : Hands.spot(P.mesh.position, P.facing, this.mine)); }
    for (const [id, q] of this.others) { const m = this.k.mates.mates.get(id); if (!m || !m.look || m.look.room) { this.lose(id); continue; } this.float(q, m.pos, m.facing, dt); if (now && m.here) beam(m.pos, m.facing, q.g ? q.at : Hands.spot(m.pos, m.facing, q)); }
    // let go: it sinks down softly and stands there
    this.falling = this.falling.filter((q) => { const g = this.k.below(q.at.x, q.at.y + 0.3, q.at.z), w = this.k.water(q.at.x, q.at.z), rock = !q.thing, y = Math.max(g, w ?? -99) + (rock ? 1.3 : 0); q.down = Math.min(16, (q.down ?? 0) + dt * 20); q.at.y = Math.max(y, q.at.y - q.down * dt); q.g!.position.copy(q.at); if (q.at.y > y + 0.01) return true; q.g!.rotation.set(0, q.yaw, 0); if (q.at.distanceTo(P.mesh.position) < 60) { sfx('thump', { at: q.at }); this.k.sp.burst(V(q.at.x, y + 0.2, q.at.z), 13, [0xd8c8a8, 0xffffff], 4, 0.14, -5); }
      if (rock) { const i = Number(q.key.split(':')[1]), r = this.rocks[i]; r.body.setTranslation({ x: q.at.x, y: q.at.y, z: q.at.z }, false); r.body.setEnabled(true); r.until = this.k.team.now() + 90000; } else q.thing!.hold(false); this.k.team.leave(q.key); return false; });
    for (const r of this.rocks) if (r.g.visible && r.until > 0 && this.k.team.now() > r.until) { r.g.visible = false; r.until = 0; r.body.setEnabled(false); this.k.sp.burst(r.g.position, 13, [0x9a94a8, 0x7fc05a], 4, 0.15, -4); }
  }
}

export type With = 'hand' | 'shoulder' | 'hands';
Object.assign(HOW, { 'pw-hand': ['Hold on tight! E lets go', 'Hold on tight! □ lets go'], 'pw-shoulder': ['What a view! E climbs down', 'What a view! □ climbs down'], 'pw-hands': ['Magic hands hold you. E wriggles free', 'Magic hands hold you. □ wriggles free'] } as Record<string, [string, string]>);
/** Where somebody is who goes along with this child: both browsers use it, each with its own picture of the other one. */
export function place(how: With, kid: any, f: number, out: THREE.Vector3, held?: Held | null) {
  const g = kid.g as THREE.Object3D; if (how === 'hands') return out.copy(held ? Hands.spot(g.position, f, held) : g.position); if (how === 'hand') return out.set(g.position.x + Math.cos(f) * 1.35, g.position.y, g.position.z - Math.sin(f) * 1.35);
  g.updateMatrixWorld(true); (kid.arms[1] as THREE.Object3D).getWorldPosition(out); const s = g.scale.y; return out.set(out.x + Math.cos(f) * 0.12 * s + Math.sin(f) * 0.05 * s, out.y + 0.15 * s, out.z - Math.sin(f) * 0.12 * s + Math.cos(f) * 0.05 * s);
}
/** how the one who is carried looks: in the air beside the other, or sitting */
export function ridePose(how: With, kid: any, t: number, fast: number) {
  if (how === 'hand') airPose(kid, t, fast, 0); else if (how === 'hands') { airPose(kid, t, 0); kid.g.rotation.z = Math.sin(t * 1.4) * 0.12; }
}
