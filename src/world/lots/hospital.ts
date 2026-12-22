// The hospital: ambulances in the bay, a waiting room, beds with very silly patients, an X-ray you
// can stand behind, and a giant heart with a sticking plaster and a giant thermometer on the roof.
import * as THREE from 'three';
import { CREAM, HALF, INK, Lot } from './lot';
import { bigEye } from './fire';
import { Kit } from '../kit';
import { shine } from '../park/ride';

const MINT = 0x9fd6c2, TEAL = 0x2f9c8c, PINK = 0xe85f86, STEEL = 0x9aa6b2, SHEET = 0xdfe6e6, PI = Math.PI;
export const heartShape = (r: number) => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 0.4, -r * 0.55, -r * 1.25, -r * 0.1, -r * 1.12, r * 0.45); s.bezierCurveTo(-r * 0.98, r * 1.05, -r * 0.2, r * 1.0, 0, r * 0.45); s.bezierCurveTo(r * 0.2, r * 1.0, r * 0.98, r * 1.05, r * 1.12, r * 0.45); s.bezierCurveTo(r * 1.25, -r * 0.1, r * 0.4, -r * 0.55, 0, -r); return s; };
/** the free bed a new patient is put in */ export const BED = { x: 11.6, y: 0.95, z: -5.2 };

/** what an X-ray shows: a funny skeleton with something it swallowed */
function bones(what: string) { const c = document.createElement('canvas'); c.width = 384; c.height = 512; const x = c.getContext('2d')!; const g = x.createRadialGradient(192, 230, 20, 192, 250, 330); g.addColorStop(0, '#1f5f86'); g.addColorStop(1, '#0a2438'); x.fillStyle = g; x.fillRect(0, 0, 384, 512); x.strokeStyle = x.fillStyle = '#d8f4ff'; x.lineCap = 'round'; x.shadowColor = '#7fdcff'; x.shadowBlur = 14;
  const bone = (a: number, b: number, d: number, e: number, w = 13) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); for (const [p, q] of [[a, b], [d, e]]) for (const o of [-1, 1]) { x.beginPath(); x.arc(p + o * w * 0.42, q + (e > b + 20 || b > e + 20 ? 0 : o * 3), w * 0.62, 0, 7); x.fill(); } };
  x.beginPath(); x.ellipse(192, 110, 74, 66, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect(152, 150, 80, 40, 14); x.fill(); x.fillStyle = '#0d2c44'; for (const e of [-1, 1]) { x.beginPath(); x.ellipse(192 + e * 30, 108, 19, 23, 0, 0, 7); x.fill(); x.fillRect(190 + e * 14, 160, 3, 26); } x.fillRect(190, 160, 3, 26); x.beginPath(); x.moveTo(192, 128); x.lineTo(183, 144); x.lineTo(201, 144); x.fill(); x.fillStyle = '#d8f4ff';
  for (const e of [-1, 1]) { x.beginPath(); x.moveTo(192 + e * 46, 58); x.quadraticCurveTo(192 + e * 84, 40, 192 + e * 76, 14); x.quadraticCurveTo(192 + e * 60, 34, 192 + e * 28, 46); x.fill(); } bone(192, 196, 192, 370, 12); x.lineWidth = 9; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(192, 236 + i * 24, 74 - i * 5, 22, 0, 0, 7); x.stroke(); }
  for (const e of [-1, 1]) { bone(192 + e * 84, 222, 192 + e * 128, 286); bone(192 + e * 128, 286, 192 + e * 104, 350); bone(192 + e * 34, 384, 192 + e * 44, 440); bone(192 + e * 44, 440, 192 + e * 48, 492); } x.shadowBlur = 0; x.font = '78px serif'; x.textAlign = 'center'; x.fillText(what, 192, 330); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function hospital(L: Lot, job: (k: 'hospital') => void) {
  const H = 8.2, k = L.k, s = L.small, lit = L.lit, BX = -9.7;
  L.floorRoof('tile', 0xc9dcd4, H, 0x5c6a70, CREAM, 0xc9d6ce);
  const win = (x: number, w = 1.7) => ({ a: x - w, b: x + w, y0: 5.5, y1: 7.2, glass: true });
  L.wall('s', 'plaster', MINT, 5.0, [{ a: BX - 3, b: BX + 3, y1: 4.6 }, { a: -4.6, b: -1.2, y0: 1.0, y1: 3.8, glass: true }, { a: 1.6, b: 6.0, y1: 3.8 }, { a: 8.2, b: 12.8, y0: 1.0, y1: 3.8, glass: true }]); L.wall('s', 'plaster', 0xb9e2d2, H - 5.0, [win(BX), win(-3), win(10.6, 2)], { y: 5.0 });
  L.wall('n', 'plaster', MINT, 5.0, [{ a: 2, b: 6, y0: 1.8, y1: 3.8, glass: true }, { a: 8, b: 12, y0: 1.8, y1: 3.8, glass: true }]); L.wall('n', 'plaster', 0xb9e2d2, H - 5, [win(-8), win(0), win(8)], { y: 5 });
  for (const e of ['e', 'w'] as const) { L.wall(e, 'plaster', MINT, 5.0, [{ a: -10, b: -6, y0: 1.8, y1: 3.8, glass: true }, { a: 2, b: 7, y0: 1.4, y1: 3.8, glass: true }]); L.wall(e, 'plaster', 0xb9e2d2, H - 5, [win(6, 2.2), win(-5, 2.2)], { y: 5 }); }
  for (const z of [-1, 1]) k.box(HALF * 2 + 0.3, 0.42, 0.14, PINK, 0, 5.0, z * (HALF + 0.04)).box(HALF * 2 + 0.3, 0.6, 0.14, TEAL, 0, 0.3, z * (HALF + 0.04)); for (const x of [-1, 1]) k.box(0.14, 0.42, HALF * 2 + 0.3, PINK, x * (HALF + 0.04), 5.0, 0); 
  k.box(6.1, 0.5, 0.1, PINK, BX, 4.35, HALF - 0.42); L.drive(BX, 3.0); L.sign('AMBULANCE', '#e85f86', '#fff6e6', 4.6, 0.75, BX, 5.05, HALF + 0.3);
  // the front door: a round roof like a pill, half pink half white
  L.drive(3.8, 2.2, 0xcfc9be); for (const e of [-1, 1]) { k.cyl(0.16, 0.16, 3.9, STEEL, 3.8 + e * 2.7, 1.95, HALF + 2.3); L.solid(3.8 + e * 2.7, 2, HALF + 2.3, 0.18, 2, 0.18); } k.add(new THREE.CapsuleGeometry(0.62, 3.2, 8, 20), PINK, 5.4, 4.25, HALF + 1.4, { rz: PI / 2 }).add(new THREE.CapsuleGeometry(0.635, 2.6, 8, 20), CREAM, 2.2, 4.25, HALF + 1.4, { rz: PI / 2 }).box(6.6, 0.12, 2.6, TEAL, 3.8, 3.75, HALF + 1.4);
  L.sign('HOSPITAL', '#2f9c8c', '#fffbe9', 8.2, 1.35, 3.8, 6.35, HALF + 0.26); k.box(8.6, 1.75, 0.14, CREAM, 3.8, 6.35, HALF + 0.16);
  // ---------- the giant heart with a plaster ----------
  const hg = new THREE.Group(); hg.position.set(3.8, H + 4.6, 7.5); L.g.add(hg); { const q = new Kit(), g = new THREE.ExtrudeGeometry(heartShape(3.2), { depth: 1.5, bevelEnabled: true, bevelSize: 0.9, bevelThickness: 0.95, bevelSegments: 8, curveSegments: 22 }); g.computeVertexNormals(); q.add(g, 0xe0486e, 0, 0, -0.75); for (const e of [-1, 1]) bigEye(q, e * 1.35, 0.95, 1.75, 0.85, 0x4f9fd0, 0xc23a5c, -e * 0.12); q.add(new THREE.TorusGeometry(0.9, 0.13, 8, 22, PI), INK, 0, -0.55, 1.72, { rz: PI }).ball(0.32, 0xf08aa4, -2.5, -0.15, 1.35, { sz: 0.4 }).ball(0.32, 0xf08aa4, 2.5, -0.15, 1.35, { sz: 0.4 });
    for (const a of [0.75, 0.75 + PI / 2]) q.box(2.5, 0.72, 0.16, 0xe0b684, -1.0, -1.95, 1.74, { rz: a }); q.box(0.7, 0.7, 0.2, 0xf0dcc0, -1.0, -1.95, 1.76, { rz: 0.75 }); shine(q.mesh(hg, { roughness: 0.35 }), 0.55); k.cyl(1.0, 1.4, 1.6, CREAM, 3.8, H + 1.0, 7.4, {}, 20); }
  // ---------- the giant thermometer on the corner ----------
  { const x = 12.2, z = 12.4, y = H + 0.4; k.cyl(0.75, 0.75, 7.6, 0xe4ecec, x, y + 5.2, z, {}, 20).ball(0.75, 0xe4ecec, x, y + 9.0, z).ball(1.35, 0xe4ecec, x, y + 1.2, z); for (let i = 0; i < 9; i++) k.box(i % 2 ? 0.35 : 0.6, 0.07, 0.06, INK, x + 0.35, y + 2.6 + i * 0.72, z + 0.74); L.solid(x, y + 4.5, z, 0.9, 4.5, 0.9, 0, 0, true); }
  const red = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 14).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe8304a, emissive: 0xe8304a, emissiveIntensity: 0.4, roughness: 0.3 })); red.position.set(12.2, H + 1.8, 12.95); L.g.add(red); { const b = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), red.material); b.position.set(12.2, H + 1.6, 12.95); L.g.add(b); }
  // ---------- inside ----------
  L.wall('w', 'plaster', 0xd4e6dc, 5.0, [{ a: -2.5, b: 2.5, y1: 3.8 }], { at: 5.8, thick: 0.3, from: -13.8, to: 13.8 });
  k.box(3.9, 0.02, 0.12, PINK, BX, 0.045, -1.4); for (const e of [-1, 1]) k.box(0.12, 0.02, 12, PINK, BX + e * 2.1, 0.045, 4.6);
  // the way to the beds: coloured lines on the floor
  k.box(0.22, 0.02, 14, TEAL, 3.2, 0.045, 6.4).box(0.22, 0.02, 12, PINK, 4.2, 0.045, 7.4);
  // reception
  k.box(4.6, 1.1, 0.9, TEAL, -2.4, 0.55, 8.2).box(4.9, 0.1, 1.15, CREAM, -2.4, 1.15, 8.2).box(1.6, 0.5, 0.06, 0xd9e8e2, -2.4, 0.6, 8.68); { const g = new THREE.ExtrudeGeometry(heartShape(0.24), { depth: 0.05, bevelEnabled: false }); k.add(g, PINK, -2.4, 0.62, 8.7); } L.solid(-2.4, 0.6, 8.2, 2.35, 0.6, 0.5); s.box(0.62, 0.44, 0.06, 0x30484a, -3.4, 1.5, 8.2, { ry: PI }).box(0.4, 0.06, 0.5, 0x30484a, -3.4, 1.22, 8.2).cyl(0.18, 0.14, 0.34, 0x9fd4e8, -1.0, 1.36, 8.2).ball(0.11, 0xe85f86, -1.0, 1.5, 8.2).ball(0.11, 0xe8c24a, -0.94, 1.6, 8.25);
  for (let i = 0; i < 3; i++) { const z = 5.4 - i * 0.0, x = -4.8 + i * 1.15; s.box(0.9, 0.12, 0.8, [0xe8a24a, 0x5fa8d8, 0xe85f86][i], x, 0.5, 12.6).box(0.9, 0.7, 0.12, [0xe8a24a, 0x5fa8d8, 0xe85f86][i], x, 0.95, 13.05); for (const a of [-1, 1]) for (const b of [-1, 1]) s.cyl(0.04, 0.04, 0.48, STEEL, x + a * 0.36, 0.24, 12.6 + b * 0.32); void z; } L.solid(-3.65, 0.4, 12.7, 1.75, 0.4, 0.45);
  // beds with blankets, lamps and charts
  const BLANK = [0x6fa8dc, 0xe8a05a, 0x8f7fd0, 0x6fbf7a, 0xe07a9a, 0x5fc0b8]; const beds: [number, number, number][] = [[-3.4, -12.0, 0], [0.4, -12.0, 0], [4.2, -12.0, 0], [8.0, -12.0, 0], [11.6, -5.2, -PI / 2], [11.6, -0.6, -PI / 2]];
  beds.forEach(([x, z, r], i) => { const c = Math.cos(r), q = Math.sin(r), P = (a: number, b: number): [number, number] => [x + a * c + b * q, z - a * q + b * c], B = (w: number, h: number, d: number, col: number, a: number, y: number, b: number) => { const [u, v] = P(a, b); s.box(w, h, d, col, u, y, v, { ry: r }); };
    B(1.7, 0.16, 2.9, STEEL, 0, 0.55, 0); B(1.6, 0.24, 2.8, SHEET, 0, 0.74, 0); if (i !== 4) B(1.66, 0.16, 1.7, BLANK[i], 0, 0.86, 0.5); else B(1.66, 0.14, 0.7, BLANK[i], 0, 0.86, 1.0); B(1.7, 0.9, 0.1, TEAL, 0, 1.0, -1.45); B(1.7, 0.5, 0.1, TEAL, 0, 0.8, 1.45); B(1.1, 0.24, 0.6, 0xeef0ea, 0, 0.94, -1.05); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [u, v] = P(a * 0.75, b * 1.35); s.cyl(0.05, 0.05, 0.5, STEEL, u, 0.3, v).ball(0.1, INK, u, 0.1, v); } B(0.5, 0.66, 0.05, CREAM, 0, 1.0, 1.53); B(0.36, 0.05, 0.06, PINK, 0, 1.15, 1.55); const [u, v] = P(1.25, -1.2); s.cyl(0.03, 0.03, 2.3, STEEL, u, 1.15, v).box(0.36, 0.5, 0.14, [0x9fd4e8, 0xe8c24a, 0xb8e08a][i % 3], u, 2.2, v); L.solid(x, 0.5, z, r ? 1.45 : 0.85, 0.5, r ? 0.85 : 1.45); });
  // curtains between the beds
  for (const x of [-1.5, 2.3, 6.1]) { for (let i = 0; i < 7; i++) s.cyl(0.12, 0.12, 2.5, i % 2 ? 0x9fdcd0 : 0x8fcfc4, x + (i % 2) * 0.08, 1.75, -13.4 + i * 0.42, {}, 8); s.cyl(0.03, 0.03, 3.2, STEEL, x, 3.05, -12.2, { rx: PI / 2 }); }
  // the X-ray
  const xr = { x: 0.6, z: -4.4 }; k.box(2.7, 3.3, 0.16, 0xd9e2e4, xr.x, 1.85, xr.z).box(2.9, 0.3, 0.6, TEAL, xr.x, 3.55, xr.z).box(2.9, 0.24, 0.7, TEAL, xr.x, 0.14, xr.z); for (const e of [-1, 1]) k.box(0.2, 3.4, 0.4, TEAL, xr.x + e * 1.4, 1.8, xr.z); L.solid(xr.x, 1.8, xr.z, 1.5, 1.8, 0.16); L.sign('X-RAY', '#2f9c8c', '#eafff8', 1.7, 0.42, xr.x, 3.56, xr.z + 0.32); L.lights;
  const pics = ['🦆', '🧦', '🍕', '⏰', '🔑']; let pic = 0; const dark = new THREE.MeshStandardMaterial({ color: 0x0f3148, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0 }), scr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), dark); scr.position.set(xr.x, 1.84, xr.z + 0.1); L.g.add(scr); let on = 0;
  // the doctor's shelves: bottles in every colour
  k.box(0.6, 2.6, 5.2, CREAM, 13.55, 1.3, -10.6); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) s.cyl(0.12, 0.15, 0.36, [0xe0506a, 0x4f9fd8, 0xe8b83a, 0x5fb86a, 0x9a6fd0][(i * 2 + j) % 5], 13.2, 0.95 + i * 0.72, -12.8 + j * 0.55).cyl(0.06, 0.06, 0.12, CREAM, 13.2, 1.18 + i * 0.72, -12.8 + j * 0.55).box(0.3, 0.05, 0.5, STEEL, 13.2, 0.75 + i * 0.72, -12.8 + j * 0.55); L.solid(13.4, 1.3, -10.6, 0.5, 1.3, 2.6);
  // how tall are you
  k.box(0.1, 3.4, 0.7, 0xf0d98a, -5.6, 1.9, -6); for (let i = 0; i < 13; i++) k.box(0.04, 0.04, i % 2 ? 0.25 : 0.45, INK, -5.53, 0.5 + i * 0.24, -6.1); k.box(0.7, 0.08, 0.7, PINK, -5.3, 2.35, -6);
  L.lamps(H, [BX, -2.4, 4.4, 10.6], [8, 0, -8], 0xdce8e4);

  // ---------- who works here ----------
  const doc = L.person({ color: 0x8f6fd8, shape: 'egg', eyes: 3, top: 'none', teeth: 'grin', size: 1.1, tail: 'fluff' }, 6.4, 0.03, 2.6, 0.2, []); { const y = doc.m.top; const q = new Kit().add(new THREE.TorusGeometry(0.5, 0.05, 8, 26), 0xd8dde2, 0, y - 0.2, 0, { rx: PI / 2 }).cyl(0.26, 0.26, 0.06, 0xdfe6ea, 0, y - 0.05, 0.5, { rx: PI / 2 - 0.3 }, 20).cyl(0.07, 0.07, 0.07, INK, 0, y - 0.05, 0.53, { rx: PI / 2 - 0.3 }).add(new THREE.TorusGeometry(0.34, 0.04, 8, 22, PI), INK, 0, 0.98, 0.84, { rz: PI }).ball(0.1, 0xd8dde2, 0.0, 0.62, 0.98); q.mesh(doc.m.inner, { roughness: 0.4 }); }
  const nurse = L.person({ color: 0x5fc9b0, shape: 'round', eyes: 2, top: 'ears', teeth: 'one', lashes: true, size: 0.95, tail: 'fluff' }, -2.4, 0.03, 7.0, 0, []); new Kit().box(0.6, 0.24, 0.3, 0xe6ecea, 0, nurse.m.top + 0.02, 0.12).add(new THREE.ExtrudeGeometry(heartShape(0.09), { depth: 0.03, bevelEnabled: false }), PINK, 0, nurse.m.top + 0.03, 0.27).mesh(nurse.m.inner);
  L.use(6.4, 1.8, 3.6, 2.2, 'Help Dr. Wobble', () => job('hospital'));
  L.use(-2.4, 1.7, 9.2, 1.9, 'Talk to Nurse Nibbles', () => L.talk(nurse, ['Hello! Are you sick, or just silly?', 'Everybody gets a sticker here. Even the doctor.', 'Room two has burped for three days.', 'An apple a day keeps the hiccups away!'][nurse.n++ % 4]));
  const xu = L.use(xr.x, 1.7, xr.z - 0.9, 1.7, () => (on > 0 ? '' : 'Take an X-ray'), () => { (dark.map ?? (dark as any).emissiveMap)?.dispose(); const t = bones(pics[pic++ % pics.length]); dark.map = t; dark.emissiveMap = t; dark.color.set(0xffffff); dark.emissiveIntensity = 1.1; dark.needsUpdate = true; on = 6; const f = L.w(xr.x, 0.05, xr.z - 0.75), c = L.t.player; c.teleport(f.x, f.y, f.z, L.ry); c.act = { emo: 'wow' }; L.t.cam.snap(f, L.ry); L.t.sp.burst(L.w(xr.x, 2, xr.z + 0.6), 30, [0x7fdcff, 0xffffff], 3, 0.1, 0); L.talk(doc, ['Aha! You ate a rubber duck!', 'Is that... a sock? In your tummy?', 'A whole slice of pizza. You have to chew!', 'That is where my alarm clock went!', 'I found your key!'][(pic - 1) % 5]); });
  xu.p.copy(L.w(xr.x, 1.7, xr.z - 0.9)); const side = L.use(xr.x, 1.7, xr.z + 1.0, 1.7, () => (on > 0 ? '' : 'Take an X-ray'), () => xu.use()); void side;
  L.use(-5.0, 1.6, -6, 1.7, 'See how tall you are', () => { const c = L.t.player, p = L.w(-5.0, 0.05, -6); c.teleport(p.x, p.y, p.z, L.ry + PI / 2); L.t.ui.toast(['📏 You are 9 bananas tall!', '📏 You are 12 cupcakes tall!', '📏 You grew one whole pickle!', '📏 You are 6 rubber ducks tall!'][Math.floor(Math.random() * 4)], 3); });
  L.steps.push((dt, t, _m, near) => {
    const b = 1 + Math.max(0, Math.sin(t * 5.2)) ** 6 * 0.06 + Math.max(0, Math.sin(t * 5.2 - 0.9)) ** 6 * 0.04; hg.scale.setScalar(b); red.scale.y = 3.4 + Math.sin(t * 0.7) * 2.4;
    if (on > 0) { on -= dt; if (on <= 0) { dark.map = null; dark.emissiveMap = null; dark.emissiveIntensity = 0; dark.color.set(0x0f3148); dark.needsUpdate = true; L.t.player.act = null; } }
    if (!near) return; const r = L.riders, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
    beds.forEach(([x, z, a], i) => { if (i === 4) return; const hic = i === 1 ? Math.max(0, Math.sin(t * 2.6)) ** 12 * 0.4 : 0, c = Math.cos(a), g = Math.sin(a), o = 1.0; q.setFromEuler(e.set(-PI / 2 + (i % 2 ? 0.12 : 0), L.ry + a, 0)); r.lie(i + 1, L.w(x + o * g * 0.5, 0.98 + hic + Math.sin(t * 1.3 + i) * 0.02, z + o * c * 0.5), q, 0.85); });
    for (let i = 0; i < 2; i++) r.stand(i * 2 + 1, L.w(-4.8 + i * 2.3, 0.56, 12.5), L.ry + PI, Math.sin(t * 1.6 + i) * 0.05, 0, 0.7);
  });
  L.lights.push({ p: L.w(3.8, H + 4, 10), c: 0xff6f94 }, { p: L.w(3.8, 3.2, HALF + 2), c: 0xeafff4 }, { p: L.w(BX, 4, HALF + 1.5), c: 0xffb0c4 }, { p: L.w(12.2, H + 3, 13.4), c: 0xff5a70 });
  return { lot: L, doc, nurse, cars: [{ x: BX, z: 6.2, ry: 0 }] };
}
