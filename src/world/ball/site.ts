// Things more than one field of the Ball Park needs: steps full of fans, soft boards round a field, lamps, flags.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { SMALL } from '../../engine/cull';
import { thin } from '../../engine/thin';
import { bakeMonster, Flock } from '../../actors/bake';
import type { Kit } from '../kit';
import { FLOOR, LAND } from './plan';

export type World = InstanceType<R['World']>;
export interface Ground { g: THREE.Group; k: Kit; RAPIER: R; world: World; bulbs: [number, number, number, number][] }
export const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** a painted floor: `draw` paints in meters from the middle */
export function painted(G: Ground, x: number, z: number, w: number, d: number, px: number, draw: (c: CanvasRenderingContext2D) => void, rough = 0.85, y = FLOOR) {
  const c = document.createElement('canvas'), s = px / w; c.width = px; c.height = Math.round(d * s); const q = c.getContext('2d')!; q.setTransform(s, 0, 0, s, (w / 2) * s, (d / 2) * s); draw(q); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex(c), roughness: rough })); m.position.set(x, y, z); m.receiveShadow = true; m.userData.noCollide = true; G.g.add(m); return m;
}
const LOOKS = [[{ color: 0xff9ecb, shape: 'round', eyes: 2, top: 'ears', size: 0.74 }, { color: 0x7fd8ff, shape: 'pear', eyes: 1, top: 'antenna', size: 0.74 }], [{ color: 0x9be15d, shape: 'egg', eyes: 3, top: 'horns', teeth: 'grin', size: 0.74 }, { color: 0xffb347, shape: 'squat', eyes: 2, top: 'tuft', size: 0.8 }]];
/** three steps with fans who look south, `w` wide */
export class Fans {
  private f: { f: Flock; at: { x: number; y: number; z: number; ry: number; ph: number }[] }[] = [];
  constructor(G: Ground, x: number, z: number, w: number, kind: number, colors: number[]) {
    const { k, RAPIER, world } = G; for (let i = 0; i < 3; i++) { k.box(w, 0.42, 1.05, colors[i], x, LAND + 0.21 + i * 0.42, z - i * 1.05).box(w, 0.09, 0.42, 0xfff3dc, x, LAND + 0.47 + i * 0.42, z - i * 1.05 + 0.1); if (i) k.box(w, i * 0.42, 0.95, 0x3a4a80, x, LAND + i * 0.21, z - i * 1.05); } staticBox(RAPIER, world, x, LAND + 0.62, z - 1.05, w / 2, 0.62, 1.6);
    const rows: Fans['f'][0]['at'][] = [[], []], n = Math.floor(w / 2.3); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const q = r * n + i; if ((q * 7) % 11 === 3) continue; rows[(q * 5 + r) % 2].push({ x: x - w / 2 + 1.1 + i * 2.3 + (r % 2) * 0.5 + Math.sin(q * 3.1) * 0.2, y: LAND + 0.42 + r * 0.42, z: z - r * 1.05 + 0.05, ry: Math.sin(q * 2.3) * 0.25, ph: q * 1.37 }); }
    LOOKS[kind].forEach((l, i) => { const f = new Flock(bakeMonster(l, { emo: 'laugh', cheer: 0.75 }), rows[i].length, G.g); f.mesh.layers.set(SMALL); f.mesh.userData.noCollide = true; f.mesh.castShadow = false; f.light(30); this.f.push({ f, at: rows[i] }); });
  }
  update(t: number, hype: number) { for (const { f, at } of this.f) { at.forEach((q, i) => { const j = Math.abs(Math.sin(t * (4.5 + hype * 4) + q.ph)), wave = Math.max(0, Math.sin(t * 2.2 - q.x * 0.5)); f.set(i, q.x, q.y + j * (0.04 + hype * 0.42) + wave * 0.05, q.z, 0, q.ry + Math.sin(t * 1.3 + q.ph) * 0.15, Math.sin(t * 5 + q.ph) * 0.1 * hype, 1, (1 - j) * 0.1 * (0.3 + hype)); }); f.done(); } }
}
/** a lamp on a pole; `h` high */
export function lamp(G: Ground, x: number, z: number, h = 5.6) { const { k } = G; k.cyl(0.09, 0.14, h, 0x2b3350, x, LAND + h / 2, z).ball(0.32, 0xffe9b0, x, LAND + h + 0.2, z).box(0.9, 0.12, 0.5, 0x2b3350, x, LAND + h - 0.1, z); G.bulbs.push([x, LAND + h + 0.2, z, 0xffe0a0]); thin.add(staticBox(G.RAPIER, G.world, x, LAND + 2, z, 0.14, 2, 0.14).handle); }
/** a low soft board from a to b, in two colors */
export function fence(G: Ground, ax: number, az: number, bx: number, bz: number, c0: number, c1: number, h = 0.8) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.9)), ry = -Math.atan2(bz - az, bx - ax); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; G.k.box(l / n - 0.04, h, 0.22, i % 2 ? c0 : c1, x, LAND + h / 2, z, { ry }); }
  G.k.cyl(0.13, 0.13, l, 0xffffff, (ax + bx) / 2, LAND + h + 0.03, (az + bz) / 2, { rz: Math.PI / 2, ry }, 8); staticBox(G.RAPIER, G.world, (ax + bx) / 2, LAND + h / 2, (az + bz) / 2, l / 2, h / 2, 0.12, ry);
}
