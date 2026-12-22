// The parachute: a big striped monster canopy with eyes and a grin. It pops open over the child,
// sways as it steers, and flops down behind them after the landing.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Player } from '../actors/player';
import type { Sparkles } from '../fx/sparkles';

const COLS = [0xff5ca8, 0xffc928, 0x35c4b5, 0x7a5cff, 0xff7a3d, 0x4aa8ff], UP = 5.2, R0 = 3.6;

export class Parachute {
  private g = new THREE.Group(); private canopy: THREE.Mesh; private lines: THREE.Mesh;
  private k = 0; private fall = 0; private t = 0; private wind = 0; private hang = new THREE.Vector3();

  constructor(scene: THREE.Scene, private player: Player, private sp: Sparkles) {
    this.g.name = 'parachute'; this.g.visible = false; scene.add(this.g);
    const k = new Kit(), N = 12;
    // stripes of cloth, puffed out between the seams
    for (let i = 0; i < N; i++) {
      const w = (Math.PI * 2) / N, geo = new THREE.SphereGeometry(R0, 6, 9, i * w, w, 0, Math.PI * 0.47), p = geo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < p.count; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v), a = Math.atan2(z, -x), u = (((a % w) + w) % w) / w, puff = 1 + Math.sin(u * Math.PI) * 0.075 * (1 - y / R0); p.setXYZ(v, x * puff, y * 0.72, z * puff); }
      geo.computeVertexNormals(); k.add(geo, COLS[i % 6]);
    }
    k.ball(0.34, 0xffffff, 0, R0 * 0.73, 0, { sy: 0.5 });
    // the face looks the way it flies
    for (const s of [-1, 1]) k.ball(0.62, 0xffffff, s * 0.95, 1.55, 2.75, { sz: 0.5, rx: -0.5 }).ball(0.3, 0x1b1b2f, s * 0.95, 1.6, 3.05, { sz: 0.45, rx: -0.5 }).ball(0.1, 0xffffff, s * 0.95 + 0.1, 1.75, 3.14);
    k.add(new THREE.TorusGeometry(0.85, 0.09, 8, 24, Math.PI), 0x1b1b2f, 0, 0.9, 3.42, { rz: Math.PI, rx: -0.2 }); for (const s of [-1, 1]) k.cone(0.13, 0.3, 0xffffff, s * 0.34, 0.24, 3.52, { rz: Math.PI, rx: 0.2 }, 8);
    this.canopy = k.mesh(this.g, { side: THREE.DoubleSide, roughness: 0.8 });
    const l = new Kit(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) { const w = (i / N) * Math.PI * 2, s = Math.sign(Math.cos(w)) || 1; a.set(Math.cos(w) * R0, 0.05, Math.sin(w) * R0); b.set(s * 0.3, -UP + 1.35, 0); const d = b.clone().sub(a), n = d.length(), g = new THREE.CylinderGeometry(0.018, 0.018, n, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); l.add(g, 0xfff3dc, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }
    this.lines = l.mesh(this.g); this.lines.castShadow = false;
  }
  update(dt: number) {
    this.t += dt; const p = this.player, s = p.sky;
    if (s && !s.open) { this.wind -= dt; if (this.wind <= 0) { this.wind = 0.05; const q = p.mesh.position; this.sp.burst(new THREE.Vector3(q.x + (Math.random() - 0.5) * 3, q.y - 2.5, q.z + (Math.random() - 0.5) * 3), 1, [0xffffff], 0.2, 0.07, -26); } }
    if (s?.open) {
      this.fall = 0; this.k += (1 - this.k) * Math.min(1, dt * 7); this.g.visible = true;
      const m = p.mesh, puff = 1 + Math.sin(this.t * 2.6) * 0.02 + Math.max(0, 1 - s.openT * 1.4) * Math.sin(s.openT * 16) * 0.16; this.hang.set(0, UP, 0).applyEuler(m.rotation).add(m.position);
      this.g.position.copy(this.hang); this.g.rotation.copy(m.rotation); this.g.scale.set(this.k * puff, 0.35 + this.k * 0.65 * (2 - puff), this.k * puff); this.lines.visible = true;
    } else if (this.g.visible) {
      // down: the cloth floats on ahead of the child (never into the camera), sinks and is gone
      this.fall += dt; this.lines.visible = false; this.k = 0; const u = Math.min(1, this.fall / 1.3), gy = p.mesh.position.y;
      this.g.position.y += (gy + 0.1 - this.g.position.y) * Math.min(1, dt * 3.2); const go = dt * 9 * Math.exp(-this.fall * 1.6); this.g.position.x += Math.sin(this.g.rotation.y) * go; this.g.position.z += Math.cos(this.g.rotation.y) * go;
      this.g.scale.set(0.9 - u * 0.3, Math.max(0.03, 0.9 - u), 0.9 - u * 0.3); if (this.fall > 2.4) { this.g.visible = false; this.sp.burst(this.g.position, 26, undefined, 3, 0.12, -1); }
    }
  }
}
