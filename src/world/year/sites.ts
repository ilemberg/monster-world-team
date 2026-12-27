// Where the holiday things hang and stand: on every lamp post and street door, over the streets, in
// the trees, on the street corners, and a little festive spot at every place in the whole world.
import * as THREE from 'three';
import { PARTY_ROAD, SKI_BASE, FUN_GATE, FUN_SIDE, FUN_STATION, MOUNTAIN_STATION, JUNGLE_STATION, DESERT_STATION, CAVE } from '../terrain';
import { DGATE } from '../drake/shape';
import { LANDING } from '../islandShape';
import { LIBR, ROBO, RPLAZA } from '../isles/shape';
import { RUN } from '../isles/robo/plan';
import { DINO } from '../isles/dino/plan';
import { BIG, HUT } from '../isles/dino/big/plan';
import { GIANT } from '../isles/giant/plan';
import { RACE } from '../isles/race/plan';
import { BASE } from '../spaceBase';
import { SUB_PIER } from '../deep/hole';
import type { Site } from './deco';

/** the holiday spots out in the world: x, z and how big */
export const PLACES: Record<string, [number, number, number?]> = {
  park: [-13, 119], dock: [27, 398.5], boardwalk: [-24, 403], hotel: [122, 401], aqua: [-139, 377, 0.8], zoo: [338, 299], balls: [270, 95.5, 0.8], ranch: [-239, 219, 0.9], airport: [262, -196], subs: [SUB_PIER.x - 12, SUB_PIER.z0 - 4], space: [BASE.x0 - 14, BASE.z - 16], home: [-66, 47.2, 0.7],
  desert: [PARTY_ROAD.x + 14, PARTY_ROAD.z1 + 18], ski: [SKI_BASE.x - 12, SKI_BASE.z + 10], mountains: [MOUNTAIN_STATION.x + 14, MOUNTAIN_STATION.z + 22], jungle: [JUNGLE_STATION.x - 14, JUNGLE_STATION.z - 22], caves: [CAVE.x - 20, CAVE.z + 18], funpark: [FUN_GATE.x - 13, FUN_GATE.z + 16], funstop: [FUN_SIDE.x + 15, FUN_SIDE.z + 8],
  dragons: [DGATE.x - 14, DGATE.z + 14], island: [LANDING.x - 14, LANDING.z + 12], library: [LIBR.x - 24, LIBR.z + 30], robots: [RPLAZA.x - 17, RPLAZA.z - 18], roborun: [RUN.x - 32, RUN.z - 8, 0.8], race: [RACE.x - 40, RACE.z - 176], dino: [DINO.x + 9.5, DINO.z + 92], valley: [BIG.x + HUT.x + 1, BIG.z + HUT.z + 18], giants: [GIANT.x + 15, GIANT.z - 82], woods: [-318, 150], meadow: [-300, -40],
};
void ROBO; void FUN_STATION; void DESERT_STATION;

/** the round tops of the town's trees: how high and how wide each kind is */
export const CROWN = [[4, 2], [3.1, 1.75], [5.6, 1.55], [4.5, 2.7], [4.4, 2.15], [5.2, 1.25]];
/** the same as places leaves fall from */
export const cityCrowns = (S: any) => { const out: { x: number; y: number; z: number; r: number; h: number }[] = []; S.treeSpots.forEach((l: any[], key: number) => { const [h, r] = CROWN[Math.floor(key / 100)]; for (const t of l) { const up = h * t.s * (t.sy ?? 1); out.push({ x: t.x, y: (t.y ?? 0) + up, z: t.z, r: r * t.s, h: up }); } }); return out; };

export function findSites(S: any, w: { groundAt(x: number, z: number): number | null; free(x: number, z: number): boolean; keep(x: number, z: number): boolean }) {
  const lamp: Site[] = S.lampSpots.map((l: any) => ({ x: l.x, y: l.y ?? 0, z: l.z, ry: l.ry, s: 1 }));
  const plain = S.buildings.filter((b: any) => !b.own), door: Site[] = plain.map((b: any) => ({ x: b.door[0], y: 0, z: b.door[1], ry: b.ry, s: 1 }));
  // in the round tops of the trees: how high and how wide each kind of tree is
  const TOP = CROWN, tree: Site[] = [];
  S.treeSpots.forEach((l: any[], key: number) => { const [h, r] = TOP[Math.floor(key / 100)]; for (const t of l) tree.push({ x: t.x, y: (t.y ?? 0) + h * t.s * (t.sy ?? 1), z: t.z, ry: t.ry, s: (r / 2) * t.s }); });
  // over the streets, from house to house
  const gar: Site[] = [], B = S.buildings, face = (x: number, z: number, dx: number, dz: number) => { for (let d = 3.5; d < 13; d += 0.25) { const X = x + dx * d, Z = z + dz * d; for (const b of B) if (X > b.x0 && X < b.x1 && Z > b.z0 && Z < b.z1) return b.H > 10.5 ? d : 0; } return 0; };
  for (let k = -5; k <= 5; k++) for (let j = -5; j < 5; j++) for (const o of [-8.5, 5]) { const a = k * 44, b = j * 44 + 22 + o; if (Math.abs(b) < 30 && Math.abs(a) < 30) continue;
    for (const v of [0, 1]) { const x = v ? a : b, z = v ? b : a; if (Math.abs(x) < 8 && z > 0) continue; const l = v ? face(x, z, -1, 0) : face(x, z, 0, -1), r = v ? face(x, z, 1, 0) : face(x, z, 0, 1); if (!l || !r || l + r > 20) continue;
      gar.push({ x: v ? x + (r - l) / 2 : x, y: 9.2, z: v ? z : z + (r - l) / 2, ry: v ? 0 : Math.PI / 2, s: 1, sx: (l + r) / 16.8 }); } }
  // on the street corners, between the lamps
  const spotA: Site[] = [], spotB: Site[] = [], all: { x: number; z: number }[] = [...S.hydrants], doors = B.map((b: any) => ({ x: b.door[0], z: b.door[1] })), far = (l: { x: number; z: number }[], x: number, z: number, d: number) => l.every((q) => Math.abs(q.x - x) > d || Math.abs(q.z - z) > d);
  const put = (x: number, z: number, ry: number, s = 1) => { const y = w.groundAt(x, z); if (y == null || !w.free(x, z) || !w.keep(x, z) || !far(all, x, z, 1.7) || !far(S.palmSpots, x, z, 1.5) || !far(lamp, x, z, 1.6) || !far(doors, x, z, 3)) return; all.push({ x, z }); (spotA.length <= spotB.length ? spotA : spotB).push({ x, y, z, ry, s }); };
  lamp.forEach((l, i) => { if (Math.hypot(l.x, l.z) < 17 || i % 3 === 2) return; for (const d of [3.9, -3.9]) { const n = all.length; put(l.x + Math.sin(l.ry) * d, l.z + Math.cos(l.ry) * d, l.ry + Math.PI / 2 + (i % 2 ? 0.25 : -0.25), 0.88); if (all.length > n) break; } });
  const stand: Site[] = [];
  for (const [x, z, s = 1] of Object.values(PLACES)) { const y = w.groundAt(x, z); if (y == null) { console.warn('no ground for a stand', x, z); continue; } stand.push({ x, y: y - 0.05, z, ry: 0, s });
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; put(x + Math.cos(a) * 4.6 * s, z + Math.sin(a) * 4.6 * s, Math.PI / 2 - a, 1); } }
  return { lamp, door, gar, tree, spotA, spotB, stand };
}
export type Sites = ReturnType<typeof findSites>;
void THREE;
