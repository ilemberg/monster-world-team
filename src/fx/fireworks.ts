// Fireworks in the sky: a rocket climbs, then a big burst of falling stars. The graphics card
// moves every star by itself, so a whole show is one cheap draw.
import * as THREE from 'three';
import { sfx } from '../audio/sfx';

const SHELLS = 10, PER = 260, TOTAL = SHELLS * PER;
const COLORS = [0xff4d6d, 0xffb703, 0xffe14d, 0x4dff88, 0x35c8ff, 0xb06bff, 0xff6bd6, 0xffffff];

export class Fireworks {
  private pts: THREE.Points;
  private u = { uT: { value: 0 }, uPx: { value: 700 } };
  private k = 0;
  constructor(scene: THREE.Object3D) {
    const g = new THREE.BufferGeometry(), a = (n: string, s: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(TOTAL * s), s));
    a('position', 3); a('aV', 3); a('aC', 3); a('aT', 2); // where it bursts, how each star flies, its colour, when it bursts and what it is (0 star, 1.. rocket)
    (g.attributes.aT.array as Float32Array).fill(-99);
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aV; attribute vec3 aC; attribute vec2 aT; uniform float uT, uPx; varying vec4 vC;
      void main(){ float t = uT - aT.x; vec3 p = position; float a = 0.0, s = 1.0;
        if (aT.y > 0.5) { float k = clamp(1.0 + (t + aT.y * 0.02) / 1.3, 0.0, 1.0); a = step(-1.3, t) * step(t, 0.02) * (1.0 - (aT.y - 1.0) / 24.0); p.y -= aV.y * (1.0 - k) * (1.0 - k) + (1.0 - k) * 6.0; p.x += sin(k * 9.0 + aT.y) * 0.25; s = 0.8; }
        else if (t > 0.0) { float d = (1.0 - exp(-1.7 * t)) / 1.7; p += aV * d; p.y -= 2.4 * t * t; a = smoothstep(2.6, 1.1, t); s = 1.25 - t * 0.25; a *= 0.75 + 0.25 * sin(t * 40.0 + aV.x * 9.0); }
        vC = vec4(aC, a); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = a > 0.01 ? clamp(uPx * s / -mv.z, 1.5, 26.0) : 0.0; }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = vC.a * smoothstep(1.0, 0.25, d); if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * 1.7 + vec3(1.0) * smoothstep(0.45, 0.0, d), a); }`,
    });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 7; this.pts.userData.noCollide = true; scene.add(this.pts);
  }
  /** Send one up from `from`, to burst `h` metres above it. */
  launch(from: THREE.Vector3, h = 45, kind = (Math.random() * 4) | 0) {
    sfx('whistle', { at: from, near: 30, vol: 0.9 }); sfx('boom', { at: { x: from.x, y: from.y + h * 0.6, z: from.z }, near: 60, vol: 0.8, wait: 1.35 });
    const g = this.pts.geometry, P = g.attributes.position as THREE.BufferAttribute, V = g.attributes.aV as THREE.BufferAttribute, C = g.attributes.aC as THREE.BufferAttribute, T = g.attributes.aT as THREE.BufferAttribute;
    const i0 = this.k * PER; this.k = (this.k + 1) % SHELLS;
    const c1 = new THREE.Color(COLORS[(Math.random() * COLORS.length) | 0]), c2 = new THREE.Color(COLORS[(Math.random() * COLORS.length) | 0]), c = new THREE.Color(), v = new THREE.Vector3(), tilt = new THREE.Euler(Math.random(), Math.random() * 3, Math.random()), size = 15 + Math.random() * 9;
    for (let i = 0; i < PER; i++) {
      const j = i0 + i, rocket = i < 22;
      P.setXYZ(j, from.x, from.y + h, from.z); T.setXY(j, this.u.uT.value + 1.35, rocket ? 1 + i : 0);
      if (rocket) { V.setXYZ(j, 0, h, 0); C.setXYZ(j, 1, 0.75, 0.35); continue; }
      v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      if (kind === 1) { const a = (i / PER) * Math.PI * 2 * 3; if (i % 3) v.set(Math.cos(a), 0, Math.sin(a)).applyEuler(tilt); else v.multiplyScalar(0.45); } // a ring round a ball
      if (kind === 2) { const a = Math.random() * Math.PI * 2; v.set(16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), Math.random() * 2 - 1).multiplyScalar(1 / 15); } // a heart
      v.multiplyScalar(size * 1.7 * (kind === 2 ? 1 : kind === 3 ? 0.35 + Math.random() * 0.9 : 0.94 + Math.random() * 0.12));
      V.setXYZ(j, v.x, v.y, v.z); c.copy(kind === 1 && !(i % 3) ? c2 : i % 5 ? c1 : c2); C.setXYZ(j, c.r, c.g, c.b);
    }
    for (const b of [P, V, C, T]) { b.addUpdateRange(i0 * b.itemSize, PER * b.itemSize); b.needsUpdate = true; }
  }
  update(dt: number, show: boolean) { this.u.uT.value += dt; this.pts.visible = show; }
}
