// The games on the main street: hoops, buckets, ring toss and the dunk tank. Two coins a go. A
// glowing ring slides over the targets; press at the right moment and the ball flies there. A
// win is a cuddly toy to keep: they line up on the shelf in the child's apartment.
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { bakeMonster } from '../../actors/bake';
import { PAVE, bulbs, shine, type ParkTools } from './ride';
import type { Usable } from '../interiors';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/** the cuddly toys: name, colour, tummy, ears, eyes */
export const PLUSH: [string, number, number, 'round' | 'long' | 'horn' | 'spike' | 'antenna' | 'wing', number][] = [
  ['Fluffo', 0xff8fc7, 0xffe0f0, 'long', 2], ['Bibi', 0x7fd8ff, 0xffffff, 'round', 2], ['Momo', 0x9be15d, 0xfff3c4, 'horn', 1], ['Zuzu', 0xb388ff, 0xe9dcff, 'antenna', 3], ['Pom', 0xffc928, 0xfff6d8, 'round', 2], ['Tiki', 0xff7a59, 0xffd9c9, 'spike', 1],
  ['Gogo', 0x2ec4b6, 0xd6fff5, 'wing', 2], ['Nibs', 0xf4f1ff, 0xffc4dd, 'long', 2], ['Lulu', 0xff5d73, 0xffe14d, 'horn', 2], ['Bobo', 0x8a6a55, 0xe8c9a8, 'round', 2], ['Dodo', 0x5b6fe0, 0xcfe0ff, 'spike', 2], ['Kiki', 0x3fbf6f, 0xffe08a, 'antenna', 1],
];
/** One toy, sitting, `s` big, put into a kit. */
export function plush(k: Kit, i: number, x: number, y: number, z: number, s = 1, ry = 0) {
  const [, c, t, e, n] = PLUSH[i], was = k.at.clone(), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new THREE.Matrix4().makeScale(s, s, s)); k.at = was.clone().multiply(m);
  k.ball(0.42, c, 0, 0.4, 0, { sy: 0.95 }).ball(0.3, t, 0, 0.36, 0.18, { sz: 0.85 }).ball(0.34, c, 0, 0.92, 0.02); for (const q of [-1, 1]) { k.ball(0.15, c, q * 0.26, 0.12, 0.34, { sz: 1.3 }).ball(0.13, c, q * 0.42, 0.52, 0.12, { sy: 1.5, rz: q * 0.6 }).ball(0.07, t, q * 0.26, 0.12, 0.52, { sz: 0.5 });
    if (e === 'round') k.ball(0.14, c, q * 0.26, 1.2, 0, { sz: 0.6 }).ball(0.08, t, q * 0.26, 1.2, 0.06, { sz: 0.5 }); if (e === 'long') k.ball(0.11, c, q * 0.16, 1.42, 0, { sy: 2.6, rz: -q * 0.2 }); if (e === 'horn') k.cone(0.09, 0.34, 0xfff3dc, q * 0.2, 1.32, 0, { rz: -q * 0.35 }); if (e === 'antenna') k.cyl(0.025, 0.025, 0.4, c, q * 0.16, 1.38, 0, { rz: -q * 0.3 }, 5).ball(0.08, 0xffe14d, q * 0.23, 1.58, 0); if (e === 'wing') k.ball(0.2, t, q * 0.5, 0.75, -0.2, { sx: 1.4, sy: 0.7, sz: 0.3, rz: q * 0.5 }); }
  if (e === 'spike') for (let q = 0; q < 4; q++) k.cone(0.09, 0.26, 0xffe14d, 0, 1.28 - q * 0.14, -0.04 - q * 0.12, { rx: -q * 0.5 });
  const ex = n === 1 ? [0] : n === 2 ? [-0.13, 0.13] : [-0.18, 0, 0.18]; for (const q of ex) k.ball(n === 1 ? 0.14 : 0.09, 0xffffff, q, 0.98, 0.28, { sz: 0.6 }).ball(n === 1 ? 0.075 : 0.05, 0x1b1b2f, q, 0.98, n === 1 ? 0.35 : 0.33, { sz: 0.6 }); k.ball(0.045, 0xff5d73, 0, 0.84, 0.35, { sx: 1.6 });
  k.at = was; return k;
}

interface Shot { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number }
interface Booth { x: number; name: string; icon: string; shots: number; need: number; group: THREE.Group; u: Usable; /** where the glowing ring is */ aim(t: number, o: THREE.Vector3): void; /** the ball came down there: how many points */ land(p: THREE.Vector3): number; reset(): void; move(dt: number, t: number, near: boolean): void; arc: number }

export class Games {
  readonly group = new THREE.Group(); readonly booths: Booth[] = []; on: Booth | null = null; private left = 0; private got = 0; private t = 0; private lock = 0; private shot: Shot | null = null; private ball: THREE.Mesh; private ring: THREE.Mesh; private hoopRing: THREE.Mesh; private p = V(0, 0, 0); private endT = 0; private won = false;
  private toy: THREE.Mesh | null = null; private toyT = 0; private throwU: Usable; private dots: HTMLDivElement; readonly z: number;
  /** told when a toy is won */ onWin: (name: string) => void = () => {};
  constructor(parent: THREE.Object3D, private k: ParkTools, xs: number[], z: number, private glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    this.z = z; parent.add(this.group); const K = new Kit(), B = new Kit(true);
    [this.hoops(xs[0]), this.buckets(xs[1]), this.toss(xs[2]), this.dunk(xs[3])].forEach((b, i) => { this.booths.push(b); this.shell(K, B, b, i); });
    shine(K.mesh(this.group, { roughness: 0.65 }), 0.6); B.mesh(this.group).material = bulbs.m;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff8a3c, roughness: 0.6 })); this.ball.castShadow = true; this.ball.visible = false; this.group.add(this.ball);
    this.hoopRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 26).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffe14d, roughness: 0.4 })); this.hoopRing.visible = false; this.group.add(this.hoopRing);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 8, 30), new THREE.MeshBasicMaterial({ color: 0x5cffb0, toneMapped: false, depthTest: false, transparent: true })); this.ring.renderOrder = 8; this.ring.visible = false; this.group.add(this.ring);
    this.throwU = { p: V(0, 0, 0), reach: 99, verb: () => (this.shot || this.lock > 0 || this.endT > 0 ? '' : 'Throw'), use: () => this.throw() };
    this.dots = document.createElement('div'); this.dots.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);display:none;gap:10px;z-index:5;font-size:30px;background:#23305acc;border-radius:22px;padding:6px 18px;color:#fff;font-family:Fredoka,system-ui,sans-serif;font-weight:600'; document.body.appendChild(this.dots);
  }
  get busy() { return !!this.on; }

  /** the booth itself: counter, stripy roof, side walls, a sign and a wall of toys */
  private shell(k: Kit, B: Kit, b: Booth, i: number) {
    const c = [0xff3d6e, 0x3d8bff, 0x7a5cff, 0x2ec4b6][i], w = 10, z = this.z, cream = 0xe2d3b4; k.origin(b.x, PAVE, z); B.origin(b.x, PAVE, z);
    k.box(w, 0.1, 9, 0xd8cff0, 0, 0.04, -4.4).box(w, 4.6, 0.3, c, 0, 2.3, -8.7).box(w, 0.95, 0.5, cream, 0, 0.5, 0); for (let q = 0; q < 10; q++) k.box(1, 0.8, 0.06, q % 2 ? c : cream, -4.5 + q, 0.48, 0.28); k.box(w + 0.3, 0.12, 0.8, 0xffc928, 0, 1.0, 0);
    for (const s of [-1, 1]) { k.box(0.3, 4.6, 8.4, c, s * (w / 2 - 0.1), 2.3, -4.6).cyl(0.16, 0.16, 4.8, 0xffc928, s * (w / 2 - 0.1), 2.4, 0.3, {}, 10); for (let q = 0; q < 4; q++) k.box(0.34, 4.5, 1.05, cream, s * (w / 2 - 0.1), 2.3, -7.75 + q * 2.1); this.k.solid(b.x + s * 4.9, 1.5, z - 4.6, 0.2, 2, 4.3); for (let q = 0; q < 8; q++) B.ball(0.18, [0xffe14d, 0xff5ca8, 0x5ce1e6][q % 3], s * (w / 2 + 0.02), 1 + q * 0.5, 0.45); }
    for (let q = 0; q < 10; q++) k.box(1.02, 0.14, 9.8, q % 2 ? c : cream, -4.6 + q * 1.02, 4.95, -4.2, { rx: 0.05 }).cyl(0.51, 0.51, 0.14, q % 2 ? c : cream, -4.6 + q * 1.02, 4.7, 0.72, { rx: Math.PI / 2 }, 14); for (let q = 0; q <= 20; q++) B.ball(0.17, [0xffe14d, 0xff5ca8, 0x5ce1e6, 0x5cffb0][q % 4], -5 + q * 0.5, 5.2, 0.8);
    this.k.solid(b.x, 0.5, z, 5, 0.7, 0.4); this.k.solid(b.x, 2, z - 8.7, 5, 2.4, 0.3);
    for (let q = 0; q < 5; q++) k.box(1, 4.5, 0.34, cream, -4 + q * 2, 2.3, -8.72);
    // toys to win along the top of the back wall
    k.box(w - 0.6, 0.1, 0.7, cream, 0, 3.35, -8.3); for (let q = 0; q < 8; q++) plush(k, (i * 3 + q * 5) % 12, -4 + q * 1.14, 3.4, -8.25, 0.78);
    const t = signTex(b.name, ['#ff3d6e', '#3d8bff', '#7a5cff', '#1f9f93'][i], '#fff6d8', 768, 150), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }), s = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.5, 0.2), m); s.position.set(b.x, PAVE + 6.1, z + 0.6); this.group.add(s); this.glow(m, 1.3);
  }
  private use(x: number, name: string, icon: string, short: string): { x: number; name: string; icon: string; group: THREE.Group; u: Usable } { const group = new THREE.Group(); group.position.set(x, PAVE, this.z); this.group.add(group); const o = { x, name, icon, group, u: { p: V(x, PAVE + 2.3, this.z + 1.3), reach: 3.6, name: '2 coins', verb: () => `Play ${short}`, use: () => this.start(this.booths.find((b) => b.x === x)!) } as Usable }; return o; }

  private hoops(x: number): Booth {
    const b = this.use(x, 'HOOPS', '🏀', 'Hoops'), hoops = [-2.8, 0, 2.8].map((hx, i) => { const g = new THREE.Group(), k = new Kit(); k.box(1.9, 1.3, 0.1, 0xffffff, 0, 0.55, -0.5).box(0.8, 0.07, 0.04, 0xff5d3a, 0, 0.7, -0.44).box(0.8, 0.07, 0.04, 0xff5d3a, 0, 0.25, -0.44).add(new THREE.TorusGeometry(0.48, 0.05, 8, 26).rotateX(Math.PI / 2), 0xff5d3a, 0, 0, 0.02).cyl(0.07, 0.07, 3, 0x5b6480, 0, 0.6, -0.62); shine(k.mesh(g), 0.6); const net = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.3, 0.6, 12, 4, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); net.position.set(0, -0.32, 0.02); g.add(net); b.group.add(g); g.position.set(hx, 2.1 + (i === 1 ? 0.6 : 0), -7.4); return { g, hx, net, sw: 0 }; });
    return { ...b, shots: 5, need: 3, arc: 2.2, reset: () => {}, aim: (t, o) => { const s = Math.sin(t * 1.35) * 3.9; o.set(s, 2.35 + 0.6 * Math.max(0, 1 - Math.abs(s) / 1.6), -7.3); },
      land: (p) => { const h = hoops.find((q) => Math.abs(q.g.position.x - p.x) < 0.52); if (h) h.sw = 0.6; return h ? 1 : 0; }, move: (dt, t) => hoops.forEach((h, i) => { h.g.position.x = h.hx + (i === 1 ? 0 : Math.sin(t * 0.8) * 0.35); h.sw = Math.max(0, h.sw - dt); h.net.scale.set(1 + Math.sin(h.sw * 30) * h.sw * 0.5, 1 + h.sw * 0.8, 1); }) };
  }
  private buckets(x: number): Booth {
    const b = this.use(x, 'HIT THE BUCKETS', '🪣', 'Hit the buckets'), k = new Kit(); k.box(6.4, 1.3, 1.6, 0x8a5a33, 0, 0.7, -6.8).box(6.8, 0.12, 2, 0xffc928, 0, 1.38, -6.8); shine(k.mesh(b.group), 0.6);
    const g = new Kit().cyl(0.46, 0.34, 0.86, 0xffffff, 0, 0, 0, {}, 18).cyl(0.42, 0.42, 0.04, 0x33384f, 0, 0.42, 0, {}, 18).add(new THREE.TorusGeometry(0.46, 0.04, 6, 22).rotateX(Math.PI / 2), 0xc4c9d8, 0, 0.42, 0).ball(0.13, 0xffffff, -0.15, 0.08, 0.38, { sz: 0.6 }).ball(0.13, 0xffffff, 0.15, 0.08, 0.38, { sz: 0.6 }).ball(0.06, 0x1b1b2f, -0.14, 0.08, 0.46).ball(0.06, 0x1b1b2f, 0.14, 0.08, 0.46).box(0.24, 0.05, 0.05, 0x1b1b2f, 0, -0.16, 0.39).geo(), col = [0xff5d73, 0x3d8bff, 0xffc928, 0x5ed96b, 0xb388ff, 0xff8a3c];
    const spots = [[-1.1, 0], [0, 0], [1.1, 0], [-0.55, 1], [0.55, 1], [0, 2]], list = spots.map(([bx, r], i) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, color: col[i], roughness: 0.4, metalness: 0.2 })); m.castShadow = true; b.group.add(m); return { m, x: bx, r, v: V(0, 0, 0), w: V(0, 0, 0), down: false }; });
    const reset = () => list.forEach((o) => { o.down = false; o.m.position.set(o.x, 1.88 + o.r * 0.88, -6.8); o.m.rotation.set(0, 0, 0); o.v.set(0, 0, 0); }); reset();
    const push = (o: typeof list[0], fx: number) => { if (o.down) return 0; o.down = true; o.v.set(fx * 3 + (Math.random() - 0.5) * 2, 2.5 + Math.random() * 2, -1.6 - Math.random()); o.w.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 6, -fx * 7); return 1; };
    return { ...b, shots: 3, need: 5, arc: 0.7, reset, aim: (t, o) => o.set(Math.sin(t * 1.7) * 2.1, 2.75 + Math.sin(t * 0.83 + 1) * 0.95, -6.3),
      land: (p) => { let n = 0; for (const o of list) if (!o.down && Math.abs(o.m.position.x - p.x) < 0.75 && Math.abs(o.m.position.y - p.y) < 0.72) n += push(o, Math.sign(o.x - p.x) || 1); if (n) for (let q = 0; q < 2; q++) for (const o of list) if (!o.down && o.r > 0 && list.filter((u) => u.r === o.r - 1 && Math.abs(u.x - o.x) < 0.7).some((u) => u.down)) n += push(o, Math.sign(o.x) || 1); return n; },
      move: (dt) => { for (const o of list) if (o.down) { o.v.y -= 11 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.w.x * dt; o.m.rotation.y += o.w.y * dt; o.m.rotation.z += o.w.z * dt; if (o.m.position.y < 0.45) { o.m.position.y = 0.45; o.v.set(o.v.x * 0.5, Math.abs(o.v.y) * 0.35, o.v.z * 0.5); o.w.multiplyScalar(0.5); } o.m.position.z = Math.max(-8.2, o.m.position.z); o.m.position.x = THREE.MathUtils.clamp(o.m.position.x, -4.2, 4.2); } } };
  }
  private toss(x: number): Booth {
    const b = this.use(x, 'RING TOSS', '🦄', 'Ring toss'), k = new Kit(); for (let i = 0; i < 5; i++) k.cyl(0.85, 0.95, 0.7, [0xffc928, 0x5ce1e6][i % 2], -3.6 + i * 1.8, 0.4, -6.4, {}, 18).cyl(0.72, 0.72, 0.04, 0x33384f, -3.6 + i * 1.8, 0.76, -6.4, {}, 18); k.box(9.2, 1.0, 0.2, 0x7a5cff, 0, 0.5, -5.3); shine(k.mesh(b.group), 0.6);
    const g = [0, 1, 2].map((i) => bakeMonster({ color: [0xff8fc7, 0x9be15d, 0xffb347][i], shape: ['round', 'pear', 'egg'][i], eyes: [2, 1, 3][i], teeth: 'grin', size: 0.72, seed: 70 + i }, { emo: 'laugh', cheer: 0.6 }, (m) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 12), new THREE.MeshStandardMaterial({ color: 0xffe14d })); h.position.set(0, (m.top ?? 1.6) + 0.35, 0.02); m.g.add(h); }));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }), list = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(g[i % 3], mat); m.castShadow = true; b.group.add(m); return { m, x: -3.6 + i * 1.8, up: 0, ring: null as THREE.Mesh | null, happy: 0 }; }), rg = new THREE.TorusGeometry(0.4, 0.06, 8, 24).rotateX(Math.PI / 2), rm = new THREE.MeshStandardMaterial({ color: 0xffe14d, roughness: 0.4 });
    return { ...b, shots: 4, need: 2, arc: 1.6, reset: () => list.forEach((o) => { if (o.ring) { o.m.remove(o.ring); o.ring = null; } o.happy = 0; }), aim: (t, o) => o.set(Math.sin(t * 1.15) * 4.1, 2.35, -6.3),
      land: (p) => { const o = list.find((q) => !q.ring && q.up > 0.55 && Math.abs(q.x - p.x) < 0.62); if (!o) return 0; o.happy = 2; o.ring = new THREE.Mesh(rg, rm); o.ring.position.y = 1.75; o.m.add(o.ring); return 1; },
      move: (dt, t, near) => { if (!near) return; list.forEach((o, i) => { const want = o.ring ? 1 : THREE.MathUtils.smoothstep(Math.sin(t * 0.9 + i * 2.1), -0.35, 0.1); o.up += (want - o.up) * Math.min(1, dt * 7); o.happy = Math.max(0, o.happy - dt); o.m.position.set(o.x, -1.0 + o.up * 1.7 + Math.abs(Math.sin(t * 6 + i)) * 0.06 + Math.abs(Math.sin(o.happy * 8)) * 0.35, -6.4); o.m.rotation.y = Math.sin(t * 1.3 + i) * 0.25 + (o.happy > 0 ? o.happy * 6 : 0); if (o.ring) o.ring.position.y = Math.max(1.5, o.ring.position.y - dt); }); } };
  }
  private dunk(x: number): Booth {
    const b = this.use(x, 'DUNK THE JOKER', '💦', 'Dunk the joker'), k = new Kit(); for (const s of [-1, 1]) k.box(0.16, 2.3, 0.16, 0xffc928, -1.2 + s * 1.7, 1.2, -5.3).box(0.16, 2.3, 0.16, 0xffc928, -1.2 + s * 1.7, 1.2, -7.9); k.box(3.5, 0.16, 0.16, 0xffc928, -1.2, 2.3, -5.3).box(3.5, 0.3, 2.7, 0x2a7fc9, -1.2, 0.2, -6.6).box(3.5, 2.2, 0.1, 0x7fd8ff, -1.2, 1.2, -7.9).cyl(0.1, 0.1, 4, 0x5b6480, 2.3, 2, -7, {}, 8).box(2.2, 0.12, 0.12, 0x5b6480, 1.2, 3.1, -7); shine(k.mesh(b.group), 0.6);
    const water = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.7, 2.4), new THREE.MeshStandardMaterial({ color: 0x3fb8f0, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false })); water.position.set(-1.2, 1.15, -6.6); b.group.add(water);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: 0xff5d73 })); seat.position.set(-1.2, 2.55, -6.9); b.group.add(seat);
    const joker = new THREE.Mesh(bakeMonster({ color: 0x9b6bff, shape: 'squat', eyes: 2, top: 'horns', teeth: 'fang', size: 0.8, seed: 91 }, { emo: 'laugh', cheer: 0.8 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })); joker.castShadow = true; b.group.add(joker);
    const face = new THREE.Group(), fk = new Kit(); for (let i = 0; i < 4; i++) fk.cyl(0.86 - i * 0.22, 0.86 - i * 0.22, 0.1 + i * 0.03, i % 2 ? 0xffffff : 0xff3d6e, 0, 0, 0, { rx: Math.PI / 2 }, 26); fk.mesh(face); face.position.set(2.3, 2.4, -6.7); b.group.add(face); let fall = -1, tip = 0;
    return { ...b, shots: 3, need: 1, arc: 0.9, reset: () => {}, aim: (t, o) => o.set(2.3 + Math.sin(t * 1.9) * 2.1, 2.4 + Math.sin(t * 1.27 + 0.6) * 1.0, -6.55), land: (p) => { if (Math.hypot(p.x - 2.3, p.y - 2.4) > 0.82) return 0; fall = 0; tip = 1; return 1; },
      move: (dt, t, near) => { if (!near) return; tip = Math.max(0, tip - dt * 1.4); face.rotation.x = -Math.sin(tip * Math.PI) * 1.2; let y = 2.6 + Math.abs(Math.sin(t * 4)) * 0.12, r = Math.sin(t * 3) * 0.12; if (fall >= 0) { const was = fall; fall += dt; y = Math.max(0.35, 2.6 - fall * fall * 9) + (fall > 0.5 ? Math.sin(fall * 6) * 0.1 + Math.min(0.5, (fall - 0.5) * 0.5) : 0); r = fall * 1.2; if (was < 0.42 && fall >= 0.42) { const q = V(x - 1.2, PAVE + 2.1, this.z - 6.5); this.k.fx.splash(q, q.y, 2.2); this.k.sp.burst(q, 40, [0x9fe6ff, 0xffffff], 5, 0.12, -7); } if (fall > 4.5) fall = -1; } joker.position.set(-1.2, y, -6.8); joker.rotation.z = r; seat.rotation.z = fall >= 0 ? -1.3 * Math.min(1, fall * 6) : 0; } };
  }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.on) { this.throwU.p.set(this.on.x + 3, PAVE + 0.75, this.z + 0.4); return { u: this.throwU, d: -5 }; }
    if (p.z < this.z || p.z > this.z + 6) return null; for (const b of this.booths) { const d = Math.hypot(b.x - p.x, this.z + 1.3 - p.z); if (d < b.u.reach) return { u: b.u, d }; } return null;
  }
  private start(b: Booth) {
    const L = this.k.learner(); if (!L) return; if (L.p.coins < 2) { this.k.ui.toast('It costs 2 coins. Play a game with a monster to win some!', 3.2); return; }
    L.addCoins(-2); this.k.onCoins(); this.on = b; this.left = b.shots; this.got = 0; this.lock = 0.5; this.endT = 0; this.won = false; b.reset(); const P = this.k.player; P.teleport(b.x, PAVE + 0.05, this.z + 1.25, Math.PI); this.k.cam.snap(P.position, 0); this.show();
  }
  /** leave in the middle (Esc, ○) */ quit() { if (!this.on) return; this.on = null; this.shot = null; this.ball.visible = this.ring.visible = this.hoopRing.visible = false; this.dots.style.display = 'none'; const P = this.k.player; P.carry = null; P.act = null; }
  private show() { const b = this.on!; this.dots.style.display = 'flex'; this.dots.textContent = `${b.icon.repeat(this.left) || '✨'}   ⭐ ${this.got}/${b.need}`; }
  private throw() {
    const b = this.on; if (!b || this.shot || this.lock > 0 || this.endT > 0) return; const P = this.k.player, from = P.position.add(V(0.35, 1.7, -0.3)), to = V(0, 0, 0); b.aim(this.t, to); to.add(b.group.position); this.left--; this.shot = { from, to, t: 0, dur: 0.62, h: b.arc }; P.act = { emo: 'happy', throwArm: 0 }; this.show();
  }
  private landed(b: Booth, to: THREE.Vector3) {
    const n = b.land(this.p.copy(to).sub(b.group.position)); this.got += n; if (n) { this.k.sp.burst(to, 26, undefined, 4, 0.1, -3); this.k.player.bounce(3.4); } else this.k.fx.dust(to, 0.5, 0xe2d3b4);
    this.show(); if (this.got >= b.need) { this.endT = 1.1; this.won = true; } else if (!this.left || this.got + this.left < b.need && b.name !== 'HIT THE BUCKETS') this.endT = 1.2; else this.lock = 0.25;
  }
  private prize() {
    const L = this.k.learner(), { ui, sp, player } = this.k; if (!L) return; const have = (L.p.plush ??= []), free = PLUSH.map((_, i) => i).filter((i) => !have.includes(i)), at = player.position.add(V(0, 3.4, 0));
    for (let i = 0; i < 3; i++) sp.firework(at.clone().add(V(i * 2 - 2, 4 + i, 2)));
    if (!free.length) { L.addCoins(6); this.k.onCoins(); ui.toast('🏆 You have every toy! Here are 6 coins.', 3.4); return; }
    const i = free[(Math.random() * free.length) | 0]; have.push(i); L.save(); if (this.toy) { this.group.remove(this.toy); this.toy.geometry.dispose(); } const g = new Kit(); plush(g, i, 0, 0, 0, 1.2); this.toy = new THREE.Mesh(g.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); this.group.add(this.toy); this.toyT = 3.6; ui.toast(have.length === 1 ? `🧸 You won ${PLUSH[i][0]}! It goes to your apartment.` : `🧸 You won ${PLUSH[i][0]}! Toy ${have.length} of ${PLUSH.length}`, 3.8); this.onWin(PLUSH[i][0]);
  }
  /** once a frame while the child is in the park */
  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; for (const b of this.booths) { const near = Math.abs(b.x - kid.x) < 60 && Math.abs(this.z - kid.z) < 60; b.move(dt, this.t, near); }
    if (this.toy) { this.toyT -= dt; const p = this.k.player.position; this.toy.visible = this.toyT > 0; this.toy.position.set(p.x, p.y + 2.2 + Math.sin(this.toyT * 4) * 0.12, p.z); this.toy.rotation.y += dt * 2.6; this.toy.scale.setScalar(Math.min(1, (3.6 - this.toyT) * 3, this.toyT * 3 + 0.01)); }
    const b = this.on; if (!b) return; const P = this.k.player; this.lock -= dt; P.facing = Math.PI;
    b.aim(this.t, this.ring.position); this.ring.position.add(b.group.position); this.ring.visible = !this.shot && this.endT <= 0; const s = 1 + Math.sin(this.t * 9) * 0.08; this.ring.scale.set(s, s, s);
    if (this.shot) {
      const o = this.shot, m = b.icon === '🦄' ? this.hoopRing : this.ball; o.t += dt; const u = Math.min(1, o.t / o.dur); m.visible = true; m.position.lerpVectors(o.from, o.to, u); m.position.y += Math.sin(u * Math.PI) * o.h; m.rotation.x += dt * 9; if (m === this.hoopRing) m.rotation.set(0, m.rotation.y + dt * 9, 0); P.act = { emo: 'happy', throwArm: Math.max(0, 1 - o.t * 3) * -2.6 + 0.2 };
      if (u >= 1) { m.visible = false; this.shot = null; P.act = null; this.landed(b, o.to); }
    }
    if (this.endT > 0) { if (this.won) P.act = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(this.t * 7)) * 0.3 }; this.endT -= dt; if (this.endT <= 0) { if (this.won) this.prize(); else this.k.ui.toast('So close! Try again.', 2); this.quit(); } }
  }
  /** over the child's shoulder at the targets */
  shot3() { const b = this.on!; return { eye: V(b.x + 0.9, PAVE + 3.2, this.z + 5.2), at: V(b.x, PAVE + 2.0, this.z - 6.5), fov: 52 }; }
}
