// The child's pet monster: one of the three starters from the plan (Caleb, Logan, Emma).
// A baby rides in the backpack; after enough wins and care it grows into a follower
// that walks behind the child. Games and the care screen can take it over ("free").
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
import type { Player } from './player';
import { accessory } from './outfit';

export type PetName = 'Caleb' | 'Logan' | 'Emma';
export const STARTERS: { name: PetName; blurb: string; color: string; spec: any }[] = [
  { name: 'Caleb', blurb: 'Teal, one big eye', color: '#1fc4b4', spec: { color: 0x1fc4b4, shape: 'egg', eyes: 1, iris: 0xff9d1c, top: 'antenna', tipColor: 0xfff27a, gloss: true, pattern: 'spots', patColor: 0x118f96, tail: 'dino', earFins: true, teeth: 'under', size: 0.78 } },
  { name: 'Logan', blurb: 'Orange, furry, horns', color: '#ff9422', spec: { color: 0xff9422, shape: 'round', eyes: 2, iris: 0x7a3d0c, top: 'horns', fur: true, pattern: 'stripes', patColor: 0xb9500e, tail: 'fluff', teeth: 'one', size: 0.78 } },
  { name: 'Emma', blurb: 'Pink, furry, a bow', color: '#ff86bd', spec: { color: 0xff86bd, shape: 'squat', eyes: 2, iris: 0x7b5cff, eyeSize: 1.15, top: 'floppy', fur: true, pattern: 'heart', belly: 0xfff0f6, tail: 'fluff', acc: 'bow', accColor: 0xa66bff, lashes: true, size: 0.7 } },
];
export const GROW_XP = 20;
const BABY = 0.3, FOLLOWER = 0.55;

const UP = new THREE.Vector3();
export class Pet {
  m: any;
  name: string;
  /** a second pet (rescued on the mission) walks on the other side and hides while you ride */
  second = false;
  /** the third pet walks behind on the other side */
  third = false;
  stage: 'baby' | 'follower';
  /** pack: on the backpack · follow: walking behind · free: a game or the care screen moves it */
  mode: 'pack' | 'follow' | 'free' = 'pack';
  pos = new THREE.Vector3();
  yaw = 0;
  mood: 'happy' | 'sleepy' | 'grumpy' = 'happy';
  /** pose overrides while free */
  pose: Record<string, any> = {};
  private t = 0;
  private walk = 0;

  constructor(name: string, stage: 'baby' | 'follower', parent: THREE.Object3D, spec?: any) {
    this.name = name; this.stage = stage;
    this.second = !!spec;
    this.m = makeMonster(spec ?? STARTERS.find((s) => s.name === name)!.spec);
    this.m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
    parent.add(this.m.g);
    this.mode = stage === 'follower' ? 'follow' : 'pack';
  }
  private hat: THREE.Object3D | null = null;
  /** a hat from the toy store */
  wear(id?: string) { this.hat?.parent?.remove(this.hat); this.hat = id ? accessory(id) : null; if (!this.hat) return; const g = new THREE.Group(), r = 0.98; g.add(this.hat); g.position.y = this.m.top - 0.36 * r; g.scale.setScalar(r); g.traverse((o) => { o.castShadow = true; }); this.m.inner.add(g); this.hat = g; }
  get size() { return this.stage === 'baby' ? BABY : FOLLOWER; }
  /** the mesh's scale for this stage (the spec's own size is built into the model) */
  setScale(s = this.size) { this.m.g.scale.setScalar(s); }

  grow() { this.stage = 'follower'; if (this.mode === 'pack') this.mode = 'follow'; }

  /** Move the mesh into another scene (rooms are drawn in their own scene). */
  moveTo(parent: THREE.Object3D) { parent.add(this.m.g); }
  dispose() { this.m.g.parent?.remove(this.m.g); }

  /** Where it sits on the child's back. */
  packSpot(p: Player, out = new THREE.Vector3()) {
    const ry = p.facing, k = p.mesh.position;
    return out.set(k.x - Math.sin(ry) * 0.5, k.y + 1.12, k.z - Math.cos(ry) * 0.5);
  }

  update(dt: number, player: Player, driving: boolean) {
    this.t += dt;
    const emo = this.mood === 'sleepy' ? 'sad' : this.mood === 'grumpy' ? 'angry' : 'happy';
    const g = this.m.g;
    if (this.second && driving) { g.visible = false; this.pos.copy(player.position); return; }
    if (this.mode === 'pack' || driving) {
      this.setScale(BABY);
      this.packSpot(player, this.pos);
      g.position.copy(this.pos); this.yaw = player.facing + Math.PI; g.rotation.set(0, this.yaw, 0);
      // the child lies on its back: the baby lies on its tummy
      if (player.orient && player.seat && UP.set(0, 1, 0).applyQuaternion(player.orient).y < 0.6) { g.quaternion.copy(player.orient); g.position.copy(UP.set(0, 0.62, 0.34).applyQuaternion(player.orient).add(player.mesh.position)); }
      g.visible = !driving || this.stage === 'baby';
      poseMonster(this.m, this.t, { emo, wave: this.mood === 'happy' ? Math.max(0, Math.sin(this.t * 0.7)) * 0.6 : 0, eyesClosed: this.mood === 'sleepy' && Math.sin(this.t * 0.5) > 0 });
      return;
    }
    g.visible = true;
    if (this.mode === 'follow') {
      this.setScale(FOLLOWER);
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
