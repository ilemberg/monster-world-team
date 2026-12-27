// The rescue mission (plan: "the first mission"). The town TV says Grumbo took the baby
// monsters up the mountain trail. The child beats Grumbo's three crew in short duels,
// dodges the mud balls Grumbo rolls down the trail, may find a secret cave, opens three
// gates with one right answer each, wins a long fire-breath duel at the den (mixed
// practice), picks one rescued baby as a second pet, and Grumbo goes to a silly jail
// on the plaza while everyone parties at the fountain. Nobody ever loses: a mud ball or a
// wrong answer just costs a moment. Progress is saved per kid.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Walker } from '../actors/crowd';
import type { Usable } from './interiors';
import type { Duel, DuelOpts } from '../learn/duel';
import type { LearnUi } from '../ui/learnUi';
import type { Asked, Learner } from '../learn/engine';
import type { Player } from '../actors/player';
import type { Lead } from './guide';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { FollowCam } from '../engine/camera';
import { heightAt, trailAt, trailNear, TRAIL_END } from './terrain';
import { say, monsterVoice, stopVoice } from '../audio/voice';
import type { Quest } from '../ui/missionButton';
import { thin, noClimb } from '../engine/thin';
import { fuse } from './fuse';

type World = InstanceType<R['World']>;
/** how far the whole family is in one of the first two missions, and what a mission has to know about the friend (set in main.ts) */
export interface Family<T> { get(): T | undefined; put(v: T): void; /** the name of the friend who is here, or null */ who(): string | null; /** where the friends are, out in the world */ at(): THREE.Vector3[] }
export interface MissionState { phase: number; crew: number; gates: number; cave: boolean }
/** 0 news on TV · 1 beat the crew · 2 dodge the mud · 3 open the gates · 4 the den duel · 5 pick a baby · 6 party at the plaza · 7 done */
export const PHASE = { NEWS: 0, CREW: 1, MUD: 2, GATES: 3, BOSS: 4, PICK: 5, PARTY: 6, DONE: 7 };

const CREW_AT = [60, 110, 150];
const MUD_FROM = 165, MUD_TOP = 238;
const GATE_AT = [262, 292, 322];
const DEN_AT = 352;
const CAVE_AT = 200, CAVE_SIDE = 11;
export const TV_POS = new THREE.Vector3(17, 0, -17);
export const JAIL_POS = new THREE.Vector3(-22, 0, -22);
const VILLAIN = 'Grumbo', GRUMBO = { who: 'grumbo', rate: 1 };

export const CREW: { name: string; spec: any; attack: 'mud' | 'sneeze' | 'goo'; line: string[] }[] = [
  { name: 'Snarf', spec: { color: 0x5d6b7a, shape: 'bean', eyes: 2, iris: 0xe8590c, top: 'spikes', teeth: 'fang', brows: true, tail: 'devil', size: 1.0 }, attack: 'mud', line: ['Nobody gets past Snarf!', 'Mud ball time!'] },
  { name: 'Bonkers', spec: { color: 0x8a5a2b, shape: 'round', eyes: 1, iris: 0x2f9e44, top: 'tuft', teeth: 'grin', fur: true, brows: true, tail: 'fluff', size: 1.05 }, attack: 'sneeze', line: ['Ah... ah... you shall not pass!', 'My sneezes are super sneezy!'] },
  { name: 'Grizzle', spec: { color: 0x3f7a5a, shape: 'pear', eyes: 3, iris: 0x7048e8, top: 'stalks', acc: 'bowtie', teeth: 'one', brows: true, tail: 'dino', size: 0.95 }, attack: 'goo', line: ['Grizzle guards the trail!', 'Gloopy goo for you!'] },
];
const BOSS_SPEC = { color: 0x7b4bc4, shape: 'squat', eyes: 3, iris: 0xff3b3b, top: 'horns', teeth: 'fang', pattern: 'spots', patColor: 0x4b2a85, tail: 'devil', acc: 'cap', accColor: 0x23305a, fur: true, brows: true, size: 1.55 };
export const BABIES: { name: string; blurb: string; color: string; face: string; spec: any }[] = [
  { name: 'Pip', blurb: 'Yellow, wiggly antenna', color: '#ffd23f', face: '🌟', spec: { color: 0xffd23f, shape: 'round', eyes: 2, iris: 0x3a2a1a, top: 'antenna', tipColor: 0xff5ca8, tail: 'fluff', teeth: 'under', size: 0.62 } },
  { name: 'Bean', blurb: 'Green, one big eye', color: '#7bd389', face: '🌱', spec: { color: 0x7bd389, shape: 'bean', eyes: 1, iris: 0x1c7ed6, top: 'floppy', fur: true, tail: 'cone', size: 0.62 } },
  { name: 'Twinkle', blurb: 'Blue, three eyes, a fin', color: '#7fb8ff', face: '💧', spec: { color: 0x7fb8ff, shape: 'drop', eyes: 3, iris: 0x7048e8, top: 'fin', gloss: true, pattern: 'spots', patColor: 0xffffff, tail: 'fish', size: 0.62 } },
];
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

function screenTex(lines: [string, string, string]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 288;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 288); g.addColorStop(0, '#1b2a5a'); g.addColorStop(1, '#3b1d63'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
  x.fillStyle = '#c92a2a'; x.fillRect(0, 0, 512, 56);
  x.font = '700 34px Fredoka, system-ui, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(lines[0], 256, 30);
  x.font = '120px system-ui'; x.fillText(lines[1], 256, 150);
  x.fillStyle = '#ffd23f'; x.fillRect(0, 236, 512, 52);
  x.fillStyle = '#23305a'; x.font = '700 28px Fredoka, system-ui, sans-serif'; x.fillText(lines[2], 256, 263);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

interface Gate { g: THREE.Group; door: THREE.Group; open: number; opening: boolean; col: any; s: number; u: Usable }

export class Mission {
  st: MissionState = { phase: 0, crew: 0, gates: 0, cave: false };
  /** a duel, a gate or a card is running (the world waits) */
  busy = false;
  /** the gate question on screen (tests read it) */
  cur: Asked | null = null;
  crew: Walker[] = [];
  boss: Walker;
  /** Grumbo is out of the jail, in a story */ private out = false; private bars: { b: THREE.Mesh; a: number; to: number }[] = [];
  letOut(out: boolean, open = 0) { this.out = out; for (const q of this.bars) { const a = q.a + q.to * open; q.b.position.set(Math.cos(a) * 2.3, 1.95, Math.sin(a) * 2.3); } }
  babies: { m: any; pos: THREE.Vector3; yaw: number; free: boolean; ph: number }[] = [];
  private t = 0;
  private group = new THREE.Group();
  private tvScreen: THREE.Mesh;
  private gates: Gate[] = [];
  private den: THREE.Group;
  private cage: THREE.Group;
  private cave: THREE.Group;
  private chest: THREE.Group;
  private jail: THREE.Group;
  private mud: { m: THREE.Mesh; s: number; side: number; sp: number; alive: boolean }[] = [];
  private mudT = 0;
  private hitT = 0;
  private bossS = MUD_TOP; private bossSide = 0; private bossRun: number | null = null; private bossTalkT = 0;
  private partyT = 0;
  private hintT = 0;
  private crewTalkT = 0;
  private tvU: Usable; private crewU: Usable; private bossU: Usable; private chestU: Usable; private jailU: Usable;
  onPet2: (i: number) => void = () => {};
  /** the friends made here (actors/friends.ts): they change how the rest of the mission goes */
  friends: { beaten(name: string, at: THREE.Vector3): Promise<boolean>; isFriend(n: 'Bonkers' | 'Grizzle'): boolean; turnedAway(n: 'Bonkers' | 'Grizzle'): boolean } | null = null;
  private knocked = false;

  constructor(private scene: THREE.Scene, private RAPIER: R, private world: World, private player: Player, private duel: Duel, private ui: LearnUi, private learner: () => Learner | null, private map: Lead, private sp: Sparkles, private fx: Particles, private cam: FollowCam, private onCoins: () => void) {
    scene.add(this.group);

    // ---- the town TV on the plaza ----
    const tv = new THREE.Group(); tv.position.copy(TV_POS); tv.rotation.y = Math.atan2(-TV_POS.x, -TV_POS.z);
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b3350, roughness: 0.45, metalness: 0.5 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 3.4, 12), dark); post.position.y = 1.7;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 0.35), dark); frame.position.y = 4.4;
    this.tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.25), new THREE.MeshBasicMaterial({ map: screenTex(['BREAKING NEWS', '😈🏔️', 'Baby monsters missing!']), toneMapped: false }));
    this.tvScreen.position.set(0, 4.4, 0.18);
    const back = this.tvScreen.clone(); back.rotation.y = Math.PI; back.position.z = -0.18;
    const ant = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16, Math.PI), dark); ant.position.y = 5.75;
    for (const o of [post, frame]) o.castShadow = true;
    tv.add(post, frame, this.tvScreen, back, ant); this.group.add(tv);
    { const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(TV_POS.x, 1.7, TV_POS.z)); world.createCollider(RAPIER.ColliderDesc.cylinder(1.7, 0.3), b); }
    this.tvU = { p: TV_POS.clone().add(new THREE.Vector3(0, 2.6, 0)), reach: 4.5, verb: () => 'Watch the news', name: 'Town TV', use: () => { void this.news(); } };

    // ---- the crew and Grumbo ----
    const mk = (spec: any, name: string): Walker => {
      const m = makeMonster(spec); m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(m.g);
      const r = 0.62 * m.size;
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      thin.add(world.createCollider(RAPIER.ColliderDesc.capsule(0.35 * m.size, r), body).handle); // the camera never gets pushed into the fur
      return { m, r, name, kind: 'ring', body, pos: new THREE.Vector3(), yaw: 0, go: 0, bump: 0, hop: 0, ph: Math.random() * 9 } as Walker;
    };
    this.crew = CREW.map((c) => mk(c.spec, c.name));
    this.boss = mk(BOSS_SPEC, VILLAIN);
    this.crewU = { p: new THREE.Vector3(), reach: 3.2, verb: () => 'Pie duel', use: () => {} };
    this.bossU = { p: new THREE.Vector3(), reach: 4.2, verb: () => 'Fire-breath duel', name: VILLAIN, use: () => { void this.bossDuel(); } };

    // ---- gates across the trail ----
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 }), rock = new THREE.MeshStandardMaterial({ color: 0x8c88a6, roughness: 0.95 });
    const lockM = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.7, roughness: 0.3 });
    GATE_AT.forEach((s) => {
      const p = trailAt(s), y = heightAt(p.x, p.z), g = new THREE.Group();
      g.position.set(p.x, y, p.z); g.rotation.y = p.dir;
      for (const side of [-1, 1]) {
        const postM = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 0.5), wood); postM.position.set(side * 5.2, 1.6, 0); g.add(postM);
        for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (k % 3) * 0.5, 0), rock); b.position.set(side * (6.6 + k * 1.6), 0.6 + (k % 2) * 0.5, (k % 2 ? 0.8 : -0.6)); b.rotation.set(k, k * 2, 0); b.castShadow = true; g.add(b); }
      }
      const door = new THREE.Group(); door.position.set(-5.0, 0, 0);
      for (let k = 0; k < 4; k++) { const plank = new THREE.Mesh(new THREE.BoxGeometry(10, 0.36, 0.18), wood); plank.position.set(5, 0.5 + k * 0.7, 0); plank.castShadow = true; door.add(plank); }
      for (const xx of [1.5, 5, 8.5]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.8, 0.2), wood); v.position.set(xx, 1.5, 0.05); door.add(v); }
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.35), lockM); lock.position.set(5, 1.7, 0.2); door.add(lock);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 16, Math.PI), lockM); shackle.position.set(5, 2.1, 0.2); door.add(shackle);
      g.add(door); this.group.add(g);
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x, y + 1.6, p.z).setRotation({ x: 0, y: Math.sin(p.dir / 2), z: 0, w: Math.cos(p.dir / 2) }));
      const col = world.createCollider(RAPIER.ColliderDesc.cuboid(5.4, 1.8, 0.3), body); noClimb.add(col.handle);
      for (const side of [-1, 1]) noClimb.add(world.createCollider(RAPIER.ColliderDesc.cuboid(4.5, 2.2, 1.4).setTranslation(side * 9.5, 0.4, 0), body).handle);
      const gate: Gate = { g, door, open: 0, opening: false, col, s, u: { p: new THREE.Vector3(p.x, y + 3.2, p.z), reach: 4.5, verb: () => 'Unlock the gate', use: () => { void this.gateQuiz(gate); } } };
      this.gates.push(gate);
    });

    // ---- Grumbo's den: a rock arch with a cage of baby monsters ----
    {
      const p = trailAt(DEN_AT + 8), y = heightAt(p.x, p.z), g = new THREE.Group();
      g.position.set(p.x, y, p.z); g.rotation.y = p.dir + Math.PI;
      const stone = new THREE.MeshStandardMaterial({ color: 0x6d6680, roughness: 0.95 });
      for (let k = 0; k < 14; k++) { const a = (k / 13) * Math.PI, b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + (k % 3) * 0.4, 0), stone); b.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 2 + (k % 2)); b.rotation.set(k, k * 1.7, 0); b.castShadow = true; g.add(b); }
      const inside = new THREE.Mesh(new THREE.CircleGeometry(5.2, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x120c1c })); inside.position.set(0, 0, 3.6); inside.rotation.y = Math.PI; g.add(inside);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 384; c.height = 100; const x = c.getContext('2d')!; x.fillStyle = '#5e3a1c'; x.fillRect(0, 0, 384, 100); x.fillStyle = '#ffd23f'; x.font = '700 46px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("GRUMBO'S DEN", 192, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
      sign.position.set(0, 7.6, 1.6); sign.rotation.y = Math.PI; g.add(sign);
      this.group.add(g); this.den = g;
      // the cage sits in front of the den
      const cg = new THREE.Group(), bar = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, metalness: 0.8, roughness: 0.3 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 20), bar); base.position.y = 0.1; cg.add(base);
      const top = base.clone(); top.position.y = 2.4; cg.add(top);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), bar); b.position.set(Math.cos(a) * 1.7, 1.25, Math.sin(a) * 1.7); cg.add(b); }
      const q = trailAt(DEN_AT + 3); cg.position.set(q.x, heightAt(q.x, q.z), q.z);
      this.group.add(cg); this.cage = cg;
      BABIES.forEach((b, i) => {
        const m = makeMonster(b.spec); m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(m.g);
        const a = (i / 3) * Math.PI * 2;
        this.babies.push({ m, pos: cg.position.clone().add(new THREE.Vector3(Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8)), yaw: a, free: false, ph: i * 2 });
      });
    }

    // ---- the secret cave off the trail, with a treasure chest ----
    {
      const p = trailAt(CAVE_AT), nx = Math.cos(p.dir), nz = -Math.sin(p.dir);
      const cx = p.x + nx * CAVE_SIDE, cz = p.z + nz * CAVE_SIDE, y = heightAt(cx, cz);
      const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = Math.atan2(-nx, -nz);
      const stone = new THREE.MeshStandardMaterial({ color: 0x7d778f, roughness: 0.95 });
      for (let k = 0; k < 11; k++) { const a = (k / 10) * Math.PI, b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (k % 3) * 0.35, 0), stone); b.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, -1.5); b.rotation.set(k, k * 2.3, 0); b.castShadow = true; g.add(b); }
      const hump = new THREE.Mesh(new THREE.SphereGeometry(5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), stone); hump.position.set(0, 0, -5); hump.scale.set(1.1, 1.1, 1.1); g.add(hump);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x15101f })); mouth.position.set(0, 0, -1.0); g.add(mouth);
      // bushes half hide it
      const leaf = new THREE.MeshStandardMaterial({ color: 0x3f8a45, roughness: 0.8 });
      for (const [bx, bz, s] of [[-3.6, 0.6, 1.3], [3.8, 0.4, 1.1], [-2.2, 1.6, 0.9]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), leaf); b.position.set(bx, s * 0.6, bz); b.castShadow = true; g.add(b); }
      const chest = new THREE.Group();
      const woodC = new THREE.MeshStandardMaterial({ color: 0xa0612b, roughness: 0.6 }), gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.8, roughness: 0.25, emissive: 0x553300 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.8), woodC); box.position.y = 0.35;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 12, 1, false, 0, Math.PI), woodC); lid.rotation.z = Math.PI / 2; lid.position.y = 0.7;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.84), gold); band.position.y = 0.55;
      chest.add(box, lid, band); chest.position.set(0, 0, -1.8); chest.userData.lid = lid;
      g.add(chest); this.chest = chest;
      this.group.add(g); this.cave = g;
      this.chestU = { p: new THREE.Vector3(), reach: 3.2, verb: () => 'Open the chest', name: 'secret cave', use: () => { void this.openChest(); } };
    }

    // ---- the silly jail on the plaza (empty until the end) ----
    {
      const g = new THREE.Group(); g.position.copy(JAIL_POS);
      const pink = new THREE.MeshStandardMaterial({ color: 0xff86bd, roughness: 0.5 }), yel = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.5 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.3, 24), pink); base.position.y = 0.15; g.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.6, 24), pink); roof.position.y = 4.4; g.add(roof);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), yel); ball.position.y = 5.3; g.add(ball);
      for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 6), k % 2 ? pink : yel); b.position.set(Math.cos(a) * 2.3, 1.95, Math.sin(a) * 2.3); g.add(b); { const f = Math.atan2(-JAIL_POS.z, -JAIL_POS.x), d = Math.atan2(Math.sin(a - f), Math.cos(a - f)); if (Math.abs(d) < 0.62) this.bars.push({ b, a, to: d < 0 ? -0.55 : 0.55 }); } }
      const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 96); x.fillStyle = '#c2255c'; x.font = '700 40px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SILLY JAIL', 192, 50);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); sign.scale.set(3, 0.75, 1); sign.position.y = 6.2; g.add(sign);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
      fuse(g, this.bars.map((q) => q.b)); g.visible = false;
      this.group.add(g); this.jail = g;
      this.jailU = { p: JAIL_POS.clone().add(new THREE.Vector3(0, 3.4, 0)), reach: 4.2, verb: () => 'Talk', name: VILLAIN, use: () => { say(pick(['Sorry for taking the babies! I just wanted friends.', 'This jail is so silly. Polka dots!', 'Will you play with me next time?', 'I promise to only use my fire breath for toasting marshmallows!']), GRUMBO); this.bossTalkT = 2.5; } };
    }
  }

  // ---------- saving ----------
  /** Load the playing kid's progress (call after the kid changes). */
  load() {
    const L = this.learner();
    this.st = { phase: 0, crew: 0, gates: 0, cave: false, ...(L?.p.mission ?? {}) };
    // a duel or a run interrupted mid-way starts that step again
    if (this.st.phase === PHASE.BOSS && this.bossRun != null) this.bossRun = null;
    this.mud.forEach((b) => { b.alive = false; b.m.visible = false; });
    this.gates.forEach((g, i) => { const open = i < this.st.gates; g.open = open ? 1 : 0; g.opening = false; g.door.rotation.y = open ? -1.6 : 0; g.col.setEnabled(!open); });
    this.bossS = this.st.phase >= PHASE.GATES ? (this.st.gates < 3 ? GATE_AT[this.st.gates] + 12 : DEN_AT) : MUD_TOP;
    this.bossRun = null;
    this.babies.forEach((b, i) => { b.free = this.st.phase >= PHASE.PICK; if (!b.free) { const a = (i / 3) * Math.PI * 2; b.pos.copy(this.cage.position).add(new THREE.Vector3(Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8)); } });
    this.cage.visible = this.st.phase < PHASE.PICK;
    this.jail.visible = this.st.phase >= PHASE.PARTY;
    this.place();
    this.setTv();
    this.objective(true);
  }
  private save() { const L = this.learner(); if (!L) return; L.p.mission = { ...this.st }; L.save(); this.tell(); }
  // ---------- one story for the whole family ----------
  family: Family<{ p: number; c: number; g: number }> | null = null; private lookT = 0;
  private tell() { const F = this.family, o = F?.get(), s = this.st; if (F && (!o || s.phase > o.p || s.phase === o.p && ((s.crew | o.c) !== o.c || s.gates > o.g))) F.put({ p: s.phase, c: s.crew | (o?.c ?? 0), g: Math.max(s.gates, o?.g ?? 0) }); }
  /** What the friend did counts for this child as well. The babies, the party and the coins are still their own. */
  private pull() {
    const o = this.family?.get(), s = this.st; if (!o || this.busy || this.duel.active || this.runOff || !this.learner() || s.phase >= PHASE.PICK) { this.tell(); return; } let ph = Math.min(o.p, PHASE.PICK); if (ph === PHASE.CREW && (s.crew | o.c) === 7) ph = PHASE.MUD; if (ph === PHASE.GATES && Math.max(s.gates, o.g) >= 3) ph = PHASE.BOSS; // (each did the last one of theirs)
    const crew = ph > PHASE.CREW ? 7 : s.crew | o.c, gates = ph > PHASE.GATES ? 3 : ph === PHASE.GATES ? Math.max(s.gates, o.g) : 0; if (ph < s.phase || ph === s.phase && crew === s.crew && gates === s.gates) { this.tell(); return; }
    const was = { ...s }, who = this.family!.who(); s.phase = ph; s.crew = crew; s.gates = gates; this.save(); this.mud.forEach((m) => { m.alive = false; m.m.visible = false; });
    this.gates.forEach((g, i) => { if (i < gates && !g.opening && g.open < 1) { g.opening = true; g.col.setEnabled(false); this.sp.burst(g.u.p.clone(), 40, [0xffc928, 0xffffff, 0xff9ecb], 4, 0.1, -2); } });
    if (ph >= PHASE.GATES && was.phase >= PHASE.MUD) this.bossRun = gates < 3 ? GATE_AT[gates] + 12 : DEN_AT; else { this.bossS = ph >= PHASE.GATES ? (gates < 3 ? GATE_AT[gates] + 12 : DEN_AT) : MUD_TOP; this.bossRun = null; }
    if (ph === PHASE.PICK) { this.cage.visible = false; this.babies.forEach((b) => { b.free = true; }); } this.place(); this.setTv(); this.objective(true);
    if (who && was.phase > PHASE.NEWS) this.ui.toast(`🙌 ${who} did it!`, 2.6); else if (who) this.ui.toast(`⛰️ ${who} is on the way to the mountains. Come along!`, 3.4);
  }
  /** the friend fights one of them: our child joins in */
  help(w: Walker, join: NonNullable<DuelOpts['join']>) { const i = this.crew.indexOf(w); if (w === this.boss) void this.bossDuel(join); else if (i >= 0) void this.crewDuel(i, join); }
  private setPhase(p: number) { this.st.phase = p; this.save(); this.objective(true); this.place(); this.setTv(); }

  /** another mission puts its own news on the town TV */
  tv(lines: [string, string, string]) { const m = this.tvScreen.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.map = screenTex(lines); m.needsUpdate = true; }
  private setTv() {
    const ph = this.st.phase;
    const lines: [string, string, string] = ph === PHASE.NEWS ? ['BREAKING NEWS', '😈🏔️', 'Baby monsters missing!'] : ph < PHASE.PICK ? ['LIVE', '🏔️🧒', 'A hero is on the trail!'] : ph < PHASE.DONE ? ['GOOD NEWS', '🎉🐣', 'The babies are safe!'] : ['MONSTER TV', '😂🎈', 'Party at the fountain!'];
    const m = this.tvScreen.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.map = screenTex(lines); m.needsUpdate = true;
  }

  /** Where everyone stands for this step. */
  private place() {
    const ph = this.st.phase;
    this.crew.forEach((w, i) => {
      const here = ph === PHASE.CREW && i >= 0 && !(this.st.crew & (1 << i));
      w.m.g.visible = here;
      const p = trailAt(CREW_AT[i]); w.pos.set(p.x, heightAt(p.x, p.z), p.z); w.yaw = p.dir + Math.PI;
      w.body.setNextKinematicTranslation(here ? { x: w.pos.x, y: w.pos.y + 0.35 * w.m.size + w.r, z: w.pos.z } : { x: 0, y: -500 - i * 5, z: 0 });
    });
    this.placeBoss();
  }
  /** Grumbo alone, for when one of the crew is still running off */
  private placeBoss() {
    const ph = this.st.phase, b = this.boss, onTrail = ph >= PHASE.MUD && ph <= PHASE.BOSS, jailed = ph >= PHASE.PARTY;
    b.m.g.visible = onTrail || jailed && !this.out;
    if (jailed) { b.pos.copy(JAIL_POS); b.pos.y = 0.3; b.yaw = Math.atan2(-JAIL_POS.x, -JAIL_POS.z); }
    else if (onTrail) { const p = trailAt(this.bossS); b.pos.set(p.x + Math.cos(p.dir) * this.bossSide, 0, p.z - Math.sin(p.dir) * this.bossSide); b.pos.y = heightAt(b.pos.x, b.pos.z); b.yaw = p.dir + Math.PI; }
    b.body.setNextKinematicTranslation(onTrail || jailed && !this.out ? { x: b.pos.x, y: b.pos.y + 0.35 * b.m.size + b.r, z: b.pos.z } : { x: 0, y: -520, z: 0 });
  }

  // ---------- what to do next ----------
  private goal(): { text: string; at: THREE.Vector3 | null; name: string; icon: string } | null {
    const ph = this.st.phase;
    const tp = (s: number) => { const p = trailAt(s); return new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z); };
    if (ph === PHASE.NEWS) return { text: 'Watch the news on the town TV', at: TV_POS.clone(), name: 'Town TV', icon: '📺' };
    if (ph === PHASE.CREW) {
      const left = CREW.map((_, i) => i).filter((i) => !(this.st.crew & (1 << i)));
      const n = 3 - left.length;
      return { text: `Get past ${VILLAIN}'s crew on the mountain trail <b>${n} / 3</b>`, at: tp(CREW_AT[left[0]] - 6), name: n === 0 ? 'Mountain trail' : `${CREW[left[0]].name} on the trail`, icon: '⛰️' };
    }
    if (ph === PHASE.MUD) return { text: `Dodge the mud balls! Get up to ${VILLAIN}`, at: tp(MUD_TOP), name: `${VILLAIN} on the trail`, icon: '🟤' };
    if (ph === PHASE.GATES) return { text: `Unlock the gates and chase ${VILLAIN} <b>${this.st.gates} / 3</b>`, at: tp(GATE_AT[Math.min(2, this.st.gates)] - 3), name: `Locked gate ${Math.min(3, this.st.gates + 1)}`, icon: '🔒' };
    if (ph === PHASE.BOSS) return { text: `Beat ${VILLAIN} at the den and free the babies!`, at: tp(DEN_AT - 4), name: `${VILLAIN}'s den`, icon: '🔥' };
    if (ph === PHASE.PICK) return { text: 'Free the babies!', at: tp(DEN_AT), name: `${VILLAIN}'s den`, icon: '🐣' };
    if (ph === PHASE.PARTY) return { text: 'Party at the fountain! Go back to the plaza', at: new THREE.Vector3(0, 0, 9), name: 'Party at the fountain', icon: '🎉' };
    return null;
  }
  private lastGoal = '';
  /** When the step changed: the new place on the map and the arrows there. */
  private objective(force = false) {
    const g = this.goal();
    if (g && this.learner() && (force || g.name !== this.lastGoal) && g.at) this.map.go({ name: g.name, icon: g.icon, p: g.at });
    this.lastGoal = g?.name ?? '';
  }
  /** lead the way again (a little adventure was in between) */ remind() { this.objective(true); }
  /** for the mission button: the news right here, or what to do now */
  quest(): Quest | null {
    const g = this.goal(); if (!g || !this.learner() || this.busy) return null;
    return this.st.phase === PHASE.NEWS ? { icon: g.icon, text: g.text, waits: true, go: () => { void this.news(); } } : { icon: g.icon, text: g.text, go: () => this.remind(), later: () => this.map.clear() };
  }

  /** Boo's ideas for the mission. */
  idea(): { text: string; how: string; at: (() => THREE.Vector3) | null } | null {
    const g = this.goal(); if (!g || !this.learner()) return null;
    if (this.st.phase === PHASE.NEWS) return { text: 'Something big is on the town TV! Let\'s watch!', how: 'Press N to hear it right here, or follow the arrows to the big TV.', at: () => TV_POS };
    if (this.st.phase === PHASE.CREW) return { text: 'The baby monsters need you! Take the sky train to the Mountains.', how: 'Follow the arrow, or press Tab and pick a place. On the trail, walk up to the crew and press E.', at: g.at ? () => g.at! : null };
    if (this.st.phase === PHASE.MUD) return { text: 'Watch out for mud balls! Dodge left and right!', how: 'Move sideways when a mud ball rolls at you, and keep going up.', at: g.at ? () => g.at! : null };
    if (this.st.phase === PHASE.GATES) return { text: 'A locked gate! Answer a question to open it.', how: 'Walk up to the gate and press E.', at: g.at ? () => g.at! : null };
    if (this.st.phase === PHASE.BOSS) return { text: `It's ${VILLAIN}! Time for the big duel!`, how: `Walk up to ${VILLAIN} and press E.`, at: g.at ? () => g.at! : null };
    if (this.st.phase === PHASE.PARTY) return { text: 'Everyone is waiting at the fountain for a party!', how: 'Follow the arrow back to the plaza. The sky train is the fastest way.', at: () => new THREE.Vector3(0, 0, 9) };
    return null;
  }

  // ---------- the action button ----------
  best(p: THREE.Vector3): { u: Usable; d: number; first?: boolean } | null {
    if (!this.learner() || this.busy || this.duel.active) return null;
    const ph = this.st.phase, flat = (q: THREE.Vector3) => Math.hypot(q.x - p.x, q.z - p.z);
    let best: { u: Usable; d: number; first?: boolean } | null = null;
    const consider = (u: Usable, d: number, first = false) => { if (d <= u.reach && (!best || d < best.d)) best = { u, d, first }; };
    if (Math.abs(p.x) < 60 && Math.abs(p.z) < 60) {
      if (ph === PHASE.NEWS) consider(this.tvU, flat(TV_POS), true);
      if (this.jail.visible && !this.out) consider(this.jailU, flat(JAIL_POS));
      return best;
    }
    if (p.x > -500) return null;
    if (ph === PHASE.CREW) this.crew.forEach((w, i) => {
      if (this.st.crew & (1 << i) || w.held) return;
      const d = flat(w.pos) - w.r;
      if (d <= this.crewU.reach && (!best || d < best.d)) {
        this.crewU.p.copy(w.pos).add(new THREE.Vector3(0, (w.m.top + 0.6) * w.m.g.scale.y, 0)); this.crewU.name = w.name;
        this.crewU.use = () => { void this.crewDuel(i); };
        best = { u: this.crewU, d, first: true };
      }
    });
    if (ph === PHASE.GATES) { const g = this.gates[this.st.gates]; if (g && !g.opening) consider(g.u, flat(g.u.p), true); }
    if (ph === PHASE.BOSS && this.bossRun == null && !this.boss.held) { this.bossU.p.copy(this.boss.pos).add(new THREE.Vector3(0, (this.boss.m.top + 0.6) * this.boss.m.g.scale.y, 0)); consider(this.bossU, flat(this.boss.pos) - this.boss.r, true); }
    if (!this.st.cave && ph >= PHASE.MUD) { const c = this.chest.getWorldPosition(new THREE.Vector3()); this.chestU.p.copy(c).add(new THREE.Vector3(0, 1.6, 0)); consider(this.chestU, flat(c)); }
    return best;
  }

  // ---------- the steps ----------
  private async news() {
    if (this.busy) return; this.busy = true;
    const kid = this.learner()?.p.name ?? 'friend';
    const text = `This is Monster News! ${VILLAIN} the grumpy monster has taken the baby monsters up the mountain trail to his den! ${VILLAIN}'s crew is guarding the way. We need a hero! ${kid}, can you help?`;
    await this.ui.story('📺', `<span class="news">MONSTER NEWS</span><p style="font-size:26px;font-weight:600;line-height:1.35">${text}</p>`, [{ text: 'I\'ll help! 🦸' }], text);
    stopVoice();
    this.busy = false;
    this.setPhase(PHASE.CREW);
    this.ui.toast('⛰️ Follow the arrow to the mountain trail!', 4);
  }

  private async crewDuel(i: number, join?: DuelOpts['join']) {
    if (this.busy || this.duel.active) return;
    this.busy = true;
    const c = CREW[i], w = this.crew[i];
    if (!join) say(pick(c.line), monsterVoice(w.m.seed, w.m.size));
    const done = await this.duel.start(w, 'duel', { join, rights: 3, maxQ: 4, noInvite: true, attacks: [c.attack], coins: 3, icon: '😤', windup: c.line, winText: ['😵', 'gives up and runs home!'], winLine: pick(['Okay okay, you can pass!', 'Too strong! I\'m going home!', 'Mommy!']) });
    w.m.g.visible = true;
    if (!done) { this.busy = false; this.place(); return; }
    // some of the crew would rather be friends
    const joined = await this.friends?.beaten(c.name, w.pos.clone()) ?? false;
    this.busy = false;
    // it runs off down the hill, then is gone
    const from = w.pos.clone(), away = new THREE.Vector3(Math.cos(trailAt(CREW_AT[i]).dir), 0, -Math.sin(trailAt(CREW_AT[i]).dir)).multiplyScalar(i % 2 ? 1 : -1);
    if (!joined) this.runOff = { w, from, dir: away, t: 0 };
    this.st.crew |= 1 << i;
    this.save(); if (joined) this.place();
    const n = [0, 1, 2].filter((k) => this.st.crew & (1 << k)).length;
    if (n >= 3) {
      this.ui.toast(`🎉 The crew is gone! Keep going up the trail!`, 3.5);
      this.st.phase = PHASE.MUD; this.save(); this.objective(true); this.setTv();
      this.bossS = MUD_TOP; this.bossSide = 0; this.placeBoss();
    } else { this.ui.toast(`${c.name} ran away! ${3 - n} more to go.`, 3); this.objective(true); }
  }
  private runOff: { w: Walker; from: THREE.Vector3; dir: THREE.Vector3; t: number } | null = null;

  private async gateQuiz(g: Gate) {
    const L = this.learner(); if (!L || this.busy) return;
    this.busy = true;
    const reading = L.track === 'reading';
    let quit = false;
    this.ui.startDuel('Gate lock', '🔒');
    this.ui.onQuit = () => { quit = true; this.ui.hideCard(); this.ui.endDuel(); resolveQuit(); };
    let resolveQuit = () => {};
    const quitP = new Promise<null>((r) => { resolveQuit = () => r(null); });
    L.startGame();
    let note = 'One right answer opens the lock!';
    try {
      while (!quit) {
        const a = L.next(); this.cur = a;
        if (a.isNew) { const r = await Promise.race([this.ui.example(a, reading), quitP]); if (r === null && quit) break; }
        const ans = await Promise.race([this.ui.ask(a, reading, note), quitP]);
        if (!ans) break;
        const res = L.answer(a, ans.right, ans.helped, ans.ms, ans.think);
        if (res.levelUp) this.ui.toast('⭐ New level! ⭐');
        if (ans.right) {
          this.ui.right('Click! The lock pops open!');
          L.addCoins(1); this.onCoins();
          await new Promise((r) => setTimeout(r, 900));
          break;
        }
        this.ui.hideCard();
        const s = Promise.race([this.ui.splat(a, ans.given, reading, 'mud', VILLAIN), quitP]);
        say(pick(['Ha ha! Try again!', 'Nope! My lock is tricky!']), GRUMBO);
        await s;
        note = 'Try another one!';
      }
    } finally {
      if (!quit) { this.ui.hideCard(); this.ui.endDuel(); }
      this.busy = false; this.cur = null;
    }
    if (quit) return;
    this.openGate(g);
  }
  /** The gate swings open and Grumbo runs to the next one. */
  private openGate(g: Gate) {
    g.opening = true; g.col.setEnabled(false);
    this.sp.burst(g.u.p.clone(), 40, [0xffc928, 0xffffff, 0xff9ecb], 4, 0.1, -2);
    this.st.gates++; this.save();
    const last = this.st.gates >= 3;
    say(last ? 'No! My den! Okay, fine... duel me if you dare!' : pick(['You will never catch me!', 'Grr! Another gate!', 'Nyah nyah!']), GRUMBO);
    this.bossRun = last ? DEN_AT : GATE_AT[this.st.gates] + 12;
    if (last) { this.st.phase = PHASE.BOSS; this.save(); this.setTv(); }
    this.objective(true);
  }

  private async bossDuel(join?: DuelOpts['join']) {
    if (this.busy || this.duel.active) return;
    this.busy = true;
    if (!join) say(`So you made it to my den! Let's see how you handle my fire breath!`, GRUMBO);
    const go = join ? 0 : await this.ui.story('🔥', `<p style="font-size:30px;font-weight:700">${VILLAIN}'s big fire-breath duel!</p><p style="font-size:22px">A long one, with a bit of everything you've practised. Win it to free the baby monsters!</p>`, [{ text: 'Let\'s go! 💪' }, { text: 'Not yet' }]);
    if (go !== 0) { this.busy = false; return; }
    const done = await this.duel.start(this.boss, 'duel', { join, rights: 10, maxQ: 12, mixed: true, noInvite: true, attacks: ['fire'], coins: 20, icon: '🔥', windup: ['Here comes my fire breath!', 'Hot hot hot!', 'Whoosh!'], winText: ['🎉', 'is all giggled out! The babies are free!'], winLine: 'Okay, okay, you win! I only wanted friends to play with.' });
    this.busy = false;
    if (!done) { this.place(); return; }
    this.setPhase(PHASE.PICK);
    await this.freeBabies();
  }

  private async freeBabies() {
    this.busy = true;
    // the cage pops open in sparkles and the babies hop out
    this.sp.burst(this.cage.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 80, undefined, 5, 0.12, -2);
    for (let k = 0; k < 3; k++) this.sp.firework(this.cage.position.clone().add(new THREE.Vector3((k - 1) * 3, 7 + k, 0)));
    this.cage.visible = false;
    this.babies.forEach((b) => { b.free = true; });
    await new Promise((r) => setTimeout(r, 1400));
    const i = await this.ui.story('🐣', `<p style="font-size:30px;font-weight:700">The babies are free!</p><p style="font-size:22px">One of them wants to come home with you as your second pet. Who will it be?</p>`,
      BABIES.map((b) => ({ text: `${b.name}<small style="display:block;font-size:15px;opacity:.8">${b.blurb}</small>`, face: b.face, color: b.color })), 'The babies are free! One of them wants to come home with you. Who will it be?');
    const L = this.learner();
    if (L) { L.p.pet2 = { name: BABIES[i].name, i }; L.save(); }
    this.onPet2(i);
    this.ui.toast(`💖 ${BABIES[i].name} is your new pet! The other babies are heading home.`, 4);
    this.busy = false;
    this.setPhase(PHASE.PARTY);
  }

  private async openChest() {
    if (this.st.cave || this.busy) return;
    this.busy = true;
    const lid = this.chest.userData.lid as THREE.Mesh, at = this.chest.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1, 0));
    lid.rotation.x = -1.2;
    this.sp.burst(at, 60, [0xffc928, 0xffe14d, 0xffffff], 4, 0.1, -3);
    const L = this.learner();
    if (L) { L.addCoins(10); if (!L.p.owned.includes('crown')) L.p.owned.push('crown'); L.save(); this.onCoins(); }
    await this.ui.story('👑', `<p style="font-size:30px;font-weight:700">You found the secret cave!</p><p style="font-size:22px">Inside the chest: 🪙 10 coins and a shiny crown! Wear it from the shop.</p>`, [{ text: 'Yay! 🎉' }], 'You found the secret cave! Ten coins and a shiny crown!');
    this.st.cave = true; this.save();
    this.busy = false;
  }

  /** The map says the kid arrived somewhere. */
  arrived(name: string) {
    if (this.st.phase === PHASE.PARTY && name === 'Party at the fountain') void this.party();
  }
  private async party() {
    if (this.busy) return;
    this.busy = true;
    this.partyT = 14;
    const L = this.learner();
    if (L) { L.addCoins(10); this.onCoins(); }
    this.ui.toast('🎉 PARTY! The baby monsters are home! 🎉', 5);
    say('Hooray! The baby monsters are home! Thank you, hero!', monsterVoice(7, 1));
    await new Promise((r) => setTimeout(r, 3500));
    await this.ui.story('🏆', `<p style="font-size:32px;font-weight:700">Mission complete!</p><p style="font-size:22px">You rescued the baby monsters. ${VILLAIN} is in the silly jail, saying sorry. 🪙 +10 for the party!</p>`, [{ text: 'Woo hoo! 🎉' }], 'Mission complete! You rescued the baby monsters!');
    this.busy = false;
    this.setPhase(PHASE.DONE);
  }

  // ---------- every frame ----------
  /** dancing at the party (crowd.ts reads it) */
  get partying() { return this.partyT > 0; }

  update(dt: number, kid: THREE.Vector3, busy: boolean) {
    this.t += dt;
    const ph = this.st.phase, near = (q: THREE.Vector3, r: number) => Math.hypot(q.x - kid.x, q.z - kid.z) < r;
    // the TV flickers a little while there is news
    if (ph === PHASE.NEWS) (this.tvScreen.material as THREE.MeshBasicMaterial).color.setScalar(0.85 + 0.15 * Math.abs(Math.sin(this.t * 3)));
    if (busy) return;
    if ((this.lookT -= dt) <= 0) { this.lookT = 0.5; this.pull(); } if (this.st.phase === PHASE.PICK && !this.busy && this.player.grounded && near(this.cage.position, 14)) { void this.freeBabies(); return; } // (also for a child who comes later)
    const tk = trailNear(kid.x, kid.z), onTrail = kid.x < -520 && tk.d < 30;

    // the crew stand guard and shout when the child comes near
    this.crewTalkT -= dt;
    this.crew.forEach((w, i) => {
      if (!w.m.g.visible || this.duel.w === w) return;
      if (this.runOff?.w === w) return;
      const d = Math.hypot(w.pos.x - kid.x, w.pos.z - kid.z);
      if (d < 12) w.yaw = Math.atan2(kid.x - w.pos.x, kid.z - w.pos.z);
      if (d < 9 && this.crewTalkT <= 0) { this.crewTalkT = 6; say(pick(CREW[i].line), monsterVoice(w.m.seed, w.m.size)); }
      w.m.g.position.copy(w.pos); w.m.g.rotation.set(0, w.yaw, 0);
      poseMonster(w.m, this.t + i * 3, { emo: d < 12 ? 'angry' : 'smug', hop: d < 6 ? Math.abs(Math.sin(this.t * 6)) * 0.12 : 0, waveR: d < 12 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0, lookAt: d < 15 ? [kid.x, kid.y + 1.3, kid.z] : undefined });
    });
    if (this.runOff) {
      const r = this.runOff; r.t += dt;
      r.w.pos.copy(r.from).addScaledVector(r.dir, r.t * 9); r.w.pos.y = heightAt(r.w.pos.x, r.w.pos.z);
      r.w.yaw = Math.atan2(r.dir.x, r.dir.z);
      r.w.m.g.position.copy(r.w.pos); r.w.m.g.rotation.set(0, r.w.yaw, 0);
      poseMonster(r.w.m, this.t, { emo: 'wow', step: r.t * 16, hop: Math.abs(Math.sin(r.t * 16)) * 0.2 });
      if (r.t > 2.2) { r.w.m.g.visible = false; this.fx.dust(r.w.pos, 0.8); this.runOff = null; this.place(); }
    }

    // Grumbo on the trail
    const b = this.boss;
    if (ph === PHASE.MUD || ph === PHASE.GATES || ph === PHASE.BOSS) {
      if (!b.m.g.visible) this.placeBoss(); // without him on the trail the mission could never end
      let step = 0;
      if (this.bossRun != null) {
        const dir = Math.sign(this.bossRun - this.bossS); this.bossS += dir * Math.min(Math.abs(this.bossRun - this.bossS), 10 * dt); step = 1;
        if (Math.abs(this.bossRun - this.bossS) < 0.05) this.bossRun = null;
      }
      const p = trailAt(this.bossS);
      b.pos.set(p.x, 0, p.z); b.pos.y = heightAt(p.x, p.z);
      b.yaw = this.bossRun != null ? p.dir : Math.atan2(kid.x - b.pos.x, kid.z - b.pos.z);
      b.m.g.position.copy(b.pos); b.m.g.rotation.set(0, b.yaw, 0);
      b.body.setNextKinematicTranslation({ x: b.pos.x, y: b.pos.y + 0.35 * b.m.size + b.r, z: b.pos.z });
      poseMonster(b.m, this.t, { emo: ph === PHASE.BOSS ? 'brave' : 'smug', step: step ? this.t * 12 : 0, hop: step ? Math.abs(Math.sin(this.t * 12)) * 0.2 : 0, waveR: ph === PHASE.MUD ? Math.max(0, Math.sin(this.t * 4)) : 0, lookAt: step ? undefined : [kid.x, kid.y + 1.3, kid.z] });
      this.bossTalkT -= dt;
      if (this.bossTalkT <= 0 && near(b.pos, 30) && this.bossRun == null) {
        this.bossTalkT = 7;
        say(pick(ph === PHASE.MUD ? ['Mud balls! Ha ha ha!', 'You can\'t get past my mud!', 'Squelchy squelch!'] : ph === PHASE.GATES ? ['My gates are locked tight!', 'Nyah nyah, can\'t catch me!'] : ['Come and duel me if you dare!', 'My fire breath is super tickly!']), GRUMBO);
      }
    }

    // the mud toss: balls roll down the trail at the child; a hit knocks the child back a bit
    if (ph === PHASE.MUD && onTrail && tk.s > MUD_FROM - 25) {
      this.mudT -= dt;
      if (tk.s > MUD_FROM && this.mudT <= 0) {
        // Bonkers catches half the mud balls; told no, he helps Grumbo throw more
        this.mudT = (1.1 + Math.random() * 0.5) * (this.friends?.isFriend('Bonkers') ? 2 : this.friends?.turnedAway('Bonkers') ? 0.75 : 1);
        let ball = this.mud.find((m) => !m.alive);
        if (!ball) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshStandardMaterial({ color: 0x6e4424, roughness: 0.95 })); m.castShadow = true; this.group.add(m); ball = { m, s: 0, side: 0, sp: 0, alive: false }; this.mud.push(ball); }
        // aim near the child's side of the trail so there is something to dodge
        const p = trailAt(tk.s), off = (kid.x - p.x) * Math.cos(p.dir) - (kid.z - p.z) * Math.sin(p.dir);
        ball.alive = true; ball.m.visible = true; ball.s = this.bossS - 1.5; ball.side = Math.max(-4, Math.min(4, off + (Math.random() - 0.5) * 2.5)); ball.sp = 8 + Math.random() * 3;
      }
      if (tk.s >= MUD_TOP - 6) {
        // made it to the top
        this.mud.forEach((m) => { m.alive = false; m.m.visible = false; });
        say('Grr! Fine! But you\'ll never get through my gates!', GRUMBO);
        this.ui.toast('💪 You dodged the mud! Now chase Grumbo!', 3);
        this.st.phase = PHASE.GATES; this.st.gates = 0; this.save(); this.setTv();
        this.bossRun = GATE_AT[0] + 12; this.objective(true);
      }
    }
    this.hitT -= dt;
    for (const m of this.mud) {
      if (!m.alive) continue;
      m.s -= m.sp * dt;
      const p = trailAt(m.s), x = p.x + Math.cos(p.dir) * m.side, z = p.z - Math.sin(p.dir) * m.side;
      m.m.position.set(x, heightAt(x, z) + 0.75, z);
      m.m.rotation.x -= m.sp * dt / 0.75 * Math.cos(p.dir); m.m.rotation.z += m.sp * dt / 0.75 * Math.sin(p.dir);
      if (m.s < MUD_FROM - 30) { m.alive = false; m.m.visible = false; continue; }
      if (this.hitT <= 0 && Math.hypot(x - kid.x, z - kid.z) < 1.25 && Math.abs(m.m.position.y - (kid.y + 0.7)) < 1.6) {
        this.hitT = 1.2; m.alive = false; m.m.visible = false;
        const back = trailAt(tk.s - 3);
        this.player.knock((back.x - kid.x) * 2.5, (back.z - kid.z) * 2.5);
        this.player.act = { emo: 'wow', cream: 1 };
        setTimeout(() => { if (this.player.act?.cream) this.player.act = null; }, 1500);
        this.sp.burst(m.m.position.clone(), 30, [0x6e4424, 0x9c6b3e, 0x5e3a1c], 3.5, 0.12, -6);
        this.cam.kick(0.1, 0.3);
        this.ui.toast(pick(['Splodge! Muddy! Dodge left and right!', 'Squelch! Keep going!', 'Mud face! Ha ha! Try again!']), 2);
      }
    }

    // Grizzle knows the secret knock for the last gate
    if (ph === PHASE.GATES && this.st.gates === 2 && !this.knocked && this.friends?.isFriend('Grizzle') && !this.busy && near(this.gates[2].u.p, 9)) {
      this.knocked = true; say('Knock knock... knock! There! The secret knock!', monsterVoice(this.crew[2].m.seed, this.crew[2].m.size)); this.ui.toast('Grizzle: Knock knock... knock! The secret knock!', 3.5);
      this.openGate(this.gates[2]);
    }
    // gates swing open
    for (const g of this.gates) if (g.opening && g.open < 1) { g.open = Math.min(1, g.open + dt * 1.2); g.door.rotation.y = -1.6 * (1 - Math.pow(1 - g.open, 3)); }

    // the babies: wobbling in the cage, then hopping around; at the party they dance on the plaza
    this.babies.forEach((bb, i) => {
      const chosen = this.learner()?.p.pet2?.i === i;
      bb.m.g.visible = !(chosen && ph >= PHASE.PARTY);
      if (ph >= PHASE.PARTY) {
        // the others went home to the plaza
        const a = this.t * 0.6 + i * 2.1, c = new THREE.Vector3(Math.cos(a) * 3.2 + 6, 0, Math.sin(a) * 3.2 + 9);
        bb.pos.lerp(c, Math.min(1, dt * 3)); bb.pos.y = 0; bb.yaw = a + Math.PI / 2;
      } else if (bb.free) {
        bb.yaw += dt * 2;
      }
      bb.m.g.position.copy(bb.pos); bb.m.g.rotation.set(0, bb.yaw, 0); bb.m.g.scale.setScalar(bb.m.size * 0.7);
      poseMonster(bb.m, this.t + bb.ph, { emo: bb.free || ph >= PHASE.PARTY ? 'laugh' : 'sad', hop: Math.abs(Math.sin(this.t * (bb.free ? 7 : 3) + bb.ph)) * (bb.free ? 0.35 : 0.08), cheer: bb.free ? 1 : 0, waveR: bb.free ? 0 : Math.max(0, Math.sin(this.t * 2 + bb.ph)) });
    });

    // Grumbo in the silly jail
    if (ph >= PHASE.PARTY) {
      b.m.g.position.copy(b.pos); b.m.g.rotation.set(0, b.yaw + Math.sin(this.t * 0.8) * 0.4, 0);
      this.bossTalkT -= dt;
      poseMonster(b.m, this.t, { emo: this.bossTalkT > 0 ? 'happy' : 'sad', hop: Math.abs(Math.sin(this.t * 2)) * 0.06, talk: this.bossTalkT > 0 ? Math.abs(Math.sin(this.t * 14)) * 0.8 : 0, waveR: Math.max(0, Math.sin(this.t * 1.3)) * 0.8 });
    }

    // the party
    if (this.partyT > 0) {
      this.partyT -= dt;
      if (Math.random() < dt * 2.2) this.sp.firework(new THREE.Vector3((Math.random() - 0.5) * 30, 10 + Math.random() * 8, (Math.random() - 0.5) * 30));
    }

    // a hint toward the secret cave when close by
    this.hintT -= dt;
    if (!this.st.cave && ph >= PHASE.MUD && this.hintT <= 0) {
      const c = this.chest.getWorldPosition(new THREE.Vector3());
      if (near(c, 26) && !near(c, 6)) { this.hintT = 25; this.ui.toast('✨ Psst... is that a secret cave behind the bushes?', 3); }
      if (near(c, 40) && Math.random() < dt * 4) this.sp.burst(c.clone().add(new THREE.Vector3(0, 1.2, 0)), 3, [0xffe14d, 0xffffff], 1, 0.08, 0.5);
    }
    this.objective();
  }
}
