// Games with street monsters. Every game asks questions from the learning engine;
// the world freezes around the two players while the child answers. Nobody loses.
//  - Pie duel: the monster winds up a pie; right = the child's pie hits it, wrong = the child gets it.
//  - Race: right = the child dashes ahead; wrong = the monster dashes. First to the flag.
//  - Balloon pop: three answer balloons; right = it pops in confetti, wrong = a water balloon splash.
//  - Magic spell: the monster is a wizard; right = your pet's zap turns it tiny, giant, a pancake...;
//    wrong = it zaps you tiny for a moment.
// Monsters talk in their own voices, and right answers sometimes bring a magical surprise.
// Quit (Esc, the pad's Start) ends a game at any time and keeps the coins won so far.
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
import type { Sparkles } from '../fx/sparkles';
import { say, isSpeaking, monsterVoice, PET_VOICE, stopVoice, type VoiceStyle } from '../audio/voice';
import type { SplatKind } from '../ui/learnUi';
import { sfx } from '../audio/sfx';

export type GameKind = 'duel' | 'race' | 'balloon' | 'spell';
export const GAME_VERB: Record<GameKind, string> = { duel: 'Pie duel', race: 'Race', balloon: 'Balloon pop', spell: 'Magic spell' };
const QUIT = Symbol('quit'), WON = Symbol('won');
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
type Attack = 'pie' | 'water' | 'sneeze' | 'goo' | 'mud' | 'fire';
/** Mission duels change the rules: how many right answers win, the most questions, mixed practice, their own attacks and words. */
export interface DuelOpts {
  rights?: number; maxQ?: number; mixed?: boolean; noInvite?: boolean;
  attacks?: Attack[]; coins?: number; icon?: string;
  winText?: [string, string]; winLine?: string; windup?: string[];
  /** the friend plays this already: right answers so far of theirs, and where they stand */ join?: { rights: number; x: number; z: number };
}
/** The friend in the same game (net/street.ts tells what they do). Right answers of both add up. */
export interface Partner { name: string; rights: number; asked: number; /** where the friend's child is now */ at: () => THREE.Vector3 }
/** right answers that win: alone, and for two (5 and 8; both have to give at least `EACH`) */
const forTwo = (n: number) => Math.ceil(n * 1.6), EACH = 2, ENOUGH = 8, /** seconds without an answer: that child does nothing */ IDLE = 35;
type Spell = 'tiny' | 'giant' | 'spin' | 'float' | 'flip' | 'pancake';
type Surprise = 'gold' | 'rainbow' | 'fireworks' | 'candy' | 'backflip';
const LINES = {
  invite: { duel: ['Pie duel? Pie duel!', 'Want to throw some pies?'], race: ['Race you to the flag!', 'Bet you can\'t catch me!'], balloon: ['Let\'s pop some balloons!', 'Balloons! Pop pop pop!'], spell: ['I know magic! Want to see?', 'Abracadabra! Let\'s do spells!'] },
  windup: { pie: ['Here comes a pie!', 'Ready? Catch!', 'Hee hee, get ready!'], water: ['Water balloon time!', 'Splishy splashy!'], sneeze: ['Ah... ah... ahhh...', 'My nose is tickly...'], goo: ['I made slime!', 'Gloopy goo, coming for you!'], mud: ['Mud ball! Squelch!', 'I love mud!'], fire: ['Here comes my fire breath!', 'Hot hot hot! Ready?'] } as Record<Attack, string[]>,
  hit: ['Hee hee! That tickles!', 'Oh no, cream in my eyes!', 'Yum, banana cream!', 'You got me!', 'Ooh, my nose!', 'So sticky!'],
  miss: { pie: ['Splat! Got you!', 'Pie face!'], water: ['Splish splash!', 'Now you\'re all wet!'], sneeze: ['Ah-CHOO! Oops, sorry!', 'Bless me!'], goo: ['Gloop! Slime time!', 'Gooey!'], mud: ['Splodge! Muddy!', 'Mud pie face!'], fire: ['Whoosh! Just a tickly flame!', 'Toasty! Ha ha!'] } as Record<Attack, string[]>,
  raceKid: ['Whoa, you\'re fast!', 'Hey, wait for me!', 'Zoom! Look at you go!'],
  raceMon: ['Zoom zoom!', 'Catch me if you can!', 'Wheee!'],
  pop: ['Pop!', 'Hooray!', 'Kaboom!', 'Pop goes the balloon!'],
  splash: ['Splish splash!', 'Oops, that one had water!'],
  wand: ['Hocus pocus...', 'Magic time...', 'Watch my wand...'],
  spell: { tiny: 'Hey! I\'m teeny tiny!', giant: 'Whoa! I\'m huge!', spin: 'Wheee! I\'m so dizzy!', float: 'Help! I\'m floating!', flip: 'Woah! A backflip!', pancake: 'I\'m a pancake!' } as Record<Spell, string>,
  zapKid: ['Zap! Now you\'re tiny!', 'Abracadabra, shrinky dink!'],
  win: { duel: ['I can\'t stop giggling!', 'You win! Hee hee!'], race: ['You win the race!', 'You\'re so fast!'], balloon: ['All popped! Yay!', 'You popped them all!'], spell: ['You\'re a real wizard!', 'Best magic ever!'] },
};
const TEAM = { join: (n: string) => [`${n} helps! Now I play against two!`, `Oh no, ${n} too! Hee hee!`], hit: (n: string) => `🙌 ${n} got one!` };
const WIN_R = 5, MAX_Q = 6, WIN_COINS = 5;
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

function makeBlob(color: number, r = 0.2) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, clearcoat: 0.8, transparent: true, opacity: 0.9 }));
  m.castShadow = true;
  return m;
}
function makeWizardHat() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = '#5b3cc4'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#ffe14d'; x.font = '700 30px system-ui'; for (let i = 0; i < 9; i++) x.fillText('★', (i * 47) % 128, 20 + ((i * 31) % 110));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 24), m); cone.position.y = 0.45; cone.rotation.z = 0.15;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 28), m);
  g.add(cone, brim);
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  return g;
}
function makeWand() {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.6 }));
  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe14d).multiplyScalar(2) }));
  tip.position.y = 0.4; g.add(stick, tip);
  return g;
}

export class Duel {
  active = false;
  kind: GameKind = 'duel';
  /** the question on screen (tests read it) */
  cur: Asked | null = null;
  w: Walker | null = null;
  /** the surprises shown this game (tests read it) */
  surprises: Surprise[] = [];
  private playing = false;
  /** the friend who plays along */ partner: Partner | null = null; private rights = 0; private asked = 0;
  /** tells the friend: a game began or goes on, our child answered, it is over */ onTell: (what: 'on' | 'answer' | 'off', right?: boolean) => void = () => {};
  /** where the monster stood when the game began (a race runs away from there) */ get spot() { return this.kind === 'race' ? this.raceStart : this.w!.pos; } get on() { return this.playing; }
  get score() { return { rights: this.rights, asked: this.asked }; }
  private get need() { const n = this.o.rights ?? WIN_R; return this.partner ? forTwo(n) : n; }
  private get sum() { return this.rights + (this.partner?.rights ?? 0); }
  /** when this child and the friend answered last (`t`): who does nothing for so long is not waited for any more */ private mineAt = 0; private theirsAt = 0;
  /** enough right answers, and both gave some of them (who was asked eight times, or went away from the computer, has done their part) */
  private get won() { const q = this.partner, done = (r: number, n: number, at: number) => r >= EACH || n >= ENOUGH || this.t - at > IDLE; return this.sum >= this.need && (!q || done(this.rights, this.asked, this.mineAt) && done(q.rights, q.asked, this.theirsAt)); }
  /** they won while a card is still open: it goes away */ private cut() { if (!this.asking || !this.cardFail || this.quitting || !this.won || this.asking === 'read' && this.t - this.mineAt < IDLE) return; stopVoice(); this.cardFail(); this.cardFail = null; }
  /** The friend joined, answered, or left (null). */
  mate(p: Partner | null, right = false) {
    if (!p && this.playing && this.partner && this.sum >= this.need && this.t - this.mineAt > IDLE * 0.7) this.mineAt = -1e9; // (this child does nothing, and the friend has just won for both)
    if (!p && this.playing && this.partner && this.won) return; // they won together and the friend is out first
    const was = this.partner; if (p && (!was || p.asked !== was.asked)) this.theirsAt = this.t; if (!this.playing || this.quitting) { this.partner = p; return; } this.partner = p; const w = this.w;
    if (p && !was) { this.ui.toast(`🙌 ${p.name} plays with you!`, 2.6); if (!isSpeaking()) say(pick(TEAM.join(p.name)), this.voice); }
    if (p && right && w) { // the friend's pie comes flying, too
      this.ui.toast(TEAM.hit(p.name), 1.6); const from = p.at().add(new THREE.Vector3(0, 1.3, 0)), to = this.monFace(w), done = () => { if (!this.playing) return; this.sp?.burst(to, 18, [0xfffaf0, 0xffe14d, 0xff9ecb], 3, 0.08, -4); sfx('splat', { at: to, vol: 0.7 }); };
      if (this.kind === 'duel') this.throwPie(() => from, () => to, 1).then(done, () => {}); else done();
    }
    this.ui.meter(this.sum / this.need); this.cut();
  }
  /** a question is on the screen: it goes away when the friend gave the last right answer. A card to read (a lesson, what went wrong) only when this child does nothing. */ private asking: 'question' | 'read' | null = null;
  private quitting = false;
  private anims: { t: number; dur: number; fn: (u: number) => void; done: () => void; fail: (e: unknown) => void }[] = [];
  private t = 0;
  private mPose = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0, step: 0, talk: 0, spin: 0, scale: 1, lift: 0, flip: 0, squash: 0, tilt: 0, cheer: 0 };
  private extras: THREE.Object3D[] = [];      // pies, balloons, the flag
  private held: THREE.Object3D | null = null; // what the monster is about to throw
  private attack: Attack = 'pie';
  private hat: THREE.Object3D | null = null;
  private wand: THREE.Object3D | null = null;
  private balloons: THREE.Group[] = [];
  private raceDir = new THREE.Vector3();
  private raceStart = new THREE.Vector3();
  private side = new THREE.Vector3();
  private petJump: { from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private voice: VoiceStyle = {};
  private reading = false;

  constructor(private scene: THREE.Scene, private player: Player, private ui: LearnUi, private cam: FollowCam, private fx: Particles, private learner: () => Learner, private onCoins: () => void, private pet: () => Pet | null = () => null, private sp: Sparkles | null = null) {}

  /** Wait for a while (with something happening each frame). Throws QUIT if the child quits. */
  private anim(dur: number, fn: (u: number) => void = () => {}) {
    if (this.quitting) return Promise.reject(QUIT);
    return new Promise<void>((done, fail) => this.anims.push({ t: 0, dur, fn, done, fail }));
  }
  /** Wait for the child on a card. Throws QUIT if the child quits instead. */
  private card<T>(p: Promise<T>): Promise<T> {
    if (this.quitting) return Promise.reject(QUIT);
    return new Promise<T>((res, rej) => {
      p.then((v) => (this.quitting ? rej(QUIT) : res(v)));
      this.cardFail = () => rej(this.quitting ? QUIT : WON);
    });
  }
  private cardFail: (() => void) | null = null;
  private add<T extends THREE.Object3D>(o: T) { this.scene.add(o); this.extras.push(o); return o; }
  private drop(o: THREE.Object3D | null) { if (!o) return; o.parent?.remove(o); this.extras = this.extras.filter((x) => x !== o); }

  /** The monster says something in its own voice (mouth moving). The reading track waits for it, so the question's voice doesn't cut it off. */
  private async talk(text: string, wait = this.reading) {
    const p = say(text, this.voice);
    if (!wait) return;
    const t = this.anim(5); t.catch(() => {});
    await Promise.race([p, t]);
  }
  /** The pet acts out the sentence the child just read. */
  private async petMove(move: NonNullable<import('./skills').Question['move']>) {
    const pet = this.pet(); if (!pet) return;
    const yaw0 = pet.yaw;
    pet.pose = { emo: 'laugh', cheer: 1 };
    try {
      await this.anim(1.4, (u) => {
        const k = Math.sin(u * Math.PI);
        if (move === 'hop' || move === 'jump') pet.pose.hop = Math.abs(Math.sin(u * Math.PI * (move === 'hop' ? 3 : 1))) * (move === 'hop' ? 0.5 : 1.2);
        if (move === 'spin') pet.yaw = yaw0 + u * Math.PI * 4;
        if (move === 'run' || move === 'dance') { pet.pose.step = u * 30; pet.pose.hop = Math.abs(Math.sin(u * 30)) * 0.2; pet.yaw = yaw0 + (move === 'dance' ? Math.sin(u * 12) * 0.6 : 0); }
        if (move === 'dig') { pet.pose.lean = 0.6 * k; pet.pose.step = u * 40; }
      });
    } finally { pet.yaw = yaw0; pet.pose = {}; }
  }
  private petSay(text: string) { if (this.pet()) say(text, PET_VOICE); }

  private kidHead() { const p = this.player.position; return new THREE.Vector3(p.x, p.y + 1.35, p.z); }
  private monFace(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.eyeY - 0.1) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(0.45 * m.size)); }
  private monTop(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.top + 0.35) * m.g.scale.y, w.pos.z).add(new THREE.Vector3(Math.sin(w.yaw + 0.9), 0, Math.cos(w.yaw + 0.9)).multiplyScalar(0.35 * m.size)); }
  private monHead(w: Walker) { const m = w.m; return new THREE.Vector3(w.pos.x, w.pos.y + (m.top + 0.2) * m.size * this.mPose.scale + this.mPose.lift, w.pos.z); }

  private face() {
    const w = this.w!, p = this.player.position;
    this.player.facing = Math.atan2(w.pos.x - p.x, w.pos.z - p.z);
    w.yaw = Math.atan2(p.x - w.pos.x, p.z - w.pos.z);
  }
  private async walkKid(x: number, z: number, speed: number) {
    this.player.walkTo(x, z, speed);
    try { for (let i = 0; i < 40 && this.player.script; i++) await this.anim(0.1); } finally { this.player.script = null; }
  }

  private async throwThing(thing: THREE.Object3D, from: () => THREE.Vector3, to: () => THREE.Vector3, dur = 0.55, arc = 0.9) {
    const o = this.add(thing); sfx('swish', { at: from() });
    const a = from(), b = to();
    try {
      await this.anim(dur, (u) => {
        o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * arc;
        o.rotation.set(-u * 1.2, Math.atan2(b.x - a.x, b.z - a.z), 0);
      });
    } finally { this.drop(o); }
  }
  private throwPie(from: () => THREE.Vector3, to: () => THREE.Vector3, size: number, dur = 0.55) { return this.throwThing(makePie(size), from, to, dur); }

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
      const out = this.o.join ? 3.3 : 2.0; await this.walkKid(w.pos.x + this.side.x * out, w.pos.z + this.side.z * out, 3);
      this.player.facing = Math.atan2(fwd.x, fwd.z); w.yaw = this.player.facing;
      const flag = this.add(makeFlag());
      flag.position.copy(w.pos).addScaledVector(fwd, RACE_LEN).addScaledVector(this.side, -0.8);
      flag.rotation.y = Math.atan2(fwd.x, fwd.z) + Math.PI / 2;
      this.cam.snap(this.mid(), this.camYaw() + Math.PI);
      return;
    }
    // stand where the camera gets a clear look at both of you (stalls and lamp posts get in the way)
    const gap = (this.kind === 'balloon' ? 3.4 : this.kind === 'spell' ? 3.2 : 2.8) + w.r, base = Math.atan2(p.x - w.pos.x, p.z - w.pos.z);
    let best = base, bestScore = -1;
    for (let k = 0; k < 8; k++) {
      const a = base + (k * Math.PI) / 4, kx = w.pos.x + Math.sin(a) * gap, kz = w.pos.z + Math.cos(a) * gap;
      const f = Math.atan2(w.pos.x - kx, w.pos.z - kz), cy = f + 1.2 + Math.PI, cp = 0.36;
      const head = new THREE.Vector3((kx + w.pos.x) / 2, 1.4, (kz + w.pos.z) / 2);
      const camHit = this.cam.probe?.(head, new THREE.Vector3(Math.sin(cy) * Math.cos(cp), Math.sin(cp), Math.cos(cy) * Math.cos(cp)), 7) ?? null;
      const kidHit = this.cam.probe?.(new THREE.Vector3(w.pos.x, 0.6, w.pos.z).addScaledVector(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), w.r + 0.3), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), gap - w.r) ?? null;
      const j = this.o.join, close = j ? Math.hypot(kx - j.x, kz - j.z) : 9; // beside the friend, not inside, and not on the other side of the monster
      const score = (camHit ?? 8) + (kidHit == null ? 4 : 0) - k * 0.01 - (close < 1.5 ? 20 : j ? close * 2 : 0);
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

  /** Quit the game now (Quit button, Esc, the pad's Start). Coins won so far are kept. */
  quit() {
    if (!this.playing || this.quitting) return;
    this.quitting = true;
    stopVoice();
    this.cardFail?.(); this.cardFail = null;
    for (const a of this.anims.splice(0)) a.fail(QUIT);
  }

  private o: DuelOpts = {};
  /** Play a game with w. Resolves true when the game was played to the end, false if declined or quit. */
  async start(w: Walker, kind: GameKind, opts: DuelOpts = {}): Promise<boolean> {
    if (this.active) return false;
    this.active = true; this.w = w; this.kind = kind; w.duel = true; this.quitting = false; this.playing = false; this.o = opts;
    let finished = false;
    this.surprises = [];
    this.voice = monsterVoice(w.m.seed, w.m.size);
    this.mPose = { emo: 'happy', cream: 0, lean: 0, hop: 0, waveR: 0.6, step: 0, talk: 0, spin: 0, scale: 1, lift: 0, flip: 0, squash: 0, tilt: 0, cheer: 0 };
    const L = this.learner(); this.reading = L.track === 'reading';
    this.earned = 0; this.rights = this.asked = 0; if (!opts.join) this.partner = null;
    try {
      await this.setup(w);
      this.mPose.waveR = 0;
      const inv = kind === 'duel' ? ['🥧', 'wants a pie duel!'] : kind === 'race' ? ['🏁', 'wants to race you!'] : kind === 'spell' ? ['🪄', 'wants to do Magic spells!'] : ['🎈', 'wants to play Balloon pop!'];
      if (kind === 'spell') this.dressWizard(w);
      if (!opts.noInvite) {
        say(pick(LINES.invite[kind]), this.voice);
        const yes = await this.ui.invite(w.name, inv[0], inv[1]);
        if (!yes) { stopVoice(); this.stop(); return false; }
      }
      this.playing = true; this.mineAt = this.theirsAt = this.t; this.onTell('on');
      this.ui.onQuit = () => this.quit();
      L.startGame();
      await this.petOut();
      this.ui.startDuel(w.name, opts.icon ?? (kind === 'race' ? '🏁' : kind === 'balloon' ? '🎈' : kind === 'spell' ? '🪄' : '😆'));
      await this.play(w, L);
      finished = true;
      // the end: nobody loses
      this.drop(this.held); this.held = null;
      this.ui.hideCard();
      if (kind === 'race') await this.dash(true, RACE_LEN + 1.5);
      const won = this.earned + (opts.coins ?? WIN_COINS);
      L.addCoins(won); this.earned = 0;
      if (L.petAfterGame()) { const big = L.p.pet!.stage === 'big'; this.pet()?.grow(L.p.pet!.stage); if (!big) this.ui.toast(`⭐ ${this.pet()?.name} grew up! ⭐`, 3); } // (big enough to ride: main.ts celebrates that after the game)
      const pt = this.pet(); if (pt) pt.mood = L.petMood;
      this.onCoins();
      this.mPose.emo = 'laugh';
      this.player.act = { emo: 'laugh', cheer: 1 };
      this.fx.dust(this.kidHead().add(new THREE.Vector3(0, 0.8, 0)), 1, 0xffd23f);
      this.celebrate();
      say(opts.winLine ?? pick(LINES.win[kind]), this.voice);
      const winText = opts.winText ? opts.winText : kind === 'race' ? ['🏆', 'You win the race!'] : kind === 'balloon' ? ['🎉', 'All popped!'] : kind === 'spell' ? ['🧙', 'says you are a real wizard!'] : ['😂', "can't stop giggling!"];
      const done = this.ui.win(kind === 'duel' || kind === 'spell' ? w.name : '', won, winText[1], winText[0]);
      let stop = false; done.then(() => { stop = true; });
      let n = 0;
      while (!stop) {
        if (n++ % 3 === 0) this.sp?.firework(this.mid().add(new THREE.Vector3((Math.random() - 0.5) * 4, 4 + Math.random() * 2, (Math.random() - 0.5) * 4)));
        await this.anim(0.6, (u) => { this.mPose.lean = -0.6 * Math.sin(u * Math.PI); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.2; this.player.act!.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.25; });
      }
    } catch (e) {
      if (e !== QUIT) throw e;
      // quit: keep what was won so far
      const got = this.earned; this.earned = 0;
      if (got > 0) { L.addCoins(got); this.onCoins(); }
      this.ui.toast(got > 0 ? `See you next time! You keep 🪙 ${got}` : 'See you next time!', 2.4);
    }
    this.stop();
    return finished;
  }
  /** coins won this game and not paid yet (paid at the end, or on quitting) */
  private earned = 0;

  /** The rounds. Coins won go into `earned`. Throws QUIT. */
  private async play(w: Walker, L: Learner) {
    const kind = this.kind, reading = this.reading;
    let superMove = L.petBonus;
    let streak = 0, note = '', kidAt = 0, monAt = 0;
    const MAX_QUESTIONS = this.o.maxQ ?? MAX_Q; this.ui.meter(this.sum / this.need);
    while (!this.won && (this.partner || this.asked < MAX_QUESTIONS)) {
      // the monster gets ready
      if (kind === 'duel') await this.windup(w);
      else if (kind === 'race') {
        this.mPose.emo = 'brave';
        this.player.act = { emo: 'brave' };
        await this.anim(0.4, (u) => { this.mPose.lean = 0.2 * u; });
      } else if (kind === 'spell') {
        this.mPose.emo = 'smug';
        this.talk(pick(LINES.wand), false);
        await this.anim(0.8, (u) => { this.mPose.waveR = Math.sin(u * Math.PI); if (Math.random() < 0.4) this.sp?.burst(this.wandTip(), 3, [0xb98cff, 0xffe14d], 1, 0.07, 0); });
        this.mPose.waveR = 0.3;
      }
      let a = L.next({ mixed: this.o.mixed }); this.cur = a;
      if (a.isNew) { this.asking = 'read'; try { await this.card(this.ui.example(a, reading)); } catch (e) { if (e === WON) break; throw e; } finally { this.asking = null; } }
      if (kind === 'balloon') {
        a = { ...a, q: asChoices(a.q) }; this.cur = a;
        await this.showBalloons(a);
      }
      this.asking = 'question'; let ans: Awaited<ReturnType<LearnUi['ask']>>; try { ans = await this.card(this.ui.ask(a, reading, note, kind === 'balloon')); } catch (e) { if (e === WON) break; throw e; } finally { this.asking = null; }
      note = '';
      this.asked++; this.mineAt = this.t;
      const res = L.answer(a, ans.right, ans.helped, ans.ms, ans.think);
      if (ans.right) {
        this.rights++; streak++;
        this.earned += streak >= 3 ? 2 : 1;
        // care before the game: the pet's first move is a super move worth two
        const sup = superMove; if (sup) { if (!this.partner) this.rights = Math.min(this.need, this.rights + 1); superMove = false; this.petSay('Super move!'); }
        this.onTell('answer', true);
        this.ui.right(sup ? `Super move from ${this.pet()?.name ?? 'your pet'}!` : streak >= 3 ? `Yes! ${streak} in a row!` : 'Yes!');
        // reading: the word is blended back slowly; a sentence becomes the pet's move
        if (reading && a.q.praise) say(a.q.praise);
        if (a.q.move) await this.petMove(a.q.move);
        this.player.act = { emo: 'laugh', cheer: 1 };
        if (kind === 'duel') await this.hitMonster(w, sup ? 3 : streak);
        if (kind === 'race') { kidAt = this.won ? RACE_LEN + 1.5 : Math.max(kidAt, Math.min(RACE_LEN - 1, (this.sum / this.need) * RACE_LEN)); this.talk(pick(LINES.raceKid), false); await this.dash(true, kidAt); }
        if (kind === 'balloon') await this.popBalloon(a, ans.given, true);
        if (kind === 'spell') await this.castSpell(w, sup);
        this.ui.meter(this.sum / this.need);
        // a magical surprise now and then (at least one each game)
        const owed = this.surprises.length === 0 && this.sum >= this.need - 1;
        if (!this.won && (owed || Math.random() < 0.3)) this.earned += await this.surprise();
      } else {
        streak = 0; this.onTell('answer', false);
        this.ui.hideCard();
        let how: SplatKind = 'pie';
        if (kind === 'duel') { how = this.attack; await this.hitKid(w); }
        if (kind === 'race') { how = 'race'; monAt = Math.min(RACE_LEN - 1.5, monAt + 2.5); this.talk(pick(LINES.raceMon), false); await this.dash(false, monAt); }
        if (kind === 'balloon') { how = 'water'; await this.popBalloon(a, ans.given, false); }
        if (kind === 'spell') { how = 'zap'; await this.zapKid(w); }
        this.asking = 'read'; try { await this.card(this.ui.splat(a, ans.given, reading, how, w.name)); } catch (e) { if (e === WON) break; throw e; } finally { this.asking = null; }
        this.player.act = { emo: 'happy', cream: 0 };
        if (kind === 'spell') await this.anim(0.4, (u) => { this.player.act!.scale = 0.5 + 0.5 * u; });
        this.player.act = { emo: 'happy', cream: 0 };
      }
      this.clearBalloons();
      Object.assign(this.mPose, { cream: 0, emo: 'happy', lean: 0, hop: 0, spin: 0, scale: 1, lift: 0, flip: 0, squash: 0, tilt: 0, talk: 0 });
      if (res.levelUp) this.ui.toast('⭐ New level! ⭐');
      if (res.slowDown) note = 'Take your time!';
    }
  }

  // ---------- pie duel ----------
  /** The monster gets something ready to throw: a pie, a water balloon, a slime ball, or a big sneeze. */
  private async windup(w: Walker) {
    this.attack = pick<Attack>(this.o.attacks ?? ['pie', 'pie', 'water', 'sneeze', 'goo']);
    this.held = this.attack === 'pie' ? this.add(makePie(1.5)) : this.attack === 'water' ? this.add(makeBlob(0x5ab8ff, 0.24)) : this.attack === 'goo' ? this.add(makeBlob(0x7be04a, 0.22)) : this.attack === 'mud' ? this.add(makeBlob(0x7a4a24, 0.24)) : null;
    this.mPose.emo = this.attack === 'sneeze' || this.attack === 'fire' ? 'wow' : 'smug';
    this.talk(this.o.windup && Math.random() < 0.5 ? pick(this.o.windup) : pick(LINES.windup[this.attack]));
    await this.anim(0.7, (u) => {
      if (this.attack === 'fire') { this.mPose.lean = -0.35 * u; if (Math.random() < 0.3) this.sp?.burst(this.monFace(w), 2, [0xffb02e, 0xff5a1f], 0.6, 0.06, 1); }
      else if (this.attack === 'sneeze') { this.mPose.lean = -0.3 * u; this.mPose.tilt = Math.sin(u * 9) * 0.05; }
      else { this.mPose.waveR = u; this.mPose.lean = -0.15 * u; }
    });
  }
  private async hitMonster(w: Walker, streak: number) {
    const pet = this.pet();
    if (pet) {
      // the pet's move: it hops up and throws the pie
      pet.pose = { emo: 'brave', waveR: 1 };
      await this.anim(0.3, (u) => { pet.pose.hop = Math.sin(u * Math.PI) * 0.4; });
      pet.pose = { emo: 'laugh', cheer: 1 };
      const pf = () => pet.pos.clone().add(new THREE.Vector3(Math.sin(pet.yaw) * 0.3, pet.m.top * pet.m.g.scale.y + 0.2, Math.cos(pet.yaw) * 0.3));
      this.player.act = { emo: 'happy', cheer: 0.6 };
      await this.throwPie(pf, () => this.monFace(w), streak >= 3 ? 1.6 : 1.1);
    } else {
      this.player.act = { emo: 'happy', throwArm: -2.6 };
      await this.anim(0.25, (u) => { this.player.act!.throwArm = -1.2 - u * 1.6; });
      this.player.act.throwArm = -1.1;
      await this.throwPie(() => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.4, 0.3, Math.cos(this.player.facing) * 0.4)), () => this.monFace(w), streak >= 3 ? 1.6 : 1.1);
    }
    this.player.act = { emo: 'laugh', cheer: 1 };
    this.drop(this.held); this.held = null;
    this.cam.kick(0.12);
    const face = this.monFace(w); sfx('splat', { at: face });
    this.sp?.burst(face, 26, [0xfffaf0, 0xffffff, 0xffe9a8], 3.5, 0.08, -4);
    this.sp?.dizzy(this.monHead(w), 1.5);
    const toot = Math.random() < 0.5;
    this.talk(toot ? pick(['Oops! The pie made me toot!', 'Pfffft! Hee hee!', 'Excuse me! Toot!']) : pick(LINES.hit), false);
    Object.assign(this.mPose, { emo: 'laugh', cream: 1, waveR: 0, lean: 0, tilt: 0 });
    if (toot) { sfx('toot', { at: w.pos, wait: 0.35 }); const back = new THREE.Vector3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)).multiplyScalar(0.55 * w.m.size); const at = w.pos.clone().add(back).add(new THREE.Vector3(0, 0.45 * w.m.size, 0)); this.fx.dust(at, 1, 0x9be15d); this.fx.dust(at, 0.7, 0xd4f5a0); }
    // knocked into a wobbly spin, then a giggle
    const spins = streak >= 3 ? 2 : 1;
    await this.anim(0.6, (u) => { this.mPose.spin = (1 - Math.pow(1 - u, 2)) * Math.PI * 2 * spins; this.mPose.squash = Math.sin(u * Math.PI) * 0.15; });
    this.mPose.spin = 0;
    await this.anim(0.8, (u) => { this.mPose.lean = -0.55 * Math.sin(u * Math.PI); this.mPose.tilt = Math.sin(u * 20) * 0.12 * (1 - u); this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.15; this.player.act!.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.2; });
  }
  private async hitKid(w: Walker) {
    const to = () => this.kidHead().add(new THREE.Vector3(Math.sin(this.player.facing) * 0.3, 0.05, Math.cos(this.player.facing) * 0.3));
    this.talk(pick(LINES.miss[this.attack]), false);
    if (this.attack === 'fire') {
      // a big silly whoosh of warm sparkly flame (it only tickles)
      await this.anim(0.15, (u) => { this.mPose.lean = -0.35 + u * 0.8; });
      const from = this.monFace(w), dir = to().sub(from);
      await this.anim(0.6, (u) => { for (let k = 0; k < 2; k++) this.sp?.burst(from.clone().addScaledVector(dir, Math.min(1, u * 1.3) * Math.random()), 6, [0xffe14d, 0xffb02e, 0xff5a1f, 0xff2d2d], 1.8, 0.11, 2); });
      this.sp?.burst(to(), 30, [0xffe14d, 0xffb02e, 0xff5a1f], 3, 0.1, 1);
      this.fx.dust(to(), 0.6, 0x555555);
    } else if (this.attack === 'sneeze') {
      // AH-CHOO: a spray of sparkly droplets across to the child
      await this.anim(0.18, (u) => { this.mPose.lean = -0.3 + u * 0.75; this.mPose.squash = u * 0.2; });
      const from = this.monFace(w), dir = to().sub(from);
      for (let k = 0; k < 3; k++) this.sp?.burst(from.clone().addScaledVector(dir, 0.15 + k * 0.1), 12, [0xd8f7ff, 0xffffff, 0xb6f0a0], 2, 0.07, -3);
      await this.anim(0.3, (u) => { if (Math.random() < 0.7) this.sp?.burst(from.clone().addScaledVector(dir, u), 4, [0xd8f7ff, 0xffffff], 1.2, 0.07, -3); });
      this.fx.splash(to(), to().y - 0.3, 0.7);
    } else {
      const from = this.held ? this.held.position.clone() : this.monTop(w);
      const thing = this.attack === 'pie' ? makePie(1.1) : this.attack === 'water' ? makeBlob(0x5ab8ff, 0.24) : this.attack === 'mud' ? makeBlob(0x7a4a24, 0.24) : makeBlob(0x7be04a, 0.22);
      this.drop(this.held); this.held = null;
      this.mPose.waveR = 0;
      await this.throwThing(thing, () => from, to, 0.45);
      if (this.attack === 'water') this.fx.splash(to(), to().y - 0.3, 0.8);
      if (this.attack === 'goo' || this.attack === 'pie') sfx('splat'); if (this.attack === 'mud') sfx('mud');
      if (this.attack === 'goo') this.sp?.burst(to(), 20, [0x7be04a, 0xb6f78a], 2.5, 0.09, -5);
      if (this.attack === 'mud') this.sp?.burst(to(), 22, [0x7a4a24, 0x9c6b3e, 0x5e3a1c], 2.5, 0.1, -6);
    }
    this.cam.kick(0.1);
    this.player.act = { emo: 'wow', cream: this.attack === 'pie' ? 1 : 0 };
    Object.assign(this.mPose, { emo: 'laugh', lean: 0, squash: 0 });
    await this.anim(0.4, (u) => { this.player.act!.spin = Math.sin(u * Math.PI * 2) * 0.4; });
    this.player.act.spin = 0;
  }

  // ---------- race ----------
  /** The child (or the monster) dashes up the sidewalk to `at` metres from the start. */
  private async dash(kid: boolean, at: number) {
    const w = this.w!, to = this.raceStart.clone().addScaledVector(this.raceDir, at);
    if (kid) {
      this.player.act = { emo: 'happy' };
      this.trail = true;
      try { await this.walkKid(to.x + this.side.x * 2.0, to.z + this.side.z * 2.0, 8.5); } finally { this.trail = false; }
      this.player.facing = Math.atan2(this.raceDir.x, this.raceDir.z);
      this.mPose.emo = 'wow';
      this.fx.dust(this.player.position, 0.4);
      this.player.act = { emo: 'laugh', cheer: 1 };
    } else {
      const from = w.pos.clone();
      this.mPose.emo = 'smug';
      this.player.act = { emo: 'wow' };
      await this.anim(0.7, (u) => { w.pos.lerpVectors(from, to, u); this.mPose.step = u * 14; this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 4)) * 0.2; });
      this.mPose.step = 0; this.mPose.hop = 0;
      this.fx.dust(w.pos, 0.4);
    }
  }
  private trail = false;

  // ---------- balloon pop ----------
  private async showBalloons(a: Asked) {
    const w = this.w!, p = this.player.position;
    // in a row between the two, first one nearest the child (the camera films from the side, child on the left)
    this.balloons = a.q.choices!.map((c, i) => {
      const b = this.add(makeBalloon(BALLOON_HEX[i % 3], c.pic ?? (c.label.length > 9 ? 'ABC'[i] : c.label)));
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
      this.player.act = { emo: 'laugh', cheer: 1 };
      this.fx.dust(b.position, 0.9, BALLOON_HEX[i % 3]); sfx('pop', { at: b.position });
      this.sp?.burst(b.position, 36, [BALLOON_HEX[i % 3], 0xffe14d, 0xffffff], 4, 0.1, -3);
      this.cam.kick(0.05, 0.2);
      this.drop(b);
      this.mPose.emo = 'laugh';
      this.talk(pick(LINES.pop), false);
      const jump = this.petJump; this.petJump = null;
      try {
        await this.anim(0.9, (u) => { this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.15; this.player.act!.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.2; if (jump && pet) { const k = Math.min(1, u * 2); pet.pos.lerpVectors(jump.from, jump.to, k); pet.pos.y = jump.to.y + (jump.from.y - jump.to.y) * (1 - k * k); } });
      } finally { if (pet) { pet.pose = {}; if (jump) pet.pos.copy(jump.to); } }
    } else {
      // the wrong balloon was full of water: it flies at the child and bursts
      const from = b.position.clone(), to = this.kidHead();
      this.talk(pick(LINES.splash), false);
      await this.anim(0.4, (u) => { b.position.lerpVectors(from, to, u); });
      this.fx.splash(to, to.y - 0.3, 0.8);
      this.cam.kick(0.08);
      this.drop(b);
      this.player.act = { emo: 'wow' };
      this.mPose.emo = 'laugh';
    }
  }
  private clearBalloons() { this.balloons.forEach((b) => this.drop(b)); this.balloons = []; }

  // ---------- magic spell ----------
  private dressWizard(w: Walker) {
    const hat = makeWizardHat(); hat.position.y = w.m.top - 0.05;
    w.m.inner.add(hat); this.hat = hat;
    const wand = makeWand(); this.wand = this.add(wand);
  }
  private wandTip() { return this.wand ? this.wand.localToWorld(new THREE.Vector3(0, 0.42, 0)) : this.monTop(this.w!); }
  private async castSpell(w: Walker, big: boolean) {
    const pet = this.pet();
    // the pet (or the child) zaps the monster with a sparkle beam
    const from = pet ? pet.pos.clone().add(new THREE.Vector3(0, pet.m.top * pet.m.g.scale.y * 0.7, 0)) : this.kidHead().add(new THREE.Vector3(0, 0.3, 0));
    if (pet) pet.pose = { emo: 'brave', waveR: 1, waveL: 1 };
    else this.player.act = { emo: 'brave', throwArm: -1.6 };
    const target = this.monFace(w);
    for (let k = 0; k < 3; k++) { this.sp?.zap(from, target, big ? 0xffe14d : 0xb98cff); await this.anim(0.12); }
    if (pet) pet.pose = { emo: 'laugh', cheer: 1 };
    this.player.act = { emo: 'laugh', cheer: 1 };
    this.sp?.burst(target, 40, [0xb98cff, 0xffe14d, 0xffffff, 0x7fd8ff], 3, 0.1, -1);
    this.cam.kick(0.08);
    const spell = pick<Spell>(['tiny', 'giant', 'spin', 'float', 'flip', 'pancake']);
    this.mPose.emo = 'wow';
    this.talk(LINES.spell[spell], false);
    const mp = this.mPose;
    const shape = (u: number) => {
      // u 0..1: in, hold, back out
      const e = u < 0.2 ? u / 0.2 : u > 0.8 ? (1 - u) / 0.2 : 1, s = e * e * (3 - 2 * e);
      if (spell === 'tiny') mp.scale = 1 - 0.65 * s;
      if (spell === 'giant') mp.scale = 1 + 0.7 * s;
      if (spell === 'spin') { mp.spin = u * Math.PI * 8; mp.lift = s * 0.3; }
      if (spell === 'float') { mp.lift = s * (1.6 + Math.sin(u * 12) * 0.15); mp.tilt = Math.sin(u * 7) * 0.2 * s; }
      if (spell === 'flip') { mp.lift = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 1.8; mp.flip = Math.min(1, u * 1.6) * Math.PI * 2; }
      if (spell === 'pancake') { mp.squash = 0.75 * s; }
      mp.hop = 0;
    };
    try {
      await this.anim(2.4, (u) => { shape(u); if (Math.random() < 0.25) this.sp?.burst(this.monHead(w), 2, [0xb98cff, 0xffe14d], 0.8, 0.06, 0); });
    } finally { Object.assign(mp, { scale: 1, spin: 0, lift: 0, flip: 0, squash: 0, tilt: 0 }); if (pet) pet.pose = {}; }
    this.sp?.burst(this.monHead(w), 24, [0xffffff, 0xb98cff], 2, 0.08, 0);
    mp.emo = 'laugh';
    await this.anim(0.5, (u) => { mp.lean = -0.4 * Math.sin(u * Math.PI); });
  }
  private async zapKid(w: Walker) {
    this.mPose.emo = 'smug';
    await this.anim(0.4, (u) => { this.mPose.waveR = u; });
    this.talk(pick(LINES.zapKid), false);
    const from = this.wandTip(), to = this.kidHead();
    for (let k = 0; k < 3; k++) { this.sp?.zap(from, to, 0x9b5cff); await this.anim(0.1); }
    this.sp?.burst(to, 30, [0x9b5cff, 0xffffff, 0xffe14d], 2.5, 0.09, -1);
    this.cam.kick(0.1);
    this.player.act = { emo: 'wow', scale: 1 };
    await this.anim(0.35, (u) => { this.player.act!.scale = 1 - 0.5 * u; this.player.act!.spin = u * Math.PI * 2; });
    this.player.act.spin = 0;
    this.mPose.emo = 'laugh'; this.mPose.waveR = 0;
  }

  // ---------- magical surprises ----------
  /** A random surprise after a right answer. Returns extra coins. */
  private async surprise(): Promise<number> {
    const pet = this.pet();
    const all: Surprise[] = ['gold', 'rainbow', 'fireworks', 'candy', ...(pet ? ['backflip' as Surprise] : [])];
    const left = all.filter((s) => !this.surprises.includes(s));
    const s = pick(left.length ? left : all);
    this.surprises.push(s);
    const mid = this.mid(), w = this.w!;
    if (s === 'gold') {
      this.ui.toast('🌟 Golden surprise! +3 coins 🌟', 2.4);
      const at = this.kidHead().add(new THREE.Vector3(0, 1.2, 0));
      for (let k = 0; k < 4; k++) { this.sp?.burst(at, 30, [0xffd23f, 0xffe98a, 0xffffff], 3, 0.11, -2); await this.anim(0.15); }
      this.player.act = { emo: 'love', cheer: 1 };
      await this.anim(0.6, (u) => { this.player.act!.hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.25; });
      return 3;
    }
    if (s === 'rainbow') {
      this.ui.toast('🌈 A rainbow! 🌈', 2.4);
      // across the view, so it arches over both of them
      const cy = this.camYaw() + Math.PI; // the way from the pair to the camera
      this.sp?.rainbow(mid.clone().add(new THREE.Vector3(-Math.sin(cy) * 5, -0.2, -Math.cos(cy) * 5)), cy, 9);
      this.mPose.emo = 'love'; this.player.act = { emo: 'love', cheer: 1 };
      await this.anim(1.4);
      return 0;
    }
    if (s === 'fireworks') {
      this.ui.toast('🎆 Fireworks! 🎆', 2.2);
      for (let k = 0; k < 4; k++) { this.sp?.firework(mid.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, 4.5 + Math.random() * 2, (Math.random() - 0.5) * 5))); await this.anim(0.35); }
      this.mPose.emo = 'wow'; await this.anim(0.4);
      return 0;
    }
    if (s === 'candy') {
      this.ui.toast('🍬 Candy rain! 🍬', 2.2);
      this.sp?.rain(mid, 140, 4);
      this.mPose.emo = 'laugh'; this.player.act = { emo: 'laugh', cheer: 1 };
      await this.anim(1.4, (u) => { this.mPose.hop = Math.abs(Math.sin(u * Math.PI * 4)) * 0.15; });
      return 0;
    }
    // the pet does a backflip with a trail of sparkles
    if (!pet) return 0;
    this.ui.toast(`✨ ${pet.name} did a backflip! ✨`, 2.2);
    this.petSay('Ta-da!');
    const base = pet.pos.clone();
    pet.pose = { emo: 'laugh', cheer: 1 };
    try {
      await this.anim(0.8, (u) => { pet.pos.y = base.y + Math.sin(u * Math.PI) * 1.4; pet.m.g.rotation.x = -u * Math.PI * 2; if (Math.random() < 0.6) this.sp?.burst(pet.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 3, [0xffe14d, 0xff9ecb, 0x7fd8ff], 0.8, 0.07, 0); });
    } finally { pet.m.g.rotation.x = 0; pet.pos.copy(base); pet.pose = {}; }
    this.sp?.burst(base.clone().add(new THREE.Vector3(0, 0.3, 0)), 24, undefined, 2.5, 0.09, -2);
    void w;
    return 0;
  }
  private celebrate() {
    const mid = this.mid();
    for (let k = 0; k < 3; k++) this.sp?.firework(mid.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, 4 + k, (Math.random() - 0.5) * 5)));
    this.sp?.burst(this.kidHead().add(new THREE.Vector3(0, 0.6, 0)), 40, undefined, 3, 0.1, -2);
  }

  private petReady = false;
  /** The pet hops out of the backpack (or walks up) to stand beside the child. */
  private async petOut() {
    const pet = this.pet(); this.petReady = false; if (!pet) return;
    const p = this.player.position, f = this.player.facing;
    // beside the child, on the camera's side so it is seen
    const cy = this.camYaw() + Math.PI, cam = new THREE.Vector3(Math.sin(cy), 0, Math.cos(cy));
    const side = new THREE.Vector3(Math.cos(f), 0, -Math.sin(f)); if (side.dot(cam) < 0) side.multiplyScalar(-1);
    const to = p.clone().addScaledVector(side, pet.stage === 'big' ? 1.45 : 1.0).add(new THREE.Vector3(Math.sin(f) * 0.6, 0, Math.cos(f) * 0.6));
    if (this.kind === 'race') to.copy(p).addScaledVector(this.raceDir, -1.1).addScaledVector(this.side, 0.5);
    const from = pet.m.g.position.clone(), s0 = pet.m.g.scale.x, s1 = Math.max(0.45, pet.size);
    pet.mode = 'free'; pet.pose = { cheer: 1, emo: 'happy' };
    try {
      await this.anim(0.5, (u) => { pet.pos.lerpVectors(from, to, u); pet.pos.y += Math.sin(u * Math.PI) * 0.9; pet.setScale(s0 + (s1 - s0) * u); pet.yaw = f; });
    } finally { pet.pos.copy(to); pet.setScale(s1); }
    pet.pose = {};
    this.sp?.burst(to.clone().add(new THREE.Vector3(0, 0.4, 0)), 14, [0xffe14d, 0xffffff], 1.5, 0.07, -1);
    this.petReady = true;
  }

  stop() {
    if (this.playing) this.onTell('off'); this.partner = null; this.asking = null;
    this.petReady = false; this.playing = false; this.quitting = false; this.trail = false;
    this.anims = []; this.cardFail = null;
    this.ui.endDuel();
    for (const o of [...this.extras]) this.drop(o);
    this.held = null; this.balloons = []; this.wand = null;
    if (this.hat) { this.hat.parent?.remove(this.hat); this.hat = null; }
    this.player.act = null;
    this.player.script = null;
    const pet = this.pet();
    if (pet) { pet.pose = {}; pet.m.g.rotation.x = 0; pet.mode = pet.stage === 'baby' ? 'pack' : 'follow'; }
    if (this.w) {
      const w = this.w;
      w.m.g.scale.setScalar(w.m.size); w.m.g.rotation.x = 0;
      // a racing monster carries on along its sidewalk from where it stopped
      if (w.line) { const L = w.line, dx = L.x1 - L.x0, dz = L.z1 - L.z0, len = Math.hypot(dx, dz); L.s = Math.max(0, Math.min(len, ((w.pos.x - L.x0) * dx + (w.pos.z - L.z0) * dz) / len)); }
      w.duel = false; w.bump = 0;
    }
    this.w = null; this.active = false; this.cur = null;
  }

  /** Every frame while active: animations, the monster's pose, the camera. */
  tick(dt: number) {
    if (!this.active || !this.w) return;
    this.t += dt; this.cut();
    for (const a of [...this.anims]) {
      a.t += dt; a.fn(Math.min(1, a.t / a.dur));
      if (a.t >= a.dur) { const i = this.anims.indexOf(a); if (i >= 0) this.anims.splice(i, 1); a.done(); }
    }
    if (!this.w) return;
    const w = this.w, h = this.kidHead(), mp = this.mPose;
    // the monster's mouth moves while it talks
    mp.talk = isSpeaking() && this.playing ? Math.abs(Math.sin(this.t * 14)) * 0.8 : 0;
    w.m.g.position.copy(w.pos); w.m.g.position.y += mp.lift;
    w.m.g.rotation.set(-mp.flip, w.yaw + mp.spin, 0, 'YXZ');
    w.m.g.scale.setScalar(w.m.size * mp.scale);
    w.body.setNextKinematicTranslation({ x: w.pos.x, y: w.pos.y + 0.35 * w.m.size + w.r, z: w.pos.z });
    poseMonster(w.m, this.t + 100, { emo: mp.emo, cream: mp.cream, lean: mp.lean, hop: mp.hop, waveR: mp.waveR, step: mp.step, talk: mp.talk, squash: mp.squash, tilt: mp.tilt, cheer: mp.cheer, lookAt: this.kind === 'race' ? undefined : [h.x, h.y, h.z] });
    if (this.held) {
      this.held.position.copy(this.monTop(w)); this.held.position.y += Math.sin(this.t * 6) * 0.05; this.held.rotation.z = Math.sin(this.t * 4) * 0.2;
      if (this.attack !== 'pie') this.held.scale.setScalar(1 + Math.sin(this.t * 9) * 0.06); // wobbly
    }
    if (this.wand) {
      // the wand sits in the monster's raised hand
      const hand = this.monTop(w); hand.y -= 0.2 * w.m.size;
      this.wand.position.copy(hand);
      this.wand.rotation.set(0, w.yaw, -0.5 + Math.sin(this.t * 5) * 0.25 * mp.waveR - mp.waveR * 0.4);
      if (Math.random() < dt * 6) this.sp?.burst(this.wandTip(), 1, [0xffe14d, 0xb98cff], 0.4, 0.05, 0.3);
    }
    if (this.trail && Math.random() < dt * 30) this.sp?.burst(this.player.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 2, [0xffe14d, 0x7fd8ff, 0xff9ecb], 0.6, 0.07, 0.5);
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
    if (this.ui.half) mid.y -= this.ui.carding ? 0.8 : 0; else mid.add(new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(this.ui.carding ? 2.2 : 0));
    this.cam.update(dt, mid, yaw, 0, -0.5, true);
  }
}
