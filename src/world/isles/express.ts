// The island planes. On the beach is a pier with a plane on floats for each island. The child
// climbs in, the plane talks, takes off from the water and flies there by itself; the same plane
// waits at the island's own pier for the way home. It is always at the end where the child is.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { Kit } from '../kit';
import { floats } from '../ocean';
import type { Usable } from '../interiors';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Sparkles } from '../../fx/sparkles';
import { say, monsterVoice } from '../../audio/voice';
import { board, type IsleId, type IslePlane } from './planes';
import { botGlow } from '../../actors/botSuit';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';

type World = InstanceType<R['World']>; type P3 = [number, number, number];
const PI = Math.PI, SEA = -1.25, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** the pier on the beach, at the end of the street west of the plaza */
export const ISLE_PIER = { x: -88, z0: 403, z1: 494, y: 0.55, half: 2.2 };
export interface Line {
  id: IsleId; name: string; plane: IslePlane; colors: [string, string]; voice: number;
  /** from the beach (first) to the island (last): points over the sea; y is above the water */ path: P3[];
  /** where the child stands to get on and off: at the beach, and at the island */ beach: THREE.Vector3; isle: THREE.Vector3; isleFace: number;
  /** top speed, for the far islands */ top?: number;
  talk: { out: string; back: string; land: string }; onLand?: () => void;
}
interface Flight extends Line { curve: THREE.CatmullRomCurve3; len: number; at: 'beach' | 'isle'; s: number; v: number; yaw: number; bank: number; pitch: number; body: InstanceType<R['RigidBody']>; hum: number }

export class Express {
  readonly group = new THREE.Group(); readonly lines: Flight[] = []; /** the one the child flies in now */ on: Flight | null = null;
  private stage: 'board' | 'turn' | 'fly' | 'out' = 'board'; private t = 0; private p = V(); private q = V(); private u: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} }; private spray = 0;
  constructor(scene: THREE.Scene, RAPIER: R, private world: World, private k: { player: Player; cam: FollowCam; sp: Sparkles; title: (t: string) => void; stop: () => void }, lines: Line[]) {
    const g = this.group; g.name = 'island planes'; scene.add(g); const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), { x, z0, z1, y, half } = ISLE_PIER, len = z1 - z0, solid = (px: number, py: number, pz: number, hx: number, hy: number, hz: number, rx = 0, soft = false) => { const c = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(px, py, pz).setRotation({ x: Math.sin(rx / 2), y: 0, z: 0, w: Math.cos(rx / 2) }), body); if (soft) thin.add(c.handle); };
    // planks, posts with ropes, bollards with lights
    const k2 = new Kit(), L = new Kit(); k2.add(rbox(half * 2, 0.26, len, 0.06), 0xb98652, x, y - 0.13, (z0 + z1) / 2).box(half * 2, 0.22, 8, 0xb98652, x, y - 0.6, z0 - 3.8, { rx: -0.12 }); for (let z = z0; z < z1; z += 0.95) k2.box(half * 2, 0.03, 0.06, 0x7a5236, x, y + 0.01, z); solid(x, y - 0.13, (z0 + z1) / 2, half, 0.13, len / 2); solid(x, y - 0.6, z0 - 3.8, half, 0.11, 4, -0.12);
    const at = lines.map((l) => ({ z: l.beach.z, s: Math.sign(l.path[0][0] - x) })); for (let z = z0 + 2; z <= z1; z += 5) for (const s of [-1, 1]) { k2.cyl(0.15, 0.18, 6, 0x7a5236, x + s * half, y - 1.9, z).cyl(0.17, 0.17, 0.08, 0xffc928, x + s * half, y + 0.98, z); if (z + 5 < z1 && !at.some((q) => q.s === s && Math.abs(q.z - z - 2.5) < 3.2)) { k2.cyl(0.035, 0.035, 5, 0xe8d9b0, x + s * half, y + 0.72, z + 2.5, { rx: PI / 2 }, 6); solid(x + s * half, y + 0.45, z + 2.5, 0.06, 0.45, 2.5, 0, true); } }
    for (let z = z0 + 7; z <= z1; z += 15) for (const s of [-1, 1]) L.ball(0.13, s > 0 ? 0xffd98a : 0x8fe8ff, x + s * half, y + 1.14, z);
    // the gate: a plane's nose with a propeller over it
    for (const s of [-1, 1]) { k2.cyl(0.2, 0.26, 5.4, 0xe8762e, x + s * 2.6, 1.9, z0 + 1).ball(0.34, 0xffc928, x + s * 2.6, 4.7, z0 + 1); solid(x + s * 2.6, 1.9, z0 + 1, 0.24, 2.7, 0.24, 0, true); } k2.add(rbox(7.2, 1.5, 0.4, 0.2), 0x2b3350, x, 5.2, z0 + 1).ball(0.7, 0xe8762e, x, 6.6, z0 + 1, { sz: 1.4 }).cyl(0.16, 0.2, 0.4, 0xffc928, x, 6.6, z0 - 0.1, { rx: PI / 2 });
    k2.mesh(g, { roughness: 0.8 }); if (!L.empty) g.add(new THREE.Mesh(L.geo(), botGlow)); const prop = new THREE.Group(), pk = new Kit(); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; pk.add(rbox(0.34, 1.5, 0.08, 0.04), 0xd9dde6, Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0, { rz: -a, ry: 0.4 }); } pk.mesh(prop, { roughness: 0.5 }); prop.position.set(x, 6.6, z0 - 0.35); g.add(prop); this.prop = prop;
    for (const s of [-1, 1]) { const b = board('ISLAND PLANES', '#2b3350', '#ffc928', 6.8, 1.2); b.position.set(x, 5.2, z0 + 1 + s * 0.21); b.rotation.y = s > 0 ? 0 : PI; g.add(b); }
    for (const l of lines) {
      const pts = l.path.map(([a, b, c]) => V(a, SEA + b, c)), curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 400; const s = Math.sign(pts[0].x - x), b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(1, 1.3, 4.2).setTranslation(0, 2, 0), b); for (const q of [-1, 1]) world.createCollider(RAPIER.ColliderDesc.cuboid(0.4, 0.4, 3.8).setTranslation(q * 1.75, 0.3, 0), b);
      // a board by the berth
      const post = new Kit(); post.cyl(0.07, 0.07, 2.4, 0x7a5236, x + s * (half - 0.2), y + 1.2, l.beach.z - 3.6).add(rbox(0.14, 1.0, 3.0, 0.06), new THREE.Color(l.colors[0]).getHex(), x + s * (half - 0.2), y + 2.4, l.beach.z - 3.6); post.mesh(g, { roughness: 0.7 }); const sg = board(l.name.toUpperCase(), l.colors[0], l.colors[1], 2.8, 0.8); sg.position.set(x + s * (half - 0.29), y + 2.4, l.beach.z - 3.6); sg.rotation.y = -s * PI / 2; g.add(sg);
      scene.add(l.plane.g); const f: Flight = { ...l, curve, len: curve.getLength(), at: 'beach', s: 0, v: 0, yaw: 0, bank: 0, pitch: 0, body: b, hum: 0 }; this.lines.push(f); this.moor(f, 'beach'); f.plane.flying = true; f.plane.name = `plane to ${f.name}`; f.plane.home.copy(pts[0]); f.plane.host = { back: () => this.back(f) };
    }
    g.traverse((o) => { o.userData.noCollide = true; }); for (const l of lines) l.plane.g.traverse((o) => { o.userData.noCollide = true; });
  }
  private prop: THREE.Group;
  private moor(f: Flight, at: 'beach' | 'isle') { f.at = at; f.v = 0; f.bank = 0; f.pitch = 0; f.s = at === 'beach' ? 0 : f.len; f.curve.getPointAt(f.s / f.len, this.p); const d = f.curve.getTangentAt(f.s / f.len, this.q); f.yaw = Math.atan2(d.x, d.z) + (at === 'beach' ? PI : 0); this.place(f); f.body.setTranslation(this.p, true); f.body.setRotation({ x: 0, y: Math.sin(f.yaw / 2), z: 0, w: Math.cos(f.yaw / 2) }, true); f.body.setEnabled(true); }
  /** The child wants to fly it themselves: from now on it is a plane like any other, until it is left far away. */
  take(): { plane: IslePlane; yaw: number; v: number } | null {
    const f = this.on; if (!f || this.stage === 'board' || this.stage === 'out') return null; this.on = null; return { plane: f.plane, yaw: f.yaw, v: Math.max(f.v, 4) };
  }
  private kid = V();
  /** left far away: it waits at its pier again, at the end nearest to the child */
  private back(f: Flight) { const d = (u: number) => { const o = f.curve.getPointAt(u, this.q); return Math.hypot(o.x - this.kid.x, o.z - this.kid.z); }, a = d(0), b = d(1); this.moor(f, a < b ? (a > 70 ? 'beach' : 'isle') : b > 70 ? 'isle' : 'beach'); f.plane.flying = true; }
  private place(f: Flight) { f.curve.getPointAt(Math.max(0, Math.min(1, f.s / f.len)), this.p); { const f = floats(this.p.x, this.p.z, SEA, 0.5); this.p.y = f < SEA && this.p.y < SEA + 0.6 ? f : Math.max(SEA, this.p.y); } const g = f.plane.g; g.position.copy(this.p); g.rotation.set(-f.pitch, f.yaw, f.bank, 'YXZ'); if (this.p.y < SEA + 0.05) g.position.y += Math.sin(this.t * 1.4 + f.voice) * 0.05; }
  private seatAt(f: Flight, o: THREE.Vector3) { f.plane.g.updateMatrixWorld(true); return f.plane.g.localToWorld(o.copy(f.plane.seat)); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.on) return null; let b: { u: Usable; d: number } | null = null;
    for (const f of this.lines) { if (f.plane.mine) continue; const at = f.at === 'beach' ? f.beach : f.isle, d = Math.hypot(p.x - at.x, p.z - at.z); if (d > 3.4 || Math.abs(p.y - at.y) > 2.2 || (b && b.d < d)) continue; this.u.p.copy(at).setY(at.y + 2.3); this.u.verb = () => (f.at === 'beach' ? `Fly to ${f.name}` : 'Fly back to the city'); this.u.use = () => this.go(f); b = { u: this.u, d: d - 0.5 }; }
    return b;
  }
  /** It comes to the beach for the child, wherever it was, and off they go. */
  call(f: Flight) { f.plane.mine = false; if (f.at !== 'beach' || f.s) this.moor(f, 'beach'); f.plane.flying = true; this.go(f); }
  private go(f: Flight) { this.k.stop(); this.on = f; this.stage = 'board'; const P = this.k.player; P.setSolid(false); f.body.setEnabled(false); this.k.cam.manualT = 0; P.hopTo(this.seatAt(f, V()).add(V(0, -0.8, 0)), 0.85, 2); say(f.at === 'beach' ? f.talk.out : f.talk.back, monsterVoice(f.voice * 7, f.voice)); }
  get held() { return !!this.on; }
  view() { const f = this.on!; return { p: this.k.player.mesh.position, h: f.yaw, v: f.v, far: 10 }; }

  /** in step with the physics */
  step(dt: number) {
    const f = this.on; if (!f) return; const P = this.k.player, dir = f.at === 'beach' ? 1 : -1;
    if (this.stage === 'board') { if (P.script) return; this.stage = 'turn'; }
    if (this.stage === 'out') { if (P.script) return; P.setSolid(true); this.on = null; return; }
    const ahead = f.curve.getPointAt(Math.max(0, Math.min(1, (f.s + dir * 12) / f.len)), this.q), here = f.curve.getPointAt(f.s / f.len, this.p), l = Math.hypot(ahead.x - here.x, ahead.z - here.z);
    if (this.stage === 'turn') { const d = turn(Math.atan2(ahead.x - here.x, ahead.z - here.z) - f.yaw); f.yaw += Math.max(-1.7 * dt, Math.min(1.7 * dt, d)); if (Math.abs(d) < 0.03) this.stage = 'fly'; }
    else {
      const gone = dir > 0 ? f.s : f.len - f.s, left = f.len - gone; f.v = Math.min(f.top ?? 62, 5 + gone * 0.8, 1.4 + Math.sqrt(26 * left)); // off quickly, and down and stopped within a few seconds
      f.s = Math.max(0, Math.min(f.len, f.s + dir * f.v * dt));
      if (l > 5) { const d = turn(Math.atan2(ahead.x - here.x, ahead.z - here.z) - f.yaw); f.yaw += d * Math.min(1, dt * 2.6); f.bank += (Math.max(-0.5, Math.min(0.5, -d * 1.2)) * Math.min(1, Math.max(0, here.y - SEA) / 8) - f.bank) * Math.min(1, dt * 2.5); f.pitch += (Math.atan2(Math.max(SEA, ahead.y) - Math.max(SEA, here.y), l) * 0.75 + (here.y < SEA + 0.4 && f.v > 14 ? 0.06 : 0) - f.pitch) * Math.min(1, dt * 3); }
      if (left < 0.25) { const to = f.at === 'beach' ? 'isle' : 'beach', seat = this.seatAt(f, V()).add(V(0, -0.8, 0)); this.moor(f, to); P.seat = null; const at = to === 'isle' ? f.isle : f.beach, face = to === 'isle' ? f.isleFace : PI; P.teleport(seat.x, seat.y, seat.z, face); P.hopTo(at, 0.85, 1.8); this.stage = 'out'; this.k.title(to === 'isle' ? f.name : 'Monster City'); if (to === 'isle') { say(f.talk.land, monsterVoice(f.voice * 7, f.voice)); f.onLand?.(); } return; }
    }
    this.place(f); const s = this.seatAt(f, V()); P.seat = { x: s.x, y: s.y, z: s.z, facing: f.yaw };
  }
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) {
    this.t += dt; this.prop.rotation.z += dt * 2;
    this.kid.copy(kid);
    for (const f of this.lines) {
      if (f.plane.mine) continue;
      const g = f.plane.g; if (f !== this.on) { const here = Math.hypot(g.position.x - kid.x, g.position.z - kid.z), o = f.at === 'beach' ? f.curve.getPointAt(1, this.q) : f.curve.getPointAt(0, this.q), there = Math.hypot(o.x - kid.x, o.z - kid.z); if (here > 260 && there < here && there > 110) this.moor(f, f.at === 'beach' ? 'isle' : 'beach'); if (g.position.distanceTo(eye) > 260) continue; this.place(f); }
      const run = f === this.on && this.stage !== 'board'; f.hum += ((run ? 1 : 0) - f.hum) * Math.min(1, dt * 2); for (const p of f.plane.props) p.rotation.z += dt * (0.4 + f.hum * 42); f.plane.live(this.t, f.v);
      if (run && g.position.y < SEA + 0.5 && f.v > 7) { this.spray -= dt; if (this.spray <= 0) { this.spray = 0.04; for (const s of [-1, 1]) this.k.sp.burst(this.p.set(g.position.x + Math.cos(f.yaw) * 1.9 * s - Math.sin(f.yaw) * 3, SEA + 0.2, g.position.z - Math.sin(f.yaw) * 1.9 * s - Math.cos(f.yaw) * 3), 3, [0xe8fbff, 0xbfeaff, 0xffffff], 2.4 + f.v * 0.05, 0.14, -7); } }
    }
  }
}
