// Puddles to jump in. A few lie about in the city all the time; when it rains many more fill up,
// and the sun dries them again. In the woods there are muddy ones. They are found on a grid round
// the child, so there is always one near, and all of them are two draw calls.
// @ts-ignore preview code is plain JS
import { inLot } from './v2/city.js';
import * as THREE from 'three';
import { inWild, heightAt, slopeAt, snowAt, inClearing } from './terrain';

const CELL = 8, REACH = 48, MAX = 64;
interface Site { p: THREE.Vector3; r: number; /** how wet it has to be before it fills: 0 = always there */ need: number; mud: boolean; k: number; wob: number; long: number; /** lies along the slope */ rot: THREE.Quaternion }
const hash = (a: number, b: number, c: number) => { const v = Math.sin(a * 91.7 + b * 263.1 + c * 47.3) * 43758.5453; return v - Math.floor(v); };

export class PuddleField {
  private cells = new Map<string, Site | null>(); private near: Site[] = []; private todo: [number, number][] = []; private at = '';
  private water: THREE.InstancedMesh; private mud: THREE.InstancedMesh; readonly waterM: THREE.MeshStandardMaterial;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private v = new THREE.Vector3();
  private frog: THREE.Group; private hop = { t: -1, from: new THREE.Vector3(), a: 0 };
  private done: { s: Site; t: number }[] = []; private t = 0;
  /** five different ones in a row */
  onRow: () => void = () => {};

  constructor(scene: THREE.Scene, private groundAt: (x: number, z: number) => number | null) {
    const soft = (seed: number) => { // a wobbly blob with soft edges
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.filter = 'blur(3px)'; x.beginPath();
      for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = 47 + Math.sin(a * 3 + seed) * 6 + Math.sin(a * 5 + seed * 2) * 4; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); return new THREE.CanvasTexture(c);
    };
    const g = new THREE.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), make = (mat: THREE.Material) => { const im = new THREE.InstancedMesh(g, mat, MAX); im.frustumCulled = false; im.receiveShadow = true; im.renderOrder = 1; im.count = 0; im.name = 'puddles'; scene.add(im); return im; }, o = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 };
    this.waterM = new THREE.MeshStandardMaterial({ color: 0xa3b6cf, roughness: 0.03, metalness: 0.94, alphaMap: soft(1), opacity: 0.8, envMapIntensity: 1.2, ...o }); this.water = make(this.waterM);
    this.mud = make(new THREE.MeshStandardMaterial({ color: 0x5e4327, roughness: 0.3, metalness: 0.1, alphaMap: soft(4), opacity: 0.95, ...o }));
    // the moon and the sun glint in them, but never as a blinding white patch
    for (const [m, top] of [[this.waterM, 0.4], [this.mud.material, 0.07]] as [THREE.Material, number][]) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(${top.toFixed(2)}));`); }; m.customProgramCacheKey = () => 'puddle' + top; }
    // the frog who lives in puddles
    this.frog = new THREE.Group(); const G = new THREE.MeshStandardMaterial({ color: 0x58c86a, roughness: 0.4 }), W = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), B = new THREE.MeshStandardMaterial({ color: 0x20202c, roughness: 0.3 });
    const ball = (m: THREE.Material, r: number, x: number, y: number, z: number, sy = 1) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); k.position.set(x, y, z); k.scale.y = sy; k.castShadow = true; this.frog.add(k); };
    ball(G, 0.24, 0, 0.2, 0, 0.8); for (const e of [-1, 1]) { ball(G, 0.1, e * 0.13, 0.4, 0.1); ball(W, 0.075, e * 0.13, 0.42, 0.16); ball(B, 0.04, e * 0.13, 0.43, 0.22); ball(G, 0.11, e * 0.24, 0.09, -0.06, 0.6); ball(G, 0.07, e * 0.18, 0.05, 0.2, 0.6); }
    this.frog.visible = false; scene.add(this.frog);
  }
  private site(i: number, j: number): Site | null | undefined {
    const h = hash(i, j, 1), x = (i + 0.2 + hash(i, j, 2) * 0.6) * CELL, z = (j + 0.2 + hash(i, j, 3) * 0.6) * CELL, wild = inWild(x, z);
    if (wild ? h > 0.3 : h > 0.42 || Math.abs(x) > 226 || Math.abs(z) > 226) return null;
    if (wild && (inClearing(x, z) || slopeAt(x, z) > 0.13 || snowAt(x, z) > 0.15)) return null;
    const y = this.groundAt(x, z); if (y == null) return undefined; // the ground is not loaded yet
    if (wild ? Math.abs(y - heightAt(x, z)) > 0.25 : y > 0.5 || y < -0.4) return null; // on a roof, a bench, a car: no
    const r = 0.65 + hash(i, j, 4) * 0.85;
    if (!wild && inLot(x, z, r)) return null; // under a roof (world/lots)
    if (!wild) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = this.groundAt(x + a * r, z + b * r); if (q == null || Math.abs(q - y) > 0.05) return null; } // not over a kerb
    const n = this.v.set(0, 1, 0); if (wild) n.set((heightAt(x - 1, z) - heightAt(x + 1, z)) / 2, 1, (heightAt(x, z - 1) - heightAt(x, z + 1)) / 2).normalize();
    const rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(this.q.setFromEuler(this.e.set(0, h * 40, 0)));
    return { p: new THREE.Vector3(x, y, z), rot, r, need: wild ? 0 : h < 0.075 ? 0 : 0.12 + (h / 0.42) * 0.6, mud: wild, k: 0, wob: 0, long: 1 + hash(i, j, 5) * 0.35 };
  }
  /** `wet`, `snow` 0..1 */
  update(dt: number, x: number, z: number, wet: number, snow: number) {
    this.t += dt; const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL), key = ci + ',' + cj, n = Math.ceil(REACH / CELL);
    if (key !== this.at) {
      this.at = key; this.near = []; this.todo = []; if (this.cells.size > 4000) this.cells.clear();
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { if (Math.hypot(i - ci, j - cj) > n) continue; const s = this.cells.get(i + ',' + j); if (s) this.near.push(s); else if (s === undefined) this.todo.push([i, j]); }
      this.todo.sort((a, b) => Math.hypot(b[0] - ci, b[1] - cj) - Math.hypot(a[0] - ci, a[1] - cj));
    }
    for (let k = 0; k < 9 && this.todo.length; k++) { const [i, j] = this.todo.pop()!, s = this.site(i, j); if (s === undefined) { this.at = ''; break; } this.cells.set(i + ',' + j, s); if (s) this.near.push(s); }
    let a = 0, b = 0; const ice = Math.max(0, 1 - snow * 1.8);
    for (const s of this.near) {
      const want = (s.need === 0 ? 0.85 + 0.2 * wet : Math.max(0, Math.min(1, (wet - s.need) / 0.16))) * (s.mud ? 1 : ice); s.k += (want - s.k) * Math.min(1, dt * (s.k === 0 ? 30 : 1.2)); s.wob = Math.max(0, s.wob - dt * 1.3);
      if (s.k < 0.05) continue; const im = s.mud ? this.mud : this.water, i = s.mud ? b++ : a++; if (i >= MAX) continue;
      const w = 1 + Math.sin(s.wob * 16) * 0.2 * s.wob, g = s.r * s.k * w; im.setMatrixAt(i, this.m.compose(this.v.set(s.p.x, s.p.y + 0.017, s.p.z), s.rot, this.s.set(g * s.long, 1, g)));
    }
    this.water.count = Math.min(MAX, a); this.mud.count = Math.min(MAX, b); this.water.visible = a > 0; this.mud.visible = b > 0; this.water.instanceMatrix.needsUpdate = this.mud.instanceMatrix.needsUpdate = true;
    const h = this.hop; if (h.t >= 0) { h.t += dt; const u = h.t / 0.55, i = Math.floor(u), f = u - i, d = 0.5 + (i + f) * 1.15; this.frog.position.set(h.from.x + Math.sin(h.a) * d, h.from.y + Math.sin(f * Math.PI) * (i ? 0.55 : 1.3), h.from.z + Math.cos(h.a) * d); this.frog.rotation.set(-Math.cos(f * Math.PI) * 0.5, h.a, 0); this.frog.scale.setScalar(i > 5 ? Math.max(0.01, 1 - f) : 1); if (u >= 7) { h.t = -1; this.frog.visible = false; } }
  }
  /** The puddle under this spot, if there is one. */
  under(x: number, z: number, y?: number): Site | null { for (const s of this.near) if (s.k > 0.3 && (y == null || Math.abs(y - s.p.y) < 0.9) && Math.hypot(s.p.x - x, s.p.z - z) < s.r * s.k * 1.12) return s; return null; }
  nearest(x: number, z: number): THREE.Vector3 | null { let b: Site | null = null, bd = Infinity; for (const s of this.near) { if (s.k < 0.4) continue; const d = Math.hypot(s.p.x - x, s.p.z - z); if (d > 3 && d < bd) { bd = d; b = s; } } return b?.p ?? null; }
  /** a random one that has water in it, for the rain's ripples */
  any(): Site | null { const s = this.near[(Math.random() * this.near.length) | 0]; return s && s.k > 0.3 && !s.mud ? s : null; }
  /** Splosh! Someone landed in it. */
  jumped(s: Site, facing: number) {
    s.wob = 1; if (this.hop.t < 0 && Math.random() < 0.28) { this.hop.t = 0; this.hop.from.copy(s.p); this.hop.a = facing + (Math.random() - 0.5) * 2.4; this.frog.visible = true; }
    this.done = this.done.filter((d) => this.t - d.t < 30 && d.s !== s); this.done.push({ s, t: this.t }); if (this.done.length >= 5) { this.done = []; this.onRow(); }
  }
}
