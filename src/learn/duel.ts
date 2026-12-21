// A pie duel with a monster, as in the plan: the monster winds up a silly attack,
// the world freezes and a question appears. Right: the child's pie hits the monster
// and its giggle meter fills. Wrong: the child gets the pie, and the right answer
// is shown with its picture. About 8 to 10 questions, no timer, nobody loses.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { poseMonster } from '../world/v2/actors.js';
import type { Player } from '../actors/player';
import type { Walker } from '../actors/crowd';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from './engine';
import type { FollowCam } from '../engine/camera';

const WIN_RIGHTS = 8, MAX_QUESTIONS = 10, WIN_COINS = 5;

function makePie(scale = 1) {
  const g = new THREE.Group();
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.09, 20), new THREE.MeshStandardMaterial({ color: 0xd99a4e, roughness: 0.7 }));
  const cream = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.45 }));
  cream.position.y = 0.04; cream.scale.y = 0.55;
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe03131, roughness: 0.3 }));
  cherry.position.y = 0.17;
  g.add(crust, cream, cherry);
  g.scale.setScalar(scale);
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  return g;
}

export class Duel {
  active = false;
  /** the question on screen (tests read it) */
  cur: import('./engine').Asked | null = null;
  /** the monster in the duel (for the camera) */
  w: Walker | null = null;
  private anims: { t: number; dur: number; fn: (u: number) => void; done: () => void }[] = [];
  private t = 0;
  // what the monster is doing right now
  private mPose: { emo: string; cream: number; lean: number; hop: number; waveR: number } = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0 };
  private held: THREE.Group | null = null;   // the monster's pie, held up high
  private flying: THREE.Group | null = null;

  constructor(private scene: THREE.Scene, private player: Player, private ui: LearnUi, private cam: FollowCam, private learner: () => Learner, private onCoins: () => void) {}

  /** Wait while something animates (driven by tick). */
  private anim(dur: number, fn: (u: number) => void = () => {}) {
    return new Promise<void>((done) => this.anims.push({ t: 0, dur, fn, done }));
  }

  private kidHead() { const p = this.player.position; return new THREE.Vector3(p.x, p.y + 1.35, p.z); }
  private monFace(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.eyeY - 0.1) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(0.45 * m.size)); }
  private monTop(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.top + 0.35) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw + 0.9), 0, Math.cos(w.yaw + 0.9)).multiplyScalar(0.35 * m.size)); }

  private face() {
    const w = this.w!, p = this.player.position;
    this.player.facing = Math.atan2(w.pos.x - p.x, w.pos.z - p.z);
    w.yaw = Math.atan2(p.x - w.pos.x, p.z - w.pos.z);
    w.m.g.rotation.y = w.yaw;
  }

  /** Throw a pie from a to b in an arc; resolves on the hit. */
  private async throwPie(from: () => THREE.Vector3, to: () => THREE.Vector3, size: number, dur = 0.55) {
    const pie = makePie(size); this.scene.add(pie); this.flying = pie;
    const a = from(), b = to();
    await this.anim(dur, (u) => {
      pie.position.lerpVectors(a, b, u); pie.position.y += Math.sin(u * Math.PI) * 0.9;
      pie.rotation.set(-u * 1.2, Math.atan2(b.x - a.x, b.z - a.z), 0);
    });
    this.scene.remove(pie); this.flying = null;
  }

  async start(w: Walker) {
    if (this.active) return;
    this.active = true; this.w = w; w.duel = true;
    this.mPose = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0.6 };
    // stand a pie's throw apart
    const p = this.player.position, d = Math.hypot(p.x - w.pos.x, p.z - w.pos.z) || 1;
    const gap = 2.8 + w.r;
    this.player.walkTo(w.pos.x + ((p.x - w.pos.x) / d) * gap, w.pos.z + ((p.z - w.pos.z) / d) * gap, 3);
    for (let i = 0; i < 25 && this.player.script; i++) await this.anim(0.1);
    this.player.script = null;
    this.face();
    const p2 = this.player.position;
    this.cam.snap(p2.clone().lerp(w.pos, 0.5), this.player.facing + 1.2 + Math.PI); // the camera's yaw points from the target to the camera
    this.mPose.waveR = 0;
    const yes = await this.ui.invite(w.name);
    if (!yes) { this.stop(); return; }
    const L = this.learner(), reading = L.track === 'reading';
    this.ui.startDuel(w.name);
    let rights = 0, asked = 0, streak = 0, coins = 0, note = '';
    while (rights < WIN_RIGHTS && asked < MAX_QUESTIONS) {
      // the monster winds up its attack
      this.held = makePie(1.5); this.scene.add(this.held);
      this.mPose.emo = 'smug';
      await this.anim(0.7, (u) => { this.mPose.waveR = u; this.mPose.lean = -0.15 * u; });
      const a = L.next(); this.cur = a;
      if (a.isNew) await this.ui.example(a, reading);
      const ans = await this.ui.ask(a, reading, note);
      note = '';
      asked++;
      const res = L.answer(a, ans.right, ans.helped, ans.ms);
      if (ans.right) {
        rights++; streak++;
        const add = streak >= 3 ? 2 : 1; coins += add;
        this.ui.right(streak >= 3 ? `Yes! ${streak} in a row!` : 'Yes!');
        // the child winds up and throws; a streak makes the pie bigger
        this.player.act = { emo: 'happy', throwArm: -2.6 };
        await this.anim(0.25, (u) => { this.player.act!.throwArm = -1.2 - u * 1.6; });
        this.player.act.throwArm = -1.1;
        await this.throwPie(() => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.4, 0.3, Math.cos(this.player.facing) * 0.4)), () => this.monFace(w), streak >= 3 ? 1.6 : 1.1);
        this.player.act = { emo: 'laugh' };
        if (this.held) { this.scene.remove(this.held); this.held = null; }
        this.mPose = { ...this.mPose, emo: 'laugh', cream: 1, waveR: 0 };
        this.ui.meter(rights / WIN_RIGHTS);
        await this.anim(1.1, (u) => { this.mPose.lean = -0.55 * Math.sin(u * Math.PI); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.15; });
      } else {
        streak = 0;
        this.ui.hideCard();
        // the monster's pie flies at the child
        const from = this.held ? this.held.position.clone() : this.monTop(w);
        if (this.held) { this.scene.remove(this.held); this.held = null; }
        this.mPose.waveR = 0;
        await this.throwPie(() => from, () => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.3, 0.05, Math.cos(this.player.facing) * 0.3)), 1.1, 0.45);
        this.player.act = { emo: 'wow', cream: 1 };
        this.mPose.emo = 'laugh';
        await this.ui.splat(a, ans.given, reading);
        this.player.act = { emo: 'happy', cream: 0 };
      }
      this.mPose.cream = 0; this.mPose.emo = 'happy'; this.mPose.lean = 0; this.mPose.hop = 0;
      if (res.levelUp) this.ui.toast('⭐ New level! ⭐');
      if (res.slowDown) note = 'Take your time!';
    }
    // the monster can't stop giggling
    if (this.held) { this.scene.remove(this.held); this.held = null; }
    coins += WIN_COINS;
    L.addCoins(coins);
    this.onCoins();
    this.mPose.emo = 'laugh';
    this.player.act = { emo: 'laugh' };
    const done = this.ui.win(w.name, coins);
    let stop = false; done.then(() => { stop = true; });
    while (!stop) await this.anim(0.6, (u) => { this.mPose.lean = -0.6 * Math.sin(u * Math.PI); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.2; });
    this.stop();
  }

  stop() {
    this.ui.endDuel();
    if (this.held) { this.scene.remove(this.held); this.held = null; }
    if (this.flying) { this.scene.remove(this.flying); this.flying = null; }
    this.player.act = null;
    if (this.w) { this.w.duel = false; this.w.bump = 0; }
    this.w = null; this.active = false;
  }

  /** Every frame while active: animations, the monster's pose, the camera. */
  tick(dt: number) {
    if (!this.active || !this.w) return;
    this.t += dt;
    for (const a of [...this.anims]) {
      a.t += dt; a.fn(Math.min(1, a.t / a.dur));
      if (a.t >= a.dur) { this.anims.splice(this.anims.indexOf(a), 1); a.done(); }
    }
    const w = this.w, h = this.kidHead(), mp = this.mPose;
    w.m.g.position.copy(w.pos); w.m.g.rotation.y = w.yaw;
    poseMonster(w.m, this.t + 100, { emo: mp.emo, cream: mp.cream, lean: mp.lean, hop: mp.hop, waveR: mp.waveR, lookAt: [h.x, h.y, h.z] });
    if (this.held) { this.held.position.copy(this.monTop(w)); this.held.position.y += Math.sin(this.t * 6) * 0.05; this.held.rotation.z = Math.sin(this.t * 4) * 0.2; }
    // frame both from the child's side
    // the card sits on the right, so look a little right of the pair to keep them on the left
    const p = this.player.position, mid = p.clone().lerp(w.pos, 0.5), yaw = this.player.facing + 1.2;
    mid.add(new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(this.ui.carding ? 2.2 : 0));
    this.cam.update(dt, mid, yaw, 0, -0.5, true);
  }
}
