import * as THREE from 'three';
import { rng, mat, glow, mesh, G, rbox, textPlane, instanced, lerp } from './core.js';

export const STAGE_Z = 110;      // starter-pick stage
export const MX = 300;           // mountain area x

export function buildWorld(scene) {
  const R = rng(11);
  const S = {};
  const rr = (a, b) => lerp(a, b, R());
  const pick = arr => arr[Math.floor(R() * arr.length)];

  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, exponent: { value: 0.65 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float exponent; varying vec3 vP; void main(){ float h=normalize(vP).y; float f=pow(max(h,0.0),exponent); gl_FragColor=vec4(mix(bottom,top,f),1.0); }',
  });
  S.skyMat = skyMat;
  S.sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMat); scene.add(S.sky);
  S.sun = mesh(G.sph, glow(0xfff0b0, { fog: false }), scene); S.sun.scale.setScalar(55); S.sun.castShadow = false;
  S.moon = mesh(G.sph, glow(0xeef3ff, { fog: false, transparent: true }), scene); S.moon.scale.setScalar(38); S.moon.castShadow = false;
  // stars
  {
    const n = 800, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, h = R() * 0.95 + 0.05, r = Math.sqrt(1 - h * h);
      pos[i * 3] = Math.cos(a) * r * 1700; pos[i * 3 + 1] = h * 1700; pos[i * 3 + 2] = Math.sin(a) * r * 1700;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
    S.stars = new THREE.Points(g, S.starMat); S.stars.frustumCulled = false; scene.add(S.stars);
  }

  // ---------- lights ----------
  S.hemi = new THREE.HemisphereLight(0xbfe3ff, 0x8fd07a, 1.0); scene.add(S.hemi);
  S.dir = new THREE.DirectionalLight(0xffffff, 3);
  S.dir.castShadow = true;
  S.dir.shadow.mapSize.set(2048, 2048);
  const sc = S.dir.shadow.camera; sc.left = -36; sc.right = 36; sc.top = 36; sc.bottom = -36; sc.near = 1; sc.far = 260;
  S.dir.shadow.bias = -0.0005; S.dir.shadow.normalBias = 0.04;
  scene.add(S.dir, S.dir.target);
  S.fill = new THREE.PointLight(0xffb060, 0, 40, 1.6); scene.add(S.fill);

  // ---------- ground ----------
  const ground = mesh(new THREE.CircleGeometry(1400, 64), mat(0x86dd6c, { roughness: 1 }), scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const flat = (geo, color, y, parent = scene) => { const m = mesh(geo, mat(color, { roughness: 1 }), parent, 0, y, 0); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
  const town = new THREE.Group(); scene.add(town); S.town = town;
  flat(new THREE.CircleGeometry(15.5, 64), 0xf8e6c2, 0.05, town);
  flat(new THREE.RingGeometry(14.6, 15.5, 64), 0xe6bd7c, 0.09, town);
  flat(new THREE.RingGeometry(8.6, 9.2, 64), 0xf1cf96, 0.09, town);
  flat(new THREE.RingGeometry(4.2, 4.8, 64), 0xf1cf96, 0.09, town);
  for (let i = 0; i < 4; i++) {
    const p = flat(new THREE.PlaneGeometry(5.5, 70), 0xf3dcae, 0.04, town);
    const a = i * Math.PI / 2; p.position.set(Math.sin(a) * 50, 0.04, Math.cos(a) * 50); p.rotation.z = -a;
  }
  // path up to the starter stage
  flat(new THREE.CircleGeometry(11, 48), 0xf8e6c2, 0.05, town).position.set(0, 0.05, STAGE_Z);

  // ---------- fountain ----------
  const stone = mat(0xdfe6f5, { roughness: 0.85 });
  const fb = mesh(G.cyl, stone, town, 0, 0.4, 0); fb.scale.set(3.5, 0.8, 3.5);
  const rim = mesh(new THREE.TorusGeometry(3.4, 0.28, 12, 48), stone, town, 0, 0.8, 0); rim.rotation.x = Math.PI / 2;
  S.waterMat = mat(0x58d0ff, { roughness: 0.15, emissive: 0x1a8fd8, emissiveIntensity: 0.35 });
  const wd = mesh(G.cyl, S.waterMat, town, 0, 0.72, 0); wd.scale.set(3.2, 0.2, 3.2); wd.castShadow = false;
  const pil = mesh(G.cyl, stone, town, 0, 1.8, 0); pil.scale.set(0.42, 2.2, 0.42);
  const bowl = mesh(new THREE.CylinderGeometry(1.5, 0.45, 0.55, 24), stone, town, 0, 3.0, 0);
  const orn = mesh(G.sph, mat(0xffd23f, { roughness: 0.3, metalness: 0.4 }), town, 0, 3.75, 0); orn.scale.setScalar(0.42);
  S.jets = instanced(G.sphLo, mat(0xaeeaff, { roughness: 0.1, emissive: 0x58c8ff, emissiveIntensity: 0.6 }), 110, town);

  // ---------- buildings ----------
  S.windowMat = mat(0x8fd0ff, { roughness: 0.2, emissive: 0xffc860, emissiveIntensity: 0 });
  S.lampMat = mat(0xfff6d8, { roughness: 0.3, emissive: 0xffd77a, emissiveIntensity: 0 });
  const walls = [0xffb3c7, 0xfff1a8, 0xa8e6ff, 0xc9b6ff, 0xb8f5c8, 0xffc99e, 0xfde2ff];
  const roofs = [0xff5d73, 0x7a5cff, 0x2ec4b6, 0xff9f1c, 0xe84393, 0x3d8bff];
  function building(type, wi, ri) {
    const g = new THREE.Group();
    const wall = mat(walls[wi % walls.length]), roof = mat(roofs[ri % roofs.length]);
    const door = mat(0x8a5a3c), trim = mat(0xffffff);
    const win = (x, y, z, s = 1) => { const w = mesh(rbox(1.15 * s, 1.25 * s, 0.2, 0.2), S.windowMat, g, x, y, z); const f = mesh(rbox(1.4 * s, 1.5 * s, 0.12, 0.2), trim, g, x, y, z - 0.06); return w; };
    if (type === 'house') {
      const w = rr(5.5, 7.5), d = rr(5, 6), h = rr(4.2, 6.4), rh = rr(3, 4.2);
      mesh(rbox(w, h, d, 0.6), wall, g, 0, h / 2, 0);
      const rf = mesh(G.cone4, roof, g, 0, h + rh / 2 - 0.15, 0); rf.scale.set(Math.max(w, d) * 0.86, rh, Math.max(w, d) * 0.86); rf.rotation.y = Math.PI / 4;
      mesh(rbox(1.5, 2.4, 0.25, 0.3), door, g, 0, 1.2, d / 2 + 0.03);
      win(-w * 0.28, h * 0.66, d / 2 + 0.05); win(w * 0.28, h * 0.66, d / 2 + 0.05);
      if (h > 5.2) win(0, h * 0.86, d / 2 + 0.05, 0.7);
      const ch = mesh(G.box, wall, g, w * 0.22, h + rh * 0.55, -0.4); ch.scale.set(0.7, 1.6, 0.7);
      g.rotation.z = rr(-0.035, 0.035);
    } else if (type === 'mushroom') {
      const h = rr(3.6, 4.6);
      const stem = mesh(new THREE.CylinderGeometry(2.1, 2.7, h, 24), mat(0xfff4dc), g, 0, h / 2, 0);
      const cap = mesh(new THREE.SphereGeometry(4.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), roof, g, 0, h - 0.3, 0); cap.scale.y = 0.72;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, e = 0.25 + (i % 3) * 0.3;
        const d2 = mesh(G.sph, trim, g, Math.cos(a) * Math.cos(e) * 4.5, h - 0.3 + Math.sin(e) * 4.5 * 0.72, Math.sin(a) * Math.cos(e) * 4.5); d2.scale.set(0.55, 0.3, 0.55); d2.castShadow = false;
      }
      mesh(rbox(1.4, 2.2, 0.3, 0.5), door, g, 0, 1.1, 2.55);
      win(-1.5, h * 0.62, 2.05, 0.75).rotation.y = -0.6; win(1.5, h * 0.62, 2.05, 0.75).rotation.y = 0.6;
    } else if (type === 'tower') {
      const h = rr(10, 12.5);
      mesh(new THREE.CylinderGeometry(2.0, 2.5, h, 24), wall, g, 0, h / 2, 0);
      const rf = mesh(G.cone, roof, g, 0, h + 2.6, 0); rf.scale.set(2.9, 5.4, 2.9);
      const face = mesh(G.cyl, S.lampMat, g, 0, h * 0.78, 2.05); face.scale.set(1.1, 0.15, 1.1); face.rotation.x = Math.PI / 2;
      const hand = mesh(G.box, mat(0x23305a), g, 0, h * 0.78 + 0.3, 2.16); hand.scale.set(0.12, 0.7, 0.05);
      const hand2 = mesh(G.box, mat(0x23305a), g, 0.25, h * 0.78, 2.16); hand2.scale.set(0.5, 0.12, 0.05);
      mesh(rbox(1.4, 2.3, 0.3, 0.4), door, g, 0, 1.15, 2.4);
      win(0, h * 0.45, 2.2, 0.8);
      const tip = mesh(G.sph, glow(0xfff27a), g, 0, h + 5.4, 0); tip.scale.setScalar(0.35);
      g.rotation.z = rr(0.03, 0.07);
    } else { // dome
      const w = rr(6, 7.5), h = rr(3.6, 4.6);
      mesh(rbox(w, h, w * 0.85, 0.8), wall, g, 0, h / 2, 0);
      const dm = mesh(new THREE.SphereGeometry(w * 0.46, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), roof, g, 0, h - 0.1, 0);
      const st = mesh(G.cyl, mat(0x556), g, 0, h + w * 0.46 + 0.6, 0); st.scale.set(0.07, 1.4, 0.07);
      const b = mesh(G.sph, glow(0xff7ad9), g, 0, h + w * 0.46 + 1.4, 0); b.scale.setScalar(0.32);
      mesh(rbox(1.6, 2.3, 0.25, 0.4), door, g, 0, 1.15, w * 0.425 + 0.03);
      win(-w * 0.3, h * 0.62, w * 0.425 + 0.05, 0.9); win(w * 0.3, h * 0.62, w * 0.425 + 0.05, 0.9);
    }
    return g;
  }
  const ring = [
    [158, 25, 'house'], [180, 26, 'mushroom'], [201, 27, 'tower'], [222, 26, 'house'], [243, 27, 'dome'],
    [258, 34, 'mushroom'], [282, 34, 'tower'], [297, 27, 'house'], [318, 26, 'mushroom'], [339, 27, 'dome'], [360, 26, 'house'], [22, 25, 'mushroom'],
    [190, 42, 'house'], [232, 44, 'house'], [310, 44, 'dome'], [345, 43, 'house'], [270, 50, 'house'], [10, 42, 'tower'], [168, 44, 'dome'],
  ];
  S.buildings = [];
  ring.forEach(([deg, r, type], i) => {
    const a = deg * Math.PI / 180, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const b = building(type, i, i + 2); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z);
    if (r > 40) b.scale.setScalar(1.15);
    town.add(b); S.buildings.push({ x, z, r: 5.5 });
  });
  // lamps
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * Math.PI * 2 / 10, x = Math.cos(a) * 13.4, z = Math.sin(a) * 13.4;
    if (z > 3) continue;   // keep the front of the plaza clear for the camera
    if (Math.hypot(x + 13, z + 6) < 6.5 || Math.hypot(x - 9, z + 9) < 4.5) continue;   // shop and TV sight lines
    const p = mesh(G.cyl, mat(0x2f6f73), town, x, 1.7, z); p.scale.set(0.09, 3.4, 0.09);
    const c = mesh(G.sph, S.lampMat, town, x, 3.6, z); c.scale.setScalar(0.36); c.castShadow = false;
    const cap = mesh(G.cone, mat(0x2f6f73), town, x, 4.02, z); cap.scale.set(0.42, 0.3, 0.42);
  }

  // ---------- trees, flowers ----------
  const leafC = [0x4ecb71, 0x38b6a0, 0x7ee081, 0x5fd08a, 0xff9ecb, 0xffd166];
  const leafM = leafC.map(c => mat(c, { roughness: 0.9 })), trunkM = mat(0x9b6b43);
  function tree(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const tr = mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.4, 10), trunkM, g, 0, 1.2, 0);
    const m = pick(leafM);
    const a = mesh(G.sph, m, g, 0, 3.4, 0); a.scale.setScalar(rr(1.5, 1.9));
    const b = mesh(G.sph, m, g, rr(-0.9, 0.9), 2.8, rr(-0.8, 0.8)); b.scale.setScalar(rr(1.0, 1.3));
    const c = mesh(G.sph, m, g, rr(-0.7, 0.7), 4.4, rr(-0.6, 0.6)); c.scale.setScalar(rr(0.9, 1.2));
    scene.add(g); return g;
  }
  const blocked = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 17.5) return true;
    if (Math.abs(x) < 4.5 || Math.abs(z) < 4.5) return true;             // paths
    if (Math.abs(x) < 16 && z > 12) return true;                           // keep the front view open
    if (Math.hypot(x, z - STAGE_Z) < 16) return true;
    if (Math.abs(x) < 14 && z > 60 && z < 140) return true;                 // stage sight line
    for (const b of S.buildings) if (Math.hypot(x - b.x, z - b.z) < b.r + 1.5) return true;
    return false;
  };
  let placed = 0, guard = 0;
  while (placed < 90 && guard++ < 3000) {
    const a = R() * Math.PI * 2, r = rr(18, 150), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    tree(x, z, rr(0.85, 1.5)); placed++;
  }
  {
    const fl = instanced(G.sphLo, mat(0xffffff, { roughness: 0.8 }), 900, scene);
    const fc = [0xff6b9d, 0xfff06a, 0xffffff, 0xc59bff, 0xff9a4d, 0x7fd8ff];
    let i = 0, gd = 0;
    while (i < 900 && gd++ < 20000) {
      const a = R() * Math.PI * 2, r = rr(16, 120), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x, z) < 16 || (Math.abs(x) < 3 || Math.abs(z) < 3)) continue;
      fl.setAt(i, x, 0.1, z, rr(0.07, 0.12), pick(fc)); i++;
    }
    fl.done();
  }

  // ---------- hills, mountains ----------
  const hillM = [mat(0x74d268, { roughness: 1 }), mat(0x62c777, { roughness: 1 }), mat(0x8fe07a, { roughness: 1 })];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + rr(-0.15, 0.15), r = rr(170, 260);
    if (Math.abs(Math.cos(a) * r - MX) < 110 && Math.abs(Math.sin(a) * r) < 110) continue;
    const h = mesh(G.sph, hillM[i % 3], scene, Math.cos(a) * r, -8, Math.sin(a) * r); h.scale.set(rr(50, 90), rr(22, 40), rr(50, 90)); h.castShadow = false;
  }
  const mtM = [mat(0x8d8fe0, { roughness: 1 }), mat(0x7a82d6, { roughness: 1 }), mat(0x9fa6ee, { roughness: 1 })], snowM = mat(0xffffff, { roughness: 0.9 });
  function mountain(x, z, r, h, i = 0) {
    const m = mesh(G.cone, mtM[i % 3], scene, x, h / 2 - 2, z); m.scale.set(r, h, r); m.castShadow = false;
    const s = mesh(G.cone, snowM, scene, x, h - 2 - h * 0.16, z); s.scale.set(r * 0.33, h * 0.32, r * 0.33); s.castShadow = false;
  }
  for (let i = 0; i < 13; i++) {
    const a = (195 + i * 13 + rr(-4, 4)) * Math.PI / 180, r = rr(380, 470);
    mountain(Math.cos(a) * r, Math.sin(a) * r, rr(70, 110), rr(110, 190), i);
  }
  // mission backdrop
  mountain(MX + 30, -95, 75, 150, 0); mountain(MX - 55, -120, 80, 175, 1); mountain(MX + 110, -70, 70, 130, 2); mountain(MX - 120, -70, 60, 110, 2);

  // ---------- clouds, rainbow ----------
  S.clouds = [];
  const cloudM = mat(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false });
  S.cloudMat = cloudM;
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group();
    const a = R() * Math.PI * 2, r = rr(90, 420);
    g.position.set(Math.cos(a) * r, rr(55, 110), Math.sin(a) * r);
    const n = 4 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) { const s = mesh(G.sphLo, cloudM, g, (k - n / 2) * 7 + rr(-2, 2), rr(-1.5, 2.5), rr(-3, 3)); s.scale.set(rr(6, 10), rr(4.5, 6.5), rr(5, 8)); s.castShadow = false; s.receiveShadow = false; }
    g.userData.x0 = g.position.x; scene.add(g); S.clouds.push(g);
  }
  S.rainbow = new THREE.Group(); S.rainbowMats = [];
  [0xff4d6d, 0xff9f1c, 0xffe14d, 0x4ade80, 0x4d9bff, 0xa66bff].forEach((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, fog: false, depthWrite: false, toneMapped: false });
    const t = new THREE.Mesh(new THREE.TorusGeometry(210 - i * 5, 2.6, 6, 96, Math.PI), m); S.rainbow.add(t); S.rainbowMats.push(m);
  });
  S.rainbow.position.set(-60, -12, -520); S.rainbow.rotation.y = 0.25; scene.add(S.rainbow);

  // ---------- starter stage ----------
  const st = new THREE.Group(); st.position.set(0, 0, STAGE_Z); scene.add(st); S.stage = st;
  const plat = mesh(G.cyl, mat(0xfff3d1), st, 0, 0.25, 0); plat.scale.set(8.5, 0.5, 8.5);
  const pr = mesh(new THREE.TorusGeometry(8.5, 0.22, 10, 64), mat(0xff9f1c), st, 0, 0.5, 0); pr.rotation.x = Math.PI / 2;
  S.pedestals = [];
  [[-3.7, 0x9be7df], [0, 0xffd9a3], [3.7, 0xffc4dc]].forEach(([x, c]) => {
    const p = mesh(G.cyl, mat(c), st, x, 0.95, 0); p.scale.set(1.45, 0.9, 1.45); S.pedestals.push(p);
    const tr = mesh(new THREE.TorusGeometry(1.45, 0.1, 8, 40), mat(0xffffff), st, x, 1.4, 0); tr.rotation.x = Math.PI / 2;
  });
  S.pickRing = mesh(new THREE.TorusGeometry(1.62, 0.13, 10, 48), glow(new THREE.Color(0xffe14d).multiplyScalar(1.8)), st, 0, 1.42, 0); S.pickRing.rotation.x = Math.PI / 2; S.pickRing.castShadow = false;
  [[-7, -3], [7, -3]].forEach(([x, z], k) => {
    [0xff5d73, 0x4d9bff, 0xffd23f].forEach((c, i) => {
      const bx = x + (i - 1) * 0.9, by = 4.6 + (i % 2) * 0.8;
      const b = mesh(G.sph, mat(c, { roughness: 0.25 }), st, bx, by, z); b.scale.set(0.62, 0.74, 0.62);
      const s = mesh(G.cyl, mat(0xffffff), st, (bx + x) / 2, by / 2 + 0.2, z); s.scale.set(0.02, by - 0.6, 0.02); s.rotation.z = -(bx - x) / (by - 0.4); s.castShadow = false;
    });
  });

  // ---------- shop ----------
  const shop = new THREE.Group(); shop.position.set(-13, 0, -6); town.add(shop); S.shop = shop;
  const wood = mat(0xc98b52), wood2 = mat(0xa86c3a);
  mesh(rbox(6.4, 1.15, 1.5, 0.15), wood, shop, 0, 0.58, 0);
  mesh(rbox(6.8, 0.16, 1.8, 0.06), wood2, shop, 0, 1.2, 0);
  for (const sx of [-3.1, 3.1]) for (const sz of [-1.6, 0.7]) { const p = mesh(G.cyl, wood2, shop, sx, 1.9, sz); p.scale.set(0.1, 3.8, 0.1); }
  for (let i = 0; i < 9; i++) { const a = mesh(G.box, mat(i % 2 ? 0xffffff : 0xff5d73), shop, -3.2 + i * 0.8, 3.75, -0.2); a.scale.set(0.8, 0.12, 3.2); a.rotation.x = 0.3; }
  const sign = textPlane('SHOP', 2.6, 0.9, { bg: '#fff6d8', fg: '#d4572a', size: 92 }); sign.position.set(0, 4.75, 0.9); shop.add(sign);
  const signB = mesh(rbox(2.9, 1.15, 0.14, 0.1), wood2, shop, 0, 4.75, 0.8);
  // goods: munch (donut), soap, ball
  S.goods = [];
  const donut = new THREE.Group(); donut.position.set(-1.9, 1.62, 0.15); shop.add(donut);
  const dn = mesh(new THREE.TorusGeometry(0.26, 0.15, 12, 24), mat(0xff8fc7, { roughness: 0.4 }), donut); dn.rotation.x = Math.PI / 2 - 0.5;
  const soap = mesh(rbox(0.62, 0.3, 0.42, 0.1), mat(0x9fe0ff, { roughness: 0.3 }), shop, 0, 1.44, 0.15);
  const ball = mesh(G.sph, mat(0xff5d73, { roughness: 0.3 }), shop, 1.9, 1.63, 0.15); ball.scale.setScalar(0.34);
  const band = mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), mat(0xffe14d), shop, 1.9, 1.63, 0.15); band.rotation.x = Math.PI / 2;
  S.goods = [donut, soap, ball];

  // ---------- town TV ----------
  const tv = new THREE.Group(); tv.position.set(9, 0, -9); tv.rotation.y = -0.45; town.add(tv); S.tv = tv;
  const pole = mesh(G.cyl, mat(0x55608a), tv, 0, 1.2, 0); pole.scale.set(0.16, 2.4, 0.16);
  const foot = mesh(G.cyl, mat(0x55608a), tv, 0, 0.12, 0); foot.scale.set(0.9, 0.24, 0.9);
  mesh(rbox(4.9, 3.1, 0.5, 0.3), mat(0x39427a), tv, 0, 3.7, 0);
  for (const s of [-1, 1]) { const an = mesh(G.cyl, mat(0x55608a), tv, 0.6 * s, 5.7, 0); an.scale.set(0.04, 1.3, 0.04); an.rotation.z = -0.45 * s; const tip = mesh(G.sph, glow(0xff5d73), tv, 0.88 * s, 6.3, 0); tip.scale.setScalar(0.12); }
  const idle = textPlane('', 4.3, 2.5, {
    basic: true, draw: (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fd0ff'); g.addColorStop(1, '#b7f0c0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.font = '700 78px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MONSTER TV', w / 2, h * 0.42);
      x.font = '600 40px Fredoka'; x.fillStyle = '#23305a'; x.fillText('Sunny, with a chance of pie', w / 2, h * 0.72);
    },
  });
  idle.position.set(0, 3.7, 0.27); tv.add(idle); S.tvIdle = idle;
  const news = textPlane('', 4.3, 2.5, {
    basic: true, draw: (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b2f7a'); g.addColorStop(1, '#5b3fa8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      // mountain + den
      x.fillStyle = '#8f96ea'; x.beginPath(); x.moveTo(w * 0.52, h * 0.78); x.lineTo(w * 0.74, h * 0.2); x.lineTo(w * 0.98, h * 0.78); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * 0.69, h * 0.335); x.lineTo(w * 0.74, h * 0.2); x.lineTo(w * 0.795, h * 0.335); x.fill();
      x.fillStyle = '#ffb347'; x.beginPath(); x.arc(w * 0.75, h * 0.7, h * 0.09, Math.PI, 0); x.fill();
      // anchor monster
      x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(w * 0.24, h * 0.56, h * 0.26, h * 0.3, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * 0.24 + s * h * 0.1, h * 0.46, h * 0.075, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#1b1b2f'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * 0.24 + s * h * 0.1, h * 0.47, h * 0.035, 0, Math.PI * 2); x.fill(); }
      x.beginPath(); x.ellipse(w * 0.24, h * 0.64, h * 0.07, h * 0.05, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, w, h * 0.17);
      x.fillStyle = '#fff'; x.font = '700 44px Fredoka'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('MONSTER NEWS  \u2022  LIVE', w * 0.04, h * 0.09);
      x.fillStyle = '#ffe14d'; x.fillRect(0, h * 0.8, w, h * 0.2);
      x.fillStyle = '#23305a'; x.font = '700 42px Fredoka'; x.textAlign = 'center'; x.fillText('BABY MONSTERS TAKEN!', w / 2, h * 0.905);
    },
  });
  news.position.set(0, 3.7, 0.28); tv.add(news); S.tvNews = news;
  S.tvRing = mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 40), glow(0xffe14d, { transparent: true }), tv, 0, 0.2, 0); S.tvRing.rotation.x = Math.PI / 2; S.tvRing.castShadow = false;

  // ---------- mountain mission area ----------
  const mt = new THREE.Group(); mt.position.set(MX, 0, 0); scene.add(mt); S.mt = mt;
  const snowG = mesh(new THREE.CircleGeometry(95, 48), mat(0xeef6ff, { roughness: 0.95 }), mt, 0, 0.08, 0); snowG.rotation.x = -Math.PI / 2; snowG.castShadow = false;
  const trail = mesh(new THREE.PlaneGeometry(6, 60), mat(0xd9e4f5, { roughness: 1 }), mt, -18, 0.11, 12); trail.rotation.x = -Math.PI / 2; trail.rotation.z = -1.05; trail.castShadow = false;
  const pineM = mat(0x2f8f7b, { roughness: 0.9 }), rockM = mat(0x8e94b8, { roughness: 0.95 });
  function pine(x, z, s) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); mt.add(g);
    mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 8), trunkM, g, 0, 0.7, 0);
    for (let i = 0; i < 3; i++) { const c = mesh(G.cone, pineM, g, 0, 1.9 + i * 1.1, 0); c.scale.set(1.5 - i * 0.35, 1.7, 1.5 - i * 0.35); }
    const cap = mesh(G.cone, snowM, g, 0, 4.72, 0); cap.scale.set(0.5, 0.7, 0.5);
  }
  let pc = 0, pg = 0;
  while (pc < 46 && pg++ < 2000) {
    const x = rr(-70, 70), z = rr(-50, 40);
    if (Math.abs(z - 3) < 7 && x > -22 && x < 24) continue;        // action corridor
    if (z > 4 && Math.abs(x) < 26) continue;                         // camera side
    if (Math.hypot(x - 16, z + 8) < 11) continue;                    // den
    pine(x, z, rr(0.9, 1.7)); pc++;
  }
  for (let i = 0; i < 26; i++) {
    const x = rr(-60, 60), z = rr(-40, 30);
    if (Math.abs(z - 3) < 5 && x > -22 && x < 22) continue;
    if (z > 5 && Math.abs(x) < 24) continue;
    const r = mesh(new THREE.DodecahedronGeometry(1, 0), rockM, mt, x, 0.3, z); r.scale.set(rr(0.6, 1.8), rr(0.5, 1.3), rr(0.6, 1.6)); r.rotation.set(R(), R(), R());
  }
  // den: rock dome with a glowing doorway
  const den = new THREE.Group(); den.position.set(17, 0, -9); mt.add(den); S.den = den;
  const dome = mesh(G.sph, mat(0x6d6a9c, { roughness: 1 }), den, 0, 0, 0); dome.scale.set(8.5, 7, 7.5);
  const dome2 = mesh(G.sph, mat(0x5f5c8e, { roughness: 1 }), den, -6, 0, -1); dome2.scale.set(5, 4.2, 5);
  const capS = mesh(G.sph, snowM, den, 0, 5.2, 0); capS.scale.set(5.2, 2.2, 4.6);
  const door = mesh(rbox(3.6, 4.6, 0.6, 1.2), mat(0x1c1230), den, -2.2, 1.9, 6.6); door.rotation.y = -0.25;
  S.denGlow = mesh(rbox(2.8, 3.8, 0.4, 1.0), glow(0xff9a3c), den, -2.2, 1.8, 6.78); S.denGlow.rotation.y = -0.25; S.denGlow.castShadow = false;
  for (const s of [-1, 1]) {
    const p = mesh(G.cyl, wood2, den, -2.2 + s * 2.7, 1.2, 7.2); p.scale.set(0.1, 2.4, 0.1);
    const f = mesh(G.sph, glow(0xffb347), den, -2.2 + s * 2.7, 2.6, 7.2); f.scale.set(0.24, 0.36, 0.24);
  }
  // cage
  const cage = new THREE.Group(); cage.position.set(8.4, 0, 2.6); mt.add(cage); S.cage = cage;
  const gold = mat(0xe3b94a, { roughness: 0.35, metalness: 0.6 });
  const cb = mesh(G.cyl, gold, cage, 0, 0.14, 0); cb.scale.set(1.65, 0.28, 1.65);
  S.cageTop = new THREE.Group(); cage.add(S.cageTop);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const b = mesh(G.cyl, gold, S.cageTop, Math.cos(a) * 1.5, 1.55, Math.sin(a) * 1.5); b.scale.set(0.05, 2.6, 0.05); }
  const ct = mesh(G.cyl, gold, S.cageTop, 0, 2.9, 0); ct.scale.set(1.65, 0.16, 1.65);
  const cc = mesh(G.cone, gold, S.cageTop, 0, 3.4, 0); cc.scale.set(1.2, 0.9, 1.2);

  // ---------- weather particles ----------
  {
    const n = 900, pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.rainMat = new THREE.LineBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0, depthWrite: false });
    S.rain = new THREE.LineSegments(g, S.rainMat); S.rain.frustumCulled = false; scene.add(S.rain);
    S.rainSeed = Array.from({ length: n }, () => [R(), R(), R(), rr(0.8, 1.2)]);
  }
  {
    const n = 1600, pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const fx = fc.getContext('2d');
    const gr = fx.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    fx.fillStyle = gr; fx.fillRect(0, 0, 64, 64);
    S.snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, map: new THREE.CanvasTexture(fc), transparent: true, opacity: 0, depthWrite: false, fog: false });
    S.snow = new THREE.Points(g, S.snowMat); S.snow.frustumCulled = false; scene.add(S.snow);
    S.snowSeed = Array.from({ length: n }, () => [R(), R(), R(), rr(0.7, 1.3), R() * 6.28]);
  }
  return S;
}
