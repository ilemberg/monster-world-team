// Games with street monsters. Every game asks questions from the learning engine;
// the world freezes around the two players while the child answers. Nobody loses.
//  - Pie duel: the monster winds up a pie; right = the child's pie hits it, wrong = the child gets it.
//  - Race: right = the child dashes ahead; wrong = the monster dashes. First to the flag.
//  - Balloon pop: three answer balloons; right = it pops in confetti, wrong = a water balloon splash.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { poseMonster } from '../world/v2/actors.js';
import type { Player } from '../actors/player';
import type { Walker } from '../actors/crowd';
import { BALLOON_HEX, type LearnUi } from '../ui/learnUi';
import type { Asked, Learner } from './engine';
import { asChoices } from './skills';
import type { FollowCam } from '../engine/camera';
import type { Particles } from '../fx/particles';
import type { Pet } from '../actors/pet';

export type GameKind = 'duel' | 'race' | 'balloon';
export const GAME_VERB: Record<GameKind, string> = { duel: 'Pie duel', race: 'Race', balloon: 'Balloon pop' };
const WIN_RIGHTS = 5, MAX_QUESTIONS = 6, WIN_COINS = 5;
const RACE_LEN = 15;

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
function label(text: string, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d')!;
  x.font = `700 ${text.length > 4 ? 58 : 80}px Fredoka, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 12; x.strokeStyle = '#23305a'; x.strokeText(text, 128, 66); x.fillStyle = color; x.fillText(text, 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(1.2, 0.6, 1); s.renderOrder = 10;
  return s;
}
function makeBalloon(color: number, text: string) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 0.6, sheen: 0.3 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), m);
  b.scale.set(1, 1.18, 1); b.castShadow = true; g.add(b);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 10), m); knot.position.y = -0.52; knot.rotation.x = Math.PI; g.add(knot);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0x555555 })); str.position.y = -1.15; g.add(str);
  const l = label(text); l.position.set(0, 0.05, 0); g.add(l);
  return g;
}
function makeFlag() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6, roughness: 0.3 }));
  pole.position.y = 1.6; g.add(pole);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8, 8, 1), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(0.62, 2.75, 0); g.add(flag);
  const line = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  line.position.set(-1.0, 0.02, 0); g.add(line);
  g.userData.flag = flag;
  return g;
}

export class Duel {
  active = false;
  kind: GameKind = 'duel';
  /** the question on screen (tests read it) */
  cur: Asked | null = null;
  w: Walker | null = null;
  private anims: { t: number; dur: number; fn: (u: number) => void; done: () => void }[] = [];
  private t = 0;
  private mPose = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0, step: 0 };
  private extras: THREE.Object3D[] = [];      // pies, balloons, the flag
  private held: THREE.Group | null = null;    // the monster's pie
  private balloons: THREE.Group[] = [];
  private raceDir = new THREE.Vector3();
  private raceStart = new THREE.Vector3();
  private side = new THREE.Vector3();
  private petJump: { from: THREE.Vector3; to: THREE.Vector3 } | null = null;

  constructor(private scene: THREE.Scene, private player: Player, private ui: LearnUi, private cam: FollowCam, private fx: Particles, private learner: () => Learner, private onCoins: () => void, private pet: () => Pet | null = () => null) {}

  private anim(dur: number, fn: (u: number) => void = () => {}) {
    return new Promise<void>((done) => this.anims.push({ t: 0, dur, fn, done }));
  }
  private add<T extends THREE.Object3D>(o: T) { this.scene.add(o); this.extras.push(o); return o; }
  private drop(o: THREE.Object3D | null) { if (!o) return; this.scene.remove(o); this.extras = this.extras.filter((x) => x !== o); }

  private kidHead() { const p = this.player.position; return new THREE.Vector3(p.x, p.y + 1.35, p.z); }
  private monFace(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.eyeY - 0.1) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(0.45 * m.size)); }
  private monTop(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.top + 0.35) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw + 0.9), 0, Math.cos(w.yaw + 0.9)).multiplyScalar(0.35 * m.size)); }

  private face() {
    const w = this.w!, p = this.player.position;
    this.player.facing = Math.atan2(w.pos.x - p.x, w.pos.z - p.z);
    w.yaw = Math.atan2(p.x - w.pos.x, p.z - w.pos.z);
  }
  private async walkKid(x: number, z: number, speed: number) {
    this.player.walkTo(x, z, speed);
    for (let i = 0; i < 40 && this.player.script; i++) await this.anim(0.1);
    this.player.script = null;
  }

  private async throwPie(from: () => THREE.Vector3, to: () => THREE.Vector3, size: number, dur = 0.55) {
    const pie = this.add(makePie(size));
    const a = from(), b = to();
    await this.anim(dur, (u) => {
      pie.position.lerpVectors(a, b, u); pie.position.y += Math.sin(u * Math.PI) * 0.9;
      pie.rotation.set(-u * 1.2, Math.atan2(b.x - a.x, b.z - a.z), 0);
    });
    this.drop(pie);
  }

  // ---------- setting up each game ----------
  private async setup(w: Walker) {
    const p = this.player.position;
    if (this.kind === 'race') {
      // race along the monster's sidewalk, toward the end with more room
      const L = w.line!, dx = L.x1 - L.x0, dz = L.z1 - L.z0, len = Math.hypot(dx, dz);
      const fwd = new THREE.Vector3(dx / len, 0, dz / len), toEnd = len - L.s;
      if (toEnd < RACE_LEN + 2) fwd.multiplyScalar(-1);
      this.raceDir.copy(fwd);
      this.raceStart.copy(w.pos);
      // the child lines up beside the monster, on the road side of the sidewalk
      this.side.set(-fwd.z, 0, fwd.x);
      if (this.side.dot(w.pos) > 0) this.side.multiplyScalar(-1);
      await this.walkKid(w.pos.x + this.side.x * 2.0, w.pos.z + this.side.z * 2.0, 3);
      this.player.facing = Math.atan2(fwd.x, fwd.z); w.yaw = this.player.facing;
      const flag = this.add(makeFlag());
      flag.position.copy(w.pos).addScaledVector(fwd, RACE_LEN).addScaledVector(this.side, -0.8);
      flag.rotation.y = Math.atan2(fwd.x, fwd.z) + Math.PI / 2;
      this.cam.snap(this.mid(), this.camYaw() + Math.PI);
      return;
    }
    // stand where the camera gets a clear look at both of you (stalls and lamp posts get in the way)
    const gap = (this.kind === 'balloon' ? 3.4 : 2.8) + w.r, base = Math.atan2(p.x - w.pos.x, p.z - w.pos.z);
    let best = base, bestScore = -1;
    for (let k = 0; k < 8; k++) {
      const a = base + (k * Math.PI) / 4, kx = w.pos.x + Math.sin(a) * gap, kz = w.pos.z + Math.cos(a) * gap;
      const f = Math.atan2(w.pos.x - kx, w.pos.z - kz), cy = f + 1.2 + Math.PI, cp = 0.36;
      const head = new THREE.Vector3((kx + w.pos.x) / 2, 1.4, (kz + w.pos.z) / 2);
      const camHit = this.cam.probe?.(head, new THREE.Vector3(Math.sin(cy) * Math.cos(cp), Math.sin(cp), Math.cos(cy) * Math.cos(cp)), 7) ?? null;
      const kidHit = this.cam.probe?.(new THREE.Vector3(w.pos.x, 0.6, w.pos.z).addScaledVector(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), w.r + 0.3), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), gap - w.r) ?? null;
      const score = (camHit ?? 8) + (kidHit == null ? 4 : 0) - k * 0.01;
      if (score > bestScore) { bestScore = score; best = a; }
    }
    await this.walkKid(w.pos.x + Math.sin(best) * gap, w.pos.z + Math.cos(best) * gap, 3);
    this.face();
    this.cam.snap(this.mid(), this.camYaw() + Math.PI);
  }
  private mid() { return this.player.position.clone().lerp(this.w!.pos, 0.5); }
  /** The way the camera looks from (as FollowCam's facing: it sits behind it). Races are filmed from the road. */
  private camYaw() {
    if (this.kind !== 'race') return this.player.facing + 1.2;
    const from = this.side.clone().addScaledVector(this.raceDir, -0.12);
    return Math.atan2(from.x, from.z) - Math.PI;
  }

  async start(w: Walker, kind: GameKind) {
    if (this.active) return;
    this.active = true; this.w = w; this.kind = kind; w.duel = true;
    this.mPose = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0.6, step: 0 };
    await this.setup(w);
    this.mPose.waveR = 0;
    const inv = kind === 'duel' ? ['🥧', 'wants a pie duel!'] : kind === 'race' ? ['🏁', 'wants to race you!'] : ['🎈', 'wants to play Balloon pop!'];
    const yes = await this.ui.invite(w.name, inv[0], inv[1]);
    if (!yes) { this.stop(); return; }
    const L = this.learner(), reading = L.track === 'reading';
    L.startGame();
    let superMove = L.petBonus;
    await this.petOut();
    this.ui.startDuel(w.name, kind === 'race' ? '🏁' : kind === 'balloon' ? '🎈' : '😆');
    let rights = 0, asked = 0, streak = 0, coins = 0, note = '', kidAt = 0, monAt = 0;
    while (rights < WIN_RIGHTS && asked < MAX_QUESTIONS) {
      // the monster gets ready
      if (kind === 'duel') {
        this.held = this.add(makePie(1.5));
        this.mPose.emo = 'smug';
        await this.anim(0.7, (u) => { this.mPose.waveR = u; this.mPose.lean = -0.15 * u; });
      } else if (kind === 'race') {
        this.mPose.emo = 'brave';
        this.player.act = { emo: 'brave' };
        await this.anim(0.4, (u) => { this.mPose.lean = 0.2 * u; });
      }
      let a = L.next(); this.cur = a;
      if (a.isNew) await this.ui.example(a, reading);
      if (kind === 'balloon') {
        a = { ...a, q: asChoices(a.q) }; this.cur = a;
        await this.showBalloons(a);
      }
      const ans = await this.ui.ask(a, reading, note, kind === 'balloon');
      note = '';
      asked++;
      const res = L.answer(a, ans.right, ans.helped, ans.ms);
      if (ans.right) {
        rights++; streak++;
        coins += streak >= 3 ? 2 : 1;
        // care before the game: the pet's first move is a super move worth two
        const sup = superMove; if (sup) { rights = Math.min(WIN_RIGHTS, rights + 1); superMove = false; }
        this.ui.right(sup ? `Super move from ${this.pet()?.name ?? 'your pet'}!` : streak >= 3 ? `Yes! ${streak} in a row!` : 'Yes!');
        if (kind === 'duel') await this.hitMonster(w, sup ? 3 : streak);
        if (kind === 'race') { kidAt = rights >= WIN_RIGHTS ? RACE_LEN + 1.5 : Math.min(RACE_LEN - 1, kidAt + RACE_LEN / WIN_RIGHTS); await this.dash(true, kidAt); }
        if (kind === 'balloon') await this.popBalloon(a, ans.given, true);
        this.ui.meter(rights / WIN_RIGHTS);
      } else {
        streak = 0;
        this.ui.hideCard();
        if (kind === 'duel') await this.hitKid(w);
        if (kind === 'race') { monAt = Math.min(RACE_LEN - 1.5, monAt + 2.5); await this.dash(false, monAt); }
        if (kind === 'balloon') await this.popBalloon(a, ans.given, false);
        await this.ui.splat(a, ans.given, reading, kind === 'balloon' ? 'water' : kind === 'race' ? 'race' : 'pie', w.name);
        this.player.act = { emo: 'happy', cream: 0 };
      }
      this.clearBalloons();
      this.mPose.cream = 0; this.mPose.emo = 'happy'; this.mPose.lean = 0; this.mPose.hop = 0;
      if (res.levelUp) this.ui.toast('⭐ New level! ⭐');
      if (res.slowDown) note = 'Take your time!';
    }
    // the end: nobody loses
    this.drop(this.held); this.held = null;
    this.ui.hideCard();
    if (kind === 'race' && kidAt < RACE_LEN) await this.dash(true, RACE_LEN + 1.5);
    coins += WIN_COINS;
    L.addCoins(coins);
    if (L.petAfterGame()) { this.pet()?.grow(); this.ui.toast(`⭐ ${this.pet()?.name} grew up! ⭐`, 3); }
    const pt = this.pet(); if (pt) pt.mood = L.petMood;
    this.onCoins();
    this.mPose.emo = 'laugh';
    this.player.act = { emo: 'laugh' };
    this.fx.dust(this.kidHead().add(new THREE.Vector3(0, 0.8, 0)), 1, 0xffd23f);
    const winText = kind === 'race' ? ['🏆', 'You win the race!'] : kind === 'balloon' ? ['🎉', 'All popped!'] : ['😂', "can't stop giggling!"];
    const done = this.ui.win(kind === 'duel' ? w.name : '', coins, winText[1], winText[0]);
    let stop = false; done.then(() => { stop = true; });
    while (!stop) await this.anim(0.6, (u) => { this.mPose.lean = -0.6 * Math.sin(u * Math.PI); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.2; });
    this.stop();
  }

  // ---------- pie duel ----------
  private async hitMonster(w: Walker, streak: number) {
    const pet = this.pet();
    if (pet) {
      // the pet's move: it hops up and throws the pie
      pet.pose = { emo: 'brave', waveR: 1 };
      await this.anim(0.3, (u) => { pet.pose.hop = Math.sin(u * Math.PI) * 0.4; });
      pet.pose = { emo: 'laugh', cheer: 1 };
      const pf = () => pet.pos.clone().add(new THREE.Vector3(Math.sin(pet.yaw) * 0.3, pet.m.top * pet.m.g.scale.y + 0.2, Math.cos(pet.yaw) * 0.3));
      this.player.act = { emo: 'happy' };
      await this.throwPie(pf, () => this.monFace(w), streak >= 3 ? 1.6 : 1.1);
    } else {
      this.player.act = { emo: 'happy', throwArm: -2.6 };
      await this.anim(0.25, (u) => { this.player.act!.throwArm = -1.2 - u * 1.6; });
      this.player.act.throwArm = -1.1;
      await this.throwPie(() => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.4, 0.3, Math.cos(this.player.facing) * 0.4)), () => this.monFace(w), streak >= 3 ? 1.6 : 1.1);
    }
    this.player.act = { emo: 'laugh' };
    this.drop(this.held); this.held = null;
    this.mPose = { ...this.mPose, emo: 'laugh', cream: 1, waveR: 0 };
    await this.anim(1.1, (u) => { this.mPose.lean = -0.55 * Math.sin(u * Math.PI); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.15; });
  }
  private async hitKid(w: Walker) {
    const from = this.held ? this.held.position.clone() : this.monTop(w);
    this.drop(this.held); this.held = null;
    this.mPose.waveR = 0;
    await this.throwPie(() => from, () => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.3, 0.05, Math.cos(this.player.facing) * 0.3)), 1.1, 0.45);
    this.player.act = { emo: 'wow', cream: 1 };
    this.mPose.emo = 'laugh';
  }

  // ---------- race ----------
  /** The child (or the monster) dashes up the sidewalk to `at` metres from the start. */
  private async dash(kid: boolean, at: number) {
    const w = this.w!, to = this.raceStart.clone().addScaledVector(this.raceDir, at);
    if (kid) {
      this.player.act = { emo: 'happy' };
      await this.walkKid(to.x + this.side.x * 2.0, to.z + this.side.z * 2.0, 8.5);
      this.player.facing = Math.atan2(this.raceDir.x, this.raceDir.z);
      this.mPose.emo = 'wow';
      this.fx.dust(this.player.position, 0.4);
    } else {
      const from = w.pos.clone();
      this.mPose.emo = 'smug';
      this.player.act = { emo: 'wow' };
      await this.anim(0.7, (u) => { w.pos.lerpVectors(from, to, u); this.mPose.step = u * 14; this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 4)) * 0.2; });
      this.mPose.step = 0; this.mPose.hop = 0;
      this.fx.dust(w.pos, 0.4);
    }
  }

  // ---------- balloon pop ----------
  private async showBalloons(a: Asked) {
    const w = this.w!, p = this.player.position;
    // in a row between the two, first one nearest the child (the camera films from the side, child on the left)
    this.balloons = a.q.choices!.map((c, i) => {
      const b = this.add(makeBalloon(BALLOON_HEX[i % 3], c.pic && (c as any).hideLabel ? c.pic : c.label));
      b.position.copy(p).lerp(w.pos, 0.28 + i * 0.22); b.position.y = 0.5;
      b.userData.y = 2.3 + (i % 2) * 0.25;
      return b;
    });
    this.mPose.waveR = 1;
    await this.anim(0.7, (u) => this.balloons.forEach((b) => { b.position.y = 0.5 + (b.userData.y - 0.5) * (1 - (1 - u) * (1 - u)); }));
    this.mPose.waveR = 0;
  }
  private async popBalloon(a: Asked, given: string, right: boolean) {
    const i = a.q.choices!.findIndex((c) => c.label === given), b = this.balloons[i];
    if (!b) return;
    if (right) {
      const pet = this.pet();
      if (pet) {
        // the pet's move: a big jump up to the balloon
        const a = pet.pos.clone(), top = b.position.clone().add(new THREE.Vector3(0, -0.3, 0));
        pet.pose = { emo: 'brave', cheer: 1 };
        await this.anim(0.35, (u) => { pet.pos.lerpVectors(a, top, u); pet.pos.y = a.y + (top.y - a.y) * Math.sin(u * Math.PI / 2); });
        this.petJump = { from: top, to: a };
      } else { this.player.act = { emo: 'happy', throwArm: -2.6 }; await this.anim(0.2); }
      this.player.act = { emo: 'laugh' };
      this.fx.dust(b.position, 0.9, BALLOON_HEX[i % 3]);
      this.fx.dust(b.position, 0.6, 0xffd23f);
      this.drop(b);
      this.mPose.emo = 'laugh';
      const jump = this.petJump; this.petJump = null;
      await this.anim(0.9, (u) => { this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.15; if (jump && pet) { const k = Math.min(1, u * 2); pet.pos.lerpVectors(jump.from, jump.to, k); pet.pos.y = jump.to.y + (jump.from.y - jump.to.y) * (1 - k * k); } });
      if (pet) pet.pose = {};
    } else {
      // the wrong balloon was full of water: it flies at the child and bursts
      const from = b.position.clone(), to = this.kidHead();
      await this.anim(0.4, (u) => { b.position.lerpVectors(from, to, u); });
      this.fx.splash(to, to.y - 0.3, 0.8);
      this.drop(b);
      this.player.act = { emo: 'wow' };
      this.mPose.emo = 'laugh';
    }
  }
  private clearBalloons() { this.balloons.forEach((b) => this.drop(b)); this.balloons = []; }

  private petReady = false;
  /** The pet hops out of the backpack (or walks up) to stand beside the child. */
  private async petOut() {
    const pet = this.pet(); this.petReady = false; if (!pet) return;
    const p = this.player.position, f = this.player.facing;
    // beside the child, on the camera's side so it is seen
    const cy = this.camYaw() + Math.PI, cam = new THREE.Vector3(Math.sin(cy), 0, Math.cos(cy));
    const side = new THREE.Vector3(Math.cos(f), 0, -Math.sin(f)); if (side.dot(cam) < 0) side.multiplyScalar(-1);
    const to = p.clone().addScaledVector(side, 1.0).add(new THREE.Vector3(Math.sin(f) * 0.6, 0, Math.cos(f) * 0.6));
    if (this.kind === 'race') to.copy(p).addScaledVector(this.raceDir, -1.1).addScaledVector(this.side, 0.5);
    const from = pet.m.g.position.clone(), s0 = pet.m.g.scale.x, s1 = Math.max(0.45, pet.size);
    pet.mode = 'free'; pet.pose = { cheer: 1, emo: 'happy' };
    await this.anim(0.5, (u) => { pet.pos.lerpVectors(from, to, u); pet.pos.y += Math.sin(u * Math.PI) * 0.9; pet.setScale(s0 + (s1 - s0) * u); pet.yaw = f; });
    pet.pose = {};
    this.petReady = true;
  }

  stop() {
    this.petReady = false;
    this.ui.endDuel();
    for (const o of [...this.extras]) this.drop(o);
    this.held = null; this.balloons = [];
    this.player.act = null;
    const pet = this.pet();
    if (pet) { pet.pose = {}; pet.mode = pet.stage === 'baby' ? 'pack' : 'follow'; }
    if (this.w) {
      const w = this.w;
      // a racing monster carries on along its sidewalk from where it stopped
      if (w.line) { const L = w.line, dx = L.x1 - L.x0, dz = L.z1 - L.z0, len = Math.hypot(dx, dz); L.s = Math.max(0, Math.min(len, ((w.pos.x - L.x0) * dx + (w.pos.z - L.z0) * dz) / len)); }
      w.duel = false; w.bump = 0;
    }
    this.w = null; this.active = false; this.cur = null;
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
    w.body.setNextKinematicTranslation({ x: w.pos.x, y: w.pos.y + 0.35 * w.m.size + w.r, z: w.pos.z });
    poseMonster(w.m, this.t + 100, { emo: mp.emo, cream: mp.cream, lean: mp.lean, hop: mp.hop, waveR: mp.waveR, step: mp.step, lookAt: this.kind === 'race' ? undefined : [h.x, h.y, h.z] });
    if (this.held) { this.held.position.copy(this.monTop(w)); this.held.position.y += Math.sin(this.t * 6) * 0.05; this.held.rotation.z = Math.sin(this.t * 4) * 0.2; }
    this.balloons.forEach((b, i) => { b.rotation.z = Math.sin(this.t * 1.6 + i * 2) * 0.08; });
    const pet = this.pet();
    if (pet && pet.mode === 'free' && this.petReady) {
      if (this.kind === 'race') {
        // the pet runs along just behind the child
        const k = this.player.position, want = k.clone().addScaledVector(this.raceDir, -1.1).addScaledVector(this.side, 0.5);
        const d = want.distanceTo(pet.pos); pet.pos.lerp(want, Math.min(1, dt * 8)); pet.yaw = Math.atan2(this.raceDir.x, this.raceDir.z);
        pet.pose = { ...pet.pose, hop: d > 0.2 ? Math.abs(Math.sin(this.t * 14)) * 0.25 : 0, step: d > 0.2 ? this.t * 14 : 0 };
      } else if (!this.petJump) pet.yaw = Math.atan2(w.pos.x - pet.pos.x, w.pos.z - pet.pos.z);
    }
    const flag = this.extras.find((o) => o.userData.flag)?.userData.flag as THREE.Mesh | undefined;
    if (flag) flag.rotation.y = Math.sin(this.t * 3) * 0.25;
    // the card sits on the right, so look a little right of the pair to keep them on the left
    const yaw = this.camYaw(), mid = this.mid();
    mid.add(new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(this.ui.carding ? 2.2 : 0));
    this.cam.update(dt, mid, yaw, 0, -0.5, true);
  }
}
