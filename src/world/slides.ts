// Slides from building to building: they start on the slide deck and on the very top of the PLAY STORE
// (world/playstore) and hang in the air from hundreds of balloons. ROUTES is the plan, `Track` one slide
// (one point a metre), `Slides` carries the child down by sums: lean to swing up the sides and catch the
// stars, hold the jump button to go faster, rainbow rings push. What holds the child is the beach's `S.hold`.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { noClimb, thin } from '../engine/thin';
import type { Usable } from './interiors';
import type { Hold } from './beach/house';
import type { Player } from '../actors/player';
import type { FollowCam } from '../engine/camera';
import type { Sparkles } from '../fx/sparkles';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from '../learn/engine';
import { say, monsterVoice } from '../audio/voice';
import { sfx, hum } from '../audio/sfx';
import { PLAY } from './v2/city.js';
import { Kit, signTex } from './kit';
import { bulbs, shine } from './park/ride';

type World = InstanceType<R['World']>;
export interface SlideTools {
  sp: Sparkles; player: Player; cam: FollowCam; ui: LearnUi; learner(): Learner | null; pay(n: number): void;
  S: { hold: Hold | null }; startle(at: THREE.Vector3, r: number): void; nightMats: [THREE.Material, number][];
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, PI = Math.PI;
export const RAINBOW = [0xff5d73, 0xff9f43, 0xffd84d, 0x5fd38a, 0x45b8f2, 0x9a7bff];
const KID = monsterVoice(71, 0.5), RI = 1.05, R0 = 0.72;

/** the floors of the tower: the open deck in the middle, and the roof */
export const DECK = 57.6, TOP = 200.1, DECK_H = 7.4;
/** roofs the slides use: middle, half size, height of the building (the walking floor is 1.16 higher) */
const ROOF_A = { x: -58.1, z: -102.1, w: 6.9, d: 6.9, y: 51.26 }, ROOF_H = { x: 22.5, z: -110, w: 14.3, d: 14.3, y: 33.76 };
export type End = 'pit' | 'cushion' | 'pool';
export interface Route { id: string; name: string; verb: string; /** where the child stands to start */ from: [number, number, number]; pts: [number, number, number][]; /** where it lets the child go */ to: [number, number, number]; end: End; color: number; fast: number; title: string }

/** once round the tower: `a` in quarter turns from the south side, going west */
function lap(a: number, half: number): [number, number] { const t = PI / 2 + a * PI / 2, c = Math.cos(t), s = Math.sin(t), r = half / Math.pow(Math.abs(c) ** 7 + Math.abs(s) ** 7, 1 / 7); return [PLAY.x + c * r, PLAY.z + s * r]; }
function mega(): [number, number, number][] {
  const p: [number, number, number][] = [], X = PLAY.x, Z = PLAY.z; p.push([X + 5.4, TOP + 1.1, Z + 9.6], [X + 5.0, TOP + 0.6, Z + 13.4]);
  // three and a half times round: a first drop, then steady, then a second drop on the last lap
  const q = 14, n = q * 8, ys: [number, number][] = [[0, TOP - 1.5], [2, 184], [6, 164], [8, 152], [11, 131], [14, 119]], y = (a: number) => { let i = 0; while (i < ys.length - 2 && a > ys[i + 1][0]) i++; const f = (a - ys[i][0]) / (ys[i + 1][0] - ys[i][0]); return lerp(ys[i][1], ys[i + 1][1], f); };
  for (let i = 1; i <= n - 2; i++) { const a = i * q / n, [x, z] = lap(a, 16.2); let h = 0; for (let j = -4; j <= 4; j++) h += y(clamp(a + j * 0.09, 0, q)); p.push([x, h / 9, z]); }
  // over the roofs to the north east, a big wave on the way, and down to the plaza
  p.push([-88, 116, Z - 17], [-66, 108, -87], [-46, 109, -88], [-26, 99, -87], [-4, 90, -88], [18, 87, -87], [34, 82, -82], [42, 77, -70], [44, 71.5, -54], [44, 66, -36]);
  // round the fountain, closer and closer
  for (let i = 0; i <= 20; i++) { const u = i / 20, a = -0.42 + u * (PI * 2.5 + 0.42), r = lerp(43, 15, u ** 1.25); p.push([Math.cos(a) * r, lerp(61, 40, u), Math.sin(a) * r]); }
  // the big drop under the glass walkway, up the street and round the corner into the balls
  p.push([-9, 39.2, 12], [-19, 38, 4.5], [-28, 36, 0.8], [-37, 31.5, 0], [-47, 26, 0], [-58, 22.8, 0], [-70, 21.2, -0.6], [-80, 19.6, -3], [-86, 17.6, -9], [-88, 15, -18], [-88, 11.6, -28], [-88.6, 7.8, -38], [-90.4, 4.9, -46], [-94.4, 2.9, -51.4], [-97.6, 1.7, -52.9]);
  return p;
}
/** curls down round (x, z): from height a to b, `n` turns, starting at angle `t0` */
const curl = (x: number, z: number, r: number, a: number, b: number, t0: number, n: number, dir = 1): [number, number, number][] => Array.from({ length: Math.round(n * 9) + 1 }, (_, i) => { const u = i / Math.round(n * 9), t = t0 + dir * u * n * PI * 2; return [x + Math.cos(t) * r, lerp(a, b, u), z + Math.sin(t) * r]; });
export const ROUTES: Route[] = [
  { id: 'mega', name: 'MEGA SLIDE', title: 'The mega slide', verb: 'Slide down the MEGA SLIDE', from: [PLAY.x + 5.4, TOP, PLAY.z + 8.6], pts: mega(), to: [-101.6, 0, -53.1], end: 'pit', color: 0xff5ca8, fast: 25 },
  { id: 'north', name: 'CLOUD SLIDE', title: 'The cloud slide', verb: 'Slide to the next roof', from: [-99.4, DECK, -76.6], pts: [[-98.6, DECK + 0.9, -76.8], [-95.6, DECK + 0.5, -77.8], [-90, 56.9, -80.6], [-85, 56.2, -86], [-80, 55.6, -90.4], [-73, 54.9, -91.6], [-66.4, 54, -92.6], [-61.6, 53.3, -96.4], [-59.4, 52.4, -100.2]], to: [-58.4, ROOF_A.y, -102.6], end: 'cushion', color: 0x45b8f2, fast: 15 },
  { id: 'hero', name: 'STAR SLIDE', title: 'The star slide', verb: 'Slide to the hero roof', from: [-53.6, ROOF_A.y, -98.6], pts: [[-52.8, ROOF_A.y + 0.9, -98.4], [-49.6, 51.7, -97], [-45, 50.6, -92.6], [-37, 48.6, -89], [-27, 46.2, -91.6], [-17, 44, -89.4], [-6.4, 41.6, -88.4], [0.2, 39.4, -93], [3.4, 37.4, -99.6], [8, 36.1, -104.6], [13.6, 35.2, -107]], to: [17.4, ROOF_H.y, -108.4], end: 'cushion', color: 0xffb030, fast: 18 },
  { id: 'plaza', name: 'RAINBOW SLIDE', title: 'The rainbow slide', verb: 'Slide to the main square', from: [26.6, ROOF_H.y, -98.4], pts: [[26.7, ROOF_H.y + 0.9, -97.6], [26.7, 34.3, -94], [28.4, 33.6, -86], [22, 32.8, -76], [16.8, 31.9, -66], [21, 31, -56], [28.4, 30.1, -48], [30.6, 29.2, -40.6], [30.4, 28.2, -35.4]], to: [30.2, 26.76, -31.4], end: 'cushion', color: 0x5fd38a, fast: 17 },
  { id: 'bones', name: 'CURLY SLIDE', title: 'The curly slide', verb: 'Slide to the dinosaur roof', from: [-99.4, DECK, -61.4], pts: [[-98.6, DECK + 0.9, -61], [-95.8, DECK + 0.4, -59], [-91.6, 57, -54.4], ...curl(-89.4, -43.4, 6.2, 55.6, 37.6, -1.1, 2.04), [-81.6, 36.5, -40.6], [-77.6, 35.7, -36.2], [-75.4, 35.1, -32.6]], to: [-73.8, 33.76, -29.9], end: 'cushion', color: 0x9a7bff, fast: 17 },
  { id: 'pool', name: 'SPLASH SLIDE', title: 'The splash slide', verb: 'Slide all the way to my pool', from: [-120.6, DECK, -61.4], pts: [[-121.4, DECK + 0.9, -61], [-124.6, DECK + 0.4, -59.4], [-129.6, 56.8, -53], [-132, 55.6, -44], [-131, 53.6, -30], [-133, 51.4, -16], [-131, 49, -2], [-133, 46.8, 12], [-131.6, 44.6, 26], [-127.4, 42.8, 37], [-118, 41, 43], [-106, 39.2, 44.6], [-94, 37.4, 43.4], [-82, 35.8, 44.4], [-72.6, 34.6, 45.6], [-67.6, 33.6, 50], [-66, 32.5, 55.4]], to: [-65.8, 30.9, 60.6], end: 'pool', color: 0x2ec4b6, fast: 20 },
];

interface Star { s: number; a: number; got: boolean }
export class Track {
  readonly P: THREE.Vector3[] = []; readonly T: THREE.Vector3[] = []; readonly S: THREE.Vector3[] = []; readonly U: THREE.Vector3[] = []; readonly L: number; readonly stars: Star[] = []; /** rainbow rings that push */ readonly rings: number[] = [];
  constructor(readonly r: Route) {
    const c = new THREE.CatmullRomCurve3(r.pts.map((p) => V(...p)), false, 'centripetal'); c.arcLengthDivisions = 4000; const L = this.L = Math.round(c.getLength());
    for (let i = 0; i <= L; i++) { this.P.push(c.getPointAt(i / L)); this.T.push(c.getTangentAt(i / L).normalize()); }
    for (let i = 0; i <= L; i++) { const T = this.T[i], S = V().crossVectors(UP, T).normalize().applyAxisAngle(T, clamp(this.turn(i) * 2.4, -0.5, 0.5)); this.S.push(S); this.U.push(V().crossVectors(T, S)); }
    // stars in rows of four, a new side each time
    for (let s = 26, n = 0; s < L - 30; s += L > 400 ? 34 : 24, n++) { const a = [0.75, -0.75, 0, 0.75, 0, -0.75][n % 6]; for (let j = 0; j < 4; j++) this.stars.push({ s: s + j * 3, a, got: false }); }
    for (let s = L > 400 ? 60 : 40; s < L - 40; s += L > 400 ? 118 : 60) this.rings.push(s);
  }
  turn(i: number) { const n = this.T.length - 1, a = this.T[clamp(i - 4, 0, n)] , b = this.T[clamp(i + 4, 0, n)]; return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 8; }
}

export class Slides {
  readonly group = new THREE.Group(); readonly near = new THREE.Group(); readonly usables: Usable[] = []; readonly tracks = ROUTES.map((r) => new Track(r));
  /** the slide the child is on */ on: Track | null = null; s = 0; v = 0; a = 0; got = 0;
  readonly box = new THREE.Box3(V(-140, 0, -130), V(60, 240, 80)); readonly pit = V(-101.6, 0, -53.1);
  private av = 0; private t = 0; private said = 0; private push = 0; private readonly q = new THREE.Quaternion(); private readonly eye = new THREE.Quaternion(); private readonly seat = V();
  private body: InstanceType<R['RigidBody']>; private stars: THREE.InstancedMesh; private balls!: THREE.InstancedMesh; private cushions: { p: THREE.Vector3; m: THREE.Mesh; t: number }[] = []; private m = new THREE.Matrix4();
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: SlideTools) {
    scene.add(this.group); this.group.add(this.near); this.group.name = 'slides'; this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const k1 = new Kit(), glass = new Kit(), bd = new Kit(true);
    for (const t of this.tracks) this.draw(t);
    this.roofs(k1, glass, bd); this.ballPit(k1);
    for (const t of this.tracks) this.start(t, k1, bd);
    shine(k1.mesh(this.near, { roughness: 0.55 }), 0.3); const b = bd.mesh(this.near); b.material = bulbs.m; b.castShadow = false;
    this.near.add(new THREE.Mesh(glass.geo(), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })));
    // the stars of the slide the child is on
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.17 : 0.38; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    this.stars = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }).translate(0, 0, -0.05), new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffa200, emissiveIntensity: 0.75, roughness: 0.3 }), 40); this.stars.count = 0; this.stars.frustumCulled = false; this.group.add(this.stars);
    for (let i = 0; i < this.body.numColliders(); i++) noClimb.add(this.body.collider(i).handle); this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  private box3(x: number, y: number, z: number, hx: number, hy: number, hz: number, see = false) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), this.body); if (see) thin.add(c.handle); }

  // ---------- how a slide looks ----------
  private draw(t: Track) {
    const K = 8, ring: [number, number][] = [], c = new THREE.Color(), white = new THREE.Color(0xffffff), STEP = 60; for (let j = 0; j <= K; j++) { const g = PI * (1 + j / K); ring.push([Math.cos(g) * RI, Math.sin(g) * RI + 0.1]); } for (let j = K; j >= 0; j -= 2) { const g = PI * (1 + j / K); ring.push([Math.cos(g) * (RI + 0.13), Math.sin(g) * (RI + 0.13) + 0.1]); } const M = ring.length;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide }); mat.userData.water = true; /* no snow on them: the colours stay */ shine({ material: mat } as unknown as THREE.Object3D, 0.6);
    for (let from = 0; from < t.L; from += STEP) { // in pieces, so what is behind the camera is left out
      const to = Math.min(t.L, from + STEP), pos: number[] = [], col: number[] = [], idx: number[] = [], rows: number[] = []; for (let i = from; i < to; i += Math.abs(t.turn(i)) > 0.05 ? 1 : 2) rows.push(i); rows.push(to);
      for (const i of rows) { const p = t.P[i], S = t.S[i], U = t.U[i]; ring.forEach(([x, y], j) => { pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y + RI, p.z + S.z * x + U.z * y); c.set(j > K ? t.r.color : j < 2 || j > K - 2 ? t.r.color : RAINBOW[(Math.floor(i / 10)) % 6]); if (j <= K && Math.floor(i / 5) % 2) c.lerp(white, 0.3); col.push(c.r, c.g, c.b); }); }
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; this.group.add(m);
    }
    // the balloons that carry it, in pairs, on strings from the rim; and the rings that push
    const at: THREE.Matrix4[] = [], cols: number[] = []; let n = 0; for (let i = 9; i < t.L - 7; i += 11, n++) { const p = t.P[i], S = t.S[i], h = Math.hypot(S.x, S.z), x = S.x / h, z = S.z / h; for (const s of [-1, 1]) { const o = 2.5 + ((n * 7 + s) % 3) * 0.5; if (!this.free(p.x + x * s * o, p.z + z * s * o, p.y)) continue; const a = V(p.x + S.x * s * RI, p.y + RI + S.y * s * RI, p.z + S.z * s * RI), b = V(p.x + x * s * o, p.y + 4.4 + (n % 3) * 0.7, p.z + z * s * o), d = b.clone().sub(a), l = d.length(), k = 0.85 + (n % 4) * 0.12; at.push(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(k, l, k))); cols.push(RAINBOW[(n + (s > 0 ? 3 : 0)) % 6]); } }
    const bal = this.balloon(); for (let from = 0; from < at.length; from += 24) { const part = at.slice(from, from + 24), im = new THREE.InstancedMesh(bal.g, bal.m, part.length); part.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.set(cols[from + i])); }); im.computeBoundingSphere(); im.castShadow = false; this.group.add(im); }
    const k = new Kit(true); for (const i of t.rings) { const p = t.P[i]; k.at.makeBasis(t.S[i], t.U[i], t.T[i]).setPosition(p.x, p.y + RI, p.z); for (let j = 0; j < 18; j++) { const a = (j / 18) * PI * 2; k.add(new THREE.BoxGeometry(0.5, 0.22, 0.22), RAINBOW[j % 6], Math.cos(a) * 1.75, Math.sin(a) * 1.75 + 0.55, 0, { rz: a + PI / 2 }); } }
    if (!k.empty) { const m = k.mesh(this.group); m.material = bulbs.m; m.castShadow = false; }
  }
  private bal: { g: THREE.BufferGeometry; m: THREE.Material } | null = null;
  /** one balloon on its string: the string is one metre long and gets stretched, the balloon at its end stays round (the shader takes the stretch out again) */
  private balloon() {
    if (this.bal) return this.bal; const k = new Kit(); k.add(new THREE.SphereGeometry(1, 12, 8), 0xffffff, 0, 1, 0).add(new THREE.CylinderGeometry(0.025, 0.025, 1, 4, 1, true), 0xffffff, 0, 0.5, 0); const g = k.geo(), n = g.attributes.position.count, up = new Float32Array(n), p = g.attributes.position, split = n - 24; for (let i = 0; i < n; i++) if (i < split) { up[i] = 1; p.setY(i, (p.getY(i) - 1) * 1.15); } g.setAttribute('aBall', new THREE.BufferAttribute(up, 1)); g.deleteAttribute('color');
    const m = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.05 }); shine({ material: m } as unknown as THREE.Object3D, 0.5); const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.vertexShader = 'attribute float aBall;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (aBall > 0.5) { float bl = length(instanceMatrix[1].xyz), bw = length(instanceMatrix[0].xyz); transformed.y = 1.0 + transformed.y * bw / bl; }'); }; m.customProgramCacheKey = () => 'slide-balloon';
    return (this.bal = { g, m });
  }
  /** no balloon inside the tower or in the middle of its own deck */
  private free(x: number, z: number, y: number) { const d = Math.max(Math.abs(x - PLAY.x), Math.abs(z - PLAY.z)); return d > 14.6 && !(y < 9); }

  // ---------- where they start and end ----------
  private rail(k: Kit, glass: Kit, ax: number, az: number, bx: number, bz: number, y: number, c: number) {
    const l = Math.hypot(bx - ax, bz - az), h = Math.atan2(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2.2)), mx = (ax + bx) / 2, mz = (az + bz) / 2; if (l < 0.3) return; k.origin(mx, y, mz, h).box(0.14, 0.12, l + 0.1, c, 0, 1.14, 0); glass.origin(mx, y, mz, h).box(0.04, 0.92, l, 0xffffff, 0, 0.6, 0); for (let i = 0; i <= n; i++) k.box(0.1, 1.14, 0.1, 0xf4f0ff, 0, 0.57, (i / n - 0.5) * l); k.origin(0, 0, 0); glass.origin(0, 0, 0);
    this.box3(mx, y + 0.8, mz, Math.abs(bx - ax) / 2 + 0.07, 0.8, Math.abs(bz - az) / 2 + 0.07, true);
  }
  /** a railing round a square floor, with gaps [side, middle, half width] */
  fence(k: Kit, glass: Kit, x0: number, z0: number, x1: number, z1: number, y: number, c: number, gaps: ['n' | 's' | 'e' | 'w', number, number][]) {
    for (const [side, a, b] of [['n', x0, x1], ['s', x0, x1], ['w', z0, z1], ['e', z0, z1]] as const) { let at = a; const put = (u: number, v: number) => { if (side === 'n' || side === 's') this.rail(k, glass, u, side === 'n' ? z0 : z1, v, side === 'n' ? z0 : z1, y, c); else this.rail(k, glass, side === 'w' ? x0 : x1, u, side === 'w' ? x0 : x1, v, y, c); }; for (const [, m, h] of gaps.filter((g) => g[0] === side).sort((p, q) => p[1] - q[1])) { put(at, m - h); at = m + h; } put(at, b); }
  }
  tiles(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, cs: number[], step = 2.4) { const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), w = (x1 - x0) / nx, d = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box(w - 0.05, 0.05, d - 0.05, cs[(i + j * 2) % cs.length], x0 + (i + 0.5) * w, y, z0 + (j + 0.5) * d); }
  private roofs(k: Kit, glass: Kit, bd: Kit) {
    const X = PLAY.x, Z = PLAY.z, e = 12.2, top: [number, number][] = []; void top;
    for (const [y, c, gaps] of [[DECK, 0xffd84d, [['e', -76.7, 1.3], ['e', -61.3, 1.3], ['w', -61.3, 1.3]]], [TOP, 0xff5d73, [['s', X + 5.4, 1.4]]]] as [number, number, ['n' | 's' | 'e' | 'w', number, number][]][]) { this.tiles(k, X - e, Z - e, X + e, Z + e, y - 0.02, y === DECK ? [0xfff1c9, 0xffe29a, 0xffcf6e] : [0xffc2d6, 0xffe3ec, 0xc9e8ff, 0xe6f4ff], 2.44); this.fence(k, glass, X - e, Z - e, X + e, Z + e, y, c, gaps); for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) bd.ball(0.13, RAINBOW[i % 6], X - e + i * e / 5, y + 1.35, Z + s * e).ball(0.13, RAINBOW[(i + 3) % 6], X + s * e, y + 1.35, Z - e + i * e / 5); }
    { const b = ROOF_A; this.tiles(k, b.x - b.w + 0.4, b.z - b.d + 0.4, b.x + b.w - 0.4, b.z + b.d - 0.4, b.y, [0xbfe6ff, 0xe4f5ff]); this.fence(k, glass, b.x - b.w + 0.4, b.z - b.d + 0.4, b.x + b.w - 0.4, b.z + b.d - 0.4, b.y, 0x45b8f2, [['e', -98.5, 1.3]]); }
    { const b = ROOF_H; this.tiles(k, b.x - b.w + 0.6, b.z - b.d + 0.6, b.x + b.w - 0.6, b.z + b.d - 0.6, b.y, [0xffd2a0, 0xffe6c4, 0xffc27a]); this.fence(k, glass, b.x - b.w + 0.6, b.z - b.d + 0.6, b.x + b.w - 0.6, b.z + b.d - 0.6, b.y, 0xffb030, [['s', 26.7, 1.3]]); }
    for (const t of this.tracks) if (t.r.end === 'cushion') { const p = V(...t.r.to), g = new Kit(); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; g.ball(0.75, i % 2 ? 0xffffff : t.r.color, Math.cos(a) * 1.55, 0.36, Math.sin(a) * 1.55, { sy: 0.75 }); } g.cyl(1.6, 1.6, 0.6, 0xffffff, 0, 0.3, 0, {}, 18); const m = g.mesh(this.near, { roughness: 0.8 }); shine(m, 0.4); m.position.copy(p); this.cushions.push({ p, m, t: 0 }); }
  }
  private ballPit(k: Kit) {
    const P = this.pit; k.origin(P.x, 0, P.z); for (const s of [-1, 1]) k.box(0.45, 0.7, 5.5, s < 0 ? 0xff5ca8 : 0x5fd38a, s * 2.6, 0.35, 0).box(5.65, 0.7, 0.45, s > 0 ? 0xffd84d : 0x45b8f2, 0, 0.35, s * 2.6); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ball(0.45, 0x9a7bff, a * 2.6, 0.75, b * 2.6); k.box(5.2, 0.1, 5.2, 0x5b3fd0, 0, 0.06, 0).origin(0, 0, 0);
    const n = 560, c = new THREE.Color(), im = this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.35 }), n); for (let i = 0; i < n; i++) { im.setMatrixAt(i, this.m.makeTranslation(P.x + ((i * 0.6180339) % 1 - 0.5) * 4.8, 0.22 + (i % 3) * 0.13 + Math.sin(i * 1.7) * 0.05, P.z + ((i * 0.7548777) % 1 - 0.5) * 4.8)); im.setColorAt(i, c.set(RAINBOW[(i + Math.floor(i / 3)) % 6])); } im.receiveShadow = true; im.computeBoundingSphere(); this.near.add(im);
  }
  /** a gate of candy canes with the slide's name over it */
  private start(t: Track, k: Kit, bd: Kit) {
    const p = V(...t.r.from), a = t.P[0], h = Math.atan2(t.T[3].x, t.T[3].z), big = t.r.id === 'mega', w = big ? 1.9 : 1.45, y = big ? 3.9 : 3.1; k.origin(a.x, p.y, a.z, h); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) k.cyl(0.17, 0.17, y / 8, i % 2 ? 0xffffff : t.r.color, s * w, (i + 0.5) * y / 8, 0, {}, 9); k.box(w * 2 + 0.7, big ? 1.1 : 0.8, 0.2, t.r.color, 0, y + 0.35, 0).box(1.9, 0.9, 1.5, t.r.color, 0, 0.38, -0.1, { rx: 0.1 }).box(1.4, 0.4, 0.8, 0xffffff, 0, 0.2, -1.1); bd.origin(a.x, p.y, a.z, h); for (let i = 0; i <= 12; i++) bd.ball(0.11, RAINBOW[i % 6], (i / 6 - 1) * (w + 0.3), y + (big ? 1.0 : 0.85), 0); k.origin(0, 0, 0); bd.origin(0, 0, 0);
    const tex = signTex(t.r.name, '#' + new THREE.Color(t.r.color).getHexString(), '#ffffff', 768, big ? 200 : 160), m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.5 }); this.k.nightMats.push([m, 1.1]); const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 + 0.6, big ? 1.0 : 0.72), m); f.position.set(a.x - Math.sin(h) * 0.12, p.y + y + 0.35, a.z - Math.cos(h) * 0.12); f.rotation.y = h + PI; this.near.add(f);
    this.usables.push({ p: V(p.x, p.y + 2.5, p.z), reach: 2.3, name: t.r.title, verb: () => (this.on ? '' : t.r.verb), use: () => this.go(t) });
  }

  // ---------- the ride ----------
  /** start down a slide (tests: `game.slides.go(game.slides.tracks[0])`) */
  go(t: Track) {
    if (this.on || this.k.S.hold) return; const P = this.k.player; this.on = t; this.s = 0.4; this.v = 3; this.a = this.av = this.got = this.said = this.push = 0; for (const q of t.stars) q.got = false; P.setSolid(false); this.sit(); say(t.r.id === 'mega' ? 'Three! Two! One! MEGA SLIIIIDE!' : 'Three, two, one, wheeeee!', KID);
    const hold: Hold = this.k.S.hold = { verb: '', how: 'slide', step: (dt, x, _y, push) => this.step(t, dt, x, push), off: () => { if (this.on) this.land(t, false); }, view: () => ({ p: this.seat, h: 0, v: this.v, far: 6, q: this.eye, fast: clamp((this.v - 8) / 20, 0, 1) }) }; void hold;
  }
  private step(t: Track, dt: number, x: number, push: boolean) {
    this.t += dt; const n = t.P.length - 1, i = Math.min(n - 1, Math.floor(this.s)), T = t.T[i], P = this.k.player, turn = t.turn(i), was = this.s;
    this.push = Math.max(0, this.push - dt); this.v += (-T.y * 9.81 * 1.3 - 0.0042 * this.v * this.v - 0.15 + (push ? 2.6 : 0) + (this.push ? 9 : 0)) * dt; this.v = clamp(this.v, 6, t.r.fast + (push ? 3 : 0) + (this.push ? 5 : 0)); if (n - this.s < 16) this.v = Math.max(9, this.v - 16 * dt); this.s += this.v * dt;
    this.av += (-Math.sin(this.a) * 9.81 * 1.3 + this.v * this.v * turn * 0.3 + x * 15 - this.av * 2.1) * dt; this.a = clamp(this.a + this.av * dt, -1.35, 1.35); if (Math.abs(this.a) >= 1.35) this.av *= -0.2;
    P.act = { emo: 'laugh', cheer: Math.sin(this.t * 2.2) > 0 ? 1 : 0.3 };
    for (const r of t.rings) if (was < r && this.s >= r) { this.push = 0.7; sfx('swish'); this.k.sp.burst(this.seat, 26, RAINBOW, 5, 0.13, -2); }
    for (const q of t.stars) if (!q.got && was < q.s && this.s >= q.s && Math.abs(q.a - this.a) < 0.5) { q.got = true; this.got++; sfx('coin', { vol: 0.5, rate: 1 + (this.got % 8) * 0.06 }); this.k.sp.burst(this.seat, 8, [0xffd23f, 0xffffff], 2.5, 0.1, -1); }
    hum('hose', clamp(this.v / 18, 0, 1) * 0.7, 0.8 + this.v / 50);
    const lines = t.L > 400 ? ['Wheeeeeee! I can see the whole city!', 'Woooaaah! Down we go!', 'Faster! Faster! Ha ha ha!', 'Look, the fountain! Hello down there!', 'Hold on to your hat!'] : ['Wheeeeeee!']; if (this.said < lines.length && this.s > n * (0.14 + this.said * 0.19)) say(lines[this.said++], KID);
    if (this.s >= n - 0.5) { this.land(t, true); return false; }
    this.sit(); return true;
  }
  private sit() {
    const t = this.on!, i = Math.min(t.P.length - 2, Math.floor(this.s)), f = this.s - i, p = t.P[i].clone().lerp(t.P[i + 1], f), T = t.T[i].clone().lerp(t.T[i + 1], f).normalize(), S = t.S[i].clone().lerp(t.S[i + 1], f).normalize(), U = V().crossVectors(T, S).normalize();
    // swinging up the sides of the channel
    const s = Math.sin(this.a), c = Math.cos(this.a), at = p.addScaledVector(UP, 1.1).addScaledVector(S, -s * R0).addScaledVector(U, -c * R0 + 0.05), u2 = U.clone().multiplyScalar(c).addScaledVector(S, s).normalize(), s2 = V().crossVectors(u2, T).normalize(); this.q.setFromRotationMatrix(this.m.makeBasis(s2, V().crossVectors(T, s2), T));
    { const g = this.a * 0.3 - Math.asin(clamp(S.y, -1, 1)) * 0.6, S0 = V().crossVectors(UP, T).normalize(), U0 = V().crossVectors(T, S0).applyAxisAngle(T, g); this.eye.setFromRotationMatrix(this.m.makeBasis(V().crossVectors(U0, T).normalize(), U0, T)); }
    this.seat.copy(at).addScaledVector(u2, 0.55); this.k.player.seat = { x: this.seat.x, y: this.seat.y, z: this.seat.z, facing: Math.atan2(T.x, T.z), legsOut: true }; this.k.player.orient = this.q;
  }
  /** at the bottom: into the balls, onto the cushion or into the pool. Stopped early, the child is there too, without the prize. */
  private land(t: Track, whole: boolean) {
    const P = this.k.player, p = V(...t.r.to), T = t.T[t.L], h = Math.atan2(T.x, T.z); this.on = null; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); P.teleport(p.x, p.y + 0.9, p.z, h); P.vel.set(T.x * 2, 6, T.z * 2); P.grounded = false; P.home.copy(p).setY(p.y + 1);
    if (t.r.end === 'pool') { sfx('splash3', { at: p }); this.k.sp.burst(p.clone().setY(p.y + 0.6), 90, [0xbfe9ff, 0xffffff, 0x7fd0f5], 7, 0.2, -10); } else if (t.r.end === 'pit') { sfx('thump', { at: p }); this.k.sp.burst(p.clone().setY(0.8), 130, RAINBOW, 8, 0.24, -9); this.k.startle(p, 14); } else { sfx('boing', { at: p }); this.k.sp.burst(p.clone().setY(p.y + 0.6), 40, [0xffffff, t.r.color], 5, 0.18, -4); const c = this.cushions.find((q) => q.p.distanceTo(p) < 0.1); if (c) c.t = 1; } this.k.cam.kick(0.12, 0.4);
    if (!whole) return; const l = this.k.learner(), n = this.got, all = t.stars.length, coins = Math.floor(n / 10) + (t.r.id === 'mega' ? 2 : 0); if (!l) return;
    const id = `slide-${t.r.id}`, old = l.p.scores?.[id] ?? 0, first = !l.p.found?.includes(`slide:${t.r.id}`); if (first) (l.p.found ??= []).push(`slide:${t.r.id}`); if (n > old) (l.p.scores ??= {})[id] = n; if (first || n > old) l.save(); if (coins) this.k.pay(coins);
    if (all) this.k.ui.toast(`⭐ ${n} of ${all} stars!${coins ? ` 🪙 +${coins}` : ''}${old && n > old ? ' Your best ever!' : ''}`, 3.6); say(n >= all * 0.8 ? 'Yes! So many stars! Again!' : t.r.end === 'pool' ? 'Splaaash! Again! Again!' : t.r.end === 'pit' ? 'Sploosh! Again! Again!' : 'Boing! Where does the next one go?', KID);
  }
  /** the child is gone from here by other means (another child picked, a hop) */ stop() { if (!this.on) return; this.on = null; const P = this.k.player; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); this.k.S.hold = null; }

  update(dt: number) {
    const o = this.stars, t = this.on; let n = 0; if (t) { const w = performance.now() / 1000; for (const q of t.stars) { if (q.got || q.s < this.s - 1 || q.s > this.s + 95 || n >= 40) continue; const i = Math.min(t.L, q.s), p = t.P[i], r = 0.35, S = t.S[i], U = t.U[i], x = p.x - S.x * Math.sin(q.a) * r, y = p.y + 1.1 - S.y * Math.sin(q.a) * r - U.y * Math.cos(q.a) * r, z = p.z - S.z * Math.sin(q.a) * r; o.setMatrixAt(n++, this.m.makeRotationY(w * 2.6 + q.s).setPosition(x, y + 0.2, z)); } o.instanceMatrix.needsUpdate = true; } o.count = n; o.visible = n > 0;
    for (const c of this.cushions) { c.t = Math.max(0, c.t - dt * 1.2); const k = Math.sin(c.t * 14) * c.t * 0.25; c.m.scale.set(1 + k, 1 - k, 1 + k); }
  }
  /** what the button does here */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.on) return null; let b: { u: Usable; d: number } | null = null; for (const u of this.usables) { if (u.p.y - p.y > 3.6 || p.y > u.p.y) continue; const d = Math.hypot(u.p.x - p.x, u.p.z - p.z); if (d < u.reach && (!b || d < b.d) && u.verb()) b = { u, d }; } return b;
  }
  /** for the night */
  lights(put: (kind: 'stud' | 'bulb', x: number, y: number, z: number, c: number, s?: number) => void) { for (const t of this.tracks) for (let i = 6; i < t.L; i += 16) { const p = t.P[i], S = t.S[i]; for (const s of [-1, 1]) put('stud', p.x + S.x * s * (RI + 0.1), p.y + RI + 0.1 + S.y * s * RI, p.z + S.z * s * (RI + 0.1), RAINBOW[(i >> 4) % 6], 1.1); } }
}
