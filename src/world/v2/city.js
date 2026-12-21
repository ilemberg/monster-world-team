import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, mat, glow, mesh, G, rbox, textPlane, lerp, pmat, taperTube } from './core.js';
import { canvas, tex, rep, T } from './tex.js';
import { ribbon, arcPts, RIVER, RIVER_W, riverDist, roadY, ROAD_Y } from './geo.js';
import { bigEye } from './actors.js';

const PI = Math.PI, PITCH = 44, WHITE = new THREE.Color(0xffffff);
export const hw = k => (k === 0 ? 5 : 4);            // street half width at grid line k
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
function facadeTile(style, color) {
  const key = style + color; if (tiles.has(key)) return tiles.get(key);
  const c = new THREE.Color(color), lt = hx(c.clone().lerp(WHITE, 0.4)), dk = hx(c.clone().multiplyScalar(0.7)), R = rng(color + style.length * 7), w = WIN[style], S = 128;
  const col = canvas(S, S, x => {
    x.fillStyle = hx(c); x.fillRect(0, 0, S, S);
    if (style === 'brick') { x.strokeStyle = 'rgba(60,30,20,.22)'; x.lineWidth = 1; for (let r = 0; r < 16; r++) { x.beginPath(); x.moveTo(0, r * 8); x.lineTo(S, r * 8); x.stroke(); for (let k = 0; k < 9; k++) { const px = k * 16 + (r & 1) * 8; x.beginPath(); x.moveTo(px, r * 8); x.lineTo(px, r * 8 + 8); x.stroke(); } } }
    for (let k = 0; k < 26; k++) { x.fillStyle = `rgba(${R() > 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.05})`; x.fillRect(R() * S, 0, 2 + R() * 8, S); }
    if (style === 'glass') { x.fillStyle = dk; x.fillRect(0, 0, S, S); }
    const gl = x.createLinearGradient(0, w[1] * S, 0, w[3] * S); gl.addColorStop(0, '#1f2f4c'); gl.addColorStop(1, style === 'glass' ? '#7fb2d8' : '#587fa6');
    if (style !== 'glass') { x.fillStyle = lt; winPath(x, style, 0, 0, S); x.lineWidth = 9; x.strokeStyle = lt; x.stroke(); }
    x.fillStyle = gl; winPath(x, style, 0, 0, S); x.fill();
    x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(w[0] * S + 6, w[3] * S); x.lineTo(w[0] * S + 30, w[1] * S); x.lineTo(w[0] * S + 44, w[1] * S); x.lineTo(w[0] * S + 20, w[3] * S); x.fill();
    if (style === 'eye') { x.fillStyle = 'rgba(15,20,40,.75)'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.15, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(S / 2 + 6, S / 2 - 7, 4, 0, 7); x.fill(); }
    else if (style !== 'glass') { x.fillStyle = lt; x.fillRect(S / 2 - 2, w[1] * S, 4, (w[3] - w[1]) * S); if (style === 'deco') x.fillRect(w[0] * S + (w[2] - w[0]) * S * 0.25 - 2, w[1] * S, 4, (w[3] - w[1]) * S), x.fillRect(w[0] * S + (w[2] - w[0]) * S * 0.75 - 2, w[1] * S, 4, (w[3] - w[1]) * S); }
    if (style === 'deco') { x.fillStyle = lt; x.fillRect(0, 0, S, 9); x.fillStyle = dk; x.fillRect(0, S - 26, S, 12); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, S - 14, S, 5); }
    if (style === 'stucco') { x.fillStyle = dk; x.fillRect(w[0] * S - 14, w[1] * S, 11, (w[3] - w[1]) * S); x.fillRect(w[2] * S + 3, w[1] * S, 11, (w[3] - w[1]) * S); x.fillStyle = lt; x.fillRect(w[0] * S - 8, w[3] * S, (w[2] - w[0]) * S + 16, 7); }
    if (style === 'brick') { x.fillStyle = lt; x.fillRect(w[0] * S - 6, w[3] * S, (w[2] - w[0]) * S + 12, 7); }
    if (style === 'glass') { x.strokeStyle = lt; x.lineWidth = 5; x.strokeRect(2, 2, S - 4, S - 4); }
    x.fillStyle = 'rgba(0,0,20,.10)'; x.fillRect(0, S - 3, S, 3);
  });
  const lit = ['#ffd98a', '#ffe9b8', '#ffc76a', '#9fe8ff', '#fff2c9', '#ffb0e0'];
  const em = canvas(256, 256, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (R() < 0.45) continue; x.fillStyle = lit[(R() * lit.length) | 0]; x.globalAlpha = 0.5 + R() * 0.5; winPath(x, style, k * 64, r * 64, 64); x.fill(); }
  });
  // G = roughness, B = metalness: glass is glossy and mirrors the sky
  const orm = canvas(S, S, x => { x.fillStyle = style === 'glass' ? 'rgb(0,110,90)' : 'rgb(0,222,0)'; x.fillRect(0, 0, S, S); x.fillStyle = 'rgb(0,62,140)'; winPath(x, style, 0, 0, S); x.fill(); });
  const bump = canvas(S, S, x => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, S, S); if (style === 'deco') { x.fillStyle = '#fff'; x.fillRect(0, 0, S, 9); x.fillRect(0, S - 26, S, 12); } x.fillStyle = '#fff'; winPath(x, style, 0, 0, S); x.lineWidth = 9; x.strokeStyle = '#fff'; if (style !== 'glass') x.stroke(); x.fillStyle = '#555'; winPath(x, style, 0, 0, S); x.fill(); if (style === 'glass') { x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(2, 2, S - 4, S - 4); } });
  const t = { map: tex(col), em: rep(tex(em), 0.25, 0.25), orm: tex(orm, { srgb: false }), bump: tex(bump, { srgb: false }) }; tiles.set(key, t); return t;
}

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
  const nearRiver = (x0, z0, x1, z1, pad) => { for (const p of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]]) if (riverDist(p[0], p[1]) < pad) return true; return false; };

  // ---------- buildings ----------
  const roofM = mat(0x8d8a94, { roughness: 0.95, map: rep(T.asphalt, 3, 3) });
  const GOODS = ['#ff5d73', '#ffd23f', '#2ec4b6', '#7a5cff', '#ff9f1c', '#4d9bff', '#ff8fc7', '#9be15d'];
  const shopMats = [0, 1, 2, 3].map(v => {
    const Rs = rng(90 + v), back = ['#5b4a7a', '#3f6f7a', '#7a4f45', '#4a5a8a'][v];
    const draw = (x, lit) => {
      x.fillStyle = lit ? '#000' : '#2a2f3a'; x.fillRect(0, 0, 256, 128);
      const g = x.createLinearGradient(0, 14, 0, 104); g.addColorStop(0, lit ? '#ffd9a0' : back); g.addColorStop(1, lit ? '#ffb86a' : '#20283c'); x.fillStyle = g; x.fillRect(10, 16, 236, 88);
      for (let sh = 0; sh < 3; sh++) { const y = 40 + sh * 22; x.fillStyle = lit ? '#a0622c' : 'rgba(20,20,30,.6)'; x.fillRect(v === 1 ? 70 : 14, y, v === 1 ? 172 : 228, 3);
        for (let k = 0; k < 13; k++) { const px = (v === 1 ? 76 : 20) + k * (v === 1 ? 13 : 17.5) + Rs() * 3; if (v === 3 && px > 96 && px < 160) continue; x.fillStyle = GOODS[(Rs() * 8) | 0]; x.globalAlpha = lit ? 1 : 0.8; if (Rs() < 0.5) { x.beginPath(); x.arc(px + 5, y - 6, 4.5 + Rs() * 2, 0, 7); x.fill(); } else x.fillRect(px, y - 11 - Rs() * 5, 9, 11 + Rs() * 5); x.globalAlpha = 1; } }
      if (v === 1) { x.fillStyle = lit ? '#7a3fd0' : '#8a6cc8'; x.beginPath(); x.ellipse(40, 80, 20, 26, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(40, 70, 9, 0, 7); x.fill(); x.fillStyle = '#1b1b2f'; x.beginPath(); x.arc(42, 71, 4, 0, 7); x.fill(); }
      if (v === 3) { x.fillStyle = lit ? '#ffe9c0' : '#39435c'; x.fillRect(100, 20, 56, 96); x.fillStyle = lit ? '#fff6dc' : '#4f6f93'; x.fillRect(105, 26, 46, 66); x.fillStyle = lit ? '#000' : '#d9b25a'; x.fillRect(146, 70, 4, 12); }
      if (!lit) { x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(30, 104); x.lineTo(84, 16); x.lineTo(120, 16); x.lineTo(66, 104); x.fill(); x.beginPath(); x.moveTo(170, 104); x.lineTo(214, 16); x.lineTo(226, 16); x.lineTo(182, 104); x.fill(); }
      x.fillStyle = lit ? '#000' : '#cfc7b8'; x.fillRect(0, 104, 256, 24); x.fillRect(0, 0, 256, 12); x.fillRect(0, 0, 10, 128); x.fillRect(246, 0, 10, 128); if (v !== 3) x.fillRect(124, 12, 6, 92);
      if (!lit) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 104, 256, 3); x.fillStyle = '#9a9488'; x.fillRect(0, 120, 256, 8); }
    };
    const orm = canvas(256, 128, x => { x.fillStyle = 'rgb(0,215,0)'; x.fillRect(0, 0, 256, 128); x.fillStyle = 'rgb(0,64,120)'; x.fillRect(10, 16, 236, 88); });
    return night(new THREE.MeshStandardMaterial({ map: tex(canvas(256, 128, x => draw(x, false))), emissiveMap: tex(canvas(256, 128, x => draw(x, true))), emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: tex(orm, { srgb: false }), metalnessMap: tex(orm, { srgb: false }), roughness: 1, metalness: 1 }), 1.6);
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
  const AWN = [0xff5d73, 0x2ec4b6, 0xffb347, 0x7a5cff, 0x3d8bff].map(c => mat(c, { roughness: 0.8 })), TENT = [0x8b6cff, 0x2ec4b6, 0xff7eb6, 0xff9422].map(c => pmat(c, { roughness: 0.4, clearcoat: 0.6 }));
  S.statics = [];
  S.buildings = [];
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
    const trim = fm.trim, dark = fm.dark, shopM = shopMats[(R() * 4) | 0];
    mesh(boxUV(w, H - gf, d, nS, floors, nF, floors), [fm.wall, fm.wall, roofM, roofM, fm.wall, fm.wall], g, 0, gf + (H - gf) / 2, 0);
    mesh(boxUV(w - 0.5, gf, d - 0.5, Math.max(1, Math.round(d / 5)), 1, Math.max(1, Math.round(w / 5)), 1), [shopM, shopM, roofM, roofM, shopM, shopM], g, 0, gf / 2, 0);
    mesh(box(w + 0.3, 0.8, d + 0.3), dark, g, 0, gf - 0.05, 0);
    mesh(box(w + 0.8, 0.55, d + 0.8), trim, g, 0, H + 0.1, 0);
    mesh(box(w - 0.1, 0.9, d - 0.1), trim, g, 0, H + 0.7, 0);
    mesh(box(w - 0.9, 0.1, d - 0.9), roofM, g, 0, H + 1.13, 0);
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
    // street-level detail on the faces that people see
    const doorSigns = {}, bb = o.bb || [x0, z0, x1, z1], onEdge = f => (f === 0 ? x1 >= bb[2] - 0.1 : f === 1 ? x0 <= bb[0] + 0.1 : f === 2 ? z1 >= bb[3] - 0.1 : z0 <= bb[1] + 0.1);
    for (const f of (o.detail || [])) {
      if (!onEdge(f)) continue;
      const len = faceLen(f);
      doorSigns[f] = SIGNS[signN % SIGNS.length];
      const sg = sign(SIGNS[signN % SIGNS.length], Math.min(len * 0.62, 9), 1.25); onFace(f, 0, gf + 0.15, 0.22, sg);
      const aw = mesh(box(len * 0.8, 0.18, 2.0), pick(AWN), null); onFace(f, 0, gf - 1.0, 1.0, aw); aw.rotation.x = 0.22;
      for (let k = 0; k < 7; k++) { const t = mesh(G.cone, toothM, null); t.scale.set(0.24, 0.6, 0.24); onFace(f, (k - 3) / 7 * 0.8, gf - 1.45, 1.9, t); t.rotation.x = PI; }
      if (style === 'deco' || style === 'stucco') for (let k = 1; k <= Math.min(floors - 1, 7); k++) { const b = mesh(box(len * 0.86, 0.22, 1.3), trim, null); onFace(f, 0, gf + k * fh + 0.1, 0.6, b); const rl = mesh(box(len * 0.86, 0.08, 0.08), dark, null); onFace(f, 0, gf + k * fh + 1.1, 1.2, rl); for (const u of [-0.43, -0.215, 0, 0.215, 0.43]) { const ps = mesh(box(0.08, 1.0, 0.08), dark, null); onFace(f, u, gf + k * fh + 0.6, 1.2, ps); } }
      if (H > 14 && R() < 0.8) { const vs = sign(SIGNS[signN % SIGNS.length], 1.5, Math.min(8, H - gf - 2), true); onFace(f, 0.5, gf + 1.2 + Math.min(8, H - gf - 2) / 2, 0.85, vs); vs.rotation.y += PI / 2; const bk = vs.clone(); bk.rotation.y += PI; g.add(bk); }
    }
    // GAME: one street door per building, so the child can walk in
    if (!o.noDoor) {
      const edge = [0, 1, 2, 3].filter(onEdge), df = (o.detail || []).find(f => edge.includes(f)) ?? [2, 3, 0, 1].find(f => edge.includes(f)) ?? 2;
      const nb = S.buildings.length, signed = (o.detail || []).includes(df) && onEdge(df);
      const name = signed ? doorSigns[df] : 'MONSTER FLATS';
      const fr = mesh(box(2.1, 3.0, 0.2), dark, null); onFace(df, 0, 1.5, -0.25 + 0.1, fr);
      const dm = DOORM[nb % DOORM.length], dp = mesh(rbox(1.6, 2.7, 0.14, 0.06), dm, null); onFace(df, 0, 1.38, -0.25 + 0.17, dp);
      const kn = mesh(G.sph, knobM, null); kn.scale.setScalar(0.08); onFace(df, 0.5 / faceLen(df) * 1.0, 1.25, -0.25 + 0.27, kn);
      const ph = mesh(new THREE.CircleGeometry(0.3, 20), doorGlass, null); onFace(df, 0, 2.15, -0.25 + 0.245, ph);
      const step = mesh(box(2.4, 0.12, 0.8), trim, null); onFace(df, 0, 0.06, 0.15, step);
      const [fx, fz, ry] = FACE[df], half = fx ? w / 2 : d / 2;
      S.buildings.push({ panelM: dm, x0, z0, x1, z1, H, name, style, color, face: df, nx: fx, nz: fz, ry, door: [g.position.x + fx * (half - 0.25), g.position.z + fz * (half - 0.25)] });
    }
    if (o.billboard) { const bb = sign(SIGNS[signN % SIGNS.length], Math.min(w * 0.8, 12), 4); bb.position.set(0, H + 4.2, 0); bb.rotation.y = o.billboard; g.add(bb); const fr = mesh(box(Math.min(w * 0.8, 12) + 0.5, 4.5, 0.3), dark, g, 0, H + 4.2, 0); fr.rotation.y = o.billboard; fr.position.x -= Math.sin(o.billboard) * 0.2; fr.position.z -= Math.cos(o.billboard) * 0.2; for (const s of [-1, 1]) mesh(box(0.25, 2.4, 0.25), dark, g, Math.cos(o.billboard) * s * 3, H + 1.4, -Math.sin(o.billboard) * s * 3); }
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
    if (TOWERS[key]) { tower(bx0 + 2, bz0 + 2, bx1 - 2, bz1 - 2, TOWERS[key], { detail: det }); continue; }
    const pat = (R() * 4) | 0, hh = () => H * rr(0.7, 1.2), o = () => ({ detail: det, bb: bbk, billboard: R() < 0.16 ? rr(0, 6.28) : 0 });
    if (pat === 0) building(bx0, bz0, bx1, bz1, hh(), o());
    else if (pat === 1) { building(bx0, bz0, mx - 1, bz1, hh(), o()); building(mx + 1, bz0, bx1, bz1, hh(), o()); }
    else if (pat === 2) { building(bx0, bz0, mx - 1, mz - 1, hh(), o()); building(mx + 1, bz0, bx1, mz - 1, hh(), o()); building(bx0, mz + 1, mx - 1, bz1, hh(), o()); building(mx + 1, mz + 1, bx1, bz1, hh(), o()); }
    else { building(bx0, bz0, bx1, mz - 1, hh(), o()); building(bx0, mz + 1, mx - 1, bz1, hh(), o()); building(mx + 1, mz + 1, bx1, bz1, hh(), o()); }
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
export function bake(scene, roots, cell = 150) {
  const buckets = new Map(), m3 = new THREE.Matrix3(), v = new THREE.Vector3(), gone = [];
  const add = mesh => {
    const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    if (!nor) return false;
    mesh.updateWorldMatrix(true, false); const mw = mesh.matrixWorld; m3.getNormalMatrix(mw);
    const multi = Array.isArray(mesh.material), mats = multi ? mesh.material : [mesh.material];
    const groups = multi ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    const cx = Math.floor(mw.elements[12] / cell), cz = Math.floor(mw.elements[14] / cell);
    for (const gr of groups) {
      const m = mats[gr.materialIndex], key = m.uuid + ':' + cx + ':' + cz + (mesh.castShadow ? 's' : 'n');
      let b = buckets.get(key); if (!b) buckets.set(key, b = { m, p: [], n: [], u: [], cast: mesh.castShadow });
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const k = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(pos, k).applyMatrix4(mw); b.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(nor, k).applyMatrix3(m3).normalize(); b.n.push(v.x, v.y, v.z);
        b.u.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0);
      }
    }
    return true;
  };
  const walk = o => { if (o.userData.dyn || o.isInstancedMesh) return; if (o.isMesh && !o.material.transparent && o.children.length === 0) { if (add(o)) gone.push(o); return; } for (const c of o.children.slice()) walk(c); };
  for (const r of roots) walk(r);
  for (const o of gone) o.parent.remove(o);
  for (const b of buckets.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.cast; m.receiveShadow = true; scene.add(m);
  }
  return buckets.size;
}
