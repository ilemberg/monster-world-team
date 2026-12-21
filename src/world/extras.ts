// Surprises to find: treasure chests hidden all over the world, an alien's spaceship in a
// crop circle deep in the jungle that you can fly, and a basketball hoop in the park.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import { thin } from '../engine/thin';
import { Kit } from './kit';
import { UFO_SPOT } from './terrain';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { Walker } from '../actors/crowd';
import { askOne } from '../learn/quick';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

export interface ExtraTools {
  ui: LearnUi; sp: Sparkles; player: Player;
  learner: () => Learner | null;
  onCoins: () => void;
  groundAt: (x: number, z: number) => number | null;
  crowd: Walker[];
}

/** [x, z, which way it faces, height if it is not on the ground] */
const CHESTS: [number, number, number, number?][] = [
  [-760, -330, 0], [-1000, 360, 1.2], [-449, -291, Math.PI], [0, 124, Math.PI], [452, 12, -2.4], [-642, 304, 2], [150, 402, 3], [-79.3, 74.4, 2.4, 0],
];

export interface Ufo { g: THREE.Group; beam: THREE.Mesh; lights: THREE.Mesh; pilot: any; flying: boolean; away: boolean; body: InstanceType<R['RigidBody']>; col: any; power: number }

export class Extras {
  group = new THREE.Group();
  ufo: Ufo;
  /** told to start flying the spaceship */
  onFly: () => void = () => {};
  private chests: { g: THREE.Group; lid: THREE.Object3D; open: number; at: THREE.Vector3; ready: boolean; u: Usable }[] = [];
  private t = 0;
  private uFly: Usable;
  private hiT = 0;
  hoop: Hoop;

  constructor(scene: THREE.Scene, RAPIER: R, world: World, roofY: number, private k: ExtraTools) {
    scene.add(this.group); this.group.name = 'extras';
    // ---------- the chests ----------
    const wood = 0xa0612b, gold = 0xffc928;
    CHESTS.forEach(([x, z, ry, up], i) => {
      const g = new THREE.Group(); g.position.set(x, up == null ? 0 : roofY, z); g.rotation.y = ry; g.visible = up != null;
      new Kit().box(1.3, 0.7, 0.85, wood, 0, 0.35, 0).box(1.34, 0.1, 0.89, gold, 0, 0.12, 0).box(1.34, 0.1, 0.89, gold, 0, 0.64, 0).box(0.12, 0.72, 0.89, gold, -0.5, 0.35, 0).box(0.12, 0.72, 0.89, gold, 0.5, 0.35, 0).ball(0.42, 0xffd84d, 0, 0.62, 0, { sy: 0.3 }).mesh(g, { roughness: 0.45, metalness: 0.15 });
      const lid = new THREE.Group(); lid.position.set(0, 0.7, -0.42); g.add(lid);
      new Kit().cyl(0.43, 0.43, 1.3, wood, 0, 0, 0.42, { rz: Math.PI / 2 }, 16).cyl(0.44, 0.44, 0.12, gold, -0.5, 0, 0.42, { rz: Math.PI / 2 }, 16).cyl(0.44, 0.44, 0.12, gold, 0.5, 0, 0.42, { rz: Math.PI / 2 }, 16).box(0.24, 0.26, 0.1, gold, 0, -0.06, 0.88).mesh(lid, { roughness: 0.45, metalness: 0.15 });
      this.group.add(g);
      const at = new THREE.Vector3(x, up == null ? 0 : roofY, z);
      this.chests.push({ g, lid, open: 0, at, ready: up != null, u: { p: at.clone().add(new THREE.Vector3(0, 1.7, 0)), reach: 2.6, verb: () => 'Open the treasure', use: () => this.openChest(i) } });
    });

    // ---------- the crop circle and the spaceship ----------
    const c = UFO_SPOT, ringM = new THREE.MeshStandardMaterial({ color: 0xd9c45a, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
    for (const [a, b] of [[4.2, 5.4], [7.6, 8.4], [11, 12.4]]) { const r = new THREE.Mesh(new THREE.RingGeometry(a, b, 60), ringM); r.rotation.x = -Math.PI / 2; r.position.set(c.x, c.y + 0.05, c.z); r.receiveShadow = true; this.group.add(r); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), ringM); r.rotation.x = -Math.PI / 2; r.position.set(c.x + Math.cos(a) * 9.7, c.y + 0.05, c.z + Math.sin(a) * 9.7); r.receiveShadow = true; this.group.add(r); }
    const g = new THREE.Group(); g.position.copy(c); this.group.add(g);
    const prof = [[0, 0.9], [1.6, 0.95], [3.4, 1.35], [4.2, 1.75], [3.5, 2.15], [1.9, 2.5], [1.7, 2.6]].map(([x, y]) => new THREE.Vector2(x, y));
    const hull = new Kit().add(new THREE.LatheGeometry(prof, 40), 0xb9c4dd).add(new THREE.TorusGeometry(4.05, 0.2, 8, 44), 0x7a5cff, 0, 1.75, 0, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(1.8, 0.14, 8, 32), 0xff5ca8, 0, 2.58, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; hull.cyl(0.09, 0.09, 1.5, 0x5b6480, Math.cos(a) * 2.5, 0.65, Math.sin(a) * 2.5, { rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35 }).ball(0.26, 0x5b6480, Math.cos(a) * 2.75, 0.1, Math.sin(a) * 2.75, { sy: 0.5 }); }
    hull.mesh(g, { roughness: 0.25, metalness: 0.55, side: THREE.DoubleSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.78, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9ff5e0, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); dome.position.y = 2.58; g.add(dome);
    const lk = new Kit(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; lk.ball(0.2, [0xffe14d, 0x5cffb0, 0xff6bd6, 0x6bd0ff][i % 4], Math.cos(a) * 3.85, 1.55, Math.sin(a) * 3.85); }
    const lights = new THREE.Mesh((() => { const tmp = new THREE.Group(), m = lk.mesh(tmp); return m.geometry; })(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); g.add(lights);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 5, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x9dffd8, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); beam.visible = false; g.add(beam);
    const pilot = makeMonster({ color: 0x7be35c, shape: 'drop', eyes: 3, iris: 0x7048e8, top: 'antenna', tipColor: 0xffe14d, gloss: true, size: 0.6 }); pilot.g.position.set(0.75, 2.2, -0.2); g.add(pilot.g);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(c.x, c.y + 1.6, c.z));
    const col = world.createCollider(RAPIER.ColliderDesc.cylinder(0.9, 3.7), body); thin.add(col.handle);
    this.ufo = { g, beam, lights, pilot, flying: false, away: false, body, col, power: 0 };
    this.uFly = { p: new THREE.Vector3(), reach: 6.2, verb: () => 'Fly the spaceship', use: () => this.onFly() };
    this.hoop = new Hoop(this.group, RAPIER, world, k);
  }

  /** The nearest treasure the child has not found yet. */
  nextTreasure(p: THREE.Vector3) {
    const got = this.k.learner()?.p.treasure ?? []; let b: THREE.Vector3 | null = null, bd = Infinity;
    this.chests.forEach((c, i) => { if (got.includes(i)) return; const d = Math.hypot(c.at.x - p.x, c.at.z - p.z); if (d < bd) { bd = d; b = c.at; } });
    return b as THREE.Vector3 | null;
  }

  private openChest(i: number) {
    const L = this.k.learner(); if (!L) return;
    const got = (L.p.treasure ??= []); if (got.includes(i)) return;
    got.push(i);
    const n = got.length, all = n === this.chests.length, coins = all ? 30 : 5, c = this.chests[i];
    L.addCoins(coins); if (all && !L.p.owned.includes('pirate')) L.p.owned.push('pirate'); L.save(); this.k.onCoins();
    this.k.sp.burst(c.at.clone().add(new THREE.Vector3(0, 1, 0)), 70, [0xffc928, 0xffe14d, 0xffffff], 4.5, 0.12, -4);
    if (all) for (let q = 0; q < 4; q++) this.k.sp.firework(c.at.clone().add(new THREE.Vector3((q - 1.5) * 3, 7 + q, 0)));
    this.k.ui.toast(all ? `🏴‍☠️ You found ALL the treasure! 🪙 +${coins} and a pirate hat!` : `💎 Treasure ${n} of ${this.chests.length}! 🪙 +${coins}`, 4);
  }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    let u: Usable | null = null, bd = Infinity;
    const got = this.k.learner()?.p.treasure ?? [];
    if (this.k.learner()) this.chests.forEach((c, i) => { if (got.includes(i) || !c.ready || Math.abs(c.at.y - p.y) > 2.5) return; const d = Math.hypot(c.at.x - p.x, c.at.z - p.z); if (d < c.u.reach && d < bd) { bd = d; u = c.u; } });
    const U = this.ufo;
    if (!U.flying && Math.abs(U.g.position.y - p.y) < 4) { const d = Math.hypot(U.g.position.x - p.x, U.g.position.z - p.z); if (d < this.uFly.reach && d < bd) { bd = d - 3; u = this.uFly; this.uFly.p.copy(U.g.position).add(new THREE.Vector3(0, 5.2, 0)); } }
    const h = this.hoop.best(p); if (h && h.d < bd) return h;
    return u ? { u, d: bd } : null;
  }

  /** Put the spaceship down here and make it solid again. */
  park(p: THREE.Vector3) { const U = this.ufo; U.flying = false; U.g.position.copy(p); U.g.rotation.set(0, U.g.rotation.y, 0); U.body.setTranslation({ x: p.x, y: p.y + 1.6, z: p.z }, true); U.col.setEnabled(true); U.away = p.distanceTo(UFO_SPOT) > 5; }

  update(dt: number, kid: THREE.Vector3, play: boolean) {
    this.t += dt;
    const got = this.k.learner()?.p.treasure ?? [];
    this.chests.forEach((c, i) => {
      if (!c.ready) { const y = this.k.groundAt(c.at.x, c.at.z); if (y != null) { c.ready = true; c.at.y = y; c.g.position.y = y; c.u.p.y = y + 1.7; c.g.visible = true; } }
      const open = got.includes(i); c.open += ((open ? 1 : 0) - c.open) * Math.min(1, dt * 5); c.lid.rotation.x = -1.9 * c.open;
      // a twinkle that catches the eye from a way off
      if (!open && c.ready && Math.random() < dt * 5 && Math.hypot(c.at.x - kid.x, c.at.z - kid.z) < 60) this.k.sp.burst(c.at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.9, (Math.random() - 0.5) * 1.2)), 2, [0xffe14d, 0xffffff], 0.8, 0.1, 0.8);
    });
    // the spaceship idles, its lights running round; the alien waves
    const U = this.ufo, gp = U.g.position, d = Math.hypot(gp.x - kid.x, gp.z - kid.z);
    if (d < 420 || U.flying) {
      U.lights.rotation.y += dt * (U.flying ? 5 : 1.2);
      const cheer = U.flying ? 1 : 0;
      poseMonster(U.pilot, this.t, { emo: 'happy', cheer: cheer * 0.6, waveR: !U.flying && d < 40 ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0, hop: Math.abs(Math.sin(this.t * 3)) * 0.05 });
      if (!U.flying && d < 11 && (this.hiT -= dt) <= 0) { this.hiT = 25; say(pick(['Bleep bloop! Hello, Earth kid! Want to fly my ship?', 'Zorp! Take me for a ride!']), monsterVoice(88, 0.5)); }
      U.beam.visible = U.power > 0.02;
      if (U.power > 0.02) (U.beam.material as THREE.MeshBasicMaterial).opacity = U.power * (0.3 + 0.08 * Math.sin(this.t * 20));
    }
    // left somewhere far away: it flies itself home
    if (U.away && !U.flying && d > 260) this.park(UFO_SPOT);
    this.hoop.update(dt, kid, play);
  }

  /** The tractor beam: monsters under a hovering spaceship float up into it, and drop when it goes. */
  beamUp(dt: number, on: boolean, height: number) {
    const U = this.ufo, p = U.g.position;
    U.power += ((on ? 1 : 0) - U.power) * Math.min(1, dt * 4);
    U.beam.scale.y = Math.max(1, height); U.beam.position.y = 1 - height / 2;
    for (const w of this.k.crowd) {
      const near = on && Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < 6;
      if (near) { w.lift = Math.min(height - 1.5, (w.lift ?? 0) + dt * 4); w.bump = 0.7; }
    }
  }
}

// ---------- basketball ----------
const HX = 25, RIM_Z = 103.35, RIM_Y = 3.05;
class Hoop {
  held = false;
  private ball: THREE.Mesh;
  private pos = new THREE.Vector3(HX, 0.28, 109);
  private vel = new THREE.Vector3();
  private shot: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; good: boolean } | null = null;
  private bar: HTMLDivElement; private zone: HTMLDivElement; private dot: HTMLDivElement;
  private m = 0; private t = 0;
  private streak = 0; private best_ = 0;
  private board: THREE.CanvasTexture; private bc: HTMLCanvasElement;
  private net: THREE.Mesh; private netT = 0;
  private grabU: Usable; private shootU: Usable;
  private busy = false;
  constructor(parent: THREE.Object3D, RAPIER: R, world: World, private k: ExtraTools) {
    const K = new Kit(), line = 0xffffff, y = 0.035;
    K.box(14, 0.05, 15, 0xe2784a, HX, 0.01, 109.5).box(5, 0.052, 6, 0x4a7fd6, HX, 0.012, 105.3);
    for (const [w, d, x, z] of [[14, 0.1, HX, 102.1], [14, 0.1, HX, 116.9], [0.1, 14.8, HX - 6.95, 109.5], [0.1, 14.8, HX + 6.95, 109.5], [5, 0.1, HX, 108.3], [0.1, 6, HX - 2.5, 105.3], [0.1, 6, HX + 2.5, 105.3]]) K.box(w, 0.02, d, line, x, y, z);
    K.add(new THREE.RingGeometry(6.2, 6.3, 48, 1, Math.PI, Math.PI), line, HX, y + 0.012, 103.3, { rx: -Math.PI / 2 }); K.add(new THREE.RingGeometry(1.7, 1.8, 40), line, HX, y + 0.012, 108.3, { rx: -Math.PI / 2 });
    K.cyl(0.13, 0.16, 3.6, 0x2b3350, HX, 1.8, 101.9).box(0.14, 0.14, 1.0, 0x2b3350, HX, 3.5, 102.35);
    K.box(2.0, 1.25, 0.08, 0xfdfdfd, HX, 3.6, 102.88).box(0.7, 0.06, 0.02, 0xff5d3a, HX, 3.75, 102.94).box(0.7, 0.06, 0.02, 0xff5d3a, HX, 3.3, 102.94).box(0.06, 0.5, 0.02, 0xff5d3a, HX - 0.32, 3.52, 102.94).box(0.06, 0.5, 0.02, 0xff5d3a, HX + 0.32, 3.52, 102.94);
    K.add(new THREE.TorusGeometry(0.33, 0.03, 8, 28), 0xff5d3a, HX, RIM_Y, RIM_Z, { rx: Math.PI / 2 }).box(0.1, 0.05, 0.2, 0xff5d3a, HX, RIM_Y, 103.0);
    K.mesh(parent, { roughness: 0.7 });
    this.net = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.5, 12, 4, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); this.net.position.set(HX, RIM_Y - 0.26, RIM_Z); parent.add(this.net);
    staticBox(RAPIER, world, HX, 1.8, 101.9, 0.16, 1.8, 0.16);
    // how many in a row, on a little board over the hoop
    this.bc = document.createElement('canvas'); this.bc.width = 256; this.bc.height = 96; this.board = new THREE.CanvasTexture(this.bc); this.board.colorSpace = THREE.SRGBColorSpace;
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: this.board, side: THREE.DoubleSide, toneMapped: false })); bm.position.set(HX, 4.7, 102.9); parent.add(bm); this.draw();
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#f07a2a'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#3a1d0c'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 32); x.lineTo(128, 32); for (const q of [16, 48, 80, 112]) { x.moveTo(q, 0); x.lineTo(q, 64); } x.stroke();
    const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.75 })); this.ball.castShadow = true; parent.add(this.ball);
    // the aiming bar: stop the dot in the green
    this.bar = document.createElement('div'); this.bar.style.cssText = 'position:fixed;left:50%;bottom:110px;width:300px;height:22px;margin-left:-150px;border-radius:11px;background:#23305acc;display:none;z-index:5;box-shadow:0 3px 10px #0004';
    this.zone = document.createElement('div'); this.zone.style.cssText = 'position:absolute;top:3px;bottom:3px;border-radius:8px;background:#5ee07a';
    this.dot = document.createElement('div'); this.dot.style.cssText = 'position:absolute;top:-5px;width:14px;height:32px;margin-left:-7px;border-radius:7px;background:#fff;box-shadow:0 2px 4px #0006';
    this.bar.append(this.zone, this.dot); document.body.appendChild(this.bar);
    this.grabU = { p: new THREE.Vector3(), reach: 2.0, verb: () => 'Pick up the ball', use: () => { this.held = true; this.vel.set(0, 0, 0); this.t = 0; } };
    this.shootU = { p: new THREE.Vector3(), reach: 99, verb: () => 'Shoot in the green', use: () => this.shoot() };
  }
  private draw() { const x = this.bc.getContext('2d')!; x.fillStyle = '#1b2140'; x.fillRect(0, 0, 256, 96); x.fillStyle = this.streak >= 3 ? '#ff9a3a' : '#5ee07a'; x.font = '700 70px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${this.streak >= 3 ? '🔥' : '🏀'} ${this.streak}`, 128, 52); this.board.needsUpdate = true; }
  private width() { const p = this.k.player.position, d = Math.hypot(p.x - HX, p.z - RIM_Z); return Math.max(0.15, 0.42 - d * 0.02); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy) return null;
    if (this.held) { this.shootU.p.copy(p).add(new THREE.Vector3(0, 2.9, 0)); return { u: this.shootU, d: -1 }; }
    if (this.shot) return null;
    const d = Math.hypot(this.pos.x - p.x, this.pos.z - p.z); if (d > this.grabU.reach || Math.abs(p.y - this.pos.y) > 2) return null;
    this.grabU.p.copy(this.pos).add(new THREE.Vector3(0, 0.9, 0)); return { u: this.grabU, d };
  }
  private shoot() {
    const P = this.k.player, p = P.position, d = Math.hypot(p.x - HX, p.z - RIM_Z), off = this.m - 0.5, good = Math.abs(off) < this.width() / 2 && d < 24;
    this.held = false;
    P.facing = Math.atan2(HX - p.x, RIM_Z - p.z); P.bounce(4.2);
    const from = p.clone().add(new THREE.Vector3(0, 2.2, 0)), to = new THREE.Vector3(HX, RIM_Y, RIM_Z);
    if (!good) { const a = Math.random() * 6.28; to.x += Math.cos(a) * 0.45; to.z += Math.sin(a) * 0.3 + (off < 0 ? 0.45 : 0); if (d > 24) to.lerp(from, 0.4).setY(0.3); }
    this.shot = { from, to, t: 0, dur: 0.75 + d * 0.035, h: 1.6 + d * 0.13, good };
  }
  private async scored() {
    const { ui, sp } = this.k, L = this.k.learner();
    this.streak++; this.best_ = Math.max(this.best_, this.streak); this.netT = 0.5; this.draw();
    L?.addCoins(1); this.k.onCoins();
    const at = new THREE.Vector3(HX, RIM_Y, RIM_Z);
    sp.burst(at, 30, undefined, 3, 0.1, -3);
    if (this.streak % 3 === 0) sp.firework(at.clone().add(new THREE.Vector3(0, 6, 0)));
    ui.toast(this.streak >= 3 ? `🔥 ${this.streak} in a row!` : pick(['🏀 Swish!', '🏀 Nothing but net!', '🏀 It\'s in!']), 1.6);
    if (this.streak % 5 === 0 && L) {
      this.busy = true;
      const r = await askOne(ui, L, 'Bonus shot', '🏀', 'Answer right for 5 bonus coins!');
      if (r) { L.addCoins(5); this.k.onCoins(); for (let i = 0; i < 3; i++) sp.firework(at.clone().add(new THREE.Vector3(i * 2 - 2, 6 + i, 0))); }
      this.busy = false;
    }
  }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    this.t += dt;
    const far = Math.hypot(kid.x - HX, kid.z - 109) > 30;
    if (this.held && (far || !play)) { if (far) { this.held = false; this.pos.set(HX, 0.28, 109); this.vel.set(0, 0, 0); } }
    this.bar.style.display = this.held && play && !this.busy ? 'block' : 'none';
    this.netT = Math.max(0, this.netT - dt); this.net.scale.set(1 + Math.sin(this.netT * 30) * this.netT * 0.5, 1 + this.netT * 0.7, 1 + Math.sin(this.netT * 30) * this.netT * 0.5);
    if (this.held) {
      this.m = 0.5 + 0.5 * Math.sin(this.t * 2.6); const w = this.width();
      this.zone.style.left = `${(0.5 - w / 2) * 100}%`; this.zone.style.width = `${w * 100}%`; this.dot.style.left = `${this.m * 100}%`;
      this.k.player.handPoint(this.pos);
    } else if (this.shot) {
      const s = this.shot; s.t += dt; const u = Math.min(1, s.t / s.dur);
      this.pos.lerpVectors(s.from, s.to, u); this.pos.y += Math.sin(u * Math.PI) * s.h; this.ball.rotation.x -= dt * 9;
      if (u >= 1) {
        this.shot = null;
        if (s.good) { this.vel.set((Math.random() - 0.5) * 0.6, -3, 1.2); void this.scored(); }
        else { const a = Math.random() * 6.28; this.vel.set(Math.cos(a) * 2.2, 3, 2 + Math.random() * 2); if (this.streak) { this.streak = 0; this.draw(); } this.k.ui.toast(pick(['Boing! So close!', 'Off the rim! Try again!', 'Almost!']), 1.4); }
      }
    } else if (this.vel.lengthSq() > 0.001 || this.pos.y > 0.32) {
      this.vel.y -= 12 * dt; this.pos.addScaledVector(this.vel, dt); this.ball.rotation.x += this.vel.z * dt * 3; this.ball.rotation.z -= this.vel.x * dt * 3;
      if (this.pos.y < 0.29) { this.pos.y = 0.29; this.vel.y = Math.abs(this.vel.y) > 1 ? -this.vel.y * 0.65 : 0; this.vel.x *= 0.8; this.vel.z *= 0.8; if (Math.hypot(this.vel.x, this.vel.z) < 0.15) this.vel.set(0, this.vel.y, 0); }
      this.pos.x = Math.max(HX - 6.6, Math.min(HX + 6.6, this.pos.x)); this.pos.z = Math.max(103.2, Math.min(116.6, this.pos.z));
    } else {
      // walk into it and it rolls
      const dx = this.pos.x - kid.x, dz = this.pos.z - kid.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 0.01 && kid.y < 1) this.vel.set((dx / d) * 3, 1.2, (dz / d) * 3);
    }
    this.ball.position.copy(this.pos);
  }
}
