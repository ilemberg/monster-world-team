// The roof of the child's apartment building: a pool with a spiral slide, sun beds, the
// elevator hut, and the roller coaster's station. The rooms below (lobby and apartment)
// are in interiors.ts; main.ts takes the elevator between them and up here.
import { together } from './park/together';
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import type { Player } from '../actors/player';
import type { Usable } from './interiors';
import { Coaster } from './coaster';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
// @ts-ignore
import { canvas, tex } from './v2/tex.js';

type World = InstanceType<R['World']>;
const POOL = { x0: -72, x1: -58, z0: 58.5, z1: 68.5 };
const LANE = 78.4; // the coaster's track along the south edge

export class Home {
  group = new THREE.Group();
  usables: Usable[] = [];
  coaster: Coaster;
  /** top of the roof */
  readonly y: number;
  /** where the child steps out of the elevator hut */
  readonly out: THREE.Vector3;
  ride: { kind: 'slide' | 'coaster'; t: number } | null = null;
  onRide: (k: 'slide' | 'coaster') => void = () => {};
  onSplash: (p: THREE.Vector3) => void = () => {};
  onElevator: (to: number) => void = () => {};
  private slide: THREE.CatmullRomCurve3;
  private water: THREE.Mesh;
  private wTex: THREE.Texture;
  private pals: { m: any; kind: 'float' | 'sun'; x: number; z: number; ph: number }[] = [];
  private t = 0;
  /** the station's roof, out of the camera's way during a ride */
  private awning: THREE.Mesh[] = [];
  private hutDoors: THREE.Mesh[] = [];
  private hutOpen = 0;

  constructor(scene: THREE.Scene, RAPIER: R, world: World, public b: any, blocks: any[]) {
    scene.add(this.group); this.group.name = 'home';
    const y = this.y = b.H + 1.16;
    const M = (c: number, r = 0.6, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number, ry = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y + yy, z); o.rotation.set(rx, ry, 0); o.castShadow = true; o.receiveShadow = true; this.group.add(o); return o; };
    const Bx = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), Cy = (a: number, c: number, h: number, s = 14) => new THREE.CylinderGeometry(a, c, h, s);
    const solid = (x: number, yy: number, z: number, w: number, h: number, d: number) => staticBox(RAPIER, world, x, y + yy, z, w / 2, h / 2, d / 2);
    // ---------- the deck ----------
    const wood = tex(canvas(256, 256, (x: CanvasRenderingContext2D) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#c79a6a', '#bd8f60', '#d0a476', '#b98a5a'][i % 4]; x.fillRect(0, i * 32, 256, 31); x.fillStyle = 'rgba(80,45,20,.5)'; x.fillRect(0, i * 32 + 30, 256, 2); x.fillRect((i * 97) % 256, i * 32, 2, 32); for (let k = 0; k < 12; k++) { x.fillStyle = `rgba(90,50,20,${0.05 + (k % 3) * 0.03})`; x.fillRect((k * 61 + i * 23) % 256, i * 32 + (k * 7) % 28, 60, 1.2); } } }));
    wood.repeat.set(7, 7);
    const deck = add(new THREE.PlaneGeometry(29.6, 29.6), M(0xffffff, 0.75, { map: wood }), -66, 0.02, 66, 0, -Math.PI / 2); deck.castShadow = false;
    // glass railing all round (posts and a rail), with the coaster's lane fenced off
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }), steel = M(0xe9edf5, 0.35, { metalness: 0.4 });
    const rail = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.abs(x1 - x0) > 0.1 ? 0 : Math.PI / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.max(1, Math.round(len / 2.4));
      const g = add(Bx(len, 1.0, 0.05), glass, cx, 0.6, cz, ry); g.castShadow = false; add(Bx(len, 0.08, 0.12), steel, cx, 1.16, cz, ry);
      for (let i = 0; i <= n; i++) add(Bx(0.09, 1.2, 0.09), steel, x0 + (x1 - x0) * i / n, 0.6, z0 + (z1 - z0) * i / n);
      solid(cx, 1.4, cz, ry ? 0.2 : len, 2.8, ry ? len : 0.2);
    };
    rail(-80.7, 51.3, -58.4, 51.3); rail(-55.6, 51.3, -51.3, 51.3); /* the sky walk comes in between */ rail(-80.7, 51.3, -80.7, 76.6); rail(-51.3, 51.3, -51.3, 76.6);
    rail(-80.7, 76.6, -69.6, 76.6); rail(-66.4, 76.6, -51.3, 76.6);
    solid(-68, 1.4, 76.6, 3.2, 2.8, 0.2); // the gate: get in with the action button
    // ---------- the pool ----------
    const tiles = tex(canvas(128, 128, (x: CanvasRenderingContext2D) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = ['#36b7e8', '#4cc6f0', '#2ba6da', '#7ad9f7'][(i * 3 + j * 5) % 4]; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); } })); tiles.repeat.set(4, 3);
    const pw = POOL.x1 - POOL.x0, pd = POOL.z1 - POOL.z0, pcx = (POOL.x0 + POOL.x1) / 2, pcz = (POOL.z0 + POOL.z1) / 2;
    const floor = add(new THREE.PlaneGeometry(pw, pd), M(0xffffff, 0.4, { map: tiles }), pcx, 0.05, pcz, 0, -Math.PI / 2); floor.castShadow = false;
    const rimM = M(0xfdf6ea, 0.5), stripe = M(0xff8fc7, 0.5);
    for (const s of [-1, 1]) { const zz = pcz + s * (pd / 2 + 0.25), xx = pcx + s * (pw / 2 + 0.25); add(Bx(pw + 1, 0.85, 0.5), rimM, pcx, 0.42, zz); add(Bx(pw + 1.02, 0.16, 0.52), stripe, pcx, 0.62, zz); solid(pcx, 0.42, zz, pw + 1, 0.85, 0.5); add(Bx(0.5, 0.85, pd), rimM, xx, 0.42, pcz); solid(xx, 0.42, pcz, 0.5, 0.85, pd); }
    // steps on two sides, inside and out, so you can walk right in
    for (const [sx, sz] of [[-1, 0], [0, 1]]) for (let k = 0; k < 2; k++) for (const side of [1, -1]) { const h = 0.6 - k * 0.3, off = side * (0.5 + k * 0.45), x = sx ? POOL.x0 - 0.25 - off : pcx, z = sz ? POOL.z1 + 0.25 + off : pcz; add(Bx(sx ? 0.5 : 3, h, sx ? 3 : 0.5), side > 0 ? stripe : rimM, x, h / 2, z); solid(x, h / 2, z, sx ? 0.5 : 3, h, sx ? 3 : 0.5); }
    this.wTex = tex(canvas(256, 256, (x: CanvasRenderingContext2D) => { x.fillStyle = '#56cdf5'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 46; i++) { const a = (i * 83) % 256, c = (i * 149) % 256, r = 12 + (i * 7) % 17; for (const ox of [-256, 0, 256]) for (const oz of [-256, 0, 256]) { x.lineWidth = 1.5 + (i % 3); x.beginPath(); for (let k = 0; k <= 24; k++) { const q = (k / 24) * 6.283, rr = r * (0.85 + 0.22 * Math.sin(q * 3 + i)); x.lineTo(a + ox + Math.cos(q) * rr, c + oz + Math.sin(q) * rr); } x.stroke(); } } })) as THREE.Texture;
    this.wTex.repeat.set(3, 2);
    this.water = add(new THREE.PlaneGeometry(pw, pd, 28, 20), new THREE.MeshPhysicalMaterial({ map: this.wTex, transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1, depthWrite: false }), pcx, 0.7, pcz, 0, -Math.PI / 2); this.water.castShadow = false;
    // floaty toys and monsters having a swim
    const ringM = [M(0xff5d73, 0.4), M(0xffd23f, 0.4), M(0x58c86a, 0.4)];
    ([[{ shape: 'round', color: 0xff9422, size: 0.62, horns: 'cone', seed: 91 }, 'float', -69.5, 61], [{ shape: 'round', color: 0x5ab8ff, size: 0.55, eyes: 1, seed: 92 }, 'float', -62, 66.4], [{ shape: 'round', color: 0xff7eb6, size: 0.7, seed: 93 }, 'sun', -73.6, 73.3]] as [any, any, number, number][]).forEach(([spec, kind, x, z], i) => {
      const m = makeMonster(spec); m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(m.g); this.pals.push({ m, kind, x, z, ph: i * 2.1 });
      if (kind === 'float') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.27, 10, 26), ringM[i]); r.rotation.x = Math.PI / 2; r.position.y = 0.5; m.g.add(r); }
    });
    // ---------- the slide: a tower with a ladder, and a tube that winds down into the pool ----------
    const T = new THREE.Vector3(-55.2, 0, 61.5), top = 6.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(Cy(0.11, 0.13, top + 2.2), M(0xffd23f, 0.45), T.x + sx * 0.95, (top + 2.2) / 2, T.z + sz * 0.95);
    add(Bx(2.3, 0.18, 2.3), M(0x7a5cff, 0.5), T.x, top, T.z); add(new THREE.ConeGeometry(2.1, 1.3, 4), M(0xff5d73, 0.5), T.x, top + 2.8, T.z, Math.PI / 4);
    for (let k = 0; k < 14; k++) add(Cy(0.05, 0.05, 1.2, 8), steel, T.x, 0.4 + k * 0.43, T.z - 1.15).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) add(Cy(0.06, 0.06, top + 1, 8), steel, T.x + s * 0.6, (top + 1) / 2, T.z - 1.15);
    solid(T.x, 4, T.z, 2.0, 8, 2.0);
    const pts = [new THREE.Vector3(T.x, y + top + 0.2, T.z + 0.6), new THREE.Vector3(T.x, y + top, T.z + 1.8)];
    for (let k = 0; k <= 14; k++) { const a = Math.PI / 2 - (k / 14) * Math.PI * 3.3, r = 2.5; pts.push(new THREE.Vector3(T.x + Math.cos(a) * r, y + top - 0.35 - (k / 14) * 4.5, T.z + Math.sin(a) * r)); }
    pts.push(new THREE.Vector3(-59.2, y + 0.95, 62.6), new THREE.Vector3(-61.4, y + 0.62, 63.2));
    this.slide = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    // half a pipe: an open channel along the curve
    { const N = 110, K = 9, pos: number[] = [], col: number[] = [], idx: number[] = [], c1 = new THREE.Color(0x2ec4ff), c2 = new THREE.Color(0xffffff);
      for (let i = 0; i <= N; i++) { const p = this.slide.getPointAt(i / N), t = this.slide.getTangentAt(i / N), s = new THREE.Vector3(t.z, 0, -t.x).normalize(), u = new THREE.Vector3().crossVectors(t, s).negate(); if (u.y < 0) u.negate();
        for (let k = 0; k <= K; k++) { const a = Math.PI * (1.02 + (k / K) * 0.96), r = 0.78, q = p.clone().addScaledVector(s, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r + 0.42); pos.push(q.x, q.y, q.z); const c = Math.floor(i / 5) % 2 ? c1 : c2; col.push(c.r, c.g, c.b); } }
      for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k; idx.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const o = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide })); o.castShadow = true; this.group.add(o); }
    this.usables.push({ p: new THREE.Vector3(T.x, y + 1.9, T.z - 1.6), reach: 2.0, verb: () => (this.ride ? '' : 'Climb up and slide'), use: () => this.onRide('slide') });
    // ---------- sun beds, umbrella, plants, lights ----------
    for (const [x, z, c] of [[-73.6, 73.2, 0xff8fc7], [-76.2, 73.2, 0x7fd8ff], [-60.5, 73.4, 0xffd23f], [-57.8, 73.4, 0x9be15d]]) { add(Bx(0.95, 0.14, 1.5), M(c), x, 0.4, z); add(Bx(0.95, 0.14, 0.9), M(c), x, 0.68, z + 1.0, 0, -0.75); for (const s of [-1, 1]) add(Bx(0.08, 0.4, 0.08), steel, x + s * 0.4, 0.2, z - 0.5); solid(x, 0.24, z + 0.2, 0.95, 0.48, 2.1); }
    for (const [x, z, c] of [[-74.9, 74.2, 0xff5d73], [-59.1, 74.4, 0x2ec4b6]]) { add(Cy(0.05, 0.05, 2.7, 8), steel, x, 1.35, z); add(new THREE.ConeGeometry(1.8, 0.7, 10), M(c, 0.8), x, 2.75, z); }
    for (const [x, z] of [[-79.4, 63.5], [-79.4, 70], [-52.7, 53], [-52.7, 70], [-66, 52.7], [-71.5, 52.7]]) { add(Cy(0.5, 0.38, 0.8), M(0xff9f5a), x, 0.4, z); for (let k = 0; k < 7; k++) { const l = add(new THREE.SphereGeometry(1, 8, 6), M(k % 2 ? 0x4fae6a : 0x3b9657, 0.8), x + Math.cos(k * 0.9) * 0.3, 1.35 + (k % 3) * 0.16, z + Math.sin(k * 0.9) * 0.3); l.scale.set(0.16, 0.7, 0.16); l.rotation.set(Math.sin(k * 0.9) * 0.6, 0, -Math.cos(k * 0.9) * 0.6); } solid(x, 0.5, z, 0.9, 1, 0.9); }
    { const bulbM = new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }), n = 40, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 7, 5), bulbM, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -80 + u * 28, sag = Math.sin(((u * 4) % 1) * Math.PI) * 0.7; bulbs.setMatrixAt(i, m4.makeTranslation(x, y + 4.2 - sag, 70.6)); } this.group.add(bulbs); for (let k = 0; k <= 4; k++) add(Cy(0.06, 0.06, 4.3, 8), steel, -80 + k * 7, 2.15, 70.6); }
    // ---------- the elevator hut ----------
    { const hx = -77.9, hz = 57.6, wall = M(0xfff3dc, 0.8), trim = M(0x7a5cff, 0.5);
      add(Bx(3.4, 3.3, 3.6), wall, hx, 1.65, hz); add(Bx(3.9, 0.25, 4.1), trim, hx, 3.4, hz); solid(hx, 1.65, hz, 3.4, 3.3, 3.6);
      add(Bx(0.1, 2.7, 2.1), M(0x3a3560), hx + 1.7, 1.35, hz); for (const s of [-1, 1]) this.hutDoors.push(add(Bx(0.08, 2.5, 0.96), M(0xd5dae2, 0.25, { metalness: 0.8 }), hx + 1.78, 1.27, hz + s * 0.49));
      add(new THREE.SphereGeometry(0.42, 16, 12), M(0xffffff, 0.2), hx, 3.95, hz); add(new THREE.SphereGeometry(0.2, 12, 9), M(0x15162e, 0.2), hx + 0.3, 4.0, hz);
      this.out = new THREE.Vector3(hx + 3.0, y, hz);
      this.usables.push({ p: new THREE.Vector3(hx + 2.4, y + 2.2, hz - 1.2), reach: 1.7, verb: () => (this.ride ? '' : 'Go down to my home'), use: () => { this.hutOpen = 1.6; this.onElevator(1); } });
      this.usables.push({ p: new THREE.Vector3(hx + 2.4, y + 2.2, hz + 1.2), reach: 1.7, verb: () => (this.ride ? '' : 'Down to the lobby'), use: () => { this.hutOpen = 1.6; this.onElevator(0); } }); }
    // ---------- the coaster ----------
    this.coaster = new Coaster(scene, y + 0.75, LANE, blocks);
    { const roof = M(0xff4fa3, 0.5), post = M(0xffffff, 0.5); for (const x of [-78, -70.5, -62.5, -55]) add(Cy(0.12, 0.12, 4.6), post, x, 2.3, 76.9); for (let k = 0; k < 13; k++) this.awning.push(add(Bx(1.95, 0.14, 3.9), k % 2 ? post : roof, -78.2 + k * 1.95, 4.7 + (k % 2) * 0.01, 78.3, 0, 0.12));
      const sg = add(new THREE.PlaneGeometry(9, 1.5), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(canvas(768, 128, (x: CanvasRenderingContext2D) => { x.fillStyle = '#23305a'; x.fillRect(0, 0, 768, 128); x.font = '700 84px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = 'THE BIG SCREAM'; x.fillStyle = '#ffd23f'; x.fillText(w, 384, 70); })) }), -66, 5.6, 76.3); sg.rotation.y = Math.PI; }
    this.usables.push({ p: new THREE.Vector3(-68, y + 2.0, 75.6), reach: 2.2, verb: () => (this.ride || this.coaster.running ? '' : this.coaster.run.verb('Ride the roller coaster')), use: () => { if (this.coaster.run.board() < 0) return; this.late = 0; this.coaster.place(); this.onRide('coaster'); } });
  }

  waterAt(x: number, z: number, y: number): number | null { return x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1 && y > this.y - 1 && y < this.y + 3 ? this.y + 0.7 : null; }

  onRoof(p: THREE.Vector3) { return p.y > this.y - 2 && p.y < this.y + 12 && Math.abs(p.x + 66) < 16 && Math.abs(p.z - 66) < 16; }
  /** where to stand before the ladder, and where the slide begins */
  get slideStart(): [THREE.Vector3, THREE.Vector3] { return [new THREE.Vector3(-55.2, this.y, 59.7), this.slide.getPointAt(0)]; }
  /** where to stand before climbing into the coaster */
  readonly gate = new THREE.Vector3(-68, 0, 75.6);

  begin(kind: 'slide' | 'coaster', player: Player) { this.ride = { kind, t: 0 }; player.setSolid(false); if (kind === 'coaster') { this.coaster.run.sit(); this.gone = false; } this.seat(player); }
  private gone = false; private late = 0;
  private leave() { const c = this.coaster; c.run.off(); if (c.held && !c.run.coming) c.run.change(() => c.free()); }

  /** the child's seat on the slide or the coaster, every physics step */
  private seat(player: Player) {
    const r = this.ride!;
    if (r.kind === 'coaster') { const c = this.coaster; player.seat = { x: c.seat.x, y: c.seat.y, z: c.seat.z, facing: c.facing, legsOut: true }; player.orient = c.q; return; }
    const u = Math.min(1, r.t), p = this.slide.getPointAt(u), d = this.slide.getTangentAt(u), f = Math.atan2(d.x, d.z);
    player.seat = { x: p.x, y: p.y + 0.1, z: p.z, facing: f, legsOut: true };
    this.qs.setFromEuler(new THREE.Euler(Math.max(-0.7, Math.min(0.7, -d.y * 0.9)), f, Math.sin(r.t * 14) * 0.12, 'YXZ')); player.orient = this.qs;
  }
  private qs = new THREE.Quaternion();

  step(dt: number, player: Player) {
    const c = this.coaster, r = this.ride; c.step(); if (!r) { if (c.run.seat >= 0 && !player.script && (this.late += dt) > 6) this.leave(); return; }
    if (r.kind === 'slide') {
      r.t += dt * (0.16 + r.t * 0.42);
      if (r.t >= 1) { const e = this.slide.getPointAt(1); this.finish(player, e.x - 0.8, this.y + 0.1, e.z); this.onSplash(new THREE.Vector3(e.x - 0.8, this.y + 0.75, e.z)); return; }
    } else if (c.running) this.gone = true; else if (this.gone || !c.run.keep()) { this.finish(player, -68, this.y + 0.05, 75.4); return; } else if (!c.held) c.run.change(() => c.hold()); else if (c.run.leave(together.push)) c.run.change(() => c.start());
    this.seat(player);
  }
  private finish(player: Player, x: number, y: number, z: number) { if (this.ride?.kind === 'coaster') this.leave(); this.ride = null; player.seat = null; player.orient = null; player.setSolid(true); player.teleport(x, y, z, Math.PI); }

  /** where the camera should look from while riding */
  view() {
    if (this.ride?.kind === 'coaster') { const c = this.coaster; return { p: c.seat.clone().add(new THREE.Vector3(0, 0.9, 0)), h: c.facing, v: c.speed * 0.4, far: Math.min(7, Math.max(0, c.height - this.y) / 18) }; }
    const p = this.slide.getPointAt(Math.min(1, this.ride?.t ?? 0)); return { p: p.add(new THREE.Vector3(0, 0.8, 0)), h: 0.9, v: 0, far: 3 };
  }

  update(dt: number, near: boolean) {
    this.t += dt;
    this.hutOpen = Math.max(0, this.hutOpen - dt); const o = this.hutOpen > 0 ? 1 : 0;
    this.hutDoors.forEach((d, i) => { const s = i ? 1 : -1, want = 57.6 + s * (0.49 + o * 0.9); d.position.z += (want - d.position.z) * Math.min(1, dt * 8); });
    if (!near) return;
    for (const a of this.awning) a.visible = this.ride?.kind !== 'coaster';
    this.coaster.animate(dt);
    this.wTex.offset.set(this.t * 0.02, Math.sin(this.t * 0.4) * 0.05);
    const a = (this.water.geometry as THREE.PlaneGeometry).attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const x = a.getX(i), q = a.getY(i); a.setZ(i, Math.sin(x * 1.3 + this.t * 2) * 0.035 + Math.cos(q * 1.7 - this.t * 1.6) * 0.035); } a.needsUpdate = true;
    for (const p of this.pals) {
      const tt = this.t + p.ph;
      if (p.kind === 'float') { p.m.g.position.set(p.x + Math.sin(tt * 0.3) * 1.2, this.y + 0.32 + Math.sin(tt * 1.7) * 0.05, p.z + Math.cos(tt * 0.25) * 1.0); p.m.g.rotation.y = tt * 0.25; poseMonster(p.m, tt, { emo: 'happy', cheer: Math.sin(tt * 0.6) > 0.8 ? 1 : 0 }); }
      else { p.m.g.position.set(p.x, this.y + 0.55, p.z + 0.1); p.m.g.rotation.set(-0.55, Math.PI, 0, 'YXZ'); poseMonster(p.m, tt, { emo: 'happy' }); }
    }
  }
}
