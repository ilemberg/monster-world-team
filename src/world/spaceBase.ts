// The secret space base east of the city, behind a tall fence. Two silly guards stand at the
// gate: the child tries a trick, answers their questions, and the gate opens (for good, saved
// per kid). On the pad stands the government's spaceship. Three small control puzzles start it,
// then it lifts off with a lot of smoke; space itself is another place (space.ts). Coming home
// it lands on the same pad. Everything here is static except the guards, the gate, the radar
// dish and the ship.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Usable } from './interiors';
import type { FunTools } from './cityFun';
import { noClimb } from '../engine/thin';
import { say, monsterVoice, stopVoice } from '../audio/voice';
import { Kit, signTex } from './kit';

type World = InstanceType<R['World']>;
/** the fence: x0..x1, z0..z1, with the gate in the middle of the west side */
export const BASE = { x0: 392, x1: 492, z0: 104, z1: 196, x: 442, z: 150 };
export const PAD = new THREE.Vector3(452, 0, 150);
const GATE = { x: BASE.x0, z: 150, half: 5 };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The spaceship: chubby, with a face, stub wings, a glass dome, standing on three legs. Its nose points to +z. */
export function shipModel() {
  const g = new THREE.Group(), q = new Kit(), W = 0xd4d8e4, B = 0x3d5fe0, Rd = 0xff5470, Y = 0xffc928;
  q.ball(2.1, W, 0, 2.7, 0, { sy: 0.86, sz: 1.75 }).ball(1.35, Rd, 0, 2.6, 2.75, { sz: 1.05, sy: 0.9 }).cyl(2.1, 2.1, 0.5, B, 0, 2.7, -0.2, { rx: Math.PI / 2, sz: 0.88 }, 28).cyl(1.7, 1.7, 0.35, Y, 0, 2.7, -2.0, { rx: Math.PI / 2, sz: 0.88 }, 28);
  for (const s of [-1, 1]) { q.box(3.2, 0.24, 1.9, B, s * 3.0, 2.3, -1.0, { rz: s * 0.16, ry: s * 0.32 }).cyl(0.42, 0.42, 2.6, W, s * 4.5, 2.6, -1.4, { rx: Math.PI / 2 }).cone(0.42, 0.9, Rd, s * 4.5, 2.6, 0.35, { rx: Math.PI / 2 }).cyl(0.45, 0.62, 0.5, 0x555b70, s * 4.5, 2.6, -2.9, { rx: Math.PI / 2 });
    q.ball(0.52, 0xffffff, s * 0.62, 3.15, 3.3, { sz: 0.6 }).ball(0.25, 0x1b1b2f, s * 0.6, 3.15, 3.62, { sz: 0.6 }).cyl(0.13, 0.13, 1.9, 0x9aa3b8, s * 1.5, 0.9, 0.9, { rz: s * 0.22 }).cyl(0.5, 0.56, 0.16, 0x555b70, s * 1.72, 0.08, 0.9); }
  q.cyl(0.13, 0.13, 1.9, 0x9aa3b8, 0, 0.9, -1.8).cyl(0.5, 0.56, 0.16, 0x555b70, 0, 0.08, -1.8).box(1.1, 0.14, 0.2, 0x1b1b2f, 0, 2.3, 4.05).box(0.2, 0.2, 0.1, 0xffffff, -0.25, 2.24, 4.14);
  q.box(0.22, 1.9, 1.5, Rd, 0, 4.7, -2.5, { rx: -0.4 }).cyl(0.95, 1.25, 1.0, 0x555b70, 0, 2.6, -3.6, { rx: Math.PI / 2 }, 20).cyl(1.05, 1.05, 0.2, B, 0, 4.18, 0.5, { sz: 1.15 }, 24);
  q.mesh(g, { roughness: 0.35, metalness: 0.1 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false })); dome.position.set(0, 4.15, 0.5); dome.scale.set(1, 1.35, 1.15); g.add(dome);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshStandardMaterial({ map: signTex('SPACE 1', '#f4f5fa', '#3d5fe0', 384, 128), roughness: 0.5 })); for (const s of [-1, 1]) { const b = badge.clone(); b.position.set(s * 2.08, 2.75, 1.0); b.rotation.y = s * Math.PI / 2; g.add(b); }
  const fm = new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.85 }), flames: THREE.Mesh[] = []; for (const [x, y, z, r] of [[0, 2.6, -4.1, 0.85], [-4.5, 2.6, -3.2, 0.45], [4.5, 2.6, -3.2, 0.45]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, r * 4.5, 14).rotateX(-Math.PI / 2).translate(0, 0, -r * 2.2), fm); f.position.set(x, y, z); f.visible = false; g.add(f); flames.push(f); }
  // jets underneath for going straight up
  const under = new THREE.Mesh(new THREE.ConeGeometry(1.2, 5, 16).rotateX(Math.PI).translate(0, -2.5, 0), fm); under.position.set(0, 1.2, -0.3); under.visible = false; g.add(under);
  return { g, flames, under, /** where the child sits */ seat: new THREE.Vector3(0, 3.75, 0.45) };
}
export type Ship = ReturnType<typeof shipModel>;

interface BaseTools extends FunTools { ask(title: string, icon: string, note: string): Promise<boolean | null>; reading(): boolean; onSpace(): void; hidePets(on: boolean): void }

export class SpaceBase {
  group = new THREE.Group();
  ship: Ship = shipModel();
  /** going up or coming down: the child sits in the ship */
  fly: 'up' | 'down' | null = null;
  private ft = 0; private t = 0; private quiz = false; private outT = 0; private talk = 0;
  private guards: { m: any; p: THREE.Vector3; home: THREE.Vector3; u: Usable }[] = [];
  private bar: THREE.Group; private barCol: any; private open = 0; private dish: THREE.Group; private lamps: THREE.Mesh;
  private uShip: Usable = { p: new THREE.Vector3(PAD.x, 7.2, PAD.z), reach: 6.5, verb: () => 'Climb into the spaceship', use: () => { void this.start(); } };
  get busy() { return this.fly != null || this.quiz; }
  private get allowed() { return !!this.k.learner()?.p.space?.in; }

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: BaseTools) {
    scene.add(this.group); this.group.name = 'spacebase'; const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), q = new Kit();
    const solid = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => { const c = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), body); noClimb.add(c.handle); return c; };
    const { x0, x1, z0, z1 } = BASE, Y = -0.3;
    // concrete, a road from the city to the gate and on to the pad, painted lines
    q.box(x1 - x0, 0.3, z1 - z0, 0x868b9f, BASE.x, Y + 0.12, BASE.z); solid(BASE.x, Y + 0.02, BASE.z, (x1 - x0) / 2, 0.25, (z1 - z0) / 2);
    q.box(x0 - 226, 0.14, 8, 0x5a5f74, (x0 + 226) / 2, Y + 0.1, GATE.z); for (let x = 232; x < x0 - 4; x += 8) q.box(3.4, 0.03, 0.3, 0xffe08a, x, Y + 0.19, GATE.z);
    q.box(44, 0.04, 8, 0x5a5f74, x0 + 22, Y + 0.29, GATE.z);
    q.cyl(13, 13.6, 0.5, 0x7d8296, PAD.x, Y + 0.3, PAD.z, {}, 40).cyl(11.4, 11.4, 0.04, 0xffc928, PAD.x, Y + 0.57, PAD.z, {}, 40).cyl(10.7, 10.7, 0.05, 0x7d8296, PAD.x, Y + 0.58, PAD.z, {}, 40); for (let i = 0; i < 12; i++) { const a = i * 0.5236; q.cyl(0.3, 0.35, 0.5, i % 2 ? 0xff5470 : 0xffffff, PAD.x + Math.cos(a) * 12.4, Y + 0.7, PAD.z + Math.sin(a) * 12.4); }
    { const c = world.createCollider(RAPIER.ColliderDesc.cylinder(0.27, 13.2).setTranslation(PAD.x, Y + 0.3, PAD.z), body); void c; }
    // the fence: posts, wires and a stripe on top
    const run = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 5), ry = Math.atan2(bx - ax, bz - az) - Math.PI / 2, mx = (ax + bx) / 2, mz = (az + bz) / 2; for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; q.cyl(0.13, 0.15, 5.2, 0x4a5068, x, 2.4, z, {}, 8).ball(0.24, i % 2 ? 0xff5470 : 0xffc928, x, 5.1, z); } for (const y of [0.9, 1.7, 2.5, 3.3, 4.1]) q.box(L, 0.05, 0.05, 0x8d94ad, mx, y, mz, { ry }); q.box(L, 0.32, 0.12, 0xffc928, mx, 4.75, mz, { ry }); solid(mx, 3, mz, Math.abs(bx - ax) / 2 + 0.2, 6, Math.abs(bz - az) / 2 + 0.2); };
    run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x1, z0, x1, z1); run(x0, z0, x0, GATE.z - GATE.half); run(x0, GATE.z + GATE.half, x0, z1);
    // gate towers, a guard hut, the hangar, lamp masts, fuel tanks
    for (const s of [-1, 1]) q.box(1.6, 6.4, 1.6, 0x4a5068, x0, 3, GATE.z + s * (GATE.half + 0.6)).box(2.0, 0.5, 2.0, 0xffc928, x0, 6.4, GATE.z + s * (GATE.half + 0.6)).ball(0.5, 0xff5470, x0, 7.0, GATE.z + s * (GATE.half + 0.6)); solid(x0, 3, GATE.z - 5.6, 0.8, 4, 0.8); solid(x0, 3, GATE.z + 5.6, 0.8, 4, 0.8);
    q.box(4, 3.2, 4, 0x6f8fe0, x0 + 6, 1.4, GATE.z + 10).box(4.6, 0.4, 4.6, 0xffffff, x0 + 6, 3.2, GATE.z + 10).box(2.4, 1.1, 0.1, 0x1b2a5a, x0 + 6, 1.9, GATE.z + 7.98); solid(x0 + 6, 1.4, GATE.z + 10, 2, 1.8, 2);
    { const hx = 440, hz = 181; q.box(34, 7, 18, 0xb4bacb, hx, 3.2, hz).add(new THREE.CylinderGeometry(9.4, 9.4, 34, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0), 0x7f9bf0, hx, 6.4, hz, { rx: -Math.PI / 2 + Math.PI / 2, sy: 0.55 }).box(16, 6, 0.2, 0x3b4468, hx, 2.9, hz - 9.05); for (let i = 0; i < 5; i++) q.box(15.6, 0.12, 0.1, 0x59648f, hx, 0.8 + i * 1.15, hz - 9.18); for (const e of [-1, 1]) q.box(1.2, 6.6, 0.4, 0xffc928, hx + e * 8.7, 3.1, hz - 9.1); solid(hx, 5, hz, 17, 6, 9); }
    for (let i = 0; i < 3; i++) { q.cyl(2.2, 2.2, 6, i === 1 ? 0xff8a3c : 0xc4c9d8, 478, 2.9, 118 + i * 6, {}, 20).ball(2.2, i === 1 ? 0xff8a3c : 0xc4c9d8, 478, 5.9, 118 + i * 6, { sy: 0.6 }).cyl(2.25, 2.25, 0.5, 0x3d5fe0, 478, 3.6, 118 + i * 6, {}, 20); solid(478, 3, 118 + i * 6, 2, 4, 2); }
    for (const [x, z] of [[404, 114], [404, 186], [480, 186], [470, 110]]) { q.cyl(0.2, 0.3, 11, 0x4a5068, x, 5.2, z).box(2.6, 1.2, 0.5, 0x4a5068, x, 10.8, z); solid(x, 5, z, 0.3, 6, 0.3); }
    // the launch tower beside the pad
    { const x = PAD.x, z = PAD.z - 10.5; for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) q.box(0.3, 15, 0.3, 0xff5470, x + a, 7.2, z + b - 3); for (let y = 1; y < 15; y += 2.2) q.box(3.1, 0.2, 3.1, y % 4 < 2 ? 0xffffff : 0xff5470, x, y, z - 3); q.cone(2.2, 2.4, 0xffc928, x, 16, z - 3, {}, 4); solid(x, 7, z - 3, 1.5, 8, 1.5); }
    // the radar's foot
    q.cyl(1.4, 2, 4, 0xb4bacb, 412, 1.8, 120).cyl(0.7, 0.7, 1.4, 0x4a5068, 412, 4.4, 120); solid(412, 2, 120, 1.6, 3, 1.6);
    const m = q.mesh(this.group, { roughness: 0.7 }); m.userData.noCollide = true;
    this.dish = new THREE.Group(); this.dish.position.set(412, 5.4, 120); this.group.add(this.dish); { const d = new Kit().add(new THREE.SphereGeometry(4, 24, 10, 0, Math.PI * 2, 0, 0.95), 0xffffff, 0, 0, -3.2, { rx: Math.PI / 2 + Math.PI, sy: 1 }).cyl(0.08, 0.08, 3.4, 0x4a5068, 0, 0.4, 1.2, { rx: Math.PI / 2 }).ball(0.4, 0xff5470, 0, 0.4, 2.9); const dm = d.mesh(this.dish, { side: THREE.DoubleSide }); dm.rotation.x = -0.5; dm.position.y = 1.4; }
    this.lamps = new THREE.Mesh(new Kit().box(2.2, 0.8, 0.1, 0xffffff, 404, 10.8, 114.3).box(2.2, 0.8, 0.1, 0xffffff, 404, 10.8, 185.7).box(2.2, 0.8, 0.1, 0xffffff, 480, 10.8, 185.7).box(2.2, 0.8, 0.1, 0xffffff, 470, 10.8, 110.3).geo(), new THREE.MeshBasicMaterial({ color: 0xe8e2c0 })); this.group.add(this.lamps);
    const sign = (t: string, bg: string, fg: string, w: number, h: number, x: number, y: number, z: number, ry: number) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(t, bg, fg), roughness: 0.6 })); s.position.set(x, y, z); s.rotation.y = ry; this.group.add(s); };
    sign('TOP SECRET', '#c92a2a', '#ffffff', 6, 1.5, x0 - 0.3, 3, 132, -Math.PI / 2); sign('NO PEEKING!', '#ffc928', '#23305a', 6, 1.5, x0 - 0.3, 3, 168, -Math.PI / 2); sign('NOT A SPACESHIP', '#23305a', '#ffd23f', 11, 2.0, 440, 7.0, 171.7, Math.PI); { const b = new Kit().box(0.3, 1.8, 11, 0x3d5fe0, x0, 7.6, GATE.z); b.mesh(this.group); } sign('SPACE BASE', '#3d5fe0', '#ffffff', 9, 1.4, x0 - 0.2, 7.6, GATE.z, -Math.PI / 2);
    // the striped bar that lifts
    this.bar = new THREE.Group(); this.bar.position.set(x0, 1.4, GATE.z - GATE.half); this.group.add(this.bar); { const b = new Kit(); for (let i = 0; i < 10; i++) b.box(0.3, 0.34, 1.0, i % 2 ? 0xff5470 : 0xffffff, 0, 0, 0.5 + i); for (let i = 0; i < 9; i++) b.box(0.1, 1.3, 0.12, 0xffffff, 0, -0.7, 0.9 + i); b.mesh(this.bar); }
    this.barCol = solid(x0, 3, GATE.z, 0.4, 5, GATE.half);
    // the ship on its pad
    this.ship.g.position.set(PAD.x, Y + 0.6, PAD.z); this.ship.g.rotation.y = -Math.PI / 2; this.group.add(this.ship.g); solid(PAD.x, 3.0, PAD.z, 3.6, 1.6, 2.0);
    // the two guards
    ([{ color: 0x5b7fd8, shape: 'pear', eyes: 1, iris: 0x2f9e44, top: 'horns', teeth: 'fang', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.25 }, { color: 0xe08a4a, shape: 'bean', eyes: 3, iris: 0x7048e8, top: 'stalks', teeth: 'one', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.05 }] as any[]).forEach((spec, i) => {
      const gm = makeMonster(spec); gm.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(gm.g); const p = new THREE.Vector3(x0 - 2.4, Y + 0.16, GATE.z + (i ? 2.4 : -2.4));
      this.guards.push({ m: gm, p, home: p.clone(), u: { p: new THREE.Vector3(), reach: 4.2, verb: () => 'Talk to the guards', name: 'guards', use: () => { void this.halt(); } } });
    });
  }

  /** The kid changed: is the gate open for this one? */
  load() { this.open = this.allowed ? 1 : 0; this.barCol.setEnabled(!this.allowed); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy || Math.abs(p.x - BASE.x) > 70 || Math.abs(p.z - BASE.z) > 60) return null;
    for (const g of this.guards) { const d = Math.hypot(g.p.x - p.x, g.p.z - p.z) - 0.8; if (d < g.u.reach) { g.u.p.copy(g.p).add(new THREE.Vector3(0, 3.1 * g.m.size, 0)); return { u: g.u, d }; } }
    const d = Math.hypot(PAD.x - p.x, PAD.z - p.z); return d < this.uShip.reach && p.y < 4 ? { u: this.uShip, d: d - 3 } : null;
  }
  private card(pic: string, text: string, opts: string[], spoken = text) { return this.k.ui.story(pic, `<p style="font-size:27px;font-weight:700;margin:6px 0">${text}</p>`, opts.map((t) => ({ text: t })), spoken.replace(/<[^>]+>/g, ' ')); }
  private voice(i: number, text: string, secs = 3) { const m = this.guards[i].m; say(text, monsterVoice(m.seed, m.size)); this.k.ui.toast(text, secs); this.talk = secs; }

  // ---------- the guards ----------
  private async halt() {
    if (this.quiz) return;
    if (this.allowed) { this.voice((Math.random() * 2) | 0, pick(['Go right in, Captain!', 'Nice weather for a rocket. I mean, there is no rocket!', 'Bring me back a moon rock!', 'I still think you are a pizza person.'])); return; }
    this.quiz = true;
    try {
      const i = await this.card('💂', '"HALT! Nobody gets in! There is NO spaceship here!" What is your trick?', ['🍕 "Pizza for the guards!"', '🥸 "I am the space inspector."', '🐔 "Look! A giant chicken!"']);
      const L = this.k.learner(); if (!L) return;
      if (i === 0) { this.voice(0, 'Pizza? Is it the cheesy kind?', 2.6); await wait(2.7); this.voice(1, 'I love pizza! But real pizza people are very clever.', 3); }
      else if (i === 1) { this.voice(1, 'Oh no! The inspector! Hide the sandwich!', 2.6); await wait(2.7); this.voice(0, 'Wait. Real inspectors are very clever. Prove it!', 3); }
      else { this.spin = 2.6; this.voice(0, 'WHERE? Where is the chicken?', 2.6); await wait(2.7); this.voice(1, 'Hey! That was a trick! Only clever people do tricks.', 3); }
      await wait(2.9); let right = 0, note = 'Guard question 1 of 3';
      while (right < 3) { const r = await this.k.ask('The guards ask', '💂', note); if (r === null) { this.voice(0, 'Come back when you are ready!', 2.5); return; } if (r) { right++; note = `Guard question ${right + 1} of 3`; } else note = 'Hmm! Try this one!'; }
      stopVoice(); L.p.space = { ...(L.p.space ?? { trips: 0 }), in: true }; L.save(); this.k.sp.burst(new THREE.Vector3(GATE.x, 3, GATE.z), 70, undefined, 6, 0.15, -2); this.barCol.setEnabled(false);
      this.voice(0, 'So clever! Okay, go in. But do NOT touch the spaceship!', 4); await wait(2.2); this.voice(1, 'You said there was no spaceship!', 2.6);
    } finally { this.quiz = false; }
  }
  private spin = 0;

  // ---------- how do you fly this thing? ----------
  private async start() {
    if (this.quiz || !this.k.learner()) return; this.quiz = true;
    try {
      const reading = this.k.reading(), oops = ['Bzzt! The windshield wipers go swish swish.', 'Honk! That was the horn.', 'Pffft! The ship burped.', 'Splat! That button makes ketchup.'];
      const step = async (pic: string, clue: string, opts: string[], ok: number, yes: string) => {
        for (;;) { const i = await this.card(pic, clue, [...opts, '🚪 Climb out']); if (i === opts.length) return false; if (i === ok) { this.k.sp.burst(this.ship.g.position.clone().add(new THREE.Vector3(0, 5, 0)), 30, [0x7bff9b, 0xffffff], 3, 0.12, -1); this.k.ui.toast(yes, 2); say(yes); await wait(1.3); return true; } const o = pick(oops); this.k.ui.toast(o, 2); say(o, monsterVoice(71, 0.5)); this.k.cam.kick(0.06, 0.3); await wait(1.8); }
      };
      // 1: find the start button from two clues
      const cols = shuffle([['🔴', 'red', 'round'], ['🟥', 'red', 'square'], ['🔵', 'blue', 'round'], ['🟦', 'blue', 'square'], ['🟢', 'green', 'round'], ['🟩', 'green', 'square']]).slice(0, 4), c = cols[0], opts = shuffle(cols.map((x) => x[0]));
      if (!await step('📖', `The book says: "Press the start button. It is ${c[2]}. It is ${c[1]}."`, opts.map((o) => `<span style="font-size:44px">${o}</span>`), opts.indexOf(c[0]), 'Hummmm! The engine is on!')) return;
      // 2: the fuel dial (a pattern for math, a first sound for reading)
      if (reading) { const [w, ok, a, b] = pick([['rocket', 'rain', 'moon', 'sun'], ['moon', 'milk', 'star', 'red'], ['star', 'stop', 'moon', 'bug'], ['ship', 'shop', 'top', 'cat'], ['planet', 'plug', 'fish', 'dog']]), o = shuffle([ok, a, b]); if (!await step('⛽', `The fuel tank opens with a word that starts like <b>${w}</b>.`, o, o.indexOf(ok), 'Glug glug glug! The tank is full!')) return; }
      else { const s = pick([[3, 6, 12, 24], [5, 10, 20, 40], [100, 90, 80, 70], [4, 9, 14, 19], [2, 6, 18, 54], [81, 27, 9, 3]]), a = s[3], o = shuffle([a, a + (a > 30 ? 10 : 2), Math.max(1, a - (a > 30 ? 6 : 1))].filter((v, i, z) => z.indexOf(v) === i)); if (!await step('⛽', `The fuel dial shows a pattern: <b>${s[0]}, ${s[1]}, ${s[2]}, ?</b> What comes next?`, o.map(String), o.indexOf(a), 'Glug glug glug! The tank is full!')) return; }
      // 3: remember the lights
      const L3 = ['🔴', '🟡', '🟢', '🔵'], seq = shuffle([...L3]).slice(0, reading ? 3 : 4), mix = () => { for (;;) { const m = shuffle([...seq]); if (m.join() !== seq.join()) return m; } }, w1 = mix(); let w2 = mix(); if (seq.length > 2) while (w2.join() === w1.join()) w2 = mix(); const os = shuffle([seq, w1, w2]);
      this.k.ui.toast(seq.join('  '), 4); say('Remember the lights!'); await wait(4.4);
      if (!await step('🚦', 'Which lights did you see?', os.map((x) => `<span style="font-size:34px">${x.join('')}</span>`), os.indexOf(seq), 'All systems go!')) return;
      this.launch();
    } finally { this.quiz = false; }
  }
  private launch() { const P = this.k.player; this.fly = 'up'; this.ft = 0; this.k.hidePets(true); P.setSolid(false); P.wheels = null; this.k.cam.yaw = Math.PI * 0.75; this.k.cam.manualT = 0; this.k.ui.toast('3', 0.9); say('Three. Two. One. Blast off!', { rate: 0.9, pitch: 0.8 }); setTimeout(() => this.k.ui.toast('2', 0.9), 900); setTimeout(() => this.k.ui.toast('1', 0.9), 1800); setTimeout(() => this.k.ui.toast('🚀 BLAST OFF!', 2.5), 2700); }
  /** Back from space: the ship comes down onto the pad with the child in it. */
  land() { this.fly = 'down'; this.ft = 0; this.k.player.setSolid(false); this.k.cam.yaw = Math.PI * 0.75; this.k.cam.pitch = 0.3; this.k.cam.manualT = 0; this.seat(0.1); { const s = this.k.player.seat!; this.k.cam.snap(new THREE.Vector3(s.x, s.y, s.z), Math.PI * 0.75); }; }

  private seat(dt: number) {
    const s = this.ship, P = this.k.player, up = this.fly === 'up', T = up ? 7.5 : 6; this.ft += dt; const u = Math.min(1, this.ft / T);
    const h = up ? (this.ft < 2.7 ? 0 : Math.pow((this.ft - 2.7) / 4.8, 2.4) * 230) : Math.pow(1 - u, 2.2) * 150;
    const sh = up && this.ft < 5 ? 0.05 : up ? 0.02 : 0.01; s.g.position.set(PAD.x + (Math.random() - 0.5) * sh, 0.3 + h, PAD.z + (Math.random() - 0.5) * sh); s.g.rotation.set(0, -Math.PI / 2, 0); s.under.visible = up ? this.ft > 1 : u < 0.97; s.under.scale.set(1, (up ? Math.min(1.6, (this.ft - 1) * 0.6) : 0.8) * (0.85 + Math.random() * 0.3), 1);
    const q = s.seat.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2).add(s.g.position); P.seat = { x: q.x, y: q.y, z: q.z, facing: -Math.PI / 2 };
    if (s.under.visible && h < 60) { if (Math.random() < 0.6) this.k.fx.dust(new THREE.Vector3(PAD.x + (Math.random() - 0.5) * 16, 0.6, PAD.z + (Math.random() - 0.5) * 16), 1.3, 0xffffff); if (Math.random() < 0.5) this.k.sp.burst(new THREE.Vector3(PAD.x, 1 + h, PAD.z), 3, [0xffa53a, 0xffe08a], 7, 0.3, -3); if (Math.random() < 0.1) this.k.cam.kick(0.07, 0.3); }
    if (u >= 1) {
      this.fly = null; s.under.visible = false; s.g.position.set(PAD.x, 0.3, PAD.z);
      if (up) this.k.onSpace(); else { P.seat = null; P.hopTo(new THREE.Vector3(PAD.x - 6.5, 0.4, PAD.z), 0.8, 1.6); setTimeout(() => P.setSolid(true), 900); this.k.hidePets(false); this.k.sp.burst(new THREE.Vector3(PAD.x, 5, PAD.z), 80, undefined, 7, 0.16, -2); this.voice(0, 'You went to SPACE? What spaceship? I saw nothing!', 4); }
    }
  }
  step(dt: number) { if (this.fly) this.seat(dt); }

  update(dt: number, kid: THREE.Vector3, onFoot: boolean) {
    this.t += dt; const d = Math.hypot(kid.x - BASE.x, kid.z - BASE.z); this.group.visible = d < 620 || !!this.fly; if (!this.group.visible) return; this.talk -= dt; this.spin -= dt;
    this.dish.rotation.y += dt * 0.5; const want = this.allowed ? 1 : 0; this.open += Math.sign(want - this.open) * Math.min(Math.abs(want - this.open), dt * 0.8); this.bar.rotation.x = -this.open * 1.45;
    if (d < 160) this.guards.forEach((g, i) => { const near = Math.hypot(kid.x - g.p.x, kid.z - g.p.z) < 13; const side = this.allowed ? 1.6 : 0; g.p.z = g.home.z + (i ? 1 : -1) * side * this.open; const f = this.spin > 0 ? this.t * 9 : near ? Math.atan2(kid.x - g.p.x, kid.z - g.p.z) : -Math.PI / 2; g.m.g.rotation.y += Math.atan2(Math.sin(f - g.m.g.rotation.y), Math.cos(f - g.m.g.rotation.y)) * Math.min(1, dt * 6); g.m.g.position.copy(g.p); g.m.g.scale.setScalar(g.m.size * 0.8);
      poseMonster(g.m, this.t + i * 2, { emo: this.spin > 0 ? 'wow' : this.allowed ? 'happy' : 'brave', talk: this.talk > 0 ? Math.abs(Math.sin(this.t * 12)) * 0.7 : 0, waveR: this.allowed && near ? Math.max(0, Math.sin(this.t * 4)) : 0, hop: this.spin > 0 ? Math.abs(Math.sin(this.t * 9)) * 0.2 : 0, lookAt: near ? [kid.x, kid.y + 1.2, kid.z] : undefined }); });
    // no way round the guards: over the fence bounces you back out
    this.outT -= dt; if (!this.allowed && !this.busy && kid.x > BASE.x0 + 0.6 && kid.x < BASE.x1 && kid.z > BASE.z0 && kid.z < BASE.z1 && kid.y < 45 && onFoot) { const P = this.k.player; P.teleport(BASE.x0 - 8, 0.2, GATE.z, Math.PI / 2); P.bounce(6); if (this.outT <= 0) { this.outT = 3; this.voice(0, 'Hey! No sneaking! Come and talk to us first!', 3); } }
  }
}
