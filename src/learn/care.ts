// Pet care from the plan: short, playful feed / wash / nap scenes. Care is play:
// it gives a super move in the next game and helps the pet grow. Nothing bad happens without it.
import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Pet } from '../actors/pet';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from './engine';
import type { FollowCam } from '../engine/camera';
import type { Particles } from '../fx/particles';

export class Care {
  active = false;
  private anims: { t: number; dur: number; fn: (u: number) => void; done: () => void }[] = [];
  private extra: THREE.Object3D | null = null;

  constructor(private scene: () => THREE.Object3D, private player: Player, private pet: () => Pet | null, private ui: LearnUi, private learner: () => Learner | null, private cam: FollowCam, private fx: Particles) {}

  private anim(dur: number, fn: (u: number) => void = () => {}) { return new Promise<void>((done) => this.anims.push({ t: 0, dur, fn, done })); }

  async open() {
    const pet = this.pet(), L = this.learner();
    if (this.active || !pet || !L?.p.pet) return;
    this.active = true;
    // the pet hops down in front of the child
    const p = this.player.position, f = this.player.facing;
    const far = pet.stage === 'big' ? 1.75 : 1.4, from = pet.m.g.position.clone(), to = new THREE.Vector3(p.x + Math.sin(f) * far, p.y, p.z + Math.cos(f) * far);
    pet.mode = 'free'; pet.pose = { cheer: 1 };
    this.cam.snap(p.clone().lerp(to, 0.5), f + 1.3 + Math.PI);
    const s0 = pet.m.g.scale.x, s1 = Math.max(0.45, pet.size);
    await this.anim(0.5, (u) => { pet.pos.lerpVectors(from, to, u); pet.pos.y += Math.sin(u * Math.PI) * 0.9; pet.setScale(s0 + (s1 - s0) * u); pet.yaw = f + Math.PI; });
    pet.pose = {};
    let grew = false;
    await this.ui.petCard(L, async (k) => {
      const r = L.care(k);
      if (!r.ok) return r.why === 'nofood' ? 'No snacks left. Buy some at the market stall!' : `${pet.name} already had that. Play a game first!`;
      grew ||= r.grew;
      if (k === 'feed') await this.feed(pet);
      if (k === 'wash') await this.wash(pet);
      if (k === 'nap') await this.nap(pet);
      pet.mood = L.petMood;
      const line = k === 'feed' ? 'Yum! 💛' : k === 'wash' ? 'Squeaky clean! 🫧' : 'What a nice nap! 💤';
      return !grew ? line : L.p.pet!.stage === 'big' ? `${line} ⭐ ${pet.name} is getting really big!` : `${line} ⭐ ${pet.name} grew up! Now it walks with you.`;
    });
    if (grew) pet.grow(L.p.pet!.stage);
    // back to the backpack, or walk along
    if (pet.stage === 'baby') {
      const a = pet.pos.clone();
      await this.anim(0.5, (u) => { pet.packSpot(this.player, pet.pos); const b = pet.pos.clone(); pet.pos.lerpVectors(a, b, u); pet.pos.y += Math.sin(u * Math.PI) * 0.8; pet.setScale(s1 + (0.3 - s1) * u); });
      pet.mode = 'pack';
    } else pet.mode = 'follow';
    this.active = false;
  }

  private async feed(pet: Pet) {
    const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xc98a3c, roughness: 0.8 }));
    this.scene().add(cookie); this.extra = cookie;
    const p = this.player.position, a = new THREE.Vector3(p.x, p.y + 1.2, p.z), b = pet.pos.clone().add(new THREE.Vector3(0, 0.5, 0));
    this.player.act = { emo: 'happy', throwArm: -1.5 };
    await this.anim(0.5, (u) => { cookie.position.lerpVectors(a, b, u); cookie.position.y += Math.sin(u * Math.PI) * 0.6; cookie.rotation.x = u * 6; });
    this.scene().remove(cookie); this.extra = null;
    this.player.act = { emo: 'laugh' };
    pet.pose = { emo: 'love', talk: 1 };
    await this.anim(1.3, (u) => { pet.pose.hop = Math.abs(Math.sin(u * Math.PI * 4)) * 0.2; if (u > 0.3 && u < 0.35) this.fx.dust(pet.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0.6, 0xff7ac8); });
    pet.pose = {}; this.player.act = null;
  }
  private async wash(pet: Pet) {
    this.player.act = { emo: 'happy' };
    pet.pose = { emo: 'laugh', eyesClosed: true };
    await this.anim(1.6, (u) => { pet.yaw += 0.12; pet.pose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.12; if (Math.floor(u * 8) !== Math.floor((u - 0.02) * 8)) this.fx.dust(pet.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0.5, 0xffffff); });
    pet.yaw = this.player.facing + Math.PI;
    pet.pose = {}; this.player.act = null;
  }
  private async nap(pet: Pet) {
    pet.pose = { emo: 'love', eyesClosed: true };
    this.player.act = { emo: 'happy' };
    await this.anim(2.2, (u) => { pet.pose.squash = Math.sin(u * Math.PI * 4) * 0.05 + 0.05; if (Math.floor(u * 4) !== Math.floor((u - 0.02) * 4)) this.fx.dust(pet.pos.clone().add(new THREE.Vector3(0.2, 1.0, 0)), 0.25, 0x9fd4ff); });
    pet.pose = {}; this.player.act = null;
  }

  tick(dt: number, indoors = false) {
    if (!this.active) return;
    for (const a of [...this.anims]) { a.t += dt; a.fn(Math.min(1, a.t / a.dur)); if (a.t >= a.dur) { this.anims.splice(this.anims.indexOf(a), 1); a.done(); } }
    const pet = this.pet(); if (!pet || indoors) return;
    const p = this.player.position, mid = p.clone().lerp(pet.pos, 0.5), yaw = this.player.facing + 1.3;
    if (this.ui.half) mid.y -= this.ui.carding ? 0.5 : 0; else mid.add(new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(this.ui.carding ? 1.6 : 0));
    this.cam.update(dt, mid, yaw, 0, -2.5, true);
  }
}
