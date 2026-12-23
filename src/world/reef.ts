// The world under the sea: sunlight dancing on the sand, light beams, glowing corals and
// anemones, a kelp forest, glowing crystal arches that lead to Bubble Town where the sea
// monsters live, a sunken pirate ship with a friendly octopus, giant clams with pearls,
// gliding rays, swarms of fish and a turtle to ride. Nearly everything that moves here is moved
// by the graphics card, so it stays light.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { R } from '../engine/physics';
import type { Sparkles } from '../fx/sparkles';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import { Kit, signTex } from './kit';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
type Floor = (x: number, z: number) => number | null;
/** a circle on the sea floor where nothing grows */
export interface Bare { x: number; z: number; r: number }
export const inBare = (l: readonly Bare[], x: number, z: number) => l.some((q) => Math.hypot(x - q.x, z - q.z) < q.r);
export const TOWN = { x: 78, z: 668 }, WRECK = { x: 10, z: 652 };
let seed = 4711; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd(), pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0];
const REEF = [0xff5ca8, 0xff7a3d, 0xffc928, 0xa77bff, 0x36e0d0, 0xff5470, 0x8fe04a, 0x4aa8ff];

const uT = { value: 0 };
/** how high the water is that makes ripples of light on everything below it */
const uTop = { value: -1.3 };
/** where the child is: what grows between the child and the camera draws itself in (w = 1) */
const uSee = { value: new THREE.Vector4(0, 0, 0, 0) };
/** every school of fish knows these two: where the child swims (they dart aside) and where there is food (they all come); w = how strong */
export const uKid = { value: new THREE.Vector4(0, -900, 0, 0) }, uFood = { value: new THREE.Vector4(0, -900, 0, 0) };
/** Sun ripples on everything below the waves; `sway` bends tall soft things, `glow` lets them shine by themselves. */
export function seaLit(m: THREE.MeshStandardMaterial, o: { sway?: number; glow?: number; /** a fish that wags its tail */ wag?: number } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT; sh.uniforms.uSee = uSee; sh.uniforms.uTop = uTop; sh.uniforms.uBend = { value: o.sway ?? 0 }; sh.uniforms.uOwn = { value: o.glow ?? 0.12 }; sh.uniforms.uWag = { value: o.wag ?? 0 }; // numbers, not text: one program for all of them
    sh.vertexShader = 'uniform float uT, uBend, uWag; uniform vec4 uSee; varying vec3 vSea;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        { vec3 ip = instanceMatrix[3].xyz, ca = cameraPosition; vec2 ab = uSee.xz - ca.xz; float iu = dot(ip.xz - ca.xz, ab) / max(0.01, dot(ab, ab)), id = length(ip.xz - ca.xz - ab * clamp(iu, 0.0, 1.0)), iy = mix(ca.y, uSee.y, clamp(iu, 0.0, 1.0)) - ip.y; transformed *= 1.0 - uSee.w * (1.0 - smoothstep(1.0, 2.1, id)) * step(iu, 0.94) * step(-0.08, iu) * (1.0 - smoothstep(5.0, 8.0, iy)); }
        #endif
        ${o.sway ? `{ float h = max(0.0, position.y); vec3 at = vec3(0.0);
          #ifdef USE_INSTANCING
          at = instanceMatrix[3].xyz;
          #endif
          float ph = at.x * 0.5 + at.z * 0.3; transformed.x += sin(uT * 1.1 + ph + h * 0.5) * uBend * h; transformed.z += cos(uT * 0.8 + ph + h * 0.4) * uBend * 0.7 * h; }` : ''}${o.wag ? 'transformed.x += sin(uT * 8.0 + modelMatrix[3].x * 0.6 + modelMatrix[3].z * 0.4 + position.z * 3.2) * uWag * max(0.0, 0.22 - position.z);' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        w = instanceMatrix * w;
        #endif
        vSea = (modelMatrix * w).xyz; }`);
    sh.fragmentShader = `uniform float uT, uOwn, uTop; varying vec3 vSea;
      float seaRip(vec2 p){ float t = uT * 0.55; vec2 i = p; float c = 1.0; for (int n = 0; n < 3; n++) { float k = t * (1.0 - 3.2 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + k) * 200.0), p.y / (cos(i.y + k) * 200.0))); } c /= 3.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0); }
      ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float d = uTop - vSea.y; if (d > 0.0) { vec2 q = mod(vSea.xz * 0.9, 6.28318) - 250.0; float r = min(1.6, seaRip(q)); vec3 up = normalize(cross(dFdx(vSea), dFdy(vSea)));
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.75, 1.0, 0.95) * r * smoothstep(0.0, 1.0, d) * exp(-d * 0.05) * (0.25 + 0.75 * abs(up.y)) * 2.4 + diffuseColor.rgb * uOwn; } }`);
  };
  m.customProgramCacheKey = () => `sea|${o.sway ? 1 : 0}${o.wag ? 'w' : ''}`;
  return m;
}
const mat = (o: THREE.MeshStandardMaterialParameters = {}, s: { sway?: number; glow?: number } = {}) => seaLit(new THREE.MeshStandardMaterial({ roughness: 0.7, ...o }), s);

/** Many fish, each swimming its own ring; the graphics card does all the swimming. */
export function swarm(parent: THREE.Object3D, geo: THREE.BufferGeometry, list: { c: THREE.Vector3; r: number; sp: number; ph: number; dy: number; s: number; col: number }[], wag: number) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), im = new THREE.InstancedMesh(geo, m, list.length), A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 4), c = new THREE.Color(), id = new THREE.Matrix4();
  list.forEach((f, i) => { A.set([f.c.x, f.c.y, f.c.z, f.r], i * 4); B.set([f.sp, f.ph, f.dy, f.s], i * 4); im.setMatrixAt(i, id); im.setColorAt(i, c.set(f.col)); });
  geo.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT; sh.uniforms.uKid = uKid; sh.uniforms.uFood = uFood;
    sh.vertexShader = 'uniform float uT; uniform vec4 uKid, uFood; attribute vec4 aA; attribute vec4 aB;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `float an = uT * aB.x / max(aA.w, 1.0) + aB.y, dr = sign(aB.x), rad = aA.w * (0.8 + 0.2 * sin(uT * 0.37 + aB.y * 3.0));
        vec2 fw = vec2(-sin(an), cos(an)) * dr; vec3 fp = aA.xyz + vec3(cos(an) * rad, sin(uT * 0.8 + aB.y * 5.0) * aB.z, sin(an) * rad);
        { float go = uFood.w * step(aA.w, 10.0) * smoothstep(24.0, 12.0, distance(fp, uFood.xyz)), q = uT * (1.5 + fract(aB.y * 3.7)) * dr + aB.y * 5.0, w = 0.8 + 2.4 * fract(aB.y * 7.13);
          fp = mix(fp, uFood.xyz + vec3(cos(q) * w, (fract(aB.y * 11.3) - 0.5) * 2.2, sin(q) * w), go); fw = normalize(mix(fw, vec2(-sin(q), cos(q)) * dr, go) + 1e-4);
          vec3 aw = fp - uKid.xyz; float kd = max(0.2, length(aw)), kp = uKid.w * smoothstep(3.4, 0.7, kd); fp += aw / kd * kp * 2.0; fw = normalize(mix(fw, aw.xz / kd, kp * 0.8) + 1e-4); }
        mat3 tn = mat3(fw.y, 0.0, -fw.x, 0.0, 1.0, 0.0, fw.x, 0.0, fw.y);
        vec3 objectNormal = tn * vec3(normal);`)
      .replace('#include <begin_vertex>', `vec3 pq = position * aB.w * smoothstep(1.2 + aB.w * 0.3, 3.0 + aB.w * 1.6, distance(fp, cameraPosition)); // a fish right in front of the camera makes itself small
        pq.x += sin(uT * 9.0 + aB.y * 7.0 + position.z * 3.0) * ${wag.toFixed(2)} * aB.w * max(0.0, 0.3 - position.z);
        vec3 transformed = tn * pq + fp;`);
  };
  im.frustumCulled = false; parent.add(im); return im;
}
/** colour a geometry's vertices with a function of position */
export function tint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number) { const h = g.index ? g.toNonIndexed() : g, p = h.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i))).toArray(a, i * 3); h.setAttribute('color', new THREE.BufferAttribute(a, 3)); h.deleteAttribute('uv'); return h; }

/** a little fish with stripes, big eyes and fins */
export function fishGeo(light = false) {
  const body = tint(new THREE.SphereGeometry(0.22, light ? 7 : 12, light ? 9 : 18).rotateX(Math.PI / 2).scale(0.5, 0.95, 1.5), (x, y, z) => (Math.abs(z - 0.06) < 0.035 || Math.abs(z + 0.17) < 0.03 ? 0xffffff : y < -0.1 ? 0xfff2d8 : 0xe8e0e0));
  const eyes = [-1, 1].flatMap((s) => [tint(new THREE.SphereGeometry(0.055, light ? 5 : 8, light ? 4 : 6).translate(s * 0.075, 0.05, 0.2), () => 0xffffff), tint(new THREE.SphereGeometry(0.032, light ? 4 : 6, light ? 3 : 5).translate(s * 0.108, 0.05, 0.215), () => 0x0a0a18)]);
  return mergeGeometries([body, ...eyes, tint(new THREE.ConeGeometry(0.19, 0.28, 3).scale(0.2, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.42), () => 0xffe9b8), tint(new THREE.ConeGeometry(0.12, 0.22, 3).scale(0.25, 1, 1.3).translate(0, 0.27, -0.02), () => 0xffe9b8)])!;
}

/** thin, shiny and rainbow coloured */
export const soapBubble = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); vP = position; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); vec3 c = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + vP.y * 0.7 + vP.x * 0.3 + uT * 0.6); gl_FragColor = vec4(mix(vec3(0.4, 0.9, 1.0), c, 0.5) * (f * 0.9 + 0.05), 1.0); }' });

export class Reef {
  readonly group = new THREE.Group();
  /** what only shows while the camera is under water */
  private wet = new THREE.Group();
  readonly usables: Usable[] = [];
  onPearl: (n: number) => void = () => {};
  /** the child is on the turtle */
  riding = false;
  private turtle: { g: THREE.Group; fins: THREE.Object3D[]; yaw: number };
  private clams: { p: THREE.Vector3; lid: THREE.Object3D; pearl: THREE.Object3D; open: number; full: number; u: Usable }[] = [];
  private folk: { m: any; tail: THREE.Object3D; ph: number; r: number; y: number; talk: number; u: Usable; name: string; seed: number }[] = [];
  private arms: THREE.Object3D[][] = []; private inky!: THREE.Group; private inkyU!: Usable; private inkyT = 0;
  private t = 0; private cool = 0; private swims: THREE.Object3D[] = [];
  /** the sea has sunk to this height; with `low` nothing swims here any more */
  dry(y: number, low: boolean) { uTop.value = y - 0.05; for (const o of this.swims) o.visible = !low; this.turtle.g.visible = !low; for (const f of this.folk) f.m.g.visible = !low; this.away = low; } private away = false;
  private plants: { im: THREE.InstancedMesh; m: THREE.Matrix4[] }[] = [];
  /** nothing grows in these circles (a place of a mission); an empty list: everything as before */
  bare(l: readonly Bare[]) { const no = new THREE.Matrix4().makeScale(0, 0, 0); for (const p of this.plants) { p.m.forEach((m, i) => p.im.setMatrixAt(i, inBare(l, m.elements[12], m.elements[14]) ? no : m)); p.im.instanceMatrix.needsUpdate = true; } }
  private beams: THREE.Mesh; private dome!: THREE.Mesh;

  constructor(parent: THREE.Object3D, RAPIER: R, world: World, private floor: Floor, private top: number, private sp: Sparkles) {
    parent.add(this.group); this.group.add(this.wet); this.wet.visible = false;
    const g = this.group, F = (x: number, z: number) => floor(x, z) ?? -12;
    const block = (r: number, h: number, x: number, y: number, z: number) => world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z));
    const busy = (x: number, z: number, d = 0) => Math.hypot(x - TOWN.x, z - TOWN.z) < 21 + d || Math.hypot(x - WRECK.x, z - WRECK.z) < 13 + d;
    this.corals(F, busy);
    // ---------- crystal arches: a glowing path from the dock down to Bubble Town ----------
    {
      const k = new Kit(), gl = new Kit(), path: [number, number, number][] = [[42, 586, 0.2], [46, 602, 0.3], [52, 618, 0.45], [59, 633, 0.5], [66, 647, 0.5]];
      path.forEach(([x, z, ry], n) => {
        const y = F(x, z); k.origin(x, y, z, ry); gl.origin(x, y, z, ry);
        for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, s = 0.95 + rnd() * 0.5; k.add(new THREE.DodecahedronGeometry(s, 0), pick([0x5d5a8c, 0x6d5f96, 0x4c6a92]), Math.cos(a) * 4.2, Math.sin(a) * 4.8 - 0.3, rr(-0.3, 0.3), { rx: rnd() * 3, ry: rnd() * 3 }); }
for (let i = 0; i < 26; i++) { const a = 0.15 + rnd() * (Math.PI - 0.3), q = i % 3, c = pick([0xff6ad5, 0x5ce1ff, 0xb08cff, 0x7dffb0]), h = rr(0.7, 1.5), r = q ? rr(3.7, 4.7) : 3.1, zz = q === 1 ? 0.95 : q === 2 ? -0.95 : rr(-0.5, 0.5); gl.add(new THREE.ConeGeometry(0.17, h, 5), c, Math.cos(a) * r, Math.sin(a) * r * 1.14 - 0.25, zz, q ? { rx: (q === 1 ? 1 : -1) * rr(0.9, 1.6), rz: rr(-0.6, 0.6) } : { rz: a + Math.PI / 2 }); }
        void n;
      });
      const rock = k.mesh(g); rock.material = mat({ vertexColors: true }); this.glow(gl);
    }
    this.town(F, block); this.wreck(F, RAPIER, world);
    // ---------- giant clams with a pearl ----------
    [[30, 612], [92, 634], [58, 690], [-14, 628], [112, 662]].forEach(([x, z]) => {
      const c = new THREE.Group(), y = F(x, z); c.position.set(x, y, z); c.rotation.y = rnd() * 6; g.add(c);
      const shell = () => { const s = new THREE.SphereGeometry(1.3, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), r = 1 + 0.07 * Math.cos(a * 11) * (1 - p.getY(i) / 1.3); p.setX(i, p.getX(i) * r * 1.15); p.setZ(i, p.getZ(i) * r); p.setY(i, p.getY(i) * 0.55); } s.computeVertexNormals(); return tint(s, (px, py, pz) => (Math.cos(Math.atan2(px, pz) * 11) > 0.2 ? 0xc59bff : 0x8f6fe0)); };
      const sm = mat({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 }, { glow: 0.2 });
      const low = new THREE.Mesh(shell().rotateX(Math.PI), sm); low.position.y = 0.55; c.add(low);
      const soft = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 8), mat({ color: 0xff8fc7 }, { glow: 0.3 })); soft.scale.set(1.1, 0.25, 0.95); soft.position.y = 0.55; c.add(soft);
      const lid = new THREE.Group(); lid.position.set(0, 0.6, -1.15); c.add(lid); const up = new THREE.Mesh(shell(), sm); up.position.z = 1.15; lid.add(up);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff3ff, roughness: 0.15, metalness: 0.2, emissive: 0xffc8f4, emissiveIntensity: 0.7 })); pearl.position.y = 0.95; c.add(pearl);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); e.position.set(s * 0.45, 0.62, 2.35); up.add(e); e.position.set(s * 0.5, 0.45, 1.0); const q = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1b1b2f })); q.position.z = 0.14; e.add(q); }
      const cl: any = { p: c.position, lid, pearl, open: 0, full: 0 };
      cl.u = { p: new THREE.Vector3(x, y + 2.6, z), reach: 3, verb: () => 'Take the pearl', use: () => { cl.full = 60; pearl.visible = false; sp.burst(c.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 40, [0xffffff, 0xffc8f4, 0x9fe8ff], 3, 0.12, 1.5); this.onPearl(5); this.speak(pick(['My pearl! Okay, you can have it.', 'A pearl for you! Blub!']), 9, 0.6); } };
      this.clams.push(cl);
    });
    // ---------- the turtle you can ride ----------
    {
      const t = new THREE.Group(), k = new Kit(), S = 0x4fb06a, H = 0x7a5a3a, L = 0xc9a05a; g.add(t);
      k.add(new THREE.SphereGeometry(1.25, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), H, 0, 0.1, 0, { sx: 0.95, sy: 0.55, sz: 1.2 }); k.ball(1.15, 0xf0dca0, 0, 0.08, 0, { sx: 0.95, sy: 0.25, sz: 1.2 });
      for (const [x, z, r] of [[0, 0, 0.42], [0, 0.78, 0.34], [0, -0.78, 0.34], [0.6, 0.4, 0.32], [-0.6, 0.4, 0.32], [0.6, -0.42, 0.32], [-0.6, -0.42, 0.32]]) k.cyl(r * 0.75, r, 0.1, L, x, 0.1 + 0.69 * Math.sqrt(Math.max(0, 1 - (x / 1.19) ** 2 - (z / 1.5) ** 2)), z, { rz: -x * 0.6, rx: z * 0.45 }, 6);
      k.ball(0.42, S, 0, 0.22, 1.85, { sz: 1.15 }); k.cyl(0.22, 0.28, 0.6, S, 0, 0.12, 1.4, { rx: Math.PI / 2 }); k.cone(0.14, 0.4, S, 0, 0.05, -1.65, { rx: -Math.PI / 2 });
      for (const s of [-1, 1]) { k.ball(0.17, 0xffffff, s * 0.24, 0.42, 2.08); k.ball(0.085, 0x1b1b2f, s * 0.26, 0.43, 2.21); k.ball(0.06, 0xff8fa8, s * 0.32, 0.18, 2.18); }
      k.add(new THREE.TorusGeometry(0.14, 0.025, 6, 12, Math.PI), 0x27523a, 0, 0.14, 2.32, { rz: Math.PI });
      const b = k.mesh(t); b.material = mat({ vertexColors: true, roughness: 0.5 });
      const fins: THREE.Object3D[] = []; for (const [x, z, l] of [[1, 0.85, 1.5], [-1, 0.85, 1.5], [0.8, -0.95, 0.8], [-0.8, -0.95, 0.8]]) { const h = new THREE.Group(); h.position.set(x, 0.05, z); t.add(h); const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8).scale(l * 0.55, 0.09, 0.34).translate(Math.sign(x) * l * 0.5, 0, 0).rotateY(Math.sign(x) * 0.45), b.material); (f as THREE.Mesh).geometry = tint(f.geometry, () => S); h.add(f); fins.push(h); }
      t.position.set(36, F(36, 598) + 2.5, 598); this.turtle = { g: t, fins, yaw: 0 };
      this.usables.push({ p: new THREE.Vector3(), reach: 4, verb: () => 'Ride the turtle', name: 'turtle', use: () => { this.riding = true; this.speak('Hop on, little one! Hold tight!', 33, 1.4); } });
    }
    // ---------- swarms, little reef fish and gliding rays ----------
    const fish = fishGeo();
    const list: Parameters<typeof swarm>[2] = [];
    for (let k = 0; k < 13; k++) { const x = k < 4 ? rr(30, 70) : rr(-60, 170), z = k < 4 ? rr(590, 640) : rr(580, 760), y = F(x, z); if (y > top - 4) continue; const c = new THREE.Vector3(x, rr(y + 2.5, Math.min(top - 1.5, y + 7)), z), col = pick(REEF), r = rr(3, 8), sp = rr(1.4, 2.6) * (rnd() < 0.5 ? -1 : 1), a = rnd() * 6; for (let i = 0; i < 26; i++) list.push({ c: c.clone().add(new THREE.Vector3(0, rr(-0.9, 0.9), 0)), r: r + rr(-0.9, 0.9), sp, ph: a + rr(0, 1.7), dy: 0.5, s: rr(0.7, 1.1), col }); }
    for (let i = 0; i < 130; i++) { const x = rr(0, 130), z = rr(600, 720), y = F(x, z); if (y > top - 3) continue; list.push({ c: new THREE.Vector3(x, y + rr(0.6, 2.6), z), r: rr(0.8, 2.4), sp: rr(0.4, 1.2) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6, dy: 0.3, s: rr(0.8, 1.7), col: pick(REEF) }); }
    this.swims.push(swarm(g, fish, list, 0.35));
    // rays: wide flapping wings (the wag moves them sideways, the wings beat in the next shader line)
    {
      const wing: THREE.BufferGeometry = new THREE.SphereGeometry(1, 28, 10).scale(2.3, 0.16, 1.25); { const p = wing.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - Math.abs(p.getX(i)) / 3.4) - Math.abs(p.getX(i)) * 0.35 + 0.3); wing.computeVertexNormals(); }
      const ray = mergeGeometries([tint(wing, (x, y) => (y < -0.01 ? 0xe8f2ff : (Math.sin(x * 9) * Math.cos(x * 5) > 0.5 ? 0x8fd0ff : 0x3a5fae))), tint(new THREE.CylinderGeometry(0.03, 0.07, 2.4, 6).rotateX(Math.PI / 2).translate(0, 0, -1.9), () => 0x2b4788), ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.13, 10, 8).translate(s * 0.38, 0.14, 1.1), (x, y, z) => (z > 1.17 ? 0x111122 : 0xffffff)))])!;
      const im = this.swims[1] = swarm(g, ray, [0, 1, 2, 3].map((i) => ({ c: new THREE.Vector3([60, 95, 20, 130][i], top - 3 - (i % 2) * 1.6, [630, 680, 660, 640][i]), r: 16 + i * 4, sp: (i % 2 ? -1 : 1) * 2.6, ph: i * 2, dy: 0.7, s: 1 + (i % 3) * 0.25, col: [0xffffff, 0xffc0f0, 0xffffff, 0xc0ffe8][i] })), 0.02);
      const m = im.material as THREE.MeshStandardMaterial, was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('vec3 pq = position * aB.w;', 'vec3 pq = position * aB.w; pq.y += sin(uT * 2.2 + aB.y - abs(position.x) * 0.9) * position.x * position.x * 0.13 * aB.w;'); }; m.customProgramCacheKey = () => 'ray';
    }
    // ---------- only under water: light beams and drifting specks, all round the camera ----------
    {
      const parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 5 + rnd() * 26, w = rr(0.7, 2.4), p = new THREE.PlaneGeometry(w, 26, 1, 1).translate(0, -13, 0).rotateZ(0.28).rotateY(rr(-0.5, 0.5)).translate(Math.cos(a) * d, 0, Math.sin(a) * d); const n = p.attributes.position.count, f = new Float32Array(n).fill(rnd() * 6); p.setAttribute('aP', new THREE.BufferAttribute(f, 1)); parts.push(p); }
      this.beams = new THREE.Mesh(mergeGeometries(parts)!, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT }, vertexShader: 'attribute float aP; varying vec2 vU; varying float vP; varying float vD; void main(){ vU = uv; vP = aP; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uT; varying vec2 vU; varying float vP; varying float vD; void main(){ float x = 1.0 - abs(vU.x * 2.0 - 1.0); float a = x * x * smoothstep(0.0, 0.85, vU.y) * (0.55 + 0.45 * sin(uT * 0.7 + vP * 5.0)) * smoothstep(1.5, 7.0, vD); gl_FragColor = vec4(vec3(0.55, 0.95, 1.0) * a * 0.2, 1.0); }' }));
      this.beams.frustumCulled = false; this.beams.renderOrder = 6; this.wet.add(this.beams);
      const n = 420, P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = rnd() * 24; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; bool b = position.x > 20.0; p.y += uT * (b ? 1.6 : 0.12); p.x += sin(uT * (b ? 3.0 : 0.4) + position.z) * 0.3; p = cameraPosition + mod(p - cameraPosition, 24.0) - 12.0; vec4 m = viewMatrix * vec4(p, 1.0); float d = -m.z; vA = smoothstep(0.6, 2.0, d) * smoothstep(12.0, 6.0, d) * (b ? 0.9 : 0.5 + 0.5 * sin(uT * 2.0 + position.y * 9.0)); if (p.y > -1.6) vA = 0.0; gl_PointSize = (b ? 60.0 : 22.0) / max(d, 0.5); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.6, 1.0, 0.95) * vA * (0.35 * (1.0 - r) + 0.5 * smoothstep(0.7, 0.95, r) * step(r, 1.0)), 1.0); }' }));
      pts.frustumCulled = false; pts.renderOrder = 6; this.wet.add(pts);
    }
  }
  private glow(k: Kit, parent: THREE.Object3D = this.group) { const m = new THREE.Mesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.75 })); const mt = m.material as THREE.MeshStandardMaterial; mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; mt.customProgramCacheKey = () => 'seaglow'; parent.add(m); return m; }

  private corals(F: (x: number, z: number) => number, busy: (x: number, z: number, d?: number) => boolean) {
    const branch = mergeGeometries([[0, 0, 0, 0, 0.17, 1.5], [0.05, 0.7, 0.6, 0.2, 0.12, 1.0], [-0.05, 0.6, -0.65, 0.5, 0.12, 1.05], [0, 1.0, 0.2, -0.7, 0.1, 0.8], [0, 1.1, -0.3, 0.7, 0.09, 0.7], [0.45, 1.2, 0.2, -0.3, 0.07, 0.6], [-0.5, 1.2, -0.1, 0.3, 0.07, 0.6]].map(([x, y, rz, rx, r, h]) => mergeGeometries([new THREE.CylinderGeometry(r * 0.75, r, h, 7), new THREE.SphereGeometry(r * 0.9, 7, 5).translate(0, h / 2, 0)])!.translate(0, h / 2, 0).rotateZ(rz).rotateX(rx).translate(x, y, 0)))!;
    const brain = new THREE.SphereGeometry(0.85, 22, 14); { const p = brain.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.07 * Math.sin(v.x * 14 + Math.sin(v.z * 9) * 2); p.setXYZ(i, v.x * k, v.y * 0.72 * k, v.z * k); } brain.computeVertexNormals(); }
    const fan = mergeGeometries([new THREE.CylinderGeometry(0.06, 0.1, 0.5, 6).translate(0, 0.2, 0), ...[-0.9, -0.55, -0.2, 0.2, 0.55, 0.9].map((a) => new THREE.CylinderGeometry(0.02, 0.05, 1.7, 5).translate(0, 0.85, 0).rotateZ(a).translate(0, 0.35, 0)), ...[0.7, 1.1, 1.5].map((r) => new THREE.TorusGeometry(r, 0.03, 4, 18, 1.9).rotateZ(Math.PI / 2 - 0.95).translate(0, 0.35, 0))].map((q) => (q.index ? q.toNonIndexed() : q)))!;
    const tubes = mergeGeometries([[0, 0, 1.5, 0.22], [0.38, 0.1, 1.1, 0.19], [-0.3, 0.25, 1.25, 0.2], [0.05, -0.38, 0.85, 0.18], [-0.35, -0.25, 0.7, 0.16]].map(([x, z, h, r]) => new THREE.LatheGeometry([[r * 0.7, 0], [r, h * 0.5], [r * 1.15, h], [r * 0.8, h + 0.02], [r * 0.7, h - 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 12).translate(x, 0, z)))!;
    const table = mergeGeometries([new THREE.CylinderGeometry(0.16, 0.26, 0.7, 8).translate(0, 0.35, 0), new THREE.CylinderGeometry(1.35, 0.7, 0.18, 16).translate(0, 0.78, 0), new THREE.CylinderGeometry(0.8, 0.45, 0.14, 14).translate(0.3, 1.15, 0.2), new THREE.CylinderGeometry(0.1, 0.12, 0.4, 7).translate(0.3, 0.98, 0.2)])!;
    const anem = mergeGeometries([new THREE.CylinderGeometry(0.45, 0.55, 0.35, 14).translate(0, 0.17, 0), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.08 + 0.4 * Math.sqrt(i / 26); return mergeGeometries([new THREE.CylinderGeometry(0.035, 0.055, 0.7, 5), new THREE.SphereGeometry(0.065, 6, 5).translate(0, 0.36, 0)])!.translate(0, 0.35, 0).rotateZ(-Math.cos(a) * r * 1.3).rotateX(Math.sin(a) * r * 1.3).translate(Math.cos(a) * r, 0.33, Math.sin(a) * r); })])!;
    const star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.2 : 0.55; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, 0.08, 0); })();
    const rock = new THREE.IcosahedronGeometry(1, 1); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.3 + p.getZ(i) * 4.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } rock.computeVertexNormals(); }
    const weed = mergeGeometries([0, 2.1, 4.2].map((a) => { const p = new THREE.PlaneGeometry(0.34, 2.6, 1, 7).translate(0, 1.3, 0), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i) / 2.6; q.setX(i, q.getX(i) * (1 - v * v * 0.9)); } return p.rotateY(a).translate(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25); }))!;
    const kelp = mergeGeometries([new THREE.CylinderGeometry(0.04, 0.07, 1, 5, 12).translate(0, 0.5, 0), ...Array.from({ length: 16 }, (_, i) => new THREE.PlaneGeometry(0.75, 0.05, 3, 1).translate(0.42, 0, 0).rotateZ(0.05).rotateY(i * 2.4).translate(0, 0.06 + i * 0.058, 0))])!;
    type Kind = 'branch' | 'brain' | 'fan' | 'tubes' | 'table' | 'anem' | 'star' | 'rock' | 'weed' | 'kelp';
    const geos: Record<Kind, THREE.BufferGeometry> = { branch, brain, fan, tubes, table, anem, star, rock, weed, kelp }, tall: Record<Kind, number> = { branch: 2.2, brain: 0.7, fan: 2.1, tubes: 1.6, table: 1.3, anem: 1.1, star: 0.2, rock: 0.8, weed: 2.7, kelp: 1 };
    const lists = {} as Record<Kind, { m: THREE.Matrix4; c: number }[]>; (Object.keys(geos) as Kind[]).forEach((k) => (lists[k] = []));
    const put = (k: Kind, x: number, z: number, s: number, c: number) => { const y = F(x, z); s = Math.min(s, (this.top - y - 0.7) / tall[k]); if (s < 0.3) return; lists[k].push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.08, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(s, s, s)), c }); };
    // little gardens: a rock or two with corals crowded round them, thick near the path and the town, thin far out
    for (let k = 0; k < 330; k++) {
      const near = k < 200, x = near ? rr(-20, 135) : rr(-150, 380), z = near ? rr(578, 730) : rr(500, 860), y = F(x, z); if (y > this.top - 3 || busy(x, z, -1)) continue;
      const path = Math.abs(x - (40 + Math.max(0, z - 580) * 0.36)) < 5 && z < 655; if (path) continue;
      const cols = [pick(REEF), pick(REEF), pick(REEF)];
      if (rnd() < 0.7) put('rock', x, z, rr(0.8, 2.6), pick([0x6a6f96, 0x7d6f8e, 0x5a7a8e]));
      for (let i = 0, n = 5 + ((rnd() * 7) | 0); i < n; i++) { const a = rnd() * 6.28, d = rr(0.8, 3.6), q = rnd(), kind: Kind = q < 0.24 ? 'branch' : q < 0.38 ? 'brain' : q < 0.52 ? 'fan' : q < 0.68 ? 'tubes' : q < 0.78 ? 'table' : q < 0.92 ? 'anem' : 'star'; put(kind, x + Math.cos(a) * d, z + Math.sin(a) * d, rr(0.6, 1.5) * (kind === 'star' ? 0.6 : 1), pick(cols)); }
      if (rnd() < 0.6) for (let i = 0; i < 4; i++) put('weed', x + rr(-4, 4), z + rr(-4, 4), rr(0.5, 1.2), pick([0x2fae54, 0x58c84a, 0x1f9a78]));
    }
    for (let k = 0; k < 500; k++) { const x = rr(-160, 420), z = rr(470, 900); if (F(x, z) < this.top - 2.5 && !busy(x, z, -4)) put('weed', x, z, rr(0.5, 1.2), pick([0x2fae54, 0x58c84a, 0x1f9a78])); }
    // the kelp forest, tall as houses
    for (let k = 0; k < 230; k++) { const x = rr(112, 175), z = rr(585, 690), y = F(x, z); if (busy(x, z)) continue; const h = Math.min(this.top - y - 0.9, rr(6, 13)); if (h < 3) continue; lists.kelp.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6, 0)), new THREE.Vector3(1.2, h, 1.2)), c: pick([0x6a8a2a, 0x7fa03a, 0x4f8a3a]) }); }
    const c = new THREE.Color();
    for (const k of Object.keys(lists) as Kind[]) {
      const L = lists[k]; if (!L.length) continue;
      const soft = k === 'weed' ? 0.12 : k === 'anem' ? 0.13 : k === 'fan' ? 0.03 : k === 'kelp' ? 0.7 : 0;
      const im = new THREE.InstancedMesh(geos[k], mat({ side: soft ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.65 }, { sway: soft, glow: k === 'rock' ? 0.03 : k === 'weed' || k === 'kelp' ? 0.1 : 0.32 }), L.length);
      L.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, c.set(o.c)); }); im.computeBoundingSphere(); this.group.add(im); this.plants.push({ im, m: L.map((o) => o.m) });
    }
  }

  /** Bubble Town: shell houses round a big glowing bubble. */
  private town(F: (x: number, z: number) => number, block: (r: number, h: number, x: number, y: number, z: number) => void) {
    const k = new Kit(), gl = new Kit(), { x: X, z: Z } = TOWN, y0 = F(X, Z);
    // the bubble with a coral stage and a pearl fountain in it
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), soapBubble());
    this.dome.position.set(X, y0 - 0.6, Z); this.dome.renderOrder = 5; this.group.add(this.dome);
    k.origin(X, y0, Z); gl.origin(X, y0, Z);
    k.cyl(5.6, 6.2, 0.35, 0xe8c98a, 0, 0.1, 0, {}, 32); k.cyl(1.7, 2.1, 0.5, 0xff8fc7, 0, 0.5, 0, {}, 20); k.cyl(0.3, 0.55, 1.6, 0xffe0f0, 0, 1.4, 0, {}, 12); k.cyl(1.0, 0.3, 0.35, 0xff8fc7, 0, 2.2, 0, {}, 16); gl.ball(0.62, 0xfff0ff, 0, 2.85, 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; gl.ball(0.24, pick([0xff6ad5, 0x5ce1ff, 0xffd34a, 0x7dffb0]), Math.cos(a) * 5.7, 0.5, Math.sin(a) * 5.7); }
    // houses: snail shells, a pineapple-ish cone, a teapot-ish jar; round doors and lit windows
    const cols = [[0xff8f5c, 0xffc79a], [0xa77bff, 0xd9c4ff], [0x36c9d0, 0xb0f4f0], [0xff6fa8, 0xffc4dc], [0xffc93a, 0xfff0b0], [0x6fd05a, 0xd0ffc0]];
    cols.forEach(([c, d], i) => {
      const a = (i / 6) * Math.PI * 2 + 0.35, x = X + Math.cos(a) * 14, z = Z + Math.sin(a) * 14, y = F(x, z), ry = Math.atan2(X - x, Z - z);
      k.origin(x, y, z, ry); gl.origin(x, y, z, ry);
      if (i % 2) { for (let j = 0; j < 7; j++) { const r = 2.3 * (1 - j * 0.125); k.add(new THREE.TorusGeometry(r * 0.62, r * 0.42, 10, 24), j % 2 ? d : c, 0, 0.7 + j * 0.72 - j * j * 0.015, 0, { rx: Math.PI / 2 }); k.cyl(r * 0.8, r * 0.8, 0.8, c, 0, 0.7 + j * 0.7, 0, {}, 20); } k.ball(0.34, d, 0, 5.4, 0); }
      else { for (let j = 0; j < 16; j++) { const u = j / 16, an = u * Math.PI * 3.1, r = 2.2 * (1 - u * 0.86), dd = 2.4 * (1 - u); k.ball(r * 0.85, j % 2 ? d : c, 0.2 + j * 0.02, 2.4 + Math.sin(an) * dd * 0.72, Math.cos(an) * dd * 0.72, { sx: 1.05 }); } k.ball(1.9, c, 0, 1.2, 0.7); }
      const f = i % 2 ? 2.15 : 2.35;
      k.cyl(0.95, 0.95, 0.3, 0xfff0d8, 0, 1.05, f, { rx: Math.PI / 2 }, 24); k.cyl(0.78, 0.78, 0.36, 0x7a4a8a, 0, 1.05, f, { rx: Math.PI / 2 }, 24); k.ball(0.09, 0xffc928, 0.45, 1.05, f + 0.22);
      for (const s of [-1, 1]) { const wa = s * 0.75, wr = i % 2 ? 2.0 : 2.2; k.cyl(0.42, 0.42, 0.2, 0xfff0d8, Math.sin(wa) * wr, 2.3, Math.cos(wa) * wr, { rx: Math.PI / 2, rz: 0, ry: 0 }, 16); gl.cyl(0.32, 0.32, 0.28, 0xffd98a, Math.sin(wa) * wr, 2.3, Math.cos(wa) * wr, { rx: Math.PI / 2 }, 16); }
      gl.ball(0.26, pick([0xff6ad5, 0x5ce1ff, 0x7dffb0]), 1.5, 1.9, f + 0.5); k.cyl(0.05, 0.07, 1.9, 0x5a4a7a, 1.5, 0.95, f + 0.5);
      block(2.3, 5, x, y, z);
    });
    // a path of shells from the last arch, and the town's name
    k.origin(0, 0, 0); for (let i = 0; i < 16; i++) { const u = i / 15, x = 62 + u * 11 + (i % 2) * 0.9, z = 640 + u * 23; k.cyl(0.45, 0.5, 0.1, pick([0xffc4dc, 0xfff0d8, 0xb0f4f0]), x, F(x, z) + 0.05, z, {}, 9); }
    const m = k.mesh(this.group); m.material = mat({ vertexColors: true, roughness: 0.55 }, { glow: 0.2 }); this.glow(gl);
    const sx = 66, sz = 655, sy = F(sx, sz), s = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicMaterial({ map: signTex('BUBBLE TOWN', '#7a3fa8', '#ffe9ff'), side: THREE.DoubleSide, toneMapped: false })); s.position.set(sx - 3, sy + 3.4, sz + 1); s.rotation.y = Math.PI + 0.5; this.group.add(s);
    // the sea monsters who live here: monsters with a fish tail
    const names = ['Coraline', 'Splish', 'Finley', 'Wavy'];
    [[0xff7ac8, 'drop', 2, 'fin'], [0x5ce1a6, 'egg', 1, 'antenna'], [0xffa53d, 'pear', 3, 'spikes'], [0x8f7bff, 'bean', 2, 'tuft']].forEach(([color, shape, eyes, top], i) => {
      const mm = makeMonster({ color, shape, eyes, top, size: 0.75 }), tail = new THREE.Group(), tm = mat({ color: new THREE.Color(color as number).offsetHSL(0.1, 0, 0.08), roughness: 0.4 }, { glow: 0.2 });
      const tb = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 12).rotateX(Math.PI).translate(0, -0.6, 0), tm); tail.add(tb); for (const q of [-1, 1]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8).scale(1, 0.18, 0.55), tm); fl.position.set(q * 0.32, -1.4, 0); fl.rotation.z = q * -0.35; tail.add(fl); }
      tail.position.y = 0.25; mm.g.add(tail); this.group.add(mm.g);
      const seedN = i * 11 + 4, f: any = { m: mm, tail, ph: i * 1.57, r: 8.6 + (i % 2) * 2, y: y0 + 2.3 + (i % 2) * 0.7, talk: 0, name: names[i], seed: seedN };
      f.u = { p: new THREE.Vector3(), reach: 3.6, verb: () => 'Say hi', name: names[i], use: () => { f.talk = 4; this.speak(pick(['Welcome to Bubble Town! Blub blub!', 'We burp bubbles here. Watch! Buuurp!', 'The big clams have pearls. Go look!', 'The turtle loves to give rides!', 'My house used to be a snail. A big one!', 'Inky the octopus lives in the old pirate ship.']), seedN, 0.8); this.sp.burst(mm.g.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 24, [0xd8fbff, 0x9fe8ff], 1.6, 0.14, -2.5); } };
      this.folk.push(f);
    });
  }

  /** The sunken pirate ship, broken in two, with Inky the octopus sitting on it. */
  private wreck(F: (x: number, z: number) => number, RAPIER: R, world: World) {
    const y0 = F(WRECK.x, WRECK.z), k = new Kit(), gl = new Kit(), W = [0x6a4a34, 0x7a573c, 0x5a3f2e], M = 0x3f7a5a;
    const half = (ox: number, oz: number, ry: number, rx: number, rz: number, front: boolean) => {
      const at = new THREE.Matrix4().compose(new THREE.Vector3(WRECK.x + ox, F(WRECK.x + ox, WRECK.z + oz) + 0.2, WRECK.z + oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); k.at.copy(at); gl.at.copy(at);
      const L = 10, w = (u: number) => (front ? 3.4 * Math.sqrt(Math.max(0.02, 1 - u ** 2.2)) : 3.4 - u * 0.5);
      for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
        if (rnd() < 0.1 || (i === 0 && rnd() < 0.5)) continue; // planks missing here and there, a ragged break
        const u0 = i / 7, u1 = (i + 1) / 7, fl = 0.45 + 0.55 * Math.sqrt((j + 0.5) / 6), a = w(u0) * fl, b = w(u1) * fl, z0 = u0 * L, z1 = u1 * L, l = Math.hypot(b - a, z1 - z0);
        k.box(0.16, 0.56, l + 0.05, rnd() < 0.12 ? M : pick(W), (s * (a + b)) / 2, 0.3 + j * 0.56, (z0 + z1) / 2, { ry: Math.atan2(s * (b - a), z1 - z0), rz: -s * 0.12 * (3 - j) });
      }
      for (let i = 0; i < 6; i++) { const u = i / 6, a = w(u); for (const s of [-1, 1]) k.box(0.22, 3.6, 0.22, 0x4a3426, s * a * 0.93, 1.8, u * L, { rz: -s * 0.1 }); if (rnd() < 0.8) k.box(a * 1.9, 0.14, 0.9, pick(W), 0, 3.4, u * L + 0.4, { rz: rr(-0.03, 0.03) }); }
      k.box(0.4, 0.4, L, 0x4a3426, 0, 0.1, L / 2);
      if (front) { k.cyl(0.12, 0.2, 5, 0x5a3f2e, 0, 4.4, L + 1.6, { rx: 1.15 }); k.cyl(0.24, 0.3, 7.4, 0x5a3f2e, 0, 5.8, 3.5, { rz: 0.18 }); k.cyl(0.1, 0.1, 5, 0x5a3f2e, -0.7, 7.2, 3.5, { rz: Math.PI / 2 + 0.18 }); }
      else { k.box(6.0, 2.4, 0.25, pick(W), 0, 4.6, L - 0.1); for (const x of [-1.6, 0, 1.6]) { k.box(1.1, 1.1, 0.35, 0x3a2a20, x, 4.7, L); gl.box(0.8, 0.8, 0.42, 0xffc35a, x, 4.7, L); } k.box(6.2, 0.2, 4.2, W[0], 0, 5.6, L - 2.1); for (const s of [-1, 1]) { k.box(0.2, 1, 4.2, W[1], s * 3.0, 6.0, L - 2.1); k.cyl(0.08, 0.08, 1.2, 0x4a3426, s * 2.9, 6.5, L); gl.ball(0.32, 0xffd98a, s * 2.9, 7.2, L); } }
      for (let i = 0; i < 7; i++) { const s = rnd() < 0.5 ? -1 : 1, u = rnd() * 0.8; gl.ball(rr(0.12, 0.25), pick([0xff6ad5, 0x5ce1ff, 0x7dffb0]), s * w(u) * 1.02, rr(0.6, 3.2), u * L, { sy: 0.8 }); }
      const q = new THREE.Quaternion().setFromRotationMatrix(at); for (const s of [-1, 1]) { const p = new THREE.Vector3(s * 2.9, 1.8, L * 0.42).applyMatrix4(at); world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 1.8, L * 0.4).setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })); }
    };
    half(1.2, 3.4, 0.25, -0.1, 0.16, true); half(-0.8, -4.6, Math.PI + 0.05, 0.06, -0.12, false);
    // spilled barrels, gold and cannons in the gap
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rr(1.5, 7.5), x = WRECK.x + Math.cos(a) * d * 1.3, z = WRECK.z + Math.sin(a) * d * 0.6, y = F(x, z); k.origin(x, y, z, rnd() * 6); if (i < 5) { k.cyl(0.5, 0.5, 1.2, W[1], 0, 0.45, 0, { rx: Math.PI / 2 }, 14); for (const q of [-0.35, 0.35]) k.cyl(0.53, 0.53, 0.1, 0x8a8f9c, 0, 0.45, q, { rx: Math.PI / 2 }, 14); } else if (i < 8) { k.cyl(0.22, 0.32, 1.9, 0x3a3f4c, 0, 0.45, 0, { rx: 1.35 }, 12); } else { k.at.setPosition(x, y, z); for (let j = 0; j < 5; j++) k.cyl(0.17, 0.17, 0.05, 0xffc928, rr(-0.5, 0.5), 0.05 + j * 0.03, rr(-0.5, 0.5), { rx: rr(-0.4, 0.4) }, 10); } }
    const m = k.mesh(this.group); m.material = mat({ vertexColors: true, roughness: 0.85 }, { glow: 0.06 }); this.glow(gl);
    // Inky
    const o = this.inky = new THREE.Group(), im = mat({ color: 0xff5c8a, roughness: 0.4 }, { glow: 0.22 }), suck = mat({ color: 0xffc4d8 }, { glow: 0.2 }); this.group.add(o); o.position.set(WRECK.x + 0.5, y0 + 1.2, WRECK.z - 0.6); o.position.y = y0 + 1.5; o.scale.setScalar(1.25); o.rotation.y = Math.PI * 0.95;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 18), im); hd.scale.set(1, 1.2, 0.95); hd.position.y = 1.5; o.add(hd);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })); e.position.set(s * 0.48, 1.35, 1.02); o.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1b1b2f, roughness: 0.2 })); p.position.z = 0.27; e.add(p); }
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a1f3a })); sm.rotation.z = Math.PI; sm.position.set(0, 0.85, 1.08); o.add(sm);
    { const h = new Kit(); h.cyl(0.75, 0.85, 0.5, 0x23263a, 0, 2.95, 0, {}, 20); h.cyl(1.35, 1.35, 0.1, 0x23263a, 0, 2.72, 0, { sz: 0.75 }, 24); h.ball(0.2, 0xffffff, 0, 2.98, 0.82, { sz: 0.4 }); h.box(0.5, 0.07, 0.06, 0xffffff, 0, 2.8, 0.88, { rz: 0.5 }); h.box(0.5, 0.07, 0.06, 0xffffff, 0, 2.8, 0.88, { rz: -0.5 }); h.mesh(o); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, root = new THREE.Group(); root.position.set(Math.sin(a) * 0.8, 0.5, Math.cos(a) * 0.8); root.rotation.y = a; o.add(root); const chain: THREE.Object3D[] = []; let par: THREE.Object3D = root; for (let j = 0; j < 5; j++) { const s = new THREE.Group(); s.position.z = j ? 0.62 : 0; par.add(s); const r = 0.3 - j * 0.05, b = new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.5, 4, 10).rotateX(Math.PI / 2).translate(0, 0, 0.3), im); s.add(b); const q = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 8, 6), suck); q.position.set(0, -r * 0.75, 0.3); s.add(q); chain.push(s); par = s; } this.arms.push(chain); }
    this.inkyU = { p: o.position.clone().add(new THREE.Vector3(0, 5.2, 0)), reach: 5, verb: () => 'High five', name: 'Inky the octopus', use: () => { this.inkyT = 3; this.speak(pick(['High eight! I have eight arms!', 'This is my pirate ship. Arrr! Blub!', 'Tickle fight! I always win!']), 41, 1.6); this.sp.burst(o.position.clone().add(new THREE.Vector3(0, 3, -1)), 40, [0x5a3a8a, 0xff6ad5, 0x5ce1ff], 2.5, 0.16, -1); } };
  }

  private speak(text: string, s: number, size: number) { if (this.cool > 0) return; this.cool = 2.2; say(text, monsterVoice(s, size)); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.away || p.y > this.top || p.z < 560) return null;
    let b: { u: Usable; d: number } | null = null; const see = (u: Usable, at: THREE.Vector3, off = 0) => { const d = Math.hypot(at.x - p.x, at.z - p.z) - off + Math.max(0, Math.abs(at.y - p.y) - 3); if (d < u.reach && (!b || d < b.d)) b = { u, d }; };
    for (const c of this.clams) if (!c.full) see(c.u, c.p);
    for (const f of this.folk) { f.u.p.copy(f.m.g.position).add(new THREE.Vector3(0, 2.1, 0)); see(f.u, f.m.g.position); }
    see(this.inkyU, this.inky.position); if (!this.riding) { const u = this.usables[0]; u.p.copy(this.turtle.g.position).add(new THREE.Vector3(0, 1.7, 0)); see(u, this.turtle.g.position); }
    return b;
  }
  *out(): Generator<[string, THREE.Vector3, number, string?]> { yield ['turtle', this.turtle.g.position, 1.2]; yield ['octopus', this.inky.position, 2]; for (const f of this.folk) yield ['seafolk', f.m.g.position, 0.9, f.name]; }
  /** the turtle carries the child along: it follows right under them */
  carry(player: Player, dt: number) {
    if (!this.riding) { player.swimBoost = 1; return; }
    if (!player.swimming) { this.riding = false; player.swimBoost = 1; return; }
    player.swimBoost = 2.3; const t = this.turtle, q = player.mesh.position, f = player.facing;
    t.g.position.set(q.x + Math.sin(f) * 0.45, q.y - 0.72, q.z + Math.cos(f) * 0.45); let d = f - t.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); t.yaw += d * Math.min(1, dt * 14); t.g.rotation.set(0, t.yaw, -d * 0.5, 'YXZ');
  }
  /** once a frame; under = the camera is below the waves */
  update(dt: number, focus: THREE.Vector3, cam: THREE.Vector3, under: boolean) {
    uSee.value.set(focus.x, focus.y + 1, focus.z, 1);
    this.t += dt; this.cool -= dt; uT.value = this.t; this.wet.visible = under;
    // from up in the air nothing down here can be seen from far away
    this.group.visible = Math.hypot(focus.x - 60, focus.z - 660) < 340;
    if (!this.group.visible) return;
    if (under) this.beams.position.set(Math.round(cam.x / 40) * 0 + cam.x, this.top + 0.5, cam.z);
    const near = Math.hypot(focus.x - 45, focus.z - 640) < 130; if (!near) return;
    const t = this.t;
    for (const f of this.folk) {
      f.talk = Math.max(0, f.talk - dt); const stop = Math.hypot(f.m.g.position.x - focus.x, f.m.g.position.z - focus.z) < 4.5; if (!stop) f.ph += (dt * 1.5) / f.r;
      const x = TOWN.x + Math.cos(f.ph) * f.r, z = TOWN.z + Math.sin(f.ph) * f.r, want = stop ? Math.atan2(focus.x - x, focus.z - z) : -f.ph; f.m.g.position.set(x, f.y + Math.sin(t * 1.2 + f.seed) * 0.3, z); let d = want - f.m.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.m.g.rotation.y += d * Math.min(1, dt * 4);
      poseMonster(f.m, t + f.seed, { emo: f.talk > 0 ? 'laugh' : 'happy', talk: f.talk > 0 ? 1 : 0, waveR: stop ? 1 : 0 }); f.tail.rotation.x = Math.sin(t * 5 + f.seed) * 0.35 + 0.25;
    }
    for (const c of this.clams) { c.full = Math.max(0, c.full - dt); if (!c.full) c.pearl.visible = true; const n = Math.hypot(c.p.x - focus.x, c.p.z - focus.z) < 7; const w = c.full ? 0.05 : n ? 1 : 0.35 + 0.2 * Math.sin(t * 0.8 + c.p.x); c.open += (w - c.open) * Math.min(1, dt * 4); c.lid.rotation.x = -c.open * 1.05; }
    this.inkyT = Math.max(0, this.inkyT - dt); const hi = this.inkyT > 0;
    this.arms.forEach((ch, i) => ch.forEach((s, j) => { const up = hi && (i < 2 || i > 6); s.rotation.x = (up ? -0.55 : j < 2 ? 0.12 : -0.22) + Math.sin(t * (up ? 6 : 1.4) + i * 1.3 - j * 0.7) * (up ? 0.25 : 0.2); s.rotation.y = Math.sin(t * 1.1 + i * 2 - j * 0.6) * 0.16; }));
    this.inky.position.y += (Math.sin(t * 1.5) * 0.0025);
    const tu = this.turtle; tu.fins.forEach((f, i) => { const s = i % 2 ? -1 : 1; f.rotation.z = s * Math.sin(t * (this.riding ? 5 : 2) + (i > 1 ? 1.5 : 0)) * 0.55; f.rotation.y = s * Math.cos(t * (this.riding ? 5 : 2)) * 0.25; });
    if (!this.riding) { const a = t * 0.12, wx = 38 + Math.cos(a) * 9, wz = 600 + Math.sin(a) * 12; const dx = wx - tu.g.position.x, dz = wz - tu.g.position.z, l = Math.hypot(dx, dz), close = Math.hypot(tu.g.position.x - focus.x, tu.g.position.z - focus.z) < 5; if (l > 0.3 && !close) { const s = Math.min(l, dt * (l > 14 ? 6 : 1.6)); tu.g.position.x += (dx / l) * s; tu.g.position.z += (dz / l) * s; let d = Math.atan2(dx, dz) - tu.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); tu.yaw += d * Math.min(1, dt * 1.5); } const fy = (this.floor(tu.g.position.x, tu.g.position.z) ?? -9) + 2; tu.g.position.y += (Math.min(this.top - 1.2, fy + Math.sin(t) * 0.3) - tu.g.position.y) * Math.min(1, dt); tu.g.rotation.set(0, tu.yaw, 0); }
  }
}
