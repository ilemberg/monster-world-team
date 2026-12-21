import * as THREE from 'three';
import { rng, mat, glow, mesh, G, rbox, lerp, pmat, taperTube } from './core.js';
import { T } from './tex.js';
import { arcPts, makePath, roadY, RIVER } from './geo.js';

const PI = Math.PI;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), SC = new THREE.Vector3();
const setI = (im, i, x, y, z, ry, rx, rz, s, sx = 1) => { E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(P.set(x, y, z), Q, SC.set(s * sx, s, s)); im.setMatrixAt(i, M4); };
const smooth = (pts, n) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal').getSpacedPoints(n).map(v => [v.x, v.z]);

export function buildLife(scene, S, R, C) {
  const rr = (a, b) => lerp(a, b, R()), L = {};
  // ---------- monster cars ----------
  const tyre = mat(0x1d1f26, { roughness: 0.85 }), hub = mat(0xd8dde8, { metalness: 0.7, roughness: 0.3 }), glassM = pmat(0x243044, { roughness: 0.22, metalness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }), toothM = pmat(0xfffbef, { roughness: 0.3 });
  const head = mat(0xfffbe8, { roughness: 0.2, emissive: 0xfff0c0, emissiveIntensity: 0 }), tailM = mat(0xff3344, { roughness: 0.3, emissive: 0xff2233, emissiveIntensity: 0.2 });
  S.nightMats.push([head, 6], [tailM, 4]);
  const pupil = mat(0x1b1b2f, { roughness: 0.2 });
  const wheelG = new THREE.CylinderGeometry(0.4, 0.4, 0.32, 18).rotateZ(PI / 2), hubG = new THREE.CylinderGeometry(0.22, 0.22, 0.34, 12).rotateZ(PI / 2);
  const bodyG = rbox(1.95, 0.72, 4.3, 0.34), cabG = rbox(1.72, 0.72, 2.2, 0.34), vanG = rbox(1.9, 1.3, 3.0, 0.3);
  const CARC = [0xff5d73, 0x2ec4b6, 0xffc233, 0x7a5cff, 0x3d8bff, 0xff8a1f, 0xf4f1ea, 0x58c86a];
  function makeCar(i) {
    const g = new THREE.Group(), c = CARC[i % CARC.length], paint = pmat(c, { roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3, metalness: 0.2 }), van = i % 4 === 3;
    mesh(bodyG, paint, g, 0, 0.78, 0);
    if (van) mesh(vanG, paint, g, 0, 1.55, -0.55); else mesh(cabG, glassM, g, 0, 1.38, -0.3);
    if (van) { const w = mesh(rbox(1.7, 0.6, 0.1, 0.04), glassM, g, 0, 1.75, 0.94); } else { const rf = mesh(rbox(1.6, 0.1, 1.6, 0.04), paint, g, 0, 1.74, -0.3); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mesh(wheelG, tyre, g, sx * 0.93, 0.4, sz * 1.38); mesh(hubG, hub, g, sx * 0.95, 0.4, sz * 1.38); }
    for (const s of [-1, 1]) {
      const e = mesh(G.sph, head, g, s * 0.58, 1.02, 2.02); e.scale.set(0.3, 0.3, 0.2); const p = mesh(G.sph, pupil, g, s * 0.58, 1.02, 2.2); p.scale.set(0.13, 0.15, 0.05);
      const lid = mesh(new THREE.SphereGeometry(0.32, 12, 6, 0, PI * 2, 0, PI / 2.6), paint, g, s * 0.58, 1.04, 2.0); lid.scale.z = 0.75;
      const tl = mesh(G.box, tailM, g, s * 0.62, 0.92, -2.14); tl.scale.set(0.42, 0.16, 0.06);
    }
    for (let k = 0; k < 6; k++) { const t = mesh(G.cone, toothM, g, (k - 2.5) * 0.24, 0.6, 2.14); t.scale.set(0.09, 0.2, 0.06); t.rotation.x = k % 2 ? PI : 0; }
    const acc = i % 3;
    if (acc === 0) for (const s of [-1, 1]) mesh(taperTube([[s * 0.5, van ? 2.2 : 1.76, -0.2], [s * 0.75, (van ? 2.2 : 1.76) + 0.35, -0.2], [s * 0.7, (van ? 2.2 : 1.76) + 0.7, -0.25]], 0.13, 0.02, 8, 8), toothM, g);
    if (acc === 1) for (let k = 0; k < 5; k++) { const f = mesh(G.cone, paint, g, 0, (van ? 2.36 : 1.92) - Math.abs(k - 2) * 0.03, 0.5 - k * 0.42); f.scale.set(0.09, 0.34, 0.2); }
    if (acc === 2) mesh(taperTube([[0, 0.9, -2.1], [0, 1.1, -2.6], [0, 1.6, -2.8], [0, 1.9, -2.5]], 0.14, 0.03, 10, 8), paint, g);
    scene.add(g); return g;
  }
  const ln = 2.35, turn = (list) => makePath(smooth(list, Math.round(list.length * 3)));
  const line = (x0, z0, x1, z1, step = 12) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)), out = []; for (let i = 0; i <= n; i++) out.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); return out; };
  const routes = [
    turn([...line(-222, ln, -30, ln), [-24, ln + 0.3], ...arcPts(17.4, PI + 0.16, 2 * PI - 0.16, 22), [24, ln + 0.3], ...line(30, ln, 222, ln)]),                  // west to east through the square
    turn([...line(222, -ln, 30, -ln), [25, -ln - 1], ...arcPts(20.7, 2 * PI - 0.2, PI + 0.2, 26), [-25, -ln - 1], ...line(-30, -ln, -222, -ln)]),             // east to west
    turn([...line(-ln, -222, -ln, -30), [-ln - 1, -25], ...arcPts(20.7, 1.5 * PI - 0.2, PI + 0.2, 13), [-25, -ln - 1], ...line(-30, -ln, -222, -ln)]),         // north, then out west
    turn([...line(222, -ln, 30, -ln), [25, -ln - 1], ...arcPts(20.7, 2 * PI - 0.2, 1.5 * PI + 0.2, 13), [ln + 1, -25], ...line(ln, -30, ln, -222)]),           // east, then out north
    makePath(line(-222, -44 + 2, 222, -44 + 2)), makePath(line(222, -44 - 2, -222, -44 - 2)), makePath(line(-222, -88 + 2, 222, -88 + 2)), makePath(line(222, -132 - 2, -222, -132 - 2)),
    makePath(line(-88 - 2, -222, -88 - 2, 222)), makePath(line(-132 + 2, 222, -132 + 2, -222)),
  ];
  const plan = [[0, 0], [0, 95], [0, 210], [0, 330], [1, 30], [1, 150], [1, 260], [1, 380], [2, 60], [2, 240], [3, 110], [3, 300], [4, 20], [4, 180], [4, 330], [5, 90], [5, 260], [6, 40], [6, 250], [7, 130], [8, 60], [8, 280], [9, 150], [9, 370]];
  L.cars = plan.map(([r, s0], i) => ({ g: makeCar(i), path: routes[r], s0, sp: 9.5 + (i % 4) * 1.1 }));
  L.hero = makeCar(4); L.heroS = -1; L.heroAt = s => { const p = routes[0].at(s); return [p[0], roadY(p[0], p[1]), p[1], p[2]]; };
  L.carPose = (i, wt) => { const c = L.cars[i], p = c.path.at(c.s0 + c.sp * wt); return [p[0], roadY(p[0], p[1]), p[1], p[2]]; };
  // parked along the quieter streets
  let pk = 0; L.parked = [];
  for (const x of [-44, 44]) for (let z = -200; z <= 200; z += 14.6) { if (Math.abs(((z + 220) % 44) - 22) > 13 || Math.abs(z) < 30 || R() < 0.35) continue; for (const s of [-1, 1]) { if (R() < 0.4) continue; const g = makeCar(pk++ + 2); g.position.set(x + s * 2.95, roadY(x, z), z); g.rotation.y = s > 0 ? PI : 0; L.parked.push(g); } }
  for (let x = -200; x <= 200; x += 14.6) { if (Math.abs(((x + 220) % 44) - 22) > 13 || Math.abs(x) < 14 || R() < 0.5 || Math.abs(x - 64) < 30) continue; const g = makeCar(pk++ + 5); g.position.set(x, roadY(x, 44), 44 + 2.95); g.rotation.y = PI / 2; L.parked.push(g); }

  // ---------- airship: a flying fish monster ----------
  { const g = new THREE.Group(); scene.add(g); L.blimp = g;
    const skin = pmat(0xff7a59, { roughness: 0.45, clearcoat: 0.4, map: T.shingle });
    const b = mesh(G.sph, skin, g); b.scale.set(7, 7.5, 19);
    for (const s of [-1, 1]) { const e = mesh(G.sph, mat(0xfffbef, { roughness: 0.2 }), g, s * 4.6, 2.2, 12.5); e.scale.setScalar(1.7); const p = mesh(G.sph, mat(0x1b1b2f), g, s * 5.5, 2.3, 13.6); p.scale.setScalar(0.8); const f = mesh(G.cone, skin, g, s * 7.5, 0, -3); f.scale.set(1.2, 7, 4); f.rotation.z = -s * 1.2; }
    const tl = mesh(G.cone, skin, g, 0, 0, -20); tl.scale.set(0.9, 9, 6); tl.rotation.x = -PI / 2; const fin = mesh(G.cone, skin, g, 0, 8, -6); fin.scale.set(0.8, 6, 5);
    const gon = mesh(rbox(3, 2.2, 8, 0.8), mat(0xfff1d0, { roughness: 0.5 }), g, 0, -8.2, 1); const win = mesh(rbox(3.1, 0.8, 6.5, 0.3), mat(0x9fe8ff, { emissive: 0xffd98a, emissiveIntensity: 0, roughness: 0.2 }), g, 0, -8, 1); S.nightMats.push([win.material, 3]);
    for (let k = 0; k < 9; k++) { const t = mesh(G.cone, pmat(0xfffbef), g, (k - 4) * 0.9, -3.2 - Math.abs(k - 4) * 0.1, 17.2 - Math.abs(k - 4) * 0.5); t.scale.set(0.4, 1.3, 0.4); t.rotation.x = PI; } }

  // ---------- birds ----------
  const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.18, 0.72, 0, 0.02, 0.45, 0, -0.2, 0, 0, 0.18, 0.45, 0, -0.2, 0, 0, -0.2], 3)); wingG.computeVertexNormals();
  const birdBody = new THREE.SphereGeometry(1, 10, 8); birdBody.scale(0.13, 0.12, 0.34);
  const NB = 108, bc = new THREE.Color(), BC = [0xff7ad9, 0x7fd8ff, 0xffe14d, 0xffffff, 0xa3e635, 0xff9a4d];
  const bm = mat(0xffffff, { roughness: 0.7, side: THREE.DoubleSide });
  const bBody = new THREE.InstancedMesh(birdBody, bm, NB), bWL = new THREE.InstancedMesh(wingG, bm, NB), bWR = new THREE.InstancedMesh(wingG, bm, NB);
  for (const im of [bBody, bWL, bWR]) { im.frustumCulled = false; im.castShadow = true; scene.add(im); for (let i = 0; i < NB; i++) im.setColorAt(i, bc.set(BC[i % BC.length])); }
  const flocks = [
    { n: 30, c: t => [Math.cos(t * 0.2) * 62, 34 + Math.sin(t * 0.33) * 9, Math.sin(t * 0.2) * 48 - 10] },
    { n: 22, c: t => [-110 + Math.cos(-t * 0.24 + 2) * 55, 70 + Math.sin(t * 0.3) * 14, -110 + Math.sin(-t * 0.24 + 2) * 50] },
    { n: 14, c: t => [Math.cos(t * 0.3 + 1) * 15, 7.5 + Math.sin(t * 0.5) * 2.2, Math.sin(t * 0.3 + 1) * 15 - 8] },
    { n: 16, c: t => [64 + Math.sin(t * 0.21) * 12, 9 + Math.sin(t * 0.4) * 3, Math.cos(t * 0.21) * 120] },
    { n: 14, c: t => [Math.sin(t * 0.25) * 24, 12 + Math.sin(t * 0.45) * 2.5, 96 + Math.cos(t * 0.25) * 16] },
    // GAME: a little flock that keeps near the child, swooping down past them and back up
    { n: 12, near: true, c: t => { const h = L.home || { x: 0, y: 0, z: 0 }, a = t * 0.55, r = 7.5 + Math.sin(t * 0.23) * 2.5; return [h.x + Math.cos(a) * r, h.y + 2.4 + 2.8 * (0.5 + 0.5 * Math.sin(t * 0.37)), h.z + Math.sin(a) * r]; } },
  ];
  L.flocks = flocks;
  const bseed = Array.from({ length: NB }, () => [R(), R(), R(), R(), R()]);
  // little puff birds on the ground and on perches
  const puffM = [0xff7ad9, 0x7fd8ff, 0xffe14d, 0xffffff].map(c => pmat(c, { roughness: 0.6, sheen: 1, sheenRoughness: 0.5 })), beakM = mat(0xff9422, { roughness: 0.4 });
  L.puffs = [[-1.5, 0, 12.6], [0.4, 0, 13.8], [-3.6, 0, 14.6], [1.8, 0, 11.4], [12.5, 0, 3.2], [-6.2, 0, 3.6], [3.0, 0.94, 2.55], [-2.2, 0.94, 3.3], [-3.9, 0.94, -0.6], [9.6, 5.35, -9.3], [8.2, 5.35, -8.6], [-11.6, 5.6, -5.0], [3, 0.5, 117.2], [-6.2, 0.5, 114.5], [-12, 0, 113], [13, 0, 108]].map((p, i) => {
    const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); scene.add(g);
    const b = mesh(G.sph, puffM[i % 4], g, 0, 0.17, 0); b.scale.set(0.16, 0.17, 0.19);
    const hd = new THREE.Group(); hd.position.set(0, 0.3, 0.1); g.add(hd);
    const h = mesh(G.sph, puffM[i % 4], hd); h.scale.setScalar(0.115);
    const e = mesh(G.sph, mat(0xffffff, { roughness: 0.2 }), hd, 0, 0.02, 0.08); e.scale.setScalar(0.06); const pu = mesh(G.sph, mat(0x1b1b2f), hd, 0, 0.02, 0.125); pu.scale.setScalar(0.03);
    const bk = mesh(G.cone, beakM, hd, 0, -0.04, 0.13); bk.scale.set(0.035, 0.09, 0.035); bk.rotation.x = PI / 2;
    const tf = mesh(G.cone, puffM[(i + 1) % 4], hd, 0, 0.13, -0.02); tf.scale.set(0.03, 0.12, 0.03);
    const tl = mesh(G.cone, puffM[i % 4], g, 0, 0.2, -0.2); tl.scale.set(0.07, 0.2, 0.03); tl.rotation.x = -1.0;
    return { g, hd, ry: R() * 6.28, ph: R() * 9, y: p[1] };
  });
  // ---------- ducks ----------
  const duckM = [pmat(0xffd84a, { roughness: 0.5 }), pmat(0xb48cff, { roughness: 0.5 }), pmat(0x6fe0c0, { roughness: 0.5 })];
  function makeDuck(i, s = 1) {
    const g = new THREE.Group(), m = duckM[i % 3]; scene.add(g);
    const b = mesh(G.sph, m, g, 0, 0.1, 0); b.scale.set(0.2, 0.15, 0.3);
    const tl = mesh(G.cone, m, g, 0, 0.2, -0.27); tl.scale.set(0.09, 0.16, 0.05); tl.rotation.x = -0.9;
    const h = mesh(G.sph, m, g, 0, 0.33, 0.2); h.scale.setScalar(0.125);
    const bk = mesh(G.sph, mat(0xff8a1f, { roughness: 0.4 }), g, 0, 0.3, 0.33); bk.scale.set(0.07, 0.03, 0.09);
    for (const sx of [-1, 1]) { const e = mesh(G.sph, mat(0x1b1b2f), g, sx * 0.075, 0.37, 0.28); e.scale.setScalar(0.028); const hn = mesh(G.cone, mat(0xfff1d0), g, sx * 0.06, 0.47, 0.17); hn.scale.set(0.025, 0.08, 0.025); }
    g.scale.setScalar(s); return g;
  }
  L.ducks = [0, 1, 2].map(i => ({ g: makeDuck(i, 1.25), kind: 0, ph: i * 2.2 }));
  for (let i = 0; i < 6; i++) L.ducks.push({ g: makeDuck(i === 0 ? 0 : 1 + (i % 2), i === 0 ? 2.2 : 1.3), kind: 1, ph: i });
  for (let i = 0; i < 5; i++) L.ducks.push({ g: makeDuck(i, i === 0 ? 2.2 : 1.3), kind: 2, ph: i });
  const rpath = makePath(RIVER);
  // fish that leap from the river
  const fishM = pmat(0xff8a3c, { roughness: 0.3, clearcoat: 1 });
  L.fish = [0, 1, 2, 3].map(i => { const g = new THREE.Group(); scene.add(g); const b = mesh(G.sph, fishM, g); b.scale.set(0.16, 0.26, 0.6); const t = mesh(G.cone, fishM, g, 0, 0, -0.7); t.scale.set(0.05, 0.4, 0.3); t.rotation.x = PI / 2; const e = mesh(G.sph, mat(0xffffff), g, 0.12, 0.08, 0.35); e.scale.setScalar(0.08); const e2 = mesh(G.sph, mat(0xffffff), g, -0.12, 0.08, 0.35); e2.scale.setScalar(0.08); g.scale.setScalar(1.5); return { g, s: 258 + i * 9, ph: i * 1.7 }; });
  // ---------- butterflies in the park ----------
  const NF = 22, flyG = new THREE.BufferGeometry(); flyG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.1, 0.34, 0, 0.26, 0.3, 0, -0.04, 0, 0, 0.1, 0.3, 0, -0.04, 0.2, 0, -0.26, 0, 0, 0.1, 0.2, 0, -0.26, 0, 0, -0.08], 3)); flyG.computeVertexNormals();
  const flyM = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const fL = new THREE.InstancedMesh(flyG, flyM, NF), fR = new THREE.InstancedMesh(flyG, flyM, NF);
  for (const im of [fL, fR]) { im.frustumCulled = false; scene.add(im); for (let i = 0; i < NF; i++) im.setColorAt(i, bc.set([0xff5d9e, 0xffd23f, 0x7fd8ff, 0xc59bff, 0xff9a4d][i % 5])); }
  const fseed = Array.from({ length: NF }, (_, i) => [i < 16 ? (R() < 0.5 ? -1 : 1) * rr(5.5, 15) : rr(-9, 9), i < 16 ? rr(102, 118) : rr(8, 15), R() * 9, R() * 9, rr(0.7, 1.3)]);

  L.update = (wt, night, camera) => {
    // GAME: each car keeps its own distance along its route and brakes for the child
    // (L.player) or for a stopped car ahead on the same route
    const dtw = L.lastWt === undefined ? 0 : Math.max(0, Math.min(0.1, wt - L.lastWt)); L.lastWt = wt;
    for (const c of L.cars) { if (c.s === undefined) { c.s = c.s0 + c.sp * wt; c.go = 1; } }
    for (const c of L.cars) {
      if (c.taken) continue; // GAME: the child is driving it, or left it somewhere
      const ry = c.g.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
      let block = false;
      const pl = L.player;
      const near = (q, r) => { const dx = q.x - c.g.position.x, dz = q.z - c.g.position.z, along = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); return along > -1.5 && along < 9 + r && lat < 2.4 + r && q.y < c.g.position.y + 2.5; };
      if (pl && near(pl, L.playerR || 0)) block = true;
      if (!block && L.blockers) for (const q of L.blockers) if (near(q, 1.2)) { block = true; break; }
      c.waiting = block ? (c.waiting || 0) + dtw : 0;
      if (!block) for (const o of L.cars) { if (o === c || o.taken || o.path !== c.path) continue; const gap = o.s - c.s; if (gap > 0 && gap < 8.5 && o.go < 0.6) { block = true; break; } }
      c.go += ((block ? 0 : 1) - c.go) * Math.min(1, dtw * (block ? 6 : 1.2));
      c.s += c.sp * dtw * c.go;
      const p = c.path.at(c.s); c.g.position.set(p[0], roadY(p[0], p[1]), p[1]); c.g.rotation.y = p[2];
      c.g.rotation.x = -(c.goPrev !== undefined ? (c.go - c.goPrev) / Math.max(dtw, 1e-3) : 0) * 0.012; c.goPrev = c.go;
    }
    L.hero.visible = L.heroS >= 0; if (L.heroS >= 0) { const p = L.heroAt(L.heroS); L.hero.position.set(p[0], p[1], p[2]); L.hero.rotation.y = p[3]; for (const c of L.cars) if (c.path === routes[0] && Math.abs(c.g.position.z) < 6 && c.g.position.x < 0 && Math.abs(c.g.position.x - p[0]) < 60) c.g.position.y = -50; }
    { const a = wt * 0.035 + 2.2; L.blimp.position.set(Math.cos(a) * 150 - 30, 96 + Math.sin(wt * 0.3) * 2, Math.sin(a) * 120 - 40); L.blimp.rotation.y = -a + PI; L.blimp.rotation.z = Math.sin(wt * 0.4) * 0.03; }
    if (L.player) { if (!L.home) L.home = { x: L.player.x, y: L.player.y, z: L.player.z }; const e = Math.min(1, dtw * 0.6), h = L.home; if (Math.hypot(L.player.x - h.x, L.player.z - h.z) > 120) { h.x = L.player.x; h.z = L.player.z; } h.x += (L.player.x - h.x) * e; h.y += (Math.min(1, Math.max(0, L.player.y)) - h.y) * e; h.z += (L.player.z - h.z) * e; }
    let k = 0; const day = night < 0.7;
    for (const f of flocks) for (let i = 0; i < f.n; i++, k++) {
      const s = bseed[k], t = wt + s[0] * 5.5 - i * 0.07, a = f.c(t), b = f.c(t + 0.1), spread = f.near ? 2.2 : f.n > 20 ? 7 : 3.2;
      const x = a[0] + (s[1] - 0.5) * spread * 2 + Math.sin(wt * 0.7 + s[4] * 9) * 1.2, y = a[1] + (s[2] - 0.5) * spread * 0.8 + Math.sin(wt * 0.9 + s[3] * 9) * 0.6, z = a[2] + (s[3] - 0.5) * spread * 2;
      const ry = Math.atan2(b[0] - a[0], b[2] - a[2]), cyc = (wt * 0.35 + s[4]) % 1, flap = cyc < 0.7 ? Math.sin(wt * (11 + s[1] * 4) + s[2] * 9) * 0.75 : 0.12, sc = day ? 1 : 0.0001, pitch = -(b[1] - a[1]) * 1.2;
      setI(bBody, k, x, y, z, ry, pitch, 0, sc); setI(bWR, k, x, y, z, ry, pitch, flap, sc); setI(bWL, k, x, y, z, ry, pitch, -flap, sc, -1);
    }
    bBody.instanceMatrix.needsUpdate = bWL.instanceMatrix.needsUpdate = bWR.instanceMatrix.needsUpdate = true;
    for (const p of L.puffs) { if (L.scare && L.scare(p, wt, dtw)) continue; const c = (wt * 0.6 + p.ph) % 3, peck = c < 1 ? Math.abs(Math.sin(c * PI * 3)) : 0, hopT = c > 2.2 && c < 2.6 ? Math.sin((c - 2.2) / 0.4 * PI) : 0;
      p.g.rotation.y = p.ry + Math.floor((wt * 0.6 + p.ph) / 3) * 1.3 + (c > 1.4 && c < 2 ? Math.sin(c * 9) * 0.4 : 0); p.hd.rotation.x = peck * 1.1; p.hd.position.y = 0.3 - peck * 0.1; p.g.position.y = p.y + hopT * 0.16; }
    for (const d of L.ducks) {
      if (d.kind === 0) { d.a = (d.a ?? wt * 0.22 + d.ph) + dtw * (L.basinBusy ? 0.9 : 0.22); const a = d.a; d.g.position.set(Math.cos(a) * 3.12, 0.74 + Math.sin(wt * 2.2 + d.ph) * 0.015, Math.sin(a) * 3.12); d.g.rotation.y = -a; d.g.rotation.z = Math.sin(wt * 1.8 + d.ph) * 0.06; }
      else { const up = d.kind === 1, s = up ? 300 - ((wt * 0.9) % 80) - d.ph * 1.5 : 271 + ((wt * 0.6 + 30) % 80) - d.ph * 1.5, p = rpath.at(s), off = (up ? -3 : 3.5) + Math.sin(d.ph * 2.3) * 0.5; d.g.position.set(p[0] + off, -1.27 + Math.sin(wt * 2 + d.ph) * 0.02, p[1]); d.g.rotation.y = p[2] + (up ? PI : 0); d.g.rotation.z = Math.sin(wt * 1.7 + d.ph) * 0.05; }
    }
    for (const f of L.fish) { const c = (wt * 0.33 + f.ph) % 2.4, u = c < 0.5 ? c / 0.5 : -1, p = rpath.at(f.s + (u > 0 ? u * 3.2 : 0)); f.g.visible = u >= 0; if (u >= 0) { f.g.position.set(p[0] + Math.sin(f.ph * 3) * 3, -1.4 + 2.6 * 4 * u * (1 - u), p[1]); f.g.rotation.set(-(1 - 2 * u) * 1.2, p[2], 0, 'YXZ'); } }
    for (let i = 0; i < NF; i++) { const s = fseed[i], t = wt * s[4], x = s[0] + Math.sin(t * 0.5 + s[2]) * 2.2 + Math.sin(t * 1.3 + s[3]) * 0.6, z = s[1] + Math.cos(t * 0.43 + s[3]) * 2.2, y = 1.3 + Math.sin(t * 0.9 + s[2]) * 0.6 + Math.abs(Math.sin(t * 5 + s[3])) * 0.12;
      const ry = Math.atan2(Math.cos(t * 0.5 + s[2]), -Math.sin(t * 0.43 + s[3])), fl = 0.2 + Math.abs(Math.sin(t * 13 + s[2])) * 1.15, sc = night > 0.6 ? 0.0001 : 0.8;
      setI(fR, i, x, y, z, ry, 0, fl, sc); setI(fL, i, x, y, z, ry, 0, -fl, sc, -1); }
    fL.instanceMatrix.needsUpdate = fR.instanceMatrix.needsUpdate = true;
  };
  return L;
}
