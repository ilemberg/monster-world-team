// The game garden in the west half of the park: a wooden deck with a chess table, a checkers table and a poker table,
// big chess pieces at the corners and lights on strings. Everything that stands still is one mesh.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { pieceGeo } from './pieces';

type World = InstanceType<R['World']>;
/** the middle of the deck, half its size, its height */
export const DECK = { x: -31.5, z: 111, hx: 6.8, hz: 11.6, y: 0.16 };
/** height of a table's top over the deck, and of a seat */
export const TOP = 0.86, SEAT = 0.56;
export const SPOTS = { chess: new THREE.Vector3(DECK.x, DECK.y, 103.4), checkers: new THREE.Vector3(DECK.x, DECK.y, 111), poker: new THREE.Vector3(DECK.x, DECK.y, 118.4) };
/** how far from the middle of the table one sits */
export const REACH = { board: 1.5, poker: 1.95 }, POKER_R = 1.5;
export const box = new THREE.Box3(new THREE.Vector3(DECK.x - DECK.hx - 1, 0, DECK.z - DECK.hz - 1), new THREE.Vector3(DECK.x + DECK.hx + 1, 7, DECK.z + DECK.hz + 1));
const POSTS = [-1, 1].flatMap((sx) => [-1, -0.33, 0.33, 1].map((sz) => new THREE.Vector3(DECK.x + sx * (DECK.hx - 0.3), 4.3, DECK.z + sz * (DECK.hz - 0.3))));

export function buildPlace(group: THREE.Group, RAPIER: R, world: World) {
  const k = new Kit(), body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), { x, z, hx, hz, y } = DECK, solid = (cx: number, cy: number, cz: number, ax: number, ay: number, az: number) => world.createCollider(RAPIER.ColliderDesc.cuboid(ax, ay, az).setTranslation(cx, cy, cz), body), round = (cx: number, cy: number, cz: number, r: number, h: number) => { const c = world.createCollider(RAPIER.ColliderDesc.cylinder(h, r).setTranslation(cx, cy, cz), body); thin.add(c.handle); return c; };
  // the deck, with a slope all round so nobody trips over it
  const n = 29; for (let i = 0; i < n; i++) k.box(hx * 2, 0.12, (hz * 2) / n - 0.03, [0xc79a6a, 0xbb8d5d, 0xd0a476][i % 3], x, y - 0.06, z - hz + (i + 0.5) * ((hz * 2) / n)); k.box(hx * 2 + 0.16, 0.1, hz * 2 + 0.16, 0x8a5a33, x, 0.05, z); solid(x, y - 0.2, z, hx, 0.2, hz);
  for (const s of [-1, 1]) { world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.05, hz).setTranslation(x + s * (hx + 0.42), y - 0.13, z).setRotation({ x: 0, y: 0, z: Math.sin(-s * 0.09), w: Math.cos(s * 0.09) }), body); world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 0.05, 0.5).setTranslation(x, y - 0.13, z + s * (hz + 0.42)).setRotation({ x: Math.sin(s * 0.09), y: 0, z: 0, w: Math.cos(s * 0.09) }), body); }
  // a carpet under each table
  for (const [c, a, b] of [[SPOTS.chess, 0xcbbcf0, 0xffd35c], [SPOTS.checkers, 0xf2a49c, 0xfff0d0], [SPOTS.poker, 0xa6dcc0, 0xffd35c]] as const) k.cyl(3.1, 3.1, 0.02, b, c.x, y + 0.01, c.z, {}, 40).cyl(2.9, 2.9, 0.02, a, c.x, y + 0.018, c.z, {}, 40);
  // tables for two
  for (const [c, a] of [[SPOTS.chess, 0xc08a5c], [SPOTS.checkers, 0xc9955f]] as const) { k.cyl(0.16, 0.22, TOP - 0.1, 0x5a3b28, c.x, y + (TOP - 0.1) / 2, c.z, {}, 14).cyl(0.7, 0.8, 0.09, 0x5a3b28, c.x, y + 0.06, c.z, {}, 24).box(2.0, 0.1, 2.75, a, c.x, y + TOP - 0.06, c.z).box(2.1, 0.05, 2.85, 0x4c3122, c.x, y + TOP - 0.1, c.z); solid(c.x, y + TOP / 2, c.z, 1.0, TOP / 2, 1.38); }
  { const c = SPOTS.poker; k.cyl(0.3, 0.4, TOP - 0.1, 0x5a3b28, c.x, y + (TOP - 0.1) / 2, c.z, {}, 16).cyl(0.95, 1.05, 0.09, 0x5a3b28, c.x, y + 0.06, c.z, {}, 28).cyl(POKER_R, POKER_R, 0.1, 0xb8845a, c.x, y + TOP - 0.06, c.z, {}, 48).cyl(POKER_R - 0.12, POKER_R - 0.12, 0.02, 0x48b586, c.x, y + TOP - 0.004, c.z, {}, 48).add(new THREE.TorusGeometry(POKER_R - 0.05, 0.055, 8, 48), 0x4c3122, c.x, y + TOP - 0.005, c.z, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(0.62, 0.012, 6, 48), 0xffe08a, c.x, y + TOP + 0.004, c.z, { rx: Math.PI / 2 }); round(c.x, y + TOP / 2, c.z, POKER_R, TOP / 2); }
  // chairs: two at each table, stools for the monsters
  const chair = (cx: number, cz: number, s: number, c: number) => { k.cyl(0.33, 0.3, 0.1, c, cx, y + SEAT - 0.06, cz, {}, 20).cyl(0.05, 0.05, SEAT - 0.1, 0x5a3b28, cx, y + SEAT / 2 - 0.05, cz, {}, 8).cyl(0.26, 0.3, 0.05, 0x5a3b28, cx, y + 0.03, cz, {}, 16).box(0.08, 0.5, 0.5, c, cx + s * 0.32, y + SEAT + 0.3, cz).cyl(0.03, 0.03, 0.3, 0x5a3b28, cx + s * 0.32, y + SEAT, cz, {}, 6); };
  for (const [c, r] of [[SPOTS.chess, REACH.board], [SPOTS.checkers, REACH.board], [SPOTS.poker, REACH.poker]] as const) { chair(c.x + r, c.z, 1, 0x3d8bff); chair(c.x - r, c.z, -1, 0xff8a3c); }
  // posts with strings of light, and giant pieces that show from far away what this is
  for (const p of POSTS) { k.cyl(0.07, 0.1, p.y, 0x6b4a34, p.x, p.y / 2, p.z, {}, 10).ball(0.16, 0xffe9b0, p.x, p.y + 0.1, p.z); round(p.x, p.y / 2, p.z, 0.12, p.y / 2); }
  const big = (kind: number, bx: number, bz: number, c: number, ry: number, s = 6.4) => { k.cyl(0.75, 0.85, 0.2, 0xf6efe0, bx, y + 0.1, bz, {}, 24).add(pieceGeo(kind), c, bx, y + 0.2, bz, { sx: s, sy: s, sz: s, ry }); round(bx, y + 1.1, bz, 0.62, 1.1); };
  big(2, x + hx - 1.15, z - 3.8, 0xfff1cf, Math.PI / 2); big(6, x + hx - 1.15, z + 3.7, 0x9a78f0, Math.PI / 2, 5.6); big(5, x - hx + 1.15, z - 3.8, 0x9a78f0, Math.PI / 2, 5.6); big(4, x - hx + 1.15, z + 3.7, 0xfff1cf, Math.PI / 2, 7);
  const m = k.mesh(group, { roughness: 0.72 }); shine(m, 0.25); m.userData.noCollide = true; m.name = 'game garden'; return m;
}
export function lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void, string: (a: THREE.Vector3, b: THREE.Vector3, sag?: number, every?: number) => void) {
  for (const p of POSTS) put('bulb', p.x, p.y + 0.1, p.z, 0xffd890); for (let i = 0; i < 4; i++) { string(POSTS[i], POSTS[i + 4], 0.7, 1.1); if (i < 3) { string(POSTS[i], POSTS[i + 1], 0.6, 1.2); string(POSTS[i + 4], POSTS[i + 5], 0.6, 1.2); } }
}
