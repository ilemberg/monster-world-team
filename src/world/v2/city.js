import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, mat, glow, mesh, G, rbox, textPlane, lerp, pmat, taperTube } from './core.js';
import { canvas, tex, rep, T } from './tex.js';
import { ribbon, arcPts, RIVER, RIVER_W, riverDist, roadY, ROAD_Y } from './geo.js';
import { bigEye } from './actors.js';
import { clearView } from '../../engine/clearView';

const PI = Math.PI, PITCH = 44, WHITE = new THREE.Color(0xffffff);
const nearRiver = (x0, z0, x1, z1, pad) => { for (const p of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]]) if (riverDist(p[0], p[1]) < pad) return true; return false; };
/** GAME: no block here (the river is in the way), so no sidewalk either */
export const noBlock = (i, j) => nearRiver(i * PITCH + hw(i), j * PITCH + hw(j), (i + 1) * PITCH - hw(i + 1), (j + 1) * PITCH - hw(j + 1), RIVER_W / 2 + 3);
export const hw = k => (k === 0 ? 5 : 4);            // street half width at grid line k
export const HOME_XZ = [-66, 66];                 // GAME: the child's apartment building (block -2,1)
// GAME: whole blocks that are one building you drive and walk into (src/world/lots): block, middle, which way the front looks
export const LOTS = [
  { id: 'fire', i: 0, j: -2, x: 22.5, z: -66, ry: -Math.PI / 2 }, { id: 'police', i: -1, j: -2, x: -22.5, z: -66, ry: Math.PI / 2 }, { id: 'hospital', i: 0, j: 1, x: 22.5, z: 66, ry: Math.PI },
  { id: 'garage', i: -2, j: 2, x: -66, z: 110, ry: Math.PI }, { id: 'shop', i: -3, j: 1, x: -110, z: 66, ry: 0 },
];
// GAME: the block where the tower stands that is really a giant robot (src/world/blocko). Afterwards the block stays empty.
export const BLOCKO = { i: 1, j: 4, x: 66, z: 198, half: 14.4 };
// GAME: THE PLAY STORE (src/world/playstore): the tallest building of all, with a block to itself. The normal building there is still worked out and then taken away.
export const PLAY = { i: -3, j: -2, x: -110, z: -69, half: 12.8, H: 200, name: 'PLAY STORE' };
/** the way in from the street has to stay free of trees, lamps and parked cars */
export const inDriveway = (x, z) => LOTS.some(l => { const c = Math.cos(l.ry), s = Math.sin(l.ry), dx = x - l.x, dz = z - l.z, a = dx * c - dz * s, b = dx * s + dz * c; return Math.abs(a) < 14.6 && b > 12 && b < 21.5; });
export const inLot = (x, z, pad = 0) => (Math.abs(x - BLOCKO.x) < BLOCKO.half + pad && Math.abs(z - BLOCKO.z) < BLOCKO.half + pad) || LOTS.some(l => Math.abs(x - l.x) < 14.2 + pad && Math.abs(z - l.z) < 14.2 + pad);
// GAME: places outside the city that are built on (src/world/beach, zoo...): x0, z0, x1, z1. No trees grow there.
export const CLEAR = [[-84, 370, 20, 394], [52, 338, 142, 394], [-213, 330, -124, 394], [326, 164, 338, 285], [336, 218, 530, 340], [10.5, 98.2, 40.5, 128], [-125, -57, -94, -48.5],
  [236, 85, 281, 91], [280, 80, 296, 96], [285, 72, 291, 82], [238, 36, 286, 76], [294, 85, 316, 91], [309, 68, 315, 86], [295, 41, 329, 70], [295.5, 90, 301, 129], [300, 103, 324, 130], [252.5, 101, 271.5, 135], [269, 128, 301, 133], // the Ball Park, src/world/ball: the path, the square, soccer, dodgeball, ping pong
  [246, 163, 270, 193], [289, 163, 315, 193], [269, 155, 291, 200], [250, 193, 310, 216], // the homes of Logan and Caleb, src/world/homes
  [-39.5, 98.5, -23.5, 123.5], // the game tables, src/world/tabletop
  [-44, 263, -6, 303], // the pillow castle, src/world/duo
  [-6, -302, 46, -240]]; // the giant claw machine, src/world/grab
/** on the basketball court the deck of the game tables or in the pillow castle: no puddles, leaves or snow lie there */
export const onCourt = (x, z) => (x > 11.5 && x < 38.5 && z > 102.5 && z < 117.5) || (x > -38.8 && x < -24.2 && z > 98.9 && z < 123.1) || Math.hypot(x + 25, z - 282) < 8.2 || (x > 242 && x < 282 && z > 44.5 && z < 69.5) || (x > 299 && x < 325 && z > 49 && z < 65) || (x > 304.5 && x < 319.5 && z > 111 && z < 121) || (x > 253 && x < 271 && z > 102 && z < 135);
export const isClear = (x, z) => CLEAR.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
const hx = c => '#' + c.getHexString();
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- facade tiles ----------
const WIN = { deco: [0.1, 0.24, 0.9, 0.72], brick: [0.3, 0.18, 0.7, 0.78], eye: [0.14, 0.24, 0.86, 0.76], glass: [0.05, 0.06, 0.95, 0.94], stucco: [0.27, 0.22, 0.73, 0.76] };
const BAY = { deco: 4.2, brick: 3.0, eye: 4.4, glass: 3.2, stucco: 3.4 };
const tiles = new Map();
function winPath(x, style, ox, oy, s) {
  const w = WIN[style]; x.beginPath();
  if (style === 'eye') { const cx = ox + s * 0.5, cy = oy + s * 0.5; x.moveTo(ox + w[0] * s, cy); x.quadraticCurveTo(cx, oy + w[1] * s - s * 0.12, ox + w[2] * s, cy); x.quadraticCurveTo(cx, oy + w[3] * s + s * 0.12, ox + w[0] * s, cy); }
  else if (style === 'brick') x.roundRect(ox + w[0] * s, oy + w[1] * s, (w[2] - w[0]) * s, (w[3] - w[1]) * s, [s * 0.2, s * 0.2, 0, 0]);
  else x.rect(ox + w[0] * s, oy + w[1] * s, (w[2] - w[0]) * s, (w[3] - w[1]) * s);
}
const shared = new Map();                          // roughness and bump maps are the same for every colour of a style
function facadeTile(style, color) {
  const key = style + color; if (tiles.has(key)) return tiles.get(key);
  const c = new THREE.Color(color), lt = hx(c.clone().lerp(WHITE, 0.4)), dk = hx(c.clone().multiplyScalar(0.7)), R = rng(color + style.length * 7), w = WIN[style], S = 128;
  const L = w[0] * S, Tp = w[1] * S, Rt = w[2] * S, B = w[3] * S;
  const CURT = ['#ff9db5', '#ffe08a', '#9fe3d6', '#c9b6ff', '#ffffff', '#ffb98a'];
  const bay = (x, i) => {
    x.fillStyle = hx(c); x.fillRect(0, 0, S, S);
    // what the wall is made of
    if (style === 'brick') for (let r = 0; r < 16; r++) for (let k = -1; k < 8; k++) { x.fillStyle = `rgba(${R() > 0.5 ? '255,220,190' : '50,20,15'},${R() * 0.16})`; x.fillRect(k * 16 + (r & 1) * 8 + 0.6, r * 8 + 0.6, 14.8, 6.8); x.fillStyle = 'rgba(60,30,20,.2)'; x.fillRect(k * 16 + (r & 1) * 8, r * 8, 0.8, 8); x.fillRect(0, r * 8, S, 0.8); }
    if (style === 'stucco') for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${R() > 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.07})`; x.beginPath(); x.arc(R() * S, R() * S, 1 + R() * 3, 0, 7); x.fill(); }
    if (style === 'eye') { x.strokeStyle = 'rgba(0,0,0,.09)'; x.lineWidth = 1.5; for (let r = 0; r < 9; r++) for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(k * 16 + (r & 1) * 8, r * 16, 8, 0.1, PI - 0.1); x.stroke(); } }  // scales
    if (style === 'deco') { x.fillStyle = 'rgba(0,0,0,.07)'; for (const px of [0, S - 5]) x.fillRect(px, 0, 5, S); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(5, 0, 2, S); }
    // rain streaks and a little soot under the sills
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${R() > 0.4 ? '0,0,0' : '255,255,255'},${R() * 0.05})`; x.fillRect(R() * S, 0, 1 + R() * 5, S); }
    if (style !== 'glass') { const g = x.createLinearGradient(0, B, 0, S); g.addColorStop(0, 'rgba(20,10,30,.2)'); g.addColorStop(1, 'rgba(20,10,30,0)'); x.fillStyle = g; x.fillRect(L, B, Rt - L, S - B); }
    if (style === 'glass') { x.fillStyle = dk; x.fillRect(0, 0, S, S); }
    if (style !== 'glass') { winPath(x, style, 0, 0, S); x.lineWidth = 9; x.strokeStyle = lt; x.stroke(); }
    // the glass, and the room behind it
    x.save(); winPath(x, style, 0, 0, S); x.clip();
    const gl = x.createLinearGradient(0, Tp, 0, B); gl.addColorStop(0, '#1f2f4c'); gl.addColorStop(0.55, '#38587f'); gl.addColorStop(1, style === 'glass' ? '#7fb2d8' : '#6b93b8'); x.fillStyle = gl; x.fillRect(0, 0, S, S);
    const cu = CURT[(R() * 6) | 0], kind = style === 'glass' ? 9 : (i + ((R() * 2) | 0)) % 4;
    if (style === 'eye') {
      const ir = ['#ffb03a', '#4fe0c0', '#a58bff', '#ff7f9a'][i % 4];
      const g = x.createRadialGradient(S / 2, S / 2, 3, S / 2, S / 2, S * 0.2); g.addColorStop(0, '#0d1024'); g.addColorStop(0.42, '#0d1024'); g.addColorStop(0.46, ir); g.addColorStop(0.9, dk); g.addColorStop(1, 'rgba(15,20,40,.6)');
      x.fillStyle = 'rgba(235,240,255,.45)'; x.fillRect(0, 0, S, S); x.fillStyle = g; x.beginPath(); x.arc(S / 2, S / 2, S * 0.2, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(S / 2 + 7, S / 2 - 8, 4.5, 0, 7); x.fill();
    } else if (kind === 0) { x.fillStyle = cu; x.globalAlpha = 0.8; const q = (Rt - L) * 0.24; for (const [cx, sg] of [[L, 1], [Rt, -1]]) { x.beginPath(); x.moveTo(cx, Tp); x.lineTo(cx + sg * q * 1.5, Tp); x.quadraticCurveTo(cx + sg * q * 1.4, (Tp + B) / 2, cx + sg * q * 0.6, B); x.lineTo(cx, B); x.fill(); } x.globalAlpha = 0.12; x.fillStyle = '#000'; for (let k = 0; k < 6; k++) { x.fillRect(L + k * q * 0.25, Tp, 1.5, B - Tp); x.fillRect(Rt - k * q * 0.25, Tp, 1.5, B - Tp); } x.globalAlpha = 1; }
    else if (kind === 1) { x.fillStyle = 'rgba(250,244,228,.75)'; const e = Tp + (B - Tp) * (0.25 + R() * 0.4); for (let y = Tp; y < e; y += 3.4) x.fillRect(L, y, Rt - L, 2.3); }
    else if (kind === 2) { x.fillStyle = '#b5673f'; x.fillRect(S * 0.42, B - 9, 13, 9); x.fillStyle = '#4fae6a'; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(S * 0.42 + 6.5 + (k - 3) * 3, B - 17 - (k % 3) * 4, 3, 8, (k - 3) * 0.3, 0, 7); x.fill(); } }
    else if (kind === 3) { x.fillStyle = 'rgba(12,14,34,.8)'; x.beginPath(); x.ellipse(S * 0.6, B, 13, 24, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(S * 0.6 - 11, B - 16); x.lineTo(S * 0.6 - 9, B - 33); x.lineTo(S * 0.6 - 3, B - 21); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(S * 0.6 + 1, B - 14, 4, 0, 7); x.fill(); x.fillStyle = '#10122a'; x.beginPath(); x.arc(S * 0.6 + 2, B - 14, 1.8, 0, 7); x.fill(); }
    // shadow under the lintel, then the sky in the glass
    const sh = x.createLinearGradient(0, Tp, 0, Tp + 14); sh.addColorStop(0, 'rgba(5,8,25,.55)'); sh.addColorStop(1, 'rgba(5,8,25,0)'); x.fillStyle = sh; x.fillRect(0, Tp - 14, S, 28);
    x.fillStyle = 'rgba(255,255,255,.15)'; const o = (i % 2) * 18; x.beginPath(); x.moveTo(L + 6 + o, B); x.lineTo(L + 30 + o, Tp); x.lineTo(L + 44 + o, Tp); x.lineTo(L + 20 + o, B); x.fill();
    x.restore();
    if (style !== 'glass' && style !== 'eye') { x.fillStyle = lt; x.fillRect(S / 2 - 1.6, Tp, 3.2, B - Tp); x.fillRect(L, Tp + (B - Tp) * 0.36, Rt - L, 2.4); if (style === 'deco') for (const q of [0.25, 0.75]) x.fillRect(L + (Rt - L) * q - 1.5, Tp, 3, B - Tp); }
    if (style === 'deco') { x.fillStyle = lt; x.fillRect(0, 0, S, 9); x.fillStyle = dk; x.fillRect(0, S - 26, S, 12); x.fillStyle = lt; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(k * 16 + 2, S - 15); x.lineTo(k * 16 + 8, S - 25); x.lineTo(k * 16 + 14, S - 15); x.fill(); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, S - 14, S, 4); }
    if (style === 'glass') { x.fillStyle = lt; x.fillRect(0, 0, S, 3); x.fillRect(0, S - 3, S, 3); x.fillRect(0, 0, 3, S); x.fillRect(S - 3, 0, 3, S); x.fillStyle = dk; x.fillRect(0, S * 0.8, S, 2); }
    x.fillStyle = 'rgba(0,0,20,.10)'; x.fillRect(0, S - 3, S, 3);
  };
  const four = (draw) => canvas(512, 512, x => { for (let i = 0; i < 4; i++) { x.save(); x.scale(2, 2); x.translate((i & 1) * S, (i >> 1) * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); draw(x, i); x.restore(); } });
  const lit = ['#ffd98a', '#ffe9b8', '#ffc76a', '#9fe8ff', '#fff2c9', '#ffb0e0'];
  const em = canvas(256, 256, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (R() < 0.45) continue; x.fillStyle = lit[(R() * lit.length) | 0]; x.globalAlpha = 0.5 + R() * 0.5; winPath(x, style, k * 64, r * 64, 64); x.fill(); }
  });
  let sm = shared.get(style);
  if (!sm) {
    // G = roughness, B = metalness: glass is glossy and mirrors the sky
    const orm = canvas(S, S, x => { x.fillStyle = style === 'glass' ? 'rgb(0,110,90)' : 'rgb(0,222,0)'; x.fillRect(0, 0, S, S); x.fillStyle = 'rgb(0,48,130)'; winPath(x, style, 0, 0, S); x.fill(); });
    const bump = canvas(256, 256, x => { x.scale(2, 2); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, S, S); if (style === 'brick') { x.fillStyle = '#8a8a8a'; for (let r = 0; r < 16; r++) { x.fillRect(0, r * 8, S, 1); for (let k = 0; k < 9; k++) x.fillRect(k * 16 + (r & 1) * 8, r * 8, 1, 8); } } if (style === 'deco') { x.fillStyle = '#fff'; x.fillRect(0, 0, S, 9); x.fillRect(0, S - 26, S, 12); } x.fillStyle = '#fff'; winPath(x, style, 0, 0, S); x.lineWidth = 9; x.strokeStyle = '#fff'; if (style !== 'glass') x.stroke(); x.fillStyle = '#555'; winPath(x, style, 0, 0, S); x.fill(); if (style === 'glass') { x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(2, 2, S - 4, S - 4); } });
    sm = { orm: tex(orm, { srgb: false }), bump: tex(bump, { srgb: false }) }; shared.set(style, sm);
  }
  const t = { map: rep(tex(four(bay)), 0.5, 0.5), em: rep(tex(em), 0.25, 0.25), ...sm }; tiles.set(key, t); return t;
}

// GAME: roofs the child walks about on. 'bare' takes everything off, 'deck' only the tanks and boxes (horns and eyes stay).
export const ROOFS = [[-66, 66, 'bare'], [-66, -66, 'bare'], [-66, -22.5, 'bare'], [-58.1, 22.5, 'bare'], [-30.5, -30.5, 'deck'], [30.5, -30.5, 'deck'], [30.5, 30.5, 'deck'], [-30.5, 30.5, 'deck'],
  [-58.1, -102.1, 'bare'], [22.5, -110, 'bare']]; // these two belong to the slides between buildings (world/slides.ts)
export const roofKind = (x, z) => ROOFS.find(r => Math.abs(x - r[0]) < 0.9 && Math.abs(z - r[1]) < 0.9)?.[2] ?? null;
// GAME: buildings with a front of their own (src/world/fronts.ts draws it, up to height h): no shop sign or awning there.
export const SPECIAL = [{ x: -66, z: -22.5, h: 14.5, kind: 'nature', name: 'NATURAL HISTORY MUSEUM' }, { x: 110, z: -22.5, h: 14.5, kind: 'wonders', name: 'MUSEUM OF MONSTER WONDERS' },
  // the stores with games, books and costumes (world/stores)
  { x: -22.5, z: -110, h: 13, kind: 'games', name: 'GAME ON!' }, { x: -14.8, z: 66, h: 12, kind: 'books', name: 'THE BOOKWORM' }, { x: 22.5, z: -110, h: 15, kind: 'heroes', name: 'HERO HQ' }, { x: 22.5, z: -154, h: 15, kind: 'toys', name: 'THE TOY BOX' }, { x: -22.5, z: -154, h: 13, kind: 'cozy', name: 'COZY MONSTER' }];
/** buildings with another name than the one whose turn it is: [x, z, name] */
export const RENAMED = [[102.1, 14.8, 'HORN POLISH']];
export const special = (x, z) => SPECIAL.find(r => Math.abs(x - r.x) < 0.9 && Math.abs(z - r.z) < 0.9) ?? null;
export function buildCity(scene, S, R) {
  const rr = (a, b) => lerp(a, b, R()), pick = a => a[(R() * a.length) | 0];
  const city = new THREE.Group(); scene.add(city); S.city = city;
  const night = (m, k = 1) => { S.nightMats.push([m, k]); return m; };
  // ---------- ground ----------
  const roadTex = tex(canvas(256, 256, x => {
    const im = T.asphalt.image; x.drawImage(im, 0, 0);
    x.fillStyle = '#e8c33a'; x.fillRect(122, 0, 4, 256); x.fillRect(130, 0, 4, 256);
    x.fillStyle = 'rgba(240,240,240,.9)'; x.fillRect(8, 0, 4, 256); x.fillRect(244, 0, 4, 256);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(60, 0, 26, 256); x.fillRect(170, 0, 26, 256);
  }));
  const paveTex = tex(canvas(256, 256, x => {
    x.drawImage(T.plaster.image, 0, 0); x.fillStyle = 'rgba(225,220,212,.55)'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(70,70,80,.45)'; x.lineWidth = 2; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, 256); x.moveTo(0, k * 64); x.lineTo(256, k * 64); x.stroke(); }
  }), { rep: [0.25, 0.25] });
  S.wetMats = S.wetMats || [];
  const wet = (m, dry) => { S.wetMats.push([m, dry]); return m; };
  const roadM = wet(mat(0xffffff, { map: roadTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.9);
  const paveM = wet(mat(0xf2ede6, { map: paveTex, roughness: 0.9, side: THREE.DoubleSide }), 0.9);
  const slabGeo = (shape) => { const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }); g.rotateX(PI / 2); return g; };   // shape (x, z) -> top at y=0
  const rect = (x0, z0, x1, z1) => { const s = new THREE.Shape(); s.moveTo(x0, z0); s.lineTo(x1, z0); s.lineTo(x1, z1); s.lineTo(x0, z1); s.closePath(); return s; };
  const slab = (shape, m = paveM) => { const s = mesh(slabGeo(shape), m, city); s.castShadow = false; S.statics.push(s); return s; };

  // ---------- buildings ----------
  const roofM = mat(0x8d8a94, { roughness: 0.95, map: rep(T.asphalt, 3, 3) });
  const GOODS = ['#ff5d73', '#ffd23f', '#2ec4b6', '#7a5cff', '#ff9f1c', '#4d9bff', '#ff8fc7', '#9be15d'];
  const SHOPW = 1024, SHOPH = 256;
  const shopMats = [0, 1, 2, 3, 4, 5, 6, 7].map(v => {
    // 0 bakery, 1 clothes, 2 toys, 3 cafe, 4 flowers, 5 fruit and food, 6 and 7 the front halls of flats
    const back = ['#8a5a4a', '#5b4a7a', '#3f6f8a', '#6a4a3a', '#4f7a5a', '#7a6a3f', '#5a6a8a', '#7a5a6a'][v], frame = ['#f4e6d0', '#2f2a44', '#ffd23f', '#5a3a2a', '#e9f4e4', '#c0392b', '#d8d2c6', '#cfc7d8'][v];
    const bayDraw = (x, lit, i, Rs) => { // one bay, 256 x 256, floor at 214
      const g = x.createLinearGradient(0, 30, 0, 214); g.addColorStop(0, lit ? '#ffdca6' : back); g.addColorStop(1, lit ? '#e0954a' : '#1d2438'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      const C = () => GOODS[(Rs() * 8) | 0], dot = (px, py, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }, el = (px, py, a, b, c, ro = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, a, b, ro, 0, 7); x.fill(); };
      const shelf = (y, x0 = 24, x1 = 232) => { x.fillStyle = lit ? '#8a5226' : '#4a3526'; x.fillRect(x0, y, x1 - x0, 6); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(x0, y + 6, x1 - x0, 4); };
      const lampAt = (px, len) => { x.fillStyle = '#222'; x.fillRect(px - 1, 24, 2, len); x.fillStyle = lit ? '#fff3c4' : C(); x.beginPath(); x.moveTo(px - 13, 24 + len + 13); x.lineTo(px + 13, 24 + len + 13); x.lineTo(px + 5, 24 + len); x.lineTo(px - 5, 24 + len); x.fill(); dot(px, 24 + len + 14, 5, '#fff6d8'); };
      const eyeF = (px, py, r) => { dot(px, py, r, '#fff'); dot(px + r * 0.2, py + r * 0.1, r * 0.45, '#14142c'); };
      const mon = (px, base, r, c) => { el(px, base - r, r * 0.85, r, c); for (const s of [-1, 1]) { x.fillStyle = '#fff1d0'; x.beginPath(); x.moveTo(px + s * r * 0.65, base - r * 1.5); x.lineTo(px + s * r * 0.75, base - r * 2.2); x.lineTo(px + s * r * 0.25, base - r * 1.85); x.fill(); } eyeF(px, base - r * 1.25, r * 0.36); x.strokeStyle = '#14142c'; x.lineWidth = 2; x.beginPath(); x.arc(px, base - r * 0.75, r * 0.3, 0.2, 2.9); x.stroke(); };
      if (v === 0) { shelf(118); shelf(172); for (let k = 0; k < 5; k++) { const px = 46 + k * 42, c = C(); x.fillStyle = '#e8c48a'; x.fillRect(px - 14, 100, 28, 18); el(px, 100, 16, 8, c); dot(px, 90, 4, '#ff3d5a'); if (k % 2) { el(px, 164, 17, 9, '#d99a4a'); x.strokeStyle = '#a8692a'; x.lineWidth = 2; for (let q = -1; q < 2; q++) { x.beginPath(); x.moveTo(px + q * 8 - 3, 158); x.lineTo(px + q * 8 + 3, 168); x.stroke(); } } else { x.fillStyle = '#fff'; x.fillRect(px - 13, 146, 26, 12); x.fillStyle = c; x.fillRect(px - 13, 158, 26, 12); x.fillRect(px - 8, 136, 16, 10); } } lampAt(80, 22); lampAt(176, 22); }
      if (v === 1) { x.fillStyle = '#caa'; x.fillRect(20, 58, 120, 4); for (let k = 0; k < 6; k++) { const px = 34 + k * 19; x.fillStyle = C(); x.beginPath(); x.moveTo(px - 9, 72); x.lineTo(px + 9, 72); x.lineTo(px + 7, 122 + (k % 3) * 12); x.lineTo(px - 7, 122 + (k % 3) * 12); x.fill(); x.fillStyle = '#ddd'; x.fillRect(px - 1, 62, 2, 10); } mon(190, 214, 38, C()); x.fillStyle = C(); x.fillRect(160, 166, 60, 34); el(190, 126, 34, 6, '#23305a'); x.fillStyle = '#23305a'; x.fillRect(172, 100, 36, 26); for (let k = 0; k < 3; k++) { el(50 + k * 36, 206, 15, 7, C()); } }
      if (v === 2) { shelf(104); shelf(156); for (let k = 0; k < 6; k++) { const px = 42 + k * 34; if ((k + i) % 3 === 0) mon(px, 104, 15, C()); else if ((k + i) % 3 === 1) { x.fillStyle = C(); x.fillRect(px - 13, 80, 26, 24); x.fillStyle = '#fff'; x.fillRect(px - 2, 80, 4, 24); } else dot(px, 90, 14, C()); if (k % 2) { x.fillStyle = C(); x.fillRect(px - 16, 138, 32, 11); x.fillRect(px - 8, 128, 16, 10); dot(px - 9, 151, 5, '#222'); dot(px + 9, 151, 5, '#222'); } else for (let q = 0; q < 3; q++) { x.fillStyle = C(); x.fillRect(px - 12 + q * 4, 142 - q * 13, 24 - q * 8, 13); } } mon(200, 214, 25, C()); dot(60, 196, 18, C()); }
      if (v === 3) { lampAt(60, 34); lampAt(128, 26); lampAt(196, 34); for (const px of [76, 180]) { el(px, 168, 36, 7, '#8a5a34'); x.fillStyle = '#5a3a22'; x.fillRect(px - 3, 170, 6, 44); x.fillStyle = '#fff'; x.fillRect(px - 18, 152, 13, 13); x.fillRect(px + 7, 154, 12, 11); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 12, 148); x.quadraticCurveTo(px - 17, 140, px - 11, 132); x.stroke(); } mon(128, 214, 34, C()); x.fillStyle = '#1f2a24'; x.fillRect(20, 60, 46, 60); x.fillStyle = '#fff'; for (let k = 0; k < 5; k++) x.fillRect(26, 70 + k * 9, 14 + Rs() * 18, 3); }
      if (v === 4) { shelf(136); for (let k = 0; k < 5; k++) for (const base of [136, 214]) { const px = 44 + k * 42; x.fillStyle = ['#c96a43', '#7a8aa8', '#e0b060'][k % 3]; x.fillRect(px - 13, base - 22, 26, 22); for (let q = 0; q < 7; q++) { const a = (q - 3) * 0.32, h = 24 + Rs() * 20, fx = px + Math.sin(a) * h, fy = base - 22 - Math.cos(a) * h; x.strokeStyle = '#3f9a55'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px, base - 22); x.lineTo(fx, fy); x.stroke(); const c = C(); for (let z = 0; z < 5; z++) dot(fx + Math.cos(z * 1.26) * 4.5, fy + Math.sin(z * 1.26) * 4.5, 3.6, c); dot(fx, fy, 3, '#fff3a0'); } } }
      if (v === 5) { for (const y of [150, 196]) for (let k = 0; k < 4; k++) { const px = 28 + k * 52, c = C(); x.fillStyle = '#a06a3a'; x.fillRect(px, y - 4, 46, 20); x.fillStyle = '#7a4c26'; x.fillRect(px, y + 4, 46, 2); for (let q = 0; q < 9; q++) dot(px + 6 + (q % 5) * 8.6, y - 8 - ((q / 5) | 0) * 8, 6, c); } shelf(96); for (let k = 0; k < 11; k++) { const px = 32 + k * 18.5, c = C(); x.fillStyle = c; x.beginPath(); x.roundRect(px, 68 + (k % 3) * 4, 13, 28 - (k % 3) * 4, 3); x.fill(); x.fillStyle = '#fff'; x.fillRect(px + 1, 82, 11, 6); } }
      if (v > 5) { // a hall with a rug, a picture, a plant and a neighbour at home
        x.fillStyle = lit ? '#c07a3a' : '#5a4636'; x.fillRect(0, 190, 256, 24); el(128, 202, 80, 9, C()); x.fillStyle = '#e8c878'; x.fillRect(96, 62, 64, 50); x.fillStyle = C(); x.fillRect(102, 68, 52, 38); mon(128, 106, 12, C()); lampAt(40, 30); lampAt(216, 30);
        if ((i + v) % 2) { x.fillStyle = C(); x.beginPath(); x.roundRect(70, 150, 116, 40, 10); x.fill(); x.beginPath(); x.roundRect(62, 128, 132, 34, 10); x.fill(); mon(150, 172, 20, C()); } else { for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#b9c0cc' : '#d0d6de'; x.fillRect(74 + (k % 3) * 36, 130 + ((k / 3) | 0) * 26, 33, 23); } mon(214, 214, 24, C()); }
        x.fillStyle = '#c96a43'; x.fillRect(22, 184, 28, 28); for (let k = 0; k < 7; k++) el(36 + (k - 3) * 7, 160 - (k % 2) * 10, 6, 22, '#4fae6a', (k - 3) * 0.28);
        if (!lit) { x.fillStyle = 'rgba(255,255,255,.55)'; for (const px of [0, 214]) x.fillRect(px, 24, 42, 190); x.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 6; k++) { x.fillRect(k * 7, 24, 2, 190); x.fillRect(214 + k * 7, 24, 2, 190); } }
      }
      if (!lit) { x.fillStyle = 'rgba(255,255,255,.12)'; for (const o of [30, 150]) { x.beginPath(); x.moveTo(o, 214); x.lineTo(o + 60, 24); x.lineTo(o + 92, 24); x.lineTo(o + 32, 214); x.fill(); } const sh = x.createLinearGradient(0, 24, 0, 70); sh.addColorStop(0, 'rgba(5,8,25,.5)'); sh.addColorStop(1, 'rgba(5,8,25,0)'); x.fillStyle = sh; x.fillRect(0, 24, 256, 46); }
      // the frame: top glass row, stall riser with panels, posts
      x.fillStyle = lit ? '#000' : frame; x.fillRect(0, 0, 256, 24); x.fillRect(0, 214, 256, 42); x.fillRect(0, 0, 9, 256); x.fillRect(247, 0, 9, 256); x.fillRect(125, 50, 5, 164); x.fillRect(9, 48, 238, 4);
      if (!lit) { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; for (let k = 0; k < 3; k++) x.strokeRect(16 + k * 77, 221, 70, 26); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 212, 256, 3); x.fillRect(0, 250, 256, 6); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 215, 256, 2); }
    };
    const draw = (x, lit) => { const Rs = rng(90 + v); for (let i = 0; i < 4; i++) { x.save(); x.translate(i * 256, 0); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); bayDraw(x, lit, i, Rs); x.restore(); } };
    const orm = canvas(SHOPW / 2, SHOPH / 2, x => { x.scale(0.5, 0.5); x.fillStyle = 'rgb(0,205,0)'; x.fillRect(0, 0, SHOPW, SHOPH); x.fillStyle = 'rgb(0,44,90)'; for (let i = 0; i < 4; i++) x.fillRect(i * 256 + 9, 24, 238, 190); });
    const q = (t) => rep(t, 0.25, 1);
    return night(new THREE.MeshStandardMaterial({ map: q(tex(canvas(SHOPW, SHOPH, x => draw(x, false)))), emissiveMap: q(tex(canvas(SHOPW, SHOPH, x => draw(x, true)))), emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: q(tex(orm, { srgb: false })), metalnessMap: q(tex(orm, { srgb: false })), roughness: 1, metalness: 1 }), 1.6);
  });
  const SIGNS = ['PIE PALACE', 'MUNCH MART', 'HOTEL ZZZ', 'FANG & FLOSS', 'CLAW NAILS', 'ROAR RADIO', 'TICKLE GYM', 'BOO-TIQUE', 'GROWL CAFE', 'SLIME WASH', 'TAIL TAILOR', 'HORN POLISH', 'SNORE INN', 'BURP SODA', 'FUZZ SALON', 'MONSTER BANK', 'SCALE SPA', 'DROOL DINER'];
  const SIGNC = [['#ff3d6e', '#fff'], ['#12b5a6', '#fff'], ['#ffd23f', '#3a2a5a'], ['#7a5cff', '#fff'], ['#ff8a1f', '#fff'], ['#2f7ff5', '#fff'], ['#2a2440', '#ff7ad9'], ['#f6f1e6', '#d4572a']];
  let signN = 0;
  function sign(text, w, h, vertical) {
    const [bg, fg] = SIGNC[signN++ % SIGNC.length];
    const p = textPlane('', w, h, { res: 64, draw: (x, W, H) => {
      x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(5, 5, W - 10, H - 10);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (vertical) { const ch = text.replace(/ /g, '').slice(0, 8).split(''); x.font = `700 ${Math.min(W * 0.72, H / ch.length * 0.9)}px Fredoka`; ch.forEach((c, i) => x.fillText(c, W / 2, H * (i + 0.6) / (ch.length + 0.2))); }
      else { let fs = H * 0.6; x.font = `700 ${fs}px Fredoka`; const tw = x.measureText(text).width; if (tw > W * 0.86) { fs *= W * 0.86 / tw; x.font = `700 ${fs}px Fredoka`; } x.fillText(text, W / 2, H * 0.54); }
    } });
    p.material.emissiveMap = p.material.map; p.material.emissive = new THREE.Color(0xffffff); p.material.emissiveIntensity = 0; night(p.material, 2.2);
    return p;
  }
  S.bigEyes = [];
  const hornM = pmat(0xfff1d0, { roughness: 0.4, clearcoat: 0.4 }), toothM = pmat(0xfffbef, { roughness: 0.3 });
  const WALLS = [0xe39a68, 0xf0cf7c, 0x73c7aa, 0xea857c, 0x90a9dc, 0xbb98de, 0xd6aa74, 0xc9745a, 0x6aa3c9, 0xece2cf, 0xf0b63f, 0x57b8a8];
  // face: 0 +x, 1 -x, 2 +z, 3 -z : returns placer for things attached to that wall
  const FACE = [[1, 0, PI / 2], [-1, 0, -PI / 2], [0, 1, 0], [0, -1, PI]];
  const facMats = new Map();
  const boxUV = (w, h, d, uS, vS, uF, vF) => { const g = box(w, h, d), uv = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2; if (f < 2) uv.setXY(i, uv.getX(i) * uS, uv.getY(i) * vS); else if (f >= 4) uv.setXY(i, uv.getX(i) * uF, uv.getY(i) * vF); } return g; };
  const tankM = mat(0x8a6f55, { map: T.wood, roughness: 0.9 }), unitM = mat(0xb9bcc6, { roughness: 0.6, metalness: 0.3 }), mastM = mat(0x777b88, { metalness: 0.5 }), tankTop = mat(0x5d4a3a, { roughness: 0.9 });
  const AWN = [0xff5d73, 0x2ec4b6, 0xffb347, 0x7a5cff, 0x3d8bff].map(c => clearView(mat(c, { roughness: 0.8 }))), TENT = [0x8b6cff, 0x2ec4b6, 0xff7eb6, 0xff9422].map(c => clearView(pmat(c, { roughness: 0.4, clearcoat: 0.6 }))); // an awning just under the camera would hide the child
  S.statics = [];
  S.buildings = [];
  let away = 0;                                    // buildings taken off a block again: those after the giant robot's block keep their number (`n` says who lives there)
  S.facades = [];                                  // measures of every building, for src/world/facades.ts
  const DOORM = [0xff5d73, 0x2ec4b6, 0xffb347, 0x7a5cff, 0x3d8bff, 0x58c86a].map(c => pmat(c, { roughness: 0.45, clearcoat: 0.5 }));
  const knobM = pmat(0xffd23f, { metalness: 0.8, roughness: 0.25 }), doorGlass = mat(0x9fd4ff, { roughness: 0.15, metalness: 0.3, emissive: 0xffd98a, emissiveIntensity: 0 });
  night(doorGlass, 1.4);
  function building(x0, z0, x1, z1, h, o = {}) {
    const w = x1 - x0, d = z1 - z0, g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); city.add(g); S.statics.push(g);
    const style = o.style || pick(['deco', 'deco', 'brick', 'eye', 'stucco', 'glass']), color = o.color ?? pick(WALLS), tile = facadeTile(style, color), bay = BAY[style], fh = style === 'glass' ? 3.2 : 3.5;
    const gf = 4.6, floors = Math.max(1, Math.round((h - gf) / fh)), H = gf + floors * fh, c = new THREE.Color(color);
    const nS = Math.max(1, Math.round(d / bay)), nF = Math.max(1, Math.round(w / bay));
    const fkey = style + color; let fm = facMats.get(fkey);
    if (!fm) { fm = { wall: night(new THREE.MeshStandardMaterial({ map: tile.map, emissiveMap: tile.em, emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: tile.orm, metalnessMap: tile.orm, roughness: 1, metalness: 1, bumpMap: tile.bump, bumpScale: 2.5 }), 1.3), trim: mat(c.clone().lerp(WHITE, 0.5), { roughness: 0.8 }), dark: mat(c.clone().multiplyScalar(0.5), { roughness: 0.8 }) }; facMats.set(fkey, fm); }
    const pickShop = (R() * 4) | 0, fk = Math.abs(Math.round(x0 * 7 + z0 * 13)), shopM = (o.detail || []).length ? shopMats[(pickShop + fk) % 6] : shopMats[6 + (fk % 2)];
    const trim = fm.trim, dark = fm.dark;
    mesh(boxUV(w, H - gf, d, nS, floors, nF, floors), [fm.wall, fm.wall, roofM, roofM, fm.wall, fm.wall], g, 0, gf + (H - gf) / 2, 0);
    mesh(boxUV(w - 0.5, gf, d - 0.5, Math.max(1, Math.round(d / 5)), 1, Math.max(1, Math.round(w / 5)), 1), [shopM, shopM, roofM, roofM, shopM, shopM], g, 0, gf / 2, 0);
    mesh(box(w + 0.3, 0.8, d + 0.3), dark, g, 0, gf - 0.05, 0);
    mesh(box(w + 0.8, 0.55, d + 0.8), trim, g, 0, H + 0.1, 0);
    mesh(box(w - 0.1, 0.9, d - 0.1), trim, g, 0, H + 0.7, 0);
    // GAME: some roofs stay clear: the child's own (pool, slide, coaster) and those of the sky walk
    const roof = roofKind(g.position.x, g.position.z), n0 = g.children.length;
    mesh(box(w - 0.9, 0.1, d - 0.9), roofM, g, 0, H + 1.13, 0);
    S.facades.push({ x0, z0, x1, z1, w, d, H, gf, fh, floors, nS, nF, style, color, win: WIN[style], street: !o.noDoor, shop: !!(o.detail || []).length });
    const onFace = (f, u, y, out, obj) => { const [fx, fz, ry] = FACE[f], half = fx ? w / 2 : d / 2, len = fx ? d : w, tx = Math.cos(ry), tz = -Math.sin(ry); obj.rotation.order = 'YXZ'; obj.position.set(fx * (half + out) + tx * u * len, y, fz * (half + out) + tz * u * len); obj.rotation.y = ry; g.add(obj); return obj; };
    const faceLen = f => (FACE[f][0] ? d : w);
    // roof clutter
    if (H < 60) {
      const tk = mesh(G.cyl, tankM, g, rr(-0.25, 0.25) * w, H + 2.6, rr(-0.25, 0.25) * d); tk.scale.set(1.5, 2.4, 1.5);
      const tc = mesh(G.cone, tankTop, g, tk.position.x, H + 4.3, tk.position.z); tc.scale.set(1.7, 1, 1.7);
      for (let k = 0; k < 3; k++) { const a = mesh(box(rr(1.2, 2.4), rr(0.8, 1.3), rr(1.2, 2)), unitM, g, rr(-0.38, 0.38) * w, H + 1.5, rr(-0.38, 0.38) * d); }
    } else {
      const an = mesh(G.cyl, mastM, g, 0, H + 9, 0); an.scale.set(0.25, 17, 0.25);
      const bl = mesh(G.sph, glow(new THREE.Color(0xff3344).multiplyScalar(2.5)), g, 0, H + 17.6, 0); bl.scale.setScalar(0.6); bl.userData.dyn = true; S.blinkers.push(bl);
    }
    const n1 = g.children.length;
    // monster features
    const feats = o.feats || (R() < 0.75 ? [pick(['horns', 'eye', 'spines', 'tentacle', 'horns', 'eye'])] : []), f0 = o.face ?? ((R() * 4) | 0), sz = Math.min(w, d);
    for (const ft of feats) {
      if (ft === 'horns') for (const s of [-1, 1]) { const hs = sz * 0.2 * (H > 60 ? 1.6 : 1); const hn = mesh(taperTube([[0, 0, 0], [0.4 * s * hs, 1.4 * hs, 0], [1.3 * s * hs, 2.4 * hs, 0], [1.5 * s * hs, 3.4 * hs, 0]], 0.55 * hs, 0.05 * hs, 14, 10), hornM, g, s * w * 0.36, H + 0.5, 0); }
      if (ft === 'eye') {
        const r = Math.min(sz * 0.2, 3.2) * (H > 60 ? 1.8 : 1), hold = new THREE.Group(); hold.userData.dyn = true; onFace(f0, 0, H - r * 0.4, -r * 0.35, hold);
        const e = bigEye(hold, r, pick([0xff9d1c, 0x16e0c0, 0x7b5cff, 0xff4d6d, 0x2f9e44]), c.clone().multiplyScalar(0.8)); S.bigEyes.push({ e, ph: R() * 9 });
      }
      if (ft === 'spines') for (let k = 0; k < 7; k++) { const sp = mesh(G.cone, hornM, g, (k - 3) / 3.4 * w * 0.45, H + 1.9, 0); sp.scale.set(0.7, 2.6 - Math.abs(k - 3) * 0.3, 0.7); }
      if (ft === 'tentacle') { const tm = pick(TENT), k = sz * 0.1; mesh(taperTube([[0, 0, 0], [1 * k, 14 * k / 2, 2 * k], [-2 * k, 22 * k / 2, 3 * k], [-4 * k, 26 * k / 2, 0], [-3 * k, 30 * k / 2, -3 * k], [0, 29 * k / 2, -4 * k]], 1.3 * k, 0.15 * k, 30, 10), tm, g, w * 0.2, H, d * 0.1); }
    }
    if (roof) for (const c of g.children.slice(n0, roof === 'bare' ? undefined : n1)) g.remove(c);
    // street-level detail on the faces that people see
    const other = RENAMED.find(r => Math.abs(g.position.x - r[0]) < 0.9 && Math.abs(g.position.z - r[1]) < 0.9)?.[2], word = () => other ?? SIGNS[signN % SIGNS.length];
    const own = special(g.position.x, g.position.z), n2 = g.children.length;
    const doorSigns = {}, bb = o.bb || [x0, z0, x1, z1], onEdge = f => (f === 0 ? x1 >= bb[2] - 0.1 : f === 1 ? x0 <= bb[0] + 0.1 : f === 2 ? z1 >= bb[3] - 0.1 : z0 <= bb[1] + 0.1);
    for (const f of (o.detail || [])) {
      if (!onEdge(f)) continue;
      const len = faceLen(f);
      doorSigns[f] = word();
      const sg = sign(word(), Math.min(len * 0.62, 9), 1.25); onFace(f, 0, gf + 0.15, 0.22, sg);
      const aw = mesh(box(len * 0.8, 0.18, 2.0), pick(AWN), null); onFace(f, 0, gf - 1.0, 1.0, aw); aw.rotation.x = 0.22;
      for (let k = 0; k < 7; k++) { const t = mesh(G.cone, toothM, null); t.scale.set(0.24, 0.6, 0.24); onFace(f, (k - 3) / 7 * 0.8, gf - 1.45, 1.9, t); t.rotation.x = PI; }
      if (style === 'deco' || style === 'stucco') for (let k = 1; k <= Math.min(floors - 1, 7); k++) { const b = mesh(box(len * 0.86, 0.22, 1.3), trim, null); onFace(f, 0, gf + k * fh + 0.1, 0.6, b); const rl = mesh(box(len * 0.86, 0.08, 0.08), dark, null); onFace(f, 0, gf + k * fh + 1.1, 1.2, rl); for (const u of [-0.43, -0.215, 0, 0.215, 0.43]) { const ps = mesh(box(0.08, 1.0, 0.08), dark, null); onFace(f, u, gf + k * fh + 0.6, 1.2, ps); } }
      if (H > 14 && R() < 0.8) { const vs = sign(word(), 1.5, Math.min(8, H - gf - 2), true); onFace(f, 0.5, gf + 1.2 + Math.min(8, H - gf - 2) / 2, 0.85, vs); vs.rotation.y += PI / 2; const bk = vs.clone(); bk.rotation.y += PI; g.add(bk); }
    }
    if (own) for (const c of g.children.slice(n2)) g.remove(c);
    // GAME: one street door per building, so the child can walk in
    if (!o.noDoor) {
      const edge = [0, 1, 2, 3].filter(onEdge), df = (o.detail || []).find(f => edge.includes(f)) ?? [2, 3, 0, 1].find(f => edge.includes(f)) ?? 2;
      const nb = S.buildings.length, signed = (o.detail || []).includes(df) && onEdge(df);
      const name = own ? own.name : signed ? doorSigns[df] : 'MONSTER FLATS';
      const fr = mesh(box(2.1, 3.0, 0.2), dark, null); onFace(df, 0, 1.5, -0.25 + 0.1, fr);
      const dm = DOORM[nb % DOORM.length], dp = mesh(rbox(1.6, 2.7, 0.14, 0.06), dm, null); onFace(df, 0, 1.38, -0.25 + 0.17, dp);
      const kn = mesh(G.sph, knobM, null); kn.scale.setScalar(0.08); onFace(df, 0.5 / faceLen(df) * 1.0, 1.25, -0.25 + 0.27, kn);
      const ph = mesh(new THREE.CircleGeometry(0.3, 20), doorGlass, null); onFace(df, 0, 2.15, -0.25 + 0.245, ph);
      const step = mesh(box(2.4, 0.12, 0.8), trim, null); onFace(df, 0, 0.06, 0.15, step);
      const [fx, fz, ry] = FACE[df], half = fx ? w / 2 : d / 2;
      S.buildings.push({ n: S.buildings.length + away, own, panelM: dm, x0, z0, x1, z1, H, name, style, color, face: df, nx: fx, nz: fz, ry, door: [g.position.x + fx * (half - 0.25), g.position.z + fz * (half - 0.25)] });
    }
    if (o.billboard && !roof) { const bb = sign(word(), Math.min(w * 0.8, 12), 4); bb.position.set(0, H + 4.2, 0); bb.rotation.y = o.billboard; g.add(bb); const fr = mesh(box(Math.min(w * 0.8, 12) + 0.5, 4.5, 0.3), dark, g, 0, H + 4.2, 0); fr.rotation.y = o.billboard; fr.position.x -= Math.sin(o.billboard) * 0.2; fr.position.z -= Math.cos(o.billboard) * 0.2; for (const s of [-1, 1]) mesh(box(0.25, 2.4, 0.25), dark, g, Math.cos(o.billboard) * s * 3, H + 1.4, -Math.sin(o.billboard) * s * 3); }
    return { g, H };
  }
  function tower(x0, z0, x1, z1, h, o = {}) {
    const style = o.style || pick(['glass', 'glass', 'deco', 'eye']), color = o.color ?? pick(WALLS);
    const a = building(x0, z0, x1, z1, h * 0.5, { style, color, feats: [], detail: o.detail });
    const i1 = (x1 - x0) * 0.13, b = building(x0 + i1, z0 + i1, x1 - i1, z1 - i1, h * 0.82, { style, color, feats: [], noDoor: true });
    const i2 = (x1 - x0) * 0.26; building(x0 + i2, z0 + i2, x1 - i2, z1 - i2, h, { style, color, feats: o.feats || [pick(['horns', 'eye', 'horns', 'tentacle'])], face: o.face, noDoor: true });
  }
  S.blinkers = [];

  // ---------- blocks ----------
  const cellH = (cx, cz) => { const dist = Math.hypot(cx, cz); let h = 15 + 30 * Math.exp(-Math.pow((dist - 120) / 60, 2)); if (cz > 30) h *= 0.62; if (cx > 30 && cz > 0) h *= 0.75; return h; };
  const TOWERS = { '-3,-3': 150, '-2,-4': 110, '-4,-2': 95, '2,-3': 120, '-1,-3': 88, '-3,-1': 100, '0,-4': 135, '3,-2': 84, '-4,-4': 70, '2,-5': 90, '-5,-1': 76, '-2,-2': 64, '3,1': 58, '-4,1': 66, '-1,-5': 96, '-5,-3': 82, '3,-4': 72 };
  for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) {
    const x0 = i * PITCH + hw(i), x1 = (i + 1) * PITCH - hw(i + 1), z0 = j * PITCH + hw(j), z1 = (j + 1) * PITCH - hw(j + 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if ((i === -1 || i === 0) && (j === -1 || j === 0)) continue;       // the square, built below
    if ((i === -1 || i === 0) && j === 2) continue;                     // park with the starter stage
    if (nearRiver(x0, z0, x1, z1, RIVER_W / 2 + 3)) continue;
    slab(rect(x0, z0, x1, z1));
    const bx0 = x0 + 3.2, bx1 = x1 - 3.2, bz0 = z0 + 3.2, bz1 = z1 - 3.2, mx = (bx0 + bx1) / 2, mz = (bz0 + bz1) / 2, H = cellH(cx, cz), key = i + ',' + j;
    const det = [];
    if (j === -1) det.push(2); if (j === 0) det.push(3); if (i === -1) det.push(0); if (i === 0) det.push(1);
    if (Math.hypot(cx, cz) < 95) { if (Math.abs(cx) < 30) det.push(cz > 0 ? 3 : 2); if (Math.abs(cz) < 30) det.push(cx > 0 ? 1 : 0); }
    const bbk = [bx0, bz0, bx1, bz1];
    const site = BLOCKO.i === i && BLOCKO.j === j, play = i === PLAY.i && j === PLAY.j, lot = site || play || LOTS.some(l => l.i === i && l.j === j), was = lot && [S.statics.length, S.buildings.length, S.facades.length, S.blinkers.length, S.bigEyes.length, city.children.length]; // the normal building is still worked out, so the rest of the city stays the same
    const clear = () => { if (!lot) return; if (site) away += S.buildings.length - was[1]; S.statics.length = was[0]; S.buildings.length = was[1]; S.facades.length = was[2]; S.blinkers.length = was[3]; S.bigEyes.length = was[4]; for (const c of city.children.slice(was[5])) city.remove(c); };
    if (TOWERS[key]) { tower(bx0 + 2, bz0 + 2, bx1 - 2, bz1 - 2, TOWERS[key], { detail: det }); continue; }
    const pat = (R() * 4) | 0, hh = () => H * rr(0.7, 1.2), o = () => ({ detail: det, bb: bbk, billboard: R() < 0.16 ? rr(0, 6.28) : 0 });
    if (pat === 0) building(bx0, bz0, bx1, bz1, hh(), o());
    else if (pat === 1) { building(bx0, bz0, mx - 1, bz1, hh(), o()); building(mx + 1, bz0, bx1, bz1, hh(), o()); }
    else if (pat === 2) { building(bx0, bz0, mx - 1, mz - 1, hh(), o()); building(mx + 1, bz0, bx1, mz - 1, hh(), o()); building(bx0, mz + 1, mx - 1, bz1, hh(), o()); building(mx + 1, mz + 1, bx1, bz1, hh(), o()); }
    else { building(bx0, bz0, bx1, mz - 1, hh(), o()); building(bx0, mz + 1, mx - 1, bz1, hh(), o()); building(mx + 1, mz + 1, bx1, bz1, hh(), o()); }
    clear();
    if (play) { const { x, z, half: h } = PLAY; S.buildings.push({ own: { kind: 'play', name: PLAY.name, h: 20 }, panelM: DOORM[0], x0: x - h, z0: z - h, x1: x + h, z1: z + h, H: PLAY.H, name: PLAY.name, style: 'deco', color: 0xffc93a, face: 2, nx: 0, nz: 1, ry: 0, door: [x, z + h - 0.25] }); }
  }
  // the four blocks around the square: curved inner corner, three buildings each
  const QB = [[[28, 8, 37, 22], 19, 'deco'], [[8, 28, 22, 37], 16, 'eye'], [[24, 24, 37, 37], 27, 'deco']];
  const QC = [[0xf6c6a0, 0xbfe3d0, 0xf3b6b0], [0xf6e3b8, 0xe3d0f0, 0x9fd6c8], [0xcfd8ea, 0xf7d57a, 0xdba38a], [0xf3b6b0, 0xa9c6d9, 0xf6e3b8]];
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], q) => {
    const s = new THREE.Shape(), r = 22.5, e = Math.sqrt(r * r - 25), a0 = Math.atan2(5, e), a1 = Math.atan2(e, 5);
    const P = (x, z) => [x * sx, z * sz];
    s.moveTo(...P(e, 5)); s.lineTo(...P(40, 5)); s.lineTo(...P(40, 40)); s.lineTo(...P(5, 40)); s.lineTo(...P(5, e));
    for (let k = 1; k <= 16; k++) { const a = a1 + (a0 - a1) * k / 16; s.lineTo(...P(Math.cos(a) * r, Math.sin(a) * r)); }
    slab(s);
    QB.forEach(([b, h, st], k) => {
      const xa = b[0] * sx, xb = b[2] * sx, za = b[1] * sz, zb = b[3] * sz;
      const det = k === 0 ? [sx > 0 ? 1 : 0, sz > 0 ? 3 : 2] : k === 1 ? [sz > 0 ? 3 : 2, sx > 0 ? 1 : 0] : [sx > 0 ? 1 : 0, sz > 0 ? 3 : 2];
      building(Math.min(xa, xb), Math.min(za, zb), Math.max(xa, xb), Math.max(za, zb), h + (q % 2) * 3.5, { style: q % 2 && k === 0 ? 'stucco' : st, color: QC[q][k], detail: det, feats: k === 2 ? ['horns', 'eye'] : k === 1 ? ['spines'] : ['eye'], face: det[0] });
    });
  });
  // south half of the ring and the boulevard are for walking
  { const s = new THREE.Shape(); s.absarc(0, 0, 22.5, 0, PI, false); s.lineTo(-15.4, 0); s.absarc(0, 0, 15.4, PI, 0, true); s.closePath(); slab(s); }
  slab(rect(-5.01, 21.5, 5.01, 132));
  // lane markings on every street segment between junctions
  const seg = (a, b, w, yf) => { const n = 12, pts = []; for (let k = 0; k <= n; k++) pts.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); const m = mesh(ribbon(pts, w, { y: yf || ROAD_Y - 0.003, uv: 8 }), roadM, city); m.castShadow = false; S.statics.push(m); return m; };
  for (let k = -5; k <= 5; k++) for (let c = -5; c < 5; c++) {
    const a = c * PITCH + hw(c) , b = (c + 1) * PITCH - hw(c + 1), w = hw(k) * 2 - 0.3, mid = (a + b) / 2;
    for (const vert of [0, 1]) {
      const p0 = vert ? [k * PITCH, a] : [a, k * PITCH], p1 = vert ? [k * PITCH, b] : [b, k * PITCH], pm = vert ? [k * PITCH, mid] : [mid, k * PITCH];
      if (Math.hypot(pm[0], pm[1]) < 30) continue;
      if (vert && k === 0 && c >= 0 && c <= 2) continue;                       // boulevard and park
      if (riverDist(pm[0], pm[1]) < 34) continue;                              // bridges, below
      seg(p0, p1, w);
    }
  }
  // roads into the square stop at the ring
  seg([-39, 0], [-22.5, 0], 9.7); seg([22.5, 0], [39, 0], 9.7); seg([0, -39], [0, -22.5], 9.7);
  { const m = mesh(ribbon(arcPts(19, PI, PI * 2, 48), 6.6, { y: ROAD_Y - 0.003, uv: 8 }), roadM, city); m.castShadow = false; }
  // zebra crossings by the square
  const zebra = tex(canvas(64, 64, x => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 64, 64); x.fillStyle = 'rgba(245,245,245,.92)'; for (let k = 0; k < 4; k++) x.fillRect(k * 16 + 3, 0, 10, 64); }));
  const zebM = new THREE.MeshStandardMaterial({ map: zebra, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const [x, z, ry] of [[-26, 0, PI / 2], [26, 0, PI / 2], [0, -26, 0], [-44, -8, 0], [-44, 8, 0], [44, -8, 0], [44, 8, 0], [-8, -44, PI / 2], [8, -44, PI / 2]]) {
    const zz = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), zebM.clone()); zz.material.map = rep(zebra, 6, 1); zz.rotation.set(-PI / 2, 0, ry); zz.position.set(x, ROAD_Y + 0.03, z); zz.receiveShadow = true; city.add(zz);
  }
  return { building, slab, rect, sign, paveM, roadM, night, wet, seg };
}

// merge static meshes by material and map cell, so the renderer issues far fewer draw calls
export function bake(scene, roots, cell = 150, own = new Set()) {
  // GAME: things of one plain colour share a material, and the colour moves onto their corners: a third of the draw calls.
  // `own` = materials that change while playing (lit windows, wet streets), they stay as they are.
  const paints = new Map(), OFF = ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'envMap'];
  const paintOf = m => {
    if (own.has(m) || !m.isMeshStandardMaterial || m.vertexColors || m.transparent || m.polygonOffset || m.alphaTest || m.flatShading || Object.hasOwn(m, 'onBeforeCompile') || Object.keys(m.userData).length || m.emissive.getHex() || OFF.some(k => m[k]) || m.sheen || m.transmission || m.iridescence) return null;
    const key = [m.type, m.roughness.toFixed(2), m.metalness.toFixed(2), m.clearcoat ?? 0, m.clearcoatRoughness ?? 0, m.side].join('|');
    let k = paints.get(key); if (!k) { k = m.clone(); k.color.set(0xffffff); k.vertexColors = true; paints.set(key, k); } return k;
  };
  const buckets = new Map(), m3 = new THREE.Matrix3(), v = new THREE.Vector3(), gone = [];
  const add = mesh => {
    const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    if (!nor) return false;
    mesh.updateWorldMatrix(true, false); const mw = mesh.matrixWorld; m3.getNormalMatrix(mw);
    const multi = Array.isArray(mesh.material), mats = multi ? mesh.material : [mesh.material];
    const groups = multi ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    const cx = Math.floor(mw.elements[12] / cell), cz = Math.floor(mw.elements[14] / cell);
    for (const gr of groups) {
      const was = mats[gr.materialIndex], paint = paintOf(was), m = paint ?? was, key = m.uuid + ':' + cx + ':' + cz + (mesh.castShadow ? 's' : 'n');
      let b = buckets.get(key); if (!b) buckets.set(key, b = { m, p: [], n: [], u: [], c: paint ? [] : null, cast: mesh.castShadow });
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const k = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(pos, k).applyMatrix4(mw); b.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(nor, k).applyMatrix3(m3).normalize(); b.n.push(v.x, v.y, v.z);
        if (b.c) b.c.push(was.color.r, was.color.g, was.color.b); else b.u.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0);
      }
    }
    return true;
  };
  const walk = o => { if (o.userData.dyn || o.isInstancedMesh) return; if (o.isMesh && !o.material.transparent && o.children.length === 0) { if (add(o)) gone.push(o); return; } for (const c of o.children.slice()) walk(c); };
  for (const r of roots) walk(r);
  for (const o of gone) o.parent.remove(o);
  for (const b of buckets.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); if (b.c) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); else g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.cast; m.receiveShadow = true; scene.add(m);
  }
  return buckets.size;
}
