import * as THREE from 'three';
import { WILD, DESERT, PARTY_ROAD } from '../terrain';
import { DRAKE } from '../drake/shape';
import { AIRPORT } from '../airport';
import { SEA } from '../ocean';
import { BAY } from '../park/bay';
import { rng, mat, glow, mesh, G, rbox, lerp, pmat, taperTube, instanced } from './core.js';
import { canvas, tex, rep, T } from './tex.js';
import { waterMat, fallMat, WU } from './water.js';
import { RIVER, RIVER_W, riverDist, roadY, ROAD_Y, ribbon } from './geo.js';
import { buildCity, hw, bake } from './city.js';
import { buildSquare, scatter } from './square.js';
import { buildLife } from './life.js';

export const STAGE_Z = 110;      // starter-pick stage
export const MX = 700;           // mountain mission area x
const PI = Math.PI;

// river centre line as x(z), and the half gap cut into the ground
function riverX(z) {
  const n = RIVER.length;
  if (z <= RIVER[0][1]) return RIVER[0][0];
  if (z >= RIVER[n - 1][1]) { const a = RIVER[n - 2], b = RIVER[n - 1]; return b[0] + (z - b[1]) * (b[0] - a[0]) / (b[1] - a[1]); }
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RIVER[m][1] <= z) lo = m; else hi = m; }
  const a = RIVER[lo], b = RIVER[hi]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
}
function riverGap(z) { if (z < -259) return 0; const s = (riverX(z + 1) - riverX(z - 1)) / 2; return (RIVER_W / 2 + 0.6) * Math.sqrt(1 + s * s) * Math.min(1, (z + 259) / 6); }
function landGeo(x0, x1, z0, z1, y, uvm) {
  const pos = [], uv = [], idx = [], dz = 4, rows = Math.round((z1 - z0) / dz), cols = 5; let base = 0;
  for (const side of [-1, 1]) {
    for (let r = 0; r <= rows; r++) {
      const z = z0 + r * dz, e = riverX(z) + side * riverGap(z), a = side < 0 ? x0 : Math.min(x1, Math.max(x0, e)), b = side < 0 ? Math.max(x0, Math.min(x1, e)) : x1;
      for (let c = 0; c <= cols; c++) { const x = lerp(a, b, c / cols); pos.push(x, y, z); uv.push(x / uvm, z / uvm); }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = base + r * (cols + 1) + c; idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); }
    base += (rows + 1) * (cols + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function bankGeo(side, z0, z1) {
  const pos = [], uv = [], idx = [], dz = 4, rows = Math.round((z1 - z0) / dz);
  for (let r = 0; r <= rows; r++) { const z = z0 + r * dz, x = riverX(z) + side * riverGap(z); pos.push(x, 0.02, z, x, -3.4, z); uv.push(z / 5, 0, z / 5, 0.7); }
  for (let r = 0; r < rows; r++) { const k = r * 2; if (side < 0) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildWorld(scene) {
  const R = rng(11), S = { nightMats: [], wetMats: [], power: 1 };
  const rr = (a, b) => lerp(a, b, R());

  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uCov: { value: 0.5 }, uLit: { value: new THREE.Color() }, uDark: { value: new THREE.Color() }, tN: { value: T.noise }, uAurora: { value: 0 }, uHigh: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top,bottom,uSunDir,uSunCol,uLit,uDark; uniform float uNight,uTime,uCov,uAurora,uHigh; uniform sampler2D tN; varying vec3 vP;
    float cn(vec2 u){ return texture2D(tN,u).r*0.58+texture2D(tN,u*2.3+0.31).r*0.28+texture2D(tN,u*5.3+0.7).r*0.14; }
    void main(){ vec3 d=normalize(vP); float h=max(d.y,0.0); vec3 c=mix(bottom,top,pow(h,mix(0.55,0.3,uHigh)));
      float sd=max(dot(d,uSunDir),0.0); c+=uSunCol*(pow(sd,6.0)*0.16+pow(sd,60.0)*0.35+smoothstep(0.9993,0.9997,sd)*5.0)*(1.0-uNight);
      vec2 uv=d.xz/(d.y+0.16)*0.16+uTime*vec2(0.0035,0.001); float n=cn(uv); float cl=smoothstep(uCov,uCov+0.2,n)*smoothstep(0.02,0.16,d.y);
      float n2=cn(uv+normalize(uSunDir.xz+0.001)*0.035); float sh=clamp((n-n2)*4.0+0.62,0.0,1.0);
      vec3 cc=mix(uDark,uLit,sh)+uSunCol*pow(sd,10.0)*0.25*(1.0-uNight); c=mix(c,cc,cl*0.92);
      float au=uAurora*smoothstep(0.08,0.4,d.y)*smoothstep(0.95,0.5,d.y); if(au>0.001){ float w=texture2D(tN,vec2(d.x*0.6+uTime*0.01,0.3)).r; float b=smoothstep(0.35,0.8,texture2D(tN,vec2(atan(d.x,-d.z)*0.4774648+w*0.3,uTime*0.008)).r); c+=mix(vec3(0.1,1.0,0.6),vec3(0.6,0.3,1.0),d.y*1.6)*b*au*(1.0-cl)*0.9; }
      gl_FragColor=vec4(c,1.0); }`,
  });
  S.skyMat = skyMat;
  S.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), skyMat); S.sky.frustumCulled = false; scene.add(S.sky);
  S.moon = mesh(G.sph, glow(0xeef3ff, { fog: false, transparent: true }), scene); S.moon.scale.setScalar(60); S.moon.castShadow = false;
  {
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = R() * PI * 2, h = R() * 0.95 + 0.05, r = Math.sqrt(1 - h * h); pos[i * 3] = Math.cos(a) * r * 2800; pos[i * 3 + 1] = h * 2800; pos[i * 3 + 2] = Math.sin(a) * r * 2800; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
    S.stars = new THREE.Points(g, S.starMat); S.stars.frustumCulled = false; scene.add(S.stars);
  }

  // ---------- lights ----------
  S.hemi = new THREE.HemisphereLight(0xbfe3ff, 0x8fd07a, 1.0); scene.add(S.hemi);
  S.dir = new THREE.DirectionalLight(0xffffff, 3); S.dir.castShadow = true;
  S.dir.shadow.mapSize.set(2048, 2048); S.dir.shadow.radius = 2.5; S.dir.shadow.bias = -0.0005; S.dir.shadow.normalBias = 0.05;
  scene.add(S.dir, S.dir.target);
  S.fill = new THREE.PointLight(0xffb060, 0, 40, 1.6); scene.add(S.fill);
  S.rim = new THREE.DirectionalLight(0xffffff, 0); scene.add(S.rim, S.rim.target);

  // ---------- land ----------
  const grassM = mat(0xffffff, { map: rep(T.grass, 1, 1), bumpMap: rep(T.grassBump, 3, 3), bumpScale: 0.5, roughness: 1 }); grassM.userData.plant = 1; grassM.userData.ground = 1;
  // flat land everywhere except the wild lands west of the city (terrain.ts builds those)
  for (const [x0, x1, z0, z1] of [[WILD.x1, 3200, -2400, SEA.z0], [SEA.x1, 3200, SEA.z0, 2400], [-2600, WILD.x0, -2400, BAY.z0], [-2600, BAY.x0, BAY.z0, BAY.z1], [BAY.x1, WILD.x0, BAY.z0, BAY.z1], [-2600, WILD.x0, BAY.z1, 2400], [WILD.x0, WILD.x1, -2400, WILD.z0], [WILD.x0, WILD.x1, WILD.z1, 2400]]) { const g1 = mesh(landGeo(x0, x1, z0, z1, -0.27, 34), grassM, scene); g1.castShadow = false; }
  /** GAME: Dragon Land (world/drake/shape.ts) keeps its corner free. The dice still roll, so nothing else moves. */
  const drakeNear = (x, z, r) => x + r > DRAKE.x0 && x - r < DRAKE.x1 && z + r > DRAKE.z0 && z - r < DRAKE.z1;
  const wildNear = (x, z, r) => (x - r < DESERT.x1 && x + r > DESERT.x0 && z + r > DESERT.z0 && z - r < DESERT.z1) || (Math.abs(x - PARTY_ROAD.x) < 7 + r && z < PARTY_ROAD.z0 && z > PARTY_ROAD.z1) || (x - r < WILD.x1 && x + r > WILD.x0 && z + r > WILD.z0 && z - r < WILD.z1) || (x - r < AIRPORT.x1 && x + r > AIRPORT.x0 && z + r > AIRPORT.z0 && z - r < AIRPORT.z1) || (z + r > SEA.z0 - 12 && x + r > SEA.x0 && x - r < SEA.x1);
  const asphaltM = mat(0xffffff, { map: T.asphalt, roughness: 0.92 }); S.wetMats.push([asphaltM, 0.92]);
  const g2 = mesh(landGeo(-226, 226, -228, 228, ROAD_Y - 0.01, 4), asphaltM, scene); g2.castShadow = false;
  const stoneM = mat(0xd9d4cc, { map: rep(T.stone, 1, 1), bumpMap: T.stoneBump, bumpScale: 1, roughness: 0.85, side: THREE.DoubleSide });
  for (const s of [-1, 1]) mesh(bankGeo(s, -260, 420), stoneM, scene); // the river runs out into the sea at the beach
  const rpts = RIVER.slice(); { const a = RIVER[RIVER.length - 2], b = RIVER[RIVER.length - 1]; for (let k = 1; k <= 60; k++) if (b[1] + (b[1] - a[1]) * k * 2.5 < 440) rpts.push([b[0] + (b[0] - a[0]) * k * 2.5, b[1] + (b[1] - a[1]) * k * 2.5]); }
  S.riverMat = waterMat({ uvScale: [1.5, 0.75], flow: [0, -0.05], bump: 0.26, foam: 0.07, deep: 0x0f6aa8, shallow: 0x3fc0dc });
  const river = new THREE.Mesh(ribbon(rpts, RIVER_W + 5, { y: -1.25, uv: 14 }), S.riverMat); scene.add(river);
  // parapets along the banks, broken where streets cross (GAME: all of them end up in one mesh, see bake)
  const walls = [], still = (g, m) => walls.push(mesh(g, m, scene));
  const nearStreet = (x, z) => { if (Math.abs(x) > 232 || Math.abs(z) > 232) return false; for (let k = -5; k <= 5; k++) if (Math.abs(x - k * 44) < hw(k) + 2.5 || Math.abs(z - k * 44) < hw(k) + 2.5) return true; return false; };
  for (const s of [-1, 1]) { let run = []; const flush = () => { if (run.length > 2) still(ribbon(run, 0.7, { y: 0.75, h: 1.0, off: s * (RIVER_W / 2 + 1.2) }), stoneM); run = []; };
    RIVER.forEach((p, i) => { if (i < 3 || nearStreet(p[0] + s * 9, p[1])) flush(); else run.push(p); }); flush(); }

  // ---------- city ----------
  const C = buildCity(scene, S, R);
  const Sq = buildSquare(scene, S, R, C);
  // bridges where streets meet the river
  const deckM = C.roadM, railM = mat(0x4b5a7a, { metalness: 0.5, roughness: 0.5 });
  for (let k = -5; k <= 5; k++) for (const vert of [0, 1]) {
    let run = []; const w = hw(k) * 2 + 6.6;
    const flush = () => { if (run.length > 3) { const yf = (x, z) => roadY(x, z) + 0.03; const d = mesh(ribbon(run, w, { y: yf, uv: 8, h: 0.75 }), deckM, scene);
      // GAME: rails only where the street is really over the water, and never across another street
      for (const s of [-1, 1]) { const e = s * (w / 2 - 0.2); let bit = []; const put = () => { if (bit.length > 1) { still(ribbon(bit, 0.3, { y: (x, z) => roadY(x, z) + 1.15, h: 0.25, off: e }), railM); still(ribbon(bit, 0.5, { y: (x, z) => roadY(x, z) + 0.35, h: 0.4, off: e }), stoneM); } bit = []; };
        for (const [x, z] of run) { const ex = vert ? x - e : x, ez = vert ? z : z + e, q = vert ? z : x, k2 = Math.round(q / 44); if (riverDist(ex, ez) < RIVER_W / 2 + 4 && (Math.abs(k2) > 5 || Math.abs(q - k2 * 44) > hw(k2) + 3.6)) bit.push([x, z]); else put(); } put(); } } run = []; };
    for (let s = -224; s <= 224; s += 2) { const x = vert ? k * 44 : s, z = vert ? s : k * 44; if (riverDist(x, z) < 30) run.push([x, z]); else flush(); }
    flush();
  }
  S.baked = bake(scene, [...S.statics, ...walls], 150, new Set([...S.nightMats, ...S.wetMats].map(q => q[0])));
  S.life = buildLife(scene, S, R, C);

  // ---------- trees around the city, hills, mountains ----------
  for (let i = 0; i < 260; i++) {
    const side = (R() * 4) | 0, t = rr(-262, 262), o = rr(232, 300), x = side < 2 ? t : (side === 2 ? -o : o), z = side < 2 ? (side ? o : -o) : t;
    if (riverDist(x, z) < 16 || wildNear(x, z, 4)) continue; S.tree(x, z, rr(1.2, 2.4));
  }
  for (let i = 0; i < 90; i++) { const a = R() * PI * 2, r = rr(300, 520), x = Math.cos(a) * r, z = Math.sin(a) * r; if (riverDist(x, z) > 18 && Math.hypot(x - 140, z + 300) > 60 && !wildNear(x, z, 4)) { const s = rr(1.6, 3); if (!drakeNear(x, z, 4)) S.tree(x, x > 224 && Math.abs(z - 150) < 60 ? z + 125 : z, s); } }
  const hillM = mat(0xffffff, { map: rep(T.grass, 6, 4), roughness: 1 }); hillM.userData.plant = 1;
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * PI * 2 + rr(-0.12, 0.12), r = rr(380, 560), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (riverDist(x, z) < 110 || wildNear(x, z, 130)) continue;
    const h = mesh(G.sph, hillM, scene, x, -10, z); h.scale.set(rr(70, 130), rr(26, 52), rr(70, 130)); h.castShadow = false; if (drakeNear(x, z, Math.max(h.scale.x, h.scale.z))) { scene.remove(h); continue; }
    if (Math.hypot(Math.max(0, Math.abs(x - 442) - 50), Math.max(0, Math.abs(z - 150) - 46)) < Math.max(h.scale.x, h.scale.z) + 4 || (x > 224 && x < 442 && Math.abs(z - 150) < h.scale.z + 6)) scene.remove(h); // the space base and its road (world/spaceBase.ts)
  }
  const peakGeo = (seed) => { const g = new THREE.ConeGeometry(1, 1, 28, 14, true), p = g.attributes.position, Rn = rng(seed), col = [], c = new THREE.Color();
    const jit = new Map();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, key = p.getX(i).toFixed(3) + p.getZ(i).toFixed(3) + y.toFixed(3); if (!jit.has(key)) jit.set(key, [(Rn() - 0.5) * 0.22, (Rn() - 0.5) * 0.09]); const j = jit.get(key), k = y > 0.98 ? 0 : 1 - y * 0.4;
      p.setXYZ(i, p.getX(i) * (1 + j[0] * k) + j[0] * 0.25 * k, p.getY(i) + j[1] * k, p.getZ(i) * (1 + j[0] * k));
      const snow = y + j[0] * 0.5 > 0.6; c.set(snow ? 0xf4f8ff : (y < 0.16 ? 0x6fae7a : 0x7d83b8)); if (!snow) c.offsetHSL(0, 0, j[0] * 0.3); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const peakM = mat(0xffffff, { vertexColors: true, roughness: 0.95, map: rep(T.rock, 5, 5) });
  const peaks = [0, 1, 2].map(i => peakGeo(31 + i));
  S.peak = (x, z, r, h, i = 0) => { if (wildNear(x, z, r) || drakeNear(x, z, r)) return null; const m = mesh(peaks[i % 3], peakM, scene, x, h / 2 - 6, z); m.scale.set(r, h, r); m.rotation.y = i * 1.7; m.castShadow = false; return m; };
  for (let i = 0; i < 26; i++) { const a = (150 + i * 9.2 + rr(-3, 3)) * PI / 180, r = rr(640, 900); S.peak(Math.cos(a) * r, Math.sin(a) * r, rr(120, 190), rr(190, 360), i); }
  for (let i = 0; i < 7; i++) S.peak(rr(-900, -500), rr(300, 900), rr(120, 180), rr(160, 260), i);

  // ---------- mesa and waterfall at the river head ----------
  {
    const rockM = mat(0xb9a58e, { map: rep(T.rock, 6, 3), bumpMap: rep(T.rockBump, 6, 3), bumpScale: 3, roughness: 0.95 });
    const g = new THREE.CylinderGeometry(58, 74, 78, 40, 8), p = g.attributes.position, Rn = rng(77), jit = new Map();
    for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(2) + p.getZ(i).toFixed(2) + p.getY(i).toFixed(2); if (!jit.has(key)) jit.set(key, 1 + (Rn() - 0.5) * 0.16); const s = jit.get(key); if (Math.hypot(p.getX(i), p.getZ(i)) > 1) p.setXYZ(i, p.getX(i) * s, p.getY(i), p.getZ(i) * s); }
    g.computeVertexNormals();
    mesh(g, rockM, scene, 150, 36, -322);
    const top = mesh(new THREE.CylinderGeometry(56, 58, 2, 40), grassM, scene, 150, 75.4, -322);
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = rr(8, 50); if (Math.abs(Math.cos(a) * r + 20) < 9 && Math.sin(a) * r > 0) continue; S.tree(150 + Math.cos(a) * r, -322 + Math.sin(a) * r, rr(1.4, 2.4), 76.4); }
    // stream on top, then the fall
    const fm = fallMat({ color: 0x8fd8ff, rep: [5, 3.2], speed: 2.2, alpha: 0.96, edge: 0.14 });
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(15, 80, 1, 12), fm); const fp = fall.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { const v = fp.getY(i) / 80 + 0.5; fp.setZ(i, Math.pow(1 - v, 1.6) * 5.5); }
    fall.position.set(131, 37.5, -261.5); fall.rotation.y = -0.33; fall.renderOrder = 3; scene.add(fall); S.fallMats = [fm];
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(13, 26), S.riverMat); lip.rotation.x = -PI / 2; lip.rotation.z = 0.33; lip.position.set(135, 76.6, -274); scene.add(lip);
    const poolM = waterMat({ worldUv: true, uvScale: [0.08, 0.08], flow: [0.02, -0.06], bump: 0.6, deep: 0x1a86c4, shallow: 0x9fe6f5 });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(21, 40), poolM); pool.rotation.x = -PI / 2; pool.position.set(129, -1.2, -254); scene.add(pool);
    const hole = mesh(new THREE.RingGeometry(20, 27, 40), stoneM, scene, 129, 0.05, -254); hole.rotation.x = -PI / 2;
    S.mistMat = new THREE.MeshBasicMaterial({ map: T.soft, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: true });
    S.mist = instanced(new THREE.PlaneGeometry(1, 1), S.mistMat, 26, scene); S.mist.renderOrder = 5;
    S.mistSeed = Array.from({ length: 26 }, () => [R(), R(), R(), R()]);
  }
  S.finishTrees();

  // ---------- mountain mission area ----------
  const mt = new THREE.Group(); mt.position.set(MX, 0, 0); scene.add(mt); S.mt = mt;
  const snowM = mat(0xb4c0d2, { // GAME: greyer, pure white glared like a lamp in the sun
    roughness: 0.95, bumpMap: rep(T.snowBump, 9, 9), bumpScale: 1.4 });
  const snowG = mesh(new THREE.CircleGeometry(230, 64), snowM, mt, 0, 0.08, 0); snowG.rotation.x = -PI / 2; snowG.castShadow = false;
  const drift = new THREE.IcosahedronGeometry(1, 3);
  const trailM = mat(0xa2b0c6, { roughness: 0.7, bumpMap: rep(T.snowBump, 2, 12), bumpScale: 3 });
  const trail = mesh(new THREE.PlaneGeometry(5, 64), trailM, mt, -18, 0.11, 12); trail.rotation.x = -PI / 2; trail.rotation.z = -1.05; trail.castShadow = false;
  const pineM = mat(0x2a8a72, { roughness: 0.9, map: rep(T.shingle, 4, 2), bumpMap: rep(T.shingleBump, 4, 2), bumpScale: 2 }), trunkM = mat(0x7a5236, { roughness: 0.9 }), rockM = mat(0x9aa0c4, { map: rep(T.rock, 2, 2), bumpMap: rep(T.rockBump, 2, 2), bumpScale: 3, roughness: 0.95 }), snowCap = mat(0xffffff, { roughness: 0.6 });
  const tfm = new THREE.Matrix4();
  const tier = (r, h, y, top) => { const g = new THREE.ConeGeometry(r, h, 14, 1, !top); g.translate(0, y, 0); return g; };
  const pineParts = [[new THREE.CylinderGeometry(0.2, 0.32, 1.6, 8).translate(0, 0.8, 0), trunkM],
    [mergeSimple([tier(1.75, 1.9, 2.0), tier(1.45, 1.8, 3.0), tier(1.12, 1.7, 3.95), tier(0.78, 1.6, 4.85, true)]), pineM],
    [mergeSimple([tier(1.2, 0.75, 2.62), tier(0.98, 0.7, 3.6), tier(0.74, 0.66, 4.52), tier(0.5, 0.8, 5.32, true)]), snowCap]];
  const pines = []; let guard = 0;
  while (pines.length < 80 && guard++ < 4000) {
    const x = rr(-110, 110), z = rr(-90, 44);
    if (Math.abs(z - 3) < 8 && x > -24 && x < 26) continue;
    if (z > 2 && Math.abs(x) < 30) continue;
    if (Math.hypot(x - 17, z + 9) < 14) continue;
    pines.push({ x, z, s: rr(1.0, 2.1), ry: R() * 6 });
  }
  scatter(mt, pineParts, pines);
  const rocks = [], drifts = [];
  for (let i = 0; i < 40; i++) { const x = rr(-70, 70), z = rr(-50, 30); if (Math.abs(z - 3) < 6 && x > -22 && x < 24) continue; if (z > 5 && Math.abs(x) < 26) continue; if (Math.hypot(x - 17, z + 9) < 11) continue; rocks.push({ x, y: 0.2, z, s: rr(0.6, 1.9), sy: rr(0.6, 1), ry: R() * 6, rx: R() }); }
  for (let i = 0; i < 46; i++) { const x = rr(-90, 90), z = rr(-70, 34); if (Math.abs(z - 3) < 7 && x > -22 && x < 24) continue; if (z > 5 && Math.abs(x) < 26) continue; drifts.push({ x, y: -0.25, z, s: rr(2, 6), sy: rr(0.16, 0.3), ry: R() * 6 }); }
  scatter(mt, [[new THREE.DodecahedronGeometry(1, 1), rockM]], rocks); scatter(mt, [[drift, snowM]], drifts);
  S.peak(MX + 30, -260, 150, 300, 0); S.peak(MX - 150, -300, 170, 340, 1); S.peak(MX + 230, -240, 140, 250, 2); S.peak(MX - 330, -220, 130, 220, 2); S.peak(MX + 250, -220, 150, 300, 1); S.peak(MX - 300, -260, 160, 320, 0);
  // den: a rock monster face, its mouth is the cave
  const den = new THREE.Group(); den.position.set(17, 0, -9); mt.add(den); S.den = den;
  const denM = mat(0x77739f, { map: rep(T.rock, 3, 2), bumpMap: rep(T.rockBump, 3, 2), bumpScale: 4, roughness: 1 });
  const dome = mesh(drift, denM, den, 0, 0, 0); dome.scale.set(9, 8.2, 8);
  const d2 = mesh(drift, denM, den, -7, 0, -1.5); d2.scale.set(5.5, 4.6, 5.5); const d3 = mesh(drift, denM, den, 7.5, 0, -2); d3.scale.set(5, 3.8, 5);
  const capS = mesh(drift, snowCap, den, 0, 6.2, -0.6); capS.scale.set(6.6, 2.6, 5.6);
  const mouth = new THREE.Group(); mouth.position.set(-2.2, 0, 6.3); mouth.rotation.y = -0.25; den.add(mouth);
  const dk = mesh(new THREE.SphereGeometry(1, 24, 16, 0, PI * 2, 0, PI / 2), mat(0x140c24, { roughness: 1 }), mouth, 0, 0, 0.1); dk.scale.set(2.5, 3.9, 1.6);
  S.denGlow = mesh(new THREE.SphereGeometry(1, 24, 16, 0, PI * 2, 0, PI / 2), glow(0xff9a3c), mouth, 0, 0, 0.55); S.denGlow.scale.set(1.75, 2.9, 1.3); S.denGlow.castShadow = false;
  const fang = pmat(0xfff6e0, { roughness: 0.35 });
  for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, t = mesh(G.cone, fang, mouth, u * 2.2, 3.75 * Math.sqrt(Math.max(0.05, 1 - u * u * 0.82)) - 0.45, 1.55 - Math.abs(u) * 0.5); t.scale.set(0.3, 1.0 - Math.abs(u) * 0.3, 0.3); t.rotation.x = PI; }
  for (const s of [-1, 1]) { const t = mesh(G.cone, fang, mouth, s * 2.35, 0.55, 1.2); t.scale.set(0.34, 1.1, 0.34);
    const eye = mesh(G.sph, glow(new THREE.Color(0xffc23a).multiplyScalar(1.6)), den, -2.2 + s * 2.5, 5.55, 5.55); eye.scale.set(0.75, 0.42, 0.4); eye.rotation.z = -0.3 * s; eye.castShadow = false;
    const pu = mesh(G.sph, mat(0x1a1024), den, -2.2 + s * 2.5 - 0.1, 5.5, 5.9); pu.scale.set(0.16, 0.36, 0.12); pu.castShadow = false;
    mesh(taperTube([[s * 3.6 - 2.2, 6.4, 2.6], [s * 5.2 - 2.2, 8.2, 2.2], [s * 5.4 - 2.2, 10.2, 2.4], [s * 4.3 - 2.2, 11.4, 2.6]], 1.0, 0.1, 14, 10), denM, den); }
  S.torches = [];
  for (const s of [-1, 1]) { const tx = -2.2 + s * 4.3, tz = 8.6; const p = mesh(G.cyl, trunkM, den, tx, 1.3, tz); p.scale.set(0.11, 2.6, 0.11); const cup = mesh(G.cone, mat(0x3a3350, { metalness: 0.4 }), den, tx, 2.6, tz); cup.scale.set(0.3, 0.4, 0.3); cup.rotation.x = PI; S.torches.push([MX + 17 + tx, 2.9, -9 + tz]); }
  S.flames = instanced(G.sphLo, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95 }), 36, scene);
  // cage
  const cage = new THREE.Group(); cage.position.set(8.4, 0, 2.6); mt.add(cage); S.cage = cage;
  const gold = pmat(0xe9bd45, { roughness: 0.3, metalness: 1 });
  const cb = mesh(G.cyl, gold, cage, 0, 0.14, 0); cb.scale.set(1.65, 0.28, 1.65);
  S.cageTop = new THREE.Group(); cage.add(S.cageTop);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; const b = mesh(G.cyl, gold, S.cageTop, Math.cos(a) * 1.5, 1.55, Math.sin(a) * 1.5); b.scale.set(0.05, 2.6, 0.05); }
  const ct = mesh(G.cyl, gold, S.cageTop, 0, 2.9, 0); ct.scale.set(1.65, 0.16, 1.65);
  const cc = mesh(G.cone, gold, S.cageTop, 0, 3.4, 0); cc.scale.set(1.2, 0.9, 1.2);

  // ---------- weather ----------
  {
    const n = 1500, pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.rainMat = new THREE.LineBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0, depthWrite: false });
    S.rain = new THREE.LineSegments(g, S.rainMat); S.rain.frustumCulled = false; scene.add(S.rain);
    S.rainSeed = Array.from({ length: n }, () => [R(), R(), R(), rr(0.8, 1.2)]);
  }
  {
    const n = 2200, pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, map: T.soft, transparent: true, opacity: 0, depthWrite: false, fog: false });
    S.snow = new THREE.Points(g, S.snowMat); S.snow.frustumCulled = false; scene.add(S.snow);
    S.snowSeed = Array.from({ length: n }, () => [R(), R(), R(), rr(0.7, 1.3), R() * 6.28]);
  }

  // per-frame world animation
  const camR = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), fc = new THREE.Color();
  S.update = (wt, night, camera) => {
    WU.uTime.value = wt; skyMat.uniforms.uTime.value = wt;
    const pw = S.power ?? 1; // the third entry says: this one gets its power from the city
    for (const [m, k, town] of S.nightMats) m.emissiveIntensity = night * k * (town ? pw : 1);
    S.lampPoolMat.opacity = night * 0.42 * pw;
    S.updateFountain(wt, night);
    // waterfall mist: camera-facing puffs rising from the foot
    q.copy(camera.quaternion);
    S.mistSeed.forEach((s, i) => { const u = (wt * 0.16 * (0.6 + s[3]) + s[0]) % 1; v3.set(129 + (s[1] - 0.5) * 24, 1 + u * 20, -256 + (s[2] - 0.5) * 12 + u * 6); const sc = 9 + u * 22; s3.set(sc, sc, sc); m4.compose(v3, q, s3); S.mist.setMatrixAt(i, m4); });
    S.mist.instanceMatrix.needsUpdate = true;
    // torches
    let k = 0; for (const tp of S.torches) for (let i = 0; i < 18; i++) { const u = (wt * 1.7 + i / 18 + tp[0]) % 1; fc.setRGB(2.0, lerp(1.1, 0.25, u), lerp(0.25, 0.02, u)); S.flames.setAt(k++, tp[0] + Math.sin(i * 5 + wt * 9) * 0.07 * (1 - u), tp[1] + u * 0.95, tp[2] + Math.cos(i * 3 + wt * 8) * 0.07 * (1 - u), 0.2 * (1 - u) + 0.03, fc); }
    S.flames.done();
    for (const b of S.blinkers) b.visible = Math.sin(wt * 3 + b.position.x) > 0;
    S.bigEyes.forEach(({ e, ph }, i) => { const bl = ((wt * 0.31 + ph) % 1) < 0.035 ? 1 : 0.12; e.look.rotation.set(Math.sin(wt * 0.4 + ph) * 0.18 + 0.18, Math.sin(wt * 0.27 + ph * 2) * 0.5, 0); e.lidU.rotation.x = lerp(-1.18, 0.5, bl); e.lidL.rotation.x = lerp(-1.18, 0.5, bl * 0.6); });
    S.life.update(wt, night, camera);
  };
  S.setWet = w => { for (const [m, dry] of S.wetMats) m.roughness = lerp(dry, Math.min(dry, 0.36), w); };
  return S;
}
function mergeSimple(list) {
  const pos = [], nor = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
