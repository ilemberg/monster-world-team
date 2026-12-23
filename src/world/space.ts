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
import { tickFire, whiteOut } from '../fx/rocket';
import { buildClimb, type Climb } from './space/climb';

type World = InstanceType<R['World']>;
export interface SpaceTools { ui: LearnUi; sp: Sparkles; cam: FollowCam; player: Player; pay(n: number): void; ask(title: string, icon: string, note: string): Promise<boolean | null>; fade(on: boolean): void; suit(on: boolean): void; home(): void; usingPad(): boolean; lend(kind: 'quad', color: number): void; /** keep the best result of a game; true when it is a new best */ best(id: string, score: number): boolean }
/** `begin`: the trip starts now (the place may have been built a while before) */
export type SpaceRoom = Room & { gas: number; mode: string; tick(player: Player): void; begin(): void; /** for tests */ climb: Climb };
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

export function buildSpace(RAPIER: R, world: World, env: THREE.Texture | null, T: SpaceTools): SpaceRoom {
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

  // ---------- the way up (space/climb.ts) ----------
  const starsM = skyG.children.filter((o) => (o as THREE.Points).isPoints).map((o) => { const m = (o as THREE.Points).material as THREE.PointsMaterial; m.userData.full = m.opacity; return m; });
  flyG.visible = false; const climb = buildClimb({ root, O, ship, sun, stars: starsM, T, done: () => toStars() });

  // ---------- the gas gauge: just a picture and a bar ----------
  const gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:12;display:flex;align-items:center;gap:8px;background:#23305acc;border-radius:999px;padding:6px 14px;font-size:24px'; gauge.innerHTML = '<span>⛽</span><div style="width:190px;height:16px;border-radius:9px;background:#0006;overflow:hidden"><div style="height:100%;width:100%;border-radius:9px;background:#7bd389"></div></div>'; gauge.style.display = 'none'; const barEl = gauge.querySelectorAll('div')[1];
  let mode: 'up' | 'out' | 'moon' | 'back' = 'up', drift = 0; const orient = new THREE.Quaternion(); let t = 0, z = 40, sx = 0, sy = 0, vx = 0, vy = 0, stick = [0, 0], gas = 1, caught = 0, low = 0, busy = false, putt = 0, zibT = 0, look = 0, gems = 0;
  const usables: Usable[] = [], W = (p: THREE.Vector3, y: number) => new THREE.Vector3(O.x + p.x, O.y + p.y + y, O.z + p.z);
  const shipAt = new THREE.Vector3(0, moonAt(0, 0), 0);
  // two moon buggies next to the ship
  rack(moonG, -9, moonAt(-9, 7), 7, 0.5, [['quad', 0xf4f0ff], ['quad', 0xff9ce8]], (p, verb, go) => usables.push({ p: W(p, 1.7), reach: 2.6, verb: () => (busy ? '' : verb), use: go }), (k, c) => T.lend(k as 'quad', c));
  usables.push({ p: W(shipAt, 2.0), reach: 7, verb: () => (busy ? '' : 'Fly home'), name: 'spaceship', use: () => { void leave(); } });
  usables.push({ p: W(Z, 2.4), reach: 4.6, verb: () => (busy ? '' : 'Talk'), name: 'Zib', use: () => { void talk(); } });
  usables.push({ p: W(flagP, 1.8), reach: 2.8, verb: () => (flag.visible || busy ? '' : 'Plant your flag'), use: () => { flag.visible = true; flagRing.visible = false; T.sp.burst(W(flagP, 2), 60, undefined, 5, 0.15, -1); T.sp.firework(W(flagP, 14)); T.pay(3); T.ui.toast('🚩 Your flag is on the moon! 🪙 +3', 3); say('Your very own flag, on the moon!'); } });
  usables.push({ p: W(tel, 2.4), reach: 2.6, verb: () => (busy ? '' : 'Look at the planets'), use: () => { const p = [PLANETS[1], PLANETS[2], PLANETS[3], PLANETS[4], PLANETS[5]][look++ % 5], more = ['Mars has the tallest mountain of any planet!', 'More than a thousand Earths could fit inside Jupiter!', 'Saturn is so light that it would float in a giant bathtub!', 'One year on Uranus is as long as 84 years on Earth!', 'Neptune has the fastest winds of all the planets!'][(look - 1) % 5]; T.ui.toast(`🔭 ${p.name}: ${more}`, 4.5); say(more); } });
  const room: SpaceRoom = {
    climb,
    begin() { document.body.appendChild(gauge); T.suit(true); climb.begin(); },
    scene, name: 'SPACE', theme: 'lobby', spawn: O.clone(), usables: [], items: [], held: null, flying: true, get gas() { return gas; }, set gas(v) { gas = v; }, get mode() { return mode; },
    get wheels() { return mode === 'moon' && !busy; },
    grab() {}, throwHeld() {}, camera() {}, onExit() {}, exit: () => { void leave(); }, steer: (x, y) => { stick = [x, y]; },
    view: () => ({ p: new THREE.Vector3(O.x + sx * 0.8, O.y + sy * 0.8 + 2, O.z + z), h: Math.PI, v: 30, far: 13 }),
    step() {}, tick(player) {
      if (mode === 'moon') return; drift = mode === 'up' ? climb.drift : 0; ship.g.updateMatrixWorld(); const s = ship.seat.clone().applyMatrix4(ship.g.matrixWorld); ship.g.getWorldQuaternion(orient); if (drift) { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(orient); s.addScaledVector(u, drift * (0.16 + Math.sin(t * 1.7) * 0.07)); } player.seat = { x: s.x, y: s.y, z: s.z, facing: Math.PI }; player.orient = orient;
    },
    shot: () => (mode === 'up' ? climb.shot() : null), skip: () => { if (mode === 'up') toStars(); },
    update(dt, player) {
      t += dt; barEl.style.width = `${Math.max(0, gas) * 100}%`; barEl.style.background = gas < 0.3 ? '#ff5470' : gas < 0.55 ? '#ffc928' : '#7bd389'; gauge.style.display = T.ui.open || mode === 'up' ? 'none' : 'flex'; tickFire(dt);
      for (const p of planets) p.m.rotation.y += dt * 0.05; ship.burn(mode === 'moon' ? 0 : mode === 'up' ? climb.flame : mode === 'out' || Math.sin(t * 17) + Math.sin(t * 5) > -0.6 ? 0.75 + Math.sin(t * 40) * 0.08 : 0);
      if (mode === 'up') climb.step(dt, !!room.push, stick[0], player); else if (mode !== 'moon') fly(dt, player); else walk(dt, player);
    },
    dispose() { gauge.remove(); whiteOut(0); T.player.orient = null; T.player.act = null; world.removeRigidBody(body); T.player.gravityK = 1; T.suit(false); scene.traverse((o) => { const m = o as THREE.Mesh; if ((m as any).isMesh || (m as any).isPoints) { m.geometry.dispose(); const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && !Array.isArray(mm)) mm.map.dispose(); } }); },
  };

  /** On to the planets: the stick steers now. */
  function toStars() {
    climb.end(); mode = 'out'; drift = 0; flyG.visible = true; T.player.act = null; ship.fold(1); ship.g.rotation.set(0, Math.PI, 0, 'YXZ'); ship.g.position.set(0, 0, z);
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
