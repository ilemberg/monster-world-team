// Race Island: the ground with its eight kinds of land, the crowd, and the pits where the child picks
// a car. The road is in road.ts, the scenery in worlds.ts, the races themselves in race.ts.
import * as THREE from 'three';
import type { R } from '../../../engine/physics';
import { noClimb, thin } from '../../../engine/thin';
import { raceIsle } from '../shape';
import type { IsleTools } from '../robotIsle';
import { Kit } from '../../kit';
// @ts-ignore preview code is plain JS
import { rbox } from '../../v2/core.js';
import { monsterVoice, say } from '../../../audio/voice';
import { Riders } from '../../park/ride';
import type { Usable } from '../../interiors';
import { AT, CRATERS, HALF, ICE, PITS, RACE, RPIER2, VOLC, at, frame, groundAt } from './plan';
import { Road } from './road';
import { Worlds } from './worlds';
import { RACERS, raceCar } from './raceCars';

const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });

type World = InstanceType<R['World']>;
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), OX = RACE.x, OZ = RACE.z;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** what the ground is made of: places that stand for each kind of land; the nearest one wins */
type Land = 'grass' | 'sand' | 'jungle' | 'rock' | 'moon' | 'snow' | 'candy';
const SEEDS: [number, number, Land][] = [[0, -168, 'grass'], [-50, -150, 'grass'], [50, -168, 'grass'], [-20, -122, 'grass'], [46, -120, 'grass'], [-86, -130, 'grass'], [128, -118, 'sand'], [160, -56, 'sand'], [180, 0, 'sand'], [120, -62, 'sand'], [128, 6, 'sand'], [100, -104, 'sand'], [168, 36, 'sand'], [134, 80, 'jungle'], [116, 126, 'jungle'], [96, 92, 'jungle'], [84, 168, 'jungle'], [150, 118, 'jungle'], [104, 48, 'jungle'], [VOLC.x, VOLC.z, 'rock'], [VOLC.x + 34, VOLC.z + 20, 'rock'], [VOLC.x - 26, VOLC.z + 34, 'rock'], [10, 176, 'rock'], [6, 66, 'rock'], [0, -40, 'moon'], [46, 8, 'moon'], [-44, -30, 'moon'], [-30, 34, 'moon'], [50, -62, 'moon'], [-66, -80, 'moon'], [ICE.x, ICE.z, 'snow'], [-90, 116, 'snow'], [-140, 122, 'snow'], [-70, 156, 'snow'], [-112, 158, 'snow'], [-172, 142, 'snow'], [-172, 66, 'candy'], [-150, 14, 'candy'], [-178, -30, 'candy'], [-126, -20, 'candy'], [-130, 44, 'candy'], [-150, -60, 'candy']];
const HUE: Record<Land, [number, number]> = { grass: [0x5f9a44, 0x4d8538], sand: [0xc08a50, 0xa96f3a], jungle: [0x3f7a34, 0x55652c], rock: [0x37323c, 0x4a4048], moon: [0x6c6890, 0x58547c], snow: [0xa9b5c6, 0x8fa4bc], candy: [0xb87aa4, 0x8fae8c] };

export class RaceIsle {
  readonly group = new THREE.Group(); readonly box = new THREE.Box3(V(OX - 262, -26, OZ - 262), V(OX + 262, 100, OZ + 262)); readonly road: Road; readonly worlds: Worlds; private riders: Riders; private body: InstanceType<R['RigidBody']>;
  /** the six cars; they stand in the pits unless they race */ readonly cars = RACERS.map((r) => raceCar(r.id)); private t = 0; near = 1e9; private u: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} };
  /** the child wants to drive this one */ onPick: (i: number) => void = () => {}; /** cars out on the track */ out = false; /** cars a friend's race has taken out, while this child is not in it */ away: Set<number> | null = null; /** drivers and winners, put in place by the race */ people: ((r: Riders) => void) | null = null; cheer = 0;
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, readonly k: IsleTools) {
    const g = this.group; g.name = 'race island'; scene.add(g); this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); this.ground(); this.road = new Road(g); world.createCollider(RAPIER.ColliderDesc.trimesh(this.road.solid.pos, this.road.solid.idx)!, this.body);
    const soft = (c: InstanceType<R['ColliderDesc']>, s: boolean) => { const o = world.createCollider(c, this.body); if (s) thin.add(o.handle); };
    this.worlds = new Worlds(g, { solid: (x, y, z, hx, hy, hz, ry = 0, s = false) => { const ramp = Math.abs(z - (OZ - 203.2)) < 0.01 && Math.abs(x - OX) < 0.01; soft(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(ramp ? { x: Math.sin(-0.1175), y: 0, z: 0, w: Math.cos(0.1175) } : { x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), s); }, round: (x, y, z, hy, r, s = false) => soft(RAPIER.ColliderDesc.cylinder(hy, r).setTranslation(x, y, z), s), nightMats: k.nightMats });
    // walking ends at the tunnel: a striped bar across the road at both ends, up while the cars are out; the glass keeps swimmers out
    const Q = Road.PIPE; noClimb.add(world.createCollider(RAPIER.ColliderDesc.trimesh(this.road.pipe.pos, this.road.pipe.idx)!, this.body).handle);
    for (const [s, d] of [[Q.a - 5, 1], [Q.b + 5, -1]] as const) {
      const f = at(s, frame()), o = new THREE.Group(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.s, f.u, f.t)); o.position.copy(f.p); o.quaternion.copy(q); g.add(o); const post = new Kit(); for (const e of [-1, 1]) post.add(rbox(0.7, 1.5, 0.7, 0.14), 0x2b2550, e * (HALF + 0.5), 0.75, 0).ball(0.3, 0xe0a83a, e * (HALF + 0.5), 1.7, 0); o.add(new THREE.Mesh(post.geo(), PAINT));
      for (const e of [-1, 1]) { const b = new Kit(); for (let i = 0; i < 6; i++) b.box(1.04, 0.3, 0.16, i % 2 ? 0xc9ccd6 : 0xc43a3f, -e * (0.5 + i * 1.04), 0, 0); const m = new THREE.Mesh(b.geo(), PAINT); m.position.set(e * (HALF + 0.3), 1.05, 0); m.userData.e = e; o.add(m); this.bars.push(m); }
      const c = f.p.clone().addScaledVector(f.u, 4).addScaledVector(f.t, d * 1.2); noClimb.add(world.createCollider(RAPIER.ColliderDesc.cuboid(9.2, 6, 0.4).setTranslation(c.x, c.y, c.z).setRotation(q), this.body).handle);
    }
    this.riders = new Riders(g, 40); this.home(); this.best2 = null; this.scoreboard();
    g.traverse((o) => { o.userData.noCollide = true; });
  }
  private best2: number | null; private bars: THREE.Mesh[] = []; private up = 0; private hurt = 0;

  private ground() {
    const { pos, idx } = raceIsle.mesh(), n = pos.length / 3, col = new Float32Array(n * 3), c = new THREE.Color(), d = new THREE.Color(), A = SEEDS.map(([x, z, l]) => ({ x, z, a: new THREE.Color(HUE[l][0]), b: new THREE.Color(HUE[l][1]), l })); this.world.createCollider(this.RAPIER.ColliderDesc.trimesh(pos, idx)!, this.body);
    const sand = new THREE.Color(0xbfa273), deep = new THREE.Color(0x5f7f78), rock = new THREE.Color(0x6a5a4c), dirt = new THREE.Color(0x8a6c4c); const N = raceIsle.n + 1, cell = raceIsle.cell;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], u = x - OX, v = z - OZ, w = Math.sin(u * 0.11 + v * 0.07) * 5 + Math.sin(u * 0.05 - v * 0.13) * 6; let d0 = 1e9, d1 = 1e9, s0 = A[0], s1 = A[0]; for (const s of A) { const q = Math.hypot(u + w - s.x, v - w * 0.7 - s.z); if (q < d0) { if (s.l !== s0.l) { d1 = d0; s1 = s0; } d0 = q; s0 = s; } else if (q < d1 && s.l !== s0.l) { d1 = q; s1 = s; } }
      const spot = 0.5 + 0.5 * Math.sin(u * 0.23 + Math.sin(v * 0.17) * 2) * Math.sin(v * 0.21 + 1), k = 0.5 * (1 - ss(0, 9, d1 - d0)); c.copy(s0.a).lerp(s0.b, spot); d.copy(s1.a).lerp(s1.b, spot); c.lerp(d, k);
      const j = Math.floor(i / N), e = i % N, sx = e > 0 && e < N - 1 ? (pos[(i + 1) * 3 + 1] - pos[(i - 1) * 3 + 1]) / (2 * cell) : 0, sz = j > 0 && j < N - 1 ? (pos[(i + N) * 3 + 1] - pos[(i - N) * 3 + 1]) / (2 * cell) : 0, st = Math.hypot(sx, sz); if (s0.l === 'snow') c.lerp(d.set(0x6f8aa8), ss(0.75, 1.3, st) * 0.75); else if (s0.l !== 'rock') c.lerp(s0.l === 'sand' ? d.set(0x9a5a34) : s0.l === 'candy' ? d.set(0x8a5632) : rock, ss(0.6, 1.2, st) * 0.8);
      if (s0.l === 'rock') { const r = Math.hypot(u - VOLC.x, v - VOLC.z); if (r < 20) c.lerp(d.set(0x7a2f18), 1 - ss(12, 20, r)); } if (s0.l === 'sand' && y > 2) c.multiplyScalar(0.9 + 0.2 * (Math.sin(y * 2.4) > 0 && st > 0.5 ? 1 : 0.4)); if (s0.l === 'moon') for (const [cx, cz, r] of CRATERS) { const q = Math.hypot(u - cx, v - cz); if (q < r) c.multiplyScalar(0.72 + 0.28 * ss(r * 0.4, r, q)); }
      if (y < 1.6) c.lerp(s0.l === 'snow' ? d.set(0x9fb2c4) : sand, 1 - ss(0.4, 1.6, y)); if (y < -1.4) c.lerp(deep, ss(1.4, 8, -y)); void dirt; c.toArray(col, i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 })); m.receiveShadow = m.castShadow = true; this.group.add(m);
  }

  /** Everybody back to the pits. */
  home() { this.cars.forEach((c, i) => { const t = this.worlds.turns[i]; c.position.set(0, 0, 0); c.quaternion.identity(); c.rotation.set(0, 0, 0); for (const w of (c.userData.car.front as THREE.Mesh[])) w.rotation.set(0, 0, 0); t.add(c); }); this.out = false; }
  /** One car back to its place. */
  pit(i: number) { const c = this.cars[i], t = this.worlds.turns[i]; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); for (const w of (c.userData.car.front as THREE.Mesh[])) w.rotation.set(0, 0, 0); t.add(c); }
  /** the best lap, on the big board: seconds, or null when nobody drove yet */
  scoreboard(best: number | null = null) { const t = this.worlds.score!; if (best === this.best2 && t.userData.drawn) return; this.best2 = best; t.userData.drawn = true; const c = t.image as HTMLCanvasElement, x = c.getContext('2d')!; x.fillStyle = '#171a2a'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#ffd23f'; for (let i = 0; i < 20; i++) for (const y of [0, 246]) if (i % 2) x.fillRect(i * 26, y, 26, 10); x.textAlign = 'center'; x.font = '700 58px Fredoka, sans-serif'; x.fillText('BEST LAP', 256, 84); x.fillStyle = '#7ff0ff'; x.font = '700 104px Fredoka, sans-serif'; x.fillText(best == null ? '?' : `${Math.floor(best / 60)}:${String(Math.floor(best % 60)).padStart(2, '0')}`, 256, 196); t.needsUpdate = true; }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.out || Math.abs(p.z - (OZ + PITS.z)) > 12 || Math.abs(p.x - OX) > 46) return null; let b: { u: Usable; d: number } | null = null;
    for (let i = 0; i < PITS.n; i++) { if (this.away?.has(i)) continue; const t = this.worlds.turns[i].position, d = Math.hypot(p.x - t.x, p.z - t.z); if (d > 6.2 || (b && b.d < d - 3)) continue; const r = RACERS[i]; this.u.p.copy(t).setY(t.y + 3.1); this.u.verb = () => `Race with ${r.name}`; this.u.use = () => this.onPick(i); b = { u: this.u, d: Math.max(0, d - 3) }; } return b;
  }
  /** `eye` is the camera */
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3, night: number, onFoot = false) {
    this.t += dt; this.near = Math.hypot(kid.x - OX, kid.z - OZ); const far = Math.hypot(eye.x - OX, eye.z - OZ); if (far > 700) return; this.road.update(dt, night); this.worlds.update(dt, eye, this.cheer); this.cheer = Math.max(0, this.cheer - dt * 0.5); if (!this.out) this.worlds.turns.forEach((g, i) => { g.rotation.y = 0.5 + Math.sin(this.t * 0.35 + i) * 0.5; });
    this.up += ((this.out || this.away ? 1 : 0) - this.up) * Math.min(1, dt * 4); for (const b of this.bars) b.rotation.z = -b.userData.e * this.up * 1.35;
    // the crater: hot, hot, hot, and out you fly
    { const x = kid.x - OX - VOLC.x, z = kid.z - OZ - VOLC.z, d = Math.hypot(x, z); this.hurt -= dt; if (onFoot && this.hurt < 0 && d < VOLC.rim && kid.y < VOLC.lava + 1.4 && kid.y > VOLC.lava - 6) { const P = this.k.player; this.hurt = 1.1; const f = P.facing, ox = d > 1 ? x / d : Math.sin(f), oz = d > 1 ? z / d : Math.cos(f); P.bounce(31); P.vel.set(ox * 17, 31, oz * 17); P.flung = true; this.k.sp.burst(kid.clone().add(new THREE.Vector3(0, 0.4, 0)), 26, [0xff7a1f, 0xffd23f, 0xff3b2f], 4, 0.12, -2); void say(['Hot hot hot!', 'Ouch! Hot feet!', 'Yikes! Lava!'][(Math.random() * 3) | 0], monsterVoice(71, 0.5)); } }
    const r = this.riders, t = this.t; r.begin(); for (let i = 0; i < this.worlds.spots.length; i++) { const s = this.worlds.spots[i], d = Math.hypot(s.p.x - eye.x, s.p.z - eye.z); if (d > (s.kind === 'seat' ? 170 : 240)) continue; const j = i * 1.7;
      if (s.kind === 'float') { r.stand(i, this.v.set(s.p.x, s.p.y + Math.sin(t * 0.8 + j) * 0.9, s.p.z), s.h + Math.sin(t * 0.3 + j), Math.sin(t * 0.5 + j) * 0.9, 0, 1.5, true); continue; }
      if (s.kind === 'slide') { r.stand(i, this.v.set(s.p.x + Math.sin(t * 0.7 + j) * 2.4, s.p.y, s.p.z + Math.cos(t * 0.7 + j) * 2.4), t * 0.7 + j + PI / 2, 0.14, 0, 1.2, s.wild); continue; }
      const hop = Math.max(0, Math.sin(t * (5 + (i % 3)) + j)) * (s.wild ? 0.5 : 0.12 + this.cheer * 0.5); r.stand(i, this.v.copy(s.p).setY(s.p.y + hop), s.h + Math.sin(t * 0.9 + j) * 0.25, Math.sin(t * 2.4 + j) * 0.07, hop < 0.03 ? 0.05 : -0.03, 1.15, s.wild); } this.people?.(r); r.end();
  }
  private v = V();
  lights(put: (kind: 'post' | 'bulb' | 'crystal' | 'torch', x: number, y: number, z: number, c: number, s?: number) => void) { for (const l of this.worlds.lamps) put('bulb', l.p.x, l.p.y, l.p.z, l.c, 1); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put('post', OX - 40 + i * 16, 3.04, OZ + (s > 0 ? -160.4 : -196.5), i % 2 ? 0xffd98a : 0x8fe8ff); for (const s of [-1, 1]) put('post', OX + s * 2.6, RPIER2.y, OZ - 214, 0xffd98a); void AT; void groundAt; }
}
