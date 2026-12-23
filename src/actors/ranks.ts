// Presents for reaching level 10, 20 ... 100 (learn/awards.ts): hats, wings, capes and two costumes
// that no shop sells. `outfit.ts` puts them in the catalog, `look.ts` puts them on.
import * as THREE from 'three';
import { Kit } from '../world/kit';
import type { ShopItem, Slot } from './outfit';

const PI = Math.PI, L = PI / 2, GOLD = 0xe8b030;
const of = (list: [string, Slot, string, string][]): ShopItem[] => list.map(([id, slot, name, icon]) => ({ id, slot, name, icon, price: 200, shop: 'level' }));
export const RANKS: ShopItem[] = of([
  ['rank-star', 'hat', 'Star on your head', '⭐'], ['rank-comet', 'back', 'Comet cape', '☄️'], ['rank-laurel', 'hat', 'Golden leaves', '🌿'], ['rank-jets', 'back', 'Golden wings', '🪽'], ['suit-captain', 'suit', 'Star Captain', '👨‍🚀'],
  ['rank-planets', 'hat', 'Planets', '🪐'], ['rank-phoenix', 'back', 'Fire wings', '🔥'], ['rank-crystal', 'hat', 'Crystal crown', '💎'], ['rank-galaxy', 'back', 'Galaxy wings', '🌌'], ['suit-legend', 'suit', 'Monster Legend', '🌈'],
]);
/** these leave no room for hair on top */
export const RANK_TOPS = ['rank-crystal'];

export const starG = (r: number, d: number, inner = 0.45, bevel = 0) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + L, q = i % 2 ? r * inner : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -d / 2); };
/** a part that moves by itself: `m` is drawn, so its `onBeforeRender` runs */
const mover = (parent: THREE.Object3D, k: Kit, x: number, y: number, z: number, f: (g: THREE.Group, t: number) => void, o: THREE.MeshStandardMaterialParameters = {}) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const m = k.mesh(g, { roughness: 0.6, ...o }); m.onBeforeRender = () => f(g, performance.now() / 1000); return g; };
const glow = (e: number, i: number): THREE.MeshStandardMaterialParameters => ({ emissive: e, emissiveIntensity: i, roughness: 0.4 });

export function rankHat(id: string): THREE.Object3D | null {
  const g = new THREE.Group(), k = new Kit();
  switch (id) {
    case 'rank-star': { k.add(new THREE.TorusGeometry(0.47, 0.03, 8, 28, PI), 0x5a8cff, 0, 0.02, 0).add(new THREE.TorusGeometry(0.06, 0.014, 6, 40, PI * 8).scale(1, 1, 1), 0xaab2c0, 0, 0.56, 0, { rx: L }).cyl(0.014, 0.014, 0.26, 0xaab2c0, 0, 0.6, 0, {}, 8); k.mesh(g, { roughness: 0.4 });
      const s = new Kit(); s.add(starG(0.24, 0.05, 0.5, 0.03), 0xffcf3a, 0, 0.24, 0).ball(0.026, 0x23263a, -0.07, 0.27, 0.06).ball(0.026, 0x23263a, 0.07, 0.27, 0.06).add(new THREE.TorusGeometry(0.05, 0.012, 6, 14, PI), 0x23263a, 0, 0.21, 0.06, { rz: PI }); mover(g, s, 0, 0.7, 0, (q, t) => { q.rotation.z = Math.sin(t * 5) * 0.22; q.position.y = 0.7 + Math.abs(Math.sin(t * 5)) * 0.03; }, glow(0xffb020, 0.35)); return g; }
    case 'rank-laurel': { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.29, x = Math.sin(a) * 0.5 * s, z = -Math.cos(a) * 0.5, y = 0.2 + (i / 8) * 0.06; k.ball(0.1, i % 2 ? GOLD : 0xf6d060, x, y + 0.05, z, { sx: 0.45, sy: 1.25, sz: 0.3, ry: -a * s, rz: s * 0.5 }).ball(0.075, GOLD, x * 1.05, y - 0.05, z * 1.05, { sx: 0.4, sy: 1.1, sz: 0.3, ry: -a * s, rz: -s * 0.6 }); }
      k.add(new THREE.TorusGeometry(0.49, 0.018, 8, 36, PI * 1.72), GOLD, 0, 0.2, 0, { rx: L, rz: L + 0.44 }); k.ball(0.05, 0xff4d6d, 0, 0.22, -0.52); k.mesh(g, { metalness: 0.45, roughness: 0.3 }); return g; }
    case 'rank-planets': { const list: [number, number, number, number, number, boolean?][] = [[0.09, 0xff8a3c, 0.62, 1.5, 0], [0.12, 0x5a8cff, 0.7, 1.0, 1.4], [0.07, 0xff5ca8, 0.56, 2.1, 2.8], [0.14, 0xffcf6a, 0.78, 0.7, 4.2, true]];
      k.ball(0.13, 0xffd23f, 0, 0.78, 0); const sun = k.mesh(g, glow(0xffa020, 0.7)); sun.castShadow = false;
      list.forEach(([r, c, d, v, a, ring], i) => { const p = new Kit(); p.ball(r, c, d, 0, 0); if (ring) p.add(new THREE.TorusGeometry(r * 1.6, 0.018, 6, 26), 0xffe9b0, d, 0, 0, { rx: L - 0.35 }); const m = mover(g, p, 0, 0.78, 0, (q, t) => { q.rotation.y = t * v + a; }, glow(c, 0.18)); m.rotation.z = (i - 1.5) * 0.12; }); return g; }
    case 'rank-crystal': { const C = [0x7fe8ff, 0xb48cff, 0xff8fd0, 0x8cffd0]; for (let i = 0; i < 10; i++) { const a = i * PI / 5, big = i % 2 === 0, h = big ? 0.42 : 0.26; k.add(new THREE.OctahedronGeometry(1, 0), C[i % 4], Math.sin(a) * 0.45, 0.34 + h * 0.4, Math.cos(a) * 0.45, { sx: 0.075, sy: h * 0.62, sz: 0.075, rx: Math.cos(a) * 0.16, rz: -Math.sin(a) * 0.16 }); } k.mesh(g, { ...glow(0x6a7aff, 0.45), flatShading: true, roughness: 0.15 });
      const b = new Kit(); b.cyl(0.475, 0.46, 0.11, 0xc8d0e4, 0, 0.24, 0, {}, 32); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + 0.31; b.ball(0.028, 0xffffff, Math.sin(a) * 0.475, 0.24, Math.cos(a) * 0.475); } b.mesh(g, { metalness: 0.6, roughness: 0.25 }); return g; }
  }
  return null;
}
export function rankBack(id: string): { g: THREE.Object3D } | null {
  const g = new THREE.Group();
  const pair = (make: (w: Kit, s: number) => void, speed: number, amp: number, o: THREE.MeshStandardMaterialParameters) => { for (const s of [-1, 1]) { const w = new Kit(); make(w, s); mover(g, w, s * 0.15, 0.42, -0.24, (q, t) => { q.rotation.y = s * (0.35 + Math.sin(t * speed) * amp); }, o); } };
  switch (id) {
    case 'rank-jets': pair((w, s) => { for (let i = 0; i < 7; i++) { const a = 1.0 - i * 0.24, l = 0.95 - i * 0.09; w.box(l, 0.15, 0.03, i % 2 ? GOLD : 0xf8dc80, s * (0.1 + Math.cos(a) * l * 0.5), 0.02 + Math.sin(a) * l * 0.5, -i * 0.012, { rz: s * a }).cone(0.076, 0.2, i % 2 ? GOLD : 0xf8dc80, s * (0.1 + Math.cos(a) * (l * 0.5 + l * 0.5 + 0.08)), 0.02 + Math.sin(a) * (l + 0.08), -i * 0.012, { rz: s * (a - L), sz: 0.22 }, 4); } w.ball(0.12, 0xff4d6d, s * 0.06, 0.02, 0.03, { sz: 0.5 }); }, 3.2, 0.3, { metalness: 0.5, roughness: 0.28 }); return { g };
    case 'rank-phoenix': pair((w, s) => { const C = [0xff3a1f, 0xff6a1f, 0xff9a2a, 0xffc83a, 0xffe46a]; for (let i = 0; i < 12; i++) { const a = 1.25 - i * 0.17, l = 1.05 - Math.abs(i - 3) * 0.055; for (let j = 0; j < 4; j++) { const u = 0.3 + j * 0.24; w.cone(0.12 - j * 0.012, 0.36, C[(j + (i % 2)) % 5], s * (Math.cos(a) * l * u + 0.06), Math.sin(a) * l * u, -i * 0.01 - j * 0.01, { rz: s * (a - L) + Math.sin(i * 3 + j) * 0.12, sz: 0.3 }, 6); } } }, 4.4, 0.34, glow(0xff5a10, 0.75)); return { g };
    case 'rank-galaxy': pair((w, s) => { const C = [0x3a1a8a, 0x6a2ac0, 0xb03ac8, 0x2a3ac0]; for (let i = 0; i < 9; i++) { const a = 1.2 - i * 0.26, l = 1.1 - Math.abs(i - 2) * 0.07; w.ball(0.34, C[i % 4], s * Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55, -i * 0.012, { sx: 1.5, sy: 0.42, sz: 0.06, rz: s * a }); } for (let i = 0; i < 26; i++) { const a = 1.25 - ((i * 7) % 26) * 0.085, d = 0.25 + ((i * 11) % 20) * 0.04; w.ball(0.012 + (i % 3) * 0.008, i % 4 ? 0xffffff : 0xffe14d, s * Math.cos(a) * d, Math.sin(a) * d, 0.035 - i * 0.004 + 0.03); } }, 2.6, 0.32, glow(0x7a3aff, 0.55)); return { g };
  }
  return null;
}
