// The bigger Robot Island: Box City, Robo Run, the belt bridges between the gears, the glass tube and
// the workshop, put together.
import * as THREE from 'three';
import type { R } from '../../../engine/physics';
import { Part, Kit, rbox, botGlow, type Put, type RoboTools, type World, PI, V, Y, DARK, ORANGE, GOLD, SILVER, TEAL, PINK } from './part';
import { BoxCity } from './boxCity';
import { RoboRun } from './run';
import { WhooshTube } from './tube';
import { Workshop } from './workshop';
import { SPANS, SPAN_HALF as HALF, arch, onSpan, BOX, RUN, WORKSHOP } from './plan';
import type { Usable } from '../../interiors';

/** The two bridges: the belt on the right carries you over, the one on the left carries you back. */
class Belts extends Part {
  private tex: THREE.Texture[] = []; private on = false;
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools) {
    super(scene, R1, world, k, 'belt bridges'); const mk = (bg: string, fg: string) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.fillStyle = '#00000022'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 32, 128, 4); x.strokeStyle = fg; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(30, 84); x.lineTo(64, 44); x.lineTo(98, 84); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; this.tex.push(t); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1, roughness: 0.9 }); }, there = mk('#23586e', '#7af2ff'), back = mk('#6e3a23', '#ffc28a');
    for (const s of SPANS) { const n = 18, L = s.len / n, kit = new Kit(), glow = new Kit(); const P = (t: number, u: number) => V(s.x0 + s.dx * t + s.dz * u, Y + arch(s, t), s.z0 + s.dz * t - s.dx * u);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) * L, p = P(t, 0), y0 = arch(s, i * L), y1 = arch(s, (i + 1) * L), rx = -Math.atan2(y1 - y0, L), len = Math.hypot(L, y1 - y0) + 0.06, at = (u: number, w: number, h: number, dy: number, c: number) => { const q = P(t, u); kit.add(rbox(w, h, len, Math.min(w, h) * 0.25).rotateX(rx), c, q.x, q.y + dy, q.z, { ry: s.yaw }); }; at(0, HALF * 2 + 0.2, 0.5, -0.27, DARK); at(0, 0.5, 0.24, 0.08, GOLD); for (const d of [-1, 1]) { at(d * HALF, 0.4, 0.5, 0.16, i % 2 ? ORANGE : SILVER); const r = P(t, d * HALF); kit.cyl(0.07, 0.07, 1.1, SILVER, r.x, r.y + 0.7, r.z, {}, 8); glow.ball(0.13, i % 2 ? 0x7af2ff : 0xffb45c, r.x, r.y + 1.32, r.z); this.solid(r.x, r.y + 0.6, r.z, 0.16, 0.6, len / 2, s.yaw, true, rx); } this.solid(p.x, p.y - 0.25, p.z, HALF + 0.1, 0.25, len / 2, s.yaw, false, rx); if (i % 4 === 2 && i > 3 && i < 15) for (const d of [-5, 5]) { const r = P(t, d); kit.cyl(0.4, 0.55, 12, TEAL, r.x, r.y - 6.4, r.z, {}, 14); } }
      for (const d of [-1, 1]) { const pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n * 2; i++) for (const e of [0, 1]) { const t = (i / (n * 2)) * s.len, p = P(t, d * (0.35 + e * (HALF - 0.7))); pos.push(p.x, p.y + 0.02, p.z); uv.push(d > 0 ? 1 - e : e, (d > 0 ? -1 : 1) * t / 3.6); } for (let i = 0; i < n * 2; i++) { const q = i * 2; if (d > 0) idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); else idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } const m = new THREE.Mesh(g, d > 0 ? back : there); m.receiveShadow = true; this.g.add(m); }
      this.put(kit, glow); }
    this.g.traverse((o) => { o.userData.noCollide = true; }); void PINK; void PI; void botGlow;
  }
  step() { const P = this.k.player, p = P.position; let go = false; if (this.near < 60 && !P.carry && !P.seat && !this.k.S.hold) for (const s of SPANS) { const o = onSpan(s, p.x, p.z); if (!o || Math.abs(o.u) > HALF - 0.2 || Math.abs(p.y - Y - arch(s, o.t)) > 0.5 || !P.grounded) continue; /* against the belt it goes slower, so walking still gets the child across */ const w = o.u < -0.2 ? 1 : o.u > 0.2 ? -1 : 0, v = w * ((Math.sin(P.facing) * s.dx + Math.cos(P.facing) * s.dz) * w < -0.3 ? 2.6 : 7.5); P.drift.set(s.dx * v, 0, s.dz * v); go = true; this.on = true; } if (!go && this.on) { P.drift.set(0, 0, 0); this.on = false; } }
  update(dt: number, kid: THREE.Vector3) { this.near = Math.min(...SPANS.map((s) => Math.hypot(kid.x - (s.x0 + s.x1) / 2, kid.z - (s.z0 + s.z1) / 2))); if (this.near > 330) return; for (const t of this.tex) t.offset.y = (t.offset.y - dt * 2.08) % 1; }
}

export class RoboMore {
  readonly box: BoxCity; readonly run: RoboRun; readonly tube: WhooshTube; readonly shop: Workshop; readonly belts: Belts; readonly parts: Part[];
  /** where each one is, to leave it out when the child is far away */ readonly zones: [Part, THREE.Box3][];
  constructor(scene: THREE.Scene, RAPIER: R, world: World, k: RoboTools) {
    this.belts = new Belts(scene, RAPIER, world, k); this.box = new BoxCity(scene, RAPIER, world, k); this.run = new RoboRun(scene, RAPIER, world, k); this.tube = new WhooshTube(scene, RAPIER, world, k); this.shop = new Workshop(scene, RAPIER, world, k); this.parts = [this.belts, this.box, this.run, this.tube, this.shop];
    const b = (x: number, z: number, r: number, y0 = -25, y1 = 40) => new THREE.Box3(V(x - r, y0, z - r), V(x + r, y1, z + r)); this.zones = [[this.belts, b(60, 1190, 110)], [this.box, b(BOX.x, BOX.z, 140)], [this.run, b(RUN.x, RUN.z, 122)], [this.tube, new THREE.Box3(V(-186, -14, 1118), V(296, 76, 1350))], [this.shop, b(96, 1118, 12, 0, 10)]];
    this.city(); this.spots.run.copy(this.run.coachP); this.spots.tube.copy(this.tube.mouths[0].at); this.spots.shop.set(WORKSHOP.x + Math.sin(WORKSHOP.yaw) * 4.6, Y, WORKSHOP.z + Math.cos(WORKSHOP.yaw) * 4.6);
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { let b: { u: Usable; d: number } | null = null; for (const q of this.parts) { const o = q.best(p); if (o && (!b || o.d < b.d)) b = o; } return b; }
  step(dt: number) { for (const p of this.parts) p.step(dt); }
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) { for (const p of this.parts) p.update(dt, kid, eye); this.city(); }
  /** the places on the island's map; MINI stands where the child left it */ readonly spots = { city: V(), run: V(), tube: V(), shop: V() };
  private city() { const m = this.box; this.spots.city.set(m.p.x + Math.sin(m.yaw) * 5, Y, m.p.z + Math.cos(m.yaw) * 5); }
  lights(put: Put) { for (const p of this.parts) p.lights(put); }
}
