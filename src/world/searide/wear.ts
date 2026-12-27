// What only Bibi's way home gives: a whale that blows a fountain, a crown of hearts, the wings of a manta ray.
import * as THREE from 'three';
import type { ShopItem } from '../../actors/outfit';
import { Kit } from '../kit';

const PI = Math.PI, W = (id: string, slot: ShopItem['slot'], name: string, icon: string): ShopItem => ({ id: `ride-${id}`, slot, name, price: 80, icon, shop: 'prize' });
export const PRIZES: ShopItem[] = [W('whale', 'hat', 'Bibi hat', '🐋'), W('hearts', 'hat', 'Crown of hearts', '💗'), W('manta', 'back', 'Manta wings', '🌊')];
const lively = (g: THREE.Group, k: Kit, move: (g: THREE.Group, t: number) => void, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); const m = k.mesh(n, { roughness: 0.4 }); m.onBeforeRender = () => move(n, performance.now() / 1000); move(n, 0.6); g.add(n); };
export function rideHat(id: string): THREE.Group | null {
  const g = new THREE.Group(), k = new Kit();
  if (id === 'ride-whale') {
    k.ball(0.56, 0x6fc3ff, 0, 0.5, 0.02, { sx: 1.0, sy: 0.8, sz: 1.22 }).ball(0.53, 0xfff4e0, 0, 0.42, 0.08, { sx: 0.98, sy: 0.7, sz: 1.2 }).ball(0.3, 0x6fc3ff, 0, 0.6, -0.72, { sz: 1.3, sy: 0.8 }); for (const s of [-1, 1]) k.ball(0.11, 0xffffff, s * 0.4, 0.62, 0.42).ball(0.07, 0x23263a, s * 0.44, 0.63, 0.49).ball(0.09, 0xff9ab8, s * 0.44, 0.44, 0.48, { sx: 0.5 }).ball(0.22, 0x3f8fe0, s * 0.62, 0.34, 0.0, { sy: 0.25, rz: s * -0.5 }).ball(0.24, 0x3f8fe0, s * 0.22, 0.78, -1.08, { sy: 0.2, sz: 0.6, ry: s * 0.5 }); k.mesh(g, { roughness: 0.4 });
    const f = new Kit(); f.cyl(0.05, 0.07, 0.4, 0xe8faff, 0, 0.2, 0, {}, 8); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; f.ball(0.075, i % 2 ? 0xffffff : 0xa8e8ff, Math.cos(a) * 0.19, 0.4 - (i % 2) * 0.06, Math.sin(a) * 0.19); } f.ball(0.1, 0xffffff, 0, 0.46, 0); lively(g, f, (n, t) => { n.scale.set(1, 0.75 + Math.abs(Math.sin(t * 3)) * 0.55, 1); n.rotation.y = t * 2; }, 0, 0.92, 0.05); return g;
  }
  if (id === 'ride-hearts') {
    k.cyl(0.5, 0.52, 0.16, 0xffc93a, 0, 0.24, 0, {}, 28); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, c = i % 2 ? 0xff5a9e : 0xffffff, x = Math.sin(a) * 0.5, z = Math.cos(a) * 0.5, y = 0.48; for (const s of [-1, 1]) k.ball(0.085, c, x + Math.cos(a) * s * 0.06, y + 0.05, z - Math.sin(a) * s * 0.06); k.add(new THREE.ConeGeometry(0.125, 0.2, 10), c, x, y - 0.06, z, { rx: PI, sz: 0.8 }); } k.mesh(g, { roughness: 0.3 });
    const h = new Kit(); for (const s of [-1, 1]) h.ball(0.17, 0xff3f86, s * 0.12, 0.1, 0, { sz: 0.7 }); h.add(new THREE.ConeGeometry(0.265, 0.38, 14), 0xff3f86, 0, -0.13, 0, { rx: PI, sz: 0.62 }); lively(g, h, (n, t) => { n.rotation.y = t * 1.6; n.position.y = 1.0 + Math.sin(t * 2.4) * 0.06; n.scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.12); }, 0, 1, 0); return g;
  } return null;
}
export function rideBack(id: string): { g: THREE.Group } | null {
  if (id !== 'ride-manta') return null; const g = new THREE.Group(), k = new Kit(); k.ball(0.16, 0x2a57c9, 0, 0.36, -0.3, { sy: 1.6 }).cyl(0.02, 0.05, 0.7, 0x2a57c9, 0, 0.0, -0.42, { rx: 0.35 }, 7); k.mesh(g, { roughness: 0.4 });
  for (const s of [-1, 1]) { const w = new Kit(); w.ball(0.42, 0x3f7dff, s * 0.42, 0.06, 0, { sy: 0.8, sz: 0.14, rz: s * 0.3 }).ball(0.3, 0x3f7dff, s * 0.86, 0.2, 0, { sy: 0.5, sz: 0.12, rz: s * 0.45 }).ball(0.2, 0x9fd0ff, s * 0.45, 0.08, -0.05, { sy: 0.7, sz: 0.12, rz: s * 0.3 }).ball(0.06, 0xffffff, s * 0.78, 0.2, -0.04, { sz: 0.4 }); lively(g, w, (n, t) => { n.rotation.y = s * (0.3 + Math.sin(t * 3.2) * 0.45); }, s * 0.06, 0.38, -0.32); } return { g };
}
