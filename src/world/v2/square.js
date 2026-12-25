import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, mat, glow, mesh, G, rbox, textPlane, lerp, pmat, taperTube, instanced } from './core.js';
import { canvas, tex, rep, T } from './tex.js';
import { waterMat, fallMat } from './water.js';
import { riverDist, ROAD_Y } from './geo.js';
import { inDriveway, isClear } from './city.js';

const PI = Math.PI;
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3();
// many copies of a multi-part prefab as instanced meshes
export function scatter(parent, parts, places) {
  return parts.map(([geo, material, shadow = true]) => {
    const im = new THREE.InstancedMesh(geo, material, places.length);
    places.forEach((p, i) => { E.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); Q.setFromEuler(E); P.set(p.x, p.y || 0, p.z); const s = p.s || 1; SC.set(s, s * (p.sy || 1), s); M4.compose(P, Q, SC); im.setMatrixAt(i, M4); });
    im.castShadow = shadow; im.receiveShadow = shadow; im.frustumCulled = false; parent.add(im); return im;
  });
}
const tf = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const g = geo.clone(); E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M4.compose(P.set(x, y, z), Q, SC.set(sx, sy, sz)); g.applyMatrix4(M4); return g; };
const merge = list => mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));

// ---------- monster palm ----------
function palmParts() {
  const trunk = taperTube([[0, 0, 0], [0.25, 2.2, 0.1], [0.75, 4.6, 0.15], [0.95, 7.2, 0]], 0.36, 0.2, 18, 10);
  const fr = [];
  for (let k = 0; k < 11; k++) {
    const L = 3.3 + (k % 3) * 0.5, g = new THREE.PlaneGeometry(1.1, L, 2, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = Math.min(1, Math.max(0, p.getY(i) / L + 0.5)), x = p.getX(i) * (1 - Math.pow(v, 1.6)) * (0.35 + 1.3 * Math.sin(Math.min(1, v * 2.2) * PI / 2)); p.setXYZ(i, x, 1.0 * v - 2.0 * v * v + Math.abs(x) * 0.35, v * L); }
    g.computeVertexNormals();
    fr.push(tf(g, 0.95, 7.15, 0, (k % 2) * -0.35 - 0.1, k / 11 * PI * 2 + (k % 2) * 0.2, 0));
  }
  const nuts = [];
  for (let k = 0; k < 3; k++) nuts.push(tf(G.sphLo, 0.95 + Math.cos(k * 2.1) * 0.3, 6.85, Math.sin(k * 2.1) * 0.3, 0, 0, 0, 0.2));
  const pup = [];
  for (let k = 0; k < 3; k++) pup.push(tf(G.sphLo, 0.95 + Math.cos(k * 2.1) * 0.46, 6.82, Math.sin(k * 2.1) * 0.46, 0, 0, 0, 0.09));
  const trunkM = mat(0xc79a6b, { map: rep(T.shingle, 3, 9), bumpMap: rep(T.shingleBump, 3, 9), bumpScale: 2, roughness: 0.9 });
  return (leafColor) => [[trunk, trunkM], [merge(fr), mat(leafColor, { roughness: 0.75, side: THREE.DoubleSide })], [merge(nuts), mat(0xfffbef, { roughness: 0.3 })], [merge(pup), mat(0x1b1b2f, { roughness: 0.3 }), false]];
}
// ---------- street lamp: a stalk with a glowing eye ----------
function lampParts(S) {
  const pole = merge([tf(new THREE.CylinderGeometry(0.09, 0.16, 6.2, 10), 0, 3.1, 0), tf(new THREE.CylinderGeometry(0.26, 0.3, 0.7, 12), 0, 0.35, 0),
    taperTube([[0, 6.1, 0], [0.1, 6.9, 0], [0.8, 7.3, 0], [1.6, 7.1, 0]], 0.09, 0.07, 8, 6), tf(new THREE.SphereGeometry(0.42, 16, 5, 0, PI * 2, 0, PI / 2), 1.7, 7.0, 0)]);
  const bulb = tf(new THREE.SphereGeometry(0.34, 14, 8), 1.7, 6.95, 0);
  S.lampHead = mat(0xfff3d0, { roughness: 0.3, emissive: 0xffc56e, emissiveIntensity: 0 }); S.nightMats.push([S.lampHead, 7]);
  return [[pole, mat(0x39445e, { roughness: 0.5, metalness: 0.5 })], [bulb, S.lampHead, false]];
}

export function buildSquare(scene, S, R, C) {
  const rr = (a, b) => lerp(a, b, R()), city = S.city, night = C.night;
  // ---------- plaza ----------
  const pal = ['#ff5d73', '#ffd23f', '#2ec4b6', '#7a5cff', '#ff9f1c', '#4d9bff', '#ffffff'];
  const plazaTex = tex(canvas(2048, 2048, x => {
    const c0 = 1024, k = 1024 / 15.5, Rr = rng(3);
    x.fillStyle = '#84766a'; x.fillRect(0, 0, 2048, 2048); x.lineCap = 'butt';
    for (let r = 0.25; r < 15.5;) {
      const band = (r > 4.15 && r < 4.75) || (r > 8.5 && r < 9.2) || r > 14.4, th = band ? 0.36 : 0.5;
      const n = Math.max(6, Math.round(2 * PI * r / (band ? 0.46 : 0.9))), off = Rr() * 6.28, gap = 0.045 / r;
      for (let i = 0; i < n; i++) {
        const a0 = off + i / n * PI * 2, a1 = a0 + PI * 2 / n - gap, d = (Rr() - 0.5) * 34;
        x.strokeStyle = band ? pal[(i + Math.round(r * 3)) % pal.length] : `rgb(${228 + d | 0},${212 + d | 0},${186 + d * 0.8 | 0})`;
        x.lineWidth = (th - 0.05) * k; x.beginPath(); x.arc(c0, c0, (r + th / 2) * k, a0, a1); x.stroke();
      }
      r += th;
    }
    for (let i = 0; i < 16; i += 2) { x.fillStyle = 'rgba(120,70,40,.13)'; x.beginPath(); x.moveTo(c0, c0); x.arc(c0, c0, 8.5 * k, i / 16 * PI * 2, (i + 1) / 16 * PI * 2); x.fill(); }
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.5; for (let i = 0; i < 16; i++) x.drawImage(T.plaster.image, (i % 4) * 512, (i >> 2) * 512, 512, 512);
  }));
  plazaTex.wrapS = plazaTex.wrapT = THREE.ClampToEdgeWrapping; plazaTex.anisotropy = 16;
  const plazaM = C.wet(mat(0xffffff, { map: plazaTex, roughness: 0.82 }), 0.82);
  const plaza = mesh(new THREE.CylinderGeometry(15.5, 15.5, 0.2, 96), [mat(0xcfc6b8, { roughness: 0.9 }), plazaM, plazaM], city, 0, -0.085, 0); plaza.castShadow = false; // GAME: a touch above the pavement slab so the two don't flicker

  // ---------- fountain ----------
  const F = new THREE.Group(); city.add(F); S.fountain = F;
  const stone = mat(0xece4d6, { map: rep(T.plaster, 5, 2), bumpMap: rep(T.rockBump, 6, 2), bumpScale: 0.6, roughness: 0.8 });
  const gold = pmat(0xffc63a, { metalness: 1, roughness: 0.24 });
  const tent = pmat(0x18b7a6, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.25, map: rep(T.shingle, 2, 12), bumpMap: rep(T.shingleBump, 2, 12), bumpScale: 1.5 });
  mesh(lathe([[3.5, 0], [4.0, 0], [4.02, 0.14], [3.86, 0.22], [3.82, 0.66], [4.0, 0.78], [4.02, 0.94], [3.62, 0.94], [3.56, 0.7], [3.56, 0.1]], 96), stone, F);
  const band = mesh(new THREE.CylinderGeometry(3.845, 3.845, 0.36, 96, 1, true), mat(0xffffff, { map: rep(T.mosaic, 8, 1), roughness: 0.35 }), F, 0, 0.44, 0); band.castShadow = false;
  S.fWater = [];
  const pool = (r, y) => { const m = waterMat({ worldUv: true, uvScale: [0.32, 0.32], flow: [0.03, 0.05], bump: 0.6, deep: 0x0d7fc4, shallow: 0x4fd8f0, glow: 0x39c8ff }); const w = new THREE.Mesh(new THREE.CircleGeometry(r, 64), m); w.rotation.x = -PI / 2; w.position.y = y; F.add(w); S.fWater.push(m); return w; };
  pool(3.6, 0.76);
  // tentacles lift the second bowl out of the water
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * PI * 2, c = Math.cos, s = Math.sin, pt = (r, y, da) => [c(a + da) * r, y, s(a + da) * r];
    mesh(taperTube([pt(1.75, 0.3, 0), pt(1.85, 1.2, 0.25), pt(1.3, 2.0, 0.7), pt(0.75, 2.55, 1.2), pt(1.2, 2.75, 1.7)], 0.33, 0.12, 26, 10), tent, F);
    mesh(taperTube([pt(2.6, 0.3, 0.6), pt(2.85, 1.15, 0.72), pt(2.75, 1.75, 0.95), pt(2.45, 1.9, 1.15), pt(2.35, 1.6, 1.22)], 0.2, 0.05, 20, 8), tent, F);
  }
  mesh(lathe([[1.0, 0.3], [0.8, 0.9], [0.52, 1.5], [0.44, 2.1], [0.7, 2.5]], 32), stone, F);
  const bowl = (r, y, parent = F) => {
    mesh(lathe([[0.3, y - 0.45], [r * 0.55, y - 0.36], [r * 0.93, y - 0.08], [r, y + 0.12], [r * 0.955, y + 0.14], [r * 0.9, y + 0.02], [0.2, y - 0.12]], 64), stone, parent);
    const n = Math.round(r * 11);
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2; const t = mesh(G.cone, gold, parent, Math.cos(a) * r * 0.985, y - 0.02, Math.sin(a) * r * 0.985); t.scale.set(0.07, 0.3, 0.07); t.rotation.x = PI; }
    pool(r * 0.93, y + 0.07);
  };
  bowl(2.15, 2.86);
  mesh(lathe([[0.36, 2.8], [0.27, 3.5], [0.3, 3.9], [0.55, 4.2]], 24), stone, F);
  bowl(1.2, 4.42);
  mesh(lathe([[0.3, 4.4], [0.2, 4.75], [0.34, 4.95]], 20), stone, F);
  // falling curtains
  S.fFalls = [];
  const curtain = (r0, r1, y0, y1, repx) => { const m = fallMat({ color: 0x9fe2ff, rep: [repx, 1.4], speed: 1.5, alpha: 0.85, edge: 0.0005 }); const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, y0 - y1, 64, 6, true), m); c.position.y = (y0 + y1) / 2; c.renderOrder = 3; F.add(c); S.fFalls.push(m); };
  curtain(2.16, 2.32, 2.98, 0.76, 14); curtain(1.21, 1.3, 4.54, 2.93, 8);
  // golden monster on top, blowing the plume
  { const g = new THREE.Group(); g.position.y = 4.95; F.add(g);
    const b = mesh(G.sph, gold, g, 0, 0.5, 0); b.scale.set(0.46, 0.55, 0.44);
    for (const s of [-1, 1]) { mesh(taperTube([[0.2 * s, 0.9, 0], [0.42 * s, 1.15, 0], [0.5 * s, 1.5, 0], [0.38 * s, 1.75, 0]], 0.12, 0.02, 10, 8), gold, g); mesh(taperTube([[0.36 * s, 0.55, 0], [0.7 * s, 0.75, 0.1], [0.78 * s, 1.15, 0.15]], 0.09, 0.06, 8, 8), gold, g); const f = mesh(G.sph, gold, g, 0.2 * s, 0.07, 0.12); f.scale.set(0.17, 0.1, 0.24); }
    const e = mesh(G.sph, mat(0xfffbef, { roughness: 0.2 }), g, 0, 0.66, 0.34); e.scale.setScalar(0.2); const p = mesh(G.sph, mat(0x1b1b2f, { roughness: 0.2 }), g, 0, 0.66, 0.5); p.scale.setScalar(0.09);
    const horn = mesh(new THREE.CylinderGeometry(0.2, 0.07, 0.5, 14, 1, true), gold, g, 0, 1.22, 0); horn.material.side = THREE.DoubleSide; }
  // six stone babies on the rim spit arcs into the pool
  S.fSpouts = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * PI * 2 + 0.3, g = new THREE.Group(); g.position.set(Math.cos(a) * 3.82, 0.94, Math.sin(a) * 3.82); g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); F.add(g);
    const b = mesh(G.sph, stone, g, 0, 0.3, 0); b.scale.set(0.3, 0.32, 0.3);
    for (const s of [-1, 1]) { const ear = mesh(G.cone, stone, g, 0.17 * s, 0.62, 0); ear.scale.set(0.09, 0.26, 0.09); ear.rotation.z = -0.3 * s; const ey = mesh(G.sph, gold, g, 0.11 * s, 0.4, 0.25); ey.scale.setScalar(0.06); }
    const mo = mesh(G.cyl, mat(0x333344), g, 0, 0.25, 0.27); mo.scale.set(0.08, 0.06, 0.08); mo.rotation.x = PI / 2;
    S.fSpouts.push([[Math.cos(a) * 3.55, 1.2, Math.sin(a) * 3.55], [Math.cos(a) * 2.75, 0.76, Math.sin(a) * 2.75]]);
  }
  S.dropMat = mat(0xe4f7ff, { roughness: 0.1, emissive: 0x6fcfff, emissiveIntensity: 0.3 });
  S.fDrops = instanced(G.sphLo, S.dropMat, 150 + 6 * 34 + 40, F);
  S.fFoamMat = new THREE.MeshBasicMaterial({ map: T.soft, transparent: true, opacity: 0.55, depthWrite: false });
  S.fFoam = instanced(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), S.fFoamMat, 6 + 14 + 8, F); S.fFoam.renderOrder = 4;
  S.fLight = new THREE.PointLight(0x58d0ff, 0, 26, 1.6); S.fLight.position.set(0, 2.2, 3.2); F.add(S.fLight);
  S.updateFountain = (wt, n) => {
    const D = S.fDrops; let k = 0;
    for (let i = 0; i < 150; i++) {                                   // plume
      const u = (wt * 0.72 + i * 0.6180339) % 1, tau = u * 1.42, a = i * 2.399, vr = 0.12 + ((i * 7) % 10) * 0.06;
      D.setAt(k++, Math.cos(a) * vr * tau, 6.2 + 6.1 * tau - 4.9 * tau * tau, Math.sin(a) * vr * tau, 0.05 + 0.06 * u);
    }
    S.fSpouts.forEach(([p0, p1], j) => { for (let i = 0; i < 34; i++) {
      const u = (wt * 1.1 + i / 34 + j * 0.37) % 1, w = Math.sin(i * 12.9898 + j) * 0.035;
      D.setAt(k++, lerp(p0[0], p1[0], u) + w, lerp(p0[1], p1[1], u) + 3.6 * u * (1 - u) + w, lerp(p0[2], p1[2], u) + w, 0.04 + 0.025 * u);
    } });
    for (let i = 0; i < 40; i++) {                                    // drips flung from the curtain foot
      const u = (wt * 1.3 + i * 0.754) % 1, a = i * 2.399 + Math.floor(wt * 1.3 + i * 0.754) * 1.7, r = 2.3 + 0.5 * u;
      D.setAt(k++, Math.cos(a) * r, 0.8 + 1.5 * u - 2.6 * u * u, Math.sin(a) * r, 0.035 * (1 - u));
    }
    D.done();
    const Fo = S.fFoam; let q = 0;
    S.fSpouts.forEach(([p0, p1], j) => { const u = (wt * 1.4 + j * 0.3) % 1; Fo.setAt(q++, p1[0], 0.79, p1[2], 0.5 + 0.7 * u); });
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + wt * 0.2, u = (wt * 1.1 + i * 0.37) % 1; Fo.setAt(q++, Math.cos(a) * 2.34, 0.8, Math.sin(a) * 2.34, 0.8 + 0.6 * u); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 - wt * 0.25, u = (wt * 1.2 + i * 0.41) % 1; Fo.setAt(q++, Math.cos(a) * 1.3, 2.96, Math.sin(a) * 1.3, 0.5 + 0.4 * u); }
    Fo.done();
    for (const m of S.fWater) m.uniforms.uGlowAmt.value = n * 0.75;
    S.dropMat.emissiveIntensity = 0.3 + n * 1.4; S.fLight.intensity = n * 55;
  };

  // ---------- lamps, palms, benches ----------
  const lamps = [], pools = [], palmsA = [], palmsB = [];
  const lamp = (x, z, ry) => { if (inDriveway(x, z)) return; lamps.push({ x, z, ry }); pools.push({ x: x + Math.cos(ry) * 1.7, y: 0.04, z: z - Math.sin(ry) * 1.7, s: 11 }); };
  const palm = (x, z) => { const l = R() < 0.3 ? palmsB : palmsA, p = { x, z, ry: R() * 6.28, s: rr(0.85, 1.25), rz: rr(-0.06, 0.06) }; if (!inDriveway(x, z) && !isClear(x, z) && !(Math.abs(x + 6.5) < 1 && Math.abs(z - 65) < 2) && !(x > 3 && x < 8 && Math.abs(z + 110) < 6)) l.push(p); }; // (none in front of the doors of the book store and HERO HQ)
  const clear = (x, z) => riverDist(x, z) > 13 && Math.hypot(x, z) > 27 && !(Math.abs(x) < 42 && z > 90 && z < 130);
  for (let k = -5; k <= 5; k++) for (let s = -212; s <= 212; s += 22) {
    const side = (Math.round(s / 22) & 1) ? 1 : -1, off = (k === 0 ? 5 : 4) + 1.1;
    if (Math.abs(s % 44) < 8) continue;                                  // not inside junctions
    for (const vert of [0, 1]) {
      if (vert && k === 0 && s > 20) continue;                           // the boulevard has its own
      const x = vert ? k * 44 + side * off : s, z = vert ? s : k * 44 + side * off;
      if (clear(x, z)) lamp(x, z, vert ? (side > 0 ? PI : 0) : (side > 0 ? PI / 2 : -PI / 2));
      if (k === 0) { const x2 = vert ? -side * off : s + 11, z2 = vert ? s + 11 : -side * off; if (clear(x2, z2)) { palm(x2, z2); palm(vert ? side * off : s + 11, vert ? s + 11 : side * off); } }
    }
  }
  for (let z = 49.8; z <= 88; z += 7.6) { const i = Math.round((z - 27) / 7.6); if (Math.abs(z - 44) < 6) continue; for (const s of [-1, 1]) (i % 2 ? palm(s * 6.5, z) : lamp(s * 6.6, z, s > 0 ? PI : 0)); }
  for (let i = 0; i < 12; i++) {                                         // plaza rim, north side only so the cameras stay clear
    const a = PI + (i + 0.5) / 12 * PI, x = Math.cos(a) * 14.2, z = Math.sin(a) * 14.2;
    if (Math.hypot(x + 13, z + 6) < 7 || Math.hypot(x - 9, z + 9) < 5) continue;
    lamp(x, z, Math.atan2(-z, x) + PI);
  }
  for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2 + 0.11, r = 24.6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 7.5 || Math.abs(z) < 7.5 || (z > 6 && Math.abs(x) < 19)) continue; palm(x, z); }
  for (const [x, z] of [[-30, 96], [-18, 97], [18, 97], [30, 96], [-36, 110], [36, 110], [-24, 124], [31, 126], [-13.5, 104], [13.5, 104], [-15, 118], [15, 118]]) palm(x, z);
  scatter(city, lampParts(S), lamps); S.lampSpots = lamps; // GAME: dressed up for the holidays
  S.palmSpots = [...palmsA, ...palmsB]; // GAME: they get fairy lights at night
  const pp = palmParts(); scatter(city, pp(0x2bb673), palmsA); scatter(city, pp(0xe2569b), palmsB);
  S.lampPoolMat = new THREE.MeshBasicMaterial({ map: T.soft, color: 0xffb860, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  S.lampPools = scatter(city, [[new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), S.lampPoolMat, false]], pools)[0]; S.lampPools.renderOrder = 2;
  // benches and planters on the north rim
  const woodM = mat(0xb9814f, { map: T.wood, roughness: 0.8 }), ironM = mat(0x3a4256, { metalness: 0.6, roughness: 0.5 });
  const benchG = merge([tf(rbox(2.2, 0.1, 0.6, 0.04), 0, 0.5, 0), tf(rbox(2.2, 0.5, 0.08, 0.03), 0, 0.85, -0.3, -0.18)]), legG = merge([tf(G.box, -0.9, 0.25, 0, 0, 0, 0, 0.08, 0.5, 0.55), tf(G.box, 0.9, 0.25, 0, 0, 0, 0, 0.08, 0.5, 0.55)]);
  const benches = []; for (const d of [200, 228, 256, 284, 312, 340]) { const a = d * PI / 180, x = Math.cos(a) * 14.3, z = Math.sin(a) * 14.3; if (Math.hypot(x + 13, z + 6) < 7 || Math.hypot(x - 9, z + 9) < 5) continue; benches.push({ x, z, ry: Math.atan2(-x, -z) }); }
  scatter(city, [[benchG, woodM], [legG, ironM]], benches);

  // ---------- shop stall ----------
  const shop = new THREE.Group(); shop.position.set(-13, 0, -6); city.add(shop); S.shop = shop;
  const wood = mat(0xd09a62, { map: rep(T.wood, 2, 1), roughness: 0.75 }), wood2 = mat(0x9c6436, { map: T.wood, roughness: 0.8 });
  mesh(rbox(6.4, 1.15, 1.5, 0.12), wood, shop, 0, 0.58, 0);
  mesh(rbox(6.8, 0.16, 1.8, 0.06), wood2, shop, 0, 1.2, 0);
  mesh(rbox(5.6, 1.0, 1.3, 0.1), wood2, shop, 0, 0.5, -1.7);                     // the keeper's step
  for (const sx of [-3.1, 3.1]) for (const sz of [-2.4, 0.7]) { const p = mesh(G.cyl, wood2, shop, sx, 2.0, sz); p.scale.set(0.11, 4.0, 0.11); }
  const awT = tex(canvas(256, 64, x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e9dfcb' : '#f2506a'; x.fillRect(i * 32, 0, 32, 64); } }));
  const awM = mat(0xffffff, { map: awT, roughness: 0.85, side: THREE.DoubleSide });
  const aw = mesh(new THREE.PlaneGeometry(7.2, 4.2, 16, 4), awM, shop, 0, 4.05, -0.7); aw.rotation.x = -PI / 2 + 0.3;
  { const p = aw.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 7.2 + 0.5) * PI * 8) * 0.06 - Math.pow(p.getY(i) / 4.2, 2) * 0.5); aw.geometry.computeVertexNormals(); }
  for (let i = 0; i < 8; i++) { const sc = mesh(new THREE.CircleGeometry(0.45, 12, PI, PI), awM, shop, -3.15 + i * 0.9, 3.36, 1.33); sc.scale.y = 0.8; }
  const sign = textPlane('', 3.4, 1.0, { draw: (x, w, h) => { x.fillStyle = '#fff6d8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d4572a'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#d4572a'; x.font = `700 ${h * 0.62}px Fredoka`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MUNCH SHOP', w / 2, h * 0.54); } });
  sign.position.set(0, 4.95, 1.0); shop.add(sign); mesh(rbox(3.7, 1.25, 0.14, 0.1), wood2, shop, 0, 4.95, 0.9);
  for (const s of [-1, 1]) { const l = mesh(G.sph, night(mat(0xffe9a8, { emissive: 0xffb347, emissiveIntensity: 0.25, roughness: 0.4 }), 5), shop, s * 2.6, 3.0, 0.9); l.scale.set(0.24, 0.3, 0.24); const st = mesh(G.cyl, ironM, shop, s * 2.6, 3.4, 0.9); st.scale.set(0.015, 0.6, 0.015); }
  for (const [x, z, c] of [[-4.3, 0.4, 0xff7a59], [4.2, 0.2, 0x7fd8ff], [4.5, -1.2, 0xffd23f]]) { mesh(rbox(1.0, 0.8, 1.0, 0.06), wood2, shop, x, 0.4, z); for (let k = 0; k < 5; k++) { const f = mesh(G.sph, mat(c, { roughness: 0.4 }), shop, x + (k % 3 - 1) * 0.28, 0.92 + (k > 2 ? 0.2 : 0), z + (k % 2 - 0.5) * 0.4); f.scale.setScalar(0.2); } }
  const donut = new THREE.Group(); donut.position.set(-1.9, 1.62, 0.15); shop.add(donut);
  const dn = mesh(new THREE.TorusGeometry(0.26, 0.15, 12, 24), pmat(0xff8fc7, { roughness: 0.35, clearcoat: 0.6 }), donut); dn.rotation.x = PI / 2 - 0.5;
  const soap = mesh(rbox(0.62, 0.3, 0.42, 0.1), pmat(0x9fe0ff, { roughness: 0.2, clearcoat: 0.8 }), shop, 0, 1.44, 0.15);
  const ball = mesh(G.sph, pmat(0xff5d73, { roughness: 0.3, clearcoat: 0.5 }), shop, 1.9, 1.63, 0.15); ball.scale.setScalar(0.34);
  const bd = mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), mat(0xffe14d), shop, 1.9, 1.63, 0.15); bd.rotation.x = PI / 2;
  S.goods = [donut, soap, ball];

  // ---------- big screen ----------
  const tv = new THREE.Group(); tv.position.set(9, 0, -9); tv.rotation.y = -0.45; city.add(tv); S.tv = tv;
  const tvM = pmat(0x3b3f86, { roughness: 0.35, clearcoat: 0.6 });
  for (const s of [-1, 1]) { mesh(taperTube([[s * 1.5, 0, 0.2], [s * 1.2, 0.8, 0], [s * 0.7, 1.6, 0], [s * 0.6, 2.3, 0]], 0.3, 0.2, 12, 10), tvM, tv); const ft = mesh(G.sph, tvM, tv, s * 1.6, 0.14, 0.45); ft.scale.set(0.42, 0.2, 0.6); }
  mesh(rbox(5.1, 3.3, 0.6, 0.3), tvM, tv, 0, 3.7, 0);
  for (const s of [-1, 1]) mesh(taperTube([[s * 1.9, 5.2, 0], [s * 2.3, 5.9, 0], [s * 2.2, 6.7, 0], [s * 1.7, 7.2, 0]], 0.3, 0.04, 12, 10), pmat(0xfff1d0, { roughness: 0.4 }), tv);
  for (let i = 0; i < 9; i++) { const t = mesh(G.cone, pmat(0xfffbef, { roughness: 0.3 }), tv, -2.0 + i * 0.5, 2.0, 0.28); t.scale.set(0.16, 0.36, 0.16); t.rotation.x = PI; }
  const idle = textPlane('', 4.3, 2.5, { basic: true, draw: (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fd0ff'); g.addColorStop(1, '#b7f0c0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '700 78px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MONSTER TV', w / 2, h * 0.42);
    x.font = '600 40px Fredoka'; x.fillStyle = '#23305a'; x.fillText('Sunny, with a chance of pie', w / 2, h * 0.72); } });
  idle.position.set(0, 3.7, 0.32); tv.add(idle); S.tvIdle = idle;
  const news = textPlane('', 4.3, 2.5, { basic: true, draw: (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b2f7a'); g.addColorStop(1, '#5b3fa8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#8f96ea'; x.beginPath(); x.moveTo(w * 0.52, h * 0.78); x.lineTo(w * 0.74, h * 0.2); x.lineTo(w * 0.98, h * 0.78); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * 0.69, h * 0.335); x.lineTo(w * 0.74, h * 0.2); x.lineTo(w * 0.795, h * 0.335); x.fill();
    x.fillStyle = '#ffb347'; x.beginPath(); x.arc(w * 0.75, h * 0.7, h * 0.09, PI, 0); x.fill();
    x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(w * 0.24, h * 0.56, h * 0.26, h * 0.3, 0, 0, PI * 2); x.fill();
    x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * 0.24 + s * h * 0.1, h * 0.46, h * 0.075, 0, PI * 2); x.fill(); }
    x.fillStyle = '#1b1b2f'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * 0.24 + s * h * 0.1, h * 0.47, h * 0.035, 0, PI * 2); x.fill(); }
    x.beginPath(); x.ellipse(w * 0.24, h * 0.64, h * 0.07, h * 0.05, 0, 0, PI * 2); x.fill();
    x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, w, h * 0.17);
    x.fillStyle = '#fff'; x.font = '700 44px Fredoka'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('MONSTER NEWS  \u2022  LIVE', w * 0.04, h * 0.09);
    x.fillStyle = '#ffe14d'; x.fillRect(0, h * 0.8, w, h * 0.2);
    x.fillStyle = '#23305a'; x.font = '700 42px Fredoka'; x.textAlign = 'center'; x.fillText('BABY MONSTERS TAKEN!', w / 2, h * 0.905); } });
  news.position.set(0, 3.7, 0.33); tv.add(news); S.tvNews = news;
  S.tvRing = mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 40), glow(0xffe14d, { transparent: true }), tv, 0, 0.2, 0.6); S.tvRing.rotation.x = PI / 2; S.tvRing.castShadow = false;

  // ---------- park and starter stage ----------
  const grassM = mat(0xffffff, { map: rep(T.grass, 0.12, 0.12), bumpMap: rep(T.grassBump, 0.4, 0.4), bumpScale: 0.6, roughness: 1 }); grassM.userData.plant = 1;
  C.slab(C.rect(-40, 92, -5.01, 128), grassM); C.slab(C.rect(5.01, 92, 40, 128), grassM);
  for (const s of [-1, 1]) for (const [a, b, c, d] of [[5, 92, 40, 93], [5, 127, 40, 128], [39, 92, 40, 128]]) { const k = mesh(new THREE.BoxGeometry(c - a, 0.14, d - b), C.paveM, city, s * (a + c) / 2, 0.07, (b + d) / 2); k.castShadow = false; }
  const st = new THREE.Group(); st.position.set(0, 0, 110); city.add(st); S.stage = st;
  const cob = mesh(new THREE.CircleGeometry(12.5, 64), C.wet(mat(0xffffff, { map: rep(T.cobble, 6, 6), bumpMap: rep(T.cobbleBump, 6, 6), bumpScale: 1, roughness: 0.85 }), 0.85), st, 0, 0.02, 0); cob.rotation.x = -PI / 2; cob.castShadow = false;
  mesh(lathe([[0, 0.5], [8.2, 0.5], [8.5, 0.42], [8.55, 0.1], [8.8, 0]], 96), mat(0xfff3d1, { map: rep(T.plaster, 8, 2), roughness: 0.8 }), st);
  const sb = mesh(new THREE.CylinderGeometry(8.56, 8.56, 0.26, 96, 1, true), mat(0xffffff, { map: rep(T.mosaic, 16, 1), roughness: 0.4 }), st, 0, 0.26, 0); sb.castShadow = false;
  S.pedestals = [];
  [[-3.7, 0x45cfc2], [0, 0xffa94a], [3.7, 0xff8fc0]].forEach(([x, c]) => {
    const p = mesh(lathe([[0, 0.9], [1.3, 0.9], [1.46, 0.8], [1.45, 0.62], [1.2, 0.5], [1.15, 0.2], [1.5, 0.05], [1.55, 0]], 48), pmat(c, { roughness: 0.4, clearcoat: 0.5 }), st, x, 0.5, 0); S.pedestals.push(p);
    const tr = mesh(new THREE.TorusGeometry(1.4, 0.07, 8, 48), gold, st, x, 1.38, 0); tr.rotation.x = PI / 2;
  });
  S.pickRing = mesh(new THREE.TorusGeometry(1.62, 0.13, 10, 48), glow(new THREE.Color(0xffe14d).multiplyScalar(1.8)), st, 0, 1.42, 0); S.pickRing.rotation.x = PI / 2; S.pickRing.castShadow = false;
  const balloonC = [0xff5d73, 0x4d9bff, 0xffd23f, 0x7a5cff, 0x2ec4b6];
  S.balloons = [];
  [[-7.4, -3], [7.4, -3], [-10.5, 2], [10.5, 2]].forEach(([x, z], k) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); st.add(g); S.balloons.push(g);
    const post = mesh(G.cyl, gold, g, 0, 0.6, 0); post.scale.set(0.06, 1.2, 0.06);
    for (let i = 0; i < 4; i++) { const bx = (i - 1.5) * 0.75, by = 4.4 + ((i + k) % 3) * 0.7; const b = mesh(G.sph, pmat(balloonC[(i + k) % 5], { roughness: 0.15, clearcoat: 1, transmission: 0 }), g, bx, by, (i % 2) * 0.3); b.scale.set(0.6, 0.72, 0.6); const s = mesh(G.cyl, mat(0xffffff), g, bx / 2, by / 2 + 0.3, (i % 2) * 0.15); s.scale.set(0.012, by - 0.9, 0.012); s.rotation.z = -bx / (by - 1.2); s.castShadow = false; }
  });
  // bunting between tall poles at the back corners of the stage
  const flagG = new THREE.BufferGeometry(); { const v = [], cl = [], cc = new THREE.Color(); const pts = [[-13, 7.5, -7], [13, 7.5, -7]];
    for (let i = 0; i < 26; i++) { const u0 = i / 26, u1 = (i + 0.8) / 26, f = u => [lerp(-13, 13, u), 7.5 - 2.6 * Math.sin(u * PI), -7]; const a = f(u0), b = f(u1), m = f((u0 + u1) / 2); v.push(...a, ...b, m[0], m[1] - 0.95, m[2]); cc.set(balloonC[i % 5]); for (let q = 0; q < 3; q++) cl.push(cc.r, cc.g, cc.b); }
    flagG.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); flagG.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); flagG.computeVertexNormals(); }
  const fl = mesh(flagG, mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), st);
  for (const s of [-1, 1]) { const p = mesh(G.cyl, gold, st, s * 13, 3.9, -7); p.scale.set(0.09, 7.8, 0.09); const b = mesh(G.sph, gold, st, s * 13, 7.9, -7); b.scale.setScalar(0.25); }
  // monster trees and flowers in the park
  const leafC = [0x35b56b, 0x2aa59a, 0x6ad06f, 0xff8fc0, 0xffc24d], trunkM = mat(0x8a5e3c, { map: rep(T.wood, 1, 2), roughness: 0.9 });
  const blob = new THREE.IcosahedronGeometry(1, 2); { const p = blob.attributes.position, Rn = rng(8); const seen = new Map(); for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 1 + (Rn() - 0.5) * 0.22); const s = seen.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } blob.computeVertexNormals(); }
  const treeGeo = merge([tf(blob, 0, 4.0, 0, 0, 0, 0, 2.0, 1.7, 2.0), tf(blob, 1.2, 3.1, 0.5, 0, 1, 0, 1.3), tf(blob, -1.1, 3.3, -0.4, 0, 2, 0, 1.4), tf(blob, 0.2, 5.2, -0.3, 0, 3, 0, 1.2)]);
  const trunkGeo = taperTube([[0, 0, 0], [0.1, 1.4, 0], [-0.05, 2.8, 0.05], [0, 3.6, 0]], 0.38, 0.2, 8, 8);
  // many kinds of tree: round, cone, lollipop, umbrella, weeping and tall thin, in greens and now and then a bright monster colour
  const cone = new THREE.ConeGeometry(1, 1.6, 10, 1);
  const shapes = [
    { leaf: treeGeo, trunk: trunkGeo },
    { leaf: merge([tf(cone, 0, 2.6, 0, 0, 0, 0, 2.1, 1.7, 2.1), tf(cone, 0, 3.8, 0, 0, 0.5, 0, 1.65, 1.5, 1.65), tf(cone, 0, 4.9, 0, 0, 1, 0, 1.15, 1.4, 1.15)]), trunk: taperTube([[0, 0, 0], [0, 1.2, 0], [0, 2.4, 0]], 0.3, 0.18, 8, 4) },
    { leaf: merge([tf(blob, 0, 5.6, 0, 0, 0, 0, 1.6)]), trunk: taperTube([[0, 0, 0], [0.05, 2, 0], [-0.05, 4, 0.05], [0, 5, 0]], 0.22, 0.14, 8, 8) },
    { leaf: merge([tf(blob, 0, 4.4, 0, 0, 0, 0, 3.0, 0.75, 3.0), tf(blob, 1.6, 4.1, 0.8, 0, 1, 0, 1.6, 0.6, 1.6), tf(blob, -1.5, 4.2, -0.9, 0, 2, 0, 1.7, 0.6, 1.7)]), trunk: taperTube([[0, 0, 0], [0.3, 1.5, 0], [-0.2, 3, 0.1], [0, 4.1, 0]], 0.34, 0.2, 8, 8) },
    { leaf: merge([tf(blob, 0, 4.4, 0, 0, 0, 0, 2.2, 1.5, 2.2), ...[0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6].map(a => tf(new THREE.CylinderGeometry(0.28, 0.08, 3, 5), Math.cos(a) * 1.9, 2.9, Math.sin(a) * 1.9, Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15))]), trunk: trunkGeo },
    { leaf: merge([tf(blob, 0, 5.2, 0, 0, 0, 0, 1.15, 3.0, 1.15)]), trunk: taperTube([[0, 0, 0], [0, 1.5, 0], [0, 3, 0]], 0.26, 0.16, 8, 4) },
  ];
  const greens = [0x35b56b, 0x2aa59a, 0x6ad06f, 0x4f9e3a, 0x8bcf4a, 0x2f8f55], brights = [0xff8fc0, 0xffc24d, 0xff7a3d, 0xb07cff, 0xe94b5a, 0x5ce1e6];
  const allC = [...greens, ...brights], leafMats = allC.map(c => { const m = mat(c, { roughness: 0.85, map: rep(T.fine, 3, 3) }); m.userData.plant = 2; return m; }); // GAME: leaves change with the seasons (groundFx.ts)
  const trees = new Map();
  S.tree = (x, z, s, y = 0) => {
    const shape = (R() * shapes.length) | 0, col = R() < 0.8 || shape === 1 || shape === 5 ? (R() * greens.length) | 0 : greens.length + ((R() * brights.length) | 0), key = shape * 100 + col;
    if (!trees.has(key)) trees.set(key, []);
    const t = { x, y, z, s: s * (0.85 + R() * 0.3), sy: 0.8 + R() * 0.45, ry: R() * 6.28 }; if (!isClear(x, z)) trees.get(key).push(t);
  };
  for (const [x, z] of [[-33, 101], [-25, 112], [-34, 121], [-17, 125], [35, 101], [38.5, 112], [34, 121], [17, 125], [-21, 99], [21, 99]]) S.tree(x, z, rr(1, 1.5));
  S.treeSpots = trees;
  // GAME: all trunks of one shape are one draw call, whatever colour the leaves on top have
  S.finishTrees = () => { trees.forEach((list, key) => scatter(scene, [[shapes[Math.floor(key / 100)].leaf, leafMats[key % 100]]], list)); shapes.forEach((sh, i) => { const all = [...trees].filter(([key]) => Math.floor(key / 100) === i).flatMap(([, list]) => list); if (all.length) scatter(scene, [[sh.trunk, trunkM]], all); }); };
  const fc = [0xff6b9d, 0xfff06a, 0xffffff, 0xc59bff, 0xff9a4d, 0x7fd8ff];
  const flowers = instanced(G.sphLo, mat(0xffffff, { roughness: 0.7 }), 700, city);
  for (let i = 0; i < 700; i++) { const s = R() < 0.5 ? -1 : 1, x0 = s * rr(6, 39), z = rr(93.5, 127), x = isClear(x0, z) ? -x0 : x0; flowers.setAt(i, x, 0.12, z, rr(0.07, 0.13), fc[(R() * 6) | 0]); }
  flowers.done();
  // bunting across the streets near the centre
  { const bv = [], bcl = [], cc = new THREE.Color(), BC = [0xff5d73, 0xffd23f, 0x2ec4b6, 0x7a5cff, 0x4d9bff, 0xff9f1c]; let q = 0;
    const string = (ax, az, bx, bz, y) => { const n = 15; q++; for (let i = 0; i < n; i++) { const f = u => [lerp(ax, bx, u), y - 1.5 * Math.sin(u * PI), lerp(az, bz, u)], a = f(i / n), b = f((i + 0.72) / n), m = f((i + 0.36) / n); bv.push(...a, ...b, m[0], m[1] - 0.85, m[2]); cc.set(BC[(i + q) % 6]); for (let k = 0; k < 3; k++) bcl.push(cc.r, cc.g, cc.b); } };
    for (let x = -196; x <= -34; x += 13.5) if (Math.abs(((x + 220) % 44) - 22) < 15) string(x, -8.4, x, 8.4, 9.5);
    for (let z = -196; z <= -34; z += 13.5) if (Math.abs(((z + 220) % 44) - 22) < 15) string(-8.4, z, 8.4, z, 9.5);
    for (let z = 51; z <= 82; z += 7.7) string(-8.3, z, 8.3, z, 8.6);
    for (const x of [34, 37.5]) string(x, -8.4, x, 8.4, 9.5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(bcl, 3)); g.computeVertexNormals();
    const m = mesh(g, mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), city); S.bunting = g; } // GAME: its flags take the colours of the month
  // hydrants, bins and planters along the main avenues
  { const hyd = [], bins = [], plant = [];
    const ok = (x, z) => riverDist(x, z) > 13 && Math.hypot(x, z) > 27;
    for (let s = -203.5; s <= 204; s += 22) { if (Math.abs(((s + 220) % 44) - 22) > 16) continue; for (const side of [-1, 1]) { const o = side * 6.0, k = Math.round((s + 203.5) / 22) + (side > 0 ? 1 : 0);
      for (const [x, z] of [[s, o], [o, -Math.abs(s)]]) { if (!ok(x, z) || (x === o && s > 0)) continue; const ry = R() * 6.28; if (!inDriveway(x, z)) (k % 3 === 0 ? hyd : k % 3 === 1 ? bins : plant).push({ x, z, ry }); } } }
    for (const d of [214, 242, 270, 298, 326]) { const a = d * PI / 180; plant.push({ x: Math.cos(a) * 14.6, z: Math.sin(a) * 14.6, ry: a }); }
    const hydG = merge([tf(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 12), 0, 0.31, 0), tf(G.sphLo, 0, 0.66, 0, 0, 0, 0, 0.18), tf(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), 0, 0.42, 0, 0, 0, PI / 2), tf(G.sphLo, 0, 0.86, 0, 0, 0, 0, 0.06)]);
    const binG = merge([tf(new THREE.CylinderGeometry(0.34, 0.28, 0.95, 14), 0, 0.48, 0), tf(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 14), 0, 0.98, 0)]);
    const potG = merge([tf(new THREE.CylinderGeometry(0.62, 0.45, 0.7, 14), 0, 0.35, 0)]), bushG = merge([tf(blob, 0, 1.05, 0, 0, 0, 0, 0.62), tf(blob, 0.3, 0.9, 0.15, 0, 1, 0, 0.42), tf(blob, -0.28, 0.92, -0.1, 0, 2, 0, 0.45)]);
    const budG = merge([0, 1, 2, 3, 4, 5].map(i => tf(G.sphLo, Math.cos(i * 1.05) * 0.5, 1.15 + (i % 2) * 0.3, Math.sin(i * 1.05) * 0.5, 0, 0, 0, 0.1)));
    const bushM = mat(0x3fb56a, { roughness: 0.85 }); bushM.userData.plant = 2; S.hydrants = hyd; // GAME: they spray in summer
    scatter(city, [[hydG, pmat(0xff4d5e, { roughness: 0.35, clearcoat: 0.6 })]], hyd);
    scatter(city, [[binG, mat(0x2f8f86, { roughness: 0.6, metalness: 0.3 })]], bins);
    scatter(city, [[potG, mat(0xd98a5a, { roughness: 0.9 })], [bushG, bushM], [budG, mat(0xff7ab8, { roughness: 0.6 })]], plant); }
  return { palm, lamp };
}
