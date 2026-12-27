// THE FUN PARK, past the mountains: a monster's mouth for a gate, a street of games and food, a
// round plaza with the merry-go-round, a wheel as high as a tower, three roller coasters, a
// splash ride and all the rest. Every ride is free; games cost two coins and pay in cuddly toys.
import * as THREE from 'three';
import { together } from './together';
import { Kit, signTex } from '../kit';
import type { Usable } from '../interiors';
import { FUN, FUN_GATE, LAND_Y } from '../terrain';
import { Riders, bulbs, dusk, shine, PAVE, LAND, type Hands, type ParkRide, type ParkTools, type Seat, type View } from './ride';
import { Wheel, Carousel, Swings, Ship, Drop, Cups } from './spins';
import { Bumper } from './bumper';
import { Games } from './games';
import { buildCoasters, PEAK, peakAt, type TrackRide } from './coasters';
import { High, Wind } from './high';
import { buildWild } from './wild';
import { ScreamBay, type Wild } from './screamBay';
import { BAY } from './bay';
import { Gags } from './gags';
import { bigText, whiteOut } from '../../fx/rocket';
import { LINKS, NODES, PLAZA, WAYS, onWay, taken } from './ways';
import { say, monsterVoice } from '../../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, hash = (i: number, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
type Glow = (kind: 'post' | 'bulb' | 'stud' | 'crystal' | 'torch' | 'shroom', x: number, y: number, z: number, c: number, s?: number) => void;
const NOQ = new THREE.Quaternion();
const FOOD: { id: string; name: string; verb: string; price: number; c: number; x: number }[] = [
  { id: 'candy', name: 'COTTON CANDY', verb: 'Buy cotton candy', price: 1, c: 0xff8fc7, x: -1625 }, { id: 'ice', name: 'ICE CREAM', verb: 'Buy ice cream', price: 1, c: 0x5ce1e6, x: -1685 }, { id: 'popcorn', name: 'POPCORN', verb: 'Buy popcorn', price: 1, c: 0xff5d73, x: -1715 },
];

export class Park {
  /** what is seen from far away (wheel, coasters, tower, mountain), what is not, and the monsters */
  readonly tall = new THREE.Group(); readonly group = new THREE.Group(); readonly mob = new THREE.Group();
  readonly box = new THREE.Box3(V(-2060, -5, -600), V(-1455, 175, -60)); /** the clouds and the edge of space over SKY SCREAMER */ readonly high: High; private wind: Wind; private gags: Gags; readonly games: Games; readonly rides: ParkRide[] = []; readonly tracks: ReturnType<typeof buildCoasters>; /** the three wild ones, and the sea they go to */ readonly wild: Wild; readonly bay: ScreamBay; private bumper: Bumper; private drop: Drop; private cups: Cups; private riders: Riders;
  private wildG = new THREE.Group(); ride: ParkRide | null = null; /** the child is on one of the wild coasters: the bay counts, not the park */ private get far() { return this.phase === 'on' && !!this.ride && (this.ride === this.wild.manta || this.ride === this.wild.volcano || this.ride === this.wild.bat); } private phase: 'wait' | 'in' | 'on' | 'out' = 'wait'; private u = 0; private from = V(0, 0, 0); private seatO: Seat = { p: V(0, 0, 0), h: 0, q: null }; near = 1e9; private t = 0; hands: Hands = { x: 0, y: 0, push: false }; night = 0;
  private walkers: { a: number; b: number; u: number; v: number; off: number; look: number; size: number; wait: number }[] = []; private links: number[][] = NODES.map(() => []); private balloons: THREE.InstancedMesh; private hosts: { m: any; x: number; z: number; h: number; hi: number; line: string }[] = [];
  private uses = new Map<ParkRide, Usable>(); private off: Usable; private treat: THREE.Group | null = null; private treatT = 0; private foodU: Usable[] = []; private boom = 0; private said = 0;
  private glows: [[THREE.MeshStandardMaterial, number], number][] = []; /** how much power the lights have (mission 10: 0 = all out) */ lit = 1; power(k: number) { this.lit = k; for (const [e, v] of this.glows) e[1] = v * k; }
  constructor(scene: THREE.Object3D, private k: ParkTools, private o: { nightMats: [THREE.MeshStandardMaterial, number][]; title: (t: string) => void }) {
    scene.add(this.tall, this.group, this.mob); this.group.name = 'park'; this.tall.name = 'park-tall'; this.mob.name = 'park-mob';
    const glow = (m: THREE.MeshStandardMaterial, v: number) => { const e: [THREE.MeshStandardMaterial, number] = [m, v]; o.nightMats.push(e); this.glows.push([e, v]); }; glow(bulbs.m, 2.6);
    this.mountain(); this.tracks = buildCoasters(this.tall, k, glow); this.caves(this.tracks.miner, glow); this.high = new High(this.tall, this.tracks.screamer.track, glow); this.high.onWhite = whiteOut; this.wind = new Wind(this.mob); this.gags = new Gags(this.mob, this.tracks.lizard, this.tracks.miner, k, glow);
    this.wild = buildWild(this.wildG, k, glow); this.bay = new ScreamBay(scene, k, this.wild); this.bay.group.add(this.wildG);
    const wheel = new Wheel(this.tall, k, -1880, -290); this.drop = new Drop(this.tall, k, -1800, -360); this.cups = new Cups(this.group, k, -1715, -225); this.bumper = new Bumper(this.group, k, -1720, -365, glow);
    this.rides = [wheel, new Carousel(this.group, k, PLAZA.x, PLAZA.z), new Swings(this.tall, k, -1800, -400), new Ship(this.group, k, -1800, -225), this.drop, this.cups, this.bumper, this.tracks.screamer, this.tracks.lizard, this.tracks.miner, this.tracks.logs, this.wild.manta, this.wild.volcano, this.wild.bat];
    for (const r of this.rides) if ('share' in r) (r as Wheel | Bumper).share();
    for (const r of this.rides) this.uses.set(r, { p: r.at.clone().add(V(0, 2.4, 0)), reach: r === wheel ? 4 : 5, verb: () => r.run.verb(r.verb), use: () => this.board(r) });
    this.off = { p: V(0, 0, 0), reach: 99, quiet: true, verb: () => 'Get off', use: () => this.ride?.stop?.() }; this.games = new Games(this.group, k, [-1625, -1655, -1685, -1715], -301, glow);
    this.ground(); this.gate(glow); this.food(glow); this.moments(); this.riders = new Riders(this.mob, 40);
    LINKS.forEach(([a, b]) => { this.links[a].push(b); this.links[b].push(a); }); for (let i = 0; i < 72; i++) { const busy = [2, 3, 4, 5, 6, 7, 8, 9], [a, b] = LINKS[i % 5 < 3 ? busy[(i * 5) % 8] : (i * 7) % LINKS.length]; this.walkers.push({ a, b, u: hash(i), v: 1.1 + hash(i, 2) * 1.1, off: (hash(i, 3) - 0.5) * 9, look: i, size: 0.8 + hash(i, 4) * 0.45, wait: 0 }); }
    const bk = new Kit(); bk.ball(0.34, 0xffffff, 0, 2.9, 0, { sy: 1.2 }).cone(0.07, 0.12, 0xffffff, 0, 2.45, 0).cyl(0.012, 0.012, 1.5, 0xffffff, 0, 1.7, 0, {}, 4); this.balloons = new THREE.InstancedMesh(bk.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), 14); this.balloons.frustumCulled = false; this.balloons.castShadow = true; const c = new THREE.Color(); for (let i = 0; i < 14; i++) this.balloons.setColorAt(i, c.set([0xff5ca8, 0xffc928, 0x3d8bff, 0x5cffb0, 0xb388ff, 0xff8a3c, 0x5ce1e6][i % 7])); this.mob.add(this.balloons);
    ([[-1608, -297.5, { color: 0xff8a3c, shape: 'pear', eyes: 2, top: 'horns', acc: 'bowtie', teeth: 'grin', size: 1.15 }, 'Welcome to the Fun Park! All the rides are free!'], [-1608, -282.5, { color: 0x5ce1e6, shape: 'round', eyes: 1, top: 'antenna', acc: 'cap', teeth: 'grin', size: 1.05 }, 'Try the Sky Screamer, if you dare!'], [-1748, -88, { color: 0x7bff5c, shape: 'egg', eyes: 3, top: 'spikes', acc: 'cap', teeth: 'fang', size: 1.1 }, 'Three new roller coasters! The scariest in the whole world!']] as const).forEach(([x, z, spec, line]) => { const m = makeMonster(spec); m.g.position.set(x, PAVE, z); m.g.rotation.y = Math.PI / 2; this.mob.add(m.g); this.hosts.push({ m, x, z, h: Math.PI / 2, hi: 0, line }); });
  }
  /** everything the child rides has its own way of moving, so the weather must not lie on it */ get moving() { return [this.mob, this.high.far, this.high.near, this.bay.alive]; }

  // ---------- building ----------
  private ground() {
    const k = new Kit(), cols = [0xcdbba2, 0xcab4bd, 0xbdb5d6]; WAYS.forEach(([a, b, c, d], i) => { k.box(c - a, 0.2, d - b, cols[i % 3], (a + c) / 2, PAVE - 0.1 - (i % 5) * 0.004, (b + d) / 2); }); k.cyl(PLAZA.r, PLAZA.r + 0.3, 0.24, 0xd2c0a2, PLAZA.x, PAVE - 0.11, PLAZA.z, {}, 64);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; k.box(1.6, 0.02, 12, [0xffb3d0, 0xffe08a, 0xa5dcff, 0xc9b6ff][i % 4], PLAZA.x + Math.sin(a) * 20, PAVE + 0.015, PLAZA.z + Math.cos(a) * 20, { ry: a }); }
    // big round stepping stars along the streets
    for (const [a, b, c, d] of WAYS) { const long = c - a > d - b, n = Math.floor((long ? c - a : d - b) / 9); for (let i = 0; i < n; i++) k.cyl(1.0, 1.0, 0.02, [0xff9ec4, 0xffd76a, 0x9fd8ff, 0xb8f0c8][i % 4], long ? a + (i + 0.5) * 9 : (a + c) / 2, PAVE + 0.012, long ? (b + d) / 2 : b + (i + 0.5) * 9, {}, 20); }
    { const m = k.mesh(this.group, { roughness: 0.9 }); m.castShadow = false; (m.material as THREE.Material).userData.ground = 4; } for (const [a, b, c, d] of WAYS) this.k.solid((a + c) / 2, PAVE - 0.3, (b + d) / 2, (c - a) / 2, 0.3, (d - b) / 2); this.k.round(PLAZA.x, PAVE - 0.3, PLAZA.z, PLAZA.r, 0.31);
    // trees, benches, bins and flower beds
    const t = new Kit(); let n = 0; for (let i = 0; i < 1800 && n < 170; i++) { const x = FUN.x0 + 20 + hash(i, 5) * (FUN.x1 - FUN.x0 - 30), z = FUN.z0 + 15 + hash(i, 6) * (FUN.z1 - FUN.z0 - 30); if (taken(x, z) || this.hits(x, z)) continue; n++; this.tree(t, x, z, i); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26; if (Math.min(...[0, 1, 2, 3].map((q) => Math.abs(Math.atan2(Math.sin(a - q * Math.PI / 2), Math.cos(a - q * Math.PI / 2))))) < 0.3) continue; const x = PLAZA.x + Math.sin(a) * 25, z = PLAZA.z + Math.cos(a) * 25; t.origin(x, PAVE, z, a + Math.PI); t.box(2.6, 0.12, 0.7, 0xff8a3c, 0, 0.55, 0).box(2.6, 0.6, 0.12, 0xffc928, 0, 0.95, -0.36, { rx: -0.15 }); for (const s of [-1, 1]) t.box(0.14, 0.55, 0.6, 0x5b6480, s * 1.05, 0.27, 0); this.k.solid(x, 0.4, z, 1.3, 0.5, 0.4, a); }
    for (const [x, z] of [[-1640, -283], [-1670, -297], [-1700, -283], [-1753.6, -340], [-1766.4, -390], [-1753.6, -250], [-1766.4, -190], [-1830, -285]]) { t.origin(x, PAVE, z); t.cyl(1.5, 1.7, 0.5, 0xb388ff, 0, 0.25, 0, {}, 18).cyl(1.35, 1.35, 0.1, 0x6b4a33, 0, 0.5, 0, {}, 18); for (let q = 0; q < 11; q++) { const a = q * 2.4, r = 0.35 + (q % 4) * 0.27; t.cyl(0.03, 0.03, 0.4, 0x4fae52, Math.cos(a) * r, 0.7, Math.sin(a) * r, {}, 4).ball(0.16, [0xff5d73, 0xffe14d, 0xff8fc7, 0x7fd8ff][q % 4], Math.cos(a) * r, 0.94, Math.sin(a) * r, { sy: 0.7 }); } this.k.round(x, 0.2, z, 1.6, 0.4); }
    const fl = new Kit(true); let m2 = 0; for (let i = 0; i < 700 && m2 < 46; i++) { const x = FUN.x0 + 30 + hash(i, 15) * (FUN.x1 - FUN.x0 - 45), z = FUN.z0 + 25 + hash(i, 16) * (FUN.z1 - FUN.z0 - 50); if (taken(x, z) || taken(x + 5, z) || taken(x - 5, z) || this.hits(x, z)) continue; m2++; const r = 2.2 + hash(i, 17) * 2.6, c = [[0xff5d73, 0xffc928], [0xff8fc7, 0xb388ff], [0x5ce1e6, 0x3d8bff], [0xffe14d, 0xff8a3c]][i % 4]; fl.origin(x, LAND, z); for (let q = 0; q < 34; q++) { const a = q * 2.4, d = Math.sqrt(q / 34) * r; fl.ball(0.2, c[q % 2], Math.cos(a) * d, 0.34, Math.sin(a) * d, { sy: 0.6 }).add(new THREE.ConeGeometry(0.14, 0.34, 4), 0x4fae52, Math.cos(a) * d, 0.16, Math.sin(a) * d); } } fl.mesh(this.group, { roughness: 0.8 }).castShadow = false;
    t.mesh(this.group, { roughness: 0.85 });
    // a low fence of coloured pencils all round
    const spots: [number, number, number][] = [], X0 = FUN.x0, X1 = FUN.x1 + 1, Z0 = FUN.z0, Z1 = FUN.z1; for (let x = X0; x <= X1; x += 4) spots.push([x, Z0, 0], [x, Z1, 0]); for (let z = Z0; z <= Z1; z += 4) { spots.push([X0, z, 1]); if (Math.abs(z - FUN_GATE.z) > 13) spots.push([X1, z, 1]); }
    const pk = new Kit(); pk.cyl(0.22, 0.22, 1.5, 0xffffff, 0, 0.75, 0, {}, 8).cone(0.22, 0.4, 0xe2d3b4, 0, 1.7, 0, {}, 8).box(4, 0.14, 0.1, 0xe2d3b4, 2, 0.55, 0).box(4, 0.14, 0.1, 0xe2d3b4, 2, 1.1, 0); const f = new THREE.InstancedMesh(pk.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), spots.length), m = new THREE.Matrix4(), c = new THREE.Color(); spots.forEach(([x, z, s], i) => { f.setMatrixAt(i, m.makeRotationY(s ? -Math.PI / 2 : 0).setPosition(x, LAND_Y, z)); f.setColorAt(i, c.set([0xff5d73, 0xffc928, 0x3d8bff, 0x5ed96b, 0xb388ff][i % 5])); }); f.castShadow = true; this.group.add(f);
  }
  /** is a coaster's track low over this spot? */
  private hits(x: number, z: number) { for (const r of [this.tracks.screamer, this.tracks.lizard, this.tracks.miner, this.tracks.logs, this.wild.manta, this.wild.volcano, this.wild.bat]) { const P = r.track.P; for (let i = 0; i < P.length; i += 4) if (P[i].y < 17 && (P[i].x - x) ** 2 + (P[i].z - z) ** 2 < 42) return true; } return false; }
  private tree(t: Kit, x: number, z: number, i: number) {
    const s = 0.9 + hash(i, 7) * 0.8, kind = i % 4; t.origin(x, LAND, z, hash(i, 8) * 6); const c = [0x4fbf5f, 0xff8fc7, 0x5ccfb0, 0xffb347][kind], d = [0x3aa04c, 0xff6fb0, 0x35b094, 0xff9a2e][kind];
    if (kind === 2) { t.cyl(0.2 * s, 0.32 * s, 2.4 * s, 0x9a6a45, 0, 1.2 * s, 0, {}, 7); for (let q = 0; q < 3; q++) t.cone((1.7 - q * 0.42) * s, 1.7 * s, q % 2 ? d : c, 0, (2.4 + q * 1.1) * s, 0, {}, 9); }
    else { t.cyl(0.24 * s, 0.4 * s, 2.6 * s, 0x9a6a45, 0, 1.3 * s, 0, {}, 7).add(new THREE.IcosahedronGeometry(1.7 * s, 2), c, 0, 3.7 * s, 0).add(new THREE.IcosahedronGeometry(1.15 * s, 1), d, 1.1 * s, 3.1 * s, 0.4 * s).add(new THREE.IcosahedronGeometry(1.05 * s, 1), d, -1.0 * s, 3.2 * s, -0.4 * s); if (i % 5 === 0) for (const q of [-1, 1]) t.ball(0.3 * s, 0xffffff, q * 0.5 * s, 3.9 * s, 1.5 * s).ball(0.14 * s, 0x1b1b2f, q * 0.5 * s, 3.9 * s, 1.76 * s); }
    this.k.round(x, 1, z, 0.35, 1.3);
  }
  /** the way in: walk under a giant monster's teeth */
  private gate(glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    const k = new Kit(), b = new Kit(true), { x, z } = FUN_GATE, C = 0x7a5cff, D = 0x5b3fd6; for (const o of [k, b]) o.origin(x, PAVE, z);
    for (const s of [-1, 1]) { k.cyl(2.6, 3.2, 11, 0xff5ca8, 0, 5.5, s * 11.6, {}, 20); for (let q = 0; q < 4; q++) k.cyl(2.75 - q * 0.05, 2.85 - q * 0.05, 1.1, 0xe2d3b4, 0, 1.6 + q * 2.6, s * 11.6, {}, 20); k.cone(3.6, 5, 0xffc928, 0, 13.4, s * 11.6, {}, 20).ball(0.6, 0xff5ca8, 0, 16.1, s * 11.6); this.k.round(x, 4, z + s * 11.6, 3, 5); for (let q = 0; q < 12; q++) { const a = (q / 12) * TAU; b.ball(0.22, [0xffe14d, 0x5ce1e6][q % 2], Math.sin(a) * 3.3, 11, s * 11.6 + Math.cos(a) * 3.3); } }
    k.ball(1, C, 0, 14.4, 0, { sx: 3.4, sy: 6, sz: 9.6 }).box(4.4, 1.5, 17.6, D, 0, 9.4, 0); for (const s of [-1, 1]) { k.ball(2.1, 0xffffff, 2.1, 16.2, s * 3.4, { sx: 0.8 }).ball(0.95, 0x1b1b2f, 3.6, 16, s * 3.2, { sx: 0.6 }).ball(2.1, 0xffffff, -2.1, 16.2, s * 3.4, { sx: 0.8 }).ball(0.95, 0x1b1b2f, -3.6, 16, s * 3.2, { sx: 0.6 }).cone(1.2, 4.6, 0xffc928, 0, 20.8, s * 5.2, { rx: s * 0.45 }).ball(0.5, D, 3.1, 13.6, s * 0.9); }
    for (let i = 0; i < 9; i++) { const q = -7.6 + i * 1.9; for (const s of [-1, 1]) k.cone(0.8, i % 2 ? 1.5 : 2.1, 0xfffaf0, s * 1.5, 8 - (i % 2 ? 0.1 : 0.4), q, { rx: Math.PI }, 8); } for (let i = 0; i <= 26; i++) for (const s of [-1, 1]) b.ball(0.2, [0xffe14d, 0xff5ca8, 0x5ce1e6, 0x5cffb0][i % 4], s * 2.3, 10.4, -8.6 + i * 0.66); shine(k.mesh(this.tall, { roughness: 0.55 }), 0.45); b.mesh(this.tall).material = bulbs.m;
    const t = signTex('FUN PARK', '#ff3d6e', '#fff6d8', 1024, 200), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.6), m); p.position.set(x + s * 3.3, PAVE + 11.6, z); p.rotation.y = s * Math.PI / 2; this.tall.add(p); } glow(m, 1.4);
  }
  private food(glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    const k = new Kit(), b = new Kit(true), z = -278, cream = 0xe2d3b4; FOOD.forEach((f, i) => {
      for (const o of [k, b]) o.origin(f.x, PAVE, z, Math.PI); k.box(6, 1, 0.8, f.c, 0, 0.5, 1.6).box(6.3, 0.12, 1.1, cream, 0, 1.05, 1.6).box(6, 3.6, 0.3, f.c, 0, 1.8, -2).box(0.3, 3.6, 4, f.c, -3, 1.8, 0).box(0.3, 3.6, 4, f.c, 3, 1.8, 0); for (const s of [-1, 1]) for (let q = 0; q < 2; q++) k.box(0.34, 3.5, 1, cream, s * 3, 1.8, -1.5 + q * 2); for (let q = 0; q < 8; q++) k.box(0.8, 0.14, 5.2, q % 2 ? f.c : cream, -2.8 + q * 0.8, 3.75, 0.2, { rx: 0.08 }).cyl(0.4, 0.4, 0.14, q % 2 ? f.c : cream, -2.8 + q * 0.8, 3.5, 2.85, { rx: Math.PI / 2 }, 12); for (let q = 0; q < 13; q++) b.ball(0.17, [0xffe14d, 0xff5ca8, 0x5ce1e6][q % 3], -3 + q * 0.5, 3.9, 2.8);
      if (f.id === 'candy') { k.cyl(1.0, 0.8, 0.5, 0xd8dcea, 1.3, 1.35, 1.4, {}, 20); for (let q = 0; q < 4; q++) this.goody(k, 'candy', -2.2 + q * 0.8, 1.1, 1.6); k.ball(1.1, 0xffa6d3, 0, 5.6, 0.6).ball(0.8, 0xffc4e2, 0.9, 5.2, 0.6).ball(0.8, 0xffb3da, -0.9, 5.2, 0.6).cone(0.35, 1.6, 0xe2d3b4, 0, 4.4, 0.6, { rx: Math.PI }); }
      if (f.id === 'ice') { for (let q = 0; q < 5; q++) this.goody(k, 'ice', -2.2 + q * 1.0, 1.1, 1.6, q); k.cone(0.8, 2.2, 0xe0a860, 0, 4.9, 0.6, { rx: Math.PI }).ball(0.95, 0xff9ecb, 0, 6.3, 0.6).ball(0.8, 0x9be8d8, 0, 7.4, 0.6).ball(0.6, 0xffe08a, 0, 8.3, 0.6).ball(0.2, 0xff3d6e, 0, 8.95, 0.6); }
      if (f.id === 'popcorn') { for (let q = 0; q < 4; q++) this.goody(k, 'popcorn', -2.2 + q * 0.75, 1.1, 1.6); k.box(1.4, 1.5, 0.9, 0xb3303f, 1.6, 1.85, 1.3).box(1.2, 0.8, 0.92, 0xfff2b8, 1.6, 1.8, 1.32).box(1.7, 1.9, 1.7, 0xffffff, 0, 5, 0.6); for (const s of [-0.55, 0, 0.55]) k.box(0.26, 1.9, 1.74, 0xff5d73, s, 5, 0.6); for (let q = 0; q < 16; q++) k.ball(0.36, q % 3 ? 0xfff6d8 : 0xffe9a0, Math.sin(q * 2.4) * 0.62, 6.1 + (q % 4) * 0.16, 0.6 + Math.cos(q * 2.4) * 0.62); }
      this.k.solid(f.x, 1.2, z, 3, 1.6, 2.1); const t = signTex(f.name, '#ffffff', ['#e0479a', '#1f8fa0', '#d0304a'][i], 512, 110), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }), s = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1, 0.12), m); s.position.set(f.x, PAVE + 3.1, z - 2.9); s.rotation.y = Math.PI; this.group.add(s); glow(m, 1.2);
      const seller = makeMonster({ color: [0xff8fc7, 0x9be15d, 0xffc44d][i], shape: ['round', 'bean', 'egg'][i], eyes: 1 + i, top: ['ears', 'tuft', 'horns'][i], acc: 'cap', teeth: 'grin', size: 0.95 }); seller.g.position.set(f.x + 0.6, PAVE + 0.25, z - 0.3); seller.g.rotation.y = Math.PI; this.mob.add(seller.g); this.hosts.push({ m: seller, x: f.x + 0.6, z: z - 0.3, h: Math.PI, hi: 0, line: ['Cotton candy! It is like eating a cloud!', 'Ice cream! Three scoops of slime!', 'Popcorn! Pop pop pop!'][i] });
      this.foodU.push({ p: V(f.x, PAVE + 2.6, z - 3.1), reach: 3, name: `${f.price} coin`, verb: () => f.verb, use: () => this.buy(f.id, f.price) });
    });
    shine(k.mesh(this.group, { roughness: 0.6 }), 0.6); b.mesh(this.group).material = bulbs.m;
  }
  private goody(k: Kit, id: string, x: number, y: number, z: number, i = 0) {
    if (id === 'candy') k.cyl(0.025, 0.02, 0.5, 0xe2d3b4, x, y + 0.2, z, {}, 5).ball(0.2, 0xffa6d3, x, y + 0.55, z).ball(0.15, 0xffc4e2, x + 0.12, y + 0.48, z).ball(0.15, 0xffb3da, x - 0.12, y + 0.48, z).ball(0.14, 0xffd9ee, x, y + 0.72, z);
    else if (id === 'ice') k.cone(0.12, 0.36, 0xe0a860, x, y + 0.18, z, { rx: Math.PI }, 9).ball(0.14, [0xff9ecb, 0x9be8d8, 0xffe08a, 0xb388ff, 0x8a5a44][i % 5], x, y + 0.42, z).ball(0.11, [0x9be8d8, 0xffe08a, 0xff9ecb, 0xe2d3b4, 0xff9ecb][i % 5], x, y + 0.58, z).ball(0.035, 0xff3d6e, x, y + 0.7, z);
    else { k.box(0.24, 0.3, 0.24, 0xff5d73, x, y + 0.15, z).box(0.08, 0.31, 0.25, 0xffffff, x, y + 0.15, z); for (let q = 0; q < 7; q++) k.ball(0.06, 0xfff6d8, x + Math.sin(q * 2.4) * 0.08, y + 0.33 + (q % 3) * 0.03, z + Math.cos(q * 2.4) * 0.08); }
  }
  private buy(id: string, price: number) {
    const L = this.k.learner(); if (!L) return; if (L.p.coins < price) { this.k.ui.toast('That costs 1 coin. Win some in a game with a monster!', 3); return; } L.addCoins(-price); this.k.onCoins(); this.treat?.removeFromParent();
    const g = this.treat = new THREE.Group(), k = new Kit(); this.goody(k, id, 0, 0, 0, (Math.random() * 5) | 0); k.mesh(g, { roughness: 0.8 }); this.treatT = 24; this.k.sp.burst(this.k.player.position.add(V(0, 1.6, 0)), 24, undefined, 2.4, 0.08, -1); this.k.ui.toast(['Yum! Sticky and sweet!', 'Mmm, delicious!', 'Crunch crunch crunch!'][['candy', 'ice', 'popcorn'].indexOf(id)], 2);
  }

  /** the park's own mountain, with two holes where the train goes in and out */
  private portals: { p: THREE.Vector3; t: THREE.Vector3 }[] = []; private rock!: THREE.MeshStandardMaterial; private pu = { uHole: { value: [V(0, -99, 0), V(0, -99, 0)] }, uWay: { value: [V(0, 0, 1), V(0, 0, 1)] } };
  private mountain() {
    const R = 46, S = 120, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), a = new THREE.Color(0x6fc05a), b = new THREE.Color(0xb98a63), d = new THREE.Color(0x8d6f9e), w = new THREE.Color(0xf6f8ff);
    for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const r = (i / R) * PEAK.r * 1.02, g = (j / S) * TAU, x = PEAK.x + Math.sin(g) * r, z = PEAK.z + Math.cos(g) * r, y = peakAt(x, z), n = hash(i * 131 + (j % S), 9); pos.push(x, i === R ? LAND - 0.6 : y, z); const h = (y - LAND) / PEAK.h; c.copy(b).lerp(d, THREE.MathUtils.smoothstep(h, 0.3, 0.62)).lerp(a, 1 - THREE.MathUtils.smoothstep(h + n * 0.06, 0.05, 0.17)).lerp(w, THREE.MathUtils.smoothstep(h + n * 0.1, 0.72, 0.84)).multiplyScalar(0.86 + n * 0.2); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const p = i * (S + 1) + j, q = p + S + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = this.rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.pu); sh.vertexShader = 'varying vec3 vRock;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRock = position;'); sh.fragmentShader = 'uniform vec3 uHole[2], uWay[2]; varying vec3 vRock;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n for (int i = 0; i < 2; i++) { vec3 q = vRock - uHole[i]; float a = dot(q, uWay[i]); if (abs(a) < 13.0 && length(q - uWay[i] * a) < 3.35) discard; }'); }; m.customProgramCacheKey = () => 'park-rock';
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; this.tall.add(o); for (const [r, h] of [[58, 2], [48, 6], [38, 12], [27, 22], [15, 36]]) this.k.round(PEAK.x, h / 2, PEAK.z, r, h / 2 + 0.5);
  }
  private caves(ride: TrackRide, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    const t = ride.track, from = t.at('top'), to = t.at('brake'), deep = (i: number) => { const p = t.P[i]; return peakAt(p.x, p.z) - p.y; }; let a = -1, b = -1; for (let i = from; i < to; i++) if (deep(i) > 1.5) { if (a < 0) a = i; b = i; } if (a < 0) return;
    [a, b].forEach((i, k) => { const f = t.frame(i); this.pu.uHole.value[k].copy(f.p).addScaledVector(f.U, 1.1); this.pu.uWay.value[k].copy(f.T); this.portals.push({ p: f.p, t: f.T }); });
    const wide = (u: number) => 1 + 0.75 * THREE.MathUtils.smoothstep(Math.min(u, 1 - u), 0.06, 0.26), n = 14, ring = Array.from({ length: n }, (_, j) => { const g = (j / n) * TAU, r = 3.3 + Math.sin(j * 5) * 0.18; return [Math.cos(g) * r, 1.1 + Math.sin(g) * r] as [number, number]; }), tube = new THREE.Mesh(t.sweep(ring, true, 2, a - 3, b + 3, wide, 1.1), new THREE.MeshStandardMaterial({ color: 0x4a3566, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2a1648, emissiveIntensity: 0.5 })); tube.material.userData.water = true; this.tall.add(tube); // no snow in here
    const c = new Kit(true), eyes = new Kit(true), GEM = [0x5ce1e6, 0xff6bd6, 0xffe14d, 0x7bff9c, 0xb388ff]; for (let i = a + 2, q = 0; i < b; i += 2.5, q++) { t.on(c, i); const w = wide((i - a + 3) / (b - a + 6)), g = q * 1.7, sx = Math.cos(g) * 2.95 * w, sy = 1.1 + Math.sin(g) * 2.95 * w, z = w > 1.4 ? 1.5 : 1; c.add(new THREE.ConeGeometry(0.28 * z, 1.3 * z, 5), GEM[q % 5], sx, sy, 0, { rz: g + Math.PI / 2 }).add(new THREE.ConeGeometry(0.16 * z, 0.8 * z, 5), GEM[(q + 1) % 5], sx * 0.98, sy, 0.4, { rz: g + Math.PI / 2 + 0.4 }).add(new THREE.ConeGeometry(0.2 * z, 1.0 * z, 5), GEM[(q + 2) % 5], sx * 0.98, sy, -0.5, { rz: g + Math.PI / 2 - 0.35 });
      if (w > 1.6 && q % 7 === 3) for (const s of [-1, 1]) { const y = 0.2, X = s * 3.5; c.add(new THREE.OctahedronGeometry(1.15), GEM[(q + (s > 0 ? 1 : 0)) % 5], X, y, 0, { sy: 1.5, rz: s * -0.3 }).add(new THREE.OctahedronGeometry(0.65), GEM[(q + 3) % 5], X + s * 0.7, y - 0.5, 1.2, { sy: 1.4, rz: s * -0.5 }); }
      if (w > 1.5 && q % 4 === 1) { t.on(eyes, i + 1); const g2 = 1.0 + (q % 3) * 0.6, ex = Math.cos(g2) * 4.6, ey = 1.1 + Math.sin(g2) * 4.6; for (const s of [-1, 1]) eyes.add(new THREE.SphereGeometry(0.36, 10, 8), 0xffffff, ex + s * 0.42, ey, -0.2).add(new THREE.SphereGeometry(0.17, 8, 6), 0x1b1b2f, ex + s * 0.42, ey, -0.5); } }
    { const e = new THREE.Mesh(eyes.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0x555555 })); this.tall.add(e); }
    const cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }); cm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * 0.9;'); }; cm.customProgramCacheKey = () => 'park-crystal'; cm.userData.water = true; const cg = new THREE.Mesh(c.geo(), cm); this.tall.add(cg); void glow;
    // each hole is a stone monster's mouth
    const k = new Kit(); [a, b].forEach((i, s) => { t.on(k, i, 1.1); if (s) k.at.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); const z = -0.9; for (let q = 0; q < 16; q++) { const g = (q / 16) * TAU; k.add(new THREE.IcosahedronGeometry(1.05 + hash(q, s) * 0.35, 1), q % 2 ? 0x8d6f9e : 0x7a5f8a, Math.cos(g) * 4, Math.sin(g) * 4, z, { sz: 1.2 }); } for (const e of [-1, 1]) k.ball(1.15, 0xffffff, e * 1.7, 5.2, z - 0.3).ball(0.55, 0x1b1b2f, e * 1.6, 5.1, z - 1.2).box(2.2, 0.5, 0.7, 0x5b4468, e * 1.75, 6.5, z - 0.5, { rz: e * 0.3 }); for (let q = -2; q <= 2; q++) k.cone(0.5, 1.4, 0xfffaf0, q * 1.15, 3.1 - Math.abs(q) * 0.45, z - 0.5, { rx: Math.PI }, 7); }); k.mesh(this.tall, { roughness: 0.85 });
  }

  // ---------- the big moments ----------
  private moments() {
    const { sp, fx, player, cam } = this.k, T = this.tracks, at = () => player.mesh.position.clone().add(V(0, 1.2, 0));
    // where the logs land there is a pool, and a wall of water
    const s = T.logs.track.frame(T.logs.track.at('splash') + 6).p, k = new Kit(); k.box(13, 0.7, 26, 0x9ad8f0, s.x, LAND + 0.15, s.z + 6).box(12, 0.72, 25, 0x5b7fb0, s.x, LAND + 0.1, s.z + 6); k.mesh(this.tall); const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3fb4ea, roughness: 0.08, metalness: 0.1 })); (w.material as THREE.Material).userData.water = true; w.position.set(s.x, LAND + 0.55, s.z + 6); w.receiveShadow = true; this.tall.add(w);
    this.jaws(T.screamer, w.material as THREE.Material);
    T.logs.onMoment = (m) => { if (m === 'plop') { fx.splash(at(), at().y - 0.6, 1.4); sp.burst(at(), 26, [0x9fe6ff, 0xffffff], 5, 0.1, -9); } if (m === 'splash') { this.boom = 1.1; cam.kick(0.35, 0.5); } };
    T.screamer.onMoment = (m) => {
      if (m === '3' || m === '2' || m === '1') { bigText(m); return; } const V2 = (i: number) => monsterVoice(i, 1);
      if (m === 'go') { bigText('GO!'); setTimeout(() => bigText(''), 700); cam.kick(0.25, 0.9); sp.burst(at(), 60, [0xffe14d, 0xff8a3c, 0xff3d6e], 7, 0.16, 1); } if (m === 'sky') say('Waaaah! We are going to SPACE!', V2(3));
      if (m === 'top') { say('Hello up there! Welcome to space!', V2(8)); for (const [x, y, z] of [[-26, 16, -20], [-34, 26, 12]]) sp.firework(at().add(V(x, y, z))); } if (m === 'edge') say('Uh oh. Do not look down!', V2(5)); if (m === 'drop') { cam.kick(0.12, 0.6); say('Wheeeeee!', V2(3)); }
      if (m === 'loop' || m === 'roll') sp.burst(at(), 60, undefined, 6, 0.14, -1); if (m === 'low') { cam.kick(0.3, 0.6); this.spray = 1.5; }
    };
    for (const r of [T.screamer, T.lizard, T.miner, this.wild.manta, this.wild.volcano, this.wild.bat]) if (r.stars) r.stars.onGot = (whole) => { if (whole) sp.burst(at(), 40, [0xffe14d, 0xffc21a, 0xffffff], 5, 0.16, 0); };
    this.drop.onFall = () => { if (this.ride === this.drop) { sp.burst(at(), 60, undefined, 6, 0.14, 2); cam.kick(0.15, 0.5); } };
    this.bumper.onBump = (p, hard, mine) => { if (this.near > 60) return; sp.burst(p, mine ? 26 : 8, [0xffe14d, 0xffffff, 0xff8a3c], 2 + hard * 0.5, 0.09, -3); if (mine) cam.kick(Math.min(0.3, hard * 0.04), 0.3); };
  }

  private spray = 0;
  /** where SKY SCREAMER comes down: it shoots through a long pool and into a giant monster's mouth */
  private jaws(r: TrackRide, wet: THREE.Material) {
    const t = r.track, a = t.frame(t.at('low')).p, b = t.frame(t.at('dry')).p, L = Math.abs(b.x - a.x) + 26, x = (a.x + b.x) / 2 - 6, k = new Kit(); k.box(L + 2, 1.9, 13, 0x9ad8f0, x, LAND + 0.75, a.z).box(L, 1.92, 12, 0x5b7fb0, x, LAND + 0.7, a.z);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(L, 12).rotateX(-Math.PI / 2), wet); w.position.set(x, LAND + 1.76, a.z); w.receiveShadow = true; this.tall.add(w);
    const c = 0xff5ca8, d = 0xe0408c, m = b.x + 12, z = a.z; k.origin(m, LAND, z, -Math.PI / 2); // it looks at the train that comes down
    for (let i = 0; i < 13; i++) { const g = -0.35 + (i / 12) * (Math.PI + 0.7), rx = 8.6, X = Math.cos(g) * rx, Y = 4.6 + Math.sin(g) * 8.2; k.add(new THREE.IcosahedronGeometry(3.5, 2), i % 2 ? c : d, X, Y, -1.4, { sz: 1.5 }); if (i > 1 && i < 11) k.cone(0.95, i % 2 ? 3 : 2.3, 0xfffaf0, Math.cos(g) * 5.7, 4.6 + Math.sin(g) * 5.3, 2.6, { rz: g + Math.PI / 2 }, 8); }
    for (const s of [-1, 1]) { k.ball(3.5, 0xffffff, s * 5, 16.4, 1.4).ball(1.6, 0x1b1b2f, s * 4.6, 16.2, 4.3).ball(0.5, 0xffffff, s * 4.6 + 0.7, 17.1, 5.5).cone(1.7, 7, 0xffc928, s * 9.6, 18.6, -1, { rz: -s * 0.5 }).ball(2.6, c, s * 13.4, 1.6, 3, { sz: 1.3 }); for (let q = 0; q < 3; q++) k.cone(0.55, 1.5, 0xfffaf0, s * 13.4 + (q - 1) * 1.4, 0.9, 6.5, { rx: Math.PI / 2 }, 7); this.k.solid(m, 3, z + s * 11, 4, 5, 3); }
    k.box(7, 0.5, 15, 0xff7f92, 0, 1.1, 8, { rx: 0.05 }).box(0.3, 0.1, 14, 0xe0607a, 0, 1.46, 8, { rx: 0.05 }); k.at.identity(); shine(k.mesh(this.tall, { roughness: 0.5 }), 0.5);
    // down its throat: rings of light
    const i0 = t.at('dry') + 9, n = 12, ring = Array.from({ length: n }, (_, j) => { const g = (j / n) * TAU; return [Math.cos(g) * 5.2, 2.4 + Math.sin(g) * 5] as [number, number]; }); const throat = new THREE.Mesh(t.sweep(ring, true, 2, i0, i0 + 24), new THREE.MeshStandardMaterial({ color: 0xc23a72, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x8a1f52, emissiveIntensity: 0.5 })); throat.material.userData.water = true; this.tall.add(throat);
    const l = new Kit(true); for (let i = i0 + 2; i < i0 + 24; i += 4) { t.on(l, i, 2.4); for (let q = 0; q < 16; q++) { const g = (q / 16) * TAU; l.ball(0.3, [0xffe14d, 0x5ce1e6, 0x5cffb0][(q + i) % 3], Math.cos(g) * 4.7, Math.sin(g) * 4.5, 0); } } l.at.identity(); l.mesh(this.tall).material = bulbs.m;
  }

  // ---------- riding ----------
  get riding() { return !!this.ride; }
  /** which buttons to explain at the start */ get how() { return this.phase !== 'on' ? null : this.ride === this.bumper ? 'bumper' : this.ride === this.cups ? 'cups' : (this.ride as TrackRide).stars ? 'coaster' : this.ride?.stop && this.ride !== this.drop ? 'parkride' : null; }
  get busy() { return !!this.ride || this.games.busy; }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.near > 700) return null; if (this.ride) { if (this.phase !== 'on' || !this.ride.stop || this.ride === this.drop) return null; this.off.p.copy(this.k.player.mesh.position).add(V(0, 2.6, 0)); return { u: this.off, d: -5 }; }
    const g = this.games.best(p); if (g?.d === -5) return g; let b = g; if (Math.abs(p.y - PAVE) > 1.6) return b;
    for (const r of this.rides) { const d = Math.hypot(r.at.x - p.x, r.at.z - p.z), u = this.uses.get(r)!; if (d < u.reach && (!b || d < b.d)) b = { u, d }; } for (const u of this.foodU) { const d = Math.hypot(u.p.x - p.x, u.p.z - p.z); if (d < u.reach && (!b || d < b.d)) b = { u, d }; } return b;
  }
  private board(r: ParkRide) { if (this.busy) return; this.ride = r; this.phase = 'wait'; this.u = 0; this.told = false; const P = this.k.player; P.teleport(r.at.x, Math.max(PAVE, P.position.y), r.at.z, Math.atan2(r.at.x - r.out.x, r.at.z - r.out.z)); }
  /** Esc or ○: out at once, whatever is going on */
  bail() { bigText(''); if (this.games.busy) { this.games.quit(); return; } if (!this.ride || this.phase === 'out') return; if (this.phase === 'wait') { this.ride = null; this.k.player.act = null; } else this.toOut(); }
  private told = false; private leave() { const r = this.ride; if (!r) return; const n = r.run.seat; r.run.off(); if (n >= 0) r.leftBy?.(n); }
  private toOut() { this.leave(); this.phase = 'out'; this.u = 0; const P = this.k.player; this.from.copy(P.mesh.position).add(V(0, 0.82, 0)); P.orient = null; if (this.from.distanceTo(this.ride!.out) > 14) this.from.copy(this.ride!.out).add(V(0, 3, 0)); }
  step(dt: number) {
    const P = this.k.player, r = this.ride, on = this.phase === 'on', near = this.near <= 700; together.push = this.hands.push; together.step();
    for (const q of this.rides) q.step(dt, q === r && on, this.hands, near); // from far away they only count along
    if (!r || !near) return; if (this.phase !== 'wait' && this.phase !== 'out' && !r.run.keep()) { this.toOut(); return; }
    if (this.phase === 'wait') { this.u += dt; P.act = { emo: 'happy', cheer: 0.7, hop: Math.abs(Math.sin(this.u * 6)) * 0.12 }; if (!this.told && r.run.friend && this.u > 0.5) { this.told = true; this.k.ui.toast(`🎢 ${r.run.friend.name} is on it. You are next!`, 4); } if (r.ready(P.position) && r.run.board() >= 0) { P.act = null; this.phase = 'in'; this.u = 0; this.from.copy(P.position).add(V(0, 0.82, 0)); P.setSolid(false); } return; }
    if (this.phase === 'in' || this.phase === 'out') {
      this.u = Math.min(1, this.u + dt / 0.65); const out = this.phase === 'out', o = this.seatO; if (!out) r.seat(o); const to = out ? r.out.clone().add(V(0, 0.95, 0)) : o.p, p = this.from.clone().lerp(to, this.u); p.y += Math.sin(this.u * Math.PI) * 1.3; const h = out ? Math.atan2(r.out.x - r.at.x, r.out.z - r.at.z) : o.h; P.seat = { x: p.x, y: p.y, z: p.z, facing: h };
      if (this.u >= 1) { if (out) { P.seat = null; P.orient = null; P.act = null; P.setSolid(true); P.teleport(r.out.x, PAVE + 0.05, r.out.z, h); this.k.cam.snap(P.position, h + Math.PI); const b = r === this.bumper ? this.bumper.bumps : 0; this.ride = null; if (b) this.k.ui.toast(`💥 ${b} bumps!`, 2.6); } else { r.run.sit(); r.begin(); this.phase = 'on'; } } return;
    }
    this.seatO.pose = undefined; r.seat(this.seatO); const o = this.seatO; P.seat = { x: o.p.x, y: o.p.y, z: o.p.z, facing: o.h, pose: o.pose }; P.orient = o.q; const v = r.view(), wild = r === this.drop || (v.fast ?? 0) > 0.12 || r === this.cups && this.cups.dizzy > 0.5; P.act = { emo: wild ? 'laugh' : 'happy', cheer: wild || (r as TrackRide).up > 0.4 ? 1 : 0 };
    if (r.done) { this.starry(r as TrackRide); this.toOut(); }
  }
  /** the end of a coaster ride: how many stars, one coin for ten, and the best ride so far */
  private starry(r: TrackRide) {
    const L = this.k.learner(), n = r.stars?.got ?? 0; if (!L || !r.stars) return; const all = r.stars.list.length, id = `ride-${r.name.toLowerCase().replace(/ /g, '-')}`, best = L.p.scores?.[id] ?? 0, top = n > best && n > 0; if (top) { (L.p.scores ??= {})[id] = n; L.save(); }
    const pay = Math.floor(n / 10); if (pay) { L.addCoins(pay); this.k.onCoins(); } if (n) this.k.ui.toast(`⭐ ${n} of ${all} stars!${top && best ? ' Your best ride!' : ''}${pay ? `  +${pay} 🪙` : ''}`, 3.6); if (n > all * 0.6) this.k.sp.rain(r.out.clone().add(V(0, 1, 0)), 80, 5);
  }
  view(): View & { on: boolean } { const r = this.ride!; if (this.phase === 'on') return { ...r.view(), on: true }; const P = this.k.player; return { p: P.mesh.position, h: P.facing, v: 0, far: 1.5, on: false }; }

  // ---------- once a frame ----------
  update(dt: number, focus: THREE.Vector3) {
    this.near = Math.hypot(Math.max(0, Math.abs(focus.x - FUN.x) - 170), Math.max(0, Math.abs(focus.z - FUN.z) - 170)); const bay = Math.hypot(Math.max(0, BAY.x0 - focus.x, focus.x - BAY.x1), Math.max(0, BAY.z0 - 70 - focus.z, focus.z - BAY.z1)), far = this.far && this.near > 420, show = this.near < 420 || far; if (this.near > 440 && bay < 240) this.near = 440; this.bay.update(dt, this.k.cam.camera.position, Math.min(bay, this.far ? 0 : 1e9), this.night); this.mob.visible = show; this.tall.visible = this.near < 900; this.group.visible = this.near < 520; this.t += dt; bulbs.u.uT.value = this.t; dusk.uDusk.value = this.night * this.lit; if (this.near > 700) return;
    const r = this.riders, up = this.high.k > 0.35; r.eye = this.k.cam.camera.position; r.begin(); if (show) { for (const q of this.rides) if (!up && !far || q === this.ride) q.draw(dt, r); if (!up && !far && this.lit > 0.5) this.stroll(dt, focus, r); } const kid = this.k.player.mesh.position, tr = this.phase === 'on' && this.ride && 'track' in this.ride ? (this.ride as TrackRide).track : null; this.high.update(dt, this.k.cam.camera.position, kid, this.night, r, this.ride === this.tracks.screamer && this.phase === 'on'); this.wind.update(dt, !!tr, kid, tr?.q ?? NOQ, tr?.speed ?? 0); r.end(); this.gags.update(dt, this.k.cam.camera.position, show && !up && !far); this.games.update(dt, focus);
    if (this.spray > 0) { this.spray -= dt; const p = kid; for (const s of [-1, 1]) for (let q = 0; q < 2; q++) this.k.sp.burst(V(p.x + 6 + q * 7, LAND + 1.6, p.z + s * 2.4), 7, [0x9fe6ff, 0xffffff, 0x5cc4f5], 9, 0.26, -10); if (this.spray > 1.1) this.k.fx.splash(V(p.x + 8, LAND + 1.8, p.z), LAND + 1.8, 2.4); }
    if (this.boom > 0) { const was = this.boom; this.boom -= dt; if (Math.floor(was * 8) !== Math.floor(this.boom * 8)) { const p = this.k.player.mesh.position; for (const s of [-1, 1]) { const q = V(p.x + s * 2.6, LAND + 0.5, p.z + 1.5); this.k.fx.splash(q, q.y, 2.6); this.k.sp.burst(q, 34, [0x9fe6ff, 0xffffff, 0x5cc4f5], 9, 0.16, -12); this.k.sp.burst(q, 22, [0xcfefff, 0xe8f8ff], 8, 0.42, -11); } } }
    for (const h of this.hosts) { const d = Math.hypot(h.x - focus.x, h.z - focus.z); if (d > 90) continue; h.hi -= dt; if (d < 8 && h.hi < 0 && !this.busy && this.said <= 0) { h.hi = 90; this.said = 5; say(h.line, monsterVoice(h.x, 1)); } h.m.g.rotation.y = h.h + (d < 14 ? THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(focus.x - h.x, focus.z - h.z) - h.h), Math.cos(Math.atan2(focus.x - h.x, focus.z - h.z) - h.h)), -0.7, 0.7) : 0); poseMonster(h.m, this.t + h.x, { emo: 'happy', waveR: d < 18 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0, hop: Math.abs(Math.sin(this.t * 2.4 + h.x)) * 0.08 }); } this.said -= dt;
    if (this.treat) { this.treatT -= dt; const e = (this.k.player.kid as any).elbows?.[1]; if (this.treatT <= 0) { this.treat.removeFromParent(); this.treat = null; } else if (e) { if (this.treat.parent !== e) e.add(this.treat); this.treat.position.set(0, -0.3, 0.06); this.treat.rotation.set(Math.PI / 2 - 0.3, 0, 0); this.treat.scale.setScalar(0.55 + 0.45 * Math.ceil(this.treatT / 6) / 4); this.treat.visible = !this.ride && !this.k.player.holding; } }
    if (this.night > 0.5 && show && Math.random() < dt / 7) this.k.sp.firework(V(PLAZA.x + (Math.random() - 0.5) * 90, 38 + Math.random() * 14, PLAZA.z + (Math.random() - 0.5) * 60));
  }
  private bm = new THREE.Matrix4(); private bq = new THREE.Quaternion(); private one = V(1, 1, 1);
  private stroll(dt: number, kid: THREE.Vector3, r: Riders) {
    const p = V(0, 0, 0); this.walkers.forEach((w, i) => {
      const [ax, az] = NODES[w.a], [bx, bz] = NODES[w.b], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, plaza = w.a >= 2 && w.a <= 5 && w.b >= 2 && w.b <= 5, k = plaza ? Math.sin(w.u * Math.PI) * 7 * (ux * (az - PLAZA.z) - uz * (ax - PLAZA.x) > 0 ? -1 : 1) : 0; let off = THREE.MathUtils.clamp(w.off, -4.2, 4.2) * Math.min(1, l / 30);
      p.set(ax + dx * w.u + uz * (off - k), PAVE, az + dz * w.u - ux * (off - k)); const near = Math.hypot(p.x - kid.x, p.z - kid.z); let h = Math.atan2(ux, uz), moving = true;
      if (near < 2.6) { moving = false; h = Math.atan2(kid.x - p.x, kid.z - p.z); } else if (w.wait > 0) { w.wait -= dt; moving = false; h += Math.sin(this.t * 0.7 + i) * 1.2; } else { w.u += (w.v * dt) / l; if (w.u >= 1) { const from = w.a, o = this.links[w.b]; w.a = w.b; let n = o[(Math.random() * o.length) | 0]; if (n === from && o.length > 1) n = o[(o.indexOf(n) + 1) % o.length]; w.b = n; w.u = 0; if (o.length < 3 && Math.random() < 0.5) w.wait = 2 + Math.random() * 5; } }
      const g = this.t * (5 + w.v) + i; r.stand(w.look, p.setY(PAVE + (moving ? Math.abs(Math.sin(g)) * 0.12 : near < 2.6 ? Math.abs(Math.sin(this.t * 7)) * 0.2 : 0)), h, moving ? Math.sin(g) * 0.07 : 0, moving ? Math.max(0, 0.06 - Math.abs(Math.sin(g)) * 0.12) : 0, w.size, near < 2.6);
      if (i < 14) this.balloons.setMatrixAt(i, this.bm.compose(p.set(p.x + Math.cos(h) * 0.6, p.y, p.z - Math.sin(h) * 0.6), this.bq.setFromEuler(new THREE.Euler(Math.sin(this.t + i) * 0.08, 0, Math.cos(this.t * 0.8 + i) * 0.08)), this.one));
    }); this.balloons.instanceMatrix.needsUpdate = true;
  }
  /** lights for the night: lanterns along every path, strings over the street, crystals round the mountain */
  lights(put: Glow, string: (a: THREE.Vector3, b: THREE.Vector3, sag?: number, every?: number) => void) {
    const cols = [0xffd9a0, 0xff9ecb, 0x8fd0ff, 0xa8ffcf]; let i = 0; for (const [a, b, c, d] of WAYS) { const long = c - a > d - b, L = long ? c - a : d - b; if (L < 24) continue; for (let q = 7; q < L - 3; q += 15) for (const s of [0, 1]) { const x = long ? a + q : s ? c + 0.5 : a - 0.5, z = long ? (s ? d + 0.5 : b - 0.5) : b + q; if (onWay(x, z, -0.2)) continue; if (x > -1732 && x < -1606 && z < -285 && z > -302) continue; put('post', x, PAVE, z, cols[i++ % 4], 1); } }
    for (let x = -1612; x > -1732; x -= 15) string(V(x, 5.6, -300), V(x, 4.4, -280), 0.9, 1.2); for (let q = 0; q < 12; q++) { const a = (q / 12) * TAU; string(V(PLAZA.x + Math.sin(a) * 9.7, 6.6, PLAZA.z + Math.cos(a) * 9.7), V(PLAZA.x + Math.sin(a) * 27, 5, PLAZA.z + Math.cos(a) * 27), 1.1, 1.5); put('post', PLAZA.x + Math.sin(a + 0.26) * 27.4, PAVE, PLAZA.z + Math.cos(a + 0.26) * 27.4, cols[q % 4], 1); }
    for (let q = 0; q < 34; q++) { const a = q * 2.4, r = 40 + hash(q, 11) * 20, x = PEAK.x + Math.sin(a) * r, z = PEAK.z + Math.cos(a) * r; if (this.tracks.miner.track.P.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 40)) continue; put(q % 3 ? 'crystal' : 'shroom', x, peakAt(x, z) - 0.1, z, [0x5ce1e6, 0xff6bd6, 0x7bff9c, 0xb388ff][q % 4], 1.6 + hash(q, 12)); }
  }
}
