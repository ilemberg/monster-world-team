// What every part of the underground builds on: the scene, the rock, the lights (a few real lamps
// that glide to the nearest glowing things, so the number of lights never changes), things that
// glow by themselves, solid things, things to use, and what the child has already done here.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import type { Player } from '../../actors/player';
import { ROOM_ORIGIN, type Room, type Usable } from '../interiors';
import type { Shot } from '../../fx/rocket';
import { say, type VoiceStyle } from '../../audio/voice';
import { Kit } from '../kit';
import type { HallTools } from '../halls/hall';
import { floorAt, noise, shell } from './shape';

type World = InstanceType<R['World']>;
export const O = ROOM_ORIGIN;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
/** a repeatable dice */
export const dice = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const ease = (k: number) => k * k * (3 - 2 * k);
export const turnTo = (h: number, to: number, k: number) => h + Math.atan2(Math.sin(to - h), Math.cos(to - h)) * Math.min(1, k);

// ---------- things that glow in their own colours ----------
export const uni = { uT: { value: 0 }, uLit: { value: 0 } };
/** painted things that shine; `beat` makes them breathe slowly */
export function glowMat(k = 1, beat = 0.25, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: k, ...o });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = uni.uT; sh.uniforms.uBeat = { value: beat }; sh.vertexShader = 'varying float vPh;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      vPh = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9;
    #else
      vPh = position.x * 0.35 + position.z * 0.3;
    #endif`); sh.fragmentShader = 'varying float vPh;\nuniform float uT, uBeat;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance *= vColor.rgb * (1.0 - uBeat + uBeat * sin(uT * 1.3 + vPh));`); };
  m.customProgramCacheKey = () => 'under-glow'; return m;
}
// ---------- nothing stands between the camera and the child ----------
export const see = { uMe: { value: new THREE.Vector3() }, uSee: { value: 0 } };
/** things made of this fade out in a circle around the child when they are in the way */
export function clearView<T extends THREE.Material>(m: T): T {
  if (m.userData.see) return m; m.userData.see = true;
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r); Object.assign(sh.uniforms, see);
    sh.vertexShader = 'varying vec3 vSee;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vSee = mvPosition.xyz;`);
    sh.fragmentShader = 'varying vec3 vSee; uniform vec3 uMe; uniform float uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uSee > 0.5) { vec3 sm = (viewMatrix * vec4(uMe, 1.0)).xyz; float sl = length(sm), st = dot(vSee, sm / sl); if (st < sl - 1.0) { float sd = length(vSee - sm / sl * st) / max(0.35, st / sl); if (sd < 1.7 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.9, 1.7, sd)) discard; } }`);
  }; m.customProgramCacheKey = () => key + ':see'; return m;
}
let noiseT: THREE.DataTexture | null = null;
/** rock: r = bumps, g = cracks, b = where the glowing veins run. Repeats without a seam. */
export function rockTex() {
  if (noiseT) return noiseT; const N = 256, d = new Uint8Array(N * N * 4), r = dice(77), layers = [4, 8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, () => r()) })), seeds = Array.from({ length: 40 }, () => [r() * N, r() * N]);
  const at = (l: number, x: number, y: number) => { const { n, v } = layers[l], u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), f = ease(u - i), g = ease(w - j), q = (a: number, b: number) => v[(b % n) * n + (a % n)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 1e9, b = 1e9; for (const [sx, sy] of seeds) { let dx = Math.abs(sx - x), dy = Math.abs(sy - y); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const e = Math.sqrt(dx * dx + dy * dy); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    const h = at(0, x, y) * 0.34 + at(1, x, y) * 0.26 + at(2, x, y) * 0.2 + at(3, x, y) * 0.12 + at(4, x, y) * 0.08, k = (y * N + x) * 4, cr = Math.max(0, 1 - (b - a) / 3.2);
    d[k] = 255 * h; d[k + 1] = 255 * cr; d[k + 2] = 255 * (at(0, y, x) * 0.6 + at(1, y, x) * 0.28 + at(2, y, x) * 0.12); d[k + 3] = 255;
  }
  const t = noiseT = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.userData.keep = true; return t;
}
/** the cave's rock: bumps, cracks, thin glowing veins and tiny gems that twinkle as you walk */
export function rockMat(own = false, cracks = 1) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uN: { value: rockTex() }, uCrack: { value: cracks }, uBump: { value: cracks < 1 ? 0.8 : 1.5 } });
    sh.vertexShader = `varying vec3 vRp, vRn, vGl;\n${own ? '' : 'attribute vec3 aGlow;'}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vRp = position; vRn = normal; vGl = ${own ? 'vec3(0.0)' : 'aGlow'};`);
    sh.fragmentShader = `varying vec3 vRp, vRn, vGl; uniform sampler2D uN; uniform float uT, uLit, uCrack, uBump; vec3 rTri(vec3 p, vec3 w) { return texture2D(uN, p.zy).rgb * w.x + texture2D(uN, p.xz).rgb * w.y + texture2D(uN, p.xy).rgb * w.z; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 rw = pow(abs(normalize(vRn)), vec3(4.0)); rw /= dot(rw, vec3(1.0)); vec3 rA = rTri(vRp * 0.055, rw), rB = rTri(vRp * 0.19 + 0.37, rw); float rh = rA.r * 0.55 + rB.r * 0.45 - rB.g * 0.12 * uCrack;
        diffuseColor.rgb *= 0.34 + rh * 1.3; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.8, 1.08), smoothstep(0.45, 0.65, rA.b));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); float bx = dFdx(rh), by = dFdy(rh); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec3 gr = sign(dt) * (bx * r1 + by * r2) * uBump; normal = normalize(abs(dt) * normal + gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float vein = (1.0 - smoothstep(0.0, 0.022, abs(rA.b - 0.5 + (rB.r - 0.5) * 0.09))) * smoothstep(0.4, 0.62, rB.b); totalEmissiveRadiance += vGl * vein * (0.42 + 0.6 * uLit) * (0.75 + 0.25 * sin(uT * 0.9 + vRp.x * 0.35 + vRp.y * 0.6 + vRp.z * 0.3));
        vec3 gc = floor(vRp * 5.0); float gh = fract(sin(dot(gc, vec3(12.99, 78.23, 37.72))) * 43758.55); vec3 gf = fract(vRp * 5.0) - 0.5; totalEmissiveRadiance += (vGl + 0.25) * step(0.985, gh) * (1.0 - smoothstep(0.08, 0.2, length(gf))) * pow(0.5 + 0.5 * sin(uT * 2.0 + gh * 900.0 + dot(vViewPosition, vec3(1.7))), 6.0) * 1.6;`);
  };
  m.customProgramCacheKey = () => 'under-rock' + own; return m;
}

export interface Lamp { p: THREE.Vector3; c: THREE.Color; k: number }
export interface Zone { k: Kit; lit: Kit }
/** a world like this one but with a shape of its own (the deep sea) */
export interface World2 {
  name: string; /** what the things found here start with */ id: string; fog: [number, number]; back: number; /** sky and ground colour of the soft light, and its strength */ hemi: [number, number, number]; sun: [number, number]; env: number; /** no light from above, so nothing casts a shadow from there */ dark?: boolean;
  /** puts the ground there */ ground(U: Under): void;
}
export class Under {
  readonly scene = new THREE.Scene(); readonly root = new THREE.Group(); readonly room: Room; readonly usables: Usable[] = [];
  /** once a frame, with the child's place in the cave; and once a physics step */
  readonly steps: ((dt: number, t: number, me: THREE.Vector3) => void)[] = []; readonly ticks: ((p: Player, me: THREE.Vector3) => void)[] = [];
  readonly me = V(); t = 0; private zones = new Map<string, Zone>(); readonly body; private lamps: Lamp[] = []; private pool: { l: THREE.PointLight; on: Lamp | null; k: number }[] = [];
  readonly head = new THREE.PointLight(0xffd2a0, 26, 19, 1.6); private hemi = new THREE.HemisphereLight(0x9fb0ff, 0x4a3560, 1.15); private sun = new THREE.DirectionalLight(0xc2d2ff, 1.05);
  /** the film the camera shows now, or none */ film: (() => Shot) | null = null; skipFilm: () => void = () => {};
  /** riding: where the camera looks */ view: Room['view'] | null = null;
  /** where the child's own light hangs, from just above the head */ readonly ahead = V();
  /** how brightly the lantern tree shines, 0 to 1 */ lit = 0; private litNow = 0; private hanging = new THREE.Group();
  /** the roof above the lift stays open to look through */
  constructor(readonly RAPIER: R, readonly world: World, env: THREE.Texture | null, readonly T: HallTools, readonly own?: World2) {
    const S = this.scene; S.environment = env; S.environmentIntensity = own?.env ?? 0.12; S.background = new THREE.Color(own?.back ?? 0x0b0a1c); S.fog = new THREE.FogExp2(own?.fog[0] ?? 0x15143a, own?.fog[1] ?? 0.0085); this.root.position.copy(O); S.add(this.root);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z));
    if (own) { this.hemi.color.set(own.hemi[0]); this.hemi.groundColor.set(own.hemi[1]); this.sun.color.set(own.sun[0]); own.ground(this); }
    else { const G = shell(), rock = rockMat(); for (const g of [G.floor, G.walls, G.roof]) { const m = new THREE.Mesh(g, rock); m.receiveShadow = g !== G.roof; m.userData.keep = true; this.root.add(m); } thin.add(world.createCollider(RAPIER.ColliderDesc.trimesh(G.hard.v, G.hard.i), this.body).handle); }
    this.root.add(this.hanging);
    S.add(this.hemi, this.sun, this.sun.target, this.head); this.sun.castShadow = !own?.dark; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 70; this.sun.shadow.normalBias = 0.05; this.sun.shadow.bias = -0.0004;
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 22, 1.7); S.add(l); this.pool.push({ l, on: null, k: 0 }); }
    this.room = {
      scene: S, name: own?.name ?? 'THE UNDERGROUND', theme: 'lobby', big: true, spawn: V(O.x, O.y, O.z), usables: this.usables, items: [], held: null, grab() {}, throwHeld() {}, step() {}, camera() {}, onExit() {},
      update: (dt) => this.update(dt), shot: () => this.film?.() ?? null, skip: () => this.skipFilm(),
      dispose: () => { world.removeRigidBody(this.body); S.traverse((o) => { const m = o as THREE.Mesh; if ((m.isMesh || (m as unknown as THREE.Points).isPoints) && !m.userData.keep) { m.geometry.dispose(); for (const q of [m.material].flat() as THREE.MeshStandardMaterial[]) { if (q.map && !q.map.userData.keep) q.map.dispose(); q.dispose(); } } }); },
    };
    const self = this as Under; Object.defineProperty(this.room, 'view', { get: () => self.view ?? undefined }); Object.assign(this.room, { under: this, tick: (p: Player) => { const m = this.place(p); for (const f of this.ticks) f(p, m); } });
  }
  private place(p: Player) { const q = p.position; return this.me.set(q.x - O.x, q.y - O.y, q.z - O.z); }
  // ---------- building ----------
  /** the still things of one chamber: painted ones and shining ones, each drawn in one go */
  zone(name: string): Zone { let z = this.zones.get(name); if (!z) this.zones.set(name, (z = { k: new Kit(), lit: new Kit() })); return z; }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), this.body); thin.add(c.handle); return c; }
  round(x: number, y: number, z: number, r: number, hh: number) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z), this.body); thin.add(c.handle); return c; }
  /** a glowing thing that also throws its light around when the child is near */
  lamp(x: number, y: number, z: number, color: number, k = 1): Lamp { const l = { p: V(x, y, z), c: new THREE.Color(color), k }; this.lamps.push(l); return l; }
  mesh(parent: THREE.Object3D, k: Kit, m: THREE.Material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(k.geo(), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
  /** things hanging from the roof: out of the way when the camera rises above them */
  hang(k: Kit, m: THREE.Material) { const o = this.mesh(this.hanging, k, m); o.castShadow = false; return o; }
  use(p: THREE.Vector3, reach: number, verb: string | (() => string), use: () => void, name?: string): Usable { const u: Usable = { p: p.clone().add(O), reach, verb: typeof verb === 'string' ? () => verb : verb, use, name }; this.usables.push(u); return u; }
  // ---------- what happens ----------
  has(id: string) { return !!this.T.learner()?.p.found?.includes((this.own?.id ?? 'under:') + id); }
  /** keep it for good; true the first time */
  find(id: string) { const L = this.T.learner(); if (!L) return true; const f = (L.p.found ??= []); const k = (this.own?.id ?? 'under:') + id; if (f.includes(k)) return false; f.push(k); L.save(); return true; }
  get easy() { return this.T.learner()?.track === 'reading'; }
  burst(p: THREE.Vector3, n = 24, c?: number[], v = 3, s = 0.1, g = -3) { this.T.sp.burst(p.clone().add(O), n, c, v, s, g); }
  tell(face: string, text: string, voice?: VoiceStyle, secs = Math.min(8, 2.6 + text.length / 17)) { this.T.ui.toast(`${face} ${text}`, secs); void say(text, voice ?? { pitch: 1.1, rate: 1 }); }
  finish() {
    const still = clearView(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })), glow = clearView(glowMat(0.9, 0.18));
    for (const z of this.zones.values()) for (const [k, m] of [[z.k, still], [z.lit, glow]] as [Kit, THREE.Material][]) if ((k as unknown as { parts: unknown[] }).parts.length) { const o = this.mesh(this.root, k, m); if (m === glow) o.castShadow = false; }
    return this.room;
  }
  private update(dt: number) {
    this.t += dt; uni.uT.value = this.t; const me = this.place(this.T.player), cam = this.T.cam.camera.position; this.litNow += (this.lit - this.litNow) * Math.min(1, dt * 0.8); uni.uLit.value = this.litNow; const L = this.litNow;
    this.hemi.intensity = (this.own?.hemi[2] ?? 1.05) + L * 0.75; this.sun.intensity = (this.own?.sun[1] ?? 0.95) + L * 0.7; this.sun.position.set(O.x + me.x + 9, O.y + me.y + 38, O.z + me.z + 12); this.sun.target.position.set(O.x + me.x, O.y + me.y, O.z + me.z);
    this.head.position.set(O.x + me.x + this.ahead.x, O.y + me.y + 4.4 + this.ahead.y, O.z + me.z + this.ahead.z); see.uMe.value.set(O.x + me.x, O.y + me.y + 1, O.z + me.z); see.uSee.value = this.film || this.view ? 0 : 1; this.hanging.visible = cam.y - O.y < me.y + 9;
    for (const f of this.steps) f(dt, this.t, me);
    // the four lamps go to the four nearest glowing things; a lamp fades out before it moves
    const near = this.lamps.filter((l) => l.k > 0.02).map((l) => ({ l, d: (l.p.x - me.x) ** 2 + (l.p.z - me.z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, 4).map((q) => q.l), free = near.filter((l) => !this.pool.some((q) => q.on === l));
    for (const q of this.pool) { const stay = q.on && near.includes(q.on); q.k += ((stay ? 1 : 0) - q.k) * Math.min(1, dt * 4); if (!stay && q.k < 0.04 && free.length) { q.on = free.shift()!; q.k = 0; } if (q.on) { q.l.position.copy(q.on.p).add(O); q.l.color.copy(q.on.c); q.l.intensity = q.k * q.on.k * 60 * (0.9 + 0.1 * Math.sin(this.t * 2.1 + q.on.p.x)); } }
  }
}
export { floorAt, noise };
