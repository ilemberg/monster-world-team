// Home Street: a house of their own for each of the two children. Both stand in the world itself, no loading door,
// so whoever comes to visit is simply there. The card of a home (`card:<name>`: colour, walls, things) is written
// by its owner only; everything else is told when it happens (`home`).
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { noClimb, thin } from '../../engine/thin';
import { HOW } from '../../ui/hud';
import type { Team } from '../../net/team';
import type { Usable } from '../interiors';
import type { Glow } from '../nightGlow';
import type { Stage } from '../beach/houses';
import { board } from '../isles/planes';
import { shine } from '../park/ride';
import { Kit } from '../kit';
import { FIRST, HOMES, IDS, LAND, ROOM, STREET, type Card, type HomeId } from './plan';
import { shapes, wallpapers } from './things';
import type { Home, HomeTools, Other } from './home';
import { Rocket } from './rocket';
import { Tree } from './tree';

export { HOMES } from './plan';
Object.assign(HOW, { homerocket: ['W, A, S and D walk about in the rocket', 'The stick walks about in the rocket'], homeslide: ['Hold Space to go faster', 'Hold ✕ to go faster'] } as Record<string, [string, string]>);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WHITE = 0xf6efe0;

export class Homes {
  readonly group = new THREE.Group(); readonly rocket: Rocket; readonly tree: Tree; readonly list: Home[]; private lamps: [number, number, number, number][] = [];
  /** everything that belongs to the street, up to where the rocket flies */ readonly box = new THREE.Box3(V(244, -4, 155), V(316, 24, 201));
  constructor(scene: THREE.Object3D, RAPIER: R, world: InstanceType<R['World']>, S: Stage, private team: Team, private others: () => Other[]) {
    this.group.name = 'homes'; scene.add(this.group); const solidM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }); shine({ material: solidM } as never, 0.34);
    const litM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.8 }); litM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; litM.customProgramCacheKey = () => 'lot-lit';
    const T: HomeTools = { S, shapes: shapes(), walls: wallpapers(), solidM, litM, now: () => team.now(), others, tell: (h, s, a) => team.tell('home', [h, s, a]), put: (h, c) => team.put(`card:${h}`, c), take: (k) => team.take(k), leave: (k) => team.leave(k) };
    this.rocket = new Rocket(T); this.tree = new Tree(T); this.list = [this.rocket, this.tree]; for (const h of this.list) { h.finish(this.group); h.apply(FIRST[h.owner]); team.word<Card>(`card:${h.owner}`, (c) => h.apply(c)); }
    team.on('home', (d: [HomeId, number, number], f) => { const h = this.list.find((q) => q.owner === d?.[0]); if (!h) return; if (d[1] === -2) h.ring(f.name); else if (d[1] === -1) { if (h === this.rocket) this.rocket.launch(d[2]); } else h.show(d[1], false); });
    this.street(RAPIER, world);
  }
  /** paving, the pads the houses stand on, the arch at the road, lamps, flowers */
  private street(RAPIER: R, world: InstanceType<R['World']>) {
    const k = new Kit(), { x, z, z0, w, r } = STREET, y = LAND + 0.03, PAVE = 0xe6d3b0, body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), solid = (px: number, py: number, pz: number, hx: number, hy: number, hz: number, rx = 0) => { const c = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(px, py, pz).setRotation({ x: Math.sin(rx / 2), y: 0, z: 0, w: Math.cos(rx / 2) }), body); if (!rx) { thin.add(c.handle); noClimb.add(c.handle); } };
    k.box(w, 0.06, z - z0, PAVE, x, y, (z + z0) / 2).cyl(r, r, 0.07, 0xf0e0c0, x, y + 0.005, z, {}, 40).box(HOMES.Caleb.x - HOMES.Logan.x, 0.06, w, PAVE, x, y - 0.008, z); for (let i = 0; i < 12; i++) k.box(1.5, 0.02, 0.5, i % 2 ? 0xffb8d4 : 0xa8dcff, x, y + 0.035, z0 + 1.2 + i * 2.15);
    // a round plate under each house and the ramp to its door
    IDS.forEach((id, i) => { const h = HOMES[id]; k.cyl(9.6, 9.9, 0.2, i ? 0x86c25a : 0xb8bfd0, h.x, LAND + 0.1, h.z, {}, 44); if (!i) for (let j = 0; j < 28; j++) { const a = ((j + 0.5) / 28) * Math.PI * 2; if (Math.cos(a) > 0.93) continue; k.box(1.1, 0.03, 0.6, j % 2 ? 0xffc93a : 0x3a3f58, h.x + Math.sin(a) * 9.2, LAND + 0.21, h.z + Math.cos(a) * 9.2, { ry: a }); }
      const zd = h.z + ROOM.r + 0.1, len = 4.2, tip = Math.asin(ROOM.up / len); k.box(ROOM.door * 2 + 0.6, 0.16, len, i ? 0xc99a68 : 0xffc93a, h.x, LAND + ROOM.up / 2 - 0.07, zd + len / 2, { rx: tip }); solid(h.x, LAND + ROOM.up / 2 - 0.1, zd + len / 2 - 0.05, ROOM.door + 0.3, 0.1, len / 2 + 0.1, tip); });
    for (const s of [-1, 1]) { k.cyl(0.3, 0.38, 5.2, s < 0 ? 0x4aa3f0 : 0x5cc458, x + s * 4, 2.3, z0 + 3, {}, 14).ball(0.55, 0xffc93a, x + s * 4, 5.1, z0 + 3); solid(x + s * 4, 2.3, z0 + 3, 0.35, 2.6, 0.35); } k.box(8, 0.3, 0.3, WHITE, x, 4.9, z0 + 3);
    for (const [ry, dz] of [[0, 0.17], [Math.PI, -0.17]] as const) { const b = board('🚀 LOGAN & CALEB 🌳', '#7a4fd0', '#ffffff', 6.8, 1.05); b.position.set(x, 4.25, z0 + 3 + dz); b.rotation.y = ry; b.userData.noCollide = true; this.group.add(b); }
    for (const [lx, lz] of [[x - 3.8, z - 22], [x + 3.8, z - 13], [x - 9, z + 5.5], [x + 9, z + 5.5], [x - 9, z - 5.5], [x + 9, z - 5.5]]) { k.cyl(0.08, 0.13, 3.3, 0x5a4fa0, lx, 1.4, lz, {}, 9).ball(0.36, 0xffe9b0, lx, 3.25, lz).cone(0.48, 0.32, 0x5a4fa0, lx, 3.62, lz, {}, 10); solid(lx, 1.4, lz, 0.14, 1.7, 0.14); this.lamps.push([lx, 3.25, lz, 0xffd890]); }
    // the flower bed in the middle: a hill of flowers to walk round
    k.cyl(2.3, 2.5, 0.35, 0xb98a5a, x, LAND + 0.2, z, {}, 26).ball(2.15, 0x5cb04a, x, LAND + 0.2, z, { sy: 0.45 }); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt(i / 34) * 1.95; k.ball(0.17, [0xff7ab8, 0xffc93a, 0xffffff, 0x8a5cf0, 0xe8434f][i % 5], x + Math.cos(a) * q, LAND + 0.32 + 0.95 * Math.sqrt(Math.max(0, 1 - (q / 2.15) ** 2)), z + Math.sin(a) * q); } solid(x, 0.2, z, 1.6, 0.6, 1.6);
    const m = k.mesh(this.group, { roughness: 0.8 }); shine(m, 0.3); m.userData.noCollide = true;
  }
  lights(put: (kind: Glow, x: number, y: number, z: number, c: number) => void) { for (const [x, y, z, c] of this.lamps) put('bulb', x, y, z, c); for (const h of this.list) for (const s of [-1, 1]) { const p = h.w(s * 2.4, 3.0, ROOM.r + 1); put('bulb', p.x, p.y, p.z, 0xffc46a); } }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (p.x < 244 || p.x > 318 || p.z < 155 || p.z > 201) return null; let u: Usable | null = null, d = Infinity; for (const h of this.list) for (const q of h.usables) { const e = Math.hypot(q.p.x - p.x, q.p.z - p.z), y = q.p.y - p.y; if (e < q.reach && e < d && y < 3 && y > 0.2 && q.verb()) { u = q; d = e; } } return u ? { u, d } : null; }
  update(dt: number, t: number, p: THREE.Vector3, night: number) { for (const h of this.list) h.update(dt, t, p, night); }
  /** after the other children were put into the picture */ after() { for (const h of this.list) h.after(); }
}
