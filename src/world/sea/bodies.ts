// What the five giants of the sea look like. All of them are nice: big round eyes, small smiles.
import * as THREE from 'three';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { Beast, Skin, fur, part, INK, L, PI, TAU, WHITE } from '../zoo/rig';
import { Tubes } from './tubes';

const PINK = 0xff9ab8, RED = 0xe8434f, YEL = 0xffc93a, BLUE = 0x3d8bff, CREAM = 0xfff0c8;
export const RAIN = [0xff5a6e, 0xff9a3c, 0xffe04a, 0x57d06a, 0x3fb4ff, 0x9b6bff, 0xff7ad0];

// ================= Wavy the sea serpent =================
export const SERPENT = { rings: 92, long: 66 };
export function serpent() {
  const b = new Beast('wavy'), G = 0x22b8a6, D = 0x12857f, h = new Skin(); b.voice = { pitch: 0.42, rate: 0.82, who: 'he' }; b.turn = 1.1; b.gape = 0.3;
  h.s(1, G, 0, 0.3, 0.2, { sx: 2.25, sy: 1.95, sz: 2.3 }, 34).s(1, G, 0, -0.15, 2.6, { sx: 1.75, sy: 1.15, sz: 2.1 }, 32).s(1, 0x4fd6c2, 0, 0.35, 3.6, { sx: 1.35, sy: 0.75, sz: 1.15 });
  for (const s of [-1, 1]) { h.s(0.17, INK, s * 0.5, 0.72, 4.45, {}, 12).s(0.78, G, s * 1.15, 1.75, 0.95).s(0.46, PINK, s * 1.55, 0.05, 2.2, { sz: 1.2, sx: 0.5 }, 16); // cheeks and brows
    // big ears like fins
    for (let i = 0; i < 4; i++) { const a = -0.7 + i * 0.45; h.cone(0.5, 3.1 - Math.abs(i - 1.5) * 0.35, i % 2 ? 0xff8f5a : 0xffb35c, s * (2.6 + Math.cos(a) * 0.7), 0.7 + Math.sin(a) * 1.7, -0.5, { rz: s * (-L + a), sz: 0.22 }, 8); } h.s(0.7, D, s * 1.95, 0.5, -0.45, { sz: 0.5 }); }
  h.eyes(1.15, 1.85, 1.35, 0.8, 0.22, 0.56); for (let i = 0; i < 5; i++) h.cone(0.42, 1.5 - i * 0.12, i % 2 ? 0xffb35c : 0xff8f5a, 0, 2.5 - i * 0.12, 0.7 - i * 0.75, { rx: -0.35 - i * 0.18, sx: 0.35 }, 8);
  b.head = part(b.g, h); b.lids = part(b.head, new Skin().s(0.84, D, -1.15, 1.85, 1.33).s(0.84, D, 1.15, 1.85, 1.33)); b.lids.visible = false;
  b.jaw = part(b.head, new Skin().s(1, 0x7fe0d0, 0, -0.1, 1.55, { sx: 1.45, sy: 0.55, sz: 1.95 }, 30).s(1, 0xd8506a, 0, 0.1, 1.5, { sx: 1.2, sy: 0.4, sz: 1.7 }).s(0.6, 0xff8aa0, 0, 0.32, 1.9, { sy: 0.4, sz: 1.5 }).cone(0.17, 0.42, WHITE, -0.95, 0.5, 2.5, {}, 8).cone(0.17, 0.42, WHITE, 0.95, 0.5, 2.5, {}, 8), 0, -0.85, 0.9);
  const tube = new Tubes(1, SERPENT.rings, 14, (_k, u, a, i) => { const e = Math.min(a, 1 - a); if (e < 0.04) return i % 4 < 2 ? 0xff8f5a : 0xffb35c; if (e > 0.36) return CREAM; if (e > 0.29) return 0x9be8d2; return Math.floor(u * 23) % 4 === 1 ? 0x62d8f0 : e < 0.12 ? D : G; }, fur);
  return { b, tube };
}

// ================= Grandma Shell, the turtle who looks like an island =================
/** the shell's height over the water, by the way from its middle */
export const shellAt = (d: number) => (d > 16 ? -9 : d < 4 ? 3.5 - d * d * 0.02 : 3.18 - (d - 4) * 0.2 - Math.max(0, d - 4) ** 2 * 0.0198);
export function turtle() {
  const b = new Beast('grandma'), G = 0x86cf8a, D = 0x5cae72, h = new Skin(); b.voice = { pitch: 0.75, rate: 0.78, who: 'granny' }; b.turn = 0.9; b.gape = 0.26;
  h.s(1, G, 0, 0, 0, { sx: 2.5, sy: 2.25, sz: 2.55 }, 34).s(1, G, 0, -0.55, 1.5, { sx: 1.95, sy: 1.35, sz: 1.7 }, 30).s(0.14, INK, -0.4, 0.05, 3.05, {}, 10).s(0.14, INK, 0.4, 0.05, 3.05, {}, 10).eyes(1.02, 0.75, 1.75, 0.72, 0.24, 0.55);
  // glasses, a grey bun with a flower, wrinkles
  for (const s of [-1, 1]) h.add(new THREE.TorusGeometry(0.93, 0.1, 10, 34), 0xd9a441, s * 1.06, 0.72, 2.3, { ry: s * 0.2 }).add(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), 0xd9a441, s * 2.12, 0.8, 1.2, { rx: L, rz: s * 0.12 }).s(0.42, PINK, s * 1.75, -0.45, 1.75, { sx: 0.5 }, 16).box(0.7, 0.09, 0.1, D, s * 1.0, 1.95, 1.62, { rz: s * -0.12, rx: -0.5 });
  h.add(new THREE.TorusGeometry(0.24, 0.08, 8, 16, PI), 0xd9a441, 0, 0.78, 2.6); const hair = 0xd7dbe8; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; h.s(0.85, hair, Math.cos(a) * 1.25, 1.72, Math.sin(a) * 1.15 - 0.45, {}, 16); } h.s(1.1, hair, 0, 2.2, -0.45).s(0.95, hair, 0, 3.2, -0.6).add(new THREE.TorusGeometry(0.72, 0.16, 8, 22), 0xff6f91, 0, 2.62, -0.55, { rx: L }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; h.s(0.26, 0xffffff, 0.72 + Math.cos(a) * 0.3, 3.4 + Math.sin(a) * 0.3, 0.12, { sz: 0.5 }, 10); } h.s(0.2, YEL, 0.72, 3.4, 0.24, {}, 10);
  b.head = part(b.g, h); b.lids = part(b.head, new Skin().s(0.76, D, -1.02, 0.75, 1.72).s(0.76, D, 1.02, 0.75, 1.72)); b.lids.visible = false; b.jaw = part(b.head, new Skin().s(1, 0xa8e0a8, 0, -0.1, 1.1, { sx: 1.6, sy: 0.5, sz: 1.5 }, 28).s(1, 0xd8506a, 0, 0.08, 1.05, { sx: 1.3, sy: 0.36, sz: 1.3 }), 0, -1.45, 0.4);
  const neck = new Tubes(1, 14, 14, (_k, _u, a, i) => (Math.min(a, 1 - a) > 0.34 ? 0xd6f0c4 : i % 3 ? G : D), fur);
  // the shell: hexagons at the rim, then sand, then grass
  const R = 36, S = 72, pos: number[] = [], col: number[] = [], I: number[] = [], c = new THREE.Color(), hex = (x: number, z: number) => { const s = 3.3, q = (x * 0.57735 - z / 3) / (s * 0.57735), r = (z * 2) / 3 / (s * 0.57735); let a = Math.round(q), e = Math.round(r), t = Math.round(-q - r); const da = Math.abs(a - q), de = Math.abs(e - r), dt = Math.abs(t + q + r); if (da > de && da > dt) a = -e - t; else if (de > dt) e = -a - t; const cx = s * (a + e / 2), cz = (s * 0.866) * e; return { edge: Math.hypot(x - cx, z - cz) > s * 0.46, n: a * 7 + e * 13 }; };
  const isGrass = (x: number, z: number) => Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 5) * 0.7 < 7.6, isSand = (x: number, z: number) => Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 7 + 1) * 0.5 < 10.4;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const d = (i / R) * 15.6, a = (j / S) * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.06; pos.push(x, shellAt(d) + (isGrass(x, z) ? Math.sin(x * 1.3) * Math.sin(z * 1.7) * 0.05 : 0), z); const q = hex(x, z); c.set(isGrass(x, z) ? (q.n % 2 ? 0x74c94e : 0x68bd48) : isSand(x, z) ? 0xf6dfa4 : q.edge ? 0x6b4a2e : [0xa9713c, 0xbb8246, 0x9b6536][Math.abs(q.n) % 3]); col.push(c.r, c.g, c.b); if (i < R && j < S) { const v = i * (S + 1) + j, w = v + S + 1; I.push(v, v + 1, w, w, v + 1, w + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); const shell = new THREE.Mesh(g, fur); shell.castShadow = shell.receiveShadow = true; shell.userData.noCollide = true; b.g.add(shell);
  const Y = (x: number, z: number) => shellAt(Math.hypot(x, z / 1.06)), k = new Skin(), palms: [number, number, number][] = [[-3.6, -2.2, 5.2], [3.2, -4.4, 4.3], [-1.2, 4.4, 3.7]];
  for (const [x, z, t] of palms) { const y = Y(x, z), lean = x > 0 ? 0.9 : -0.9; k.tube([[x, y - 0.3, z], [x + lean * 0.3, y + t * 0.5, z], [x + lean, y + t, z + 0.2]], 0.3, 0.17, 0xa9764a, 14, 9); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, dx = Math.cos(a), dz = Math.sin(a), tx = x + lean, ty = y + t, tz = z + 0.2; k.add(new THREE.ConeGeometry(0.52, 2.9, 5).rotateX(L).translate(0, 0, 1.45), i % 2 ? 0x4fbf5a : 0x3fa84e, tx, ty + 0.1, tz, { ry: Math.atan2(dx, dz), rx: 0, sy: 0.22 }).add(new THREE.ConeGeometry(0.3, 1.5, 5).rotateX(L + 0.75).translate(0, -0.5, 0.5), 0x3fa84e, tx + dx * 2.7, ty + 0.12, tz + dz * 2.7, { ry: Math.atan2(dx, dz), sy: 0.6 }); } for (let i = 0; i < 3; i++) k.s(0.22, 0x7a4a2a, x + lean + Math.cos(i * 2.1) * 0.3, y + t - 0.18, z + 0.2 + Math.sin(i * 2.1) * 0.3, {}, 10); }
  // somebody's holiday: a chair, a parasol, a little post box, flowers
  { const x = 4.6, z = 4.2, y = Y(x, z); k.box(1.1, 0.12, 1.9, 0xff6f91, x, y + 0.42, z, { ry: 0.6, rx: -0.06 }).box(1.1, 0.12, 1.2, 0xffffff, x - 0.72, y + 0.82, z - 1.02, { ry: 0.6, rx: 0.85 }); for (const s of [-1, 1]) for (const q of [-0.7, 0.7]) k.cyl(0.05, 0.05, 0.5, 0xb98a55, x + Math.cos(0.6) * s * 0.5 + Math.sin(0.6) * q, y + 0.18, z - Math.sin(0.6) * s * 0.5 + Math.cos(0.6) * q, {}, 6); const ux = 6.1, uz = 2.6, uy = Y(ux, uz); k.cyl(0.05, 0.05, 2.9, WHITE, ux, uy + 1.3, uz, {}, 8); for (let i = 0; i < 8; i++) k.add(new THREE.SphereGeometry(1.7, 5, 6, (i / 8) * TAU, TAU / 8, 0, 1.0), i % 2 ? WHITE : BLUE, ux, uy + 1.35, uz, { sy: 0.95 }); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 1.5 + ((i * 31) % 60) / 10.5, x = Math.cos(a) * d, z = Math.sin(a) * d, y = Y(x, z); k.cyl(0.03, 0.03, 0.4, 0x3fa84e, x, y + 0.2, z, {}, 5).s(0.15, RAIN[i % 7], x, y + 0.46, z, { sy: 0.6 }, 9).s(0.07, YEL, x, y + 0.55, z, {}, 7); }
  part(b.g, k);
  const flip = [[-14.2, 7.5, -0.7, 1], [14.2, 7.5, 0.7, 1], [-12.6, -10.5, -2.3, 0.72], [12.6, -10.5, 2.3, 0.72]].map(([x, z, ry, s]) => { const o = part(b.g, new Skin().s(1, G, 0, 0, 3.4, { sx: 2.2, sy: 0.55, sz: 4.6 }, 28).s(1, D, -0.3, 0.25, 3.9, { sx: 1.5, sy: 0.45, sz: 3.2 }, 22), x, -0.7, z); o.rotation.order = 'YXZ'; o.rotation.y = ry; o.scale.setScalar(s); return o; });
  return { b, neck, flip, shell };
}

// ================= Inky the octopus =================
export const ARM = { n: 8, rings: 46 };
export function octopus() {
  const b = new Beast('inky'), P = 0xb06af5, D = 0x8a48d6, h = new Skin(); b.voice = { pitch: 0.55, rate: 1.02 }; b.turn = 0.5; b.gape = 0.3;
  h.s(1, P, 0, 3.6, -0.4, { sx: 5.3, sy: 6.2, sz: 5.2 }, 44).s(1, P, 0, -0.4, 0.2, { sx: 4.7, sy: 3.1, sz: 4.7 }, 36).eyes(2.0, 1.7, 3.95, 1.45, 0.3, 0.56);
  { const q = new THREE.Quaternion(), e = new THREE.Euler(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 60; i++) { const y = 1 - ((i + 0.5) / 60) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (y < -0.1 || (z > 0.55 && y < 0.72)) continue; e.setFromQuaternion(q.setFromUnitVectors(up, d.set(x / 5.3, y / 6.2, z / 5.2).normalize())); const k = 0.5 + ((i * 37) % 10) * 0.045; h.s(1, 0xd9a6ff, x * 5.24, 3.6 + y * 6.13, -0.4 + z * 5.14, { sx: k, sy: 0.16, sz: k, rx: e.x, ry: e.y, rz: e.z }, 14); } }
  for (const s of [-1, 1]) h.s(0.75, PINK, s * 3.5, 0.0, 3.35, { sx: 0.7, sz: 0.5 }, 18).add(new THREE.TorusGeometry(1.15, 0.15, 8, 16, 1.7).rotateZ(Math.PI / 2 - 0.85), D, s * 2.05, 2.75, 4.55, { rz: s * -0.12, ry: s * 0.35, rx: -0.12 });
  // a sailor hat
  h.cyl(2.7, 2.5, 1.5, WHITE, 0.5, 10.1, -0.6, { rz: -0.12 }, 36).cyl(2.75, 2.75, 0.45, BLUE, 0.42, 9.6, -0.6, { rz: -0.12 }, 36).s(2.75, WHITE, 0.6, 10.8, -0.6, { sy: 0.32, rz: -0.12 }, 32).s(0.5, RED, 0.75, 11.8, -0.6);
  b.head = part(b.g, h); const lid = (c: number) => { const k = new Skin(); for (const s of [-1, 1]) k.s(1.53, c, s * 2, 1.7, 3.93).s(1.17, c, s * 2.27, 1.7, 4.79); return k; }; b.lids = part(b.head, lid(D)); b.lids.visible = false;
  // eyes shut tight with joy, for the hug
  const smile = lid(P); for (const s of [-1, 1]) smile.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1, az = t * 1.0 + s * 0.12, el = 0.42 - 0.62 * t * t; return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(1.2); })), 24, 0.13, 8), 0x2a1242, s * 2.27, 1.7, 4.79); const joy = part(b.head, smile); joy.visible = false;
  b.jaw = part(b.head, new Skin().s(1, 0x5a2a86, 0, 0, 0, { sx: 1.25, sy: 0.5, sz: 0.55 }).s(1, 0xff8aa0, 0, -0.12, 0.22, { sx: 0.8, sy: 0.3, sz: 0.42 }), 0, -0.75, 4.55);
  const arms = new Tubes(ARM.n, ARM.rings, 11, (_k, u, a, i) => { const e = Math.min(a, 1 - a); return e < 0.14 ? (i % 2 ? 0xffd9f2 : 0xff9fd8) : e < 0.2 ? 0xf0c0ff : u > 0.93 ? 0xffd9f2 : i % 6 < 2 ? 0xc78bff : P; }, fur);
  // what the arms hold: a tea cup, an umbrella, a paint brush
  const cup = part(b.g, new Skin().cyl(1.25, 0.8, 1.5, WHITE, 0, 0.75, 0, {}, 24).cyl(1.27, 1.27, 0.2, 0xff6f91, 0, 1.4, 0, {}, 24).cyl(1.1, 1.1, 0.06, 0x8a5a33, 0, 1.52, 0, {}, 20).add(new THREE.TorusGeometry(0.5, 0.13, 8, 18), WHITE, 1.35, 0.8, 0)), um = new Skin(); um.cyl(0.1, 0.1, 5, 0xb98a55, 0, 1.6, 0, {}, 8); for (let i = 0; i < 8; i++) um.add(new THREE.SphereGeometry(3.4, 5, 8, (i / 8) * TAU, TAU / 8, 0, 1.15), RAIN[i % 7], 0, 0.9, 0); const brolly = part(b.g, um);
  const brush = part(b.g, new Skin().cyl(0.22, 0.28, 4.4, 0xf0a050, 0, 1.4, 0, {}, 12).cyl(0.42, 0.34, 0.7, 0xc8ccd8, 0, 3.8, 0, {}, 14).cone(0.62, 1.7, 0x3fb4ff, 0, 4.9, 0, {}, 16));
  const balls = RAIN.slice(0, 5).map((c) => part(b.g, new Skin().s(1.0, c, 0, 0, 0, {}, 22).add(new THREE.TorusGeometry(1.0, 0.12, 8, 28), WHITE)));
  return { b, arms, cup, brolly, brush, balls, joy };
}

// ================= Jilly the jellyfish, who floats over the sea =================
export const STRING = { n: 14, rings: 20 };
export function jelly() {
  const b = new Beast('jilly'), h = new Skin(); b.voice = { pitch: 1.55, rate: 0.9, who: 'fairy' }; b.turn = 0.6; b.gape = 0.3;
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, transparent: true, opacity: 0.72, emissive: 0xffffff, emissiveIntensity: 0.32, side: THREE.DoubleSide, depthWrite: false }); glass.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb; { float rim = 1.0 - abs(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance += vColor.rgb * rim * rim * 0.9; }'); }; glass.customProgramCacheKey = () => 'jilly-glass';
  // the bell, with a wavy rim
  const R = 30, S = 80, pos: number[] = [], col: number[] = [], I: number[] = [], c = new THREE.Color(), c2 = new THREE.Color(); for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const u = i / R, a = (j / S) * TAU, th = u * 1.86, w = Math.max(0, u - 0.72) / 0.28, r = Math.sin(th) * 10 * (1 + w * 0.07 * Math.sin(a * 16)), y = Math.cos(th) * 7.6 + w * Math.cos(a * 16) * 0.35; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); c.set(0xff8ae0).lerp(c2.set(0x8f7bff), u); if (Math.cos(a * 8) > 0.86 && u > 0.12) c.lerp(c2.set(0xfff0ff), 0.55); if (u > 0.94) c.set(0xfff2a8); col.push(c.r, c.g, c.b); if (i < R && j < S) { const v = i * (S + 1) + j, q = v + S + 1; I.push(v, v + 1, q, q, v + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); const bell = new THREE.Mesh(g, glass); bell.renderOrder = 4; bell.userData.noCollide = true; b.g.add(bell);
  // the face sits on the front of the bell
  h.eyes(2.2, 0.4, 9.0, 1.15, 0.24, 0.6); for (const s of [-1, 1]) h.s(0.75, 0xff5fae, s * 3.9, -1.0, 8.5, { sz: 0.35, ry: s * 0.4 }, 18).tube([[s * 1.4, 1.95, 9.35], [s * 2.2, 2.3, 9.2], [s * 3.0, 2.0, 8.95]], 0.1, 0.1, 0x7a3fb0, 12, 6); b.head = part(b.g, h); b.lids = part(b.head, new Skin().s(1.2, 0xd860c8, -2.2, 0.4, 8.98).s(1.2, 0xd860c8, 2.2, 0.4, 8.98)); b.lids.visible = false; b.jaw = part(b.head, new Skin().s(1, 0x7a2a6a, 0, 0, 0, { sx: 0.95, sy: 0.45, sz: 0.4 }).s(1, 0xff8aa0, 0, -0.1, 0.16, { sx: 0.6, sy: 0.26, sz: 0.3 }), 0, -1.6, 9.35);
  const dots = new Kit(); for (let i = 0; i < 70; i++) { const u = 0.1 + ((i * 0.618) % 1) * 0.72, a = i * 2.39996, th = u * 1.86, r = Math.sin(th) * 10.05; if (Math.sin(a) > 0.55 && u > 0.5) continue; dots.add(new THREE.SphereGeometry(0.16 + (i % 4) * 0.06, 10, 8), RAIN[i % 7], Math.cos(a) * r, Math.cos(th) * 7.65, Math.sin(a) * r); } const spark = part(b.g, dots); shine(spark.children[0] as THREE.Object3D, 1);
  const strings = new Tubes(STRING.n, STRING.rings, 8, (k, u, _a, i) => (k < 5 ? (i % 2 ? 0xffc4f0 : 0xff9ae0) : u > 0.92 ? 0xfff2a8 : RAIN[(k + Math.floor(u * 5)) % 7]), glass); strings.mesh.renderOrder = 3; strings.mesh.castShadow = false;
  return { b, bell, strings, spark };
}

// ================= Lumo the lantern fish, deep down =================
export function lantern() {
  const b = new Beast('lumo'), C = 0x3b4fc4, D = 0x2a378f, LIT = 0x9be8ff, h = new Skin(); b.voice = { pitch: 0.3, rate: 0.8 }; b.turn = 0; b.gape = 0.2;
  h.s(1, C, 0, 0, 0, { sx: 5.4, sy: 5.0, sz: 5.9 }, 44).s(1, 0x7f92f0, 0, -1.6, 0.9, { sx: 4.7, sy: 3.9, sz: 5.2 }, 36).eyes(2.45, 2.1, 4.1, 1.5, 0.32, 0.55); for (const s of [-1, 1]) h.s(0.75, 0xff8ac0, s * 4.3, 0.1, 3.3, { sx: 0.45 }, 18).box(2.0, 0.34, 0.34, D, s * 2.6, 4.05, 4.1, { rz: s * -0.16, ry: s * 0.4 });
  for (let i = 0; i < 5; i++) h.cone(0.7, 2.3 - Math.abs(i - 1.5) * 0.3, 0xff9a5c, 0, 5.2 - i * i * 0.13, -0.2 - i * 1.15, { rx: -0.3 - i * 0.22, sx: 0.3 }, 8);
  part(b.g, h); b.lids = part(b.g, new Skin().s(1.56, D, -2.45, 2.1, 4.07).s(1.56, D, 2.45, 2.1, 4.07)); b.lids.visible = false;
  const j = new Skin(); j.s(1, 0x5a6ee0, 0, -0.3, 3.0, { sx: 3.9, sy: 1.25, sz: 3.6 }, 32).s(1, 0xb83a5a, 0, 0.35, 2.9, { sx: 3.3, sy: 0.8, sz: 3.1 }, 26); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27; j.cone(0.3 + (i % 2) * 0.1, 1.0 + (i % 3) * 0.3, WHITE, Math.sin(a) * 3.5, 1.05, 3.0 + Math.cos(a) * 3.0, { rx: 0.08 }, 8); } b.jaw = part(b.g, j, 0, -1.9, 1.2);
  const glow = new Kit(); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 12, y = -2.2 + u * 3.6, z = -3.6 + ((i * 7) % 11) * 0.42, x = 5.42 * Math.sqrt(Math.max(0, 1 - (y / 5.02) ** 2 - (z / 5.92) ** 2)); glow.ball(0.2 + (i % 3) * 0.07, LIT, s * x, y, z); } shine(part(b.g, glow).children[0] as THREE.Object3D, 1);
  const fins = [-1, 1].map((s) => part(b.g, new Skin().s(1, 0xff9a5c, s * 1.7, 0, -0.5, { sx: 2.0, sy: 0.3, sz: 1.4 }, 22).s(1, 0xffc07a, s * 2.2, 0.12, -0.6, { sx: 1.2, sy: 0.26, sz: 0.9 }, 18), s * 5.0, -0.6, 0.2)), tail = part(b.g, new Skin().s(1, 0xff9a5c, 0, 1.6, -2.3, { sx: 0.35, sy: 2.4, sz: 1.5, rx: -0.6 }, 22).s(1, 0xff9a5c, 0, -1.6, -2.3, { sx: 0.35, sy: 2.4, sz: 1.5, rx: 0.6 }, 22).s(1, C, 0, 0, -0.6, { sx: 1.1, sy: 1.5, sz: 1.6 }), 0, 0.2, -5.6);
  const stalk = new Tubes(1, 18, 9, (_k, u) => (u > 0.9 ? LIT : D), fur);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 0.75) })); lamp.userData.noCollide = true;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffe9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); halo.scale.setScalar(9); halo.userData.noCollide = true;
  return { b, fins, tail, stalk, lamp, halo };
}
function haloTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
