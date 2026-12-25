// Glowing magic bits for the games: sparkle bursts, fireworks, candy rain, star rings,
// a zap beam, and a rainbow. Bright enough to catch the bloom.
import * as THREE from 'three';
import { sfx } from '../audio/sfx';

interface S { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number; g: number; drag: number; spin: number; on: boolean }
const N = 900;
const RAINBOW = [0xff4d4d, 0xff9f1c, 0xffe14d, 0x4ddc6a, 0x3d8bff, 0x9b5cff];

export class Sparkles {
  private s: S[] = [];
  private im: THREE.InstancedMesh;
  private next = 0;
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private sc = new THREE.Vector3();
  private c = new THREE.Color();
  private rainbows: { m: THREE.Mesh; t: number; max: number }[] = [];

  constructor(private scene: THREE.Scene) {
    // a little 4-point star
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.35 : 1; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
    const geo = new THREE.ShapeGeometry(sh);
    this.im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }), N);
    this.im.frustumCulled = false; this.im.renderOrder = 6;
    this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) { this.s.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, size: 0, g: 0, drag: 0, spin: 0, on: false }); this.im.setColorAt(i, new THREE.Color(1, 1, 1)); this.im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    scene.add(this.im);
  }
  /** Move into another scene (rooms). */
  moveTo(parent: THREE.Object3D) { parent.add(this.im); for (const r of this.rainbows) parent.add(r.m); }

  private add(p: THREE.Vector3, v: THREE.Vector3, life: number, size: number, g: number, color: number, drag = 0.6) {
    const i = this.next; this.next = (this.next + 1) % N;
    const s = this.s[i]; s.p.copy(p); s.v.copy(v); s.life = s.max = life; s.size = size; s.g = g; s.drag = drag; s.spin = Math.random() * 6; s.on = true;
    this.c.setHex(color).multiplyScalar(2.2); this.im.setColorAt(i, this.c); this.im.instanceColor!.needsUpdate = true;
  }
  /** Sparkles flying out in all directions. */
  burst(at: THREE.Vector3, n = 30, colors: number[] = RAINBOW, speed = 3, size = 0.09, g = -2) {
    if (n >= 14) sfx('sparkle', { at, vol: Math.min(1, 0.45 + n / 120) }); // (small ones are trails: a motor's sparks, bubbles)
    for (let k = 0; k < n; k++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      this.add(at, v, 0.7 + Math.random() * 0.7, size * (0.6 + Math.random() * 0.8), g, colors[k % colors.length]);
    }
  }
  /** A firework: a rocket trail, then a big round burst. */
  firework(at: THREE.Vector3) {
    const col = RAINBOW[(Math.random() * RAINBOW.length) | 0]; sfx('boom', { at, near: 22, vol: 0.55 });
    for (let k = 0; k < 60; k++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(4 + Math.random());
      this.add(at, v, 1.2 + Math.random() * 0.5, 0.12, -1.5, k % 4 ? col : 0xffffff, 1.2);
    }
  }
  /** Candy and stars falling from the sky around a spot. */
  rain(at: THREE.Vector3, n = 120, r = 5) {
    sfx('shimmer', { at, near: 10 });
    for (let k = 0; k < n; k++) {
      const p = at.clone().add(new THREE.Vector3((Math.random() - 0.5) * r * 2, 5 + Math.random() * 4, (Math.random() - 0.5) * r * 2));
      this.add(p, new THREE.Vector3(0, -1 - Math.random() * 2, 0), 2.5 + Math.random(), 0.12 + Math.random() * 0.08, -1, RAINBOW[k % RAINBOW.length], 0.1);
    }
  }
  /** A beam of sparkles from a to b (a magic zap). */
  zap(a: THREE.Vector3, b: THREE.Vector3, color = 0xb98cff) {
    sfx('zap', { at: a });
    for (let k = 0; k < 40; k++) {
      const u = k / 40, p = a.clone().lerp(b, u).add(new THREE.Vector3((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15));
      this.add(p, new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.6, (Math.random() - 0.5) * 0.6), 0.3 + u * 0.5, 0.08, 0, k % 3 ? color : 0xffffff);
    }
  }
  /** Stars circling over a dizzy head for a while. */
  dizzy(at: THREE.Vector3, secs = 1.6) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      this.add(at.clone().add(new THREE.Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)), new THREE.Vector3(-Math.sin(a) * 2, 0, Math.cos(a) * 2), secs, 0.13, 0, 0xffe14d, 0);
    }
  }
  /** A rainbow arching over a spot. */
  rainbow(at: THREE.Vector3, facing: number, secs = 12, scale = 1) {
    sfx('harp', { vol: 0.8 });
    const g = new THREE.Group();
    RAINBOW.forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(5 - i * 0.26, 0.14, 8, 64, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false }));
      g.add(m);
    });
    g.position.copy(at); g.rotation.y = facing; g.scale.setScalar(scale);
    this.scene.add(g);
    this.rainbows.push({ m: g as any, t: 0, max: secs });
  }

  private qz = new THREE.Quaternion(); private zAxis = new THREE.Vector3(0, 0, 1);
  /** Each frame. The stars turn to face the camera, and are small right in front of it (`eye`). */
  update(dt: number, camQ: THREE.Quaternion, eye?: THREE.Vector3) {
    for (let i = 0; i < N; i++) {
      const s = this.s[i]; if (!s.on) continue;
      s.life -= dt;
      if (s.life <= 0) { s.on = false; this.im.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); continue; }
      s.v.y += s.g * dt; s.v.multiplyScalar(Math.exp(-s.drag * dt));
      s.p.addScaledVector(s.v, dt);
      s.spin += dt * 4;
      const k = s.life / s.max, sz = s.size * Math.min(1, k * 3) * (0.8 + 0.2 * Math.sin(s.spin * 3)) * (eye ? Math.max(0, Math.min(1, (eye.distanceTo(s.p) - 0.8) / 3.2)) : 1);
      this.q.copy(camQ).multiply(this.qz.setFromAxisAngle(this.zAxis, s.spin));
      this.m4.compose(s.p, this.q, this.sc.set(sz, sz, sz));
      this.im.setMatrixAt(i, this.m4);
    }
    this.im.instanceMatrix.needsUpdate = true;
    for (const r of [...this.rainbows]) {
      r.t += dt;
      const o = Math.min(1, r.t / 1.2, (r.max - r.t) / 1.5) * 0.55;
      r.m.children.forEach((c: any) => { c.material.opacity = Math.max(0, o); });
      if (r.t >= r.max) { r.m.parent?.remove(r.m); this.rainbows.splice(this.rainbows.indexOf(r), 1); }
    }
  }
  clearRainbows() { for (const r of this.rainbows) r.m.parent?.remove(r.m); this.rainbows = []; }
}
