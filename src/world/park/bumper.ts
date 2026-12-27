// Bumper cars: up goes, left and right steer, and everybody bounces off everybody.
// Every browser drives its own child's car and tells ten times a second where it is; the first child's browser also
// tells about the monsters' cars now and then. In between everybody works out the rest alone.
import * as THREE from 'three';
import { Run, TICK, together, type Place } from './together';
import { Kit, signTex } from '../kit';
import { PAVE, bulbs, shine, type Hands, type ParkRide, type ParkTools, type Riders, type Seat, type View } from './ride';

const PAL = [0xff3d6e, 0x3d8bff, 0xffc928, 0x5ed96b, 0xb388ff, 0xff8a3c, 0x2ec4b6, 0xff8fc7, 0x9be15d], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HX = 18, HZ = 13, R = 1.25, TOP = 9.5;
interface Car { x: number; z: number; h: number; vx: number; vz: number; aim: number; think: number; hop: number; spin: number; /** what its driver does (a friend's car) */ go: number; turn: number; /** how far off it still is from where it should be */ ex: number; ez: number; eh: number }

export class Bumper implements ParkRide {
  name = 'the bumper cars'; verb = 'Drive a bumper car'; at: THREE.Vector3; out: THREE.Vector3; done = false; bumps = 0; readonly group = new THREE.Group(); onBump: (p: THREE.Vector3, hard: number, mine: boolean) => void = () => {};
  private cars: Car[] = []; private body: THREE.InstancedMesh; private t = 0; private on = 0; private c: THREE.Vector3; private quit = false;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private one = V(1, 1, 1);
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    parent.add(this.group); this.c = V(x, PAVE + 0.12, z); this.at = V(x - HX - 1.6, PAVE, z); this.out = V(x - HX - 3.2, PAVE, z);
    const f = new Kit(), b = new Kit(true); for (const o of [f, b]) o.origin(x, PAVE, z);
    f.box(HX * 2 + 1.6, 0.12, HZ * 2 + 1.6, 0x2f3a66, 0, 0.05, 0); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) f.box(4, 0.02, 3.7, [0x3a4780, 0x44528f][(i * 3 + j) % 2], -16 + i * 4, 0.12, -11.1 + j * 3.7);
    // a soft edge all round, with the way in on the street side
    const edge = (w: number, d: number, px: number, pz: number) => f.box(w, 0.7, d, 0xffc928, px, 0.45, pz).box(w + 0.04, 0.2, d + 0.04, 0xff3d6e, px, 0.5, pz); edge(HX * 2 + 1.6, 0.6, 0, -HZ - 0.5); edge(HX * 2 + 1.6, 0.6, 0, HZ + 0.5); edge(0.6, HZ * 2 + 1, HX + 0.5, 0); for (const s of [-1, 1]) edge(0.6, HZ - 1.4, -HX - 0.5, s * (HZ / 2 + 0.95));
    k.solid(x, 0.4, z - HZ - 0.5, HX + 0.8, 0.6, 0.3); k.solid(x, 0.4, z + HZ + 0.5, HX + 0.8, 0.6, 0.3); k.solid(x + HX + 0.5, 0.4, z, 0.3, 0.6, HZ + 0.8);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) { f.cyl(0.28, 0.34, 6, 0xe2d3b4, sx * (HX + 0.4), 3, sz * (HZ + 0.4), {}, 12); for (let i = 0; i < 6; i++) b.ball(0.2, PAL[i], sx * (HX + 0.4) - 0.34 * (sx || 1), 1.3 + i * 0.75, sz * (HZ + 0.4)); }
    for (let i = 0; i < 13; i++) { const px = -HX - 0.9 + (i + 0.5) * ((HX * 2 + 1.8) / 13); f.box((HX * 2 + 1.8) / 13, 0.25, HZ + 1.6, i % 2 ? 0xe2d3b4 : 0x3d8bff, px, 7, HZ / 2 + 0.3, { rx: 0.14 }).box((HX * 2 + 1.8) / 13, 0.25, HZ + 1.6, i % 2 ? 0xe2d3b4 : 0x3d8bff, px, 7, -HZ / 2 - 0.3, { rx: -0.14 }); for (const s of [-1, 1]) f.box((HX * 2 + 1.8) / 13 - 0.06, 0.8, 0.14, i % 2 ? 0xff3d6e : 0xffc928, px, 5.8, s * (HZ + 1.05)); }
    for (const s of [-1, 1]) for (let i = 0; i <= 36; i++) b.ball(0.2, PAL[i % 7], i - 18, 5.35, s * (HZ + 1.1)); for (let i = 0; i <= 26; i++) for (const s of [-1, 1]) b.ball(0.2, PAL[i % 7], s * (HX + 0.8), 5.6, i - 13);
    shine(f.mesh(this.group, { roughness: 0.55 }), 0.4); b.mesh(this.group).material = bulbs.m;
    const t = signTex('BUMPER CARS', '#ff3d6e', '#fff6d8', 1024, 180), sm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }), s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.3, 13), sm); s.position.set(x - HX - 1.2, PAVE + 7.7, z); s.rotation.y = 0; this.group.add(s); glow(sm, 0.55);
    // the side faces of a box show the picture one way up on both sides
    const g = new Kit(); g.box(1.9, 0.5, 2.5, 0xffffff, 0, 0.42, 0).ball(0.95, 0xffffff, 0, 0.42, 1.2, { sy: 0.42, sz: 0.6 }).add(new THREE.TorusGeometry(1.06, 0.2, 8, 26).rotateX(Math.PI / 2), 0x23263a, 0, 0.3, 0, { sz: 1.42 }).box(1.4, 0.6, 0.18, 0xe2d3b4, 0, 0.98, -0.95).box(1.4, 0.14, 0.7, 0x23263a, 0, 0.66, -0.5).cyl(0.05, 0.05, 3.6, 0xc4c9d8, -0.6, 2.4, -1.1, { rx: -0.03 }, 6).cyl(0.03, 0.03, 0.5, 0x23263a, 0, 0.95, 0.45, { rx: -0.7 }, 6).add(new THREE.TorusGeometry(0.24, 0.05, 6, 16), 0x23263a, 0, 1.12, 0.3, { rx: -0.7 }).ball(0.12, 0xffe14d, -0.6, 4.2, -1.15); for (const sd of [-1, 1]) g.ball(0.2, 0xfff2b0, sd * 0.55, 0.58, 1.6).ball(0.1, 0x23263a, sd * 0.55, 0.6, 1.78);
    this.body = new THREE.InstancedMesh(g.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15 }), 9); const c = new THREE.Color(); this.body.castShadow = this.body.receiveShadow = true; shine(this.body, 0.35); this.body.frustumCulled = false; for (let i = 0; i < 9; i++) { this.body.setColorAt(i, c.set(PAL[i])); this.cars.push({ x: -13 + (i % 4) * 8.5, z: -8 + Math.floor(i / 4) * 7.5, h: i * 1.3, vx: 0, vz: 0, aim: (i + 3) % 9, think: 0, hop: 0, spin: 0, go: 0, turn: 0, ex: 0, ez: 0, eh: 0 }); } this.group.add(this.body);
  }
  /** cars 0 and 1 are the children's */ run!: Run; private get me() { return Math.max(0, this.run.seat); } private seen = true; private tellT = 0; private restT = 0;
  share() {
    this.run = new Run('bumper-cars', 'the bumper cars', { save: () => [], load: () => {}, tick: () => {} }, together); this.run.at.copy(this.at); this.run.where = (n, o) => { this.seatOf(n, o); return this.seen; };
    together.listen('bump', (l: number[][]) => { for (const [i, x, z, h, vx, vz, go, turn, hop] of l) { const c = this.cars[i]; if (!c || i === this.run.seat) continue; const dx = x + vx * 0.05 - c.x, dz = z + vz * 0.05 - c.z, dh = Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)); if (Math.hypot(dx, dz) > 6) { c.x += dx; c.z += dz; c.h += dh; c.ex = c.ez = c.eh = 0; } else { c.ex = dx; c.ez = dz; c.eh = dh; } c.vx = vx; c.vz = vz; c.go = go; c.turn = turn; c.hop = Math.max(c.hop, hop); } }); together.listen('bump-call', (n: number) => { this.call = 3; this.calls = n; }); return this;
  }
  private tell() {
    if (!this.run.watched) return; const first = this.me === 0 || !this.run.sits(0), out: number[][] = [], put = (i: number) => { const c = this.cars[i]; out.push([i, c.x, c.z, c.h, c.vx, c.vz, c.go, c.turn, c.hop].map((v) => Math.round(v * 100) / 100)); };
    if ((this.tellT -= TICK) <= 0) { this.tellT = 0.1; put(this.me); } if (first && (this.restT -= TICK) <= 0) { this.restT = 0.5; for (let i = 0; i < 9; i++) if (i !== this.me && !this.run.sits(i)) put(i); } if (out.length) together.say('bump', out);
  }
  /** one car rolls over to the way in */
  ready() { const n = this.run.free(); if (n < 0) return false; this.waits = this.call > 0 ? this.waits + TICK : 0; if (this.call < 2 && this.run.watched) together.say('bump-call', n); this.call = Math.max(this.call, 3); this.calls = n; const c = this.cars[n]; return this.waits > 8 || Math.hypot(c.x + HX - 2.2, c.z) < 2.6; } /** how long the child waits already */ private waits = 0; private call = 0; private calls = 0;
  begin() { this.done = false; this.on = 0; this.bumps = 0; this.quit = false; this.call = 0; const c = this.cars[this.me]; c.ex = c.ez = c.eh = 0; c.h = Math.PI / 2; c.vx = c.vz = 0; }
  stop() { this.quit = true; }
  step(dt: number, on: boolean, hands: Hands, near = true) {
    this.seen = near; this.run.step(true); if (!near) return; const me = on ? this.me : -1; this.t += dt; this.call -= dt; if (on) { this.on += dt; if (this.on > 45) this.quit = true; if (this.quit) this.done = true; }
    this.cars.forEach((c, i) => {
      let go = 0, turn = 0;
      if (i === me) { go = hands.y > 0.15 ? 1 : hands.y < -0.15 ? -0.7 : 0; if (hands.push) go = 1.25; turn = -hands.x * (go < 0 ? -1 : 1); c.go = go; c.turn = turn; }
      else if (i < 2 && this.run.sits(i)) { go = c.go; turn = c.turn; }
      else {
        c.think -= dt; if (c.think < 0) { c.think = 2 + Math.random() * 4; c.aim = Math.random() < 0.35 && on ? me : (Math.random() * 9) | 0; }
        const o = this.cars[c.aim === i ? (i + 1) % 9 : c.aim], tx = i === this.calls && this.call > 0 ? -HX + 1.4 : o.x, tz = i === this.calls && this.call > 0 ? 0 : o.z, want = Math.atan2(tx - c.x, tz - c.z), d = Math.atan2(Math.sin(want - c.h), Math.cos(want - c.h)); turn = THREE.MathUtils.clamp(d * 1.6, -1, 1); go = Math.abs(d) > 2 ? 0.25 : 0.72;
      }
      c.h += (turn * 2.5 + c.spin) * dt; c.spin *= 1 - dt * 2.5; const fx = Math.sin(c.h), fz = Math.cos(c.h), a = go * 13, f = c.vx * fx + c.vz * fz, sx = c.vx - fx * f, sz = c.vz - fz * f; // rolls easily forwards, slides sideways only a little
      c.vx += fx * a * dt - fx * f * 1.25 * dt - sx * 3.4 * dt; c.vz += fz * a * dt - fz * f * 1.25 * dt - sz * 3.4 * dt; const v = Math.hypot(c.vx, c.vz); if (v > TOP) { c.vx *= TOP / v; c.vz *= TOP / v; }
      if (i === this.calls && this.call > 0 && !this.run.sits(i)) { const dx = -HX + 1.8 - c.x, dz = -c.z, l = Math.hypot(dx, dz) || 1, w = Math.min(7, l * 2), k = Math.min(1, dt * 4); c.vx += ((dx / l) * w - c.vx) * k; c.vz += ((dz / l) * w - c.vz) * k; } // straight to the way in, no circles round it
      if (c.ex || c.ez || c.eh) { const e = Math.min(1, dt * 9); c.x += c.ex * e; c.z += c.ez * e; c.h += c.eh * e; c.ex *= 1 - e; c.ez *= 1 - e; c.eh *= 1 - e; }
      c.x += c.vx * dt; c.z += c.vz * dt; c.hop = Math.max(0, c.hop - dt * 2.4);
      for (const [k, lim, n] of [['x', HX - R, 'vx'], ['z', HZ - R, 'vz']] as const) if (Math.abs(c[k]) > lim) { const s = Math.sign(c[k]), hit = c[n] * s; c[k] = s * lim; if (hit > 0) { c[n] = -s * hit * 0.75; if (hit > 3) { c.hop = 0.4; if (i !== me && !this.run.sits(i)) c.spin = (Math.random() - 0.5) * 3; this.onBump(this.p.set(this.c.x + c.x, this.c.y + 0.6, this.c.z + c.z), hit * 0.5, i === me); } } }
    });
    for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) { const a = this.cars[i], b = this.cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d > R * 2) continue; const nx = dx / d, nz = dz / d, over = (R * 2 - d) / 2, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x -= nx * over; a.z -= nz * over; b.x += nx * over; b.z += nz * over; if (rel <= 0) continue;
      const J = rel * 0.95 + 1.6; a.vx -= nx * J; a.vz -= nz * J; b.vx += nx * J; b.vz += nz * J; if (rel > 1.6) { a.hop = b.hop = Math.min(1, rel * 0.14); const mine = i === me || j === me; if (i !== me && !this.run.sits(i)) a.spin = (Math.random() - 0.5) * 4; if (j !== me && !this.run.sits(j)) b.spin = (Math.random() - 0.5) * 5; if (mine) this.bumps++; this.onBump(this.p.set(this.c.x + (a.x + b.x) / 2, this.c.y + 0.7, this.c.z + (a.z + b.z) / 2), rel, mine); } }
    if (on) this.tell();
  }
  private hopOf(c: Car) { return Math.sin(c.hop * Math.PI) * 0.35; }
  seat(o: Seat) { this.seatOf(this.me, o); }
  seatOf(n: number, o: Place) { const c = this.cars[n]; o.p.set(this.c.x + c.x - Math.sin(c.h) * 0.45, this.c.y + 1.12 + this.hopOf(c), this.c.z + c.z - Math.cos(c.h) * 0.45); o.h = c.h; o.q = null; }
  view(): View { const c = this.cars[this.me]; return { p: V(this.c.x + c.x, this.c.y + 0.6, this.c.z + c.z), h: c.h, v: 5, far: 0.5, chase: true }; }
  draw(_dt: number, r: Riders) {
    this.cars.forEach((c, i) => { const y = this.c.y + this.hopOf(c), tip = Math.sin(c.hop * 9) * c.hop * 0.18; this.q.setFromEuler(this.e.set(tip, c.h, -tip)); this.body.setMatrixAt(i, this.m.compose(this.p.set(this.c.x + c.x, y, this.c.z + c.z), this.q, this.one)); if (i > 1 || !this.run.sits(i)) r.ride(i + 2, this.p.set(this.c.x + c.x - Math.sin(c.h) * 0.45, y + 0.72 + c.hop * 0.25, this.c.z + c.z - Math.cos(c.h) * 0.45), this.q, 0.85); });
    this.body.instanceMatrix.needsUpdate = true;
  }
}
