// The Ball Park (ilya, 2026-12-27: soccer, dodgeball, ping pong and bowling, two together or against each other): a small
// square with a fountain of balls, a path from the city, and a field for every game around it. `Game` (base.ts) is what
// all of them share; here is what stands between them, the monsters who wait and cheer, and who may play on their own.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { Kit, signTex } from '../kit';
import { shine } from '../park/ride';
import type { Usable } from '../interiors';
import type { Actions } from '../../engine/input';
import type { Stage } from '../beach/houses';
import type { Team } from '../../net/team';
import type { Friends } from '../../net/friends';
import type { Invite } from '../../net/invite';
import { FLOOR, LAND, SQUARE } from './plan';
import { Crew } from './crew';
import { Marks } from './marks';
import { Vests } from './vests';
import type { Game, Park } from './base';
import { painted, lamp, type Ground, type World } from './site';
import { Soccer } from './soccer';
import { Dodge } from './dodge';
import { Pong } from './pong';
import { Bowl } from './bowl';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S0 = SQUARE, COLS = [0xff5c7a, 0xffc83d, 0x4aa3ff, 0x59c46b, 0xb07aff, 0xff9a3c, 0xffffff];
/** where the eight monsters wait: x, z, what they look at, and whose game they cheer for */
const SPOTS: [number, number, number, number, number][] = [[252, 71.4, 252, 57, 0], [256, 71.8, 257, 57, 0], [255, 131.6, 259, 116, 3], [303, 67.6, 306, 57, 1], [306.4, 67.8, 308, 57, 1], [255.6, 133.4, 259, 116, 3], [307, 123.6, 310, 116, 2], [317, 123.8, 314, 116, 2]];

export class BallPark {
  readonly group = new THREE.Group(); readonly games: Game[]; readonly soccer: Soccer; readonly dodge: Dodge; readonly pong: Pong; readonly bowl: Bowl; readonly actors: THREE.Object3D[] = []; readonly box = new THREE.Box3(V(234, -1, 34), V(330, 12, 140)); private P: Park; private bulbs: [number, number, number, number][] = []; private balls: THREE.InstancedMesh; private t = 0; private demoT = 6; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private one = V(1, 1, 1); private p = V();
  constructor(scene: THREE.Scene, RAPIER: R, world: World, S: Stage, private team: Team) {
    scene.add(this.group); this.group.name = 'ball park'; const g = this.group, k = new Kit(), G: Ground = { g, k, RAPIER, world, bulbs: this.bulbs };
    this.P = { scene, g, S, team, crew: new Crew(scene, SPOTS), marks: new Marks(g), vests: new Vests(g), mates: null, invite: null, clear: (but) => { for (const q of this.games) if (q !== but) q.stopDemo(); this.demoT = 20; } };
    // ---------- the square and the paths ----------
    const tiles = (x: CanvasRenderingContext2D, w: number, d: number) => { x.fillStyle = '#e9d3a8'; x.fillRect(-w, -d, w * 2, d * 2); for (let a = -w; a < w; a += 0.8) for (let b = -d; b < d; b += 0.8) { const n = Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758) % 1; x.fillStyle = ['#ecd9b2', '#e4cc9d', '#f1e0bd', '#dfc594'][(n * 4) | 0]; x.beginPath(); x.roundRect(a + 0.03, b + 0.03, 0.74, 0.74, 0.1); x.fill(); } };
    const path = (x0: number, z0: number, x1: number, z1: number) => { const w = x1 - x0, d = z1 - z0; painted(G, (x0 + x1) / 2, (z0 + z1) / 2, w, d, Math.min(2048, Math.round(Math.max(256, w * 40))), (x) => tiles(x, w / 2, d / 2), 0.9, LAND + 0.03); };
    path(234.5, S0.z - 2.2, S0.x - 6, S0.z + 2.2); path(S0.x - 1.6, S0.z - 13, S0.x + 1.6, S0.z - 6); path(S0.x + 6, S0.z - 1.8, 313.8, S0.z + 1.8); path(310.2, 69, 313.8, S0.z - 1.8); path(296.6, S0.z + 1.8, 299.8, 127.6); path(299.8, 124.6, 316, 127.6); path(296.6, 127.6, 299.8, 132); path(269.6, 128.8, 296.6, 132);
    const sq = painted(G, S0.x, S0.z, 16, 16, 1024, (x) => { x.beginPath(); x.arc(0, 0, 8, 0, 7); x.clip(); tiles(x, 8, 8); for (const [r, c] of [[7.8, '#ff9a3c'], [7.3, '#fff3dc'], [4.6, '#4aa3ff']] as const) { x.strokeStyle = c; x.lineWidth = 0.4; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } }, 0.9, LAND + 0.05); (sq.material as THREE.MeshStandardMaterial).transparent = false; (sq.material as THREE.MeshStandardMaterial).alphaTest = 0.5;
    // ---------- the fountain: balls instead of water ----------
    k.cyl(2.5, 2.7, 0.7, 0x4aa3ff, S0.x, LAND + 0.35, S0.z, {}, 32).add(new THREE.TorusGeometry(2.5, 0.2, 10, 40), 0xffffff, S0.x, LAND + 0.72, S0.z, { rx: Math.PI / 2 }).cyl(2.3, 2.3, 0.1, 0x2a5fae, S0.x, LAND + 0.6, S0.z, {}, 32).cyl(0.4, 0.6, 1.9, 0xffc83d, S0.x, LAND + 1.4, S0.z, {}, 20).cyl(1.1, 0.4, 0.5, 0xff5c7a, S0.x, LAND + 2.4, S0.z, {}, 28).add(new THREE.TorusGeometry(1.1, 0.12, 8, 30), 0xffffff, S0.x, LAND + 2.65, S0.z, { rx: Math.PI / 2 }); staticBox(RAPIER, world, S0.x, LAND + 0.5, S0.z, 1.9, 0.5, 1.9); staticBox(RAPIER, world, S0.x, LAND + 0.5, S0.z, 1.9, 0.5, 1.9, Math.PI / 4);
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.45 }), 40); this.balls.frustumCulled = false; this.balls.userData.noCollide = true; for (let i = 0; i < 40; i++) this.balls.setColorAt(i, new THREE.Color(COLS[i % COLS.length])); g.add(this.balls);
    // ---------- the gate at the end of the city, with a big ball on each side ----------
    const gx = 241; for (const s of [-1, 1]) { const z = S0.z + s * 3.4; k.cyl(0.28, 0.34, 4.4, s > 0 ? 0xff5c7a : 0x4aa3ff, gx, LAND + 2.2, z).ball(0.8, 0xffffff, gx, LAND + 4.9, z); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.ball(0.26, i % 2 ? 0x23263a : 0xffc83d, gx + Math.cos(a) * 0.62, LAND + 4.9 + Math.sin(a) * 0.62, z); } thin.add(staticBox(RAPIER, world, gx, LAND + 2, z, 0.3, 2, 0.3).handle); this.bulbs.push([gx, LAND + 4.9, z, 0xffe0a0]); }
    { const n = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 6.2), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i < 2 ? { map: signTex('BALL PARK', '#2f3f86', '#ffe14d', 1024, 180) } : { color: 0x2f3f86 }))); n.position.set(gx, LAND + 4.1, S0.z); n.castShadow = true; n.userData.noCollide = true; g.add(n); }
    for (const s of [-1, 1]) for (const x of [250, 264]) lamp(G, x, S0.z + s * 3.1, 3.2);
    for (const a of [0.8, 2.35, 3.93, 5.5]) { const x = S0.x + Math.cos(a) * 6.3, z = S0.z + Math.sin(a) * 6.3; k.box(2.2, 0.14, 0.6, 0xff9a3c, x, LAND + 0.5, z, { ry: Math.PI / 2 - a }).box(2, 0.42, 0.4, 0x7a4a2a, x, LAND + 0.22, z, { ry: Math.PI / 2 - a }); staticBox(RAPIER, world, x, LAND + 0.3, z, 1.1, 0.3, 0.3, Math.PI / 2 - a); }
    // ---------- the games ----------
    this.soccer = new Soccer(this.P, G); this.dodge = new Dodge(this.P, G); this.pong = new Pong(this.P, G); this.bowl = new Bowl(this.P, G); this.games = [this.soccer, this.dodge, this.pong, this.bowl];
    const m = k.mesh(g, { roughness: 0.6 }); shine(m, 0.25); m.userData.noCollide = true; for (const r of this.P.crew.rigs) this.actors.push(r.g); for (const q of this.games) this.actors.push(q.host.g);
  }
  connect(mates: Friends, invite: Invite) { this.P.mates = mates; this.P.invite = invite; for (const g of this.games) g.connect(); }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { for (const [x, y, z, c] of this.bulbs) put('bulb', x, y, z, c); }
  /** the child plays here right now */ get on() { return this.games.some((g) => g.on); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (p.x < 232 || p.x > 340 || p.z < 24 || p.z > 146 || p.y > 5) return null; let b: { u: Usable; d: number } | null = null; for (const g of this.games) { const q = g.best(p); if (q && (!b || q.d < b.d)) b = q; } return b; }
  press(a: Actions) { for (const g of this.games) g.press(a); }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    const far = Math.hypot(kid.x - S0.x, kid.z - S0.z); if (far > 150 && !this.on) { for (const g of this.games) g.rest(); return; } this.t += dt; const t = this.t, near = (this.P.mates?.near ?? []).some((q) => Math.hypot(q.pos.x - S0.x, q.pos.z - S0.z) < 90), boss = !near || this.team.leading;
    for (const g of this.games) g.update(dt, kid, play, boss, near); this.P.crew.update(t, kid, this.games.map((g) => g.hype));
    // monsters play on their own, one game at a time, while no child does
    if (far < 90 && boss && !this.games.some((g) => g.sim) && !this.games.some((g) => g.table.players.length) && (this.demoT -= dt) <= 0) { this.demoT = 8; this.games[(Math.random() * this.games.length) | 0].demo(); }
    for (let i = 0; i < 40; i++) { const u = (t * 0.42 + i / 40 * 1.0 + ((i * 7) % 5) * 0.07) % 1, a = i * 2.4 + Math.floor(t * 0.42 + i / 40) * 1.7, r = 0.2 + u * 2.05, y = LAND + 2.6 + 3.1 * u - 5.0 * u * u; this.balls.setMatrixAt(i, this.m4.compose(this.p.set(S0.x + Math.cos(a) * r, Math.max(LAND + 0.8, y), S0.z + Math.sin(a) * r), this.q.setFromEuler(this.e.set(t * 3 + i, t * 2, 0)), this.one)); } this.balls.instanceMatrix.needsUpdate = true;
  }
}
void FLOOR;
