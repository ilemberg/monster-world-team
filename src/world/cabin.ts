// The child's log cabin in the mountain woods. The room inside is in interiors.ts; this is
// the outside: log walls, a snowy roof, a porch, firewood, and a chimney that smokes while
// the fire inside is lit.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import { Kit, signTex } from './kit';
import { CABIN } from './terrain';
import { cabinState } from './interiors';

type World = InstanceType<R['World']>;
const W = 9, D = 7, H = 3.4;

export class Cabin {
  group = new THREE.Group();
  /** works like a city building, so the same "go in" and "come out" code runs */
  b: any;
  private smoke: { m: THREE.Mesh; t: number }[] = [];
  private winM: THREE.MeshBasicMaterial;
  constructor(scene: THREE.Scene, RAPIER: R, world: World) {
    const { x, y, z } = CABIN, g = this.group; g.name = 'cabin'; g.position.set(x, y, z); scene.add(g);
    const k = new Kit(), logs = [0x8a5a33, 0x94633a, 0x7d5030], dark = 0x5e3a1c, stone = 0x9a94a6, snow = 0xc3cfe4;
    k.box(W + 0.6, 0.4, D + 0.6, stone, 0, 0.1, 0);
    // walls of round logs, crossing at the corners
    for (let i = 0; i < 9; i++) {
      const yy = 0.45 + i * 0.37, c = logs[i % 3];
      for (const s of [-1, 1]) {
        k.cyl(0.2, 0.2, W + 0.9, c, 0, yy, s * D / 2, { rz: Math.PI / 2 }, 9);
        k.cyl(0.2, 0.2, D + 0.9, c, s * W / 2, yy + 0.18, 0, { rx: Math.PI / 2 }, 9);
      }
    }
    // gables and the snowy roof
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.cyl(0.19, 0.19, D * (1 - i / 6.2), logs[(i + 1) % 3], s * W / 2, H + 0.45 + i * 0.36, 0, { rx: Math.PI / 2 }, 9);
    const slope = Math.atan2(2.35, D / 2), len = Math.hypot(2.35, D / 2) + 1.1;
    for (const s of [-1, 1]) {
      k.box(W + 1.8, 0.16, len, dark, 0, H + 1.32, s * (D / 4 + 0.3), { rx: s * slope });
      k.box(W + 1.9, 0.26, len * 0.98, snow, 0, H + 1.52, s * (D / 4 + 0.3), { rx: s * slope });
      for (let i = 0; i < 12; i++) k.ball(0.32, snow, -W / 2 - 0.6 + i * 0.93, H + 0.42, s * (D / 2 + 0.95), { sy: 0.7 });
    }
    // chimney on the left
    k.box(1.3, 6.6, 1.1, stone, -W / 2 - 0.55, 3.3, -0.8); k.box(1.5, 0.25, 1.3, dark, -W / 2 - 0.55, 6.65, -0.8); k.box(1.35, 0.2, 1.15, snow, -W / 2 - 0.55, 6.85, -0.8);
    // door frame, windows and shutters in red
    const f = D / 2 + 0.2;
    k.box(2.0, 3.0, 0.14, dark, 0, 1.5, f - 0.03); k.box(1.6, 2.7, 0.14, 0xc0392b, 0, 1.38, f + 0.02); k.ball(0.09, 0xffd23f, 0.55, 1.35, f + 0.14);
    for (const sx of [-1, 1]) { k.box(1.6, 1.4, 0.14, 0xfff3dc, sx * 2.9, 1.9, f); for (const q of [-1, 1]) k.box(0.45, 1.4, 0.1, 0x2f6e3b, sx * 2.9 + q * 1.05, 1.9, f + 0.02); k.box(1.7, 0.25, 0.5, dark, sx * 2.9, 1.1, f + 0.2); for (let i = 0; i < 5; i++) k.ball(0.14, [0xff5ca8, 0xffc928, 0xffffff][i % 3], sx * 2.9 - 0.6 + i * 0.3, 1.32, f + 0.25); }
    // porch: a deck, two posts, a bench, a lantern
    k.box(5.4, 0.22, 2.0, logs[1], 0, 0.16, D / 2 + 1.2);
    k.box(2.0, 0.5, 0.5, dark, 3.7, 0.45, D / 2 + 1.0); k.box(2.0, 0.6, 0.1, dark, 3.7, 0.9, D / 2 + 0.72);
    // firewood and a chopping block with an axe
    for (let i = 0; i < 9; i++) k.cyl(0.17, 0.17, 0.9, logs[i % 3], W / 2 + 0.75, 0.25 + Math.floor(i / 3) * 0.33, -1.5 + (i % 3) * 0.36, { rz: Math.PI / 2 }, 9);
    k.cyl(0.45, 0.5, 0.6, logs[0], W / 2 + 2.6, 0.3, 1.4); k.cyl(0.04, 0.04, 0.9, 0xd0a476, W / 2 + 2.6, 0.95, 1.4, { rz: 0.5 }, 7); k.box(0.3, 0.2, 0.06, 0xb9c1cf, W / 2 + 2.5, 0.66, 1.4, { rz: 0.5 });
    // a snowman and a few pines round about
    k.ball(0.7, snow, -6.5, 0.6, 4.6); k.ball(0.5, snow, -6.5, 1.5, 4.6); k.ball(0.35, snow, -6.5, 2.15, 4.6); k.cone(0.07, 0.4, 0xff8a1f, -6.5, 2.15, 5.05, { rx: Math.PI / 2 }); for (const s of [-1, 1]) { k.ball(0.05, 0x1b1b2f, -6.5 + s * 0.13, 2.27, 4.91); k.cyl(0.03, 0.03, 0.8, dark, -6.5 + s * 0.75, 1.65, 4.6, { rz: s * -0.9 }, 6); } k.cyl(0.3, 0.3, 0.35, 0x23202c, -6.5, 2.6, 4.6); k.cyl(0.45, 0.45, 0.05, 0x23202c, -6.5, 2.45, 4.6);
    for (const [px, pz, s] of [[-9, -3, 1.6], [-8, -7.5, 2.0], [-2, -8.5, 1.8], [4, -8.8, 2.1], [9.5, -5, 1.7], [10.5, 3, 1.5], [-10.5, 2.4, 1.4]]) {
      k.cyl(0.25 * s, 0.3 * s, 1.4 * s, dark, px, 0.7 * s, pz);
      for (let i = 0; i < 4; i++) { k.cone((1.75 - i * 0.35) * s, 1.8 * s, 0x2a8a72, px, (2 + i * 0.95) * s, pz); k.cone((1.2 - i * 0.24) * s, 0.75 * s, snow, px, (2.6 + i * 0.95) * s, pz); }
      staticBox(RAPIER, world, x + px, y + 1.5 * s, z + pz, 0.3 * s, 1.5 * s, 0.3 * s);
    }
    k.mesh(g, { roughness: 0.85 });
    // windows glow warm while the fire is on
    this.winM = new THREE.MeshBasicMaterial({ color: 0x33405c });
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), this.winM); w.position.set(sx * 2.9, 1.9, f + 0.08); g.add(w); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshStandardMaterial({ map: signTex('MY CABIN', '#5e3a1c', '#ffe9a8', 512, 116) })); sign.position.set(0, 3.35, f + 0.14); g.add(sign);
    const smokeM = new THREE.MeshStandardMaterial({ color: 0xe9ecf5, transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), sg = new THREE.SphereGeometry(0.5, 10, 8);
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(sg, smokeM); m.visible = false; g.add(m); this.smoke.push({ m, t: i / 7 }); }
    staticBox(RAPIER, world, x, y + H / 2, z, W / 2 + 0.2, H / 2 + 0.6, D / 2 + 0.2);
    staticBox(RAPIER, world, x - W / 2 - 0.55, y + 3, z - 0.8, 0.65, 3.3, 0.55);
    staticBox(RAPIER, world, x, y + 0.13, z + D / 2 + 1.2, 2.7, 0.13, 1.0);
    this.b = { name: 'MY CABIN', color: 0x8a5a33, y: y + 0.24, door: [x, z + f], nx: 0, nz: 1, ry: 0, panelM: new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 }), H: H + 3 };
  }
  update(dt: number) {
    const on = cabinState.fire;
    this.winM.color.set(on ? 0xffb347 : 0x33405c);
    for (const s of this.smoke) {
      s.t += dt / 5; if (s.t > 1) s.t -= 1;
      s.m.visible = on; if (!on) continue;
      s.m.position.set(-W / 2 - 0.55 + s.t * 1.6 + Math.sin(s.t * 9) * 0.2, 7 + s.t * 6, -0.8); s.m.scale.setScalar((0.5 + s.t * 1.8) * (1 - s.t * s.t * 0.9));
    }
  }
}
