// The road of Race Island: one ribbon that is asphalt, sand, mud, lava rock, rainbow glass, ice,
// icing and sea glass, with posts along it that belong to each world, glowing arrows that push the
// cars on, the glass tunnel under the sea and the guard rails up in the sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../../kit';
import { botGlow } from '../../../actors/botSuit';
import { AT, EDGE, HALF, LAP, P, ZONES, at, bedAt, frame, wrap, zoneAt, type Zone } from './plan';
// @ts-ignore preview code is plain JS
import { rbox } from '../../v2/core.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 977; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
/** where the glowing arrows lie: metre, how far to the left (metres) */
export const PADS: [number, number][] = [[205, -2.6], [205, 2.6], [322, 0], [470, 2.8], [560, -2.6], [668, 3], [760, -2.4], [842, 0], [985, 2.6], [1062, -2.6], [1062, 2.6], [1204, 0], [1390, -2.8], [1500, 2.4], [1606, -3], [1672, 2.4], [1756, 0], [1842, 0], [1936, 3], [2030, -2.6], [2030, 2.6]];
/** the gates with three doors, where the right answer opens the way to the big turbo */
export const DOORS = [646, 1437];

const W = 512, H = 1024;
/** The road's picture in each world: 512 wide, 16 metres long. `e` is what shines by itself. */
function paint(zone: Zone, x: CanvasRenderingContext2D, e: CanvasRenderingContext2D) {
  const fill = (c: string) => { x.fillStyle = c; x.fillRect(0, 0, W, H); }, spots = (n: number, c: string[], r0: number, r1: number, a = 1) => { x.globalAlpha = a; for (let i = 0; i < n; i++) { const px = rnd() * W, py = rnd() * H, r = r0 + rnd() * (r1 - r0); x.fillStyle = c[i % c.length]; for (const o of [-H, 0, H]) { x.beginPath(); x.ellipse(px, py + o, r, r * (0.6 + rnd() * 0.8), rnd() * 3, 0, TAU); x.fill(); } } x.globalAlpha = 1; };
  const kerb = (a: string, b: string, n = 8, w = 30, g = x) => { for (let i = 0; i < n; i++) for (const q of [0, W - w]) { g.fillStyle = i % 2 ? a : b; g.fillRect(q, (i * H) / n, w, H / n); } }, line = (g: CanvasRenderingContext2D, c: string, px: number, w: number, dash = 0) => { g.fillStyle = c; if (!dash) g.fillRect(px - w / 2, 0, w, H); else for (let i = 0; i < dash; i++) g.fillRect(px - w / 2, (i * H) / dash, w, H / dash / 2); };
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  if (zone === 'stadium') { fill('#4b4e5e'); spots(900, ['#565a6b', '#424553'], 1, 4); x.globalAlpha = 0.18; for (const q of [150, 205, 310, 365]) { x.fillStyle = '#1c1d26'; x.fillRect(q, 0, 22, H); } x.globalAlpha = 1; line(x, '#b8bcc8', W / 2, 9, 4); kerb('#c43a3f', '#c2c4cb'); }
  if (zone === 'desert') { fill('#b9793f'); spots(500, ['#c98a4c', '#a86a34', '#d09856'], 3, 16, 0.6); x.strokeStyle = 'rgba(110,62,26,.5)'; x.lineWidth = 7; for (const q of [140, 176, 330, 366]) { x.beginPath(); for (let y = 0; y <= H; y += 32) x.lineTo(q + Math.sin((y / H) * TAU) * 9, y); x.stroke(); x.fillStyle = 'rgba(110,62,26,.35)'; for (let y = 0; y < H; y += 20) x.fillRect(q - 12 + Math.sin((y / H) * TAU) * 9, y, 24, 6); } for (let i = 0; i < 16; i++) for (const q of [15, W - 15]) { x.fillStyle = i % 2 ? '#8e4f28' : '#c98d5a'; x.beginPath(); x.ellipse(q, i * 64 + 32, 15, 29, 0, 0, TAU); x.fill(); } }
  if (zone === 'jungle') { fill('#6e4b2c'); spots(420, ['#7c5834', '#5e3e22', '#86613a'], 4, 20, 0.6); x.globalAlpha = 0.5; for (const q of [150, 350]) { x.fillStyle = '#47301b'; x.fillRect(q - 20, 0, 40, H); } x.globalAlpha = 1; for (let i = 0; i < 520; i++) { const s = i % 2 ? 1 : 0, d = Math.abs(rnd() + rnd() - 1) * 70, px = s ? W - d : d, py = rnd() * H; x.strokeStyle = ['#3f7a2a', '#5c9a34', '#2f6424'][i % 3]; x.lineWidth = 5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 18, py - 16 - rnd() * 18); x.stroke(); } spots(14, ['#e06a9a', '#e8c23f'], 5, 8); }
  if (zone === 'lava') { fill('#35303a'); spots(420, ['#3f3946', '#2a2630', '#46404c'], 5, 26, 0.7); for (const g of [x, e]) { seed = 555; for (let i = 0; i < 17; i++) { let px = 40 + rnd() * (W - 80), py = rnd() * H; g.lineCap = 'round'; for (const [w, c] of [[15, g === x ? '#7a2a14' : '#5a1404'], [6, g === x ? '#e8641f' : '#ff7a1f'], [2.4, g === x ? '#f5b03f' : '#ffd070']] as const) { const s0 = seed; g.strokeStyle = c; g.lineWidth = w; for (const o of [-H, 0, H]) { seed = s0; g.beginPath(); let a = px, b = py + o; g.moveTo(a, b); for (let j = 0; j < 5; j++) { a += (rnd() - 0.5) * 90; b += 20 + rnd() * 46; g.lineTo(a, b); } g.stroke(); } } } } kerb('#1f1b24', '#5c2a1c', 8, 26); kerb('#000', '#a83a10', 8, 12, e); }
  if (zone === 'space') { const R = ['#b8304a', '#c96a26', '#c7a62a', '#3f9a4a', '#2f7fc4', '#5a48b8', '#9a3f9f']; R.forEach((c, i) => { x.fillStyle = c; x.fillRect(28 + (i * (W - 56)) / 7, 0, (W - 56) / 7 + 1, H); e.fillStyle = c; e.fillRect(28 + (i * (W - 56)) / 7, 0, (W - 56) / 7 + 1, H); }); for (let i = 0; i < 8; i++) for (const g of [x, e]) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(28, i * 128, W - 56, 5); } for (let i = 0; i < 60; i++) { const px = 40 + rnd() * (W - 80), py = rnd() * H, r = 3 + rnd() * 7; for (const g of [x, e]) { g.fillStyle = '#e8e6ff'; g.beginPath(); for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, q = j % 2 ? r * 0.35 : r; g.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } g.fill(); } } for (const g of [x, e]) for (const q of [0, W - 28]) { g.fillStyle = g === x ? '#2a2450' : '#6f5cff'; g.fillRect(q, 0, 28, H); } }
  if (zone === 'ice') { fill('#86abc8'); spots(260, ['#94b8d2', '#789dbc', '#a2c2d8'], 12, 60, 0.4); x.lineCap = 'round'; for (let i = 0; i < 26; i++) { let px = rnd() * W, py = rnd() * H; x.strokeStyle = i % 2 ? 'rgba(214,232,244,.75)' : 'rgba(70,112,150,.5)'; x.lineWidth = 1.5 + rnd() * 3; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (rnd() - 0.5) * 110; py += (rnd() - 0.5) * 110; x.lineTo(px, py); } x.stroke(); } x.globalAlpha = 0.5; for (let i = 0; i < 16; i++) { x.strokeStyle = '#c8dcea'; x.lineWidth = 3; const px = 60 + rnd() * (W - 120), py = rnd() * H; x.beginPath(); x.arc(px, py, 40 + rnd() * 90, rnd() * 6, rnd() * 6 + 1.2); x.stroke(); } x.globalAlpha = 1; for (let i = 0; i < 90; i++) { const s = i % 2, r = 14 + rnd() * 20; x.fillStyle = i % 3 ? '#b9c3d0' : '#aab6c6'; x.beginPath(); x.arc(s ? W - rnd() * 16 : rnd() * 16, rnd() * H, r, 0, TAU); x.fill(); } }
  if (zone === 'candy') { fill('#c9709c'); spots(70, ['#d27da6', '#c0658f'], 20, 70, 0.6); const C = ['#e8c848', '#5fb8d8', '#d8d0c0', '#74c860', '#d84a62', '#8f5fc8']; for (let i = 0; i < 230; i++) { x.save(); x.translate(50 + rnd() * (W - 100), rnd() * H); x.rotate(rnd() * 6.3); x.fillStyle = C[i % 6]; x.beginPath(); x.roundRect(-11, -3.6, 22, 7.2, 3.6); x.fill(); x.restore(); } for (const q of [0, W - 40]) { x.fillStyle = '#b98a52'; x.fillRect(q, 0, 40, H); x.fillStyle = '#8f6334'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(q + 20, i * 64 + 32, 7, 0, TAU); x.fill(); } } for (let i = 0; i < 16; i++) for (const q of [40, W - 40]) { x.fillStyle = '#c9709c'; x.beginPath(); x.arc(q, i * 64 + 20, 17 + (i % 3) * 6, 0, TAU); x.fill(); } }
  if (zone === 'sea') { fill('#2f7f86'); spots(200, ['#37898f', '#27727c', '#44989a'], 10, 46, 0.5); for (let i = 0; i < 70; i++) { x.strokeStyle = 'rgba(160,226,220,.4)'; x.lineWidth = 3; x.beginPath(); x.arc(rnd() * W, rnd() * H, 8 + rnd() * 26, 0, TAU); x.stroke(); } const shell = (g: CanvasRenderingContext2D, px: number, py: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(px, py + r); for (let j = 0; j <= 8; j++) { const a = PI + (j / 8) * PI; g.lineTo(px + Math.cos(a) * r * (j % 2 ? 1 : 0.9), py + Math.sin(a) * r); } g.fill(); }; for (let i = 0; i < 4; i++) { shell(x, W / 2, i * 256 + 128, 34, '#d8c07a'); shell(e, W / 2, i * 256 + 128, 34, '#6a5a28'); } for (const g of [x, e]) for (const q of [0, W - 26]) for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3fd0c8' : g === x ? '#1f5a62' : '#0a2a30'; g.fillRect(q, i * 64, 26, 64); } }
}

/** cross-section: x to the left, y up, u in the picture */
const TOP: [number, number, number][] = [[EDGE, -0.9, 1], [EDGE, 0.05, 1], [HALF + 0.1, 0.1, 0.955], [HALF, 0, 0.945], [-HALF, 0, 0.055], [-HALF - 0.1, 0.1, 0.045], [-EDGE, 0.05, 0], [-EDGE, -0.9, 0]];
/** in the sky it twists, so there it is made of small pieces */
const FINE: [number, number, number][] = [...TOP.slice(0, 3), ...Array.from({ length: 9 }, (_, i) => [HALF - (i / 8) * HALF * 2, 0, 0.945 - (i / 8) * 0.89] as [number, number, number]), ...TOP.slice(5)];
function ribbon(from: number, to: number, shut: boolean, step = 2, fine = false) {
  const n = Math.max(1, Math.round((to - from) / step)), pos: number[] = [], uv: number[] = [], idx: number[] = [], T0 = fine ? FINE : TOP, prof = shut ? [...T0, T0[0]] : T0, f = frame(), m = prof.length * 2 - 2;
  for (let k = 0; k <= n; k++) { const s = from + ((to - from) * k) / n; at(s, f); for (let j = 0; j < prof.length - 1; j++) for (const [x, y, u] of [prof[j], prof[j + 1]]) { pos.push(f.p.x + f.s.x * x + f.u.x * y, f.p.y + f.s.y * x + f.u.y * y, f.p.z + f.s.z * x + f.u.z * y); uv.push(u, s / 16); } }
  for (let k = 0; k < n; k++) for (let j = 0; j < m; j += 2) { const a = k * m + j, b = a + 1, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** the stretches of road between jumps, world by world */
function runs() { const out: { z: Zone; a: number; b: number; bed: string }[] = []; for (let i = 0; i < LAP; i++) { const z = zoneAt(i), b = bedAt(i), l = out[out.length - 1]; if (l && l.z === z && l.bed === b) l.b = i + 1; else out.push({ z, a: i, b: i + 1, bed: b }); } return out.filter((r) => r.bed !== 'gap'); }

/** what stands along the road in each world, every so many metres */
const POSTS: Record<Zone, { every: number; off: number; draw: (k: Kit, L: Kit) => void }> = {
  stadium: { every: 7, off: 8.6, draw: (k) => { for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.42, 0.21, 8, 18), i % 2 ? 0xb9bcc8 : 0xc43a3f, 0, 0.2 + i * 0.38, 0, { rx: PI / 2 }); } },
  desert: { every: 9, off: 8.9, draw: (k) => { k.cyl(0.34, 0.42, 1.7, 0x5f8a3a, 0, 0.85, 0, {}, 9).ball(0.34, 0x5f8a3a, 0, 1.7, 0).cyl(0.16, 0.16, 0.5, 0x5f8a3a, 0.42, 1.0, 0, { rz: PI / 2 }, 7).cyl(0.16, 0.16, 0.5, 0x5f8a3a, 0.62, 1.25, 0, {}, 7).ball(0.16, 0xd8628a, 0, 2.05, 0).ball(0.16, 0x5f8a3a, 0.62, 1.5, 0); } },
  jungle: { every: 8, off: 8.7, draw: (k) => { k.cyl(0.24, 0.3, 1.5, 0x6a4628, 0, 0.75, 0, {}, 8).ball(0.42, 0x3f7d2c, 0, 1.6, 0, { sy: 0.6 }); for (const s of [-1, 1]) k.ball(0.13, 0xe8e2cc, s * 0.13, 1.15, 0.24).ball(0.06, 0x1a1a1a, s * 0.13, 1.15, 0.35); k.cone(0.05, 0.14, 0xe8e2cc, 0, 0.9, 0.29, { rx: PI }, 6); for (let i = 0; i < 5; i++) k.box(0.1, 0.05, 0.9, 0x4f9634, Math.cos(i * 1.26) * 0.4, 1.75, Math.sin(i * 1.26) * 0.4, { ry: -i * 1.26 + PI / 2, rx: 0.4 }); } },
  lava: { every: 8, off: 8.8, draw: (k, L) => { k.cyl(0.3, 0.5, 1.5, 0x2e2932, 0, 0.75, 0, {}, 6).cyl(0.24, 0.34, 0.9, 0x3a343f, 0.5, 0.45, 0.2, {}, 6).cyl(0.2, 0.3, 0.6, 0x26222a, -0.42, 0.3, 0.1, {}, 6); L.cyl(0.24, 0.27, 0.12, 0xff7a24, 0, 1.52, 0, {}, 6).cyl(0.17, 0.2, 0.08, 0xffa83c, 0.5, 0.93, 0.2, {}, 6); } },
  space: { every: 14, off: 7.5, draw: (k, L) => { k.cyl(0.12, 0.16, 1.1, 0x3a3560, 0, 0.5, 0, {}, 8); L.ball(0.2, 0x8f7aff, 0, 1.15, 0).ball(0.12, 0x58e0ff, 0, -0.1, 0); } },
  ice: { every: 8, off: 8.8, draw: (k) => { for (const [x, h, r, a] of [[0, 1.9, 0.3, 0.05], [0.42, 1.2, 0.22, -0.3], [-0.38, 1.0, 0.2, 0.35]] as const) k.cyl(0.02, r, h, 0x7fb4d8, x, h / 2 - 0.1, 0, { rz: a }, 5); k.ball(0.55, 0xaeb9c8, 0, 0, 0, { sy: 0.5 }); } },
  candy: { every: 8, off: 8.8, draw: (k) => { for (let i = 0; i < 8; i++) k.cyl(0.13, 0.13, 0.26, i % 2 ? 0xc8354a : 0xd0c8b8, 0, 0.13 + i * 0.25, 0, {}, 9); for (let i = 0; i < 7; i++) { const a = PI - (i / 6) * PI; k.ball(0.14, i % 2 ? 0xd0c8b8 : 0xc8354a, 0.36 + Math.cos(a) * 0.36, 2.05 + Math.sin(a) * 0.36, 0); } } },
  sea: { every: 1e9, off: 9, draw: () => {} },
};

export class Road {
  readonly mats = new Map<Zone, THREE.MeshStandardMaterial>(); private pads!: THREE.MeshBasicMaterial; private glass!: THREE.MeshPhysicalMaterial; private t = 0; readonly tex: THREE.Texture[] = [];
  /** the walkable road as one shape for the physics (not the sky, not the tunnel) */ readonly solid: { pos: Float32Array; idx: Uint32Array };
  constructor(g: THREE.Group) {
    const geos = new Map<Zone, THREE.BufferGeometry[]>(), solid: THREE.BufferGeometry[] = [];
    for (const r of runs()) { const q = ribbon(r.a, r.b, r.bed === 'sky' || r.bed === 'sea', r.bed === 'sky' ? 1 : 2, r.bed === 'sky'); (geos.get(r.z) ?? geos.set(r.z, []).get(r.z)!).push(q); if (r.bed === 'ground') solid.push(q); }
    for (const z of ZONES) {
      const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = W; c.height = e.height = H; paint(z, c.getContext('2d')!, e.getContext('2d')!); const tex = (q: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(q); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.tex.push(t); return t; };
      const shines = z === 'lava' || z === 'space' || z === 'sea', m = new THREE.MeshStandardMaterial({ map: tex(c), roughness: z === 'ice' ? 0.35 : z === 'space' || z === 'sea' ? 0.5 : 0.93, ...(shines ? { emissive: 0xffffff, emissiveMap: tex(e), emissiveIntensity: z === 'lava' ? 1.2 : 0.45 } : {}) }); this.mats.set(z, m);
      const o = new THREE.Mesh(mergeGeometries(geos.get(z)!)!, m); o.receiveShadow = true; o.castShadow = z === 'space'; o.name = 'road ' + z; g.add(o);
    }
    { const all = mergeGeometries(solid)!; this.solid = { pos: all.attributes.position.array as Float32Array, idx: new Uint32Array(all.index!.array) }; }
    this.posts(g); this.rails(g); this.arrows(g); this.tunnel(g);
  }

  private posts(g: THREE.Group) {
    const m4 = new THREE.Matrix4(), f = frame(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1);
    for (const z of ZONES) {
      const d = POSTS[z]; if (d.every > 1e6) continue; const k = new Kit(), L = new Kit(); d.draw(k, L); const list: THREE.Matrix4[] = [];
      for (let i = AT[z] + 3; wrap(i) !== wrap(AT[ZONES[(ZONES.indexOf(z) + 1) % ZONES.length]] - 2) && list.length < 200; i++) { if ((i - AT[z]) % d.every) continue; const b = bedAt(i); if (b === 'gap' || b === 'sea' || (z === 'stadium' && i < 165) || DOORS.some((s) => Math.abs(s - i) < 4)) continue; at(i, f); for (const s of [-1, 1]) { if (b === 'sky') m4.makeBasis(f.s, f.u, f.t).setPosition(f.p.clone().addScaledVector(f.s, s * d.off)); else m4.compose(f.p.clone().addScaledVector(f.s, s * d.off).add(V(0, -0.1, 0)), q.setFromEuler(e.set(0, Math.atan2(f.t.x, f.t.z) + PI + s * 0.5 + (rnd() - 0.5) * 0.4, 0)), one.setScalar(0.9 + rnd() * 0.3)); list.push(m4.clone()); } }
      for (const [kit, mat] of [[k, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })], [L, botGlow]] as const) { if (kit.empty) continue; const o = new THREE.InstancedMesh(kit.geo(), mat, list.length); list.forEach((q, i) => o.setMatrixAt(i, q)); o.castShadow = o.receiveShadow = mat !== botGlow; o.computeBoundingSphere(); g.add(o); }
    }
  }
  /** two bars of light along the road in the sky, and boosters that hold it up */
  private rails(g: THREE.Group) {
    const ring = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, j) => [x + Math.cos((j / 6) * TAU) * r, y + Math.sin((j / 6) * TAU) * r] as [number, number]), a = AT.space, b = AT.ice + 9, geos: THREE.BufferGeometry[] = [], f = frame();
    for (const [x, c] of [[-7.5, 0xff5fc0], [7.5, 0x3fd8ff]] as const) { const pos: number[] = [], col: number[] = [], idx: number[] = [], C = new THREE.Color(c), n = Math.round((b - a) / 2), R = ring(x, 0.75, 0.1); for (let i = 0; i <= n; i++) { at(a + i * 2, f); for (const [px, py] of R) { pos.push(f.p.x + f.s.x * px + f.u.x * py, f.p.y + f.s.y * px + f.u.y * py, f.p.z + f.s.z * px + f.u.z * py); col.push(C.r, C.g, C.b); } } for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const p = i * 6 + j, q = i * 6 + ((j + 1) % 6); idx.push(p, q, p + 6, q, q + 6, p + 6); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals(); geos.push(o); }
    g.add(new THREE.Mesh(mergeGeometries(geos)!, botGlow));
    const k = new Kit(), L = new Kit(); for (let i = a + 22; i < b - 40; i += 34) { if (i > AT.roll - 12 && i < AT.roll1 + 12 || i > AT.loop - 14 && i < AT.loop1 + 10) continue; at(i, f); const p = f.p.clone().addScaledVector(f.u, -1.1); k.at.makeBasis(f.s, f.u, f.t).setPosition(p); k.add(rbox(9, 0.5, 1.6, 0.2), 0x3a3560, 0, 0.1, 0).ball(0.5, 0x5a5290, 0, -0.2, 0); for (const s of [-1, 1]) { k.cyl(0.5, 0.75, 1.1, 0x5a5290, s * 3.6, -0.5, 0, {}, 14); L.at.copy(k.at); L.cone(0.5, 2.2, 0x58d8ff, s * 3.6, -2.1, 0, { rx: PI }, 12); } } k.mesh(g, { roughness: 0.6 }); g.add(new THREE.Mesh(L.geo(), botGlow));
  }
  /** glowing arrows: drive over them for a push */
  private arrows(g: THREE.Group) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!; x.clearRect(0, 0, 128, 256); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#3fe8ff' : '#ffd83f'; x.beginPath(); const y = i * 64; x.moveTo(8, y + 56); x.lineTo(64, y + 14); x.lineTo(120, y + 56); x.lineTo(120, y + 34); x.lineTo(64, y - 8 + 0); x.lineTo(8, y + 34); x.closePath(); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; this.tex.push(t); this.pads = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], f = frame(); for (const [s, off] of PADS) for (let k = 0; k <= 4; k++) { at(s + k * 2, f); const n = pos.length / 3; for (const e of [-1.7, 1.7]) { pos.push(...f.p.clone().addScaledVector(f.s, off + e).addScaledVector(f.u, 0.07).toArray()); uv.push(e > 0 ? 1 : 0, k * 0.5); } if (k) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); o.computeVertexNormals(); const m = new THREE.Mesh(o, this.pads); m.renderOrder = 1; g.add(m);
  }

  // ---------- the tunnel of glass ----------
  /** its inside: where it starts and ends (metres), the pipe's middle over the road, and how wide it is */
  static readonly PIPE = { a: 0, b: 0, up: 3.2, r: 7.9 };
  private tunnel(g: THREE.Group) {
    let a = AT.sea; while (P[wrap(a)].y > 1.9) a++; let b = LAP - 2; while (P[wrap(b)].y > 1.9) b--; const Q = Road.PIPE; Q.a = a; Q.b = b; const { up, r } = Q, f = frame(), seg = 20, n = Math.round((b - a) / 4), pos: number[] = [], idx: number[] = [], w = seg + 1;
    // only the part over the road: from edge to edge
    const a0 = -Math.acos(Math.min(1, EDGE / r)) - 0.02, a1 = PI - a0; for (let i = 0; i <= n; i++) { at(a + (i / n) * (b - a), f); for (let j = 0; j <= seg; j++) { const q = a0 + ((a1 - a0) * j) / seg, x = Math.cos(q) * r, y = up + Math.sin(q) * r; pos.push(f.p.x + f.s.x * x + f.u.x * y, f.p.y + f.s.y * x + f.u.y * y, f.p.z + f.s.z * x + f.u.z * y); } } for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const q = i * w + j; idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); this.glass = new THREE.MeshPhysicalMaterial({ color: 0x9fe8f0, transparent: true, opacity: 0.13, roughness: 0.12, metalness: 0, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.5 }); const o = new THREE.Mesh(geo, this.glass); o.renderOrder = 4; g.add(o);
    this.pipe = { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
    // ribs of gold with lamps like pearls
    const k = new Kit(), L = new Kit(), arc = new THREE.TorusGeometry(r, 0.17, 8, 40, a1 - a0).rotateZ(a0), rings: THREE.Matrix4[] = []; for (let s = a; s <= b; s += 9) { at(s, f); rings.push(new THREE.Matrix4().makeBasis(f.s, f.u, f.t).setPosition(f.p.clone().addScaledVector(f.u, up))); } k.add(arc, 0xb8963f); for (let i = 0; i < 9; i++) { const q = a0 + ((a1 - a0) * (i + 0.5)) / 9; L.ball(0.15, i % 2 ? 0xbff8ff : 0xffe2a8, Math.cos(q) * (r - 0.2), Math.sin(q) * (r - 0.2), 0); }
    for (const [kit, mat] of [[k, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.4 })], [L, botGlow]] as const) { const e = new THREE.InstancedMesh(kit.geo(), mat, rings.length); rings.forEach((q, i) => e.setMatrixAt(i, q)); e.computeBoundingSphere(); g.add(e); }
    // the sea stops at the glass: an unseen lid keeps its surface out of the pipe (it only fills the depth picture)
    const lid: number[] = [], li: number[] = []; for (const [s0, s1] of [[a - 1, a + 60], [b - 60, b + 1]]) for (const y of [-0.86, -1.64]) { let first = true; for (let s = s0; s <= s1; s += 1) { at(s, f); const dy = y - f.p.y - up; if (f.p.y > y || Math.abs(dy) >= r) { first = true; continue; } const h = Math.sqrt(r * r - dy * dy) - 0.05, n0 = lid.length / 3; const sx = Math.hypot(f.s.x, f.s.z); for (const e of [-1, 1]) lid.push(f.p.x + (f.s.x / sx) * h * e, y, f.p.z + (f.s.z / sx) * h * e); if (!first) li.push(n0 - 2, n0, n0 - 1, n0 - 1, n0, n0 + 1); first = false; } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lid, 3)); lg.setIndex(li); lg.computeVertexNormals(); const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); lm.renderOrder = 1; lm.name = 'sea lid'; g.add(lm); this.lid = lm;
  }
  lid!: THREE.Mesh; /** the glass itself, solid so that nobody swims in */ pipe!: { pos: Float32Array; idx: Uint32Array };
  update(dt: number, night: number) { this.t += dt; this.pads.map!.offset.y = -this.t * 1.6; const l = this.mats.get('lava')!, s = this.mats.get('space')!, w = this.mats.get('sea')!; l.emissiveIntensity = 1.1 + Math.sin(this.t * 2) * 0.25; s.emissiveIntensity = 0.25 + night * 0.55; w.emissiveIntensity = 0.5 + night * 0.5; }
}
