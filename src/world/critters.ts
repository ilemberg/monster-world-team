// Little creatures out in nature: smiling snakes that wriggle along, scorpions that dance with
// clacking claws, ladybugs, beetles, caterpillars and dragonflies. Nobody bites. They live
// wherever the child is: when one is left behind, it turns up again somewhere ahead.
// The desert has the most snakes and scorpions.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Usable } from './interiors';
import type { Sparkles } from '../fx/sparkles';
import { say, monsterVoice } from '../audio/voice';
import { heightAt, slopeAt, inDesert, inWild, snowAt } from './terrain';

const SNAKES = 6, SEG = 18, SCORPS = 5, BUGS = 26, CATS = 6, CSEG = 6, FLIES = 10;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const lerpA = (a: number, b: number, u: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

interface Snake { p: THREE.Vector3; f: number; want: number; trail: THREE.Vector3[]; t: number; hi: number; size: number; grow: number; on: boolean; c: number }
interface Scorp { g: THREE.Group; claws: THREE.Mesh[]; tail: THREE.Mesh; p: THREE.Vector3; f: number; want: number; t: number; hi: number; grow: number; on: boolean; go: number }
interface Bug { x: number; z: number; y: number; f: number; t: number; fly: number; on: boolean; c: number; grow: number; stop: number }

const SNAKE_COL: [number, number][] = [[0x58c86a, 0xffe14d], [0xff7ab8, 0xfff3dc], [0x4db8ff, 0xffffff], [0xff9f1c, 0xff4d5e], [0xb388ff, 0x7be0ff], [0xffd23f, 0x3fae4a]];
const HISS = ['Sssss-hello!', 'Ssss-super day!', 'You are ssso nice!', 'I like your ssshoes!', 'Want to sssslide with me?'];
const CLACK = ['Click clack! Dance with me!', 'Clack clack! Hello!', 'My tail is a disco ball!', 'Click! Click! Party time!'];

export class Critters {
  group = new THREE.Group();
  private snakes: Snake[] = []; private seg: THREE.InstancedMesh; private heads: THREE.InstancedMesh; private tongues: THREE.InstancedMesh;
  private scorps: Scorp[] = [];
  private bugs: Bug[] = []; private bugM: THREE.InstancedMesh; private shellM: THREE.InstancedMesh;
  private cats: Bug[] = []; private catM: THREE.InstancedMesh; private catH: THREE.InstancedMesh;
  private flies: { p: THREE.Vector3; v: THREE.Vector3; to: THREE.Vector3; t: number; on: boolean }[] = []; private flyB: THREE.InstancedMesh; private flyW: THREE.InstancedMesh;
  private t = 0; private k = 0;
  private near: Snake | Scorp | null = null;
  private u: Usable = { p: new THREE.Vector3(), reach: 2.8, verb: () => 'Say hi', use: () => this.hi() };
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private s = new THREE.Vector3(); private v = new THREE.Vector3();

  /** `okAt`: is this wild ground (not the city, a road, water or a runway)? */
  constructor(scene: THREE.Scene, private sp: Sparkles, private okAt: (x: number, z: number) => boolean) {
    scene.add(this.group); this.group.name = 'critters';
    const im = (g: THREE.BufferGeometry, n: number, o: THREE.MeshStandardMaterialParameters = {}, shadow = true) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.55, ...o }), n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = n; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.group.add(m); return m; };
    // snakes: a row of balls, and a head with big eyes and a smile
    this.seg = im(new THREE.SphereGeometry(1, 12, 8), SNAKES * SEG);
    const face = new Kit().ball(1, 0xffffff, 0, 0, 0.25, { sx: 1.25, sy: 0.9, sz: 1.5 });
    for (const s of [-1, 1]) face.ball(0.48, 0xffffff, s * 0.62, 0.72, 0.6).ball(0.26, 0x14142c, s * 0.66, 0.78, 0.98).ball(0.09, 0xffffff, s * 0.6, 0.92, 1.18).ball(0.09, 0x14142c, s * 0.25, 0.15, 1.72);
    face.add(new THREE.TorusGeometry(0.62, 0.07, 6, 16, Math.PI), 0x14142c, 0, 0.0, 1.32, { rx: Math.PI / 2 + 0.5 });
    this.heads = im(face.geo(), SNAKES, { vertexColors: true, roughness: 0.4 });
    this.tongues = im(new Kit().box(0.14, 0.05, 0.9, 0xff4d6d, 0, 0, 0.45).box(0.1, 0.05, 0.35, 0xff4d6d, 0.12, 0, 1.0, { ry: 0.5 }).box(0.1, 0.05, 0.35, 0xff4d6d, -0.12, 0, 1.0, { ry: -0.5 }).geo(), SNAKES, { vertexColors: true }, false);
    const c = new THREE.Color();
    for (let i = 0; i < SNAKES; i++) {
      const [a, b] = SNAKE_COL[i];
      for (let k = 0; k < SEG; k++) this.seg.setColorAt(i * SEG + k, c.set(k % 4 < 2 ? a : b));
      this.heads.setColorAt(i, c.set(a).lerp(new THREE.Color(0xffffff), 0.15));
      this.snakes.push({ p: new THREE.Vector3(1e5, 0, 0), f: 0, want: 0, trail: Array.from({ length: 90 }, () => new THREE.Vector3(1e5, 0, 0)), t: Math.random() * 9, hi: 0, size: rnd(0.8, 1.3), grow: 0, on: false, c: i });
    }
    // scorpions
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    const cols = [0xff8a3c, 0xe85d9a, 0x8a5cff, 0x2ec4b6, 0xe0524a];
    for (let i = 0; i < SCORPS; i++) {
      const col = cols[i], dk = c.set(col).multiplyScalar(0.6).getHex(), g = new THREE.Group(), body = new Kit();
      body.ball(0.42, col, 0, 0.32, 0.12, { sx: 1, sy: 0.6, sz: 1.1 }).ball(0.36, col, 0, 0.32, -0.32, { sx: 0.95, sy: 0.6, sz: 1 });
      for (let q = 0; q < 3; q++) body.add(new THREE.TorusGeometry(0.33 - q * 0.02, 0.035, 6, 16, Math.PI), dk, 0, 0.32, 0.05 - q * 0.22, { sy: 0.66 });
      for (const s of [-1, 1]) { body.ball(0.17, 0xffffff, s * 0.18, 0.62, 0.38).ball(0.09, 0x14142c, s * 0.19, 0.65, 0.52).cyl(0.03, 0.03, 0.2, dk, s * 0.18, 0.48, 0.34); for (let q = 0; q < 3; q++) body.cyl(0.035, 0.03, 0.42, dk, s * 0.5, 0.28, 0.2 - q * 0.28, { rz: s * 1.0 }).cyl(0.03, 0.015, 0.34, dk, s * 0.73, 0.14, 0.2 - q * 0.28, { rz: -s * 0.35 }); }
      body.add(new THREE.TorusGeometry(0.13, 0.022, 6, 14, Math.PI), 0x14142c, 0, 0.36, 0.53, { rz: Math.PI, rx: 0.2 });
      const mesh = (k2: Kit, p: THREE.Object3D) => { const m = new THREE.Mesh(k2.geo(), mat); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
      mesh(body, g);
      const claws = [-1, 1].map((s) => { const m = mesh(new Kit().cyl(0.055, 0.055, 0.42, dk, s * 0.1, 0, 0.18, { rx: Math.PI / 2, ry: s * 0.5 }).ball(0.2, col, s * 0.24, 0, 0.5, { sx: 0.8, sy: 0.6, sz: 1.1 }).cone(0.09, 0.32, col, s * 0.15, 0, 0.76, { rx: Math.PI / 2, rz: s * 0.2 }, 8).cone(0.09, 0.32, col, s * 0.34, 0, 0.74, { rx: Math.PI / 2, rz: -s * 0.2 }, 8), g); m.position.set(s * 0.32, 0.34, 0.38); return m; });
      const tk = new Kit(); for (let q = 0; q < 6; q++) { const a = q * 0.42; tk.ball(0.17 - q * 0.013, q % 2 ? dk : col, 0, 0.05 + Math.sin(a) * 0.62, -0.1 - (1 - Math.cos(a)) * 0.38 + (q > 3 ? (q - 3) * 0.12 : 0)); } tk.ball(0.15, 0xffe14d, 0, 0.74, -0.14).cone(0.06, 0.2, 0xffffff, 0, 0.72, 0.03, { rx: Math.PI / 2 });
      const tail = mesh(tk, g); tail.position.set(0, 0.36, -0.55);
      g.visible = false; this.group.add(g);
      this.scorps.push({ g, claws, tail, p: new THREE.Vector3(1e5, 0, 0), f: 0, want: 0, t: Math.random() * 9, hi: 0, grow: 0, on: false, go: 0 });
    }
    // ladybugs and beetles: a coloured shell over a dark body with spots and eyes
    this.shellM = im(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.8, 1.2), BUGS, { roughness: 0.2 });
    const bk = new Kit().ball(0.13, 0x1b1b2f, 0, 0.03, 0.02, { sy: 0.6, sz: 1.25 }).ball(0.08, 0x1b1b2f, 0, 0.05, 0.19);
    for (const s of [-1, 1]) { bk.ball(0.042, 0xffffff, s * 0.05, 0.1, 0.24).ball(0.022, 0x14142c, s * 0.05, 0.11, 0.275).cyl(0.006, 0.006, 0.12, 0x1b1b2f, s * 0.05, 0.16, 0.24, { rz: -s * 0.4 }, 5); for (let q = 0; q < 3; q++) bk.ball(0.032, 0x1b1b2f, s * 0.085, 0.108 - q * 0.004, 0.09 - q * 0.085, { sy: 0.5 }).cyl(0.01, 0.01, 0.12, 0x1b1b2f, s * 0.16, 0.0, 0.08 - q * 0.08, { rz: s * 1.0 }, 4); }
    this.bugM = im(bk.geo(), BUGS, { vertexColors: true, roughness: 0.4 }, false);
    const SH = [0xff3b3b, 0xff3b3b, 0xffa51f, 0x3bd16f, 0x3d8bff, 0xb05cff, 0xffd23f];
    for (let i = 0; i < BUGS; i++) { this.shellM.setColorAt(i, c.set(SH[i % SH.length])); this.bugs.push({ x: 1e5, z: 0, y: 0, f: Math.random() * 6, t: Math.random() * 9, fly: 0, on: false, c: i, grow: 0, stop: 0 }); }
    // caterpillars
    this.catM = im(new THREE.SphereGeometry(0.11, 10, 8), CATS * CSEG);
    this.catH = im(new Kit().ball(0.14, 0xffffff, 0, 0, 0).ball(0.05, 0xffffff, 0.06, 0.05, 0.11).ball(0.05, 0xffffff, -0.06, 0.05, 0.11).ball(0.026, 0x14142c, 0.06, 0.055, 0.15).ball(0.026, 0x14142c, -0.06, 0.055, 0.15).cyl(0.008, 0.008, 0.16, 0x3a2a4a, 0.06, 0.18, 0, { rz: -0.4 }, 5).cyl(0.008, 0.008, 0.16, 0x3a2a4a, -0.06, 0.18, 0, { rz: 0.4 }, 5).ball(0.03, 0xffd23f, 0.09, 0.26, 0).ball(0.03, 0xffd23f, -0.09, 0.26, 0).geo(), CATS, { vertexColors: true }, false);
    for (let i = 0; i < CATS; i++) { for (let k = 0; k < CSEG; k++) this.catM.setColorAt(i * CSEG + k, c.set([[0x9be15d, 0xffe14d], [0xff9ecb, 0xffffff], [0x7fd8ff, 0xffc44d]][i % 3][k % 2])); this.catH.setColorAt(i, c.set([0x7bcf45, 0xff7ab8, 0x55bdf0][i % 3])); this.cats.push({ x: 1e5, z: 0, y: 0, f: Math.random() * 6, t: Math.random() * 9, fly: 0, on: false, c: i, grow: 0, stop: 0 }); }
    // dragonflies: a thin bright body and four see-through wings
    this.flyB = im(new Kit().cyl(0.035, 0.018, 0.55, 0xffffff, 0, 0, -0.2, { rx: Math.PI / 2 }, 6).ball(0.07, 0xffffff, 0, 0, 0.05).ball(0.06, 0x14142c, 0.05, 0.03, 0.13).ball(0.06, 0x14142c, -0.05, 0.03, 0.13).geo(), FLIES, { vertexColors: true, roughness: 0.25 }, false);
    const wing = new THREE.CircleGeometry(0.2, 10).rotateX(-Math.PI / 2).scale(1.3, 1, 0.35), wg = [wing.clone().translate(0.26, 0, 0.06), wing.clone().translate(0.24, 0, -0.1), wing.clone().translate(-0.26, 0, 0.06), wing.clone().translate(-0.24, 0, -0.1)];
    const wk = new Kit(); wg.forEach((w) => wk.add(w, 0xe6fbff));
    this.flyW = im(wk.geo(), FLIES, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, roughness: 0.1 }, false);
    for (let i = 0; i < FLIES; i++) { this.flyB.setColorAt(i, c.set([0x2ec4b6, 0xff5d73, 0x3d8bff, 0xffc928, 0xb05cff][i % 5])); this.flies.push({ p: new THREE.Vector3(1e5, 0, 0), v: new THREE.Vector3(), to: new THREE.Vector3(), t: 0, on: false }); }
  }

  /** a spot of wild ground, a little way off from the child */
  private spot(kid: THREE.Vector3, r0: number, r1: number): THREE.Vector3 | null {
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = rnd(r0, r1), x = kid.x + Math.cos(a) * r, z = kid.z + Math.sin(a) * r; if (this.okAt(x, z) && !(inWild(x, z) && snowAt(x, z) > 0.5) && slopeAt(x, z) < 0.25) return new THREE.Vector3(x, heightAt(x, z), z); }
    return null;
  }
  private put(im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx) { this.m4.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sx, sy, sz)); im.setMatrixAt(i, this.m4); }

  private hi() {
    const n = this.near; if (!n) return;
    n.hi = 3.2; this.sp.burst(n.p.clone().setY(n.p.y + 1), 20, [0xff5d8a, 0xffd1e0, 0xffe14d], 2.4, 0.1, 0.5);
    if ('trail' in n) say(HISS[(Math.random() * HISS.length) | 0], monsterVoice(31 + n.c, 0.7)); else say(CLACK[(Math.random() * CLACK.length) | 0], monsterVoice(53, 0.55));
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    this.near = null; let bd = this.u.reach;
    for (const n of [...this.snakes, ...this.scorps]) if (n.on && n.hi <= 0) { const d = Math.hypot(n.p.x - p.x, n.p.z - p.z); if (d < bd && Math.abs(n.p.y - p.y) < 2) { bd = d; this.near = n; } }
    if (!this.near) return null;
    this.u.p.copy(this.near.p).setY(this.near.p.y + 1.5); return { u: this.u, d: bd };
  }

  /** what is out right now, for the binoculars: which kind, where, how big */
  *out(): Generator<[string, number, number, number, number]> {
    for (const s of this.snakes) if (s.on) yield ['snake', s.p.x, s.p.y + 0.4, s.p.z, 0.5];
    for (const s of this.scorps) if (s.on) yield ['scorpion', s.p.x, s.p.y + 0.4, s.p.z, 0.5];
    for (const b of this.bugs) if (b.on) yield ['ladybug', b.x, heightAt(b.x, b.z) + 0.1, b.z, 0.15];
    for (const b of this.cats) if (b.on) yield ['caterpillar', b.x, heightAt(b.x, b.z) + 0.15, b.z, 0.25];
    for (const f of this.flies) if (f.on) yield ['dragonfly', f.p.x, f.p.y, f.p.z, 0.25];
  }

  update(dt: number, kid: THREE.Vector3, show: boolean) {
    this.t += dt; this.k++;
    const wild = show && kid.y < 160 && (Math.abs(kid.x) > 215 || Math.abs(kid.z) > 215), any = wild || this.snakes.some((s) => s.on);
    this.group.visible = any; if (!any) return;
    const desert = inDesert(kid.x, kid.z), far = 48;
    // ---------- snakes ----------
    this.snakes.forEach((s, i) => {
      const wantOn = wild && (desert || i < 3);
      const d = Math.hypot(s.p.x - kid.x, s.p.z - kid.z);
      if (s.on && (d > far || !wantOn)) { s.grow -= dt * 2; if (s.grow <= 0 || d > far * 1.6) s.on = false; }
      if (!s.on) {
        if (wantOn && (this.k + i * 7) % 40 === 0) { const q = this.spot(kid, 14, 38); if (q) { s.p.copy(q); s.on = true; s.grow = 0; s.f = s.want = Math.random() * 6.28; s.trail.forEach((t, k) => t.set(q.x - Math.sin(s.f) * k * 0.05, q.y, q.z - Math.cos(s.f) * k * 0.05)); } }
        if (!s.on) { for (let k = 0; k < SEG; k++) this.put(this.seg, i * SEG + k, 0, -50, 0, 0, 0, 0, 0); this.put(this.heads, i, 0, -50, 0, 0, 0, 0, 0); this.put(this.tongues, i, 0, -50, 0, 0, 0, 0, 0); return; }
      }
      s.grow = Math.min(1, s.grow + dt * (d > far ? 0 : 1.2)); s.t += dt; s.hi = Math.max(0, s.hi - dt);
      const near = d < 3.4 || s.hi > 0, sp = near ? 0 : 1.3 + Math.sin(s.t * 0.4 + i) * 0.7;
      if (Math.random() < dt * 0.5) s.want = s.f + rnd(-1.2, 1.2);
      if (!this.okAt(s.p.x + Math.sin(s.want) * 3, s.p.z + Math.cos(s.want) * 3) || slopeAt(s.p.x + Math.sin(s.want) * 2, s.p.z + Math.cos(s.want) * 2) > 0.3) s.want += 1.4;
      s.f = lerpA(s.f, near ? Math.atan2(kid.x - s.p.x, kid.z - s.p.z) : s.want, Math.min(1, dt * 2));
      if (sp > 0.05) {
        const wig = Math.cos(s.t * 5) * 0.85, h = s.f + wig; s.p.x += Math.sin(h) * sp * dt; s.p.z += Math.cos(h) * sp * dt;
        const l = s.trail[0]; if (Math.hypot(l.x - s.p.x, l.z - s.p.z) > 0.05) { const o = s.trail.pop()!; o.set(s.p.x, heightAt(s.p.x, s.p.z), s.p.z); s.trail.unshift(o); }
      }
      s.p.y = heightAt(s.p.x, s.p.z);
      const g = s.grow * s.size, up = (near ? 1 : 0.25) * 0.75 * g, r0 = 0.17 * g, sway = Math.sin(this.t * (s.hi > 0 ? 9 : 3) + i) * (s.hi > 0 ? 0.22 : 0.07);
      for (let k = 0; k < SEG; k++) {
        const t = s.trail[Math.min(89, k * 5)], u = k / SEG, lift = Math.max(0, 1 - k / 5), r = r0 * (1 - u * u * 0.75);
        this.put(this.seg, i * SEG + k, t.x + Math.cos(s.f) * sway * lift, t.y + r * 0.8 + up * lift * lift, t.z - Math.sin(s.f) * sway * lift, 0, 0, 0, r, r, r * 1.05);
      }
      const hx = s.p.x + Math.sin(s.f) * 0.08 + Math.cos(s.f) * sway, hz = s.p.z + Math.cos(s.f) * 0.08 - Math.sin(s.f) * sway, hy = s.p.y + r0 + up;
      this.put(this.heads, i, hx, hy, hz, near ? -0.15 : 0.05, s.f + (sp > 0 ? Math.cos(s.t * 5) * 0.3 : 0), sway * 1.2, r0 * 1.05);
      const lick = Math.max(0, Math.sin(this.t * 2.3 + i * 2)); this.put(this.tongues, i, hx + Math.sin(s.f) * r0 * 1.7, hy - r0 * 0.15, hz + Math.cos(s.f) * r0 * 1.7, 0.1 + Math.sin(this.t * 30) * 0.15 * lick, s.f, 0, r0 * lick, r0, r0 * lick);
    });
    // ---------- scorpions ----------
    this.scorps.forEach((s, i) => {
      const wantOn = wild && (desert || i < 2), d = Math.hypot(s.p.x - kid.x, s.p.z - kid.z);
      if (s.on && (d > far || !wantOn)) { s.on = false; s.g.visible = false; }
      if (!s.on) { if (!wantOn || (this.k + i * 9) % 40) return; const q = this.spot(kid, 12, 32); if (!q) return; s.p.copy(q); s.on = true; s.grow = 0; s.f = s.want = Math.random() * 6.28; s.g.visible = true; }
      s.grow = Math.min(1, s.grow + dt * 1.5); s.t += dt; s.hi = Math.max(0, s.hi - dt); s.go -= dt; if (s.go < -2.5) { s.go = rnd(1, 3); s.want = s.f + rnd(-1.5, 1.5); if (!this.okAt(s.p.x + Math.sin(s.want) * 4, s.p.z + Math.cos(s.want) * 4)) s.want += Math.PI; }
      const near = d < 3.4 || s.hi > 0, moving = !near && s.go > 0; s.f = lerpA(s.f, near ? Math.atan2(kid.x - s.p.x, kid.z - s.p.z) : s.want, Math.min(1, dt * 4));
      let side = 0; if (moving) { const x = s.p.x + Math.sin(s.f) * dt * 1.6, z = s.p.z + Math.cos(s.f) * dt * 1.6; if (this.okAt(x, z)) { s.p.x = x; s.p.z = z; } } else if (s.hi > 0) side = Math.sin(s.t * 7) * 0.35;
      s.p.y = heightAt(s.p.x, s.p.z);
      const hop = s.hi > 0 ? Math.abs(Math.sin(s.t * 7)) * 0.22 : moving ? Math.abs(Math.sin(s.t * 16)) * 0.04 : 0;
      s.g.position.set(s.p.x + Math.cos(s.f) * side, s.p.y + hop, s.p.z - Math.sin(s.f) * side); s.g.rotation.set(0, s.f + side * 0.6, moving ? Math.sin(s.t * 16) * 0.05 : 0); s.g.scale.setScalar(0.95 * s.grow);
      const cl = s.hi > 0 ? Math.sin(s.t * 14) : Math.sin(s.t * 2.2 + i) * 0.4; s.claws[0].rotation.set(near ? -0.7 : -0.1, cl * 0.35 - 0.15, 0); s.claws[1].rotation.set(near ? -0.7 : -0.1, -cl * 0.35 + 0.15, 0);
      s.tail.rotation.set(Math.sin(s.t * 2.5) * 0.12, 0, Math.sin(s.t * (s.hi > 0 ? 9 : 2)) * (s.hi > 0 ? 0.5 : 0.18));
    });
    // ---------- small bugs: walk, stop, and fly off when the child runs at them ----------
    this.bugs.forEach((b, i) => {
      const d = Math.hypot(b.x - kid.x, b.z - kid.z); if (b.on && (d > 26 || !wild)) b.on = false;
      if (!b.on) { if (wild && (this.k + i * 3) % 24 === 0) { const q = this.spot(kid, 5, 22); if (q) { b.x = q.x; b.z = q.z; b.on = true; b.fly = 0; b.grow = 0; } } if (!b.on) { this.put(this.bugM, i, 0, -50, 0, 0, 0, 0, 0); this.put(this.shellM, i, 0, -50, 0, 0, 0, 0, 0); return; } }
      b.t += dt; b.grow = Math.min(1, b.grow + dt * 2); b.stop -= dt; if (b.stop < -2) b.stop = rnd(0.5, 2); if (Math.random() < dt) b.f += rnd(-0.9, 0.9);
      if (d < 1.5 && b.fly <= 0) { b.fly = 2.4; b.f = Math.atan2(b.x - kid.x, b.z - kid.z); }
      b.fly = Math.max(0, b.fly - dt); const sp = b.fly > 0 ? 3.4 : b.stop > 0 ? 0 : 0.45; b.x += Math.sin(b.f) * sp * dt; b.z += Math.cos(b.f) * sp * dt;
      const h = Math.sin(Math.min(1, b.fly / 2.4) * Math.PI) * 1.5, y = heightAt(b.x, b.z) + 0.05 + h, g = b.grow * 1.25;
      this.put(this.bugM, i, b.x, y, b.z, 0, b.f, sp && !h ? Math.sin(b.t * 24) * 0.08 : 0, g); const w = h > 0.02 ? 1 + 0.5 * Math.abs(Math.sin(b.t * 60)) : 1; this.put(this.shellM, i, b.x, y + (h > 0.02 ? 0.06 : 0), b.z, h > 0.02 ? 0.5 : 0, b.f, 0, g * w, g, g);
    });
    this.cats.forEach((b, i) => {
      const d = Math.hypot(b.x - kid.x, b.z - kid.z); if (b.on && (d > 26 || !wild)) b.on = false;
      if (!b.on) { if (wild && (this.k + i * 5) % 30 === 0) { const q = this.spot(kid, 5, 18); if (q) { b.x = q.x; b.z = q.z; b.on = true; b.grow = 0; } } if (!b.on) { for (let k = 0; k < CSEG; k++) this.put(this.catM, i * CSEG + k, 0, -50, 0, 0, 0, 0, 0); this.put(this.catH, i, 0, -50, 0, 0, 0, 0, 0); return; } }
      b.t += dt; b.grow = Math.min(1, b.grow + dt * 2); const push = Math.max(0, Math.sin(b.t * 4)); b.x += Math.sin(b.f) * push * 0.5 * dt; b.z += Math.cos(b.f) * push * 0.5 * dt; if (Math.random() < dt * 0.4) b.f += rnd(-0.4, 0.4);
      const g = b.grow * 1.3, y0 = heightAt(b.x, b.z), gap = 0.155 - 0.05 * Math.max(0, Math.cos(b.t * 4)), hump = 0.16 * Math.max(0, Math.cos(b.t * 4));
      for (let k = 0; k < CSEG; k++) { const q = (k + 1) * gap * g; this.put(this.catM, i * CSEG + k, b.x - Math.sin(b.f) * q, y0 + (0.1 + Math.sin((k + 1) / (CSEG + 1) * Math.PI) * hump) * g, b.z - Math.cos(b.f) * q, 0, b.f, 0, g * (1 - k * 0.03)); }
      this.put(this.catH, i, b.x, y0 + 0.15 * g, b.z, -0.1, b.f, 0, g);
    });
    // ---------- dragonflies: hang still, then dart ----------
    this.flies.forEach((f, i) => {
      const d = f.p.distanceTo(kid); if (f.on && (d > 34 || !wild || desert)) f.on = false;
      if (!f.on) { if (wild && !desert && (this.k + i * 4) % 30 === 0) { const q = this.spot(kid, 8, 24); if (q) { f.p.copy(q).setY(q.y + rnd(0.8, 2.2)); f.to.copy(f.p); f.on = true; } } if (!f.on) { this.put(this.flyB, i, 0, -50, 0, 0, 0, 0, 0); this.put(this.flyW, i, 0, -50, 0, 0, 0, 0, 0); return; } }
      f.t -= dt; if (f.t < 0) { f.t = rnd(0.8, 2.6); f.to.set(f.p.x + rnd(-6, 6), 0, f.p.z + rnd(-6, 6)); f.to.y = heightAt(f.to.x, f.to.z) + rnd(0.7, 2.4); }
      const o = f.p.clone(); f.p.lerp(f.to, 1 - Math.exp(-dt * 3.2)); const mv = f.p.distanceTo(o); if (mv > 0.01) f.v.copy(f.p).sub(o);
      const a = Math.atan2(f.v.x, f.v.z), y = f.p.y + Math.sin(this.t * 3 + i) * 0.05; this.put(this.flyB, i, f.p.x, y, f.p.z, 0, a, 0, 1.2); this.put(this.flyW, i, f.p.x, y + 0.04, f.p.z, 0, a, Math.sin(this.t * 70 + i) * 0.45, 1.2);
    });
    for (const m of [this.seg, this.heads, this.tongues, this.bugM, this.shellM, this.catM, this.catH, this.flyB, this.flyW]) m.instanceMatrix.needsUpdate = true;
  }
}
