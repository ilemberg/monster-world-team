import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  W, H, clamp, lerp, seg, sstep, eio, eout, backOut, pulse, rng, kf, V, mat, glow, mesh, G,
  makeMonster, poseMonster, place, faceTo, makeKid, poseKid, instanced,
} from './core.js';
import { buildWorld, STAGE_Z, MX } from './world.js';
import { makeUI, mathCard, hintCard, streakCard, picCard, tileCard } from './ui.js';

const PI = Math.PI;
const FREEZES = [[38.5, 44.5], [48, 52.6], [73.5, 79.5], [80.5, 85.5], [104.5, 108.6]];
function worldTime(t) { let w = t; for (const [a, b] of FREEZES) w -= clamp(t - a, 0, b - a); return w; }
function frozenAmt(t) { let f = 0; for (const [a, b] of FREEZES) f = Math.max(f, pulse(t, a, b, 0.25)); return f; }
const arc = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + h * 4 * u * (1 - u), lerp(a[2], b[2], u)];
const env2 = (t, a, b, f = 0.3) => pulse(t, a, b, f);

async function init() {
  await Promise.all(['700 60px Fredoka', '600 30px Fredoka', '500 30px Fredoka'].map(f => document.fonts.load(f)));
  await document.fonts.ready;

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  document.getElementById('gl').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe6ff, 160, 1100);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.5, 5000);
  const S = buildWorld(scene);

  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.38, 0.55, 1.12);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const ui = makeUI();
  const dyn = [];
  const D = o => { dyn.push(o.g || o); scene.add(o.g || o); return o; };

  // ---------- actors ----------
  const kid = D(makeKid({ shirt: 0x2f9bff, pants: 0x39457f, hair: 0x5a3a22, pack: 0xffc928 }));
  const kid2 = D(makeKid({ shirt: 0x37c871, pants: 0x6b4a8c, hair: 0xe8b657, pack: 0xff7a59, hairTuft: true, skin: 0xf6c9a4 }));
  const ghost = D(makeKid({ ghost: true }));
  const bolt = D(makeMonster({ color: 0x2ec4b6, eyes: 1, top: 'antenna', size: 0.78 }));
  const mango = D(makeMonster({ color: 0xff9f1c, eyes: 2, top: 'horns', spots: true, size: 0.78 }));
  const pip = D(makeMonster({ color: 0xff7eb6, eyes: 3, top: 'ears', size: 0.78 }));
  const rival = D(makeMonster({ color: 0x8b6cff, eyes: 2, top: 'horns', hornColor: 0xffe14d, size: 1.05, spots: true }));
  const splash = D(makeMonster({ color: 0x4d9bff, eyes: 1, top: 'tuft', size: 0.92 }));
  const greeter = D(makeMonster({ color: 0xffd23f, eyes: 2, top: 'ears', size: 0.95 }));
  const keeper = D(makeMonster({ color: 0x4ecb71, eyes: 3, top: 'antenna', size: 1.05, tipColor: 0xff7ad9 }));
  const villain = D(makeMonster({ color: 0x57428f, belly: 0x9a86d8, eyes: 2, brows: true, top: 'horns', hornColor: 0xff6a4d, hornSize: 1.6, wings: true, size: 2.3, wide: 1.08 }));
  const babies = [
    D(makeMonster({ color: 0xffb3d1, eyes: 2, top: 'ears', size: 0.34 })),
    D(makeMonster({ color: 0x9cf0cf, eyes: 1, top: 'antenna', size: 0.34 })),
    D(makeMonster({ color: 0xc9b6ff, eyes: 2, top: 'tuft', size: 0.34 })),
  ];
  const cr = rng(5);
  const crowdCols = [0xff7a59, 0x7fd8ff, 0xb388ff, 0xff9ecb, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xfda4af, 0x93c5fd];
  const tops = ['horns', 'antenna', 'ears', 'tuft'];
  const crowd = crowdCols.map((c, i) => {
    const m = makeMonster({ color: c, eyes: 1 + (i % 3), top: tops[i % 4], size: lerp(0.7, 1.1, cr()), spots: i % 2 === 0 });
    scene.add(m.g);
    const inner = i < 4;
    m.walk = inner
      ? { r: 6.3 + (i % 2) * 1.5, a0: lerp(3.0, 4.6, cr()), span: lerp(0.5, 0.9, cr()), sp: lerp(0.18, 0.3, cr()), ph: cr() * 6 }
      : { r: 18.5 + (i % 3) * 1.4, a0: lerp(3.6, 5.8, i / 10), span: lerp(0.25, 0.5, cr()), sp: lerp(0.1, 0.18, cr()), ph: cr() * 6 };
    return m;
  });

  // ---------- props ----------
  function makePie() {
    const g = new THREE.Group();
    const tin = mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.14, 20), mat(0xc9d2e3, { metalness: 0.5, roughness: 0.4 }), g);
    const cr2 = mesh(G.sph, mat(0xfffdf5, { roughness: 0.6 }), g, 0, 0.12, 0); cr2.scale.set(0.37, 0.22, 0.37);
    const ch = mesh(G.sph, mat(0xff3b5c, { roughness: 0.3 }), g, 0, 0.36, 0); ch.scale.setScalar(0.09);
    return D(g);
  }
  const pie = makePie(), pie2 = makePie();
  const balloon = D(new THREE.Group()); { const b = mesh(G.sph, mat(0x35a7ff, { roughness: 0.2 }), balloon); b.scale.set(0.32, 0.4, 0.32); const k = mesh(G.cone, mat(0x35a7ff), balloon, 0, -0.42, 0); k.scale.set(0.07, 0.12, 0.07); }
  const star = D(new THREE.Group()); { const s = mesh(G.sph, glow(new THREE.Color(0xffe14d).multiplyScalar(2.2)), star); s.scale.setScalar(0.24); s.castShadow = false; for (let i = 1; i <= 3; i++) { const q = mesh(G.sph, glow(new THREE.Color(0xfff3a0).multiplyScalar(1.6)), star, -i * 0.22, 0, 0); q.scale.setScalar(0.16 - i * 0.03); q.castShadow = false; } }
  const blobs = instanced(G.sphLo, mat(0xfffdf5, { roughness: 0.6 }), 18, scene); D(blobs);
  const drops = instanced(G.sphLo, mat(0x49b3ff, { roughness: 0.15, emissive: 0x1a78d8, emissiveIntensity: 0.4 }), 26, scene); D(drops);
  const coinsFx = instanced(new THREE.CylinderGeometry(1, 1, 0.25, 16), mat(0xffc928, { metalness: 0.6, roughness: 0.3, emissive: 0xb37a00, emissiveIntensity: 0.5 }), 16, scene); D(coinsFx);
  const sparks = instanced(G.sphLo, glow(new THREE.Color(0xfff07a).multiplyScalar(2.2)), 36, scene); D(sparks);
  const fire = instanced(G.sphLo, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.92 }), 90, scene); D(fire);
  const shield = D(mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x66d0ff).multiplyScalar(1.3), transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false }), null)); shield.castShadow = false; shield.receiveShadow = false;
  const munch = D(new THREE.Group()); { const d = mesh(new THREE.TorusGeometry(0.26, 0.15, 12, 24), mat(0xff8fc7, { roughness: 0.4 }), munch); d.rotation.x = PI / 2 - 0.5; }
  const chevGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.55, -0.35); s.lineTo(0, 0.2); s.lineTo(0.55, -0.35); s.lineTo(0.55, -0.02); s.lineTo(0, 0.55); s.lineTo(-0.55, -0.02); s.closePath(); return new THREE.ShapeGeometry(s); })();
  const chevs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(chevGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe14d).multiplyScalar(1.6), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -PI / 2; return D(m); });
  const babyRing = D(mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 32), glow(new THREE.Color(0xffe14d).multiplyScalar(1.8)), null)); babyRing.rotation.x = PI / 2; babyRing.castShadow = false;

  // ---------- camera state ----------
  const camPos = V(0, 10, 30), camTgt = V(0, 2, 0); let fov = 40;
  const setCam = (p, q, f = 40) => { camPos.set(p[0], p[1], p[2]); camTgt.set(q[0], q[1], q[2]); fov = f; };

  // ---------- small fx helpers ----------
  function burst(im, n, o, tau, { speed = 3.2, grav = 7, size = 0.14, up = 2.4, seed = 0 } = {}) {
    im.visible = tau > 0 && tau < 1.4;
    if (!im.visible) return;
    const r = rng(77 + seed);
    for (let i = 0; i < im.count; i++) {
      if (i >= n) { im.setAt(i, 0, -50, 0, 0.001); continue; }
      const a = r() * PI * 2, e = r(), sp = speed * (0.5 + r());
      const x = o[0] + Math.cos(a) * sp * tau * (1 - e * 0.5), z = o[2] + Math.sin(a) * sp * tau * 0.6;
      const y = Math.max(0.1, o[1] + (up * (0.4 + e)) * tau - grav * tau * tau * 0.5);
      im.setAt(i, x, y, z, size * (0.6 + r() * 0.8) * (1 - sstep(1.0, 1.4, tau)));
    }
    im.done();
  }
  function hearts(key, emoji, o, t, t0, n = 3, dur = 2.2) {
    for (let i = 0; i < n; i++) {
      const u = seg(t, t0 + i * 0.35, t0 + i * 0.35 + dur);
      if (u <= 0 || u >= 1) continue;
      ui.lab(key + i, 'emo', emoji, V(o[0] + Math.sin(i * 2.1 + u * 4) * 0.35 + (i - 1) * 0.3, o[1] + u * 1.6, o[2]), Math.sin(u * PI));
    }
  }
  function meter(key, pos, val, op, dx = 0) {
    ui.lab(key, 'meter', `Giggle meter<div class="bar"><i style="width:${Math.round(val * 100)}%"></i></div>`, pos, op, { dx });
  }
  function petOnBack(k, pet, tAnim) {
    const ry = k.g.rotation.y, p = k.g.position;
    const ox = 0.0, oy = 1.5, oz = -0.52;
    place(pet, p.x + Math.sin(ry) * oz + Math.cos(ry) * ox, p.y + oy + k.inner.position.y, p.z + Math.cos(ry) * oz - Math.sin(ry) * ox, ry + PI, 0.3);
    poseMonster(pet, tAnim, {});
  }
  const caps = (t, list) => { for (const [a, b, text] of list) { const o = pulse(t, a, b, 0.3); if (o > 0) ui.caption(text, o); } };
  const hop = (ph, h = 0.22) => Math.abs(Math.sin(ph)) * h;

  // ================= environment =================
  const SKY = [
    [0, { top: 0x6f9dff, bot: 0xffc79e, sun: 0xffcf9a, si: 2.4, hemi: 0.85, night: 0, el: 0.2, az: 1.0 }],
    [7, { top: 0x3b8cff, bot: 0xc6ebff, sun: 0xfff3dc, si: 3.0, hemi: 1.05, night: 0, el: 0.62, az: 0.7 }],
    [88, { top: 0x3b8cff, bot: 0xc6ebff, sun: 0xfff3dc, si: 3.0, hemi: 1.05, night: 0, el: 0.62, az: 0.7 }],
    [91.5, { top: 0x5a55c8, bot: 0xff9d78, sun: 0xff9a5a, si: 2.1, hemi: 0.85, night: 0.4, el: 0.2, az: -0.9 }],
    [95, { top: 0x0e1850, bot: 0x33479a, sun: 0xa9c0ff, si: 1.25, hemi: 0.7, night: 1, el: 0.6, az: -0.5 }],
    [109, { top: 0x0e1850, bot: 0x33479a, sun: 0xa9c0ff, si: 1.25, hemi: 0.7, night: 1, el: 0.6, az: -0.5 }],
    [114, { top: 0x5a7ae0, bot: 0xffb5c6, sun: 0xffc2a2, si: 2.1, hemi: 0.9, night: 0.15, el: 0.22, az: 1.0 }],
    [120, { top: 0x4a94ff, bot: 0xffdcc4, sun: 0xffe2c0, si: 2.6, hemi: 1.0, night: 0, el: 0.36, az: 1.0 }],
  ];
  const cA = new THREE.Color(), cB = new THREE.Color(), white = new THREE.Color(0xffffff), nightCloud = new THREE.Color(0x6a78c0), grassC = new THREE.Color(0x8fd07a);
  const sunDir = V(0, 1, 0);
  function skyAt(t) {
    let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++;
    const [t0, a] = SKY[i], [t1, b] = SKY[i + 1]; const u = eio(clamp((t - t0) / (t1 - t0)));
    const L = k => lerp(a[k], b[k], u);
    return { top: cA.set(a.top).lerp(cB.set(b.top), u).clone(), bot: cA.set(a.bot).lerp(cB.set(b.bot), u).clone(), sun: cA.set(a.sun).lerp(cB.set(b.sun), u).clone(), si: L('si'), hemi: L('hemi'), night: L('night'), el: L('el'), az: L('az') };
  }
  function env(t, wt) {
    const k = skyAt(t);
    S.skyMat.uniforms.top.value.copy(k.top); S.skyMat.uniforms.bottom.value.copy(k.bot);
    scene.fog.color.copy(k.bot);
    S.hemi.color.copy(k.top).lerp(white, 0.55); S.hemi.groundColor.copy(grassC).lerp(k.bot, 0.4); S.hemi.intensity = k.hemi;
    const ea = k.el * 1.25;
    sunDir.set(Math.cos(ea) * Math.sin(k.az), Math.sin(ea), Math.cos(ea) * Math.cos(k.az));
    S.dir.color.copy(k.sun); S.dir.intensity = k.si;
    S.dir.target.position.set(camTgt.x, 0, camTgt.z);
    S.dir.position.copy(S.dir.target.position).addScaledVector(sunDir, 130);
    S.dir.target.updateMatrixWorld();
    const n = k.night;
    S.sun.visible = n < 0.6; S.moon.visible = n > 0.5;
    S.sun.position.copy(camPos).addScaledVector(sunDir, 1700); S.sun.material.color.copy(k.sun).multiplyScalar(2.6);
    S.moon.position.copy(camPos).add(V(-500, 900, -1300)); S.moon.material.opacity = sstep(0.5, 0.9, n); S.moon.material.color.set(0xeef3ff).multiplyScalar(1.5);
    S.sky.position.copy(camPos); S.stars.position.copy(camPos);
    S.starMat.opacity = sstep(0.4, 1, n);
    S.windowMat.emissiveIntensity = n * 2.6; S.lampMat.emissiveIntensity = n * 4;
    S.cloudMat.color.copy(white).lerp(nightCloud, n); S.cloudMat.emissiveIntensity = lerp(0.25, 0.04, n);
    for (const c of S.clouds) c.position.x = c.userData.x0 + wt * 1.3;
    const rb = (1 - sstep(86, 90, t)) * sstep(0.5, 5, t);
    S.rainbow.visible = rb > 0.01; S.rainbowMats.forEach(m => (m.opacity = 0.5 * rb));
    renderer.toneMappingExposure = lerp(1.0, 1.25, n);
    // fountain
    for (let i = 0; i < S.jets.count; i++) {
      const u = (wt * 0.75 + i / S.jets.count * 7.31) % 1, a = i * 2.399;
      const rad = 0.2 + 2.3 * u;
      S.jets.setAt(i, Math.cos(a) * rad, 3.25 + 2.3 * u - 4.75 * u * u, Math.sin(a) * rad, 0.07 + 0.05 * u);
    }
    S.jets.done();
    // crowd
    for (const m of crowd) {
      const w = m.walk, sw = Math.sin(wt * w.sp + w.ph), cw = Math.cos(wt * w.sp + w.ph);
      const a = w.a0 + sw * w.span, x = Math.cos(a) * w.r, z = Math.sin(a) * w.r;
      const dirSign = cw >= 0 ? 1 : -1;
      m.g.position.set(x, 0, z);
      m.g.rotation.y = Math.atan2(-Math.sin(a) * dirSign, Math.cos(a) * dirSign);
      const moving = Math.abs(cw);
      poseMonster(m, wt, { hop: hop(wt * 5 + w.ph, 0.2 * moving), wave: 0 });
    }
    // rain
    const rainOp = t > 91.5 && t < 98 ? kf(t, [[91.5, 0], [94, 0.55], [97.9, 0.55], [98, 0]]) : 0;
    S.rainMat.opacity = rainOp; S.rain.visible = rainOp > 0.01;
    if (S.rain.visible) {
      const p = S.rain.geometry.attributes.position.array;
      S.rainSeed.forEach((s, i) => {
        const x = camTgt.x + (s[0] - 0.5) * 60, z = camTgt.z + (s[2] - 0.5) * 60 + 4;
        const y = 28 - ((s[1] * 28 + wt * 24 * s[3]) % 28);
        p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + 0.18; p[i * 6 + 4] = y - 1.2; p[i * 6 + 5] = z;
      });
      S.rain.geometry.attributes.position.needsUpdate = true;
    }
    // snow
    const snowOp = t >= 98 ? 0.95 : 0;
    S.snowMat.opacity = snowOp; S.snow.visible = snowOp > 0;
    if (S.snow.visible) {
      const p = S.snow.geometry.attributes.position.array;
      S.snowSeed.forEach((s, i) => {
        p[i * 3] = camTgt.x + (s[0] - 0.5) * 70 + Math.sin(wt * 0.8 + s[4]) * 0.9;
        p[i * 3 + 1] = 30 - ((s[1] * 30 + wt * 2.4 * s[3]) % 30);
        p[i * 3 + 2] = camTgt.z + (s[2] - 0.5) * 50 + 4;
      });
      S.snow.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ================= segments =================
  function hud(t, coins, stage, o = {}) {
    ui.coins(coins, 1); ui.pet(stage, 1);
    ui.help(1, o.press || 0);
  }

  function segTitle(t) {
    const p = kf(t, [[0, [72, 54, 98]], [6, [32, 22, 54]]], eio);
    setCam(p, [0, 4, 0], 42);
    ui.title(pulse(t, 0.3, 5.75, 0.6));
  }

  function segPick(t, wt) {
    const z0 = STAGE_Z;
    const p = kf(t, [[6, [0, 4.6, z0 + 16]], [13, [0.3, 3.8, z0 + 12.5]], [16, [1.7, 3.7, z0 + 14.5]], [18, [1.9, 3.6, z0 + 14]]], eio);
    const tg = kf(t, [[13, [0, 2.4, z0]], [16, [1.6, 2.3, z0]]], eio);
    setCam(p, tg, 38);
    const ringX = kf(t, [[6, 0], [7.8, 0], [8.4, -3.7], [9.6, -3.7], [10.2, 3.7], [11.4, 3.7], [12, 0], [18, 0]], eio);
    const picked = t >= 13;
    S.pickRing.visible = t < 15.3; S.pickRing.position.x = ringX; S.pickRing.scale.setScalar(1 + 0.08 * Math.sin(t * 8) + (picked ? 0.25 * pulse(t, 13, 13.8, 0.2) : 0));
    const st = [[bolt, -3.7, 'Bolt'], [mango, 0, 'Mango'], [pip, 3.7, 'Pip']];
    st.forEach(([m, x, name], i) => {
      const under = Math.abs(ringX - x) < 0.6 && t > 7 && t < 13;
      let y = 1.4, ry = 0, sc = 0.78, xx = x, zz = z0;
      let hp = hop(t * 3 + i * 1.3, under ? 0.3 : 0.1), wave = under ? 1 : 0;
      if (i === 1 && picked) {
        hp = 1.7 * Math.sin(PI * seg(t, 13, 13.9)); ry = PI * 2 * eio(seg(t, 13, 13.9)); wave = t < 15.2 ? 1 : 0;
        if (t >= 15.4) return;                    // leaps to the backpack (handled below)
      }
      if (i !== 1 && picked) wave = pulse(t, 13.2, 15.2, 0.3);
      place(m, xx, y, zz, ry, sc); poseMonster(m, t, { hop: hp, wave });
      ui.lab('nm' + i, 'name', name, V(x, 0.55, z0 + 1.7), pulse(t, 6.9, 15.2, 0.3));
    });
    if (picked) hearts('ph', '💛', [0, 3.2, z0], t, 13.1, 3, 2);
    // kid arrives
    if (t >= 13.6) {
      const kx = kf(t, [[13.6, 10.5], [15.2, 6.2]], eout);
      const ry = kf(t, [[13.6, -PI / 2], [15.2, -PI / 2], [15.6, -1.1], [16.7, -1.1], [17.5, -3.6]], eio);
      place(kid, kx, 0.5, z0 + 2.4, ry);
      poseKid(kid, t, { walk: t < 15.2 ? 1 : 0, phase: (10.5 - kx) * 3.4, armsUp: pulse(t, 16.6, 17.4, 0.25) * 0.9, headTurn: kf(t, [[17.1, 0], [17.6, -1.0]], eio) });
      if (t >= 15.4) {
        const u = eio(seg(t, 15.4, 16.6));
        if (u < 1) {
          const ry0 = kid.g.rotation.y, bx = 6.2 + Math.sin(ry0) * -0.52, bz = z0 + 2.4 + Math.cos(ry0) * -0.52;
          const q = arc([0, 1.4, z0], [bx, 2.0, bz], u, 2.4);
          place(mango, q[0], q[1], q[2], u * PI * 2, lerp(0.78, 0.3, u)); poseMonster(mango, t, { wave: 1 });
        } else petOnBack(kid, mango, t);
      }
    }
    ui.banner(t < 13 ? 'Pick your starter monster' : 'Mango joins you!', Math.max(pulse(t, 6.6, 12.8, 0.3), pulse(t, 13.2, 15.3, 0.3)));
    caps(t, [[6.6, 12.9, 'Choose one of three starter monsters'], [13.3, 15.3, 'Each child has their own character and pet'], [15.6, 17.9, 'A baby pet rides in your backpack']]);
  }

  // town walk
  const TK = [[18, [2, 0, 30]], [26, [5.0, 0, 17.8]], [28.6, [5.0, 0, 17.8]], [33, [4, 0, 7.5]], [36, [4, 0, 7.5]]];
  function townDist(t) { return kf(t, [[18, 0], [26, 12.56], [28.6, 12.56], [33, 22.9], [36, 22.9]]); }
  function segTown(t, wt) {
    const p = kf(t, TK);
    const walking = (t < 26 || (t > 28.6 && t < 33)) ? 1 : 0;
    const ry = kf(t, [[18, 2.9], [25.6, 2.9], [26.2, PI / 2], [28.4, PI / 2], [29, 3.238], [32.6, 3.238], [33.4, PI / 2]], eio);
    place(kid, p[0], 0, p[2], ry);
    poseKid(kid, t, { walk: walking, phase: townDist(t) * 3.4 });
    petOnBack(kid, mango, t);
    // greeter
    const gx = kf(t, [[28.9, 7.8], [30.4, 16.5]], eio), gGo = t > 28.9 && t < 30.4;
    place(greeter, gx, 0, 17.8, gGo ? PI / 2 : -PI / 2);
    poseMonster(greeter, t, { wave: pulse(t, 25.2, 29.2, 0.3), talk: pulse(t, 26.7, 28.8, 0.2), hop: gGo ? hop(t * 7, 0.3) : hop(t * 4, 0.08) });
    ui.lab('act', 'act', '<b>E</b>Talk', V(7.8, 2.75, 17.8), pulse(t, 25.0, 26.6, 0.25));
    ui.lab('gb', 'bubble', 'Nice day for pie!', V(7.8, 2.85, 17.8), pulse(t, 26.7, 28.9, 0.25));
    // rival arrives
    if (t > 32.2) {
      const rx = kf(t, [[32.2, 18], [34, 11]], eout);
      place(rival, rx, 0, 7.5, -PI / 2);
      poseMonster(rival, t, { hop: t < 34 ? hop(t * 7, 0.35) : hop(t * 4, 0.06), talk: pulse(t, 34.3, 35.9, 0.2), wave: pulse(t, 34.2, 36, 0.3) * 0.6 });
      ui.lab('rb', 'bubble', 'Duel me!', V(11, 3.0, 7.5), pulse(t, 34.2, 36.1, 0.25));
      const cop = pulse(t, 34.7, 36.05, 0.25);
      ui.choices(`<div class="${t > 35.3 ? 'on' : ''}">Yes!</div><div>No thanks</div>`, cop);
    }
    const co = kf(t, [[18, [10, 11, 21]], [21.5, [4.5, 3.4, 10.5]], [30, [5.5, 3.3, 10]], [33.5, [3.5, 3.5, 11.5]]], eio);
    const to = kf(t, [[18, [0, 2, -4]], [30, [0, 2.3, -3]], [33.5, [3.5, 3.0, 0]]], eio);
    setCam([p[0] + co[0], co[1], p[2] + co[2]], [p[0] + to[0], to[1], p[2] + to[2]], 40);
    hud(t, 0, 0);
    caps(t, [[18.4, 23.6, 'Explore a living monster town'], [23.9, 29.4, 'Every monster has a name, a job and something to say'], [29.7, 33.0, 'Play with a keyboard or a gamepad'], [33.3, 36.0, 'Monsters challenge you. You can always say no.']]);
  }

  function segDuel(t, wt) {
    const K = [4, 0, 7.5], Rv = [11, 0, 7.5];
    setCam(kf(t, [[36, [7.5, 3.5, 19]], [58, [7.5, 3.3, 17.6]]]), [7.5, 3.0, 7.5], 40);
    // kid
    const kCream = pulse(t, 53.1, 55.0, 0.25);
    place(kid, K[0], 0, K[2], PI / 2 - 0.55);
    poseKid(kid, wt, { armsUp: pulse(t, 56.2, 58.2, 0.3) * 0.9, tilt: Math.sin(t * 24) * 0.07 * pulse(t, 53.1, 54.0, 0.15), cream: kCream, hop: pulse(t, 56.3, 58.2, 0.2) * hop(t * 7, 0.18) });
    // pet out of the backpack
    const pu = eio(seg(t, 36.3, 37.1));
    if (pu <= 0) petOnBack(kid, mango, t);
    else {
      const q = arc([K[0] - 0.52, 1.5, K[2]], [5.7, 0, 8.7], pu, 1.2);
      const shots = [44.6, 54.0, 54.9, 55.8];
      let kick = 0; for (const s of shots) kick = Math.max(kick, pulse(t, s - 0.25, s + 0.3, 0.2));
      place(mango, q[0], q[1], q[2], PI / 2 - 0.65 + (1 - pu) * PI, lerp(0.3, 0.42, pu));
      poseMonster(mango, wt, { hop: kick * 0.5 + pulse(t, 53.2, 54.0, 0.2) * hop(t * 9, 0.2) + pulse(t, 56.3, 58.2, 0.2) * hop(t * 8, 0.3), wave: kick, talk: kick });
    }
    // rival
    const windUp = Math.max(pulse(t, 36.5, 38.35, 0.3), pulse(t, 47.1, 47.75, 0.2));
    const rCream = pulse(t, 45.7, 47.2, 0.2);
    const gig = Math.max(pulse(t, 45.7, 47.0, 0.2), pulse(t, 54.2, 54.7, 0.15), pulse(t, 55.1, 55.6, 0.15));
    const fall = eio(seg(t, 56.0, 56.7));
    place(rival, Rv[0], 0, Rv[2], -PI / 2 + 0.55);
    poseMonster(rival, wt, { waveR: windUp, waveL: fall, tilt: Math.sin(t * 26) * 0.1 * gig, cream: rCream, lean: -1.35 * fall, hop: fall * 0.25 + hop(t * 9, 0.12) * gig, talk: Math.max(gig, fall), squash: 0.06 * gig });
    if (fall > 0.05) rival.arms[1].rotation.z = 0.35 + fall * 2.0 + Math.sin(t * 12) * 0.3;
    ui.lab('hee', 'pop', 'Hee hee!', V(9.3, 2.7, 7.5), pulse(t, 45.9, 47.2, 0.2));
    ui.lab('haha', 'pop', 'Ha ha ha! You win!', V(10.6, 2.9, 7.5), pulse(t, 56.4, 57.9, 0.25));
    // meter
    const mv = kf(t, [[45.7, 0], [46.5, 0.35], [53.9, 0.35], [54.25, 0.56], [54.85, 0.56], [55.15, 0.78], [55.75, 0.78], [56.05, 1]]);
    meter('mt', V(13.1, 2.7, 7.5), mv, pulse(t, 36.6, 56.4, 0.3));
    // pie 1
    const Hn = [10.4, 3.0, 7.5], Kf = [4.4, 1.9, 7.5], Rf = [10.5, 1.6, 7.5];
    if (t > 36.5 && t < 45.72) {
      let q;
      if (t < 38.3) q = [Hn[0], Hn[1] + 0.05 * Math.sin(t * 8), Hn[2]];
      else if (t < 45.0) q = arc(Hn, Kf, kf(t, [[38.3, 0], [38.5, 0.22], [44.5, 0.22], [45.0, 0.4]]), 1.7);
      else { const a = arc(Hn, Kf, 0.4, 1.7); q = arc(a, Rf, eio(seg(t, 45.0, 45.7)), 0.5); }
      place(pie, q[0], q[1], q[2]); pie.rotation.z = t < 38.3 ? 0 : (t < 45 ? -0.9 : 0.9);
    }
    if (t > 44.6 && t < 45.0) { const a = arc(Hn, Kf, 0.4, 1.7); const u = seg(t, 44.6, 45.0); place(star, lerp(6.1, a[0], u), lerp(0.9, a[1], u), lerp(8.6, a[2], u)); }
    burst(blobs, 16, Rf, t - 45.7, { seed: 1 });
    // pie 2 hits the kid
    if (t > 47.1 && t < 53.12) {
      let q;
      if (t < 47.7) q = Hn;
      else q = arc(Hn, Kf, kf(t, [[47.7, 0], [48.0, 0.3], [52.6, 0.3], [53.1, 1]]), 1.7);
      place(pie2, q[0], q[1], q[2]); pie2.rotation.z = t < 47.7 ? 0 : -0.9;
    }
    if (t >= 53.1 && t < 54.6) burst(blobs, 16, Kf, t - 53.1, { seed: 2 });
    ui.lab('splat', 'pop', 'Splat! No harm done.', V(4, 2.95, 7.5), pulse(t, 53.2, 54.9, 0.2));
    // streak shots
    for (const s of [54.0, 54.9, 55.8]) if (t > s && t < s + 0.3) { const u = seg(t, s, s + 0.3); place(star, lerp(6.1, 10.4, u), lerp(0.9, 1.5, u), lerp(8.6, 7.5, u)); }
    // coins
    burst(coinsFx, 14, [11, 1.6, 7.5], t - 56.3, { speed: 2.6, up: 5.5, grav: 9, size: 0.2, seed: 3 });
    const coins = Math.round(30 * seg(t, 56.4, 57.2));
    ui.coinPop('+30', pulse(t, 56.4, 57.8, 0.2), -10 * seg(t, 56.4, 57.8));
    // cards
    const c1 = pulse(t, 38.8, 44.4, 0.25);
    if (c1 > 0) {
      const typed = t < 41 ? '' : t < 41.8 ? '4' : '42';
      const key = (t > 41 && t < 41.28) ? '4' : (t > 41.8 && t < 42.08) ? '2' : (t > 42.8 && t < 43.1) ? 'go' : null;
      const ok = t >= 43.05;
      ui.card(mathCard({ q: '6 × 7', typed, key, state: ok ? 'ok' : null, fb: ok ? 'Correct!' : '' }), c1);
    }
    const c2 = pulse(t, 48.3, 50.95, 0.2);
    if (c2 > 0) {
      const typed = t < 49.2 ? '' : t < 49.8 ? '5' : '54';
      const key = (t > 49.2 && t < 49.48) ? '5' : (t > 49.8 && t < 50.08) ? '4' : (t > 50.3 && t < 50.55) ? 'go' : null;
      const bad = t >= 50.5;
      const sh = bad ? Math.sin((t - 50.5) * 45) * 12 * Math.exp(-(t - 50.5) * 9) : 0;
      ui.card(mathCard({ q: '8 × 7', typed, key, state: bad ? 'bad' : null, fb: bad ? 'Not quite. Let’s look.' : '' }), c2, sh);
    }
    const c3 = pulse(t, 51.0, 52.55, 0.2);
    if (c3 > 0) ui.card(hintCard(), c3);
    const c4 = pulse(t, 53.9, 56.3, 0.2);
    if (c4 > 0) ui.card(streakCard(t < 54.9 ? 1 : t < 55.8 ? 2 : 3), c4);
    ui.track('Math track', '#4d7dff', 1);
    hud(t, coins, 0);
    caps(t, [[36.2, 38.5, 'A duel! The rival winds up a pie…'], [38.8, 44.4, 'The world freezes while you think. No timer.'], [44.7, 47.9, 'A right answer becomes your pet’s move'],
      [48.3, 53.4, 'A miss is safe. See why, and it comes back later.'], [53.7, 56.0, 'Streaks earn bigger moves'], [56.2, 58.0, 'Win coins. A duel can’t be lost.']]);
  }

  function segShop(t, wt) {
    setCam(kf(t, [[58, [-12.6, 3.6, 7.6]], [65.5, [-13.3, 3.0, 5.0]], [72, [-13.8, 2.7, 4.2]]], eio), kf(t, [[58, [-13, 2.3, -6]], [65.5, [-13.7, 1.5, -4.2]], [72, [-13.9, 1.3, -3.4]]], eio), 40);
    place(kid, -10.2, 0, -2.9, kf(t, [[58, PI - 0.35], [61.9, PI - 0.35], [62.7, PI + 1.0], [68.2, PI + 1.0], [69, PI + 1.9]], eio));
    poseKid(kid, t, { armsUp: pulse(t, 68.2, 70.4, 0.3) * 0.9, hop: pulse(t, 68.3, 70.2, 0.2) * hop(t * 7, 0.15) });
    place(keeper, -13, 0.75, -7.6, 0); poseMonster(keeper, t, { wave: pulse(t, 58.3, 60.2, 0.3), talk: pulse(t, 58.6, 60, 0.2), hop: hop(t * 3, 0.06) });
    ui.lab('kb', 'bubble', 'Welcome! Fresh munch today.', V(-13, 4.1, -7.5), pulse(t, 58.5, 60.4, 0.25), { scale: 0.9 });
    // price tags
    const tagOp = pulse(t, 58.6, 65.0, 0.3);
    const sel = t > 60.3 && t < 61.7;
    ui.lab('t0', 'tag' + (sel ? ' sel' : ''), '<i class="coin"></i>8 · Munch', V(-14.9, 1.05, -5.2), t < 61.6 ? tagOp : 0, { scale: sel ? 1.15 : 1 });
    ui.lab('t1', 'tag', '<i class="coin"></i>5 · Soap', V(-13, 1.05, -5.2), tagOp);
    ui.lab('t2', 'tag', '<i class="coin"></i>12 · Ball', V(-11.1, 1.05, -5.2), tagOp);
    S.goods[0].visible = t < 61.6 || t >= 72;
    // pet
    const pp = [-14.4, 0, -2.9];
    const sc = kf(t, [[67.6, 0.42], [68.5, 0.8]], backOut);
    const eat = pulse(t, 62.8, 65.6, 0.2);
    const joy = pulse(t, 68.6, 72.2, 0.3);
    place(mango, pp[0], 0, pp[2], 0.35, sc);
    poseMonster(mango, t, { squash: 0.12 * Math.abs(Math.sin((t - 62.8) * 8)) * eat, talk: eat, hop: joy * hop(t * 6.5, 0.4) + hop(t * 3, 0.05), wave: joy });
    if (t > 61.6 && t < 62.8) { const q = arc([-14.9, 1.62, -5.85], [pp[0], 0.55, pp[2] + 0.3], eio(seg(t, 61.6, 62.8)), 1.6); place(munch, q[0], q[1], q[2]); munch.rotation.y = t * 6; }
    hearts('sh', '❤️', [pp[0], 1.0, pp[2]], t, 63.2, 4, 2.2);
    // growth sparkles
    const gs = pulse(t, 66.2, 69.2, 0.4);
    sparks.visible = gs > 0.01;
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const u = (t * 0.7 + i / sparks.count) % 1, a = i * 1.7 + t * 4.5, r = 1.1 - 0.5 * u;
        sparks.setAt(i, pp[0] + Math.cos(a) * r, 0.1 + u * 2.3, pp[2] + Math.sin(a) * r, 0.07 * gs * Math.sin(u * PI));
      }
      sparks.done();
    }
    ui.tint('#ffffff', Math.max(0, 1 - Math.abs(t - 67.75) / 0.28) * 0.6);
    ui.banner('Your pet grew!', pulse(t, 68.0, 70.6, 0.3));
    const coins = t < 61.5 ? 30 : 22;
    ui.coinPop('−8', pulse(t, 61.5, 62.7, 0.2), 0);
    hud(t, coins, t < 67.8 ? 0 : 1);
    caps(t, [[58.3, 61.4, 'Spend coins at the shop'], [61.7, 66.0, 'Feed, wash and nap with your pet. Care is play, never a chore.'], [66.3, 71.9, 'Pets grow as you learn: baby, follower, then big enough to ride']]);
  }

  function segRead(t, wt) {
    const K = [-9, 0, 10], O = [-2.5, 0, 10];
    setCam(kf(t, [[72, [-5.75, 3.5, 21.5]], [88, [-5.75, 3.3, 20.2]]]), [-5.75, 3.0, 10], 40);
    const fall = eio(seg(t, 86.4, 87.1));
    place(kid2, K[0], 0, K[2], PI / 2 - 0.55);
    poseKid(kid2, wt, { armsUp: pulse(t, 86.3, 88.2, 0.3) * 0.9, hop: pulse(t, 86.4, 88.2, 0.2) * hop(t * 7, 0.18) });
    const shots = [79.5, 85.6];
    let kick = 0; for (const s of shots) kick = Math.max(kick, pulse(t, s - 0.25, s + 0.35, 0.2));
    place(bolt, -7.4, 0, 11.3, PI / 2 - 0.65, 0.74);
    poseMonster(bolt, wt, { hop: kick * 0.5 + hop(t * 3, 0.05) + pulse(t, 86.4, 88.2, 0.2) * hop(t * 8, 0.3), wave: kick, talk: kick });
    const wind = Math.max(pulse(t, 72.3, 73.35, 0.25), pulse(t, 80.2, 85.9, 0.25));
    const gig = Math.max(pulse(t, 80.4, 81.6, 0.2), pulse(t, 86.0, 86.6, 0.2));
    place(splash, O[0], 0, O[2], -PI / 2 + 0.55);
    poseMonster(splash, wt, { waveR: wind, waveL: fall, tilt: Math.sin(t * 26) * 0.1 * gig, lean: -1.35 * fall, hop: fall * 0.25 + hop(t * 9, 0.12) * gig, talk: Math.max(gig, fall), squash: 0.07 * gig });
    const Hn = [O[0] - 0.55, 2.75, O[2]], Kf = [K[0] + 0.4, 1.9, K[2]], Of = [O[0] - 0.5, 1.5, O[2]];
    if (t > 72.3 && t < 80.42) {
      let q;
      if (t < 73.3) q = Hn;
      else if (t < 79.9) q = arc(Hn, Kf, kf(t, [[73.3, 0], [73.5, 0.22], [79.5, 0.22], [79.9, 0.4]]), 1.7);
      else { const a = arc(Hn, Kf, 0.4, 1.7); q = arc(a, Of, eio(seg(t, 79.9, 80.4)), 0.5); }
      place(balloon, q[0], q[1], q[2]);
    }
    if (t > 79.5 && t < 79.9) { const a = arc(Hn, Kf, 0.4, 1.7), u = seg(t, 79.5, 79.9); place(star, lerp(-6.6, a[0], u), lerp(0.9, a[1], u), lerp(11.3, a[2], u)); }
    if (t >= 80.4 && t < 81.8) burst(drops, 24, Of, t - 80.4, { seed: 4, speed: 3.6 });
    if (t > 80.45 && t < 86.02) place(balloon, Hn[0], Hn[1] + 0.05 * Math.sin(wt * 8), Hn[2]);
    if (t > 85.6 && t < 86.0) { const u = seg(t, 85.6, 86.0); place(star, lerp(-6.6, Hn[0], u), lerp(0.9, Hn[1], u), lerp(11.3, Hn[2], u)); }
    if (t >= 86.0 && t < 87.4) burst(drops, 26, [Hn[0], Hn[1], Hn[2]], t - 86.0, { seed: 5, speed: 2.6, up: 1.2 });
    ui.lab('sp1', 'pop', 'Splash!', V(O[0], 3.3, O[2]), Math.max(pulse(t, 80.5, 81.6, 0.2), pulse(t, 86.05, 87.3, 0.2)));
    const mv = kf(t, [[80.4, 0], [81.0, 0.5], [86.0, 0.5], [86.6, 1]]);
    meter('mt2', V(O[0] + 2.1, 2.5, O[2]), mv, pulse(t, 72.5, 86.8, 0.3));
    burst(coinsFx, 12, [O[0], 1.5, O[2]], t - 86.5, { speed: 2.6, up: 5.5, grav: 9, size: 0.2, seed: 6 });
    const cA2 = pulse(t, 73.8, 79.4, 0.25);
    if (cA2 > 0) ui.card(picCard({ sel: t < 75.2 ? -1 : t < 76.2 ? 1 : 0, ok: t >= 77.2 }), cA2);
    const cB2 = pulse(t, 80.8, 85.4, 0.25);
    if (cB2 > 0) {
      const placed = t < 82 ? 0 : t < 82.8 ? 1 : t < 83.6 ? 2 : 3;
      const selTile = (t > 81.5 && t < 82) ? 2 : (t > 82.35 && t < 82.8) ? 3 : (t > 83.15 && t < 83.6) ? 0 : -1;
      ui.card(tileCard({ placed, selTile, ok: t >= 84.2 }), cB2);
    }
    ui.track('Reading track', '#19a865', 1);
    ui.coins(Math.round(14 + 20 * seg(t, 86.6, 87.3)), 1); ui.pet(1, 1); ui.help(1, 0);
    ui.coinPop('+20', pulse(t, 86.6, 87.8, 0.2), -10 * seg(t, 86.6, 87.8));
    caps(t, [[72.3, 75.0, 'Same adventure, different learning: a reading duel'], [75.3, 79.4, 'A voice reads every instruction aloud'], [80.7, 85.4, 'Spell the word with letter tiles'], [85.7, 87.95, 'Each child plays at their own level']]);
  }

  function segHelp(t, wt) {
    const Tp = [7.9, 0, -6.6];
    if (t < 93.6) {
      const K = [2.5, 0, 5];
      setCam(kf(t, [[88, [-3.2, 8.6, 18.5]], [93.6, [-2.2, 9.2, 17.5]]], eio), [4.6, 0.8, 0.6], 40);
      place(kid, K[0], 0, K[2], PI + Math.sin(t * 1.6) * 0.7);
      poseKid(kid, t, { headTurn: Math.sin(t * 2.3) * 0.5 });
      place(mango, 1.0, 0, 5.9, PI - 0.3, 0.8); poseMonster(mango, t, { hop: hop(t * 3, 0.06) });
      ui.lab('q', 'bubble', 'Where do I go?', V(K[0], 2.75, K[2]), pulse(t, 88.2, 89.7, 0.25));
      const press = pulse(t, 89.2, 89.8, 0.15);
      const eOn = pulse(t, 89.7, 93.5, 0.3);
      chevs.forEach((c, i) => {
        const u = (i + 1) / 9;
        c.visible = eOn > 0.01; c.position.set(lerp(K[0], Tp[0], u), 0.16, lerp(K[2], Tp[2], u));
        c.rotation.z = faceTo(K[0], K[2], Tp[0], Tp[2]) + PI; c.scale.setScalar(1.7);
        c.material.opacity = eOn * (0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 5 - i * 0.8), 2));
      });
      S.tvRing.visible = eOn > 0.01; S.tvRing.material.opacity = eOn; S.tvRing.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
      if (t > 90.3 && t < 93.5) {
        const u = eio(seg(t, 90.4, 93.3));
        place(ghost, lerp(K[0], Tp[0], u), 0, lerp(K[2], Tp[2], u), faceTo(K[0], K[2], Tp[0], Tp[2]));
        poseKid(ghost, t, { walk: u > 0 && u < 1 ? 1 : 0, phase: u * 13 * 3.2 });
      }
      hud(t, 22, 1, { press });
      caps(t, [[88.3, 93.4, 'Stuck? Press help and a ghost shows you how.']]);
    } else {
      S.tvRing.visible = false;
      setCam(kf(t, [[93.6, [3.9, 3.7, 3.2]], [98, [4.6, 3.6, 1.8]]], eio), [8.5, 3.0, -9], 40);
      const gasp = pulse(t, 95.2, 96.2, 0.2);
      place(kid, 7.5, 0, -5.4, faceTo(7.5, -5.4, 9, -9)); poseKid(kid, t, { armsUp: gasp * 0.7, hop: gasp * hop(t * 9, 0.15) });
      place(mango, 6.0, 0, -5.0, faceTo(6.0, -5.0, 9, -9), 0.8); poseMonster(mango, t, { hop: gasp * hop(t * 9, 0.3) + hop(t * 3, 0.05) });
      ui.lab('nb', 'bubble', 'To the mountain den!', V(6.3, 4.9, -8.6), pulse(t, 95.0, 97.7, 0.25));
      hud(t, 22, 1);
      caps(t, [[93.9, 97.9, 'A news flash starts the first mission']]);
    }
    const newsOn = t >= 93.6;
    S.tvNews.visible = newsOn; S.tvIdle.visible = !newsOn;
    S.fill.position.set(8.2, 3.6, -7.2); S.fill.color.set(0xb7c4ff); S.fill.intensity = newsOn ? 60 : 0;
  }

  function fireFx(t, wt, from, to, amt, reach) {
    fire.visible = amt > 0.01;
    if (!fire.visible) return;
    const r = rng(9);
    for (let i = 0; i < fire.count; i++) {
      const u0 = (wt * 1.4 + i / fire.count) % 1, u = u0 * reach;
      const sx = (r() - 0.5), sy = (r() - 0.5), sz = (r() - 0.5);
      const spread = 0.18 + 1.0 * u;
      const col = cA.setRGB(1.7, lerp(0.95, 0.22, u0), lerp(0.12, 0.02, u0));
      fire.setAt(i, lerp(from[0], to[0], u) + sx * spread * 0.6, lerp(from[1], to[1], u) + sy * spread + Math.sin(wt * 9 + i) * 0.06, lerp(from[2], to[2], u) + sz * spread, (0.14 + 0.42 * u0) * amt * (u0 > 0.92 ? (1 - u0) / 0.08 : 1), col);
    }
    fire.done();
  }

  function segMtn(t, wt) {
    S.fill.position.set(MX + 12.5, 3, 1.5); S.fill.color.set(0xff9a4a); S.fill.intensity = 70; S.fill.distance = 40;
    const K = [MX - 3.5, 0, 3], P = [MX - 1.9, 0, 4.3], Vp = [MX + 4.3, 0, 3], C = [MX + 8.4, 0, 2.6];
    const open = eio(seg(t, 110.6, 111.6));
    S.cageTop.position.y = open * 4.2;
    if (t < 102.6) {
      const u = seg(t, 98, 102.6);
      const kx = lerp(MX - 16, MX - 6, u), kz = lerp(10.5, 4, u);
      const ry = faceTo(MX - 16, 10.5, MX - 6, 4);
      place(kid, kx, 0, kz, ry); poseKid(kid, t, { walk: 1, phase: u * 12 * 3.3 });
      place(mango, kx - 1.5, 0, kz + 1.3, ry, 0.8); poseMonster(mango, t, { hop: hop(u * 12 * 3 + 1, 0.25) });
      setCam([kx - 8.5, 5.6, kz + 10.5], [kx + 4.5, 1.3, kz - 2.2], 42);
      place(villain, Vp[0], 0, Vp[2], -PI / 2); poseMonster(villain, t, { hop: hop(t * 2, 0.05) });
      caps(t, [[98.3, 102.4, 'The first mission: rescue the baby monsters']]);
    } else {
      setCam(kf(t, [[102.6, [MX + 1.3, 5.0, 23]], [113, [MX + 1.5, 4.7, 21.5]]]), [MX + 1.4, 4.6, 3], 40);
      const cheer = pulse(t, 110.3, 113.2, 0.3);
      place(kid, K[0], 0, K[2], PI / 2 - 0.5); poseKid(kid, wt, { armsUp: cheer * 0.9, hop: cheer * hop(t * 7, 0.16) });
      const kick = pulse(t, 109.1, 109.9, 0.2);
      place(mango, P[0], 0, P[2], PI / 2 - 0.6, 0.8); poseMonster(mango, wt, { hop: kick * 0.5 + cheer * hop(t * 8, 0.3) + hop(t * 3, 0.04), wave: Math.max(kick, cheer), talk: kick });
      const roar = pulse(t, 102.7, 104.4, 0.3), fall = eio(seg(t, 110.2, 110.9)), gig = pulse(t, 109.8, 110.4, 0.15);
      const breathing = t > 103.5 && t < 110;
      place(villain, Vp[0], 0, Vp[2], -PI / 2 + 0.4);
      poseMonster(villain, wt, { wave: roar * 0.8 + fall, talk: Math.max(roar, fall, breathing ? 1 : 0), lean: -1.3 * fall, hop: fall * 0.12, tilt: Math.sin(t * 24) * 0.08 * Math.max(gig, fall * 0.6) });
      ui.lab('vb', 'bubble', 'Mine! All mine!', V(Vp[0], 5.7, Vp[2]), pulse(t, 102.8, 104.3, 0.25));
      ui.lab('vh', 'pop', 'Hee hee! That tickles!', V(Vp[0], 3.6, Vp[2]), pulse(t, 110.5, 112.6, 0.25));
      // fire
      const mouth = [Vp[0] - 2.3, 2.55, Vp[2]], tgt = [K[0] + 0.9, 1.4, K[2] + 0.4];
      const reach = kf(t, [[103.6, 0.05], [104.5, 0.6], [108.6, 0.6], [109.0, 0.9]]);
      fireFx(t, wt, mouth, tgt, pulse(t, 103.6, 110.1, 0.3), reach);
      // shield
      const sh = backOut(seg(t, 108.6, 109.0)) * (1 - sstep(110.0, 110.5, t));
      if (sh > 0.01) { place(shield, K[0] + 0.7, 1.3, K[2] + 0.6); shield.scale.setScalar(2.5 * sh * (1 + 0.03 * Math.sin(t * 20))); }
      if (t > 109.3 && t < 109.8) { const u = seg(t, 109.3, 109.8); place(star, lerp(P[0] + 0.5, Vp[0] - 1.6, u), lerp(1.2, 3.0, u), lerp(P[2], Vp[2], u)); star.scale.setScalar(1.8); } else star.scale.setScalar(1);
      meter('mt3', V(Vp[0] + 4.4, 5.9, Vp[2]), kf(t, [[109.8, 0.7], [110.3, 1]]), pulse(t, 104.6, 111.6, 0.3));
      const c = pulse(t, 104.8, 108.5, 0.25);
      if (c > 0) {
        const typed = t < 105.9 ? '' : t < 106.5 ? '5' : '54';
        const key = (t > 105.9 && t < 106.18) ? '5' : (t > 106.5 && t < 106.78) ? '4' : (t > 107.2 && t < 107.45) ? 'go' : null;
        const ok = t >= 107.4;
        ui.card(mathCard({ q: '9 × 6', typed, key, state: ok ? 'ok' : null, fb: ok ? 'Correct! Shield up!' : '' }), c);
      }
      ui.track('Math track', '#4d7dff', 1);
      caps(t, [[102.8, 104.4, 'The villain breathes fire…'], [104.8, 108.5, 'The world still waits for you'], [108.8, 110.1, 'Your answer powers the shield'], [110.4, 112.9, 'The babies are free!']]);
    }
    // babies
    babies.forEach((b, i) => {
      const a = i * 2.1, home = [C[0] + Math.cos(a) * 0.65, 0.28, C[2] + Math.sin(a) * 0.65];
      const out = [MX - 1.6 + i * 1.3, 0, 5.3 + (i % 2) * 0.5];
      const u = eio(seg(t, 111.3 + i * 0.3, 112.4 + i * 0.3));
      const q = arc(home, out, u, 1.0);
      place(b, q[0], q[1], q[2], u > 0 ? -PI / 2 + u * PI / 2 : -PI / 2 + 0.3 * Math.sin(i * 3));
      poseMonster(b, t, { hop: hop(t * (u > 0 ? 8 : 5) + i * 2, u > 0 ? 0.25 : 0.1), wave: u });
    });
    if (t > 111.4) hearts('bh', '💖', [MX - 0.3, 1.2, 5.5], t, 111.6, 3, 1.6);
    hud(t, 22, 1);
  }

  function segEnd(t, wt) {
    S.fill.intensity = 0;
    S.cageTop.position.y = 4.2;
    setCam(kf(t, [[113, [MX - 1.3, 2.7, 14.2]], [120, [MX - 1.3, 2.4, 12.6]]], eio), [MX - 1.3, 1.45, 4.5], 40);
    place(kid, MX - 3.6, 0, 3.4, 0.5); poseKid(kid, t, { armsUp: pulse(t, 115.6, 117.5, 0.3) * 0.8, hop: pulse(t, 115.6, 117.5, 0.2) * hop(t * 7, 0.15) });
    place(mango, MX - 5.2, 0, 4.0, 0.5, 0.8); poseMonster(mango, t, { hop: hop(t * 4, 0.12), wave: pulse(t, 115.6, 118, 0.3) });
    place(villain, MX + 5.6, 0, 2.2, -PI / 2); poseMonster(villain, t, { lean: -1.3, hop: 0.12, talk: 1, wave: 1, tilt: Math.sin(t * 20) * 0.04 });
    const idx = t < 114.1 ? 0 : t < 114.8 ? 1 : t < 115.4 ? 2 : 1;
    const chosen = t >= 115.6;
    babies.forEach((b, i) => {
      const x = MX - 1.6 + i * 1.3, z = 5.3 + (i % 2) * 0.5;
      const sel = idx === i && t > 113.4;
      place(b, x, 0, z, 0.1 * (1 - i));
      poseMonster(b, t, { hop: hop(t * 6 + i * 2, sel ? 0.32 : 0.12) + (chosen && i === 1 ? 0.5 * Math.abs(Math.sin((t - 115.6) * 5)) * pulse(t, 115.6, 117.4, 0.2) : 0), wave: sel ? 1 : 0 });
      if (sel) { babyRing.visible = true; babyRing.position.set(x, 0.2, z); babyRing.scale.setScalar(1 + 0.1 * Math.sin(t * 8)); }
    });
    if (chosen) hearts('eh', '💖', [MX - 0.3, 1.1, 5.8], t, 115.6, 3, 0.75);
    ui.banner(chosen ? 'A new pet joins the family!' : 'Choose one baby to keep', Math.max(pulse(t, 113.3, 115.5, 0.25), pulse(t, 115.7, 117.0, 0.25)));
    hud(t, 22, 1);
    caps(t, [[113.3, 116.6, 'Pick one rescued baby to raise as your second pet']]);
    ui.end(sstep(116.7, 117.7, t));
  }

  // ================= frame =================
  function update(t) {
    const wt = worldTime(t);
    for (const d of dyn) d.visible = false;
    S.tvRing.visible = false; S.tvNews.visible = false; S.tvIdle.visible = true; S.fill.intensity = 0; S.fill.distance = 40;
    S.goods[0].visible = true; S.cageTop.position.y = 0; S.pickRing.visible = false;
    ui.begin();
    ui.wm(t < 116.7 ? 0.92 : 0);
    if (t < 6) segTitle(t, wt);
    else if (t < 18) segPick(t, wt);
    else if (t < 36) segTown(t, wt);
    else if (t < 58) segDuel(t, wt);
    else if (t < 72) segShop(t, wt);
    else if (t < 88) segRead(t, wt);
    else if (t < 98) segHelp(t, wt);
    else if (t < 113) segMtn(t, wt);
    else segEnd(t, wt);
    // starters stay on stage whenever it could be in view and they are not in use
    const f = frozenAmt(t);
    ui.frozen(f); if (f > 0.01) ui.tint('#7fb0ff', f * 0.16);
    camera.position.copy(camPos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(camTgt); camera.updateMatrixWorld(true);
    env(t, wt);
    scene.updateMatrixWorld(true);
    ui.flush(camera);
  }

  window.renderAt = t => { update(t); composer.render(); };
  window.DURATION = 120;
  window.renderAt(0);
  window.ready = true;
}
init().catch(e => { window.initError = String(e && e.stack || e); console.error(e); });
