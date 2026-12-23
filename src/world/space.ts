// Space: first the flight past the planets (steer the ship, catch stars, hear one true thing
// about each planet), then a small moon to walk on in a space suit, light as a feather, with
// star crystals to collect, a flag to plant, a telescope and Zib the moon monster. The gas
// runs down all the time; when it is nearly gone the ship calls, and the child flies home.
// If the gas runs out first the ship simply comes to fetch them, so nobody gets stuck.
// It is built like a room (interiors.ts), with a scene of its own, and thrown away afterwards.
import * as THREE from 'three';
import { rack } from './getabout';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { FollowCam } from '../engine/camera';
import type { Room, Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
import { shipModel } from './spaceBase';
import { Kit } from './kit';
import { Smoke, tickFire, whiteOut, type Shot } from '../fx/rocket';

type World = InstanceType<R['World']>;
export interface SpaceTools { ui: LearnUi; sp: Sparkles; cam: FollowCam; player: Player; pay(n: number): void; ask(title: string, icon: string, note: string): Promise<boolean | null>; fade(on: boolean): void; suit(on: boolean): void; home(): void; usingPad(): boolean; lend(kind: 'quad', color: number): void }
export const SPACE = new THREE.Vector3(4000, 0, 1500);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], O = SPACE;
const R0 = 95, LAND = 74; // how round the little moon is, how far you can walk
const LEN = 1250;

type P = { name: string; r: number; at: [number, number, number]; cols: string[]; kind: 'bands' | 'spots' | 'earth' | 'rock'; ring?: number; line: string };
const PLANETS: P[] = [
  { name: 'Monster World', r: 90, at: [40, -120, 60], cols: ['#2f8fe8', '#58c86a', '#ffffff'], kind: 'earth', line: 'Look back! That is Monster World, our home!' },
  { name: 'Mars', r: 34, at: [-75, 12, -230], cols: ['#d9603a', '#a8422a', '#f0936a'], kind: 'rock', line: 'This is Mars! It is red because it is full of rust!' },
  { name: 'Jupiter', r: 92, at: [150, 30, -470], cols: ['#e8c39a', '#c98a5a', '#f6e6cc', '#b0603e'], kind: 'bands', line: 'Jupiter! The biggest planet of all. The red spot is a giant storm!' },
  { name: 'Saturn', r: 60, at: [-130, 5, -730], cols: ['#f2d9a0', '#e0b872', '#fff0c8'], kind: 'bands', ring: 0xe8cf9a, line: 'Saturn! Its rings are made of ice and rocks!' },
  { name: 'Uranus', r: 32, at: [85, -20, -920], cols: ['#a8ecf0', '#86d8e4', '#c8f6f6'], kind: 'bands', line: 'Uranus! It spins lying on its side. Silly planet!' },
  { name: 'Neptune', r: 36, at: [-70, 26, -1080], cols: ['#3a62e8', '#2a48c0', '#6f98ff'], kind: 'bands', line: 'Neptune! So far from the sun. Brrr, it is freezing!' },
];
function planetTex(p: P) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!; let s = p.name.length * 77 + 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = p.cols[0]; x.fillRect(0, 0, 512, 256);
  if (p.kind === 'bands') { for (let y = 0; y < 256;) { const h = 8 + rnd() * 22; x.fillStyle = p.cols[(rnd() * p.cols.length) | 0]; x.globalAlpha = 0.8; x.beginPath(); x.moveTo(0, y); for (let i = 0; i <= 512; i += 16) x.lineTo(i, y + Math.sin(i * 0.0491 + y) * 3); for (let i = 512; i >= 0; i -= 16) x.lineTo(i, y + h + Math.sin(i * 0.0491 + y * 2) * 3); x.fill(); y += h; } if (p.name === 'Jupiter') { x.globalAlpha = 1; x.fillStyle = '#c0452c'; x.beginPath(); x.ellipse(330, 160, 34, 19, 0, 0, 7); x.fill(); x.fillStyle = '#e07a54'; x.beginPath(); x.ellipse(330, 160, 20, 10, 0, 0, 7); x.fill(); } }
  else if (p.kind === 'earth') { x.fillStyle = p.cols[1]; for (let i = 0; i < 15; i++) { const cx = rnd() * 512, cy = 40 + rnd() * 176; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(cx + (rnd() - 0.5) * 60, cy + (rnd() - 0.5) * 36, 12 + rnd() * 22, 8 + rnd() * 14, 0, 0, 7); x.fill(); } } x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 16); x.fillRect(0, 240, 512, 16); x.globalAlpha = 0.75; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd() * 512, rnd() * 256, 20 + rnd() * 34, 4 + rnd() * 5, 0, 0, 7); x.fill(); } }
  else for (let i = 0; i < 60; i++) { x.globalAlpha = 0.5; x.fillStyle = p.cols[1 + (i % (p.cols.length - 1))]; x.beginPath(); x.ellipse(rnd() * 512, 20 + rnd() * 216, 5 + rnd() * 26, 4 + rnd() * 12, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const CRATERS: [number, number, number, number][] = [[-26, -20, 11, 2.6], [30, -34, 15, 3.4], [22, 26, 9, 2.2], [-38, 28, 13, 3], [4, -52, 8, 2], [-8, 50, 10, 2.4], [54, 6, 10, 2.6], [-56, -6, 9, 2.2]];
/** the ground of the small moon, falling away on every side */
export function moonAt(x: number, z: number) {
  const d = Math.hypot(x, z); let y = R0 * (Math.sqrt(Math.max(0.02, 1 - (d / (R0 * 1.35)) ** 2)) - 1) * 1.2 + Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.9 * Math.min(1, d / 14);
  for (const [cx, cz, r, h] of CRATERS) { const u = Math.hypot(x - cx, z - cz) / r; if (u < 1.6) y += u < 1 ? h * (u * u * 1.35 - 1) : h * 0.35 * Math.pow((1.6 - u) / 0.6, 2); } return y;
}

export function buildSpace(RAPIER: R, world: World, env: THREE.Texture | null, T: SpaceTools): Room & { gas: number; mode: string; tick(player: Player): void } {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05061a); scene.environment = env; scene.environmentIntensity = 0.16;
  const root = new THREE.Group(); root.position.copy(O); scene.add(root); const skyG = new THREE.Group(), flyG = new THREE.Group(), moonG = new THREE.Group(); root.add(skyG, flyG, moonG); moonG.visible = false;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z));
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x40305a, 0.55)); const sun = new THREE.DirectionalLight(0xfff2dc, 3.0); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 120; } sun.shadow.normalBias = 0.05;
  // ---------- stars: two sizes, a soft milky way ----------
  for (const [n, size, op] of [[2600, 2.2, 0.8], [420, 4.4, 1]] as const) { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < n; i++) { v.randomDirection(); if (i % 2) { v.y = v.y * 0.22 + v.x * 0.35; v.normalize(); } v.multiplyScalar(2600); pos.set([v.x, v.y, v.z], i * 3); c.setHSL(pick([0.6, 0.13, 0.9, 0.55]), 0.7, 0.78 + Math.random() * 0.2); col.set([c.r, c.g, c.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, depthWrite: false, fog: false })); m.frustumCulled = false; skyG.add(m); }
  { const s = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffdf9a })); s.position.set(900, 620, 1500); skyG.add(s); }
  // ---------- the planets ----------
  const planets = PLANETS.map((p) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 48, 32), new THREE.MeshStandardMaterial({ map: planetTex(p), roughness: 0.9 })); g.position.set(...p.at); g.rotation.z = p.name === 'Uranus' ? 1.5 : 0.25; g.add(m); const halo = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.05, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.cols[0]), transparent: true, opacity: 0.13, side: THREE.BackSide, depthWrite: false })); g.add(halo);
    if (p.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.3, p.r * 2.15, 80, 6).rotateX(-Math.PI / 2 + 0.3), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: { value: new THREE.Color(p.ring) }, a: { value: p.r } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; uniform float a; varying vec3 p; void main(){ float r = length(p) / a; float b = 0.55 + 0.45 * sin(r * 60.0) * sin(r * 23.0); if (abs(r - 1.78) < 0.035) discard; gl_FragColor = vec4(c * (0.6 + 0.4 * b), 0.78 * b + 0.12); }' })); g.add(r); }
    flyG.add(g); return { p, g, m, said: false }; });
  // stars to catch, asteroids with faces to bump
  const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.9 : 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 2 }).center(); })();
  const starM = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x9a6a00, roughness: 0.3, metalness: 0.3 }), stars = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(starG, starM); m.position.set(Math.sin(i * 0.55) * 24, Math.cos(i * 0.4) * 11, -70 - i * 37); flyG.add(m); return { m, got: false }; });
  const rock = new Kit().add(new THREE.DodecahedronGeometry(3.4, 1), 0x8f86a0, 0, 0, 0, { sy: 0.85 }).ball(0.8, 0xffffff, -1.1, 0.8, 2.6).ball(0.8, 0xffffff, 1.1, 0.8, 2.6).ball(0.38, 0x1b1b2f, -1.05, 0.8, 3.25).ball(0.38, 0x1b1b2f, 1.05, 0.8, 3.25).ball(0.9, 0x6a6280, 0.4, 2.4, 1.2, { sy: 0.4 }).box(1.4, 0.28, 0.3, 0x1b1b2f, 0, -0.7, 3.1).geo(), rockM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const rocks = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(rock, rockM); m.position.set(Math.sin(i * 2.3) * 27, Math.cos(i * 1.7) * 14, -130 - i * 66); m.scale.setScalar(0.8 + (i % 3) * 0.35); flyG.add(m); return { m, hit: 0, v: new THREE.Vector3() }; });
  const ship = shipModel(); root.add(ship.g);
  // ---------- the little moon ----------
  { const N = 72, S = 236, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), c1 = new THREE.Color(0xd8cfe8), c2 = new THREE.Color(0x9a8fc0), c3 = new THREE.Color(0xf4e6ff); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, y = moonAt(x, z); pos.push(x, y, z); const n = Math.sin(x * 0.4) * Math.cos(z * 0.37) * 0.5 + 0.5; c.copy(c1).lerp(c2, n * 0.45); for (const [cx, cz, r] of CRATERS) { const u = Math.hypot(x - cx, z - cz) / r; if (u < 0.9) c.lerp(c2, 0.6); else if (u < 1.25) c.lerp(c3, 0.6); } col.push(c.r, c.g, c.b); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; moonG.add(m); world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx))!, body); }
  { const q = new Kit(); let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 12 + r() * 74, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.3 + r() * 1.1; q.add(new THREE.DodecahedronGeometry(k, 0), i % 3 ? 0xa79cc8 : 0xc8bee0, x, moonAt(x, z) + k * 0.25, z, { ry: i, rx: i * 0.7 }); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 14 + r() * 62, x = Math.cos(a) * d, z = Math.sin(a) * d, y = moonAt(x, z), h = 0.8 + r() * 1.6, c = [0x7bffd8, 0xff9ce8, 0xb9a0ff][i % 3]; q.cyl(0.09, 0.14, h, 0x8f7fd0, x, y + h / 2, z, { rz: (r() - 0.5) * 0.4 }, 7).ball(0.34, c, x, y + h, z); } const m = q.mesh(moonG, { roughness: 0.6 }); m.castShadow = true; }
  const far: THREE.Object3D[] = []; for (const [n, x, y, z, k] of [[0, -240, 150, -420, 1], [3, 330, 170, -330, 0.9], [2, -420, 120, 260, 0.8]] as const) { const g = planets[n].g.clone(); g.position.set(x, y, z); g.scale.setScalar(k); moonG.add(g); far.push(g); }
  const crysG = new Kit().cone(0.35, 1.3, 0x9ff5ff, 0, 0.65, 0, {}, 6).cone(0.22, 0.9, 0xffa8f0, 0.3, 0.42, 0.1, { rz: -0.4 }, 6).cone(0.2, 0.8, 0xfff0a0, -0.28, 0.38, 0, { rz: 0.45 }, 6).geo(), crysM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, emissive: 0x334466 });
  const crystals = ([[-26, -20], [30, -34], [22, 26], [-38, 28], [4, -52], [-8, 50], [54, 6], [-56, -6]] as const).map(([x, z]) => { const m = new THREE.Mesh(crysG, crysM); m.position.set(x, moonAt(x, z), z); m.scale.setScalar(1.5); m.castShadow = true; moonG.add(m); return { m, got: false }; });
  const zib = makeMonster({ color: 0x7bffd8, shape: 'bean', eyes: 3, iris: 0x7048e8, top: 'antenna', tipColor: 0xffd23f, gloss: true, teeth: 'one', tail: 'fluff', size: 0.95 }), Z = new THREE.Vector3(-12, moonAt(-12, -15), -15); zib.g.position.copy(Z); zib.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); moonG.add(zib.g);
  { const hx = -17, hz = -20, y = moonAt(hx, hz), q = new Kit().ball(3.2, 0xffb0e0, hx, y - 0.2, hz, { sy: 0.85 }).cyl(0.9, 0.9, 1.2, 0x7048e8, hx + 1.9, y + 0.9, hz + 2.2, { rx: Math.PI / 2, rz: -0.7 }, 20).ball(0.5, 0xfff3b0, hx - 0.6, y + 1.6, hz + 2.4, { sz: 0.4 }).cyl(0.06, 0.06, 1.6, 0xffffff, hx, y + 3.2, hz).ball(0.24, 0xffd23f, hx, y + 4.1, hz); q.mesh(moonG, { roughness: 0.4 }); world.createCollider(RAPIER.ColliderDesc.ball(2.9).setTranslation(hx, y, hz), body); }
  const tel = new THREE.Vector3(14, moonAt(14, -12), -12); new Kit().cyl(0.07, 0.07, 1.6, 0xffffff, tel.x - 0.3, tel.y + 0.75, tel.z, { rz: -0.25 }).cyl(0.07, 0.07, 1.6, 0xffffff, tel.x + 0.3, tel.y + 0.75, tel.z, { rz: 0.25 }).cyl(0.28, 0.2, 1.9, 0x3d5fe0, tel.x, tel.y + 1.75, tel.z, { rx: -0.9 }, 16).cyl(0.31, 0.31, 0.2, 0xffc928, tel.x, tel.y + 2.3, tel.z - 0.72, { rx: -0.9 }, 16).mesh(moonG);
  const flagP = new THREE.Vector3(8, moonAt(8, 14), 14), flag = new THREE.Group(); { const q = new Kit().cyl(0.06, 0.06, 3.4, 0xffffff, 0, 1.7, 0).box(1.9, 1.15, 0.06, 0xff5ca8, 0.98, 2.75, 0).ball(0.36, 0xffffff, 0.98, 2.75, 0.02, { sz: 0.2 }).ball(0.16, 0x1b1b2f, 0.98, 2.75, 0.07, { sz: 0.3 }); q.mesh(flag); flag.position.copy(flagP); flag.visible = false; moonG.add(flag); }
  const flagRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff9ce8, transparent: true, opacity: 0.8 })); flagRing.position.copy(flagP).y += 0.12; moonG.add(flagRing);

  // ---------- the way up: the round world falling away, the blue air getting thin and black ----------
  const upG = new THREE.Group(); root.add(upG); flyG.visible = false; const RE = 2400, air = { value: 0 };
  const earthM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, sun: { value: new THREE.Vector3(0.45, 0.8, 0.4).normalize() }, k: air }, vertexShader: 'varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 p; varying vec3 n; varying vec3 v; uniform float t; uniform vec3 sun; uniform float k;
float h(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 x){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * ns(x); x = x * 2.03 + 7.1; a *= 0.5; } return s; }
void main(){
  vec3 q = normalize(p); float land = fb(q * 9.0 + 3.0), kind = fb(q * 12.0 + 20.0), fine = fb(q * 90.0);
  vec3 sea = mix(vec3(0.02, 0.20, 0.52), vec3(0.05, 0.62, 0.72), smoothstep(0.40, 0.505, land)); float L = smoothstep(0.505, 0.515, land);
  vec3 ground = mix(vec3(0.16, 0.52, 0.16), vec3(0.52, 0.74, 0.22), fine); ground = mix(ground, vec3(0.92, 0.66, 0.30), smoothstep(0.54, 0.62, kind)); ground = mix(ground, vec3(0.62, 0.30, 0.68), smoothstep(0.42, 0.36, kind)); ground = mix(ground, vec3(0.86, 0.90, 0.96), smoothstep(0.62, 0.68, land + fine * 0.06)); ground = mix(vec3(0.96, 0.86, 0.6), ground, smoothstep(0.515, 0.53, land));
  vec3 c = mix(sea, ground, L); float lit = max(0.0, dot(n, sun)); vec3 V = normalize(v);
  c += (1.0 - L) * pow(max(0.0, dot(reflect(-sun, n), V)), 40.0) * vec3(0.9, 0.85, 0.7) * 0.6;
  float cl = fb(q * vec3(16.0, 24.0, 16.0) + vec3(t * 0.012, 0.0, fb(q * 12.0) * 1.6)), cd = smoothstep(0.50, 0.66, cl); c = mix(c * (1.0 - cd * 0.25), vec3(0.93, 0.95, 1.0), cd * 0.92);
  c *= 0.12 + 0.98 * lit; float rim = pow(1.0 - max(0.0, dot(n, V)), 2.6); c = mix(c, vec3(0.42, 0.72, 1.0), clamp(rim * 0.85 + (1.0 - k) * 0.35, 0.0, 0.95)); gl_FragColor = vec4(c, 1.0); }` });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 160, 100), earthM); upG.add(earth);
  const haloM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float d = max(0.0, -dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(0.30, 0.62, 1.0) * min(1.0, pow(d * 3.4, 2.2)), 1.0) * 0.9; }' });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.045, 120, 80), haloM); upG.add(halo);
  const domeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { k: air }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; uniform float k; void main(){ float y = normalize(p).y; vec3 c = mix(vec3(0.66, 0.86, 1.0), vec3(0.10, 0.36, 0.86), smoothstep(-0.25, 0.7, y)); c = mix(c, c * vec3(0.25, 0.32, 0.6), smoothstep(0.1, 0.7, k)); gl_FragColor = vec4(c, 1.0 - smoothstep(0.35, 1.0, k + max(0.0, y) * 0.25)); }' });
  const airDome = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 20), domeM); airDome.renderOrder = -1; upG.add(airDome);
  const clouds = new Smoke(upG, 150, 0xe4e9f4, 0.3, 5), streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 7, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 70); streaks.frustumCulled = false; upG.add(streaks);
  const rush = Array.from({ length: 70 }, () => { const a = Math.random() * 6.28, d = 7 + Math.random() * 22; return new THREE.Vector3(Math.cos(a) * d, Math.random() * 90 - 45, Math.sin(a) * d); });
  // things that float about in the cabin when the engines stop: a sandwich, a teddy, a duck, a rocket, drops of juice
  const floaty = [new Kit().box(0.3, 0.05, 0.3, 0xe8c07a, 0, 0.07, 0).box(0.31, 0.03, 0.31, 0x7ed05a, 0, 0.03, 0).box(0.3, 0.03, 0.3, 0xff6a4d, 0, 0, 0).box(0.3, 0.05, 0.3, 0xe8c07a, 0, -0.05, 0),
    new Kit().ball(0.13, 0xb0764a, 0, 0, 0).ball(0.1, 0xb0764a, 0, 0.17, 0).ball(0.04, 0xb0764a, -0.08, 0.25, 0).ball(0.04, 0xb0764a, 0.08, 0.25, 0).ball(0.05, 0xf0d8b0, 0, 0.15, 0.08).ball(0.016, 0x1b1b2f, -0.04, 0.2, 0.09).ball(0.016, 0x1b1b2f, 0.04, 0.2, 0.09).ball(0.05, 0xb0764a, -0.13, 0.04, 0.04).ball(0.05, 0xb0764a, 0.13, 0.04, 0.04).ball(0.055, 0xb0764a, -0.08, -0.13, 0.05).ball(0.055, 0xb0764a, 0.08, -0.13, 0.05),
    new Kit().ball(0.13, 0xffd23f, 0, 0, 0, { sz: 1.25, sy: 0.85 }).ball(0.09, 0xffd23f, 0, 0.13, 0.09).cone(0.04, 0.1, 0xff8a1f, 0, 0.12, 0.2, { rx: Math.PI / 2 }).ball(0.018, 0x1b1b2f, -0.05, 0.16, 0.15).ball(0.018, 0x1b1b2f, 0.05, 0.16, 0.15),
    new Kit().cyl(0.06, 0.06, 0.24, 0xff5ca8, 0, 0, 0).cone(0.06, 0.12, 0x5ce1e6, 0, 0.18, 0).box(0.2, 0.08, 0.02, 0x5ce1e6, 0, -0.1, 0).box(0.02, 0.08, 0.2, 0x5ce1e6, 0, -0.1, 0),
    new Kit().ball(0.1, 0xff8a3c, 0, 0, 0).ball(0.05, 0xff8a3c, 0.15, 0.06, 0).ball(0.035, 0xff8a3c, -0.14, -0.08, 0.04)].map((k) => { const g = new THREE.Group(); k.mesh(g, { roughness: 0.5 }); g.visible = false; ship.g.add(g); return g; });

  // ---------- the gas gauge: just a picture and a bar ----------
  const gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:12;display:flex;align-items:center;gap:8px;background:#23305acc;border-radius:999px;padding:6px 14px;font-size:24px'; gauge.innerHTML = '<span>⛽</span><div style="width:190px;height:16px;border-radius:9px;background:#0006;overflow:hidden"><div style="height:100%;width:100%;border-radius:9px;background:#7bd389"></div></div>'; document.body.appendChild(gauge); const barEl = gauge.querySelectorAll('div')[1];
  T.suit(true);
  let mode: 'up' | 'out' | 'moon' | 'back' = 'up', part = 0, pt = 0, alt = 26, climb = 120, tilt = 1, boost = 0, glide = 0, flame = 1, drift = 0; const podV = ship.pods.map(() => new THREE.Vector3()), orient = new THREE.Quaternion(); let t = 0, z = 40, sx = 0, sy = 0, vx = 0, vy = 0, stick = [0, 0], gas = 1, caught = 0, low = 0, busy = false, putt = 0, zibT = 0, look = 0, gems = 0;
  const usables: Usable[] = [], W = (p: THREE.Vector3, y: number) => new THREE.Vector3(O.x + p.x, O.y + p.y + y, O.z + p.z);
  const shipAt = new THREE.Vector3(0, moonAt(0, 0), 0);
  // two moon buggies next to the ship
  rack(moonG, -9, moonAt(-9, 7), 7, 0.5, [['quad', 0xf4f0ff], ['quad', 0xff9ce8]], (p, verb, go) => usables.push({ p: W(p, 1.7), reach: 2.6, verb: () => (busy ? '' : verb), use: go }), (k, c) => T.lend(k as 'quad', c));
  usables.push({ p: W(shipAt, 2.0), reach: 7, verb: () => (busy ? '' : 'Fly home'), name: 'spaceship', use: () => { void leave(); } });
  usables.push({ p: W(Z, 2.4), reach: 4.6, verb: () => (busy ? '' : 'Talk'), name: 'Zib', use: () => { void talk(); } });
  usables.push({ p: W(flagP, 1.8), reach: 2.8, verb: () => (flag.visible || busy ? '' : 'Plant your flag'), use: () => { flag.visible = true; flagRing.visible = false; T.sp.burst(W(flagP, 2), 60, undefined, 5, 0.15, -1); T.sp.firework(W(flagP, 14)); T.pay(3); T.ui.toast('🚩 Your flag is on the moon! 🪙 +3', 3); say('Your very own flag, on the moon!'); } });
  usables.push({ p: W(tel, 2.4), reach: 2.6, verb: () => (busy ? '' : 'Look at the planets'), use: () => { const p = [PLANETS[1], PLANETS[2], PLANETS[3], PLANETS[4], PLANETS[5]][look++ % 5], more = ['Mars has the tallest mountain of any planet!', 'More than a thousand Earths could fit inside Jupiter!', 'Saturn is so light that it would float in a giant bathtub!', 'One year on Uranus is as long as 84 years on Earth!', 'Neptune has the fastest winds of all the planets!'][(look - 1) % 5]; T.ui.toast(`🔭 ${p.name}: ${more}`, 4.5); say(more); } });
  const room: Room & { gas: number; mode: string; tick(player: Player): void } = {
    scene, name: 'SPACE', theme: 'lobby', spawn: O.clone(), usables: [], items: [], held: null, flying: true, get gas() { return gas; }, set gas(v) { gas = v; }, get mode() { return mode; },
    get wheels() { return mode === 'moon' && !busy; },
    grab() {}, throwHeld() {}, camera() {}, onExit() {}, exit: () => { void leave(); }, steer: (x, y) => { stick = [x, y]; },
    view: () => ({ p: new THREE.Vector3(O.x + sx * 0.8, O.y + sy * 0.8 + 2, O.z + z), h: Math.PI, v: 30, far: 13 }),
    step() {}, tick(player) {
      if (mode === 'moon') return; ship.g.updateMatrixWorld(); const s = ship.seat.clone().applyMatrix4(ship.g.matrixWorld); ship.g.getWorldQuaternion(orient); if (drift) { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(orient); s.addScaledVector(u, drift * (0.16 + Math.sin(t * 1.7) * 0.07)); } player.seat = { x: s.x, y: s.y, z: s.z, facing: Math.PI }; player.orient = orient;
    },
    shot: () => (mode === 'up' ? film() : null), skip: () => { if (mode === 'up') toStars(); },
    update(dt, player) {
      t += dt; barEl.style.width = `${Math.max(0, gas) * 100}%`; barEl.style.background = gas < 0.3 ? '#ff5470' : gas < 0.55 ? '#ffc928' : '#7bd389'; gauge.style.display = T.ui.open || mode === 'up' ? 'none' : 'flex'; tickFire(dt);
      for (const p of planets) p.m.rotation.y += dt * 0.05; ship.burn(mode === 'moon' ? 0 : mode === 'up' ? flame : mode === 'out' || Math.sin(t * 17) + Math.sin(t * 5) > -0.6 ? 0.75 + Math.sin(t * 40) * 0.08 : 0, mode === 'up' && part < 2 ? flame : 0);
      if (mode === 'up') rise(dt, player); else if (mode !== 'moon') fly(dt, player); else walk(dt, player);
    },
    dispose() { gauge.remove(); whiteOut(0); T.player.orient = null; T.player.act = null; world.removeRigidBody(body); T.player.gravityK = 1; T.suit(false); scene.traverse((o) => { const m = o as THREE.Mesh; if ((m as any).isMesh || (m as any).isPoints) { m.geometry.dispose(); const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && !Array.isArray(mm)) mm.map.dispose(); } }); },
  };

  // ---------- the way up ----------
  let held = false; const starsM = skyG.children.filter((o) => (o as THREE.Points).isPoints).map((o) => { const m = (o as THREE.Points).material as THREE.PointsMaterial; m.userData.full = m.opacity; return m; });
  /** 0 out of the cloud, 1 "drop the boosters", 2 they fall away, 3 look how round the world is, 4 engines off: floating, 5 tip over and go */
  function next() { part++; pt = 0; }
  function rise(dt: number, player: Player) {
    if (T.ui.open) return; pt += dt; const push = !!room.push, robot = monsterVoice(71, 0.5), ez = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    boost += ((push && part < 4 ? 1 : 0) - boost) * Math.min(1, dt * 4); climb += ((part >= 4 ? 14 : 62 + boost * 70 + Math.min(1, t / 6) * 60) - climb) * Math.min(1, dt * 1.4); alt += climb * dt;
    whiteOut(1 - t / 1.1); air.value = ez((alt - 120) / 900); starsM.forEach((m) => { m.opacity = m.userData.full * ez((alt - 420) / 520); }); earthM.uniforms.t.value = t; earth.position.y = halo.position.y = -(RE + alt); earth.rotation.set(0.5, t * 0.004, 0.2);
    flame = part >= 4 ? Math.max(0, 0.9 - pt * 2.2) : 0.9 + boost * 0.5; glide += stick[0] * dt * 1.6; if (part >= 5) { tilt = 1 - ez(pt / 1.5); glide = Math.atan2(Math.sin(glide), Math.cos(glide)) * (1 - Math.min(1, dt * 4)); flame = ez((pt - 0.5) / 0.8) * 0.8; }
    const sh = part < 4 ? 0.03 + boost * 0.04 : 0, j = () => (Math.random() - 0.5) * sh; ship.g.position.set(j(), j(), 40 + j()); ship.g.rotation.set(-tilt * Math.PI / 2, Math.PI, 0, 'YXZ'); ship.g.rotateZ(glide); ship.fold(1);
    sun.position.set(O.x + 45, O.y + 60, O.z + 85); sun.target.position.set(O.x, O.y, O.z + 40);
    // the cloud we came out of, and the air rushing past
    if (t < 3.2 && Math.random() < dt * 52) { const a = Math.random() * 6.28, d = 8 + Math.random() * 30; clouds.add(new THREE.Vector3(Math.cos(a) * d, 55 + Math.random() * 25, 40 + Math.sin(a) * d), new THREE.Vector3(0, -climb, 0), 4 + Math.random() * 6, 2.2, 0, 0); } clouds.update(dt, 0, T.cam.camera.position.clone().sub(O));
    const sm = streaks.material as THREE.MeshBasicMaterial, m4 = new THREE.Matrix4(); sm.opacity = part < 4 ? 0.34 * Math.max(0, 1 - air.value) * Math.min(1, climb / 120) : 0; streaks.visible = sm.opacity > 0.01; if (streaks.visible) { rush.forEach((q, i) => { q.y -= climb * 1.1 * dt; if (q.y < -45) q.y += 90; streaks.setMatrixAt(i, m4.makeTranslation(q.x, q.y, q.z + 40)); }); streaks.instanceMatrix.needsUpdate = true; }
    player.act = { ...(player.act ?? {}), emo: part === 4 ? 'laugh' : boost > 0.3 || part === 2 ? 'wow' : 'happy', cheer: part === 4 ? 0.75 : boost > 0.3 ? 0.9 : 0 };
    if (part === 0 && t > 4.2) { next(); T.ui.toast(T.usingPad() ? 'Press ✕ to drop the boosters!' : 'Press Space to drop the boosters!', 4); say('The boosters are empty. Drop them!', robot); held = true; }
    else if (part === 1) {
      if (!push) held = false;
      if ((push && !held && pt > 0.3) || pt > 5) {
        next(); T.ui.toast('💥 Pop! Bye bye, boosters!', 2.4); say('Pop! Bye bye, boosters!', robot); ship.g.updateMatrixWorld(true);
        ship.pods.forEach((p, i) => { root.attach(p); podV[i].set(p.position.x, 0, p.position.z - 40).setLength(5).setY(4); for (let k = 0; k < 9; k++) clouds.add(p.position, new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9), 0.9, 0.9); });
      }
    } else if (part === 2 && pt > 3.4) next();
    else if (part === 3 && pt > 4.4) { next(); T.ui.toast('🤫 Engines off. You are floating!', 3.4); say('Engines off. Look! Everything is floating!', { rate: 0.95 }); }
    else if (part === 4 && pt > 5.2) { next(); say('Next stop: the stars!', { rate: 1 }); }
    else if (part === 5 && pt > 1.9) { toStars(); return; }
    if (part >= 2) ship.pods.forEach((p, i) => { podV[i].y -= 17 * dt; p.position.addScaledVector(podV[i], dt); p.rotation.x += dt * (1.6 + i * 0.5); p.rotation.y += dt * (i ? -0.8 : 1.1); p.visible = p.position.y > -190; });
    drift += ((part === 4 ? 1 : 0) - drift) * Math.min(1, dt * 1.6);
    floaty.forEach((f, i) => { f.visible = part === 4; const a = i * 1.256 + t * 0.25, r = 0.84 + Math.sin(i * 7) * 0.1; f.position.set(Math.cos(a) * r, 4.95 + Math.sin(t * 0.7 + i * 1.9) * 0.36, 0.5 + Math.sin(a) * r * 1.05); f.rotation.set(t * 0.6 + i, t * 0.45 + i * 2, t * 0.3); });
  }
  function film(): Shot {
    const c = new THREE.Vector3(O.x, O.y, O.z + 40), V = (x: number, y: number, z: number) => c.clone().add(new THREE.Vector3(x, y, z)), L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(ship.g.matrixWorld); ship.g.updateMatrixWorld();
    if (part < 2) { const a = 0.55 + t * 0.09; return { eye: V(Math.sin(a) * 15, 9 + t * 0.5, Math.cos(a) * 15), at: V(0, -2.5, 0), fov: 58 + boost * 12, shake: 0.03 + boost * 0.05 }; }
    if (part === 2) return { eye: V(5.5, 15, 11), at: V(0, -5 - pt * 2.2, 0), fov: 62, shake: 0.02 };
    if (part === 3) { const u = pt / 4.4; return { eye: V(-19 + u * 7, 13 + u * 2, 21), at: V(3 - u * 2, -6.5, -3), fov: 60, shake: 0.012 }; }
    if (part === 4) return { eye: L(1.6 - pt * 0.2, 6.5, 4.5 - pt * 0.12), at: L(0, 5.0, 0.5), up: new THREE.Vector3(0, 1, 0).applyQuaternion(ship.g.quaternion), fov: 44 };
    const u = Math.min(1, pt / 1.8), k = u * u * (3 - 2 * u); return { eye: V(-13 + k * 13, 7 - k * 1.2, 15 + k * 3), at: V(0, 1 + k * 1.6, 0), fov: 56 - k * 6 };
  }
  /** On to the planets: the stick steers now. */
  function toStars() {
    whiteOut(0); mode = 'out'; tilt = drift = glide = 0; upG.visible = false; flyG.visible = true; clouds.clear(); ship.pods.forEach((p) => { p.visible = false; }); floaty.forEach((f) => { f.visible = false; }); starsM.forEach((m) => { m.opacity = m.userData.full; }); T.player.act = null; ship.fold(1); ship.g.rotation.set(0, Math.PI, 0, 'YXZ'); ship.g.position.set(0, 0, z);
    room.tick(T.player); T.cam.pitch = 0.2; T.cam.snap(room.view!().p, 0); T.ui.toast('⭐ Steer and catch the stars!', 3);
  }

  function fly(dt: number, _p: Player) {
    if (busy) dt *= 0.0001;
    const out = mode === 'out', sp = out ? 46 : 58; z -= sp * dt; gas -= dt * (out ? 0.009 : 0.004);
    vx += (stick[0] * 24 - vx) * Math.min(1, dt * 3); vy += (stick[1] * 17 - vy) * Math.min(1, dt * 3); sx = Math.max(-34, Math.min(34, sx + vx * dt)); sy = Math.max(-18, Math.min(20, sy + vy * dt));
    ship.g.position.set(sx, sy, z); ship.g.rotation.set(-vy * 0.018, Math.PI - vx * 0.012, vx * 0.022, 'YXZ'); sun.position.set(O.x + 60, O.y + 45 + sy, O.z + z + 60); sun.target.position.set(O.x, O.y, O.z + z); skyG.position.z = z;
    const at = new THREE.Vector3(O.x + sx, O.y + sy + 2.5, O.z + z);
    for (const s of stars) { s.m.rotation.y += dt * 2.4; if (!s.got && Math.abs(s.m.position.z - z) < 4 && Math.hypot(s.m.position.x - sx, s.m.position.y - sy - 2.5) < 6.5) { s.got = true; s.m.visible = false; caught++; T.sp.burst(W(s.m.position, 0), 22, [0xffd23f, 0xffffff], 7, 0.35, 0); if (caught % 5 === 0) { T.pay(2); T.ui.toast(`⭐ ${caught} stars! 🪙 +2`, 1.8); } } }
    for (const r of rocks) { r.m.rotation.y += dt * 0.4; r.m.position.addScaledVector(r.v, dt); r.hit -= dt; if (r.hit < 0 && Math.abs(r.m.position.z - z) < 5 && Math.hypot(r.m.position.x - sx, r.m.position.y - sy - 2.5) < 5.6) { r.hit = 4; r.v.set((r.m.position.x - sx) * 5, (r.m.position.y - sy) * 5, -34); vx = -Math.sign(r.m.position.x - sx || 1) * 20; T.cam.kick(0.12, 0.4); T.sp.burst(at, 24, [0xa79cc8, 0xffffff], 8, 0.3, 0); say(pick(['Boing! Sorry, Mister Rock!', 'Bonk! Excuse me!', 'Hey! Watch where you fly!']), monsterVoice(40, 1.2)); } }
    if (Math.random() < dt * 14) T.sp.burst(new THREE.Vector3(at.x, at.y, at.z + 8), 1, out ? [0xffa53a, 0xffe08a] : [0x9aa3b8, 0xffffff], 2, 0.3, 0);
    if (out) { for (const p of planets) if (!p.said && z < p.p.at[2] + p.p.r + 95) { p.said = true; T.ui.toast(p.p.name === 'Monster World' ? 'Bye bye, Monster World!' : `🪐 ${p.p.name}`, 2.6); say(p.p.line); } }
    else { putt -= dt; if (putt <= 0) { putt = 4.5; T.cam.kick(0.06, 0.4); T.ui.toast(pick(['Putt... putt... putt...', '⛽ Almost empty! Keep going!', 'Come on, little ship!']), 2); say(pick(['Putt. Putt. Putt. Sputter.', 'We are almost out of gas! Come on, little ship!', 'I can see home!']), monsterVoice(71, 0.5)); } }
    if (z < (out ? -LEN : -520) && !busy) { busy = true; T.fade(true); setTimeout(() => { if (out) arrive(); else T.home(); }, 420); }
  }
  /** Down on the moon: out of the ship, and look how high you can jump! */
  function arrive() {
    mode = 'moon'; room.flying = false; room.view = undefined; room.usables.push(...usables); flyG.visible = false; moonG.visible = true; skyG.position.z = 0; ship.g.position.copy(shipAt); ship.g.rotation.set(0, Math.PI, 0); ship.fold(0); world.createCollider(RAPIER.ColliderDesc.cuboid(2, 1.6, 3.6).setTranslation(shipAt.x, shipAt.y + 2.9, shipAt.z), body);
    const P = T.player; P.seat = null; P.orient = null; P.setSolid(true); P.gravityK = 0.24; P.teleport(O.x + 6, O.y + moonAt(6, 3) + 1.5, O.z + 3, Math.PI * 0.5); P.home.set(O.x + 6, O.y + 3, O.z + 3); T.cam.snap(P.position, -0.6); T.cam.pitch = 0.3; T.fade(false); busy = false; if (gas > 0.8) gas = 0.8;
    T.ui.toast('🌙 You are on the moon! Jump!', 3.5); say('You are on the moon! You are so light here! Try to jump!');
  }
  function walk(dt: number, player: Player) {
    const p = player.position, x = p.x - O.x, zz = p.z - O.z; if (!busy) gas -= dt / 170; sun.position.set(p.x + 38, p.y + 40, p.z + 26); sun.target.position.copy(p); far.forEach((g, i) => { g.rotation.y += dt * 0.02 * (i + 1); });
    crystals.forEach((c, i) => { c.m.rotation.y += dt; if (!c.got) { c.m.position.y = moonAt(c.m.position.x, c.m.position.z) + 0.25 + Math.sin(t * 2 + i) * 0.15; if (Math.hypot(c.m.position.x - x, c.m.position.z - zz) < 2.2 && Math.abs(p.y - O.y - c.m.position.y) < 3) { c.got = true; c.m.visible = false; gems++; T.pay(2); T.sp.burst(W(c.m.position, 0.8), 50, [0x9ff5ff, 0xffa8f0, 0xfff0a0], 5, 0.16, -1); T.ui.toast(gems === crystals.length ? '💎 ALL the crystals! 🪙 +10' : `💎 Star crystal ${gems} / ${crystals.length}! 🪙 +2`, 2.4); if (gems === crystals.length) { T.pay(10); T.sp.firework(new THREE.Vector3(p.x, p.y + 14, p.z)); } } } });
    // too far out: float gently back
    const d = Math.hypot(x, zz); if (player.wheels) player.roll = Math.min(player.roll, d > LAND - 16 && Math.sin(player.facing) * x + Math.cos(player.facing) * zz > 0 ? Math.max(1.5, (LAND - 2 - d) * 0.8) : 15); // so light that a fast buggy would fly off
    if (d > LAND) { player.knock((-x / d) * 7 * dt * 6, (-zz / d) * 7 * dt * 6); if (d > LAND + 8) player.teleport(O.x + (x / d) * (LAND - 3), O.y + moonAt((x / d) * (LAND - 3), (zz / d) * (LAND - 3)) + 1, O.z + (zz / d) * (LAND - 3)); }
    const near = Math.hypot(Z.x - x, Z.z - zz) < 12; zibT -= dt; zib.g.position.set(Z.x, Z.y + Math.max(0, Math.sin(t * 1.3)) * 0.9, Z.z); zib.g.rotation.y = near ? Math.atan2(x - Z.x, zz - Z.z) : Math.sin(t * 0.4); zib.g.scale.setScalar(zib.size * 0.8); poseMonster(zib, t, { emo: 'happy', waveR: near ? Math.max(0, Math.sin(t * 5)) : 0, talk: zibT > 0 ? Math.abs(Math.sin(t * 12)) * 0.7 : 0, lookAt: near ? [x, p.y - O.y + 1.2, zz] : undefined });
    if (gas < 0.32 && low === 0) { low = 1; T.ui.toast('⛽ The gas is running out! Back to the ship!', 4); say('Beep beep! The gas is running out! Come back to the ship!', monsterVoice(71, 0.5)); T.cam.kick(0.06, 0.4); }
    if (gas < 0.16 && low === 1) { low = 2; T.ui.toast('⛽ Hurry! Almost empty!', 3); say('Hurry! Almost empty!', monsterVoice(71, 0.5)); }
    if (gas < 0.08 && low === 2 && !busy) { low = 3; T.ui.toast('🚀 The ship comes to get you!', 3); say('Hold on! I am coming to get you!', monsterVoice(71, 0.5)); goBack(); }
  }
  async function talk() {
    if (busy) return; busy = true; const v = monsterVoice(zib.seed, zib.size);
    try {
      const i = await T.ui.story('👾', '<p style="font-size:28px;font-weight:700">"Zib zob! I am Zib! Did you come from the blue ball?"</p>', [{ text: '🌍 Yes! From Monster World!' }, { text: '🌙 Why can I jump so high?' }, { text: '🧀 Is the moon made of cheese?' }], 'Zib zob! I am Zib! Did you come from the blue ball?'); zibT = 4;
      const s = ['Wow! I see it every night. It is very pretty!', 'The moon is small, so it pulls you down only a little!', 'No, silly! It is rock and dust. I licked it.'][i]; T.ui.toast(`Zib: ${s}`, 4); say(s, v); await new Promise((r) => setTimeout(r, 4000));
      const r = await T.ask('Zib has a puzzle', '👾', 'Zib gives you a moon present!'); if (r) { T.pay(5); T.ui.toast('Zib gave you a present! 🪙 +5', 3); say('Zib zob! So smart! A present for you!', v); T.sp.burst(W(Z, 2), 60, undefined, 5, 0.15, -1); }
    } finally { busy = false; }
  }
  async function leave() {
    if (busy || mode !== 'moon') { if (mode === 'out' && !busy) { busy = true; T.fade(true); setTimeout(() => T.home(), 420); } return; }
    if (low === 0) { busy = true; const i = await T.ui.story('🚀', '<p style="font-size:28px;font-weight:700">Fly home now?</p>', [{ text: '🏠 Yes, let\'s go home' }, { text: '🌙 Stay a little longer' }], 'Fly home now?'); busy = false; if (i === 1) return; }
    goBack();
  }
  function goBack() {
    if (busy) return; busy = true; T.fade(true);
    setTimeout(() => {
      mode = 'back'; ship.fold(1); room.flying = true; room.usables.length = 0; moonG.visible = false; flyG.visible = true; T.player.setSolid(false); T.player.gravityK = 1; z = 60; sx = sy = vx = vy = 0; gas = Math.min(gas, 0.16); putt = 1.2;
      // the way home: our own planet straight ahead
      planets.forEach((p, i) => { p.g.position.set(...([[10, -35, -760], [-130, 40, -300], [260, 60, 40], [-240, 30, -90], [140, -40, -430], [0, 0, 900]] as [number, number, number][])[i]); }); planets[0].g.scale.setScalar(1.7);
      stars.forEach((s, i) => { s.got = false; s.m.visible = i < 14; if (i >= 14) s.got = true; s.m.position.z = -20 - i * 33; }); rocks.forEach((r, i) => { r.v.set(0, 0, 0); r.m.position.z = -60 - i * 60; r.m.visible = i < 7; });
      room.view = () => ({ p: new THREE.Vector3(O.x + sx * 0.8, O.y + sy * 0.8 + 2, O.z + z), h: Math.PI, v: 30, far: 13 }); room.tick(T.player); T.cam.snap(new THREE.Vector3(O.x, O.y + 2, O.z + z), 0); T.cam.pitch = 0.2; T.fade(false); busy = false; T.ui.toast('🌍 Home is straight ahead!', 3);
    }, 420);
  }
  return room;
}
