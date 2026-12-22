// The way in to the Underground: a giant glowing mushroom in the city park, with a round door in
// its stem. It works like a building's front door.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { thin, noClimb } from '../../engine/thin';
import { shine } from '../park/ride';
import { Kit, signTex } from '../kit';

type World = InstanceType<R['World']>;
export const UNDER_GATE = { x: -19.4, z: 107.6 };
export class UnderGate {
  readonly group = new THREE.Group(); readonly b: any; private cap: THREE.Object3D; private t = 0;
  constructor(scene: THREE.Scene, RAPIER: R, world: World) {
    const { x, z } = UNDER_GATE, g = this.group; g.name = 'under gate'; g.position.set(x, 0, z); scene.add(g);
    // the stem, wide at the foot, with roots and small mushrooms around it
    const k = new Kit().cyl(1.35, 1.5, 4, 0xe2cfae, 0, 2, 0, {}, 22).add(new THREE.TorusGeometry(1.62, 0.2, 9, 26), 0xf0e2c8, 0, 3.1, 0, { rx: Math.PI / 2 }), R = (n: number) => Math.abs(Math.sin(n * 91.7) * 1000) % 1;
    for (let i = 0; i < 9; i++) { const a = 0.75 + (i / 8) * (Math.PI * 2 - 1.5) + Math.PI / 2 - 0.0; k.ball(0.5, i % 2 ? 0xd2bd98 : 0xe2cfae, Math.sin(a) * 1.6, 0.12, Math.cos(a) * 1.6, { sy: 0.6, sx: 1.2 }); }
    // the door: a round frame, a stone step and two lanterns
    k.add(new THREE.TorusGeometry(0.98, 0.17, 9, 26, Math.PI), 0x8a5a33, 1.66, 1.72, 0, { ry: Math.PI / 2 }).box(0.34, 1.75, 0.3, 0x8a5a33, 1.66, 0.86, -0.98).box(0.34, 1.75, 0.3, 0x8a5a33, 1.66, 0.86, 0.98).box(1.1, 0.12, 2.5, 0x9a94a6, 2.15, 0.05, 0).box(0.1, 2.6, 1.72, 0x6b3f22, 1.58, 1.32, 0);
    for (let i = 0; i < 4; i++) k.box(0.05, 2.45, 0.05, 0x8a5a33, 1.65, 1.28, -0.6 + i * 0.4); k.ball(0.09, 0xffd23f, 1.72, 1.25, 0.55);
    for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.5, 0x5e4028, 1.95, 2.3, s * 1.3, { rz: -0.9 }, 6);
    shine(k.mesh(g), 0.25);
    const lan = new Kit(); for (const s of [-1, 1]) lan.ball(0.2, 0xffd070, 2.14, 2.02, s * 1.3); for (let i = 0; i < 11; i++) { const a = 1 + R(i) * 4.3 + Math.PI / 2, r = 2.1 + R(i + 20) * 1.3, h = 0.3 + R(i + 40) * 0.55, c = [0x7affd8, 0xff9ad8, 0xffd070, 0xa08aff][i % 4]; k; lan.cyl(0.06, 0.08, h, 0xf0e2c8, Math.sin(a) * r, h / 2, Math.cos(a) * r, {}, 7).add(new THREE.SphereGeometry(0.22 + R(i + 60) * 0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), c, Math.sin(a) * r, h - 0.02, Math.cos(a) * r, { sy: 0.8 }); } shine(lan.mesh(g), 0.9);
    // the cap, red with pale dots, gills underneath
    const c = new Kit().add(new THREE.SphereGeometry(3.5, 34, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xd83a55, 0, 0, 0, { sy: 0.66 }).cyl(3.44, 1.4, 0.55, 0xf0d2b4, 0, -0.26, 0, {}, 34); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; c.box(0.05, 0.16, 1.7, 0xd8b090, Math.sin(a) * 2.3, -0.32, Math.cos(a) * 2.3, { ry: a, rx: -0.26 }); }
    for (let i = 0; i < 15; i++) { const a = i * 2.4, u = 0.12 + (i / 15) * 0.8, r = 3.5 * Math.sin(u * Math.PI / 2), y = 3.5 * 0.66 * Math.cos(u * Math.PI / 2); c.ball(0.34 + R(i) * 0.26, 0xf2e6d2, Math.sin(a) * r, y, Math.cos(a) * r, { sy: 0.45, sx: 1, rx: Math.cos(a) * u, rz: -Math.sin(a) * u }); } const cm = c.mesh(g); cm.position.y = 4.1; shine(cm, 0.7); this.cap = cm;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.62), new THREE.MeshBasicMaterial({ map: signTex('THE UNDERGROUND', '#ffe89a', '#5e4028') })); sg.position.set(1.86, 3.22, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
    g.traverse((o) => { o.castShadow = o !== sg; o.receiveShadow = true; o.userData.noCollide = true; });
    for (const [px, pz, hx, hz] of [[-0.25, 0, 1.45, 1.45]] as const) { const h = staticBox(RAPIER, world, x + px, 2, z + pz, hx, 2, hz).collider(0).handle; thin.add(h); noClimb.add(h); }
    this.b = { name: 'THE UNDERGROUND', color: 0xd83a55, y: 0.1, door: [x + 1.5, z], nx: 1, nz: 0, ry: Math.PI / 2, panelM: new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.6 }), H: 7, own: { kind: 'under' } };
  }
  /** the lights it gives after dark */
  lights(put: (kind: any, x: number, y: number, z: number, c: number, k?: number) => void) { const { x, z } = UNDER_GATE; for (const s of [-1, 1]) put('bulb', x + 2.14, 2.02, z + s * 1.3, 0xffd070); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put('bulb', x + Math.sin(a) * 3.3, 4, z + Math.cos(a) * 3.3, [0x7affd8, 0xff9ad8, 0xffd070][i % 3]); } }
  update(dt: number) { this.t += dt; const s = 1 + Math.sin(this.t * 1.4) * 0.012; this.cap.scale.set(s, 1 / s, s); }
}
