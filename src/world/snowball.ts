// Snowballs. Standing on snow the child can scoop some up (E) and throw it (E): it flies at the
// monster in front, goes splat on its face, and the monster laughs and throws one back. Splats
// stick to walls and trees for a while. By the ski hill four monsters have two snow forts and are
// always having a snowball fight; when snow lies in the city the monsters there start one too.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';
import type { FollowCam } from '../engine/camera';
import type { Usable } from './interiors';
import type { Walker } from '../actors/crowd';
import type { SkiHill } from './skiHill';
import type { Particles } from '../fx/particles';
import type { LearnUi } from '../ui/learnUi';
import { Kit } from './kit';
import { heightAt, inWild, snowAt, SKI_BASE } from './terrain';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import { sfx } from '../audio/sfx';

type World = InstanceType<R['World']>;
export interface SnowTools { player: Player; cam: FollowCam; fx: Particles; ui: LearnUi; crowd: Walker[]; ski: SkiHill; coins(n: number): void; /** snow lies here */ snowy(x: number, z: number): boolean; /** the child can use its hands right now */ free(): boolean }
/** Anything a snowball can hit in the face. */
interface Target { p: THREE.Vector3; r: number; hit(): void }
interface Ball { m: THREE.Mesh; v: THREE.Vector3; t: number; mine: boolean; at: Target | null; on: boolean }
interface Fighter { m: any; g: THREE.Group; p: THREE.Vector3; up: number; t: number; next: number; snow: number; arm: number; side: number; threw: boolean; ph: number; hits: number }

const WHITE = 0xdfe9f8, G = 13, LAUGH = ['Hee hee! Cold!', 'Snow up my nose!', 'You got me!', 'Brrr! My turn!', 'Ha ha! I will get you!', 'It is in my ear!'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Snowballs {
  readonly group = new THREE.Group();
  /** the child has one in its hand */
  holding = false;
  /** summer: water balloons instead (year/scenes.ts), and who wants to know about a hit */ water = false; /** a game is on: no label about snowballs over it */ hush = false; onHit: (() => void) | null = null; private mat = new THREE.MeshStandardMaterial({ color: 0xcfdcf0, roughness: 0.9 }); private made = 0;
  private balls: Ball[] = []; private splats: THREE.InstancedMesh; private splatAt: { m: THREE.Matrix4; t: number }[] = []; private nextSplat = 0;
  private hand: THREE.Mesh; private still = 0; private keep = 0; private act: { t: number; from: number } | null = null; private wet = 0; private streak = 0; private city = 4; private lines = 0;
  private forts: Fighter[] = []; private t = 0; private known = false;
  private u: Usable = { p: V(), reach: 9, verb: () => (this.water ? (this.holding ? 'Throw the water balloon' : 'Take a water balloon') : this.holding ? 'Throw the snowball' : 'Make a snowball'), use: () => (this.holding ? this.throwIt() : this.scoop()) };
  private back: { w: Walker | null; f: Fighter | null; t: number }[] = [];

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: SnowTools) {
    scene.add(this.group); this.group.name = 'snowballs';
    const g = new THREE.IcosahedronGeometry(0.15, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + Math.sin(p.getX(i) * 40) * Math.sin(p.getY(i) * 37 + 1) * Math.sin(p.getZ(i) * 43 + 2) * 0.09; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals();
    const mat = this.mat;
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(g, mat); m.visible = false; m.castShadow = true; this.group.add(m); this.balls.push({ m, v: V(), t: 0, mine: false, at: null, on: false }); }
    this.hand = new THREE.Mesh(g, mat); this.hand.visible = false; this.hand.castShadow = true; this.group.add(this.hand);
    const s = new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 1); this.splats = new THREE.InstancedMesh(s, mat, 26); this.splats.frustumCulled = false; this.splats.count = 0; this.group.add(this.splats);
  }
  /** The two snow forts by the ski hut, with two monsters behind each (after the ground is there). */
  build(parent: THREE.Object3D) {
    const k = new Kit(), cx = SKI_BASE.x + 1, cz = SKI_BASE.z + 15.5, cols: [number, string, string][] = [[0xff9ecb, 'round', 'ears'], [0x7fd8ff, 'egg', 'horns'], [0x9be15d, 'bean', 'tuft'], [0xffb02e, 'pear', 'antenna']];
    for (const s of [-1, 1]) {
      const x = cx + s * 7.5; for (let i = -3; i <= 3; i++) { const z = cz + i * 0.62, bx = x - s * (0.5 - Math.abs(i) * 0.14), y = heightAt(bx, z); for (let j = 0; j < 2; j++) k.box(0.55, 0.42, 0.62, (i + j) % 2 ? 0xc4d2e6 : 0xb4c5de, bx, y + 0.16 + j * 0.42, z + (j ? 0.14 : 0), { ry: -s * i * 0.22 }); if (i % 2) k.box(0.5, 0.3, 0.42, 0xc4d2e6, bx, y + 0.94, z, { ry: -s * i * 0.22 }); }
      { const y = heightAt(x + s * 0.4, cz); k.cyl(0.05, 0.06, 2.6, 0x8a5a36, x + s * 1.6, y + 1.2, cz).box(0.9, 0.55, 0.04, s > 0 ? 0xff5ca8 : 0x3d8bff, x + s * 1.6 + 0.47, y + 2.2, cz); for (let i = 0; i < 6; i++) k.ball(0.15, 0xc4d2e6, x + s * 1.2 + (i % 3) * 0.24 - 0.24, y + 0.1 + (i > 2 ? 0.2 : 0), cz + (i > 2 ? 0.12 : 0) - 0.1); }
      this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(0.4, 0.55, 2.2).setTranslation(x - s * 0.3, heightAt(x, cz) + 0.5, cz));
      for (const e of [-1, 1]) { const n = this.forts.length, [color, shape, top] = cols[n], m = makeMonster({ color, shape, top, eyes: 1 + (n % 3), acc: 'scarf', accColor: s > 0 ? 0xff5ca8 : 0x3d8bff, teeth: 'grin', size: 0.7 }), g = new THREE.Group(); g.add(m.g); parent.add(g); const p = V(x + s * 0.75, 0, cz + e * 1.0); p.y = heightAt(p.x, p.z); g.position.copy(p); g.rotation.y = -s * Math.PI / 2;
        this.forts.push({ m, g, p, up: 0, t: 0, next: 1 + n * 1.3, snow: 0, arm: 0, side: s, threw: false, ph: n * 1.9, hits: 0 }); }
    }
    k.mesh(parent, { roughness: 0.85 });
  }
  get actors() { return this.forts.map((f) => f.g); }

  // ---------- the action button ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    const pl = this.k.player; if (!this.k.free() || pl.wheels || pl.swimming || pl.holding) return null;
    if (!this.holding && (this.water ? !pl.grounded : !pl.onSnow || !pl.grounded || (this.still < 0.35 && this.keep <= 0))) return null;
    this.u.quiet = (this.made > 4 || this.hush) && !this.water; // it was explained: in winter there is snow everywhere
    this.u.p.copy(p).add(V(0, 2.5, 0)); return { u: this.u, d: this.holding ? -1 : 8 };
  }
  private scoop() {
    this.made++; this.holding = true; this.act = { t: 0, from: 0 }; if (!this.water) this.k.fx.dust(this.k.player.handPoint(V()).setY(this.k.player.position.y + 0.1), 0.6, 0xffffff);
    if (!this.known) { this.known = true; say('Now throw it at somebody!'); }
  }
  /** Drop it (a car door, a chat, water). */
  drop() { if (!this.holding) return; this.holding = false; this.hand.visible = false; }
  private throwIt() {
    const pl = this.k.player, from = pl.handPoint(V()).setY(pl.position.y + 1.35), look = this.k.cam.yaw + Math.PI; let best: Target | null = null, bs = Infinity;
    for (const t of this.targets(from)) { const dx = t.p.x - from.x, dz = t.p.z - from.z, d = Math.hypot(dx, dz); if (d > 30 || d < 0.8) continue; const a = Math.atan2(dx, dz), off = Math.min(Math.abs(Math.atan2(Math.sin(a - look), Math.cos(a - look))), Math.abs(Math.atan2(Math.sin(a - pl.facing), Math.cos(a - pl.facing))) + 0.1); if (off > 0.75) continue; const s = d * (1 + off * 2.2); if (s < bs) { bs = s; best = t; } }
    const dir = best ? Math.atan2(best.p.x - from.x, best.p.z - from.z) : look; pl.facing = dir; this.holding = false; this.hand.visible = false; this.act = { t: 0, from: 1 }; this.keep = 5;
    sfx('swish'); this.launch(from, best, best ? null : V(from.x + Math.sin(dir) * 17, from.y - 0.8, from.z + Math.cos(dir) * 17), true);
  }
  /** Send one on its way so that it lands on the target. */
  private launch(from: THREE.Vector3, at: Target | null, to: THREE.Vector3 | null, mine: boolean) {
    const b = this.balls.find((q) => !q.on) ?? this.balls[0], p = at?.p ?? to!, d = Math.hypot(p.x - from.x, p.z - from.z), t = Math.max(0.22, d / 19);
    b.on = true; b.t = 0; b.mine = mine; b.at = at; b.m.visible = true; b.m.position.copy(from); b.v.set((p.x - from.x) / t, (p.y - from.y) / t + (G * t) / 2, (p.z - from.z) / t);
  }
  private targets(near: THREE.Vector3): Target[] {
    const out: Target[] = [], ski = this.k.ski;
    for (const w of this.k.crowd) { if (w.duel || w.pos.distanceToSquared(near) > 1000) continue; const up = 0.95 * w.m.size; out.push({ p: V(w.pos.x, w.pos.y + up + 0.2, w.pos.z), r: w.r + 0.35, hit: () => { w.snow = { t: 0, back: Math.random() < 0.75, arm: 0, wet: this.water }; w.silly = null; this.laugh(w.m); if (w.snow.back) this.back.push({ w, f: null, t: 1.3 }); } }); }
    if (Math.hypot(near.x - SKI_BASE.x, near.z - SKI_BASE.z + 110) < 260) {
      for (const f of this.forts) if (f.up > 0.4) out.push({ p: V(f.p.x, f.p.y + 0.9, f.p.z), r: 0.95, hit: () => { f.snow = 2.6; f.next = Math.max(f.next, 1.6); f.hits++; this.laugh(f.m); this.back.push({ w: null, f, t: 1.6 }); } });
      for (const s of ski.crowd.all) if (s.p.distanceToSquared(near) < 900) out.push({ p: V(s.p.x, s.p.y + 0.75, s.p.z), r: 1.0, hit: () => { if (s.m) { s.snow = 2.6; this.laugh(s.m); } else ski.crowd.trip(s); } });
    }
    return out;
  }
  private laugh(m: any) { if (this.lines > 0) return; this.lines = 2.5; say(LAUGH[(Math.random() * LAUGH.length) | 0], monsterVoice(m.seed, m.size)); }
  private me(): Target { const p = this.k.player.position; return { p: V(p.x, p.y + 1.25, p.z), r: 0.62, hit: () => { this.wet = 2.2; this.k.cam.kick(0.05, 0.2); if (this.lines <= 0) { this.lines = 2; say((this.water ? ['Splash! You are all wet!', 'Got you! Hee hee!', 'Time for a bath!'] : ['Splat! Right on the nose!', 'Got you! Hee hee!', 'Snowy face!'])[(Math.random() * 3) | 0], monsterVoice(this.t, 0.8)); } } }; }

  private splat(p: THREE.Vector3, n: THREE.Vector3 | null) {
    const fx = this.k.fx; if (!this.water) sfx('puff', { at: p }); if (this.water) { fx.splash(p, p.y - 0.4, 1.1, false, 0); return; } fx.dust(p, 1, 0xffffff); fx.dust(p, 0.7, WHITE); if (!n) return;
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n), s = 0.8 + Math.random() * 0.5, i = this.nextSplat; this.nextSplat = (i + 1) % 26; this.splatAt[i] = { m: new THREE.Matrix4().compose(p, q, V(s, s, s)), t: 0 }; this.splats.count = this.splatAt.length; this.splats.setMatrixAt(i, this.splatAt[i].m); this.splats.instanceMatrix.needsUpdate = true;
  }

  private ray!: InstanceType<R['Ray']>;
  update(dt: number, out: boolean) {
    this.t += dt; const pl = this.k.player, p = pl.position; this.lines -= dt; const c = this.water ? [0xff5ca8, 0x35c8ff, 0xffc928][Math.floor(this.t) % 3] : 0xcfdcf0; if (!this.holding && this.mat.color.getHex() !== c && !this.balls.some((b) => b.on)) this.mat.color.setHex(c); this.keep -= dt; this.group.visible = out;
    this.still = Math.hypot(pl.vel.x, pl.vel.z) < 0.4 && !pl.wheels ? this.still + dt : 0;
    if (this.holding && (!out || pl.swimming || pl.wheels || pl.seat || pl.carry || pl.mount || pl.jetFlying || pl.climbing)) this.drop();
    // the arm: up behind the head while it is held, a quick swing to throw
    if (this.act) { this.act.t += dt; if (this.act.t > 0.35) this.act = null; }
    const face = this.wet > 0; if (face) this.wet -= dt;
    if (this.holding || this.act || face) {
      const u = this.act ? this.act.t / 0.35 : 1, a = this.act?.from === 1 ? -2.7 + Math.min(1, u * 2.2) * 2.4 : this.act ? -0.4 - Math.sin(u * Math.PI / 2) * 1.5 : this.holding ? -1.9 + Math.sin(this.t * 3) * 0.04 : null;
      if (!pl.act || pl.act === this.mine) pl.act = this.mine = { emo: face ? 'laugh' : this.holding ? 'smug' : 'laugh', cream: face && !this.water ? Math.min(1, this.wet / 1.6) : 0, throwArm: a };
    } else if (this.mine) { if (pl.act === this.mine) pl.act = null; this.mine = null; }
    if (this.holding) { this.hand.visible = !this.act || this.act.t > 0.12; const el = pl.kid.elbows[0] as THREE.Object3D; el.updateWorldMatrix(true, false); this.hand.position.set(0, -0.42, 0.02).applyMatrix4(el.matrixWorld); }
    if (!out) { for (const b of this.balls) if (b.on) { b.on = false; b.m.visible = false; } return; }
    // the ones in the air
    for (const b of this.balls) {
      if (!b.on) continue; b.t += dt; const q = b.m.position, sx = b.v.x * dt, sy = b.v.y * dt, sz = b.v.z * dt, len = Math.hypot(sx, sy, sz); let end: THREE.Vector3 | null = null, n: THREE.Vector3 | null = null;
      if (b.at) { if (b.at.p.distanceTo(q) < Math.max(b.at.r, len)) { b.at.hit(); if (b.mine) this.scored(); end = q.clone().lerp(b.at.p, 0.4); } }
      if (!end && b.t > 0.06 && len > 0) {
        this.ray ??= new this.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }); this.ray.origin = { x: q.x, y: q.y, z: q.z }; this.ray.dir = { x: sx / len, y: sy / len, z: sz / len };
        const h = this.world.castRayAndGetNormal(this.ray, len + 0.1, true, undefined, undefined, pl.collider); if (h) { end = q.clone().addScaledVector(V(sx, sy, sz).normalize(), h.timeOfImpact); n = V(h.normal.x, h.normal.y, h.normal.z); }
      }
      if (!end && inWild(q.x, q.z) && q.y < heightAt(q.x, q.z)) { end = q.clone(); n = V(0, 1, 0); }
      if (end || b.t > 4) { b.on = false; b.m.visible = false; if (end) this.splat(end, n); continue; }
      q.x += sx; q.y += sy; q.z += sz; b.v.y -= G * dt; b.m.rotation.x += dt * 9; b.m.rotation.z += dt * 5;
    }
    // splats shrink away after a while
    if (this.splatAt.length) { let ch = false; const z = new THREE.Matrix4(); this.splatAt.forEach((s, i) => { s.t += dt; if (s.t > 14 && s.t < 17) { const f = Math.max(0.001, 1 - (s.t - 14) / 3); this.splats.setMatrixAt(i, z.copy(s.m).scale(V(f, f, f))); ch = true; } else if (s.t >= 17 && s.t < 90) { s.t = 99; this.splats.setMatrixAt(i, z.makeScale(0, 0, 0)); ch = true; } }); if (ch) this.splats.instanceMatrix.needsUpdate = true; }
    // monsters who were hit throw one back
    for (const r of [...this.back]) { r.t -= dt; const w = r.w, f = r.f; if (w?.snow) w.snow.arm = r.t < 0.5 ? 1 : 0; if (r.t > 0) continue; this.back.splice(this.back.indexOf(r), 1); const from = w ? V(w.pos.x, w.pos.y + 1.3 * w.m.size, w.pos.z) : V(f!.p.x, f!.p.y + 1.1, f!.p.z); if (w?.snow) w.snow.arm = 0; if (from.distanceToSquared(p) < 700 && (w || f!.up > 0.5)) this.launch(from, this.dodge(), null, false); }
    // snow lies in the city: now and then a monster starts it
    this.city -= dt; if (this.city <= 0) { this.city = 2.2 + Math.random() * 3; if (!inWild(p.x, p.z) && (this.water || this.k.snowy(p.x, p.z))) { const near = this.k.crowd.filter((w) => !w.duel && !w.snow && w.pos.distanceToSquared(p) < 900); if (near.length) { const w = near[(Math.random() * near.length) | 0], from = V(w.pos.x, w.pos.y + 1.3 * w.m.size, w.pos.z), t = this.targets(from).filter((q) => Math.hypot(q.p.x - from.x, q.p.z - from.z) > 2.5 && q.p.distanceToSquared(from) < 260), kid = from.distanceToSquared(p) < 200 && this.k.free() && Math.random() < 0.3; if (kid || t.length) this.launch(from, kid ? this.dodge() : t[(Math.random() * t.length) | 0], null, false); } } }
    this.fight(dt, p);
  }
  private mine: any = null;
  /** At the child, but it can jump out of the way: it only counts if the child is still there. */
  private dodge(): Target { const p = this.k.player.position.clone(), m = this.me(); return { p: m.p, r: 0.7, hit: () => { if (this.k.player.position.distanceTo(p) < 1.1 && this.k.free()) m.hit(); } }; }
  private scored() { this.onHit?.(); if (this.water) return; if (++this.streak % 5 === 0) { this.k.coins(2); this.k.ui.toast(`❄️ ${this.streak} hits! +2 coins`, 2.5); } }

  /** Pop up, throw, duck. They throw at each other, and at the child once it joins in. */
  private fight(dt: number, kid: THREE.Vector3) {
    if (!this.forts.length || kid.distanceToSquared(this.forts[0].p) > 120 * 120) return; const near = kid.distanceToSquared(this.forts[0].p) < 24 * 24;
    for (const f of this.forts) {
      f.next -= dt; f.snow = Math.max(0, f.snow - dt); f.arm = Math.max(0, f.arm - dt * 3); const throwing = f.next < 0.9; f.up += ((throwing || f.snow > 0 || Math.sin(this.t * 0.9 + f.ph) > 0.2 ? 1 : 0) - f.up) * Math.min(1, dt * 6);
      if (throwing && !f.threw && f.next < 0.35) {
        f.threw = true; f.arm = 1; const foes = this.forts.filter((q) => q.side !== f.side), foe = foes[(Math.random() * 2) | 0], from = V(f.p.x, f.p.y + 1.15, f.p.z), join = near && this.k.free() && (this.holding || this.keep > 0) && Math.random() < 0.5;
        this.launch(from, join ? this.dodge() : { p: V(foe.p.x, foe.p.y + (foe.up > 0.5 ? 0.85 : 0.3), foe.p.z), r: 0.8, hit: () => { if (foe.up > 0.5) foe.snow = 1.6; } }, null, false);
      }
      if (f.next <= 0) { f.next = 1.8 + Math.random() * 2.6; f.threw = false; }
      f.g.position.y = f.p.y - 0.75 * (1 - f.up); const far = kid.distanceToSquared(f.p) > 80 * 80; if (far) continue;
      poseMonster(f.m, this.t + f.ph, { emo: f.snow > 0 ? 'laugh' : throwing ? 'brave' : 'happy', cream: Math.min(1, f.snow / 1.8), waveR: throwing && !f.threw ? 1 : f.arm > 0 ? 0.3 : 0, lean: f.arm * 0.5 - (throwing && !f.threw ? 0.2 : 0), hop: f.snow > 0 ? Math.abs(Math.sin(this.t * 9)) * 0.12 : 0 });
    }
  }
}
export const snowUnder = (x: number, z: number) => inWild(x, z) && snowAt(x, z) > 0.45;
