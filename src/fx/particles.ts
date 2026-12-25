// Small physical effects: dust from footsteps and landings, water splashes, ripples.
import * as THREE from 'three';
import { sfx } from '../audio/sfx';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; grow: number; g: number; c: THREE.Color; active: boolean }
interface Ring { x: number; y: number; z: number; t: number; max: number; size: number; active: boolean }

const N = 400, NR = 40;

export class Particles {
  private ps: P[] = [];
  private rings: Ring[] = [];
  private im: THREE.InstancedMesh;
  private ringIm: THREE.InstancedMesh;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private sc = new THREE.Vector3();
  private next = 0;
  private nextRing = 0;

  /** the camera: puffs that come close to it get small, so they never cover the picture */ eye: THREE.Vector3 | null = null;
  constructor(scene: THREE.Scene) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, opacity: 0.85, depthWrite: false });
    this.im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, N);
    this.im.frustumCulled = false; this.im.castShadow = false;
    this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) {
      this.ps.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0, grow: 0, g: 0, c: new THREE.Color(), active: false });
      this.im.setColorAt(i, new THREE.Color(1, 1, 1));
      this.im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
    }
    scene.add(this.im);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8f7ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    this.ringIm = new THREE.InstancedMesh(new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2), ringMat, NR);
    this.ringIm.frustumCulled = false;
    this.ringIm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < NR; i++) { this.rings.push({ x: 0, y: 0, z: 0, t: 0, max: 1, size: 1, active: false }); this.ringIm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    scene.add(this.ringIm);
  }

  private spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grow: number, g: number, color: THREE.ColorRepresentation) {
    const i = this.next, p = this.ps[i]; this.next = (i + 1) % N;
    Object.assign(p, { x, y, z, vx, vy, vz, life, max: life, size, grow, g, active: true });
    p.c.set(color);
    this.im.setColorAt(i, p.c);
    this.im.instanceColor!.needsUpdate = true;
  }

  /** A puff of dust at the feet. power 0..1 */
  dust(pos: THREE.Vector3, power = 0.5, color: THREE.ColorRepresentation = 0xd9cdb8, grow = 0.35) {
    const n = Math.round(2 + power * 8);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.4 + Math.random() * 0.8) * (0.6 + power);
      this.spawn(pos.x + Math.cos(a) * 0.15, pos.y + 0.05, pos.z + Math.sin(a) * 0.15, Math.cos(a) * sp, 0.3 + Math.random() * 0.5 * power, Math.sin(a) * sp,
        0.5 + Math.random() * 0.4, 0.06 + 0.06 * power, grow, -0.6, color);
    }
  }

  /** Droplets thrown up from the water surface. power 0..1 */
  splash(pos: THREE.Vector3, waterY: number, power = 0.5, mud = false, ring = 0.6 + power * 1.4) {
    const n = Math.round(4 + power * 18); sfx(mud ? 'mud' : power < 0.42 ? 'splash1' : power < 1 ? 'splash2' : 'splash3', { at: pos, vol: mud ? Math.min(1, 0.4 + power * 0.5) : power < 0.42 ? 0.5 + power : 0.8 });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.5 + Math.random()) * (0.5 + power * 1.3);
      this.spawn(pos.x + Math.cos(a) * 0.2, waterY + 0.02, pos.z + Math.sin(a) * 0.2, Math.cos(a) * sp, 1.5 + Math.random() * 2.5 * power, Math.sin(a) * sp,
        0.5 + Math.random() * 0.3, 0.035 + Math.random() * 0.03, 0, -9.8, mud ? (i % 3 ? 0x6b4a2a : 0x8a6238) : i % 3 ? 0xbfe9ff : 0xffffff);
    }
    if (ring) this.ripple(pos.x, waterY + 0.01, pos.z, ring);
  }

  ripple(x: number, y: number, z: number, size = 1) {
    const r = this.rings[this.nextRing]; this.nextRing = (this.nextRing + 1) % NR;
    Object.assign(r, { x, y, z, t: 0, max: 1.1, size, active: true });
  }

  update(dt: number) {
    let any = false;
    this.ps.forEach((p, i) => {
      if (!p.active) return;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; this.im.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); any = true; return; }
      p.vy += p.g * dt;
      p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = p.life / p.max, s = p.size * (1 + (1 - k) * p.grow * 4) * Math.min(1, k * 3) * (this.eye ? Math.max(0, Math.min(1, (Math.hypot(p.x - this.eye.x, p.y - this.eye.y, p.z - this.eye.z) - 0.8) / 4)) : 1);
      this.m4.compose(this.v.set(p.x, p.y, p.z), this.q, this.sc.setScalar(s));
      this.im.setMatrixAt(i, this.m4); any = true;
    });
    if (any) this.im.instanceMatrix.needsUpdate = true;
    let anyR = false;
    this.rings.forEach((r, i) => {
      if (!r.active) return;
      r.t += dt; anyR = true;
      if (r.t > r.max) { r.active = false; this.ringIm.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); return; }
      const u = r.t / r.max, s = r.size * (0.3 + u * 1.4);
      this.m4.compose(this.v.set(r.x, r.y, r.z), this.q, this.sc.set(s, 1, s));
      this.ringIm.setMatrixAt(i, this.m4);
    });
    if (anyR) this.ringIm.instanceMatrix.needsUpdate = true;
    (this.ringIm.material as THREE.MeshBasicMaterial).opacity = 0.45;
  }
}
