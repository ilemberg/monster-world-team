// The bubble city: a glass ball full of air on the bottom of the sea. Houses like coiled snakes
// stand along a street that winds inwards like a snake too, up to the Glow Heart, which shows how
// much of the algae outside is awake. The snakes who live here slither about, play and talk.
import * as THREE from 'three';
import { Kit } from '../kit';
import { monsterVoice } from '../../audio/voice';
import { noClimb } from '../../engine/thin';
import { O, TAU, V, dice, glowMat, turnTo, type Under } from '../under/base';
import type { Door } from '../under/houses';
import { BUBBLE, PARTS, SHINE, deep } from './shape';
import { Snakes, type Skin } from './snakes';

const pick = <A,>(l: A[]) => l[(Math.random() * l.length) | 0];
/** the glass: clear in the middle, bright at the rim, colours swimming over it like on a soap bubble */
/** glass balls with light inside: `uC` is the colour, `uOn` how much they shine */
export function globeMat(color: number, on = 0) {
  return new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uOn: { value: on }, uT: deep.uT },
    vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform vec3 uC; uniform float uOn, uT; void main() { vec3 n = normalize(vN), v = normalize(vV); float f = max(0.0, dot(n, v)), rim = pow(1.0 - f, 2.4), hi = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.55)))), 40.0);
      float sw = sin(vP.y * 5.0 + sin(vP.x * 4.0 + uT * 0.8) * 1.6 + uT * 1.1) * 0.5 + 0.5; vec3 off = mix(vec3(0.05, 0.08, 0.16), uC * 0.16, 0.6) + rim * vec3(0.25, 0.45, 0.6), lit = uC * (0.75 + 0.55 * f + 0.3 * sw) + vec3(1.0) * pow(f, 6.0) * 0.55 + rim * mix(uC, vec3(1.0), 0.5) * 0.5;
      gl_FragColor = vec4(mix(off, lit, uOn) + hi * 0.8, 1.0); }` });
}
export function filmMat(k = 1, both = true) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: both ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...deep, uK: { value: k } },
    vertexShader: 'varying vec3 vN, vV, vP; uniform float uT; void main() { vec3 p = position + normal * sin(uT * 1.1 + position.y * 0.3 + position.x * 0.22) * 0.12; vP = p; vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uK; ${SHINE.replace('uniform vec3 uKid;', '')} void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float s = sin(vP.y * 0.24 + sin(vP.x * 0.13 + uT * 0.3) * 2.2 + uT * 0.35) * 0.5 + 0.5; vec3 c = mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.5, 0.95), s); c = mix(c, vec3(0.55, 1.0, 0.75), 0.5 + 0.5 * sin(vP.x * 0.16 - uT * 0.23 + vP.z * 0.12));
      gl_FragColor = vec4(c * (0.55 + 0.9 * pow(f, 2.0)), (0.035 + 0.5 * pow(f, 2.6) + 0.05 * smoothstep(0.75, 1.0, s)) * uK); }`,
  });
}

/** a house like a snake lying in rings on top of itself, its head on top */
function coilHouse(k: Kit, lit: Kit, r: number, turns: number, c1: number, c2: number, seed: number) {
  const n = turns * 26, M = 12, th = r * 0.24, pos: number[] = [], col: number[] = [], ix: number[] = [], a1 = new THREE.Color(c1), a2 = new THREE.Color(c2), c = new THREE.Color(), H = turns * th * 1.56, at = (u: number) => { const a = u * turns * TAU + seed, q = r * (1 - u ** 1.35 * 0.72); return V(Math.sin(a) * q, th * 0.86 + u * H, Math.cos(a) * q); };
  for (let i = 0; i <= n; i++) { const u = i / n, p = at(u), d = at(Math.min(1, u + 0.004)).sub(at(Math.max(0, u - 0.004))).normalize(), sd = V(0, 1, 0).cross(d).normalize(), up = d.clone().cross(sd), t = th * (1 - u * 0.28) * Math.min(1, 0.15 + u * n * 0.09); for (let j = 0; j <= M; j++) { const w = (j / M) * TAU; pos.push(p.x + (sd.x * Math.sin(w) + up.x * Math.cos(w)) * t, p.y + (sd.y * Math.sin(w) + up.y * Math.cos(w)) * t, p.z + (sd.z * Math.sin(w) + up.z * Math.cos(w)) * t); c.copy(Math.sin(u * turns * 26 + Math.cos(w * 2) * 0.8) > 0.35 ? a2 : a1); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); // the kit paints one colour: put the two back afterwards
  const flat = g.toNonIndexed(), was = flat.attributes.color.array.slice(); k.add(g, 0xffffff); const list = (k as unknown as { parts: THREE.BufferGeometry[] }).parts; (list[list.length - 1].attributes.color.array as Float32Array).set(was as Float32Array);
  // walls inside the rings, so nobody sees through, and the head on top
  k.cyl(r * 0.36, r * 0.98, H, c1, 0, H / 2 + th * 0.4, 0, {}, 22); const hy = at(1).y + th * 0.9, hs = r * 0.3; k.add(new THREE.SphereGeometry(hs * 1.25, 20, 14), c1, 0, hy, hs * 0.2, { sy: 0.8 }).add(new THREE.SphereGeometry(hs, 18, 12), c1, 0, hy - hs * 0.16, hs * 1.15, { sy: 0.62 }); for (const s of [-1, 1]) { k.ball(hs * 0.45, 0xffffff, s * hs * 0.6, hy + hs * 0.8, hs * 0.75).ball(hs * 0.24, 0x1a1230, s * hs * 0.62, hy + hs * 0.84, hs * 1.12, { sx: 0.6 }); lit.ball(hs * 0.2, 0xff8ab0, s * hs * 0.95, hy - hs * 0.15, hs * 1.05, { sz: 0.6 }); } k.add(new THREE.TorusGeometry(hs * 0.6, hs * 0.05, 5, 16, 2.4), 0x2a1a3a, 0, hy - hs * 0.3, hs * 1.35, { rx: Math.PI / 2 + 0.2, rz: 0.37 });
  return { H: hy + hs, th };
}

export interface House { a: number; /** where it stands: how far from the middle */ d: number; r: number; turns: number; c: [number, number, number]; sign: string }
export const HOUSES: House[] = [
  { a: 0.72, d: 31, r: 4, turns: 4, c: [0x3a9a6a, 0xd8f07a, 0xd84a6a], sign: '📏' }, { a: 1.48, d: 32, r: 3.7, turns: 4, c: [0xb04a9a, 0xffb0e0, 0x3a9a8a], sign: '🥤' }, { a: 2.3, d: 31, r: 3.8, turns: 4, c: [0xd8802a, 0xffe07a, 0x5a4ab8], sign: '🎩' },
  { a: -0.72, d: 31, r: 4.2, turns: 3, c: [0x4a5ac8, 0x8ae0ff, 0xe8a02a], sign: '🎵' }, { a: -1.48, d: 32, r: 3.7, turns: 4, c: [0xd85a5a, 0xffc8a0, 0x3a7ab8], sign: '🥚' }, { a: -2.3, d: 31, r: 4.1, turns: 6, c: [0x2a8a9a, 0xb0ffd8, 0xc84ab0], sign: '🌀' },
];
/** Old names of the town, and what they like to say */
const TALK: [string, string][] = [
  ['Hello hello! You have legs! How do you know which one goes first?', '🐍'], ['My tail got here an hour after my head!', '😂'], ['I tried to hug my friend. Now we are a knot!', '🪢'], ['When I was a baby I was as short as a noodle.', '🍜'], ['Do not pop the bubble, please! Just kidding. Nobody can pop it.', '🫧'],
  ['Outside you can jump as high as a house!', '🚀'], ['Old Mother Coil is longer than our whole street!', '🐉'], ['The light flowers fell asleep. It is so dark out there now.', '🌺'], ['I lost my shoes. Oh wait. I never had any!', '👟'], ['Have you bounced on the jelly trees yet? Boing!', '🪼'], ['There are twelve pearls in the sea. The clams guard them, but they yawn a lot.', '🦪'],
];
export const cityVoice = (i: number) => monsterVoice(900 + i * 3, 0.5 + (i % 4) * 0.2);

export interface City { snakes: Snakes; doors: Door[]; /** 0-1 for each part: its lamp on the Glow Heart */ lamps: number[]; /** everybody cheers for so long */ cheer: number; /** babies out of their eggs */ babies: () => number; dance: number; hush: () => boolean; heart: THREE.Vector3 }
export function city(U: Under): City {
  const { k, lit } = U.zone('city'), T = U.T, R = dice(611), root = U.root;
  // ================= the glass and the ground =================
  const glass = new THREE.Mesh(new THREE.SphereGeometry(BUBBLE.r, 72, 46), filmMat(1)); glass.position.y = BUBBLE.y; glass.renderOrder = 6; glass.userData.noCollide = true; root.add(glass);
  { const halo = new THREE.Mesh(new THREE.SphereGeometry(BUBBLE.r * 1.35, 40, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vV; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.16, 0.42, 0.75) * pow(f, 3.2) * 0.55, 1.0); }' })); halo.position.y = BUBBLE.y; halo.renderOrder = 1; root.add(halo); U.steps.push(() => { const c = T.cam.camera.position; halo.visible = Math.hypot(c.x - O.x, c.y - O.y - BUBBLE.y, c.z - O.z) > BUBBLE.r + 4; }); } // from far away the city glows through the water
  { // the street: painted stones, a way that winds in like a snake, light in its scales
    const N = 2048, cv = document.createElement('canvas'), ev = document.createElement('canvas'); cv.width = cv.height = ev.width = ev.height = N; const x = cv.getContext('2d')!, e = ev.getContext('2d')!, S = N / (2 * BUBBLE.foot + 1), C = N / 2; e.fillStyle = '#000'; e.fillRect(0, 0, N, N); x.fillStyle = '#6a6494'; x.fillRect(0, 0, N, N);
    for (let r = 1.2; r < BUBBLE.foot + 1; r += 1.9) { const n = Math.max(6, Math.round((r * TAU) / 2.3)), off = R(); for (let i = 0; i < n; i++) { const a0 = ((i + off) / n) * TAU, a1 = a0 + TAU / n - 0.09 / r; x.fillStyle = ['#7d76ac', '#746ca4', '#8880b8', '#6f7ab0', '#837ab0'][(R() * 5) | 0]; x.beginPath(); x.arc(C, C, (r + 0.88) * S, a0, a1); x.arc(C, C, (r - 0.88) * S, a1, a0, true); x.fill(); } }
    const way = (w: number, off = 0) => { x.beginPath(); e.beginPath(); for (let i = 0; i <= 260; i++) { const u = i / 260, a = u * TAU * 1.5, r = BUBBLE.foot - u ** 0.8 * (BUBBLE.foot - 8.5) + off, px = C + Math.sin(a) * r * S, py = C + Math.cos(a) * r * S; if (i) { x.lineTo(px, py); e.lineTo(px, py); } else { x.moveTo(px, py); e.moveTo(px, py); } } x.lineWidth = e.lineWidth = w * S; };
    x.lineCap = e.lineCap = x.lineJoin = 'round'; way(5.4); x.strokeStyle = '#3f8a86'; x.stroke(); way(4.8); x.strokeStyle = '#e8d8a8'; x.stroke();
    for (let i = 0; i < 150; i++) { const u = (i + 0.5) / 150, a = u * TAU * 1.5, r = BUBBLE.foot - u ** 0.8 * (BUBBLE.foot - 8.5), px = C + Math.sin(a) * r * S, py = C + Math.cos(a) * r * S; x.save(); x.translate(px, py); x.rotate(-a + 0.2); x.fillStyle = i % 2 ? '#f0b878' : '#a8d8a0'; x.beginPath(); x.moveTo(0, -1.7 * S); x.lineTo(0.62 * S, 0); x.lineTo(0, 1.7 * S); x.lineTo(-0.62 * S, 0); x.fill(); x.restore(); e.save(); e.translate(px, py); e.rotate(-a + 0.2); e.fillStyle = i % 2 ? '#7a4a18' : '#1c6a4a'; e.beginPath(); e.moveTo(0, -0.9 * S); e.lineTo(0.3 * S, 0); e.lineTo(0, 0.9 * S); e.lineTo(-0.3 * S, 0); e.fill(); e.restore(); }
    e.lineCap = 'round'; for (const off of [-2.55, 2.55]) { way(0.24, off); e.strokeStyle = '#2ae0c8'; e.stroke(); }
    x.fillStyle = '#d8c8f0'; x.beginPath(); x.arc(C, C, 8.6 * S, 0, TAU); x.fill(); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#b8a0e0' : '#efe4ff'; x.beginPath(); x.moveTo(C, C); x.arc(C, C, 8.2 * S, (i / 12) * TAU, ((i + 1) / 12) * TAU); x.fill(); } e.beginPath(); e.arc(C, C, 8.4 * S, 0, TAU); e.lineWidth = 0.3 * S; e.strokeStyle = '#ff9ae0'; e.stroke();
    const tx = new THREE.CanvasTexture(cv), te = new THREE.CanvasTexture(ev); tx.colorSpace = te.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = te.anisotropy = 8; const m = new THREE.Mesh(new THREE.CircleGeometry(BUBBLE.foot + 0.5, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.6 })); m.position.y = 0.04; m.receiveShadow = true; root.add(m);
    U.solid(0, -0.46, 0, BUBBLE.foot - 1, 0.5, BUBBLE.foot - 1);
  }
  // the foot of the glass: a ring of shells and lights, solid but for the two gates
  for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, x = Math.sin(a) * BUBBLE.foot, z = Math.cos(a) * BUBBLE.foot; if (Math.abs(x) < 3.1) continue; k.ball(0.8, i % 3 ? 0x8a7ac0 : 0xc89ad8, x, 0.1, z, { sy: 0.7 }); if (i % 2) lit.ball(0.24, i % 4 === 1 ? 0x5affd8 : 0xffa0e8, x * 0.985, 0.66, z * 0.985); noClimb.add(U.solid(x, 6, z, (BUBBLE.foot * Math.PI) / 96 + 0.1, 7, 0.3, a).handle); }
  // the gates: a snake bends over each, biting its tail
  const skinM = filmMat(2.4); for (const s of [1, -1]) {
    const z = s * BUBBLE.foot; for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI, x = Math.cos(a) * 3.5, y = Math.sin(a) * 4.6; k.ball(0.62 - (i / 26) * 0.3, i % 4 < 2 ? 0x2a9a7a : 0xffd84a, -x, y, z); if (i % 4 === 2) lit.ball(0.17, 0xfff0a0, -x * 0.88, y * 0.9, z + s * 0.42); }
    k.ball(0.95, 0x2a9a7a, 3.5, 0.75, z, { sy: 0.85 }); for (const e of [-1, 1]) k.ball(0.27, 0xffffff, 3.5 + e * 0.4, 1.4, z + s * 0.3).ball(0.15, 0x1a1230, 3.5 + e * 0.42, 1.42, z + s * 0.52); U.round(3.6, 1.5, z, 0.7, 1.5); U.round(-3.6, 1.5, z, 0.6, 1.5);
    const g = new THREE.Mesh(new THREE.CircleGeometry(3.4, 34, 0, Math.PI), skinM); g.scale.y = 1.3; g.position.set(0, 0, z); g.renderOrder = 7; g.userData.noCollide = true; root.add(g); U.lamp(0, 5.2, z, 0x7affd8, 0.8);
  }

  // ================= the houses =================
  const doors: Door[] = []; const signs: THREE.Mesh[] = [];
  HOUSES.forEach((h, i) => {
    const x = Math.sin(h.a) * h.d, z = Math.cos(h.a) * h.d, ry = Math.atan2(-x, -z); k.origin(x, 0, z, ry); lit.origin(x, 0, z, ry); const { H, th } = coilHouse(k, lit, h.r, h.turns, h.c[0], h.c[1], i * 1.3 + 0.4), f = h.r + th + 0.55;
    // the porch with a round door (houses.ts opens it), windows between the rings, a lamp
    k.cyl(1.16, 1.16, 1.9, h.c[1], 0, 1.02, f - 0.95, { rx: Math.PI / 2 }, 26).box(2.3, 1.05, 1.9, h.c[1], 0, 0.5, f - 0.95).add(new THREE.TorusGeometry(0.82, 0.13, 8, 26), 0xfff4d8, 0, 0.86, f + 0.02).box(1.5, 0.12, 0.7, 0xb8a8d8, 0, 0.08, f + 0.35); doors.push({ x, y: 0.02, z, ry, r: f, color: h.c[2] });
    for (const s of [-1, 1]) for (const [a, y] of [[0.85, 1.9], [1.7, 3.5], [2.6, 2]]) { const w = s * a, q = h.r + th * 0.62 - y * 0.24; lit.add(new THREE.SphereGeometry(0.42, 14, 9), 0xffd070, Math.sin(w) * q, y, Math.cos(w) * q, { sy: 1.15 }); k.add(new THREE.TorusGeometry(0.44, 0.09, 7, 20), 0xfff4d8, Math.sin(w) * (q + 0.2), y, Math.cos(w) * (q + 0.2), { ry: w }); }
    lit.ball(0.2, 0xffe8a0, -1.5, 2.5, f - 0.2).ball(0.2, 0xffe8a0, 1.5, 2.5, f - 0.2); for (const s of [-1, 1]) k.cyl(0.04, 0.04, 0.6, 0x6a5a8a, s * 1.5, 2.8, f - 0.2, {}, 6);
    k.origin(0, 0, 0); lit.origin(0, 0, 0); U.round(x, H * 0.4, z, h.r + th * 0.7, H * 0.4); U.solid(x + Math.sin(ry) * (f - 0.95), 1, z + Math.cos(ry) * (f - 0.95), 1.15, 1, 0.94, ry); U.lamp(x + Math.sin(ry) * (f + 1.5), 3, z + Math.cos(ry) * (f + 1.5), 0xffc890, 0.28);
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d')!; q.fillStyle = '#fff6de'; q.beginPath(); q.arc(64, 64, 62, 0, TAU); q.fill(); q.lineWidth = 7; q.strokeStyle = '#e8b84a'; q.stroke(); q.font = '74px system-ui, "Noto Color Emoji", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(h.sign, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x + Math.sin(ry) * (f + 0.12), 2.75, z + Math.cos(ry) * (f + 0.12)); m.rotation.y = ry; root.add(m); signs.push(m);
  });

  // ================= the Glow Heart =================
  const heart = V(0, 9.6, 0), lamps = PARTS.map(() => 0); k.cyl(3.4, 3.9, 0.7, 0x9a8ac8, 0, 0.35, 0, {}, 36).add(new THREE.TorusGeometry(3.4, 0.24, 9, 40), 0xe8dcff, 0, 0.72, 0, { rx: Math.PI / 2 }); lit.cyl(3.1, 3.1, 0.06, 0x3ad8e8, 0, 0.72, 0, {}, 36); U.round(0, 0.45, 0, 3.7, 0.5);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) { const u = i / 39, a = u * 7.5 + (j / 3) * TAU, r = 0.75 + (1 - u) ** 2 * 1.5; k.ball(0.42 - u * 0.2, j === 1 ? 0x3aa88a : 0x2a8a94, Math.sin(a) * r, 0.6 + u * 7.4, Math.cos(a) * r); if (i % 5 === 2) lit.ball(0.13, 0xbfffe0, Math.sin(a) * (r + 0.36), 0.6 + u * 7.4, Math.cos(a) * (r + 0.36)); } U.round(0, 4, 0, 1.2, 4);
  const globes = PARTS.map((p, i) => { const a = (i / 6) * TAU + 0.52, x = Math.sin(a) * 3.3, z = Math.cos(a) * 3.3, y = 5.9 + (i % 2) * 0.9; for (let j = 0; j < 9; j++) { const u = j / 8; k.ball(0.2 - u * 0.07, 0x2a8a94, x * (0.25 + u * 0.75), y + 0.4 - (1 - u) * 1.6 + Math.sin(u * Math.PI) * 0.9, z * (0.25 + u * 0.75)); } const m = new THREE.Mesh(new THREE.SphereGeometry(0.85, 22, 15), globeMat(p.c)); m.position.set(x, y, z); root.add(m); return { m }; });
  const big = new THREE.Mesh(new THREE.SphereGeometry(1.7, 30, 20), globeMat(0xffb0d8, 0.3)), ray = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.7, 54, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x9affe8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); big.position.copy(heart); ray.position.set(0, heart.y + 27, 0); root.add(big, ray); U.lamp(0, 6, 5, 0x9ae8ff, 1.1); U.lamp(0, 6, -5, 0xffa0e0, 0.9);
  { U.steps.push((_dt, t) => { const all = lamps.reduce((a, b) => a + b, 0) / 6; globes.forEach((g, i) => { g.m.material.uniforms.uOn.value = lamps[i] * (1.05 + 0.18 * Math.sin(t * 2 + i)); g.m.scale.setScalar(0.72 + lamps[i] * 0.28 + Math.sin(t * 2 + i) * 0.03 * lamps[i]); }); const beat = Math.max(0, Math.sin(t * 2.4)) ** 6; big.scale.setScalar(0.75 + all * 0.35 + beat * 0.07); big.material.uniforms.uOn.value = 0.25 + all * 0.95 + beat * 0.15; U.lit = all; ray.visible = all > 0.99; ray.material.opacity = ray.visible ? 0.12 + 0.05 * Math.sin(t * 3) : 0; }); }

  // ================= along the street =================
  for (let i = 0; i < 15; i++) { const u = 0.06 + (i / 15) * 0.9, a = u * TAU * 1.5, r = BUBBLE.foot - u ** 0.8 * (BUBBLE.foot - 8.5) + (i % 2 ? 3.4 : -3.4), x = Math.sin(a) * r, z = Math.cos(a) * r; if (r > BUBBLE.foot - 2.5 || HOUSES.some((h) => Math.hypot(Math.sin(h.a) * h.d - x, Math.cos(h.a) * h.d - z) < h.r + 2.8)) continue; // lamps: a thin snake holds up a pearl
    for (let j = 0; j < 14; j++) { const v = j / 13; k.ball(0.15, j % 2 ? 0x5a4a9a : 0x8a7ad0, x + Math.sin(v * 9) * 0.16, 0.12 + v * 2.7, z + Math.cos(v * 9) * 0.16); } lit.ball(0.34, i % 3 ? 0xfff0b0 : 0x9affe8, x, 3.15, z); U.round(x, 1.5, z, 0.3, 1.5); U.lamp(x, 3, z, 0xffe0a0, 0.4); }
  // three bubbles to bounce on, and a ledge high up that only a good bounce reaches
  const PB = [V(-15, 0, -19.5), V(-19, 0, -16), V(-14.5, 0, -14.6)], bm = filmMat(2.6), bubs = PB.map((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(2.1, 28, 18), bm); m.position.set(p.x, 0.25, p.z); m.renderOrder = 7; root.add(m); k.add(new THREE.TorusGeometry(2.05, 0.2, 8, 30), [0xff8ac8, 0x5ad8ff, 0xffd84a][i], p.x, 0.12, p.z, { rx: Math.PI / 2 }); U.round(p.x, 0.9, p.z, 1.75, 0.9); return { m, s: 0 }; });
  k.cyl(1.9, 1.5, 0.4, 0xc89ad8, -23.5, 6.4, -23, {}, 24); lit.add(new THREE.TorusGeometry(1.9, 0.09, 6, 30), 0xffa0e8, -23.5, 6.6, -23, { rx: Math.PI / 2 }); for (let i = 0; i < 20; i++) k.ball(0.36 - i * 0.008, i % 2 ? 0x8a5ab8 : 0xb88ae0, -23.5 + Math.sin(i * 0.8) * 0.35, i * 0.32, -23 + Math.cos(i * 0.8) * 0.35); U.round(-23.5, 6.4, -23, 1.85, 0.2); U.round(-23.5, 3, -23, 0.6, 3);
  U.ticks.push((p, me) => { if (!p.grounded || p.seat || p.carry) return; PB.forEach((b, i) => { if (Math.hypot(me.x - b.x, me.z - b.z) < 1.8 && me.y > 1.6 && me.y < 2.4) { p.bounce(15.5); bubs[i].s = 1; U.burst(V(me.x, me.y + 0.1, me.z), 14, [0x9affe8, 0xffffff, 0xffa0e8], 2.6, 0.08, 1); T.cam.kick(0.04, 0.2); } }); });
  U.steps.push((dt, t) => bubs.forEach((b, i) => { b.s = Math.max(0, b.s - dt * 1.7); const q = Math.sin(b.s * 16) * b.s * 0.2; b.m.scale.set(1 + q + Math.sin(t * 1.7 + i) * 0.015, 1 - q, 1 + q); }));
  // the band's stage: a big shell
  const ST = V(17.5, 0, -17), sry = Math.atan2(-ST.x, -ST.z); k.origin(ST.x, 0, ST.z, sry); lit.origin(ST.x, 0, ST.z, sry); k.cyl(4.4, 4.7, 0.5, 0xffc8e0, 0, 0.25, 0, {}, 34); for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.36; k.add(new THREE.SphereGeometry(1, 12, 9), i % 2 ? 0xff9ac8 : 0xffd8e8, Math.sin(a) * 3.7, 2.4, Math.cos(a) * 3.7, { sx: 0.85, sy: 2.7, sz: 0.3, ry: a, rx: 0 }); lit.ball(0.2, i % 2 ? 0xffe070 : 0x7affe0, Math.sin(a) * 3.7, 5.2 - Math.abs(i - 4) * 0.02, Math.cos(a) * 3.7); } lit.add(new THREE.TorusGeometry(4.45, 0.07, 6, 40), 0xff8ae0, 0, 0.5, 0, { rx: Math.PI / 2 }); k.origin(0, 0, 0); lit.origin(0, 0, 0); U.round(ST.x, 0.25, ST.z, 4.4, 0.25); U.lamp(ST.x * 0.9, 4, ST.z * 0.9, 0xff9ae0, 0.9);
  // pots of small glowing plants
  for (let i = 0; i < 18; i++) { const a = i * 2.4 + 0.4, r = 41 + (i % 3) * 1.6, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 6) continue; k.cyl(0.7, 0.5, 0.7, [0xe87a5a, 0x5a8ae8, 0xe8c04a][i % 3], x, 0.35, z, {}, 16); for (let j = 0; j < 7; j++) { const b = j * 0.9, h = 0.7 + (j % 3) * 0.5; k.cyl(0.04, 0.06, h, 0x3a9a7a, x + Math.sin(b) * 0.26, 0.7 + h / 2, z + Math.cos(b) * 0.26, { rx: Math.cos(b) * 0.24, rz: -Math.sin(b) * 0.24 }, 6); lit.ball(0.12 + (j % 2) * 0.05, [0xffa0e8, 0x9affb0, 0xffe07a, 0x8ad8ff][(i + j) % 4], x + Math.sin(b) * (0.26 + h * 0.22), 0.74 + h, z + Math.cos(b) * (0.26 + h * 0.22)); } U.round(x, 0.6, z, 0.65, 0.6); }

  // ================= the snakes =================
  const skins: Skin[] = [{ a: 0x7a3ac8, b: 0xffd84a, p: 1 }, { a: 0x2a7a4a, b: 0xc8ff5a, p: 0 }, { a: 0xe85a8a, b: 0xffe0f0, p: 2 }, { a: 0x3a6ae0, b: 0x7afff0, p: 0 }, { a: 0xe8902a, b: 0xfff07a, p: 3 }, // mayor, gate keeper, the band
    { a: 0x3ab87a, b: 0xf0ff9a, p: 2 }, { a: 0xd84a4a, b: 0xffc05a, p: 0 }, { a: 0x4a9ae8, b: 0xffffff, p: 1 }, { a: 0xffffff, b: 0xffffff, p: 4 }, { a: 0xb05ae0, b: 0xff9af0, p: 3 }, { a: 0x2a9a9a, b: 0x9affc8, p: 1 }, { a: 0xe8b83a, b: 0xff6a3a, p: 2 }, { a: 0x5a5a8a, b: 0xb8c8ff, p: 0 }, { a: 0xff8a6a, b: 0x7affd8, p: 1 }, { a: 0x8ac83a, b: 0x3a7a2a, p: 0 }, { a: 0xc83a8a, b: 0xffe04a, p: 2 }, // the people of the town
    { a: 0xff9ac8, b: 0xffffff, p: 2 }, { a: 0x7ae0ff, b: 0xffffff, p: 0 }, { a: 0xfff07a, b: 0xff9a3a, p: 2 }, { a: 0x9aff9a, b: 0x2aa86a, p: 0 }, { a: 0xd8a0ff, b: 0xfff0a0, p: 1 }, // babies
    { a: 0x1a6aa8, b: 0x4affe0, p: 0 }, { a: 0x8a2a9a, b: 0xff7ae8, p: 1 }, { a: 0x2a8a5a, b: 0xe0ff5a, p: 2 }, { a: 0xa84a2a, b: 0xffc04a, p: 3 }]; // the ones who swim outside
  const S = new Snakes(root, skins), L = S.list, town = L.slice(5, 16), babies = L.slice(16, 21), way = (u: number) => { const a = u * TAU * 1.5, r = BUBBLE.foot - u ** 0.8 * (BUBBLE.foot - 8.5); return V(Math.sin(a) * r, 0, Math.cos(a) * r); };
  Object.assign(L[0], { x: 5.6, z: 3.6, h: 1, size: 1.25 }); Object.assign(L[1], { x: -5, z: 43, h: 0, size: 1.15 }); [[-1.9, 0.4], [0, -0.7], [1.9, 0.4]].forEach(([x, z], i) => { const c = Math.cos(sry), s = Math.sin(sry); Object.assign(L[2 + i], { x: ST.x + x * c + z * s, y: 0.5, z: ST.z - x * s + z * c, h: sry, size: 0.95 }); });
  const st = town.map((s, i) => { const u = 0.1 + (i / town.length) * 0.82, p = way(u); s.x = p.x; s.z = p.z; s.size = 0.8 + (i % 4) * 0.14; return { u, dir: i % 2 ? 1 : -1, sp: 1.2 + (i % 3) * 0.55, wait: R() * 5, side: (i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.6), line: i }; });
  babies.forEach((b, i) => { b.size = 0.42; b.x = -26 + i * 1.6; b.z = 6 + (i % 2) * 1.6; b.hide = true; });
  // hats: one drawing for each kind
  const HATS: [Kit, number, number[]][] = [
    [new Kit().cyl(0.27, 0.27, 0.42, 0x2a2440, 0, 0.25, 0, {}, 20).cyl(0.43, 0.43, 0.05, 0x2a2440, 0, 0.03, 0, {}, 22).cyl(0.28, 0.28, 0.09, 0xffd84a, 0, 0.12, 0, {}, 20), 0xffffff, [0]],
    [new Kit().cone(0.27, 0.5, 0xffffff, 0, 0.25, 0, {}, 16).ball(0.09, 0xfff0a0, 0, 0.52, 0).add(new THREE.TorusGeometry(0.26, 0.05, 6, 18), 0xfff0a0, 0, 0.03, 0, { rx: Math.PI / 2 }), 0, [5, 9, 13]],
    [new Kit().add(new THREE.SphereGeometry(0.3, 16, 8, 0, TAU, 0, Math.PI / 2), 0xffffff, 0, 0, 0, { sy: 0.8 }).cyl(0.27, 0.27, 0.03, 0xffffff, 0, 0.02, 0.2, {}, 16), 0, [1, 6, 11, 14]],
    [new Kit().ball(0.13, 0xffffff, -0.15, 0.09, 0).ball(0.13, 0xffffff, 0.15, 0.09, 0).ball(0.07, 0xfff0a0, 0, 0.09, 0.03), 0, [7, 10, 15, 16, 20]],
  ], hc = [0xff5a7a, 0x5a9aff, 0xffc83a, 0x5ad88a, 0xb06aff], hm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), hats = HATS.map(([g, c, who]) => { const m = new THREE.InstancedMesh(g.geo(), hm, who.length); m.frustumCulled = false; m.userData.noCollide = true; const q = new THREE.Color(); who.forEach((_, i) => m.setColorAt(i, q.set(c || hc[(i + who.length) % 5]))); root.add(m); return { m, who }; });
  const hp = V(), hq = new THREE.Quaternion(), hs = V(), mt = new THREE.Matrix4(); let talker = -1, dances = 0;
  // the band's things: a drum of shells, a guitar of kelp, rattles
  { const at = (i: number, x: number, y: number, z: number) => { const s = L[2 + i], c = Math.cos(s.h), q = Math.sin(s.h); return [s.x + x * c + z * q, 0.5 + y, s.z - x * q + z * c] as const; }; for (const [x, y, z, r, c] of [[-0.5, 0.4, 0.75, 0.4, 0xff7a5a], [0.5, 0.4, 0.75, 0.4, 0x5ab8ff], [0, 0.55, 1.1, 0.5, 0xffd84a]]) { const p = at(1, x, y, z); k.cyl(r, r * 0.75, y * 1.4, c, p[0], p[1] - 0.1, p[2], {}, 18); lit.cyl(r * 0.92, r * 0.92, 0.05, 0xfff4e0, p[0], p[1] + y * 0.62, p[2], {}, 18); } const p = at(2, 0, 0.9, 0.55); k.ball(0.42, 0x2a9a6a, p[0], p[1], p[2], { sz: 0.35, ry: sry }).cyl(0.05, 0.05, 1.3, 0xb87a4a, p[0] + 0.5, p[1] + 0.35, p[2], { rz: -0.9 }, 8); }
  const S0: City = { snakes: S, doors, lamps, cheer: 0, babies: () => [0, 1, 2, 3, 4].filter((i) => U.has('egg' + i)).length, dance: 0, hush: () => false, heart };
  const inTown = (me: THREE.Vector3) => Math.hypot(me.x, me.z) < BUBBLE.foot && me.y < 40;
  U.use(V(), 2.4, () => (talker >= 0 ? 'Talk to the snake' : ''), () => { if (talker < 0) return; const w = st[talker]; w.wait = 5; const [s, f] = TALK[(w.line = (w.line + 3) % TALK.length)]; U.tell(f, s, cityVoice(talker)); }, 'snake'); const tu = U.usables[U.usables.length - 1];
  U.use(V(ST.x * 0.72, 1.9, ST.z * 0.72), 3.4, () => (S0.dance > 0 ? '' : 'Dance with the band'), () => { S0.dance = 9; dances++; U.tell('🎶', pick(['Shake your rattle! Oh, you have none? Shake your legs!', 'One, two, three, sssslide!', 'We are The Rattles! Dance with us!']), cityVoice(2)); if (U.find('band')) T.pay(5); }, 'band');
  U.use(V(-5, 2.6, 43), 2.8, 'Talk to the gate keeper', () => U.tell('🫧', pick(['Walk right through! Outside a bubble pops over your head, so you can breathe.', 'Out there you are light as a feather. Hold jump to swim up!', 'Your submarine waits just outside my gate.']), cityVoice(7)), 'keeper');
  U.steps.push((dt, t, me) => {
    const night = S0.hush(), here = inTown(me) && !night; S0.cheer = Math.max(0, S0.cheer - dt); S0.dance = Math.max(0, S0.dance - dt); talker = -1; let best = 2.4; const b = T.beat?.(t) ?? t * 2, bp = Math.max(0, Math.sin((b % 1) * Math.PI));
    const face = (s: (typeof L)[number], rest: number, d: number, k2 = 4) => { const a = d < 7 ? Math.atan2(me.x - s.x, me.z - s.z) : rest, q = Math.atan2(Math.sin(a - s.h), Math.cos(a - s.h)); s.look += (THREE.MathUtils.clamp(q, -0.9, 0.9) - s.look) * Math.min(1, dt * 5); if (Math.abs(q) > 0.9) s.h = turnTo(s.h, a, dt * k2 * 0.6); };
    { const s = L[0], d = Math.hypot(me.x - s.x, me.z - s.z); face(s, 1, d); s.talk = d < 5 ? Math.max(0, Math.sin(t * 8)) * 0.5 : 0; s.up = S0.cheer > 0 ? 0.8 + 0.35 * Math.abs(Math.sin(t * 5)) : 1; }
    { const s = L[1], d = Math.hypot(me.x - s.x, me.z - s.z); face(s, 0, d); s.up = 1; s.talk = d < 4 ? Math.max(0, Math.sin(t * 7)) * 0.4 : 0; }
    for (let i = 0; i < 3; i++) { const s = L[2 + i]; s.up = 0.86 + bp * 0.2 * (i === 1 ? 1.4 : 1); s.nod = Math.sin(b * Math.PI + i) * 0.22; s.look = Math.sin(b * Math.PI * 0.5 + i * 2) * 0.5; s.v = 1.5; s.talk = i === 0 ? bp * 0.9 : 0.15; }
    town.forEach((s, i) => {
      const w = st[i], d = Math.hypot(me.x - s.x, me.z - s.z); if (here && d < best && !me.y) best = d; if (here && d < best && Math.abs(me.y) < 1.5) { best = d; talker = i; }
      if (S0.cheer > 0 || S0.dance > 0 && Math.hypot(s.x - ST.x, s.z - ST.z) < 24) { s.v *= 0.9; s.up = 0.8 + 0.3 * Math.abs(Math.sin(b * Math.PI + i)); s.look = Math.sin(t * 3 + i) * 0.5; s.talk = 0.4; return; }
      if (here && d < 3) { s.v += (0 - s.v) * Math.min(1, dt * 5); face(s, s.h, d); s.up += (1.05 - s.up) * Math.min(1, dt * 4); s.talk = Math.max(0, Math.sin(t * 7 + i)) * 0.35; return; } s.talk = 0; s.look *= 0.95;
      if (w.wait > 0) { w.wait -= dt; s.v *= Math.exp(-3 * dt); s.up += (1 - s.up) * Math.min(1, dt * 2); return; }
      s.v += (w.sp - s.v) * Math.min(1, dt * 1.5); s.up += (0.62 - s.up) * Math.min(1, dt * 2); w.u += (w.dir * s.v * dt) / 190; if (w.u > 0.97 || w.u < 0.03) { w.dir *= -1; w.u = THREE.MathUtils.clamp(w.u, 0.03, 0.97); w.wait = 1.5; } if (Math.random() < dt * 0.06) w.wait = 1 + Math.random() * 5;
      const p = way(w.u), q = way(Math.min(0.99, w.u + 0.004)), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, tx = p.x + (dz / l) * w.side, tz = p.z - (dx / l) * w.side, ax = tx - s.x, az = tz - s.z, far = Math.hypot(ax, az), step = Math.min(far, (s.v + far) * dt); if (far > 0.001) { s.x += (ax / far) * step; s.z += (az / far) * step; } s.h = turnTo(s.h, Math.atan2(dx * w.dir, dz * w.dir), dt * 2.5);
    });
    { // the babies: out of their eggs they go wherever the child goes
      const n = S0.babies(); let px = me.x, pz = me.z; babies.forEach((s, i) => { s.hide = !U.has('egg' + i); if (s.hide) return; const follow = here && n > 0 && Math.hypot(me.x - s.x, me.z - s.z) < 26, tx = follow ? px : -24 + i * 1.7, tz = follow ? pz : 5 + (i % 2) * 2, dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), gap = follow ? (i ? 1.25 : 1.9) : 0.3; const v = d > gap ? Math.min(7, (d - gap) * 2.6) : 0; s.v += (v - s.v) * Math.min(1, dt * 6); if (d > gap) { s.x += (dx / d) * s.v * dt; s.z += (dz / d) * s.v * dt; s.h = turnTo(s.h, Math.atan2(dx, dz), dt * 6); } s.up = v > 1 ? 0.6 : 0.85 + 0.2 * Math.abs(Math.sin(t * 4 + i)); s.talk = Math.max(0, Math.sin(t * 5 + i * 2)) * 0.5; px = s.x; pz = s.z; }); }
    if (talker >= 0) { const s = town[talker]; tu.p.set(O.x + s.x, O.y + 1.5 + s.size * 0.9, O.z + s.z); }
    S.update(dt); for (const h of hats) { h.who.forEach((w, i) => { const s = L[w]; S.head(s, hp, hq, deep.uT.value, 0.4, 0); h.m.setMatrixAt(i, mt.compose(hp, hq, hs.setScalar(s.hide ? 0.0001 : s.size))); }); h.m.instanceMatrix.needsUpdate = true; }
    // the child dances too
    const P = T.player; if (S0.dance > 0 && !P.seat) { P.act = { emo: 'laugh', cheer: bp > 0.5 ? 1 : 0.4, hop: bp * 0.22, spin: S0.dance < 3 ? (3 - S0.dance) * 6 : Math.sin(b * Math.PI * 0.5) * 0.8 }; if (Math.random() < dt * 6) U.burst(V(me.x, me.y + 1.4, me.z), 3, [0xff9ae0, 0xffe070, 0x7affe0], 2, 0.09, 0.8); if (S0.dance < 0.1) P.act = null; } void dances;
  });
  void glowMat; return S0;
}
