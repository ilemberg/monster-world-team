// Surprises to find: treasure chests hidden all over the world, an alien's spaceship in a
// crop circle deep in the jungle that you can fly.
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
