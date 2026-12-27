// Going along with the friend: in the seat beside or behind them, in a car, a boat, a plane, a helicopter, on a horse,
// a dragon or a bike. The friend drives, this browser only looks after its own child: it sits where the friend's thing
// is in this picture, so nothing slides, however fast it goes. The friend's browser hangs our child on its own thing
// (`Look.on` = 'with:<name>', the pose is told as seen from there; friends.ts).
// A bike gets longer when somebody hops on: a second seat, handlebar, pedals and wheel (`tandem`).
import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Stage } from '../world/beach/houses';
import type { Usable } from '../world/interiors';
import { HOW } from '../ui/hud';
// @ts-ignore preview code is plain JS
import { rbox } from '../world/v2/core.js';
import { Kit } from '../world/kit';
import type { Friends, Mate } from './friends';
import type { Team } from './team';

HOW.along = ['Hold Space: hands up, E gets out', 'Hold ✕: hands up, □ gets out'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** bikes and the like that somebody can hop on behind the friend: how far back, how high the seat is, how far away the camera */
const BEHIND: Record<string, [number, number, number]> = { bike: [-1.2, 0.93, 1.5], ebike: [-0.62, 1.0, 1], moto: [-0.62, 1.0, 1.4], quad: [-0.62, 1.12, 1.8], sled: [-0.66, 0.92, 1.8] };
const FLIES = /^(plane|heli|ufo|dragon|beast)/;
/** From the seat of the one who drives to ours, and how far away the camera is. `x` = where the driver sits across. */
function beside(key: string, g: THREE.Object3D, x: number): [number, number, number, number] {
  const kind = key.split(':')[0], big = size(g);
  if (kind === 'car' || key === 'mk:car') return [Math.abs(x) > 0.2 ? -2 * x : 0, 0, Math.abs(x) > 0.2 ? 0 : -0.8, 1.5 + Math.max(0, big.z - 2.3) * 2.2];
  if (key === 'mk:ski') return [0, 0.06, -0.62, 3]; if (kind === 'boat') return big.z > 8 ? [-1, 0, 0, 14] : big.z < 2.2 ? [0, 0.06, -0.62, 3] : [0, 0, -1.35, 3.4];
  if (kind === 'plane') return big.z > 9 ? [1, 0, 0, 26] : [0, 0.06, -0.85, 10]; if (kind === 'heli') return [0, 0.06, -0.8, 8]; if (kind === 'ufo') return [0.75, 0, -0.2, 12];
  if (kind === 'dragon') return [0, 0.05, -0.75, 9]; if (key === 'pet') return [0, 0.04, -0.5, 3]; return [0, 0.04, -0.6, kind === 'horse' ? 1.5 : 3];
}
/** half as big as it is, each way (looked at once) */
const sizes = new WeakMap<THREE.Object3D, THREE.Vector3>();
function size(g: THREE.Object3D) { let s = sizes.get(g); if (!s) { const p = g.position.clone(), q = g.quaternion.clone(); g.position.set(0, 0, 0); g.quaternion.identity(); g.updateMatrixWorld(true); s = new THREE.Box3().setFromObject(g).getSize(V()).multiplyScalar(0.5); g.position.copy(p); g.quaternion.copy(q); g.updateMatrixWorld(true); sizes.set(g, s); } return s; }

/** the back half of a bike for two: it hangs on the child who rides in front */
export function tandem(color: number) {
  const g = new THREE.Group(), k = new Kit(), bar = (r: number, c: number, a: THREE.Vector3, b: THREE.Vector3) => { const m = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); m.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); k.add(m, c); }, steel = 0xb9c2d6;
  bar(0.035, color, V(0, 0.8, -0.24), V(0, 0.8, -1.18)); bar(0.035, color, V(0, 0.42, -0.05), V(0, 0.42, -1.02)); bar(0.035, color, V(0, 0.42, -1.02), V(0, 0.86, -1.22)); for (const x of [-0.06, 0.06]) { bar(0.02, color, V(x, 0.36, -1.58), V(0, 0.82, -1.2)); bar(0.02, color, V(x, 0.36, -1.58), V(0, 0.42, -1.02)); }
  bar(0.03, steel, V(0, 0.8, -0.5), V(0, 1.06, -0.62)); bar(0.025, steel, V(-0.28, 1.08, -0.68), V(0.28, 1.08, -0.68)); for (const x of [-0.28, 0.28]) k.cyl(0.035, 0.035, 0.12, 0xff5ca8, x, 1.08, -0.68, { rz: PI / 2 }); k.add(rbox(0.28, 0.1, 0.36, 0.05), 0x3a2f55, 0, 0.92, -1.24);
  k.mesh(g, { roughness: 0.4 }).castShadow = true;
  const w = new Kit(); w.add(new THREE.TorusGeometry(0.33, 0.045, 8, 26), 0x2b2440, 0, 0, 0, { ry: PI / 2 }).cyl(0.06, 0.06, 0.1, steel, 0, 0, 0, { rz: PI / 2 }); for (let i = 0; i < 6; i++) w.box(0.02, 0.62, 0.025, 0xffe14d, 0, 0, 0, { rx: (i / 6) * PI }); const wheel = new THREE.Group(); w.mesh(wheel).castShadow = true; wheel.position.set(0, 0.36, -1.58); g.add(wheel);
  const p = new Kit(); p.cyl(0.11, 0.11, 0.03, steel, 0.05, 0, 0, { rz: PI / 2 }, 14).box(0.02, 0.18, 0.03, steel, 0.09, 0.09, 0).box(0.02, 0.18, 0.03, steel, -0.09, -0.09, 0).box(0.12, 0.03, 0.1, 0x2b2440, 0.15, 0.17, 0).box(0.12, 0.03, 0.1, 0x2b2440, -0.15, -0.17, 0); const pedals = new THREE.Group(); p.mesh(pedals); pedals.position.set(0, 0.42, -1.02); g.add(pedals);
  g.traverse((o) => { o.userData.noCollide = true; }); return { g, wheel, pedals };
}

export interface AlongTools {
  team: Team; mates: Friends; S: Stage; player: Player; toast: (t: string, secs?: number) => void; say: (t: string) => void;
  /** nothing else has this child: free to climb in */ free: () => boolean; stopRides: () => void;
  ground: (x: number, y: number, z: number) => number;
  /** out in the air: with the parachute */ chute: (from: THREE.Vector3, yaw: number, v: number) => void;
  /** what this child sits in or on now, and the colour of the bike under them */ mine: () => { g: THREE.Object3D; bike: number | null } | null;
}
type Seat = { x: number; y: number; z: number; w: number };
export class Along {
  /** the friend we go along with */ with: Mate | null = null; private key = ''; private t = 0; private up = 0; private from = V(); private ped = 0; private hold: Stage['hold'] = null; /** seconds the hop in takes */ private long0 = 0.45;
  private u: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} }; private guest: Mate | null = null; private long: ReturnType<typeof tandem> | null = null; private longOn: THREE.Object3D | null = null;
  constructor(private k: AlongTools) {}
  /** what the friend sits in or on, when there is room for one more */
  private room(m: Mate): string { if (!m.here || m.f.asleep || m.look?.room !== '' || !m.kid || m.look.on) return ''; if (m.thing && m.thingKey) return m.thingKey; const r = m.look.ride.on; return r && !m.look.ride.jet && BEHIND[r] ? `ride:${r}` : ''; }
  private base(m: Mate): THREE.Object3D { return m.thing?.g ?? m.kid.g; }

  /** the button beside a friend's car, boat, animal ... */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.with || this.k.S.hold) return null; for (const m of this.k.mates.near) {
      const key = this.room(m); if (!key || m.speed > 45) continue; const g = this.base(m), s = m.thing ? size(g) : V(0.5, 1, 1), a = -yawOf(g.quaternion), dx = p.x - g.position.x, dz = p.z - g.position.z, x = Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) - s.x, z = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)) - s.z, d = Math.hypot(Math.max(0, x), Math.max(0, z)), dy = p.y - g.position.y;
      // (what flies is up and away the moment the friend gets in: then a big jump brings us up to it, from anywhere below)
      const close = m.speed <= 3.5 && d <= (s.z > 8 ? 6 : 2.6) && dy >= -5 && dy <= Math.max(3, s.y * 2), below = !close && FLIES.test(key) && d < 24 && dy < 2 && dy > -45; if ((!close && !below) || !this.k.free()) continue; this.u.p.copy(p).setY(p.y + 2.5); this.u.verb = () => `Ride with ${m.name}`; this.u.use = () => this.go(m, key); return { u: this.u, d: close ? -1 : 7 };
    } return null;
  }
  private go(m: Mate, key: string) {
    const P = this.k.player; if (this.k.S.hold) return; this.k.stopRides(); this.with = m; this.key = key; this.t = 0; this.up = 0; this.from.copy(P.mesh.position); this.long0 = THREE.MathUtils.clamp(this.from.distanceTo(this.base(m).position) / 22, 0.45, 1.6); P.setSolid(false); P.swimming = P.diving = false; P.carry = null; this.k.say('Wait for me! I am coming too!');
    let over = false; const off = () => { if (over) return; over = true; if (this.k.S.hold === hold) this.k.S.hold = null; this.out(); };
    const hold: NonNullable<Stage['hold']> = { verb: /^(ride:|horse|beast|dragon|pet|mk:ski)/.test(key) ? 'Get off' : 'Get out', how: 'along', lift: 2.6, off, step: (dt, _x, _y, push) => { if (!this.still()) { off(); return false; } this.t += dt; this.up += ((push ? 1 : 0) - this.up) * Math.min(1, dt * 8); return true; }, view: () => this.view() } as NonNullable<Stage['hold']>;
    this.k.S.hold = this.hold = hold; this.place(0);
  }
  private still() { const m = this.with; return !!m && this.k.mates.mates.get(m.f.id) === m && m.here && this.room(m) === this.key; }
  private o = { p: V(), q: new THREE.Quaternion(), far: 2 };
  /** our seat right now */
  private seat() {
    const m = this.with!, o = this.o, g = this.base(m); if (m.thing) { const r = m.track.now, [x, y, z, far] = beside(this.key, g, r.p.x); o.p.set(r.p.x + x, r.p.y + y, r.p.z + z).applyQuaternion(g.quaternion).add(g.position); o.q.copy(g.quaternion).multiply(r.q); o.far = far; }
    else { const [z, y, far] = BEHIND[this.key.slice(5)]; o.p.set(0, y - 0.82, z).applyQuaternion(g.quaternion).add(g.position); o.q.copy(g.quaternion); o.far = far; } return o;
  }
  /** After the friends moved, before our child is drawn: right in the seat. */
  place(dt: number) {
    if (!this.with || !this.still()) return; const P = this.k.player, m = this.with, o = this.seat(), k = Math.min(1, this.t / this.long0), up = V(0, 0.82, 0).applyQuaternion(o.q), at = o.p.clone().add(up); if (k < 1) { at.lerpVectors(this.from.clone().add(V(0, 0.82, 0)), at, k * k * (3 - 2 * k)); at.y += Math.sin(k * PI) * 0.9; }
    this.ped += m.speed * 1.1 * dt; const bike = this.key === 'ride:bike', astride = !m.thing || /^(horse|beast|dragon|pet)/.test(this.key) || this.key === 'mk:ski';
    P.orient = (P.orient ?? new THREE.Quaternion()).copy(o.q); P.seat = { x: at.x, y: at.y, z: at.z, facing: yawOf(o.q), legsOut: this.key.includes('car'), pose: (kid) => {
      const h = this.up; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; if (bike) { const a = this.ped + i * PI; kid.legs[i].rotation.x = -1.05 + Math.sin(a) * 0.42; kid.knees[i].rotation.x = 1.0 - Math.cos(a) * 0.42; } else if (astride) { kid.legs[i].rotation.set(-1.15, 0, s * 0.42); kid.knees[i].rotation.x = 1.15; }
        const down = m.thing && !astride ? -0.7 : -1.25; kid.arms[i].rotation.set(down + (-2.9 - down) * h, 0, s * (0.12 + 0.2 * h)); kid.elbows[i].rotation.set(-0.35 * (1 - h), 0, 0); } } };
  }
  private view() { const m = this.with!, o = this.o, g = this.base(m); return { p: g.position.clone().add(V(0, this.key.includes('boat') && size(g).z > 8 ? 5 : 1, 0)), h: yawOf(o.q), v: m.speed, far: o.far, chase: true }; }
  /** back on our own feet: beside it, in the water, or under the parachute when it is up in the air */
  private out() {
    const P = this.k.player, m = this.with; this.with = null; this.hold = null; P.seat = null; P.carry = null; P.orient = null; if (!m) return; const o = this.o, yaw = yawOf(o.q), at = P.mesh.position.clone(), g = m.thing?.g, wide = (g ? Math.min(5, size(g).x) : 0.4) + 0.9, side = V(-Math.cos(yaw), 0, Math.sin(yaw)), y = this.k.ground(at.x, at.y + 0.5, at.z);
    if (at.y - y > 14) { P.setSolid(true); this.k.chute(at.addScaledVector(side, wide + 1.5), yaw, m.speed); return; }
    for (const s of [1, -1]) { const q = at.clone().addScaledVector(side, wide * s), gy = this.k.ground(q.x, at.y + 1.5, q.z); if (Math.abs(gy - at.y) < 6 || s < 0) { P.setSolid(true); P.teleport(q.x, Math.max(gy, at.y - 6) + 0.05, q.z, yaw); break; } }
  }

  /** once a frame: does the friend go along with us? Then our bike is one for two. */
  update(dt: number) {
    const m = this.k.mates.all.find((q) => q.look?.on?.startsWith('with:') && q.look.on.slice(5) === this.k.team.me.name) ?? null; if (m !== this.guest) { this.guest = m; if (m) { this.k.toast(`🙌 ${m.name} rides with you!`, 2.6); } }
    const me = this.with && this.key === 'ride:bike' ? { on: this.with.kid?.g as THREE.Object3D, c: this.with.look?.ride.color ?? 0x3d8bff, v: this.with.speed } : null, bike = m ? this.k.mine()?.bike ?? null : null, want = me ?? (bike != null ? { on: this.k.player.mesh as THREE.Object3D, c: bike, v: Math.hypot(this.k.player.vel.x, this.k.player.vel.z) } : null);
    if (this.longOn !== (want?.on ?? null)) { this.long?.g.removeFromParent(); this.long?.g.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); this.long = want ? tandem(want.c) : null; if (want) want.on.add(this.long!.g); this.longOn = want?.on ?? null; }
    if (this.long && want) { this.long.wheel.rotation.x += (want.v / 0.38) * dt; this.long.pedals.rotation.x += want.v * 1.1 * dt; }
  }
}
export const yawOf = (q: THREE.Quaternion) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.x * q.x + q.y * q.y));
