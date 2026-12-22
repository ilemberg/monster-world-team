// The map: a simple cartoon picture of the world with a few big places on it. Click a place
// (or pick it with the pad) and arrows on the ground lead the way, along the streets in the
// city. The round corner map is the same picture, close up. No words, only a name on hover.
import * as THREE from 'three';

export interface Place { name: string; icon: string; p: THREE.Vector3; /** where its picture sits on the map, if not right there */ at?: THREE.Vector3 }
const spot = (pl: Place) => pl.at ?? pl.p;

const W = 1900, H = 1069;   // the cartoon's own size
const MINI = 150;          // css px across
/** The city is drawn bigger than it is, and the empty land smaller, so every place has room. */
const XS = [[-2080, 0], [-1400, 200], [-262, 584], [262, 1200], [520, 1416], [1560, 1900]].map(([v, p]) => [v, p / W]), ZS = [[-1000, 0], [-262, 180], [262, 630], [560, 756], [1400, 1069]].map(([v, p]) => [v, p / H]);
const warp = (v: number, t: number[][]) => {
  if (v <= t[0][0]) return 0.015; if (v >= t[t.length - 1][0]) return 0.985;
  let i = 0; while (v > t[i + 1][0]) i++;
  return t[i][1] + (t[i + 1][1] - t[i][1]) * (v - t[i][0]) / (t[i + 1][0] - t[i][0]);
};
const PX = (x: number) => warp(x, XS) * W, PZ = (z: number) => warp(z, ZS) * H;

// ---------- finding the way ----------
const B = 44, N = 5, EDGE = 232; // streets every 44 m, five each way
type P2 = { x: number; z: number };
const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
const inCity = (p: P2) => Math.abs(p.x) < EDGE && Math.abs(p.z) < EDGE;
/** does the straight line between two points cut through the city's buildings? */
function cuts(a: P2, b: P2) { for (let i = 0; i <= 24; i++) { const u = i / 24; if (inCity({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u })) return true; } return false; }

/** Corners to walk by, from a to b: along the streets inside the city, straight outside it. */
export function route(a: P2, b: P2): P2[] {
  if (dist(a, b) < 40 || !cuts(a, b)) return [b];
  const nodes: P2[] = [], id = (i: number, j: number) => (i + N) * (2 * N + 1) + j + N;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) nodes.push({ x: i * B, z: j * B });
  const link = (p: P2): number[] => {
    if (!inCity(p)) return nodes.map((_, k) => k).filter((k) => Math.max(Math.abs(nodes[k].x), Math.abs(nodes[k].z)) === N * B);
    const gx = p.x / B, gz = p.z / B, rx = Math.round(gx), rz = Math.round(gz), c = (v: number) => Math.max(-N, Math.min(N, v));
    const onX = Math.abs(gx - rx) * B < 8, onZ = Math.abs(gz - rz) * B < 8; // walking along a north-south or an east-west street
    const xs = onX ? [rx] : [Math.floor(gx), Math.ceil(gx)], zs = onZ ? [rz] : [Math.floor(gz), Math.ceil(gz)];
    return xs.flatMap((x) => zs.map((z) => id(c(x), c(z))));
  };
  const from = link(a), to = new Set(link(b)), D = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set<number>();
  for (const k of from) D[k] = dist(a, nodes[k]);
  const mid = id(0, 0); // the fountain is in the way there
  let best = -1, bestD = Infinity;
  for (;;) {
    let k = -1; for (let q = 0; q < nodes.length; q++) if (!done.has(q) && D[q] < Infinity && (k < 0 || D[q] < D[k])) k = q;
    if (k < 0 || D[k] >= bestD) break;
    done.add(k);
    if (to.has(k) && D[k] + dist(nodes[k], b) < bestD) { bestD = D[k] + dist(nodes[k], b); best = k; }
    const i = Math.round(nodes[k].x / B), j = Math.round(nodes[k].z / B);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (Math.abs(i + di) > N || Math.abs(j + dj) > N) continue;
      const q = id(i + di, j + dj), d = D[k] + B + (q === mid ? 12 : 0); if (d < D[q]) { D[q] = d; prev[q] = k; }
    }
  }
  const out: P2[] = [b]; for (let k = best; k >= 0; k = prev[k]) out.unshift(nodes[k]);
  // the plaza is open: walk round the fountain instead of through it
  return out.map((p) => (p.x === 0 && p.z === 0 ? { x: 9, z: 9 } : p)).filter((p, i, l) => i === l.length - 1 || dist(p, a) > 7);
}

// ---------- the cartoon ----------
function cartoon(fine = 1) {
  const c = document.createElement('canvas'); c.width = W * fine; c.height = H * fine; const x = c.getContext('2d')!; x.scale(fine, fine);
  const blob = (pts: number[][], fill: string) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([a, b], i) => { const [p, q] = pts[(i + 1) % pts.length]; if (!i) x.moveTo((a + p) / 2, (b + q) / 2); else x.quadraticCurveTo(a, b, (a + p) / 2, (b + q) / 2); }); const [a, b] = pts[0], [p, q] = pts[1]; x.quadraticCurveTo(a, b, (a + p) / 2, (b + q) / 2); x.fill(); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#a6e07a'); g.addColorStop(1, '#8fd46a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // the snowy mountains and the jungle, out west
  blob([[190, -60], [590, -60], [570, 210], [500, 330], [330, 380], [200, 340], [175, 160]], '#cfd8ea');
  blob([[150, 400], [320, 400], [530, 400], [560, 560], [510, 780], [300, 800], [150, 780], [130, 600]], '#4fae52');
  const peak = (px: number, py: number, s: number) => { x.fillStyle = '#8b93bd'; x.beginPath(); x.moveTo(px - s, py); x.lineTo(px, py - s * 1.35); x.lineTo(px + s, py); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - s * 0.4, py - s * 0.8); x.lineTo(px, py - s * 1.35); x.lineTo(px + s * 0.4, py - s * 0.8); x.lineTo(px + s * 0.16, py - s * 0.68); x.lineTo(px, py - s * 0.84); x.lineTo(px - s * 0.18, py - s * 0.66); x.fill(); };
  for (const [a, b, s] of [[255, 170, 62], [340, 150, 90], [440, 180, 78], [520, 160, 52], [275, 300, 56], [470, 300, 48]]) peak(a, b, s);
  const tree = (px: number, py: number, s: number, col: string) => { x.fillStyle = '#7a5236'; x.fillRect(px - s * 0.12, py - s * 0.2, s * 0.24, s * 0.6); x.fillStyle = col; for (const [a, b, r] of [[0, -0.55, 0.5], [-0.35, -0.3, 0.36], [0.35, -0.3, 0.36]]) { x.beginPath(); x.arc(px + a * s, py + b * s, r * s, 0, 7); x.fill(); } };
  for (let i = 0; i < 26; i++) tree(180 + (i * 173) % 340, 460 + (i * 97) % 290, 34 + (i % 3) * 10, ['#2f8f3f', '#3fae4a', '#2a7f45', '#ff8fc0'][i % 9 === 8 ? 3 : i % 3]);
  // the fun park, past the mountains: tents, a big wheel and a loop of coaster track
  blob([[-60, 50], [90, 30], [178, 90], [176, 250], [120, 340], [-60, 350]], '#ffc7de');
  { x.lineWidth = 7; x.strokeStyle = '#7a5cff'; x.beginPath(); x.moveTo(8, 318); x.bezierCurveTo(60, 200, 40, 330, 90, 300); x.bezierCurveTo(130, 260, 60, 236, 84, 292); x.bezierCurveTo(100, 330, 140, 300, 162, 250); x.stroke();
    for (const [a, b, col] of [[24, 118, '#ff3d6e'], [146, 120, '#3d8bff'], [28, 236, '#ffb703'], [150, 206, '#2ec4b6']] as const) { x.fillStyle = '#fffbef'; x.fillRect(a - 15, b, 30, 24); x.fillStyle = col; x.beginPath(); x.moveTo(a - 22, b + 2); x.lineTo(a, b - 24); x.lineTo(a + 22, b + 2); x.fill(); x.fillRect(a - 3, b, 6, 24); } }
  // the party desert, up north: sand, cactuses and coloured lights
  blob([[590, -60], [1290, -60], [1270, 120], [1180, 168], [900, 160], [660, 172], [600, 110]], '#f0c67a');
  for (const [a, b] of [[660, 60], [1090, 50], [1200, 110], [1010, 120]]) { x.strokeStyle = '#4f9a4a'; x.lineWidth = 11; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(a, b + 24); x.lineTo(a, b - 22); x.moveTo(a, b + 2); x.lineTo(a + 17, b + 2); x.lineTo(a + 17, b - 12); x.moveTo(a, b + 8); x.lineTo(a - 16, b + 8); x.lineTo(a - 16, b - 6); x.stroke(); }
  // dragon land, in the clouds of the far corner
  blob([[1330, -60], [1660, -60], [1660, 210], [1560, 236], [1430, 214], [1340, 150], [1312, 60]], '#b9a3e6'); blob([[1400, 60], [1500, 40], [1570, 90], [1540, 160], [1440, 164], [1390, 120]], '#a5dcb4');
  { const puff = (a: number, b: number, s: number) => { x.fillStyle = '#fbf8ff'; for (const [p, q, r] of [[0, 0, 0.6], [-0.62, 0.14, 0.42], [0.62, 0.14, 0.42], [-0.26, -0.26, 0.4], [0.32, -0.2, 0.38]]) { x.beginPath(); x.arc(a + p * s, b + q * s, r * s, 0, 7); x.fill(); } }; for (const [a, b, s] of [[1330, 34, 40], [1326, 118, 36], [1376, 196, 38], [1462, 226, 40], [1560, 230, 38], [1418, 14, 34], [1572, 20, 40]]) puff(a, b, s); }
  for (let i = 0; i < 22; i++) tree(1500 + (i * 137) % 390, 300 + (i * 83) % 350, 32 + (i % 3) * 9, ['#3fae4a', '#5cc05a', '#2f9a55'][i % 3]);
  // the city: streets and bright little houses, the plaza in the middle, the park below it
  const x0 = PX(-230), x1 = PX(230), z0 = PZ(-230), z1 = PZ(230); x.fillStyle = '#6d7390'; x.beginPath(); x.roundRect(x0, z0, x1 - x0, z1 - z0, 26); x.fill();
  const cols = ['#ffb3c7', '#ffd98a', '#a5d8ff', '#c9b6ff', '#a8e6cf', '#ffc09f'];
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    const a = PX(i * B + 5), b = PZ(j * B + 5), w = PX(i * B + B - 5) - a, h = PZ(j * B + B - 5) - b, plaza = (i === 0 || i === -1) && (j === 0 || j === -1), park = (i === 0 || i === -1) && j === 2;
    x.fillStyle = park ? '#7fd06a' : plaza ? '#efe7d6' : cols[(i * 7 + j * 3 + 70) % 6]; x.beginPath(); x.roundRect(a, b, w, h, 8); x.fill();
  }
  x.fillStyle = '#efe7d6'; x.beginPath(); x.ellipse(PX(0), PZ(0), PX(22) - PX(0), PZ(24) - PZ(0), 0, 0, 7); x.fill();
  x.strokeStyle = '#5cc4f5'; x.lineWidth = 22; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); for (const [a, b] of [[130, -262], [100, -190], [74, -120], [64, -60], [62, 0], [66, 60], [84, 120], [120, 180], [180, 240], [250, 300]]) x.lineTo(PX(a), PZ(b)); x.stroke();
  // the runway, the beach and the sea
  x.save(); x.translate(PX(400), PZ(-150)); x.fillStyle = '#7b8199'; x.beginPath(); x.roundRect(-34, -190, 68, 380, 14); x.fill(); x.fillStyle = '#fff'; for (let k = -4; k < 5; k++) x.fillRect(-4, k * 40 - 12, 8, 24); x.restore();
  blob([[480, 740], [800, 684], [1200, 696], [1660, 684], [1960, 690], [1960, 960], [480, 960]], '#ffe3a1');
  blob([[-60, 850], [460, 850], [620, 760], [800, 728], [1200, 740], [1660, 728], [1960, 734], [1960, 1180], [-60, 1180]], '#4bb8f0');
  x.strokeStyle = '#ffffffaa'; x.lineWidth = 4; x.lineCap = 'round'; for (let i = 0; i < 24; i++) { const a = 70 + (i * 211) % 1800, b = (a < 560 ? 880 : 785) + (i * 67) % (a < 560 ? 170 : 260); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 14, b - 12, a + 28, b); x.quadraticCurveTo(a + 42, b + 12, a + 56, b); x.stroke(); }
  // the secret island with its volcano
  { const a = PX(640), b = PZ(990); x.fillStyle = '#ffe3a1'; x.beginPath(); x.ellipse(a, b + 14, 92, 46, 0, 0, 7); x.fill(); x.fillStyle = '#5fb85a'; x.beginPath(); x.ellipse(a, b + 9, 76, 34, 0, 0, 7); x.fill(); x.fillStyle = '#7a5a6a'; x.beginPath(); x.moveTo(a - 52, b + 16); x.lineTo(a - 14, b - 48); x.lineTo(a + 14, b - 48); x.lineTo(a + 52, b + 16); x.fill(); x.fillStyle = '#ff6a2a'; x.beginPath(); x.moveTo(a - 14, b - 48); x.lineTo(a + 14, b - 48); x.lineTo(a + 6, b - 18); x.lineTo(a, b - 30); x.lineTo(a - 7, b - 12); x.fill(); }
  // Robot Island: a big gear with a robot's face
  { const a = PX(70), b = PZ(1090); const cog = (r: number, sq: number, col: string, dy: number) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 160; i++) { const t = (i / 160) * Math.PI * 2, q = r + r * 0.09 * Math.max(-1, Math.min(1, Math.sin(t * 10) * 2.4)); x.lineTo(a + Math.cos(t) * q, b + dy + Math.sin(t) * q * sq); } x.fill(); }; cog(92, 0.62, '#ffe3a1', 10); cog(84, 0.62, '#6f7c98', 5); cog(80, 0.62, '#a9b6cd', 0); x.fillStyle = '#e8762e'; x.beginPath(); x.ellipse(a, b, 34, 21, 0, 0, 7); x.fill(); }
  // Library Island: an open book with a red ribbon
  { const a = PX(1010), b = PZ(600), w = 96, h = 46; x.fillStyle = '#a8323a'; x.beginPath(); x.roundRect(a - w - 7, b - h - 1, w * 2 + 14, h * 2 + 12, 7); x.fill(); for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#fff6dc' : '#fbeecb'; x.beginPath(); x.moveTo(a, b - h + 8); x.quadraticCurveTo(a + s * 26, b - h - 9, a + s * w, b - h + 2); x.lineTo(a + s * w, b + h); x.quadraticCurveTo(a + s * 26, b + h - 11, a, b + h + 6); x.fill(); x.strokeStyle = '#8f86a8'; x.lineWidth = 4; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(a + s * 24, b - 24 + i * 14); x.lineTo(a + s * (i === 4 ? 56 : 82), b - 24 + i * 14); x.stroke(); } } x.fillStyle = '#e0414a'; x.fillRect(a - 5, b - 18, 10, h + 36); }
  // Race Island: a round island with a loop of road, a volcano and a rainbow
  { const a = PX(1215), b = PZ(1060), rx = 128, ry = 84; x.fillStyle = '#ffe3a1'; x.beginPath(); x.ellipse(a, b + 6, rx, ry, 0, 0, 7); x.fill(); for (const [d, e, p, q, col] of [[-6, -44, 92, 26, '#7fd06a'], [66, -18, 44, 34, '#e8a860'], [54, 40, 46, 26, '#4fae52'], [-2, 48, 38, 24, '#5a4a58'], [-54, 34, 44, 30, '#e8f0fa'], [-70, -14, 40, 28, '#ff9fd0'], [0, 0, 54, 28, '#8d84c8']] as const) { x.fillStyle = col; x.beginPath(); x.ellipse(a + d, b + e, p, q, 0, 0, 7); x.fill(); }
    x.fillStyle = '#4a3c48'; x.beginPath(); x.moveTo(a - 24, b + 58); x.lineTo(a - 6, b + 20); x.lineTo(a + 12, b + 20); x.lineTo(a + 30, b + 58); x.fill(); x.fillStyle = '#ff7a2a'; x.beginPath(); x.ellipse(a + 3, b + 20, 9, 4, 0, 0, 7); x.fill(); for (const [w, col] of [[13, '#23305a'], [9, '#6d7390']] as const) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); x.ellipse(a, b + 2, rx - 20, ry - 18, 0, 0, 7); x.stroke(); } x.setLineDash([9, 9]); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.beginPath(); x.ellipse(a, b + 2, rx - 20, ry - 18, 0, 0, 7); x.stroke(); x.setLineDash([]);
    ['#ff4d6d', '#ffb03c', '#ffe45c', '#5fd86a', '#4fa8ff', '#9b6cff'].forEach((c, i) => { x.lineWidth = 4; x.strokeStyle = c; x.beginPath(); x.ellipse(a - 4, b + 4, 44 - i * 4, 34 - i * 4, 0, Math.PI, 0); x.stroke(); }); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff' : '#23305a'; x.fillRect(a - 7 + (i % 2) * 7, b - ry + 12 + Math.floor(i / 2) * 4, 7, 4); x.fillStyle = i % 2 ? '#23305a' : '#fff'; x.fillRect(a - 7 + ((i + 1) % 2) * 7, b - ry + 12 + Math.floor(i / 2) * 4, 7, 4); } }
  // Lily Lake and its river, out in the jungle
  x.strokeStyle = '#5cc4f5'; x.lineWidth = 12; x.beginPath(); for (const [a, b] of [[-770, 585], [-640, 492], [-535, 458], [-470, 440], [-386, 520], [-300, 620]]) x.lineTo(PX(a), PZ(b)); x.stroke(); x.fillStyle = '#5cc4f5'; for (const [a, b, r] of [[-470, 440, 34], [-300, 640, 22]]) { x.beginPath(); x.ellipse(PX(a), PZ(b), r, r * 0.7, 0, 0, 7); x.fill(); }
  return c;
}

/** The big map has two pages: the whole world, and the city drawn this many times bigger. */
const ZOOM = 2.256, CITY_AT = [PX(0) / W, PZ(0) / H], CORNER = [CITY_AT[0] - 0.43 / ZOOM, CITY_AT[1] + 0.39 / ZOOM];

export class WorldMap {
  dest: { name: string; icon: string; p: THREE.Vector3 } | null = null;
  open = false;
  /** called when the child gets there */
  onArrive: (name: string) => void = () => {};
  private pic = cartoon();
  private mini: HTMLCanvasElement;
  private wrap: HTMLDivElement;
  /** hide the small map (during games and screens) */
  set hideMini(h: boolean) { this.wrap.style.display = h ? 'none' : 'block'; }
  private big: HTMLDivElement;
  private sheet: HTMLDivElement;
  private line: SVGPolylineElement;
  private you: HTMLDivElement;
  /** a mission's goal that is not one of the big places */
  private flag: HTMLDivElement;
  private items: { el: HTMLButtonElement; name: string; /** where on the sheet, 0 to 1 */ x: number; y: number; city: boolean; pick: () => void }[] = [];
  private land: HTMLDivElement;
  /** which page is open: the city or the whole world */
  private inTown = false;
  private sel = -1;
  private me = { x: 0, z: 0, f: 0 };
  private navT = 0;
  private beam: THREE.Group;
  private arrows: THREE.Mesh[] = [];
  private way: P2[] = [];
  private wayT = 0;
  private t = 0;

  constructor(scene: THREE.Scene, private places: Place[], private groundY: (x: number, z: number) => number) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const st = document.createElement('style');
    st.textContent = `
#mw-map { position:fixed; inset:0; z-index:20; display:none; background:#23305aee; font-family:Fredoka,system-ui,sans-serif; }
#mw-map .sheet { position:absolute; left:50%; top:50%; aspect-ratio:${W}/${H}; width:min(94vw, 160vh); transform:translate(-50%,-50%); border-radius:28px; box-shadow:0 0 0 8px #fffbef, 0 20px 50px #0008; }
#mw-map .clip { position:absolute; inset:0; border-radius:28px; overflow:hidden; }
#mw-map .land { --z:1; --w:1; position:absolute; inset:0; transform-origin:0 0; transition:transform .45s ease-in-out; }
#mw-map .land canvas, #mw-map .land > svg { position:absolute; inset:0; width:100%; height:100%; }
#mw-map .pl { position:absolute; transform:translate(-50%,-50%); width:calc(5.6% * var(--w) / var(--z)); aspect-ratio:1; border-radius:50%; border:0; padding:0; background:#fffbef; box-shadow:0 calc(5px / var(--z)) 0 #0003; font-size:calc(min(3.15vw, 5.35vh) * var(--w) / var(--z)); line-height:1; cursor:pointer; transition:scale .12s; }
#mw-map .pl:hover, #mw-map .pl.sel { scale:1.22; z-index:3; box-shadow:0 0 0 5px #ffc928, 0 6px 0 #0003; }
#mw-map .pl.on { background:#ffc928; }
#mw-map .pl.door { width:calc(8.8% / var(--z)); font-size:calc(min(5.1vw, 8.6vh) / var(--z)); }
#mw-map .pl span { display:none; position:absolute; left:50%; top:106%; transform:translateX(-50%); white-space:nowrap; font-weight:600; font-size:calc(20px / var(--z)); line-height:1.2; color:#fff; background:#23305a; border-radius:.6em; padding:.2em .6em; }
#mw-map .pl:hover span, #mw-map .pl.sel span { display:block; }
#mw-map .you { position:absolute; width:calc(4% / var(--z)); aspect-ratio:1; transform:translate(-50%,-50%); z-index:2; pointer-events:none; }
#mw-map .you svg { overflow:visible; border-radius:0; }
#mw-map .x { position:absolute; right:-10px; top:-10px; width:56px; height:56px; border-radius:50%; border:0; background:#ff5d73; color:#fff; font-size:24px; cursor:pointer; z-index:4; }`;
    document.head.appendChild(st);
    // ---------- the corner map ----------
    const wrap = this.wrap = document.createElement('div');
    wrap.style.cssText = `position:fixed;right:16px;top:16px;width:${MINI}px;z-index:5;cursor:pointer`;
    this.mini = document.createElement('canvas'); this.mini.width = this.mini.height = MINI * dpr;
    this.mini.style.cssText = `width:${MINI}px;height:${MINI}px;border-radius:50%;box-shadow:0 4px 14px rgba(0,0,0,.35);display:block`;
    wrap.append(this.mini); wrap.addEventListener('click', () => this.toggle()); document.body.appendChild(wrap);
    // ---------- the big map ----------
    this.big = document.createElement('div'); this.big.id = 'mw-map';
    this.sheet = document.createElement('div'); this.sheet.className = 'sheet'; this.big.appendChild(this.sheet);
    const clip = document.createElement('div'); clip.className = 'clip'; this.sheet.appendChild(clip);
    this.land = document.createElement('div'); this.land.className = 'land'; clip.appendChild(this.land); this.land.appendChild(cartoon(2));
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.line = document.createElementNS(NS, 'polyline'); for (const [k, v] of Object.entries({ fill: 'none', stroke: '#ff4fa3', 'stroke-width': '12', 'stroke-dasharray': '4 24', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) this.line.setAttribute(k, v);
    svg.appendChild(this.line); this.land.appendChild(svg);
    const button = (name: string, icon: string, x: number, y: number, city: boolean, pick: () => void, look = '') => {
      const b = document.createElement('button'); b.className = `pl ${look}`; b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`; b.textContent = icon; b.setAttribute('aria-label', name);
      const s = document.createElement('span'); s.textContent = name; b.appendChild(s);
      b.addEventListener('click', pick); this.land.appendChild(b); this.items.push({ el: b, name, x, y, city, pick });
    };
    for (const pl of places) button(pl.name, pl.icon, PX(spot(pl).x) / W, PZ(spot(pl).z) / H, inCity(spot(pl)), () => this.choose(pl));
    button('City', '🏙️', CITY_AT[0], CITY_AT[1], false, () => this.page(true), 'door');
    button('The whole world', '🌍', CORNER[0], CORNER[1], true, () => this.page(false), 'door');
    this.you = document.createElement('div'); this.you.className = 'you'; this.you.innerHTML = '<svg viewBox="-20 -20 40 40"><path d="M0 -17 L13 14 L0 7 L-13 14 Z" fill="#ff4fa3" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></svg>'; this.land.appendChild(this.you);
    this.flag = document.createElement('div'); this.flag.className = 'pl on'; this.flag.style.display = 'none'; this.flag.style.pointerEvents = 'none'; this.flag.setAttribute('aria-label', 'Your goal'); const pic = document.createElement('i'); pic.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;font-style:normal'; this.flag.appendChild(pic); this.land.appendChild(this.flag);
    const close = document.createElement('button'); close.className = 'x'; close.textContent = '✖'; close.setAttribute('aria-label', 'Close the map'); close.addEventListener('click', () => this.toggle(false)); this.sheet.appendChild(close);
    this.big.addEventListener('click', (e) => { if (e.target === this.big) this.toggle(false); });
    document.body.appendChild(this.big);

    // ---------- the way there, in the world: arrows on the ground and a tall glowing beam ----------
    this.beam = new THREE.Group();
    const glow = (col: number, o: number) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 160, 20, 1, true), glow(0xffd23f, 0.35)); b1.position.y = 80; this.beam.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 160, 12, 1, true), glow(0xffffff, 0.5)); b2.position.y = 80; this.beam.add(b2);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), glow(0xffd23f, 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; ring.name = 'ring'; this.beam.add(ring);
    this.beam.visible = false; scene.add(this.beam);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.9); sh.lineTo(1.0, -0.1); sh.lineTo(1.0, -0.75); sh.lineTo(0, 0.25); sh.lineTo(-1.0, -0.75); sh.lineTo(-1.0, -0.1); sh.closePath();
    const ag = new THREE.ShapeGeometry(sh); ag.rotateX(Math.PI / 2);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.visible = false; m.renderOrder = 6; scene.add(m); this.arrows.push(m); }
  }

  /** Pick a place, or pick it again to forget it. */
  private choose(pl: Place) { if (this.dest?.name === pl.name) { this.dest = null; this.paint(); } else { this.go(pl); this.toggle(false); } }

  toggle(on = !this.open) {
    this.open = on; this.big.style.display = on ? 'block' : 'none';
    if (on) { this.wayT = 0; this.land.style.transition = 'none'; this.page(inCity(this.me)); void this.land.offsetWidth; this.land.style.transition = ''; }
  }

  /** Turn to the city's page, or back to the whole world. */
  private page(town: boolean) {
    this.inTown = town; this.sel = -1; const z = town ? ZOOM : 1, st = this.land.style;
    st.setProperty('--z', String(z)); st.setProperty('--w', town ? '0.96' : '1'); st.transform = town ? `translate(${(0.5 - CITY_AT[0] * z) * 100}%, ${(0.5 - CITY_AT[1] * z) * 100}%) scale(${z})` : 'none';
    for (const it of this.items) it.el.style.display = it.city === town ? 'block' : 'none';
    this.paint();
  }

  clear() { if (this.dest) { this.dest = null; this.paint(); } }
  go(place: { name: string; icon: string; p: THREE.Vector3 }) {
    this.dest = { name: place.name, icon: place.icon, p: place.p.clone() };
    this.dest.p.y = this.groundY(place.p.x, place.p.z); this.wayT = 0; this.paint();
  }
  private paint() {
    const town = !!this.dest && inCity(this.dest.p);
    this.items.forEach((it, i) => { it.el.classList.toggle('on', this.dest?.name === it.name || (it.name === 'City' && town)); it.el.classList.toggle('sel', i === this.sel); });
  }

  /** The pad drives the big map: push the stick towards a place, then choose it. */
  nav(a: { moveX: number; moveY: number; action: boolean }, dt: number) {
    this.navT -= dt;
    const l = Math.hypot(a.moveX, a.moveY);
    if (l < 0.4) this.navT = 0;
    if (l > 0.55 && this.navT <= 0) {
      const from = this.sel >= 0 ? this.items[this.sel] : { x: PX(this.me.x) / W, y: PZ(this.me.z) / H }; let b = -1, bs = Infinity;
      this.items.forEach((it, i) => {
        const dx = (it.x - from.x) * W, dz = (it.y - from.y) * H, d = Math.hypot(dx, dz); if (i === this.sel || it.city !== this.inTown || d < 1) return;
        const along = (dx * a.moveX - dz * a.moveY) / (d * l); if (along < 0.5) return; const s = d * (2 - along); if (s < bs) { bs = s; b = i; }
      });
      if (b >= 0) { this.sel = b; this.paint(); } this.navT = 0.3;
    }
    if (a.action && this.sel >= 0) this.items[this.sel].pick();
  }

  /**
   * Each frame. at: where the child is (or their car, boat, plane; the door of the building they're in),
   * facing: which way they face.
   */
  update(dt: number, at: THREE.Vector3, facing: number, _yaw: number, showWorld: boolean, kidPos: THREE.Vector3) {
    this.t += dt; this.wayT -= dt;
    this.me = { x: at.x, z: at.z, f: facing };
    if (this.dest && Math.hypot(this.dest.p.x - at.x, this.dest.p.z - at.z) < 12) { const n = this.dest.name; this.dest = null; this.paint(); this.onArrive(n); }
    const d = this.dest;
    if (d && this.wayT <= 0) { this.wayT = 0.4; this.way = route(at, d.p); this.lay(kidPos); }
    this.drawMini();
    if (this.open) {
      this.you.style.left = `${PX(at.x) / W * 100}%`; this.you.style.top = `${PZ(at.z) / H * 100}%`; this.you.style.rotate = `${180 - facing * 180 / Math.PI}deg`;
      const odd = d && !this.places.some((q) => q.name === d.name); this.flag.style.display = odd ? 'block' : 'none'; if (odd) { this.flag.firstElementChild!.textContent = d.icon; this.flag.style.left = `${PX(d.p.x) / W * 100}%`; this.flag.style.top = `${PZ(d.p.z) / H * 100}%`; }
      this.line.setAttribute('points', d ? [{ x: at.x, z: at.z }, ...this.way].map((p) => `${PX(p.x)},${PZ(p.z)}`).join(' ') : ''); this.line.setAttribute('stroke-dashoffset', String(-this.t * 40));
    }
    this.beam.visible = !!d && showWorld;
    if (d) { this.beam.position.copy(d.p); const k = 1 + (this.t * 0.8 % 1) * 0.6; this.beam.getObjectByName('ring')!.scale.set(k, k, k); }
    this.arrows.forEach((m, i) => { m.visible = !!d && showWorld && i < this.laid; (m.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.6 * Math.max(0, Math.sin(this.t * 6 - i * 0.8)); });
  }

  private laid = 0;
  /** Put the arrows down along the way, every few metres from the child. */
  private lay(kid: THREE.Vector3) {
    this.laid = 0; let at: P2 = { x: kid.x, z: kid.z }, left = 3.2;
    const high = kid.y > this.groundY(kid.x, kid.z) + 6; // flying or on a roof: the beam is enough
    if (high) return;
    for (const p of this.way) {
      let len = dist(at, p); const dx = (p.x - at.x) / (len || 1), dz = (p.z - at.z) / (len || 1);
      while (len >= left && this.laid < this.arrows.length) {
        at = { x: at.x + dx * left, z: at.z + dz * left }; len -= left; left = 3.4;
        const m = this.arrows[this.laid++]; m.position.set(at.x, this.groundY(at.x, at.z) + 0.14, at.z); m.rotation.y = Math.atan2(dx, dz);
      }
      if (this.laid >= this.arrows.length) return;
      left -= len; at = p;
    }
  }

  private drawMini() {
    const c = this.mini, x = c.getContext('2d')!, S = c.width, R = S / 2, dpr = S / MINI, s = 0.6 * dpr;
    const mx = PX(this.me.x), mz = PZ(this.me.z);
    x.save(); x.clearRect(0, 0, S, S); x.beginPath(); x.arc(R, R, R - 2 * dpr, 0, 7); x.clip();
    x.fillStyle = '#8fd46a'; x.fillRect(0, 0, S, S); x.drawImage(this.pic, R - mx * s, R - mz * s, W * s, H * s);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${22 * dpr}px system-ui`; x.fillStyle = '#000';
    for (const pl of this.places) { const a = R + (PX(spot(pl).x) - mx) * s, b = R + (PZ(spot(pl).z) - mz) * s; if (Math.hypot(a - R, b - R) < R - 10 * dpr) x.fillText(pl.icon, a, b); }
    const d = this.dest;
    if (d) { // where to: its picture on the rim
      let a = (PX(d.p.x) - mx) * s, b = (PZ(d.p.z) - mz) * s; const l = Math.hypot(a, b) || 1, m = Math.min(l, R - 20 * dpr); a *= m / l; b *= m / l;
      x.beginPath(); x.arc(R + a, R + b, 16 * dpr, 0, 7); x.fillStyle = '#ffc928'; x.fill(); x.lineWidth = 3 * dpr; x.strokeStyle = '#fff'; x.stroke(); x.font = `${18 * dpr}px system-ui`; x.fillStyle = '#000'; x.fillText(d.icon, R + a, R + b + dpr);
    }
    x.translate(R, R); x.rotate(Math.PI - this.me.f); const z = 11 * dpr; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * 0.75, z * 0.8); x.lineTo(0, z * 0.4); x.lineTo(-z * 0.75, z * 0.8); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 4 * dpr; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#ff4fa3'; x.fill();
    x.restore(); x.beginPath(); x.arc(R, R, R - 3 * dpr, 0, 7); x.lineWidth = 5 * dpr; x.strokeStyle = '#fffbef'; x.stroke();
  }
}
