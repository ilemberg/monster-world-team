// The child's pet monster: one of the three starters from the plan (Caleb, Logan, Emma).
// A baby rides in the backpack; after enough wins and care it grows into a follower
// that walks behind the child, and at last so big that the child can ride it. Games and the care
// screen can take it over ("free"). A big pet is only big where there is room (`roomy`): in rooms, in
// narrow places and in films it makes itself as small as a follower and walks close to the child.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
import type { Player } from './player';
import type { PetStage } from '../learn/engine';
import type { Critter } from '../world/wild';
import { accessory } from './outfit';

export type PetName = 'Caleb' | 'Logan' | 'Emma';
export const STARTERS: { name: PetName; blurb: string; color: string; spec: any }[] = [
  { name: 'Caleb', blurb: 'Teal, one big eye', color: '#1fc4b4', spec: { color: 0x1fc4b4, shape: 'egg', eyes: 1, iris: 0xff9d1c, top: 'antenna', tipColor: 0xfff27a, gloss: true, pattern: 'spots', patColor: 0x118f96, tail: 'dino', earFins: true, teeth: 'under', size: 0.78 } },
  { name: 'Logan', blurb: 'Orange, furry, horns', color: '#ff9422', spec: { color: 0xff9422, shape: 'round', eyes: 2, iris: 0x7a3d0c, top: 'horns', fur: true, pattern: 'stripes', patColor: 0xb9500e, tail: 'fluff', teeth: 'one', size: 0.78 } },
  { name: 'Emma', blurb: 'Pink, furry, a bow', color: '#ff86bd', spec: { color: 0xff86bd, shape: 'squat', eyes: 2, iris: 0x7b5cff, eyeSize: 1.15, top: 'floppy', fur: true, pattern: 'heart', belly: 0xfff0f6, tail: 'fluff', acc: 'bow', accColor: 0xa66bff, lashes: true, size: 0.7 } },
];
const BABY = 0.3, FOLLOWER = 0.55, /** in games and while it is cared for */ PLAY = 0.85, BIG = 1.3;
/** a big pet: how far to the side it walks, how near it comes, how far the child may go before it follows */
const SIDE = 3.3, NEAR = 1.7, LEASH = 5.5;
/** ridden: the child sits a little behind the middle of its head, this deep in the fur */
const BACK = 0.3, SINK = 0.16;

const UP = new THREE.Vector3(), turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
const ABOUT = new THREE.Quaternion(0, 1, 0, 0);
export class Pet {
  m: any;
  name: string;
  /** a second pet (rescued on the mission) walks on the other side and hides while you ride */
  second = false;
  /** the third pet walks behind on the other side */
  third = false;
  stage: PetStage;
  /** pack: on the backpack · follow: walking behind · free: a game or the care screen moves it · ride: the child is on it */
  mode: 'pack' | 'follow' | 'free' | 'ride' = 'pack';
  pos = new THREE.Vector3();
  yaw = 0;
  mood: 'happy' | 'sleepy' | 'grumpy' = 'happy';
  /** pose overrides while free */
  pose: Record<string, any> = {};
  private t = 0;
  private walk = 0;
  /** what a big pet has to know about the world: the ground there, null where it cannot stand */
  spot: ((x: number, z: number) => number | null) | null = null;
  /** it just became big: main.ts celebrates and takes this back */
  news = false;
  private scale = FOLLOWER; private coming = false; private roomy = false; private lookT = 0; private side = 1; private away = false; private idle = 0; private held = false;
  private want = new THREE.Vector3(); private seat: Critter | null = null;

  constructor(name: string, stage: PetStage, parent: THREE.Object3D, spec?: any) {
    this.name = name; this.stage = stage;
    this.second = !!spec;
    this.m = makeMonster(spec ?? STARTERS.find((s) => s.name === name)!.spec);
    this.m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
    parent.add(this.m.g);
    this.mode = stage === 'baby' ? 'pack' : 'follow';
  }
  private hat: THREE.Object3D | null = null;
  /** a hat from the toy store */
  wear(id?: string) { this.hat?.parent?.remove(this.hat); this.hat = id ? accessory(id) : null; if (!this.hat) return; const g = new THREE.Group(), r = 0.98; g.add(this.hat); g.position.y = this.m.top - 0.36 * r; g.scale.setScalar(r); g.traverse((o) => { o.castShadow = true; }); this.m.inner.add(g); this.hat = g; }
  get size() { return this.stage === 'baby' ? BABY : this.stage === 'big' ? PLAY : FOLLOWER; }
  /** the mesh's scale for this stage (the spec's own size is built into the model) */
  setScale(s = this.size) { this.m.g.scale.setScalar(s); }

  grow(stage: PetStage) { if (stage === 'big' && this.stage !== 'big') this.news = true; this.stage = stage; if (this.mode === 'pack' && stage !== 'baby') this.mode = 'follow'; }

  // ---------- big enough to ride ----------
  /** in full size right now */ get full() { return this.stage === 'big' && this.roomy && this.scale > BIG * 0.9; }
  /** it stands there in full size, and the child walked up to it */
  rideable(p: THREE.Vector3) { return this.full && this.mode === 'follow' && !this.away && !this.coming && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 2.6 && Math.abs(p.y - this.pos.y) < 1.6; }
  /** over its head, for the prompt */
  overHead(out: THREE.Vector3) { return out.copy(this.pos).setY(this.pos.y + this.m.top * this.scale + 0.7); }
  /** Called from the backpack: it comes to the child's side at once. False where there is no room for it. */
  come(player: Player) { this.look(player, player.position); if (!this.roomy) return false; this.pos.copy(this.want); this.scale = BIG; this.setScale(BIG); this.m.g.position.copy(this.pos); this.coming = false; return true; }
  /** The pet as something to ride, like the animals of the wild (`mounted` in main.ts moves it, `own` poses it). */
  get critter(): Critter {
    const g = this.m.g, saddle = this.m.top * BIG - SINK;
    this.seat ??= { kind: 'fluffalo', name: this.name, g, body: g, head: g, legs: [], wings: [], tail: null, home: new THREE.Vector3(), pos: g.position, facing: 0, target: null, idleT: 0, speed: 2, phase: 0, happyT: 0, likeT: 0, seed: 1, size: 1.7, saddle, rideSpeed: 12, rideJump: 11, rideable: true, flyer: false, ridden: false, flying: false, flap: 0, bank: 0, moveSpeed: 0 };
    this.seat.facing = this.yaw; return this.seat;
  }
  /** the child climbs on */
  mount(player: Player) { this.mode = 'ride'; this.idle = 0; if (this.hat) this.hat.visible = false; this.critter.own = (dt, air) => this.carry(dt, air, player); }
  dismount() { if (this.mode !== 'ride') return; this.mode = 'follow'; this.coming = false; this.scale = BIG; this.pos.copy(this.m.g.position); this.yaw = this.m.g.rotation.y; if (this.hat) this.hat.visible = true; }
  /** Bounding along with the child on its head: big hops when it runs, arms out when it flies through the air. */
  private carry(dt: number, air: boolean, player: Player) {
    this.held = true; this.idle = 0; this.t += dt; const c = this.seat!, v = c.moveSpeed, go = Math.min(1, v / 6), g = this.m.g; this.walk += dt * (4 + v * 0.55);
    const hop = v > 0.5 && !air ? Math.abs(Math.sin(this.walk)) * 0.26 * go : 0;
    this.scale = BIG; this.setScale(BIG); g.position.addScaledVector(UP.set(Math.sin(c.facing), 0, Math.cos(c.facing)), BACK * BIG); this.pos.copy(g.position); this.yaw = c.facing;
    poseMonster(this.m, this.t, { emo: air || v > 9 ? 'laugh' : 'happy', hop, step: v > 0.5 && !air ? this.walk : 0, lean: 0.07 * go, cheer: air ? 0.8 : 0 });
    if (player.mount) player.mount.height = c.saddle + hop * BIG;
  }
  /** Another player rides on it: `g` stands where their game says, this only moves its body. */
  carryFriend(dt: number, v: number, air: boolean) {
    this.t += dt; const go = Math.min(1, v / 6); this.walk += dt * (4 + v * 0.55); this.scale = BIG; this.setScale(BIG); this.pos.copy(this.m.g.position); if (this.hat) this.hat.visible = false; this.m.g.visible = true;
    poseMonster(this.m, this.t, { emo: air || v > 9 ? 'laugh' : 'happy', hop: v > 0.5 && !air ? Math.abs(Math.sin(this.walk)) * 0.26 * go : 0, step: v > 0.5 && !air ? this.walk : 0, lean: 0.07 * go, cheer: air ? 0.8 : 0 });
  }
  /** They got off. */
  dropFriend() { if (this.hat) this.hat.visible = true; }
  /** Is there room for a big pet near the child? Beside them, or else behind; `want` is where it walks to. */
  private look(player: Player, k: THREE.Vector3) {
    const f = player.facing, s = Math.sin(f), c = Math.cos(f);
    for (const [sd, back] of [[this.side * SIDE, 0.3], [-this.side * SIDE, 0.3], [0, SIDE + 0.6]]) {
      const x = k.x - s * back + c * sd, z = k.z - c * back - s * sd, y = this.spot?.(x, z);
      if (y == null || Math.abs(y - k.y) > 1.8) continue;
      if (sd) this.side = Math.sign(sd); this.roomy = true; this.want.set(x, y, z); return;
    }
    this.roomy = false;
  }
  /** One step of a big pet that is not ridden. It stands about until the child is some way off, so the child can walk up to it. */
  private stroll(dt: number, player: Player) {
    const k = player.position, sp = Math.hypot(player.vel.x, player.vel.z), dx = k.x - this.pos.x, dz = k.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d > LEASH) this.coming = true;
    this.lookT -= dt; if (this.lookT <= 0 && player.grounded && (this.coming || !this.roomy)) { this.lookT = 0.25; const was = this.roomy; this.look(player, k); if (!was && this.roomy) this.coming = true; }
    if (!this.roomy) return false;
    let v = 0;
    if (this.coming) {
      const wx = this.want.x - this.pos.x, wz = this.want.z - this.pos.z, w = Math.hypot(wx, wz);
      if (d > 18 || Math.abs(this.pos.y - k.y) > 4 && player.grounded) { this.pos.copy(this.want); this.yaw = player.facing; }
      else if (w > 0.4) { v = Math.min(w * 3, Math.max(12, sp * 1.2)); const m = Math.min(1, (v * dt) / w); this.pos.x += wx * m; this.pos.z += wz * m; this.yaw += turn(Math.atan2(wx, wz) - this.yaw) * Math.min(1, dt * 9); }
      if (w < 0.6 && sp < 0.6) this.coming = false;
      this.pos.y += (this.want.y - this.pos.y) * Math.min(1, dt * 10);
    } else {
      if (d < NEAR) { const m = Math.min(NEAR - d, dt * 5), a = d > 0.05 ? 1 / d : 0, x = this.pos.x - dx * a * m, z = this.pos.z - dz * a * m, y = this.spot?.(x, z); if (y != null && Math.abs(y - this.pos.y) < 1) this.pos.set(x, y, z); } // makes room for the child
      this.yaw += turn(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 4);
    }
    if (v > 0.5) this.walk += dt * (4 + v * 0.55);
    this.show(player, v > 0.5); return true;
  }
  private show(player: Player, moving: boolean) {
    const g = this.m.g, k = player.position; g.position.copy(this.pos); g.rotation.set(0, this.yaw, 0);
    poseMonster(this.m, this.t, { emo: this.mood === 'sleepy' ? 'sad' : this.mood === 'grumpy' ? 'angry' : 'happy', hop: moving ? Math.abs(Math.sin(this.walk)) * 0.25 : 0, step: moving ? this.walk : 0, lookAt: moving ? undefined : [k.x, k.y + 1.3, k.z], eyesClosed: this.mood === 'sleepy' && Math.sin(this.t * 0.5) > 0.3 });
  }

  /** Move the mesh into another scene (rooms are drawn in their own scene). */
  moveTo(parent: THREE.Object3D) { parent.add(this.m.g); }
  dispose() { this.m.g.parent?.remove(this.m.g); }

  /** Where it sits on the child's back. */
  packSpot(p: Player, out = new THREE.Vector3()) {
    const ry = p.facing, k = p.mesh.position, z = p.kid.size as THREE.Object3D, s = z.scale.x, back = 0.5 * s; // (a small child has a low back)
    return out.set(k.x - Math.sin(ry) * back, k.y + z.position.y + 1.12 * s, k.z - Math.cos(ry) * back);
  }

  /** `cam`: a big pet never stands right in front of the camera; `snug`: no room for a big one (a room, a film) */
  update(dt: number, player: Player, driving: boolean, snug = false, cam?: THREE.Vector3) {
    if (this.mode === 'ride') { // `carry` does it all, except in the moment while the child climbs on
      if (!this.held) { this.t += dt; this.idle += dt; if (this.idle > 2.5 && !this.seat?.ridden) this.dismount(); else this.show(player, false); }
      this.held = false; this.m.g.visible = true; return;
    }
    this.t += dt; const back = this.away; this.away = driving;
    const emo = this.mood === 'sleepy' ? 'sad' : this.mood === 'grumpy' ? 'angry' : 'happy';
    const g = this.m.g;
    if (this.second && driving) { g.visible = false; this.pos.copy(player.position); return; }
    if (this.mode === 'pack' || driving) {
      this.setScale(BABY);
      this.packSpot(player, this.pos);
      g.position.copy(this.pos); this.yaw = player.facing + Math.PI; g.rotation.set(0, this.yaw, 0);
      // the child lies on its back: the baby lies on its tummy
      if (player.orient && player.seat?.pose) { g.quaternion.copy(player.orient).multiply(ABOUT); g.position.copy(UP.set(0, 0.72, -0.3).applyQuaternion(player.orient).add(player.mesh.position)); } // hanging or lying on the belly: it stays on the back
      else if (player.orient && player.seat && UP.set(0, 1, 0).applyQuaternion(player.orient).y < 0.6) { g.quaternion.copy(player.orient); g.position.copy(UP.set(0, 0.62, 0.34).applyQuaternion(player.orient).add(player.mesh.position)); }
      g.visible = !driving || this.stage === 'baby';
      poseMonster(this.m, this.t, { emo, wave: this.mood === 'happy' ? Math.max(0, Math.sin(this.t * 0.7)) * 0.6 : 0, eyesClosed: this.mood === 'sleepy' && Math.sin(this.t * 0.5) > 0 });
      return;
    }
    g.visible = true;
    if (this.mode === 'follow' && this.stage === 'big') {
      if (back) { this.look(player, player.position); if (this.roomy) this.pos.copy(this.want); this.coming = false; this.scale = FOLLOWER; } // the child was in a car or on a train
      const big = !snug && this.stroll(dt, player); if (snug) this.roomy = false;
      this.scale += ((big ? BIG : FOLLOWER) - this.scale) * Math.min(1, dt * 5); this.setScale(this.scale);
      if (cam) g.visible = Math.hypot(cam.x - this.pos.x, cam.z - this.pos.z) > 1.3 * this.scale || cam.y > this.pos.y + (this.m.top + 0.6) * this.scale;
      if (big) return;
    }
    if (this.mode === 'follow') {
      if (this.stage !== 'big') this.setScale(FOLLOWER);
      // trail a little behind and to the side, hopping along
      const k = player.position, ry = player.facing;
      const sd = this.third ? 1.7 : this.second ? -0.9 : 0.7, back = this.third ? 0.8 : this.second ? 1.3 : 1.5;
      const want = new THREE.Vector3(k.x - Math.sin(ry) * back + Math.cos(ry) * sd, k.y, k.z - Math.cos(ry) * back - Math.sin(ry) * sd);
      const d = want.clone().sub(this.pos); d.y = 0;
      const dist = d.length();
      if (dist > 12 || Math.abs(this.pos.y - k.y) > 3) this.pos.copy(want);
      else if (dist > 0.3) {
        const sp = Math.min(dist * 3, 11);
        this.pos.addScaledVector(d.normalize(), sp * dt);
        this.walk += dt * sp * 2.2;
        this.yaw = Math.atan2(d.x, d.z);
      } else {
        // stand and look at the child
        this.yaw += Math.atan2(Math.sin(Math.atan2(k.x - this.pos.x, k.z - this.pos.z) - this.yaw), Math.cos(Math.atan2(k.x - this.pos.x, k.z - this.pos.z) - this.yaw)) * Math.min(1, dt * 4);
      }
      this.pos.y += (k.y - this.pos.y) * Math.min(1, dt * 10);
      g.position.copy(this.pos); g.rotation.y = this.yaw;
      const moving = dist > 0.3;
      poseMonster(this.m, this.t, { emo, hop: moving ? Math.abs(Math.sin(this.walk)) * 0.25 : 0, step: moving ? this.walk : 0, lookAt: moving ? undefined : [k.x, k.y + 1.3, k.z], eyesClosed: this.mood === 'sleepy' && Math.sin(this.t * 0.5) > 0.3 });
      return;
    }
    // free: posed by whoever took it over
    g.position.copy(this.pos); g.rotation.y = this.yaw;
    poseMonster(this.m, this.t, { emo, ...this.pose });
  }
}
