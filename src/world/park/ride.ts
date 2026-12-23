// What every ride in the theme park has in common, and the crowd that sits on all of them.
import * as THREE from 'three';
import { bakeMonster } from '../../actors/bake';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';

/** the park lies on the flat land; its paving is a hair above the grass */
export const LAND = -0.27, PAVE = -0.2;
export interface ParkTools { sp: Sparkles; fx: Particles; player: Player; cam: FollowCam; ui: LearnUi; learner: () => Learner | null; onCoins: () => void; usingPad: () => boolean; solid: (x: number, y: number, z: number, hx: number, hy: number, hz: number, ry?: number) => void; round: (x: number, y: number, z: number, r: number, hh: number) => void }
export interface Seat { p: THREE.Vector3; h: number; /** leaning or upside down */ q: THREE.Quaternion | null }
export interface Hands { x: number; y: number; push: boolean }
export interface View { p: THREE.Vector3; h: number; v: number; far: number; /** the camera turns with the seat (roller coasters) */ q?: THREE.Quaternion; fast?: number; rail?: (back: number) => THREE.Vector3; chase?: boolean; /** how far the camera looks down */ pitch?: number }

export interface ParkRide {
  name: string; verb: string;
  /** where the child gets on, and where they step off */ at: THREE.Vector3; out: THREE.Vector3;
  /** the child wants to ride: get a place ready; true when it is */ ready(kid: THREE.Vector3): boolean;
  begin(): void;
  /** over (or wanted to stop): time to get off */ done: boolean;
  /** E while riding, if you can get off early */ stop?(): void;
  seat(o: Seat): void; view(): View;
  /** `on`: the child is riding */ step(dt: number, on: boolean, hands: Hands): void;
  /** put everything in its place, once a frame */ draw(dt: number, riders: Riders): void;
}

const LOOKS: Record<string, unknown>[] = [
  { color: 0xff7a59, shape: 'round', eyes: 1, top: 'horns', teeth: 'grin' }, { color: 0x58c86a, shape: 'pear', eyes: 3, top: 'stalks', teeth: 'fang' }, { color: 0xb388ff, shape: 'egg', eyes: 2, top: 'ears', teeth: 'grin' },
  { color: 0x4db8ff, shape: 'bean', eyes: 2, top: 'spikes', teeth: 'fang' }, { color: 0xffc44d, shape: 'drop', eyes: 1, top: 'antenna', teeth: 'grin' }, { color: 0xff8fc7, shape: 'squat', eyes: 2, top: 'floppy', teeth: 'grin' },
];
/** baked once, shared by the park and the big halls; the third and fourth are simpler ones for far away */
let shapes: THREE.BufferGeometry[][] | null = null;
/** The same shape with far fewer corners: all that lie in one little cube become one. */
function coarse(g: THREE.BufferGeometry, cell: number) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, ids = new Map<string, number>(), sum: number[][] = [], of: number[] = [];
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v / cell)).join(); let n = ids.get(k); if (n === undefined) { ids.set(k, n = sum.length); sum.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); } const s = sum[n]; [P, N, C].forEach((a, q) => { s[q * 3] += a.getX(i); s[q * 3 + 1] += a.getY(i); s[q * 3 + 2] += a.getZ(i); }); s[9]++; of.push(n); }
  const idx: number[] = [], seen = new Set<string>(), n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((q) => of[g.index ? g.index.getX(i + q) : i + q]); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const k = [...t].sort((a, b) => a - b).join(); if (seen.has(k)) continue; seen.add(k); idx.push(...t); }
  const o = new THREE.BufferGeometry(), put = (name: string, q: number) => o.setAttribute(name, new THREE.Float32BufferAttribute(sum.flatMap((s) => { const v = new THREE.Vector3(s[q], s[q + 1], s[q + 2]); if (q === 3) v.normalize(); else v.divideScalar(s[9]); return [v.x, v.y, v.z]; }), 3)); put('position', 0); put('normal', 3); put('color', 6); o.setIndex(idx); return o;
}
/** All the monsters in the park as a few shapes: every ride says each frame where its riders are. */
export class Riders {
  private all: THREE.InstancedMesh[] = []; /** the camera: monsters further off than this get the simple shape (null: never) */ eye: THREE.Vector3 | null = null; private far = 42; private n: number[] = [];
  private m = new THREE.Matrix4(); private s = new THREE.Vector3(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private q = new THREE.Quaternion();
  constructor(parent: THREE.Object3D, max = 26) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }); shine({ material: mat } as unknown as THREE.Object3D, 0.3); const make = (g: THREE.BufferGeometry) => { const o = new THREE.InstancedMesh(g, mat, max); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.userData.noCollide = o.userData.keep = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(o); return o; };
    shapes ??= LOOKS.map((l, i) => [bakeMonster({ ...l, size: 0.62, seed: 300 + i }, { cheer: 1, emo: 'laugh' }), bakeMonster({ ...l, size: 0.8, seed: 300 + i }, { emo: 'happy', waveR: i % 2 ? 0.8 : 0 })]).map(([w, c]) => [w, c, coarse(w, 0.062), coarse(c, 0.075)]);
    for (let k = 0; k < 4; k++) for (const s of shapes) this.all.push(make(s[k])); for (const o of this.all.slice(LOOKS.length * 2)) o.castShadow = false;
  }
  begin() { this.n = new Array(LOOKS.length * 4).fill(0); }
  /** a rider with its arms up, sitting at `p` turned like `q` */
  ride(i: number, p: THREE.Vector3, q: THREE.Quaternion, size = 1) { this.put(i % LOOKS.length, p, q, size, 0); }
  /** a calm one, turned any way (lying in bed) */
  lie(i: number, p: THREE.Vector3, q: THREE.Quaternion, size = 1) { this.put(LOOKS.length + i % LOOKS.length, p, q, size, 0); }
  /** one that walks or stands */
  stand(i: number, p: THREE.Vector3, h: number, roll = 0, squash = 0, size = 1, wild = false) { this.put((wild ? 0 : LOOKS.length) + i % LOOKS.length, p, this.q.setFromEuler(this.e.set(0, h, roll)), size, squash); }
  private put(i: number, p: THREE.Vector3, q: THREE.Quaternion, size: number, sq: number) { if (this.eye && this.eye.distanceToSquared(p) > (this.far * size) ** 2) i += LOOKS.length * 2; const o = this.all[i], k = this.n[i]; if (k >= o.instanceMatrix.count) return; o.setMatrixAt(k, this.m.compose(p, q, this.s.set(size * (1 + sq * 0.5), size * (1 - sq), size * (1 + sq * 0.5)))); this.n[i]++; }
  end() { this.all.forEach((o, i) => { o.count = this.n[i]; o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }); }
}

/** After dark the park shines by itself: painted things glow softly in their own colours. */
export const dusk = { uDusk: { value: 0 } };
export function shine<T extends THREE.Object3D>(o: T, k = 0.5): T {
  const m = (o as unknown as THREE.Mesh).material as THREE.MeshStandardMaterial; m.onBeforeCompile = (sh) => { sh.uniforms.uDusk = dusk.uDusk; sh.uniforms.uShine = { value: k }; sh.fragmentShader = 'uniform float uDusk, uShine;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uDusk * uShine;`); };
  m.customProgramCacheKey = () => 'park-shine'; return o;
}

/** Light bulbs: painted by day, shining and running round at night. */
export const bulbs = (() => {
  const u = { uT: { value: 0 } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = u.uT; sh.vertexShader = 'varying vec3 vBp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBp = position;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vBp;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb * (0.7 + 1.6 * smoothstep(0.2, 0.9, sin((vBp.x + vBp.y + vBp.z) * 0.9 - uT * 5.0)));');
  };
  m.customProgramCacheKey = () => 'park-bulbs'; return { m, u };
})();
