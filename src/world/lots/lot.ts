// A lot is a whole city block that is one building you can drive and walk into without a loading
// door: the stations, the child's garage and the car shop. This is what they all have in common:
// a frame of its own (front = +z, middle = 0, 14.2 m to every side), walls with openings, solid
// things, things to use, and an inside that is only drawn when somebody is near.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { noClimb } from '../../engine/thin';
import type { Usable } from '../interiors';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Car, Drive } from '../cars';
import type { CarLook } from '../carLook';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { Kit, signTex } from '../kit';
import { shine, type Riders } from '../park/ride';
// @ts-ignore preview code is plain JS
import { T as TEX } from '../v2/tex.js';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

const T = TEX as Record<string, THREE.Texture>;
type World = InstanceType<R['World']>;
export const INK = 0x1d1a2a, CREAM = 0xe6dfcd, HALF = 14.2;
export interface LotTools {
  ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; cam: FollowCam;
  learner(): Learner | null; pay(n: number): void; startle(at: THREE.Vector3, r: number): void;
  /** one learning question: right, wrong, or null when the child quits */ ask(title: string, icon: string, note: string): Promise<boolean | null>;
  /** the arrow on the map and on the ground; null takes it away */ go(to: { name: string; icon: string; p: THREE.Vector3 } | null): void;
  newCar(look: CarLook, x: number, y: number, z: number, ry: number, own?: string): Car; dropCar(c: Car): void; /** the car was put somewhere: its solid box goes there too */ settle(c: Car): void;
  drive(): Drive | null; getOut(): void; getIn(c: Car): void; groundAt(x: number, z: number): number | null; pad(): boolean;
  nightMats: [THREE.Material, number][];
}
/** a hole in a wall: from a to b along it, between y0 and y1; `glass` fills it with a window */
export interface Hole { a: number; b: number; y0?: number; y1: number; glass?: boolean }
export type Side = 'n' | 's' | 'e' | 'w';

// ---------- walls with real textures ----------
type Skin = 'brick' | 'plaster' | 'tile' | 'wood' | 'stone' | 'check';
const SIZE: Record<Skin, number> = { brick: 3.4, plaster: 5, tile: 2, wood: 2.4, stone: 3, check: 3.2 };
let skins: Record<Skin, THREE.MeshStandardMaterial> | null = null;
function skinsOf() {
  if (skins) return skins; const M = (o: THREE.MeshStandardMaterialParameters, k: number) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); shine({ material: m } as unknown as THREE.Object3D, k); return m; };
  const paint = (f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = c.height = 256; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const check = paint((x) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#3c3a48'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64); });
  const tile = paint((x) => { x.fillStyle = '#e9e6e0'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 226 + ((i * 7 + j * 13) % 5) * 5; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } });
  const soft = paint((x) => { x.drawImage(T.plaster.image as CanvasImageSource, 0, 0, 256, 256); x.fillStyle = 'rgba(224,222,216,.74)'; x.fillRect(0, 0, 256, 256); });
  return (skins = { brick: M({ map: T.brick, bumpMap: T.brickBump, bumpScale: 1.6, roughness: 0.9 }, 0.3), plaster: M({ map: soft, roughness: 0.88 }, 0.3), tile: M({ map: tile, roughness: 0.62 }, 0.34), wood: M({ map: T.wood, roughness: 0.6 }, 0.34), stone: M({ map: T.stone, bumpMap: T.stoneBump, bumpScale: 1.4, roughness: 0.85 }, 0.3), check: M({ map: check, roughness: 0.5 }, 0.3) });
}
let glassM: THREE.MeshStandardMaterial | null = null;

export class Lot {
  readonly g = new THREE.Group(); /** small things: only drawn from near by */ readonly inn = new THREE.Group();
  readonly k = new Kit(); readonly small = new Kit(); /** shines by itself, more at night */ readonly lit = new Kit();
  readonly usables: Usable[] = []; readonly steps: ((dt: number, t: number, me: THREE.Vector3, near: boolean) => void)[] = []; readonly lights: { p: THREE.Vector3; c: number }[] = [];
  private walls = new Map<Skin, THREE.BufferGeometry[]>(); private panes = new Kit(); private paned = false; readonly me = new THREE.Vector3(); private folk: { m: any; h: number; talk: number; pose?: (t: number) => object; v: VoiceStyle; say: string[]; n: number }[] = [];
  private body: InstanceType<R['RigidBody']>; private glow: THREE.MeshStandardMaterial | null = null; readonly riders: Riders;
  constructor(readonly RAPIER: R, readonly world: World, readonly t: LotTools, readonly name: string, readonly cx: number, readonly cz: number, readonly ry: number, riders: Riders) {
    this.riders = riders; this.g.position.set(cx, 0, cz); this.g.rotation.y = ry; this.g.updateMatrixWorld(true); this.g.add(this.inn); this.g.name = name;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, 0, cz).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }));
  }
  /** from here to the world, and back */
  w(x: number, y: number, z: number) { const c = Math.cos(this.ry), s = Math.sin(this.ry); return new THREE.Vector3(this.cx + x * c + z * s, y, this.cz - x * s + z * c); }
  l(p: { x: number; y: number; z: number }, o = new THREE.Vector3()) { const c = Math.cos(this.ry), s = Math.sin(this.ry), x = p.x - this.cx, z = p.z - this.cz; return o.set(x * c - z * s, p.y, x * s + z * c); }
  /** is this spot under the roof? */
  under(p: { x: number; y: number; z: number }) { const q = this.l(p); return Math.abs(q.x) < HALF && Math.abs(q.z) < HALF; }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0, rx = 0, climb = false) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')); const c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body); if (!climb) noClimb.add(c.handle); return c;
  }
  /** a textured block */
  slab(s: Skin, w: number, h: number, d: number, tint: number, x: number, y: number, z: number, o: { ry?: number; rx?: number; solid?: boolean; tile?: number } = {}) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), uv = g.attributes.uv as THREE.BufferAttribute, k = 1 / (o.tile ?? SIZE[s]); for (let i = 0; i < 36; i++) { const f = Math.floor(i / 6), a = f < 2 ? d : w, b = f < 2 ? h : f < 4 ? d : h; uv.setXY(i, uv.getX(i) * a * k, uv.getY(i) * b * k); }
    const c = new THREE.Color(tint), col = new Float32Array(108); for (let i = 0; i < 36; i++) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, 0, 'YXZ')).setPosition(x, y, z)); if (!this.walls.has(s)) this.walls.set(s, []); this.walls.get(s)!.push(g);
    if (o.solid) this.solid(x, y, z, w / 2, h / 2, d / 2, o.ry ?? 0, o.rx ?? 0, h > 2); return this;
  }
  /** One outer wall (or a wall inside, with `at`) with holes in it. Sides: s is the front. */
  wall(side: Side, s: Skin, tint: number, H: number, holes: Hole[] = [], o: { at?: number; from?: number; to?: number; thick?: number; y?: number; trim?: number } = {}) {
    const th = o.thick ?? 0.4, at = o.at ?? HALF - th / 2, a0 = o.from ?? -HALF, a1 = o.to ?? HALF, y0 = o.y ?? 0, sgn = side === 's' || side === 'e' ? 1 : -1, alongX = side === 'n' || side === 's';
    const put = (a: number, b: number, lo: number, hi: number) => { if (b - a < 0.02 || hi - lo < 0.02) return; const m = (a + b) / 2, y = (lo + hi) / 2; if (alongX) this.slab(s, b - a, hi - lo, th, tint, m, y, sgn * at, { solid: true }); else this.slab(s, th, hi - lo, b - a, tint, sgn * at, y, m, { solid: true }); };
    let x = a0; for (const h of holes.slice().sort((p, q) => p.a - q.a)) {
      put(x, h.a, y0, y0 + H); put(h.a, h.b, h.y1, y0 + H); if ((h.y0 ?? y0) > y0) put(h.a, h.b, y0, h.y0!); x = h.b;
      const m = (h.a + h.b) / 2, w = h.b - h.a, lo = h.y0 ?? y0, c = o.trim ?? CREAM, P = (bw: number, bh: number, q: number, y: number) => { if (alongX) this.k.box(bw, bh, th + 0.18, c, q, y, sgn * at); else this.k.box(th + 0.18, bh, bw, c, sgn * at, y, q); };
      P(0.16, h.y1 - lo + 0.16, h.a, (lo + h.y1) / 2 + 0.08); P(0.16, h.y1 - lo + 0.16, h.b, (lo + h.y1) / 2 + 0.08); P(w + 0.16, 0.18, m, h.y1 + 0.06);
      if (h.glass) { this.paned = true; if (alongX) this.panes.box(w, h.y1 - lo, 0.05, 0xbfe4f4, m, (lo + h.y1) / 2, sgn * at); else this.panes.box(0.05, h.y1 - lo, w, 0xbfe4f4, sgn * at, (lo + h.y1) / 2, m); if (lo > y0) P(w + 0.3, 0.14, m, lo - 0.02); for (let i = 1; i < Math.round(w / 1.6); i++) P(0.07, h.y1 - lo, h.a + (w * i) / Math.round(w / 1.6), (lo + h.y1) / 2); if (alongX) this.solid(m, (lo + h.y1) / 2, sgn * at, w / 2, (h.y1 - lo) / 2, 0.08); else this.solid(sgn * at, (lo + h.y1) / 2, m, 0.08, (h.y1 - lo) / 2, w / 2); }
    }
    put(x, a1, y0, y0 + H);
  }
  /** The floor and the flat roof with its edge. The roof lets the sun through, so it is bright inside. */
  floorRoof(floor: Skin, ft: number, H: number, rt: number, edge: number, ceil = 0xcfc6b4) {
    this.slab(floor, HALF * 2, 0.12, HALF * 2, ft, 0, -0.03, 0); this.solid(0, -0.47, 0, HALF, 0.5, HALF);
    const top = new Kit().box(HALF * 2 + 0.5, 0.35, HALF * 2 + 0.5, rt, 0, H + 0.18, 0).mesh(this.g, { roughness: 0.9 }); top.castShadow = false; const under = new Kit().box(HALF * 2 - 0.3, 0.06, HALF * 2 - 0.3, ceil, 0, H - 0.03, 0).mesh(this.g, { roughness: 0.95 }); shine(under, 0.4); under.castShadow = under.receiveShadow = false; this.solid(0, H + 0.18, 0, HALF + 0.25, 0.18, HALF + 0.25);
    for (const s of [-1, 1]) this.k.box(HALF * 2 + 0.9, 0.75, 0.4, edge, 0, H + 0.45, s * (HALF + 0.22)).box(0.4, 0.75, HALF * 2 + 0.9, edge, s * (HALF + 0.22), H + 0.45, 0);
  }
  /** long lamps under the ceiling */
  lamps(H: number, xs: number[], zs: number[], c = 0xd8dfe2, w = 0.35, d = 3.4) { for (const x of xs) for (const z of zs) { this.k.box(w + 0.16, 0.12, d + 0.16, 0x5b6070, x, H - 0.1, z); this.lit.box(w, 0.06, d, c, x, H - 0.18, z); } }
  /** a paved strip from the front to the street */
  drive(x: number, half: number, c = 0xb8b2a8, out = 4.4) { this.k.box(half * 2, 0.05, out, c, x, 0.01, HALF + out / 2 - 0.1); for (const s of [-1, 1]) this.k.box(0.16, 0.06, out, 0xf0c83a, x + s * half, 0.015, HALF + out / 2 - 0.1); }
  sign(text: string, bg: string, fg: string, w: number, h: number, x: number, y: number, z: number, ry = 0, k = 1.3) {
    const t = signTex(text, bg, fg, Math.round(w * 90), Math.round(h * 90)), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.6 }); this.t.nightMats.push([m, k]); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; this.g.add(p); return p;
  }
  use(x: number, y: number, z: number, reach: number, verb: string | (() => string), fn: () => void) { const u: Usable = { p: this.w(x, y, z), reach, verb: typeof verb === 'string' ? () => verb : verb, use: fn }; this.usables.push(u); return u; }
  /** Somebody who lives here: turns to the child, waves, talks. */
  person(spec: object, x: number, y: number, z: number, h: number, lines: string[], pose?: (t: number) => object) {
    const m = makeMonster(spec); m.g.position.set(x, y, z); m.g.rotation.y = h; this.inn.add(m.g); const f = { m, h, talk: 0, pose, v: monsterVoice(m.seed, m.size), say: lines, n: 0 }; this.folk.push(f); return f;
  }
  talk(f: { talk: number; v: VoiceStyle }, text: string) { f.talk = Math.min(5, 1 + text.length * 0.055); void say(text, f.v); }
  /** everything is in: make the meshes */
  finish(parent: THREE.Object3D) {
    const S = skinsOf(); for (const [s, l] of this.walls) { let n = 0; for (const g of l) n += g.attributes.position.count; const G = new THREE.BufferGeometry(); for (const [a, z] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) { const v = new Float32Array(n * z); let o = 0; for (const g of l) { v.set(g.attributes[a].array as Float32Array, o); o += g.attributes[a].array.length; } G.setAttribute(a, new THREE.BufferAttribute(v, z)); } const m = new THREE.Mesh(G, S[s]); m.castShadow = m.receiveShadow = true; this.g.add(m); }
    shine(this.k.mesh(this.g, { roughness: 0.62 }), 0.32); if (!this.small.empty) shine(this.small.mesh(this.inn, { roughness: 0.55 }), 0.34);
    if (!this.lit.empty) { const m = this.lit.mesh(this.g, { roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.55 }); const q = m.material as THREE.MeshStandardMaterial; q.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; q.customProgramCacheKey = () => 'lot-lit'; m.castShadow = false; this.glow = q; }
    if (this.paned) { glassM ??= new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0.4, depthWrite: false }); const g = this.panes.geo(), m = new THREE.Mesh(g, glassM); m.renderOrder = 1; this.g.add(m); }
    this.g.traverse((o) => { o.userData.noCollide = true; }); this.inn.traverse((o) => o.layers.set(2)); parent.add(this.g); this.g.updateMatrixWorld(true);
  }
  update(dt: number, t: number, p: THREE.Vector3, eye: THREE.Vector3, night: number) {
    this.l(p, this.me); const d = Math.hypot(eye.x - this.cx, eye.z - this.cz), near = d < 60; this.g.visible = d < 420; this.inn.visible = near; if (this.glow) this.glow.emissiveIntensity = 0.45 + night * 0.9;
    for (const f of this.steps) f(dt, t, this.me, near); if (!near) return;
    for (const f of this.folk) {
      const g = f.m.g, dx = this.me.x - g.position.x, dz = this.me.z - g.position.z, close = Math.hypot(dx, dz) < 7 && Math.abs(this.me.y - g.position.y) < 2.5, to = close ? Math.atan2(dx, dz) : f.h; g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * Math.min(1, dt * 4); f.talk = Math.max(0, f.talk - dt);
      poseMonster(f.m, t, { emo: f.talk > 0 ? 'happy' : close ? 'laugh' : 'happy', talk: f.talk > 0 ? 1 : 0, waveR: close && f.talk <= 0 ? 0.8 : 0, ...(f.pose?.(t) ?? {}) });
    }
  }
}
