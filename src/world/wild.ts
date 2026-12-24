// The wild lands: the terrain, a jungle of giant trees, big leaves, ferns and flowers,
// pine forests and rocks on the mountains, bouncy mushrooms, made-up monster animals to
// pet and ride (and a big bird to fly), and plant monsters with surprises.
import * as THREE from 'three';
import { thin } from '../engine/thin';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { R } from '../engine/physics';
import type { Sparkles } from '../fx/sparkles';
import type { Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { T as T0 } from './v2/tex.js';
const T = T0 as any;
import { WILD, heightAt, slopeAt, routeDist, mountainness, terrainMesh, MOUNTAIN_STATION, JUNGLE_STATION, trailNear, before, onRun } from './terrain';

type World = InstanceType<R['World']>;
const std = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

// a little seeded random, so the wild is the same every time
let seed = 1234567;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd();
const pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0];

export type Kind = 'fluffalo' | 'hopperoo' | 'snailcorn' | 'swoopbeak';
export const KIND_NAME: Record<Kind, string> = { fluffalo: 'Fluffalo', hopperoo: 'Hopperoo', snailcorn: 'Snailcorn', swoopbeak: 'Swoopbeak' };
const LINES: Record<Kind, string[]> = {
  fluffalo: ['Mooo-fluff!', 'Hee hee, that tickles!', 'Fluffy hugs for you!', 'I like you! Want a ride?'],
  hopperoo: ['Boing boing!', 'Hop hop hooray!', 'Again! Again!', 'Wanna bounce with me?'],
  snailcorn: ['Sloooow and sparkly!', 'Mmm, thank you!', 'My horn is magic!', 'Rainbow slime, yay!'],
  swoopbeak: ['Squawk! Hello friend!', 'Want to fly? Climb on!', 'Ka-kaw! The sky is calling!'],
};

export interface Critter {
  kind: Kind; name: string; g: THREE.Group; body: THREE.Group; head: THREE.Object3D;
  legs: THREE.Object3D[]; wings: THREE.Object3D[]; tail: THREE.Object3D | null;
  home: THREE.Vector3; pos: THREE.Vector3; facing: number; target: THREE.Vector3 | null; idleT: number;
  speed: number; phase: number; happyT: number; likeT: number; seed: number; size: number;
  /** saddle height above the ground; how fast and high it goes when ridden */
  saddle: number; rideSpeed: number; rideJump: number; rideable: boolean; flyer: boolean;
  ridden: boolean; flying: boolean; flap: number; bank: number; moveSpeed: number;
  /** an animal from somewhere else that moves its own body (dinosaurs, the horses) */
  own?: (dt: number, airborne: boolean) => void;
}
type PlantKind = 'snapper' | 'peekaboo' | 'candy' | 'shroomy';
interface PlantMon { kind: PlantKind; g: THREE.Group; parts: Record<string, THREE.Object3D>; pos: THREE.Vector3; t: number; act: number; cool: number; seed: number; home: THREE.Vector3; facing: number }

// ---------- shapes ----------
function eyePair(parent: THREE.Object3D, y: number, z: number, r: number, gap: number, white = 0xffffff) {
  const wm = std(white, { roughness: 0.25 }), pm = std(0x1b1b2f, { roughness: 0.2 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), wm); e.position.set(s * gap, y, z); parent.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 12, 10), pm); p.position.set(s * gap, y + r * 0.1, z + r * 0.62); parent.add(p);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 })); sh.position.set(s * gap + r * 0.2, y + r * 0.35, z + r * 0.85); parent.add(sh);
  }
}
const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, parent?: THREE.Object3D) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent?.add(o); return o;
};
const pivot = (parent: THREE.Object3D, x: number, y: number, z: number) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };

function makeCritter(kind: Kind, i: number): Critter {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs: THREE.Object3D[] = [], wings: THREE.Object3D[] = [];
  let head: THREE.Object3D = body, tail: THREE.Object3D | null = null, saddle = 1.5, rideSpeed = 9, rideJump = 9, size = 1;
  if (kind === 'fluffalo') {
    const fur = std(pick([0xc9a7ff, 0xffb88a, 0x9fe6c8, 0xfff1a8, 0xff9ec4]), { roughness: 1, map: T.fur ?? null });
    const dark = std(0x5a4a6a);
    ball(1, fur, 0, 1.55, 0, 1.35, 1.05, 1.75, body);
    const h = pivot(body, 0, 1.95, 1.6); head = h;
    ball(0.78, fur, 0, 0, 0, 1, 0.95, 0.95, h);
    ball(0.45, std(0xffe2d0), 0, -0.25, 0.55, 1.1, 0.8, 0.7, h);
    for (const s of [-1, 1]) { ball(0.06, dark, s * 0.15, -0.2, 0.86, 1, 1, 1, h); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 12), std(0xfff6e0, { roughness: 0.35 })); horn.position.set(s * 0.65, 0.45, 0); horn.rotation.z = -s * 0.9; h.add(horn); }
    eyePair(h, 0.2, 0.62, 0.17, 0.3);
    for (const [x, z] of [[-0.75, 1.0], [0.75, 1.0], [-0.75, -1.0], [0.75, -1.0]]) { const l = pivot(body, x, 1.0, z); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 1.0, 12), fur); leg.position.y = -0.5; leg.castShadow = true; l.add(leg); ball(0.24, dark, 0, -1.0, 0.05, 1, 0.5, 1.2, l); legs.push(l); }
    tail = pivot(body, 0, 1.8, -1.7); ball(0.3, fur, 0, 0, -0.2, 1, 1, 1, tail);
    saddle = 2.45; rideSpeed = 10; rideJump = 9; size = 1.6;
  } else if (kind === 'hopperoo') {
    const skin = std(pick([0x7fd8ff, 0xa3e635, 0xffc44d, 0xff8fab]), { roughness: 0.6 });
    ball(0.7, skin, 0, 1.25, 0, 1, 1.15, 0.95, body);
    ball(0.45, std(0xfff6e0), 0, 1.1, 0.42, 1, 1.2, 0.5, body);
    const h = pivot(body, 0, 2.15, 0.15); head = h;
    ball(0.5, skin, 0, 0, 0, 1, 0.95, 1, h);
    eyePair(h, 0.12, 0.38, 0.14, 0.2);
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI), std(0x3a1f3a)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.12, 0.47); h.add(mouth);
    for (const s of [-1, 1]) { const ear = pivot(h, s * 0.22, 0.35, 0); ball(0.13, skin, 0, 0.45, 0, 1, 3.6, 0.6, ear); ear.rotation.z = -s * 0.25; wings.push(ear); }
    for (const s of [-1, 1]) { const l = pivot(body, s * 0.38, 0.55, 0.05); ball(0.22, skin, 0, -0.25, 0, 1, 1.3, 1, l); ball(0.2, skin, 0, -0.5, 0.25, 1, 0.5, 2.0, l); legs.push(l); }
    // a springy tail
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 40; k++) { const a = k * 0.55; pts.push(new THREE.Vector3(Math.cos(a) * 0.15, k * 0.02, -Math.sin(a) * 0.15)); }
    tail = pivot(body, 0, 0.7, -0.6); const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 6), std(0xff5ca8)); sp.rotation.x = -1.2; tail.add(sp); ball(0.14, std(0xff5ca8), 0, 0.3, -0.75, 1, 1, 1, tail);
    saddle = 1.95; rideSpeed = 11; rideJump = 13; size = 1.0;
  } else if (kind === 'snailcorn') {
    const skin = std(pick([0xb9f3e4, 0xffd6f5, 0xe7ff9e]), { roughness: 0.4 });
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d')!;
    ['#ff7aa8', '#ffc928', '#7fd8ff', '#b388ff', '#9be15d'].forEach((col, k) => { x.fillStyle = col; x.fillRect(k * 52, 0, 52, 64); });
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace; st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(3, 1);
    ball(0.5, skin, 0, 0.35, 0.2, 1, 0.65, 2.4, body);
    const shell = ball(0.85, std(0xffffff, { map: st, roughness: 0.35 }), 0, 1.05, -0.35, 0.8, 1, 1, body); shell.rotation.z = Math.PI / 2;
    const h = pivot(body, 0, 0.75, 1.05); head = h;
    ball(0.4, skin, 0, 0, 0, 1, 1, 1, h);
    for (const s of [-1, 1]) { const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8), skin); stalk.position.set(s * 0.18, 0.5, 0.05); stalk.rotation.z = -s * 0.3; h.add(stalk); }
    eyePair(h, 0.78, 0.12, 0.12, 0.26);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.7, 14), std(0xffd23f, { metalness: 0.6, roughness: 0.25, emissive: 0xffb000, emissiveIntensity: 0.3 })); horn.position.set(0, 0.45, 0.25); horn.rotation.x = 0.5; h.add(horn);
    saddle = 1.6; rideSpeed = 4; rideJump = 6; size = 0.8;
  } else {
    const feath = std(pick([0x3d8bff, 0xff7a59, 0x12b5a6]), { roughness: 0.7 }), belly = std(0xfff1c8);
    ball(1.1, feath, 0, 2.2, 0, 1.1, 1.0, 1.6, body);
    ball(0.8, belly, 0, 1.95, 0.6, 1, 1, 1, body);
    const h = pivot(body, 0, 3.3, 1.5); head = h;
    ball(0.7, feath, 0, 0, 0, 1, 1, 1, h);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 14), std(0xffb000, { roughness: 0.4 })); beak.position.set(0, -0.1, 0.9); beak.rotation.x = Math.PI / 2; h.add(beak);
    for (let k = 0; k < 3; k++) { const cr = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.7, 8), std(0xffc928)); cr.position.set(0, 0.7, -0.1 - k * 0.18); cr.rotation.x = -0.4 - k * 0.25; h.add(cr); }
    eyePair(h, 0.2, 0.52, 0.17, 0.32);
    for (const s of [-1, 1]) {
      const w = pivot(body, s * 1.0, 2.6, 0.1);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), feath); wing.scale.set(2.2, 0.15, 0.9); wing.position.x = s * 2.0; wing.castShadow = true; w.add(wing);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), std(0xffc928)); tip.scale.set(0.8, 0.12, 0.6); tip.position.x = s * 3.8; w.add(tip);
      wings.push(w);
    }
    for (const s of [-1, 1]) { const l = pivot(body, s * 0.5, 1.3, 0.1); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 8), std(0xffb000)); leg.position.y = -0.6; l.add(leg); ball(0.2, std(0xffb000), 0, -1.25, 0.15, 1, 0.4, 1.5, l); legs.push(l); }
    tail = pivot(body, 0, 2.4, -1.6); for (let k = -2; k <= 2; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), k % 2 ? std(0xffc928) : feath); f.scale.set(0.2, 0.08, 1.0); f.position.set(k * 0.25, 0, -0.8); f.rotation.y = k * 0.25; tail.add(f); }
    saddle = 3.35; rideSpeed = 7; rideJump = 9; size = 2.0;
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return {
    kind, name: KIND_NAME[kind], g, body, head, legs, wings, tail, home: new THREE.Vector3(), pos: g.position, facing: rnd() * 6.28, target: null, idleT: rr(1, 5),
    speed: kind === 'snailcorn' ? 0.7 : kind === 'swoopbeak' ? 1.4 : 1.8, phase: rnd() * 10, happyT: 0, likeT: 0, seed: i * 13 + 5, size,
    saddle, rideSpeed, rideJump, rideable: kind !== 'snailcorn', flyer: kind === 'swoopbeak', ridden: false, flying: false, flap: 0, bank: 0, moveSpeed: 0,
  };
}

function makePlant(kind: PlantKind): PlantMon['parts'] & { root: THREE.Group } {
  const root = new THREE.Group(), parts: Record<string, THREE.Object3D> = {};
  const stem = std(0x3f9a45);
  if (kind === 'snapper') {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.7, 8), stem); s.position.y = 0.85; root.add(s);
    for (const a of [0, 2.1, 4.2]) { const lf = ball(0.4, stem, Math.cos(a) * 0.35, 0.2, Math.sin(a) * 0.35, 1.2, 0.15, 0.6, root); lf.rotation.y = -a; }
    const head = pivot(root, 0, 1.8, 0); parts.head = head;
    const red = std(pick([0xff4d6d, 0xff7a59, 0xb388ff]), { roughness: 0.5 });
    const upper = pivot(head, 0, 0, -0.1); parts.upper = upper;
    const lower = pivot(head, 0, 0, -0.1); parts.lower = lower;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), red); top.position.z = 0.1; top.scale.set(1, 0.8, 1.2); upper.add(top);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), red); bot.position.z = 0.1; bot.scale.set(1, 0.6, 1.2); lower.add(bot);
    const tm = std(0xffffff, { roughness: 0.3 });
    for (let k = 0; k < 6; k++) { const a = (k / 5 - 0.5) * 2.2; const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), tm); t1.position.set(Math.sin(a) * 0.45, -0.06, 0.1 + Math.cos(a) * 0.55); t1.rotation.x = Math.PI; upper.add(t1);
      const t2 = t1.clone(); t2.rotation.x = 0; t2.position.y = 0.06; lower.add(t2); }
    eyePair(upper, 0.42, 0.25, 0.12, 0.2);
  } else if (kind === 'peekaboo') {
    const leaf = std(0x2f8f3f, { roughness: 0.9 });
    const bush = pivot(root, 0, 0, 0); parts.bush = bush;
    for (let k = 0; k < 7; k++) { const a = k * 0.9; ball(0.7, leaf, Math.cos(a) * 0.5 * (k ? 1 : 0), 0.7 + (k % 2) * 0.25, Math.sin(a) * 0.5 * (k ? 1 : 0), 1, 0.85, 1, bush); }
    const eyes = pivot(bush, 0, 1.15, 0.85); parts.eyes = eyes; eyePair(eyes, 0, 0, 0.16, 0.22); eyes.scale.setScalar(0.01);
  } else if (kind === 'candy') {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.3, 8), stem); s.position.y = 0.65; root.add(s);
    for (const a of [0, 1.6, 3.2, 4.8]) { const lf = ball(0.5, stem, Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5, 1.3, 0.12, 0.6, root); lf.rotation.y = -a; }
    const pod = pivot(root, 0, 1.75, 0); parts.pod = pod;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d')!;
    x.fillStyle = '#ff9ecb'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 14; for (let k = -2; k < 6; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32 + 64, 128); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    ball(0.55, std(0xffffff, { map: t, roughness: 0.3 }), 0, 0, 0, 1, 1.1, 1, pod);
    eyePair(pod, 0.15, 0.45, 0.12, 0.2);
  } else {
    const cap = std(pick([0xff4d6d, 0xb388ff, 0xffc928]), { roughness: 0.5 });
    const hop = pivot(root, 0, 0, 0); parts.hop = hop;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.5, 12), std(0xfff6e0)); st.position.y = 0.25; hop.add(st);
    const cp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap); cp.position.y = 0.48; cp.scale.y = 0.8; hop.add(cp);
    for (let k = 0; k < 4; k++) ball(0.07, std(0xffffff), Math.cos(k * 1.6) * 0.25, 0.7, Math.sin(k * 1.6) * 0.25, 1, 0.5, 1, hop);
    eyePair(hop, 0.32, 0.2, 0.07, 0.09);
  }
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return Object.assign(parts, { root });
}

// ---------- flora: merged shapes drawn as instances ----------
type Inst = { x: number; y: number; z: number; s: number; ry: number; c?: number; sy?: number };
function leafGeo(len: number, wid: number, bend: number) {
  const g = new THREE.PlaneGeometry(wid, len, 2, 6); g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / len, x = p.getX(i) / (wid / 2); p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, y * 1.1 + 0.05)) * 1.0); p.setZ(i, y * y * bend * len - Math.abs(x) * 0.08 * wid); }
  g.computeVertexNormals(); return g;
}
const tilt = (g: THREE.BufferGeometry, rx: number, ry: number, y = 0) => g.rotateX(rx).rotateY(ry).translate(0, y, 0);

export class Wild {
  /** where the round treetops are (year/air.ts lets leaves fall from them) */ readonly crowns: { x: number; y: number; z: number; r: number; h: number }[] = [];
  readonly group = new THREE.Group();
  readonly critters: Critter[] = [];
  readonly plants: PlantMon[] = [];
  /** bouncy mushroom caps: centre and top height */
  private caps: { x: number; z: number; y: number; r: number }[] = [];
  private hearts: { s: THREE.Sprite; t: number; v: THREE.Vector3 }[] = [];
  private heartTex: THREE.Texture;
  private t = 0;
  private voiceCool = 0;
  /** hooks for the game: climb on and ride, or fly */
  onRide: ((c: Critter) => void) | null = null;
  onToast: ((text: string) => void) | null = null;
  /** the child is riding (or flying) this one */
  riding: Critter | null = null;

  /** the ground out there */ readonly land: THREE.Mesh;
  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sp: Sparkles) {
    scene.add(this.group);
    // the ground
    const tm = terrainMesh(T.grassBump ?? null);
    this.group.add(tm.mesh); this.land = tm.mesh;
    world.createCollider(RAPIER.ColliderDesc.trimesh(tm.verts, tm.idx)!);
    this.flora(RAPIER, world);
    this.addCritters();
    this.addPlants();
    // hearts for petting
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    x.fillStyle = '#ff5c8a'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 30, 8, -4, 32, 16); x.bezierCurveTo(56, -4, 72, 30, 32, 56); x.fill();
    this.heartTex = new THREE.CanvasTexture(c); this.heartTex.colorSpace = THREE.SRGBColorSpace;
  }

  // ---------- placing things ----------
  /** A random spot near (cx, cz) that is not too steep, not on the train line and not on a station. */
  private spot(cx: number, cz: number, r: number, maxSlope = 0.3, clearLine = 9) {
    for (let k = 0; k < 60; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (x > WILD.x1 - 6 || x < WILD.x0 + 40 || z < WILD.z0 + 40 || z > WILD.z1 - 40) continue;
      if (before.slope(x, z) > maxSlope || routeDist(x, z) < clearLine || trailNear(x, z).d < 7 || before.clearing(x, z)) continue;
      if (Math.hypot(x - MOUNTAIN_STATION.x, z - MOUNTAIN_STATION.z) < 24 || Math.hypot(x - JUNGLE_STATION.x, z - JUNGLE_STATION.z) < 24) continue;
      if (onRun(x, z)) { let q = x; while (onRun(q, z, 24)) q += 4; return new THREE.Vector3(q, heightAt(q, z), z); } // nobody lives on the ski run
      return new THREE.Vector3(x, heightAt(x, z), z);
    }
    return null;
  }

  /** Plants are drawn in squares of the map, so the ones behind you or far away cost nothing. */
  private patches: { im: THREE.InstancedMesh; x: number; z: number; far: number }[] = [];
  private inst(parts: [THREE.BufferGeometry, THREE.Material, boolean?][], all: Inst[], far: number, shadow = true) {
    const size = far > 300 ? 240 : 90, cells = new Map<string, Inst[]>();
    for (const o of all) { const k = Math.floor(o.x / size) + ',' + Math.floor(o.z / size), l = cells.get(k); if (l) l.push(o); else cells.set(k, [o]); }
    for (const [k, list] of cells) { const [i, j] = k.split(',').map(Number); this.patch(parts, list, (i + 0.5) * size, (j + 0.5) * size, far + size * 0.7, shadow); }
  }
  private patch(parts: [THREE.BufferGeometry, THREE.Material, boolean?][], list: Inst[], cx: number, cz: number, far: number, shadow: boolean) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    for (const [geo, mat, tint] of parts) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((o, i) => { m4.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(0, o.ry, 0)), s.set(o.s, o.s * (o.sy ?? 1), o.s)); im.setMatrixAt(i, m4); if (tint && o.c != null) im.setColorAt(i, c.set(o.c)); });
      im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere();
      im.matrixAutoUpdate = false; this.group.add(im); this.patches.push({ im, x: cx, z: cz, far });
    }
  }
  /** Show the patches near the camera. */
  show(cam: THREE.Vector3) { for (const p of this.patches) p.im.visible = Math.hypot(p.x - cam.x, p.z - cam.z) < p.far; }

  private flora(RAPIER: R, world: World) {
    const bark = std(0x7a5236, { roughness: 0.95 }), leafA = std(0x2f8f3f, { roughness: 0.8 }), leafB = std(0x4fbf4a, { roughness: 0.7, side: THREE.DoubleSide });
    const fernM = std(0x3fa64a, { roughness: 0.8, side: THREE.DoubleSide }), white = std(0xffffff, { roughness: 0.8 });
    // giant jungle trees: a tall trunk with roots, a wide lumpy canopy, vines
    const trunk = mergeGeometries([new THREE.CylinderGeometry(0.55, 1.0, 13, 10).translate(0, 6.5, 0), ...[0, 1.6, 3.2, 4.8].map((a) => tilt(new THREE.ConeGeometry(0.45, 3, 6), 0.9, a, 0.9).translate(Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8))]);
    const canopy = mergeGeometries([[0, 14, 0, 4.5], [3, 13, 1.5, 3.2], [-2.8, 13.2, -1.2, 3.4], [0.8, 12.6, -3, 3], [-1.2, 15.2, 2.2, 2.8]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.62, 1).translate(x, y, z)));
    const vines = mergeGeometries([[2.5, 0.5], [-2, 1.8], [0.5, -2.6], [-3, -1]].map(([x, z]) => new THREE.CylinderGeometry(0.05, 0.05, 6, 4).translate(x, 9.5, z)));
    // jungle palms: a leaning ringed trunk and a crown of long drooping fronds, with coconuts
    const palmT = mergeGeometries([0, 1, 2, 3, 4, 5].map((k) => new THREE.CylinderGeometry(0.32 - k * 0.02, 0.36 - k * 0.02, 1.85, 8).translate(0, 0.9 + k * 1.8, 0).rotateZ(k * 0.035)));
    const palmL = mergeGeometries([0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6].map((a, k) => tilt(leafGeo(4.2 + (k % 3) * 0.6, 1.1, 0.55), -1.15 - (k % 2) * 0.2, a, 0).translate(0.38, 11.0, 0)));
    const nuts = mergeGeometries([0, 2.1, 4.2].map((a) => new THREE.SphereGeometry(0.3, 8, 6).translate(0.38 + Math.cos(a) * 0.35, 10.6, Math.sin(a) * 0.35)));
    // umbrella trees: a tall bare trunk that forks, then one wide flat canopy
    const umbT = mergeGeometries([new THREE.CylinderGeometry(0.4, 0.7, 10, 9).translate(0, 5, 0), new THREE.CylinderGeometry(0.22, 0.34, 4.5, 7).rotateZ(0.6).translate(1.3, 11, 0), new THREE.CylinderGeometry(0.22, 0.34, 4.5, 7).rotateZ(-0.6).translate(-1.3, 11, 0)]);
    const umbC = mergeGeometries([[0, 13.2, 0, 6.5], [3.5, 12.8, 2, 3.8], [-3.6, 12.9, -1.5, 4], [1, 13.6, -3.4, 3.6]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.28, 1).translate(x, y, z)));
    // round bushy trees, smaller, in bright colours
    const bushT = new THREE.CylinderGeometry(0.3, 0.5, 4.5, 8).translate(0, 2.25, 0);
    const bushC = mergeGeometries([[0, 5.4, 0, 2.6], [1.6, 4.6, 0.6, 1.8], [-1.5, 4.8, -0.5, 1.9], [0.2, 6.8, -0.3, 1.6]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)));
    // big-leaf plants, ferns, giant flowers
    const bigLeaf = mergeGeometries([new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6).translate(0, 0.6, 0), ...[0, 1.05, 2.1, 3.15, 4.2, 5.25].map((a, k) => tilt(leafGeo(2.4 + (k % 2) * 0.5, 1.1, 0.35), -0.6 - (k % 2) * 0.25, a, 1.0))]);
    const fern = mergeGeometries([0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((a, k) => tilt(leafGeo(1.3 + (k % 3) * 0.2, 0.45, 0.5), -0.95, a + k * 0.1, 0)));
    const fStem = mergeGeometries([new THREE.CylinderGeometry(0.06, 0.09, 2.6, 6).translate(0, 1.3, 0), tilt(leafGeo(0.9, 0.4, 0.3), -1.0, 0.5, 0.9), tilt(leafGeo(0.8, 0.35, 0.3), -1.0, 3.6, 1.5)]);
    const petals = mergeGeometries([0, 1, 2, 3, 4, 5].map((k) => new THREE.SphereGeometry(0.5, 10, 6).scale(1, 0.22, 0.6).translate(0.55, 0, 0).rotateZ(0.25).rotateY((k * Math.PI) / 3).translate(0, 2.65, 0)));
    const centre = new THREE.SphereGeometry(0.32, 12, 8).scale(1, 0.55, 1).translate(0, 2.75, 0);
    // mountain pines, rocks
    const tier = (r: number, h: number, y: number) => new THREE.ConeGeometry(r, h, 12, 1).translate(0, y, 0);
    const pineT = new THREE.CylinderGeometry(0.2, 0.32, 1.6, 8).translate(0, 0.8, 0);
    const pineL = mergeGeometries([tier(1.75, 1.9, 2.0), tier(1.45, 1.8, 3.0), tier(1.12, 1.7, 3.95), tier(0.78, 1.6, 4.85)]);
    const pineS = mergeGeometries([tier(1.2, 0.75, 2.62), tier(0.98, 0.7, 3.6), tier(0.74, 0.66, 4.52), tier(0.5, 0.8, 5.32)]);
    const rockG = new THREE.DodecahedronGeometry(1, 1);
    // bouncy mushrooms
    const shStem = new THREE.CylinderGeometry(0.45, 0.6, 2.2, 12).translate(0, 1.1, 0);
    const shCap = new THREE.SphereGeometry(1.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 2.1, 0);
    const shDots = mergeGeometries([0, 1, 2, 3, 4, 5, 6].map((k) => new THREE.SphereGeometry(0.28, 8, 6).scale(1, 0.4, 1).translate(Math.cos(k * 0.9) * (k ? 1.2 : 0), 2.1 + (k ? 0.75 : 1.05), Math.sin(k * 0.9) * (k ? 1.2 : 0))));

    const palms: Inst[] = [], umbs: Inst[] = [], bushes: Inst[] = [];
    const trees: Inst[] = [], leaves: Inst[] = [], ferns: Inst[] = [], flowers: Inst[] = [], pines: Inst[] = [], snowy: Inst[] = [], rocks: Inst[] = [], shrooms: Inst[] = [];
    const FLOWER = [0xff5ca8, 0xffc928, 0xb388ff, 0xff7a59, 0x7fd8ff, 0xffffff];
    const tries = 150000;
    for (let k = 0; k < tries; k++) {
      const x = rr(WILD.x0 + 60, WILD.x1 - 4), z = rr(WILD.z0 + 60, WILD.z1 - 60);
      const y = before.height(x, z), sl = before.slope(x, z), m = mountainness(x, z), rd = routeDist(x, z);
      const ds = Math.min(Math.hypot(x - MOUNTAIN_STATION.x, z - MOUNTAIN_STATION.z), Math.hypot(x - JUNGLE_STATION.x, z - JUNGLE_STATION.z));
      if (ds < 26 || sl > 0.5 || before.clearing(x, z)) continue;
      if (x < -540 && x > -700 && z < -280 && z > -680 && trailNear(x, z).d < 6) continue; // keep the mission trail clear
      const jungle = m < 0.3 && z > -120;
      const o: Inst = { x, y, z, s: 1, ry: rnd() * 6.28 };
      if (jungle) {
        const r = rnd();
        if (r < 0.05 && rd > 12 && trees.length + palms.length + umbs.length + bushes.length < 3600) {
          // four kinds of jungle tree, each a little different in size, height and colour
          const kind = rnd();
          if (kind < 0.45) { o.s = rr(0.8, 1.7); o.sy = rr(0.8, 1.35); o.y -= 0.3; o.c = pick([0x2f8f3f, 0x3a9e48, 0x27803a, 0x4aa84a, 0x5fb83a, 0x1f7a4a]); trees.push(o); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(4, 0.9 * o.s).setTranslation(x, y + 4, z)).handle); }
          else if (kind < 0.7) { o.s = rr(0.8, 1.3); o.sy = rr(0.85, 1.25); o.c = pick([0x3c9e3a, 0x58b84a, 0x7cc94a]); palms.push(o); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(4, 0.4 * o.s).setTranslation(x, y + 4, z)).handle); }
          else if (kind < 0.85) { o.s = rr(0.8, 1.4); o.sy = rr(0.85, 1.2); o.c = pick([0x4a8f2f, 0x6aa53a, 0x2f7f55]); umbs.push(o); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(4, 0.65 * o.s).setTranslation(x, y + 4, z)).handle); }
          else { o.s = rr(0.7, 1.3); o.sy = rr(0.85, 1.3); o.c = pick([0x3fae4a, 0x9fd65a, 0xff8fc0, 0xffb347, 0xc39bff, 0xff6b6b]); bushes.push(o); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(2.2, 0.45 * o.s).setTranslation(x, y + 2.2, z)).handle); }
        }
        else if (r < 0.13 && rd > 6 && leaves.length < 5200) { o.s = rr(0.9, 2.0); leaves.push(o); }
        else if (r < 0.24 && rd > 4 && ferns.length < 6000) { o.s = rr(0.8, 1.6); ferns.push(o); }
        else if (r < 0.27 && rd > 4 && flowers.length < 1600) { o.s = rr(0.9, 1.6); o.c = pick(FLOWER); flowers.push(o); }
        else if (r < 0.2715 && rd > 14 && shrooms.length < 90) { o.s = rr(0.9, 1.4); o.c = pick([0xff4d6d, 0xb388ff, 0xff7a59, 0x5ce1e6]); shrooms.push(o); }
      } else {
        const r = rnd(), now = heightAt(x, z), free = !onRun(x, z) && (Math.abs(now - y) < 0.01 || slopeAt(x, z) < 0.5); o.y = now; // the ski run is not a place for trees
        if (r < 0.05 && rd > 10 && y < 150 && sl < 0.42 && pines.length + snowy.length < 2600) { o.s = rr(1.0, 2.2); o.sy = rr(0.75, 1.5); o.c = pick([0x2a8a72, 0x237a5e, 0x3b9a6a, 0x2f7f4f, 0x4a9a5a]); if (free) { (now > 60 || Math.abs(now - y) > 4 ? snowy : pines).push(o); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(1.5 * o.s, 0.35 * o.s).setTranslation(x, now + 1.5 * o.s, z)).handle); } }
        else if (r < 0.062 && rd > 6 && rocks.length < 800) { o.s = rr(0.6, 2.6); o.y -= o.s * 0.35; if (free) rocks.push(o); if (free && o.s > 1.2) world.createCollider(RAPIER.ColliderDesc.ball(o.s * 0.8).setTranslation(x, o.y + o.s * 0.3, z)); }
        else if (r < 0.09 && m < 0.75 && y < 70 && flowers.length < 1600) { o.s = rr(0.7, 1.1); o.c = pick(FLOWER); if (free) flowers.push(o); }
      }
    }
    // the crowns leaves fall from: the middle, how wide, how high over the ground
    for (const [l, h, r] of [[trees, 12.4, 5], [umbs, 12.6, 5.6], [bushes, 4.6, 2.6]] as [Inst[], number, number][]) for (const o of l) { const up = h * o.s * (o.sy ?? 1); this.crowns.push({ x: o.x, y: o.y + up, z: o.z, r: r * o.s, h: up }); }
    const canM = std(0xffffff, { roughness: 0.8 });
    canM.userData.plant = leafA.userData.plant = leafB.userData.plant = fernM.userData.plant = 2; // they change with the seasons
    this.inst([[trunk, bark], [canopy, canM, true], [vines, leafA]], trees, 520);
    const palmBark = std(0x9b7a52, { roughness: 0.95 });
    this.inst([[palmT, palmBark], [palmL, std(0xffffff, { roughness: 0.75, side: THREE.DoubleSide }), true], [nuts, std(0x6b4a2b, { roughness: 0.7 })]], palms, 520);
    this.inst([[umbT, bark], [umbC, canM, true]], umbs, 520);
    this.inst([[bushT, bark], [bushC, canM, true]], bushes, 520);
    this.inst([[bigLeaf, leafB]], leaves, 110, false);
    this.inst([[fern, fernM]], ferns, 80, false);
    this.inst([[fStem, fernM], [petals, std(0xffffff, { roughness: 0.5, side: THREE.DoubleSide }), true], [centre, std(0xffd23f, { roughness: 0.5 })]], flowers, 130, false);
    const pineM = std(0x2a8a72, { roughness: 0.9 }), snowM = std(0xffffff, { roughness: 0.6 });
    const pineTint = std(0xffffff, { roughness: 0.9 });
    this.inst([[pineT, bark], [pineL, pineTint, true]], pines, 700);
    this.inst([[pineT, bark], [pineL, pineTint, true], [pineS, snowM]], snowy, 700);
    this.inst([[rockG, std(0x9aa0c4, { roughness: 0.95, map: T.rock ?? null })]], rocks, 400);
    this.inst([[shStem, std(0xfff6e0, { roughness: 0.6 })], [shCap, std(0xffffff, { roughness: 0.45 }), true], [shDots, white]], shrooms, 330);
    for (const o of shrooms) {
      const top = o.y + (2.1 + 1.9 * 0.55) * o.s, r = 1.9 * o.s;
      this.caps.push({ x: o.x, z: o.z, y: top, r });
      world.createCollider(RAPIER.ColliderDesc.cylinder(0.25 * o.s, r * 0.9).setTranslation(o.x, top - 0.25 * o.s, o.z));
      world.createCollider(RAPIER.ColliderDesc.cylinder(1.1 * o.s, 0.55 * o.s).setTranslation(o.x, o.y + 1.1 * o.s, o.z));
    }
  }

  private addCritters() {
    const place = (kind: Kind, n: number, cx: number, cz: number, r: number) => {
      for (let i = 0; i < n; i++) {
        const p = this.spot(cx, cz, r, kind === 'swoopbeak' ? 0.25 : 0.3);
        if (!p) continue;
        const c = makeCritter(kind, this.critters.length);
        c.home.copy(p); c.g.position.copy(p); c.g.rotation.y = c.facing;
        this.group.add(c.g); this.critters.push(c);
      }
    };
    // a few right at the edge of the city, so you can walk out and meet them
    place('fluffalo', 2, -270, 60, 30); place('hopperoo', 2, -265, 20, 25); place('snailcorn', 1, -255, 90, 15);
    // mountain meadows and the big birds' cliffs
    place('fluffalo', 9, MOUNTAIN_STATION.x, MOUNTAIN_STATION.z, 140);
    place('swoopbeak', 3, MOUNTAIN_STATION.x, MOUNTAIN_STATION.z, 60);
    place('swoopbeak', 1, -300, 40, 25);
    // the jungle
    place('hopperoo', 10, JUNGLE_STATION.x, JUNGLE_STATION.z, 140);
    place('snailcorn', 8, JUNGLE_STATION.x, JUNGLE_STATION.z, 110);
    place('swoopbeak', 2, JUNGLE_STATION.x, JUNGLE_STATION.z, 70);
  }

  private addPlants() {
    const place = (kind: PlantKind, n: number, cx: number, cz: number, r: number) => {
      for (let i = 0; i < n; i++) {
        const p = this.spot(cx, cz, r, 0.35, 5);
        if (!p) continue;
        const parts = makePlant(kind);
        const pm: PlantMon = { kind, g: parts.root, parts, pos: parts.root.position, t: rnd() * 10, act: 0, cool: 0, seed: this.plants.length * 7 + 1, home: p.clone(), facing: rnd() * 6.28 };
        parts.root.position.copy(p); parts.root.rotation.y = pm.facing;
        this.group.add(parts.root); this.plants.push(pm);
      }
    };
    for (const [cx, cz, r, k] of [[JUNGLE_STATION.x, JUNGLE_STATION.z, 120, 1], [-270, 50, 40, 0.4], [MOUNTAIN_STATION.x, MOUNTAIN_STATION.z, 90, 0.4]] as const) {
      place('snapper', Math.round(12 * k), cx, cz, r);
      place('peekaboo', Math.round(16 * k), cx, cz, r);
      place('candy', Math.round(10 * k), cx, cz, r);
      place('shroomy', Math.round(18 * k), cx, cz, r);
    }
  }

  // ---------- talking, hearts ----------
  private speak(text: string, seed: number, size: number) {
    if (this.voiceCool > 0) return;
    this.voiceCool = 2.2;
    say(text, monsterVoice(seed, size));
  }
  private heart(at: THREE.Vector3, n = 6) {
    for (let k = 0; k < n; k++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.heartTex, transparent: true, depthWrite: false }));
      s.position.copy(at).add(new THREE.Vector3(rr(-0.5, 0.5), rr(0, 0.5), rr(-0.5, 0.5))); s.scale.setScalar(0.45);
      this.group.add(s); this.hearts.push({ s, t: 1.6 + rnd() * 0.6, v: new THREE.Vector3(rr(-0.6, 0.6), rr(1.2, 2), rr(-0.6, 0.6)) });
    }
  }

  /** Pet an animal: hearts, a happy wiggle, a happy noise. Then it likes you (you can ride it). */
  pet(c: Critter) {
    c.happyT = 2.2; c.likeT = 30; c.target = null; c.idleT = 3;
    this.heart(c.g.position.clone().add(new THREE.Vector3(0, c.saddle + 0.6, 0)), 7);
    this.speak(pick(LINES[c.kind]), c.seed, c.size);
    if (c.kind === 'snailcorn') this.sp.burst(c.g.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 40, undefined, 3, 0.1, -1.5);
  }

  /** The action button out in the wild: pet, ride, fly, tickle a snapper, shake a candy plant. */
  private uPet: Usable = { p: new THREE.Vector3(), reach: 3.2, verb: () => 'Pet', use: () => {} };
  private uPlant: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Tickle', use: () => {} };
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (p.x > WILD.x1 + 30) return null;
    let best: { u: Usable; d: number } | null = null;
    for (const c of this.critters) {
      if (c.ridden) continue;
      const d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) - c.size * 0.9;
      if (d > this.uPet.reach || (best && d >= best.d)) continue;
      const ride = c.likeT > 0 && c.rideable && c.happyT <= 0;
      this.uPet.p.copy(c.g.position).add(new THREE.Vector3(0, c.saddle + 1.2, 0));
      this.uPet.name = c.name;
      this.uPet.verb = () => ride ? (c.flyer ? 'Fly' : 'Ride') : 'Pet';
      this.uPet.use = () => { if (ride) this.onRide?.(c); else this.pet(c); };
      best = { u: this.uPet, d };
    }
    for (const pl of this.plants) {
      if (pl.kind !== 'snapper' && pl.kind !== 'candy') continue;
      const d = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) - 0.4;
      if (d > this.uPlant.reach || (best && d >= best.d)) continue;
      this.uPlant.p.copy(pl.pos).add(new THREE.Vector3(0, 2.8, 0));
      this.uPlant.name = pl.kind === 'snapper' ? 'Snapdragon' : 'Candy pod';
      this.uPlant.verb = () => (pl.kind === 'snapper' ? 'Tickle' : 'Shake');
      this.uPlant.use = () => this.poke(pl);
      best = { u: this.uPlant, d };
    }
    return best;
  }
  private poke(pl: PlantMon) {
    pl.act = 2.0;
    const top = pl.pos.clone().add(new THREE.Vector3(0, 2, 0));
    if (pl.kind === 'snapper') { this.speak(pick(['Ha ha ha, stop it!', 'Chomp chomp! Just kidding!', 'Hee hee, that tickles!']), pl.seed, 0.7); this.sp.burst(top, 30, [0xff5ca8, 0xffc928, 0xffffff], 3, 0.1, -2); }
    else { this.speak(pick(['Pop! Candy for you!', 'Sweet treats! Yum!', 'Candy shower!']), pl.seed, 0.6); this.sp.rain(pl.pos.clone().add(new THREE.Vector3(0, 4, 0)), 90, 2.5); this.sp.burst(top, 40, [0xff5ca8, 0xffffff, 0x7fd8ff, 0xffc928], 5, 0.14, -6); this.onToast?.('🍬 Candy! Yum! 🍬'); }
  }

  /** Bouncy mushroom under the child? Returns its top height, or null. */
  capAt(x: number, z: number, y: number) {
    for (const c of this.caps) if (Math.hypot(c.x - x, c.z - z) < c.r * 0.85 && Math.abs(y - c.y) < 0.6) return c.y;
    return null;
  }

  /** Nearest animal (for Boo's ideas). */
  nearest(p: THREE.Vector3, maxD: number) {
    let b: Critter | null = null, bd = maxD;
    for (const c of this.critters) { if (c.ridden) continue; const d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (d < bd) { bd = d; b = c; } }
    return b;
  }

  // ---------- each frame ----------
  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; this.voiceCool -= dt;
    const near = (q: THREE.Vector3, r: number) => Math.abs(q.x - kid.x) < r && Math.abs(q.z - kid.z) < r;
    for (const c of this.critters) {
      if (c.ridden || !near(c.g.position, 130)) continue;
      this.think(c, dt, kid);
      this.pose(c, dt);
    }
    for (const pl of this.plants) if (near(pl.pos, 90)) this.plant(pl, dt, kid);
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i]; h.t -= dt; h.s.position.addScaledVector(h.v, dt); h.s.material.opacity = Math.min(1, h.t * 2);
      if (h.t <= 0) { this.group.remove(h.s); h.s.material.dispose(); this.hearts.splice(i, 1); }
    }
  }

  private think(c: Critter, dt: number, kid: THREE.Vector3) {
    c.happyT = Math.max(0, c.happyT - dt); c.likeT = Math.max(0, c.likeT - dt);
    const p = c.g.position, dk = Math.hypot(kid.x - p.x, kid.z - p.z);
    let goal: THREE.Vector3 | null = null, sp = 0;
    if (c.happyT > 0) { /* wiggle on the spot */ }
    else if (dk < 10 && dk > 3.2 + c.size && Math.abs(kid.y - p.y) < 4) { goal = kid; sp = c.speed * 0.8; } // curious: comes over to say hi
    else if (dk <= 3.2 + c.size) { c.facing = turnTo(c.facing, Math.atan2(kid.x - p.x, kid.z - p.z), dt * 3); }
    else {
      c.idleT -= dt;
      if (!c.target && c.idleT <= 0) { const a = rnd() * 6.28, r = rr(4, 22); const x = c.home.x + Math.cos(a) * r, z = c.home.z + Math.sin(a) * r; if (slopeAt(x, z) < 0.35) c.target = new THREE.Vector3(x, 0, z); else c.idleT = 1; }
      if (c.target) { goal = c.target; sp = c.speed; if (Math.hypot(c.target.x - p.x, c.target.z - p.z) < 1) { c.target = null; c.idleT = rr(2, 7); } }
    }
    c.moveSpeed = 0;
    if (goal) {
      const a = Math.atan2(goal.x - p.x, goal.z - p.z);
      c.facing = turnTo(c.facing, a, dt * 2.5);
      const fx = Math.sin(c.facing), fz = Math.cos(c.facing);
      const nx = p.x + fx * sp * dt, nz = p.z + fz * sp * dt;
      if (slopeAt(nx, nz) < 0.45) { p.x = nx; p.z = nz; c.moveSpeed = sp; } else { c.target = null; c.idleT = 1; }
    }
    p.y = heightAt(p.x, p.z);
    c.g.rotation.y = c.facing;
  }

  /** Legs, hops, wings: how an animal moves (also used while ridden or flown). */
  pose(c: Critter, dt: number, airborne = false) {
    if (c.own) return c.own(dt, airborne);
    const sp = c.moveSpeed;
    c.phase += dt * (c.kind === 'hopperoo' ? 2.2 : 1.6) * Math.max(0.6, sp);
    const mv = Math.min(1, sp / 2);
    const happy = c.happyT > 0 ? 1 : 0, ht = this.t * 10;
    if (c.kind === 'hopperoo') {
      const h = Math.abs(Math.sin(c.phase)) * (0.5 * mv) + happy * Math.abs(Math.sin(ht)) * 0.5;
      c.body.position.y = airborne ? 0.2 : h;
      c.body.scale.set(1, 1 - (h < 0.05 && mv > 0 ? 0.1 : 0), 1);
      c.tail!.rotation.x = Math.sin(c.phase * 2) * 0.3;
      for (const e of c.wings) e.rotation.x = -0.3 * mv + Math.sin(ht) * 0.2 * happy;
      for (const l of c.legs) l.rotation.x = airborne ? 0.6 : -Math.sin(c.phase) * 0.6 * mv;
    } else if (c.kind === 'swoopbeak') {
      if (c.flying) {
        const fl = c.flap; // 0 glide .. 1 hard flapping
        for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; c.wings[k].rotation.z = s * (Math.sin(this.t * 9) * 0.9 * fl + 0.1 * (1 - fl)); }
        for (const l of c.legs) l.rotation.x = 1.2;
        c.body.rotation.z = -c.bank;
      } else {
        for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; c.wings[k].rotation.z = s * (-1.05 + happy * Math.sin(ht) * 0.6 + Math.max(0, Math.sin(this.t * 0.4 + c.seed)) * 0.25); c.wings[k].rotation.y = -s * 0.9 * (1 - happy * 0.5); }
        for (const l of c.legs) l.rotation.x = 0;
        c.legs[0].rotation.x = Math.sin(c.phase) * 0.5 * mv; c.legs[1].rotation.x = -Math.sin(c.phase) * 0.5 * mv;
        c.body.rotation.z = 0;
        c.head.rotation.x = Math.sin(this.t * 1.3 + c.seed) * 0.15;
      }
      c.body.position.y = happy * Math.abs(Math.sin(ht)) * 0.4;
    } else if (c.kind === 'snailcorn') {
      c.body.scale.z = 1 + Math.sin(c.phase * 3) * 0.06 * mv;
      c.head.rotation.z = Math.sin(this.t * 2 + c.seed) * 0.15 + happy * Math.sin(ht) * 0.3;
      c.body.position.y = happy * Math.abs(Math.sin(ht)) * 0.3;
      if (mv > 0.1 && Math.random() < dt * 3) this.sp.burst(c.g.position.clone().add(new THREE.Vector3(0, 0.3, 0)).addScaledVector(new THREE.Vector3(Math.sin(c.facing), 0, Math.cos(c.facing)), -1.2), 2, undefined, 0.4, 0.08, 0);
    } else {
      c.legs.forEach((l, k) => { l.rotation.x = airborne ? (k < 2 ? -0.8 : 0.8) : Math.sin(c.phase * 2 + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.55 * mv; });
      c.body.position.y = happy * Math.abs(Math.sin(ht)) * 0.4 + Math.abs(Math.sin(c.phase * 2)) * 0.06 * mv;
      c.tail!.rotation.y = Math.sin(this.t * (3 + happy * 8)) * 0.5;
      c.head.rotation.x = Math.sin(this.t * 1.1 + c.seed) * 0.08;
    }
  }

  private plant(pl: PlantMon, dt: number, kid: THREE.Vector3) {
    pl.t += dt; pl.act = Math.max(0, pl.act - dt); pl.cool = Math.max(0, pl.cool - dt);
    const d = Math.hypot(kid.x - pl.pos.x, kid.z - pl.pos.z), face = Math.atan2(kid.x - pl.pos.x, kid.z - pl.pos.z);
    const P = pl.parts;
    if (pl.kind === 'snapper') {
      const watch = d < 9;
      pl.facing = turnTo(pl.facing, watch ? face : pl.facing + Math.sin(pl.t * 0.5) * 0.02, dt * 2);
      pl.g.rotation.y = pl.facing;
      const chomp = pl.act > 0 ? Math.abs(Math.sin(pl.t * 14)) : d < 3.5 ? Math.abs(Math.sin(pl.t * 6)) * 0.8 : 0.15 + Math.sin(pl.t * 2) * 0.1;
      P.upper.rotation.x = -chomp * 0.6; P.lower.rotation.x = chomp * 0.4;
      P.head.rotation.z = Math.sin(pl.t * 1.7) * 0.15 + (pl.act > 0 ? Math.sin(pl.t * 20) * 0.3 : 0);
      P.head.position.z = watch ? Math.min(0.5, (9 - d) * 0.08) : 0;
      if (d < 3.5 && pl.cool <= 0) { pl.cool = 15; this.speak('Snap snap! Hee hee!', pl.seed, 0.7); }
    } else if (pl.kind === 'peekaboo') {
      const show = d < 6;
      if (show && pl.cool <= 0) { pl.cool = 20; pl.act = 1.2; this.speak(pick(['Peekaboo!', 'You found me!', 'Hee hee! Boo!']), pl.seed, 0.8); this.sp.burst(pl.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 16, [0x9be15d, 0xffffff], 2, 0.08, -2); }
      const e = P.eyes.scale.x, want = show ? 1 : 0.01;
      P.eyes.scale.setScalar(e + (want - e) * Math.min(1, dt * 8));
      pl.facing = turnTo(pl.facing, face, dt * (show ? 4 : 0)); pl.g.rotation.y = pl.facing;
      P.bush.position.y = pl.act > 0 ? Math.abs(Math.sin(pl.t * 12)) * 0.5 : 0;
      P.bush.rotation.z = Math.sin(pl.t * 2.3 + pl.seed) * 0.03;
    } else if (pl.kind === 'candy') {
      pl.g.rotation.y = pl.facing = turnTo(pl.facing, face, d < 8 ? dt * 2 : 0);
      P.pod.rotation.z = pl.act > 0 ? Math.sin(pl.t * 25) * 0.35 : Math.sin(pl.t * 1.5) * 0.06;
      P.pod.scale.setScalar(1 + (pl.act > 0 ? Math.sin(pl.t * 18) * 0.1 : Math.sin(pl.t * 2) * 0.03));
    } else {
      // little mushrooms run away giggling, then wander home
      const p = pl.pos;
      if (d < 4 && pl.act <= 0) { pl.act = 1.6; if (pl.cool <= 0) { pl.cool = 12; this.speak(pick(['Eek! Catch me!', 'Hee hee!', 'Can\'t catch me!']), pl.seed, 0.4); } }
      let dir = 0, sp = 0;
      if (pl.act > 0) { dir = face + Math.PI; sp = 4; }
      else if (Math.hypot(pl.home.x - p.x, pl.home.z - p.z) > 1) { dir = Math.atan2(pl.home.x - p.x, pl.home.z - p.z); sp = 1; }
      if (sp) {
        pl.facing = turnTo(pl.facing, dir, dt * 8);
        const nx = p.x + Math.sin(pl.facing) * sp * dt, nz = p.z + Math.cos(pl.facing) * sp * dt;
        if (slopeAt(nx, nz) < 0.45) { p.x = nx; p.z = nz; }
      }
      p.y = heightAt(p.x, p.z);
      pl.g.rotation.y = pl.facing;
      P.hop.position.y = sp ? Math.abs(Math.sin(pl.t * (sp > 2 ? 14 : 8))) * 0.4 : 0;
    }
  }
}

function turnTo(a: number, b: number, k: number) {
  let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d));
  return a + d * Math.min(1, k);
}
