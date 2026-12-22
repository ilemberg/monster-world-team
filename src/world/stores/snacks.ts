// Silly snack carts all over the world. A snack costs a few coins and does something to the child
// for a while: giant cake, shrinking cookie, dragon pepper, balloon gum, burp soda, zoom lolly.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { Kit } from '../kit';
import type { Usable } from '../interiors';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Walker } from '../../actors/crowd';
import { Breath } from '../drake/breath';
import { say, monsterVoice } from '../../audio/voice';
import { HOW } from '../../ui/hud';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

type World = InstanceType<R['World']>;
const PI = Math.PI, L = PI / 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
export type SnackId = 'cake' | 'cookie' | 'pepper' | 'gum' | 'soda' | 'lolly';
export const SNACKS: { id: SnackId; name: string; icon: string; price: number; secs: number; does: string; how: [string, string] }[] = [
  { id: 'lolly', name: 'Zoom lolly', icon: '🍭', price: 3, secs: 16, does: 'You run super fast', how: ['Zoom! Run, run, run!', 'Zoom! Run, run, run!'] },
  { id: 'soda', name: 'Burp soda', icon: '🥤', price: 3, secs: 18, does: 'Giant burps', how: ['Press F to BURP', 'Press △ to BURP'] },
  { id: 'gum', name: 'Balloon gum', icon: '🎈', price: 3, secs: 10, does: 'You float away', how: ['You are floating! Steer with the arrow keys', 'You are floating! Steer with the stick'] },
  { id: 'pepper', name: 'Dragon pepper', icon: '🌶️', price: 4, secs: 13, does: 'You spit fire', how: ['HOT! Hold F for even more fire', 'HOT! Hold △ for even more fire'] },
  { id: 'cookie', name: 'Tiny cookie', icon: '🍪', price: 5, secs: 25, does: 'You get teeny tiny', how: ['You are tiny! Walk under the monsters', 'You are tiny! Walk under the monsters'] },
  { id: 'cake', name: 'Giant cake', icon: '🎂', price: 6, secs: 25, does: 'You get HUGE', how: ['You are a GIANT! Stomp, stomp!', 'You are a GIANT! Stomp, stomp!'] },
];
for (const s of SNACKS) HOW[`snack-${s.id}`] = s.how;
export interface SnackTools { player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; learner: () => Learner | null; crowd: Walker[]; riding: () => boolean; pay: (n: number) => void; stopRides: () => void; groundAt: (x: number, z: number) => number | null }
/** [x, z, facing, colour, which monster] */
type Place = [number, number, number, number, number];

export class Snacks {
  readonly group = new THREE.Group(); /** how big the child is, 1 = as always */ size = 1; /** what it ate */ on: SnackId | null = null;
  private left = 0; private t = 0; private puff = 0; private talk = 0; private mine = false; private was = false; private step = 0; private breath: Breath; private bubble: THREE.Mesh; private a = V(); private b = V();
  private carts: { g: THREE.Group; m: any; p: THREE.Vector3; ready: boolean; hi: number; u: Usable; ry: number }[] = [];
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: SnackTools, places: Place[]) {
    this.group.name = 'snacks'; scene.add(this.group); this.breath = new Breath(this.group);
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 20), new THREE.MeshPhysicalMaterial({ color: 0xff8ad0, roughness: 0.12, transparent: true, opacity: 0.8, clearcoat: 1 })); this.bubble.visible = false; this.bubble.userData.noHide = true; this.group.add(this.bubble);
    const cream = 0xfff3dc, geo = (c: number) => { const k = new Kit(); k.add(new THREE.BoxGeometry(2.1, 0.75, 0.95), c, 0, 0.85, 0).box(2.25, 0.09, 1.1, cream, 0, 1.26, 0).box(2.12, 0.1, 0.97, cream, 0, 0.62, 0); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.4, 0.055, 8, 26), 0x3a3f58, s * 0.68, 0.42, 0.54).cyl(0.07, 0.07, 0.12, 0xffd23f, s * 0.68, 0.42, 0.54, { rx: L }, 12).add(new THREE.TorusGeometry(0.4, 0.055, 8, 26), 0x3a3f58, s * 0.68, 0.42, -0.54).box(0.03, 0.72, 0.03, cream, s * 0.68, 0.42, 0.54, { rz: 0.5 }).box(0.03, 0.72, 0.03, cream, s * 0.68, 0.42, 0.54, { rz: 0.5 + L }); for (const s of [-1, 1]) k.cyl(0.03, 0.03, 0.8, 0xb07a4a, -1.35, 1.05, s * 0.3, { rz: 1.2 }, 8);
      // the striped umbrella
      k.cyl(0.035, 0.035, 1.75, 0xb07a4a, 0.75, 2.1, -0.2, {}, 10); for (let i = 0; i < 10; i++) k.add(new THREE.ConeGeometry(1.45, 0.5, 3, 1, false, (i / 10) * PI * 2, PI / 5), i % 2 ? c : cream, 0.75, 3.1, -0.2); k.ball(0.08, 0xffd23f, 0.75, 3.38, -0.2);
      // one of each snack on the counter
      k.cyl(0.2, 0.2, 0.16, 0xf4b8d0, -0.85, 1.39, 0.2, {}, 20).cyl(0.13, 0.13, 0.12, cream, -0.85, 1.53, 0.2, {}, 18).ball(0.05, 0xe0304a, -0.85, 1.63, 0.2); for (let i = 0; i < 3; i++) k.cyl(0.12, 0.12, 0.035, 0xc98a4a, -0.42, 1.33 + i * 0.04, 0.22, {}, 16); for (let i = 0; i < 3; i++) k.ball(0.022, 0x4a2a1a, -0.42 + Math.cos(i * 2) * 0.06, 1.435, 0.22 + Math.sin(i * 2) * 0.06); k.cyl(0.13, 0.1, 0.12, 0xb07a4a, -0.05, 1.36, 0.22, {}, 14); for (let i = 0; i < 5; i++) k.cone(0.04, 0.24, 0xe0302a, -0.05 + Math.cos(i * 1.26) * 0.07, 1.5, 0.22 + Math.sin(i * 1.26) * 0.07, { rx: Math.sin(i * 1.26) * 0.35, rz: -Math.cos(i * 1.26) * 0.35 }, 8);
      k.cyl(0.08, 0.06, 0.24, 0x3d8bff, 0.3, 1.42, 0.24, {}, 14).cyl(0.085, 0.085, 0.02, cream, 0.3, 1.55, 0.24, {}, 14).cyl(0.012, 0.012, 0.22, 0xe0304a, 0.33, 1.64, 0.24, { rz: -0.2 }, 6); for (let i = 0; i < 4; i++) k.cyl(0.012, 0.012, 0.3, cream, 0.6 + i * 0.13, 1.44, 0.24, {}, 6).cyl(0.085, 0.085, 0.035, [0xff5ca8, 0xffd23f, 0x6fe04a, 0x7fd8ff][i], 0.6 + i * 0.13, 1.62, 0.24, { rx: L }, 18); return k; };
    const looks = [['round', 'ears', 0xff9ecb], ['pear', 'horns', 0x9be15d], ['egg', 'antenna', 0x7fd8ff], ['squat', 'floppy', 0xffc44d], ['bean', 'tuft', 0xb388ff], ['drop', 'fin', 0xff7a59]];
    places.forEach(([x, z, ry, c, w], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.visible = false; geo(c).mesh(g, { roughness: 0.55 }); const [shape, top, color] = looks[w % looks.length], m = makeMonster({ color, shape, top, eyes: 1 + (i % 3), acc: 'bowtie', teeth: 'grin', size: 0.9, seed: 60 + i }); m.g.position.set(-0.15, 0, -1.15); g.add(m.g); this.group.add(g);
      const p = V(x + Math.sin(ry) * 1.7, 0, z + Math.cos(ry) * 1.7); this.carts.push({ g, m, p, ready: false, hi: 4, ry, u: { p: p.clone(), reach: 2.2, name: 'silly snacks', verb: () => 'Buy a silly snack', use: () => void this.shop(i) } }); });
    this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  get how() { return this.on ? `snack-${this.on}` : null; }
  get actors() { return this.carts.map((c) => c.g); }
  best(p: THREE.Vector3) { for (const c of this.carts) { if (!c.ready || Math.abs(c.p.y - p.y) > 2) continue; const d = Math.hypot(c.p.x - p.x, c.p.z - p.z); if (d < c.u.reach) return { u: c.u, d }; } return null; }
  async shop(i: number) {
    const l = this.k.learner(); if (!l || this.k.ui.open) return; say(pick(['Silly snacks! Which one?', 'Yum, yum! What do you want?', 'Careful, they are very silly!']), monsterVoice(60 + i, 0.9)); let got: SnackId | null = null;
    await this.k.ui.pickGrid('🍭 Silly snacks', () => l.p.coins, () => SNACKS.map((s) => ({ icon: s.icon, name: s.name, note: `🪙 ${s.price}<br>${s.does}`, poor: l.p.coins < s.price })), (n) => { const s = SNACKS[n]; if (l.p.coins < s.price) return `You need ${s.price - l.p.coins} more coins.`; got = s.id; return false; }, 3);
    if (got) { const s = SNACKS.find((q) => q.id === got)!; this.k.pay(-s.price); this.eat(s.id); }
  }
  eat(id: SnackId) {
    const s = SNACKS.find((q) => q.id === id)!, P = this.k.player, p = P.position; this.stop(); this.k.stopRides(); this.on = id; this.left = s.secs; this.puff = 0.8; this.was = true; this.talk = 0; this.k.sp.burst(V(p.x, p.y + 1.4, p.z), 40, undefined, 4, 0.12, -3);
    say({ cake: 'Nom nom! Oh! I am growing!', cookie: 'Crunch! Uh oh. I am shrinking!', pepper: 'Hot! Hot! Hot! Hot!', gum: 'Chew, chew. Whoa! I am floating!', soda: 'Glug glug glug. Uh oh. Bu, bu, BURP!', lolly: 'Zoooom!' }[id], { pitch: 1.35, rate: 1.1 });
  }
  stop() { const P = this.k.player; if (this.mine) { P.power = null; if (this.on === 'gum') P.floatV = null; this.mine = false; } if (this.on === 'gum' && this.bubble.visible) { this.k.sp.burst(this.bubble.position, 50, [0xff8ad0, 0xffffff, 0xff5ca8], 7, 0.16, -5); say('POP!', { pitch: 1.6, rate: 1.2 }); } this.bubble.visible = false; this.on = null; }
  private near(r: number, f: (w: Walker) => void) { const p = this.k.player.position; for (const w of this.k.crowd) if (!w.duel && Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < r + w.r && Math.abs(w.pos.y - p.y) < 4) f(w); }
  private react(w: Walker, kind: 'dance' | 'bounce' | 'flop' | 'wobble', dur: number, lift = 0) { if (!w.silly || w.silly.kind !== kind) w.silly = { kind, t: 0, dur }; if (lift) w.lift = lift; }
  private line(w: Walker, l: string[]) { if (this.talk > 0) return; this.talk = 5; say(pick(l), monsterVoice(w.m.seed ?? 3, w.m.size ?? 1)); }

  /** `out`: on foot outside, with nothing else going on */
  update(dt: number, out: boolean, fire: boolean, kid: THREE.Vector3, height: number, quiet: boolean) {
    this.t += dt; this.puff -= dt; this.talk -= dt; this.breath.update(dt, height); const P = this.k.player, S = this.k.sp, p = P.position, id = this.on, live = !!id && out && !P.swimming && !this.k.riding();
    this.carts.forEach((c, i) => {
      if (!c.ready) { if (Math.hypot(c.p.x - kid.x, c.p.z - kid.z) > 230) return; const y = this.k.groundAt(c.g.position.x, c.g.position.z); if (y == null) return; c.ready = true; c.g.position.y = y; c.p.y = y; c.u.p.set(c.p.x, y + 2.3, c.p.z); c.g.visible = true; c.g.updateMatrixWorld(true); staticBox(this.RAPIER, this.world, c.g.position.x, y + 0.8, c.g.position.z, 1.1, 0.8, 0.5, c.ry); }
      const d = Math.hypot(c.p.x - kid.x, c.p.z - kid.z); if (d > 70) return; c.hi -= dt; if (d < 8 && c.hi <= 0 && !quiet) { c.hi = 70; say(pick(['Silly snacks! Get your silly snacks!', 'Who wants to be a giant?', 'Burp soda! Fresh burps!']), monsterVoice(60 + i, 0.9)); }
      poseMonster(c.m, this.t + i * 2, { emo: 'happy', waveR: d < 18 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0, hop: Math.abs(Math.sin(this.t * 2.6)) * 0.07, lookAt: d < 16 ? [kid.x, kid.y + 1.3, kid.z] : undefined });
    });
    const goal = live ? (id === 'cake' ? 3 : id === 'cookie' ? 0.3 : 1) : 1; this.size += (goal - this.size) * Math.min(1, dt * 3.4); if (Math.abs(this.size - 1) < 0.01) this.size = 1;
    if (!id) { if (this.size !== 1) { P.power = { speed: 1, jump: 0, more: 0, size: this.size, fly: 1 }; this.mine = true; } else if (this.mine) { P.power = null; this.mine = false; } this.was = fire; return; }
    this.left -= dt; if (this.left <= 0 || !live) { if (this.left <= 0) { S.burst(this.a.set(p.x, p.y + 1, p.z), 30, undefined, 4, 0.12, -3); if (id !== 'gum') say(pick(['Phew! Back to normal!', 'All gone! That was funny!']), { pitch: 1.35, rate: 1.05 }); } this.stop(); return; }
    const press = fire && !this.was, fx = Math.sin(P.facing), fz = Math.cos(P.facing), v = Math.hypot(P.vel.x, P.vel.z); this.was = fire; this.mine = true;
    const mouth = () => { P.mesh.updateMatrixWorld(true); return P.kid.head.localToWorld(this.a.set(0, -0.18, 0.5)); };
    P.power = { speed: id === 'cake' ? 1.7 : id === 'cookie' ? 0.95 : id === 'lolly' ? 2.2 : id === 'pepper' ? 1.7 : 1, jump: id === 'cake' ? 13 : id === 'lolly' ? 10 : 0, more: 0, size: this.size, fly: 1 };
    switch (id) {
      case 'cake': this.step += v * dt; if (this.step > 3.2 && P.grounded) { this.step = 0; this.k.cam.kick(0.05, 0.2); S.burst(this.a.set(p.x, p.y + 0.15, p.z), 12, [0xffffff, 0xd8c8a8], 4, 0.14, -5); this.near(9, (w) => { this.react(w, 'bounce', 0.9, 0.9); this.line(w, ['A GIANT! Run!', 'Hello up there!', 'Do not step on me, please!', 'What did you eat?', 'The ground is shaking!']); }); } break;
      case 'cookie': this.near(4, (w) => { if (!w.silly && Math.random() < dt * 0.7) { this.react(w, 'wobble', 1.6); this.line(w, ['Aww! So tiny!', 'Is that a bug? No, it is a kid!', 'You are cute like a button!', 'Careful, little one!']); } }); break;
      case 'pepper': { const go = fire || (this.t % 2.2) < 1.3; if (go) { this.breath.blow(mouth(), this.b.set(fx, 0.12, fz), 'fire', dt, fire ? 1 : 0.7, P.vel); this.near(fire ? 9 : 6, (w) => { const dx = w.pos.x - p.x, dz = w.pos.z - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.75) { this.react(w, 'dance', 2.2, 0.6); this.line(w, ['Hot hot hot!', 'Do you need some milk?', 'Dragon breath!', 'You can cook my lunch!']); } }); } if (this.puff <= 0) { this.puff = 0.35; this.breath.burst(this.a.copy(P.kid.head.localToWorld(V((Math.random() < 0.5 ? -1 : 1) * 0.48, 0.05, 0))), 'fire', 2, 0.35); } break; }
      case 'gum': { const gone = 10 - this.left, r = 0.16 + Math.min(1, gone / 1.6) * 0.62; if (P.grounded && gone > 0.8 && this.left > 2) P.bounce(5); P.floatV = gone < 0.8 ? null : this.left > 2 && p.y < 30 ? 2.3 : 0.1; const m = P.kid.head.getWorldPosition(V()); this.bubble.visible = true; this.bubble.position.set(m.x + fx * (0.42 + r), m.y - 0.12 + (gone > 0.8 ? 0.25 : 0), m.z + fz * (0.42 + r)); this.bubble.scale.setScalar(r * (1 + Math.sin(this.t * 6) * 0.04)); if (gone > 1) this.near(10, (w) => { if (Math.random() < dt) this.line(w, ['Bye bye! Have a nice flight!', 'Look! A flying kid!', 'I want gum too!']); }); break; }
      case 'soda': if ((press || this.puff <= 0) && this.left < 17) { this.puff = 4; this.breath.burst(mouth(), 'bubbles', 26, 1.3); this.breath.burst(mouth(), 'stink', 10, 0.9); this.k.cam.kick(0.09, 0.45); if (P.grounded) P.bounce(8); this.talk = 0; say(pick(['Buuuuuurp!', 'Burrrrrp!', 'BWAAARP!', 'Bu bu bu burp!']), { pitch: 0.4, rate: 0.7 }); this.near(9, (w) => this.react(w, 'flop', 2.6)); const w = this.k.crowd.find((q) => q.silly?.kind === 'flop' && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 10); if (w) setTimeout(() => this.line(w, ['What a burp! Ten points!', 'Say excuse me!', 'Ha ha! That blew my hair off!', 'I smell strawberry!']), 1100); this.talk = 0.9; } break;
      case 'lolly': if (v > 7 && this.puff <= 0) { this.puff = 0.02; this.breath.burst(this.a.set(p.x - fx * 0.5, p.y + 0.7, p.z - fz * 0.5), 'rainbow', 4, 0.85); } if (v > 12) this.near(3, (w) => { this.react(w, 'wobble', 1.6); this.line(w, ['Slow down!', 'Too much sugar!', 'Whoosh!']); }); break;
    }
  }
}
