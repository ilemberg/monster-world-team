import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  W, H, PR, clamp, lerp, seg, sstep, eio, eout, backOut, pulse, rng, kf, V, mat, glow, mesh, G, pmat,
  place, faceTo, instanced,
} from './core.js';
import { makeMonster, poseMonster, makeKid, poseKid, emix } from './actors.js';
import { buildTextures } from './tex.js';
import { WU } from './water.js';
import { buildWorld, STAGE_Z, MX } from './world.js';
import { makeUI, mathCard, hintCard, streakCard, picCard, tileCard } from './ui.js';

const PI = Math.PI;
const INTRO = 17.6, SHIFT = 11.6;      // new opening; the v1 timeline (from its 6 s mark) follows, shifted by SHIFT
const FREEZES = [[38.5, 44.5], [48, 52.6], [73.5, 79.5], [80.5, 85.5], [104.5, 108.6]];
function worldTime(t) { let w = t; for (const [a, b] of FREEZES) w -= clamp(t - a, 0, b - a); return w + 100; }
function frozenAmt(t) { let f = 0; for (const [a, b] of FREEZES) f = Math.max(f, pulse(t, a, b, 0.25)); return f; }
// emotion track: holds each emotion from its time, cross-fading over f seconds
function em(t, keys, f = 0.3) { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++; const [t0, a] = keys[i]; if (i === 0 || t - t0 >= f) return a; return emix(keys[i - 1][1], a, sstep(0, f, t - t0)); }
const arc = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + h * 4 * u * (1 - u), lerp(a[2], b[2], u)];

async function init() {
  await Promise.all(['700 60px Fredoka', '600 30px Fredoka', '500 30px Fredoka'].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  buildTextures();

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(PR); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  document.getElementById('gl').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbfe6ff, 0.0015);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.5, 6000);
  const S = buildWorld(scene);
  scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes.position) return; const a = g.attributes.position.array; let bad = 0; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++; if (bad) console.warn('NaN geometry', g.type, a.length / 3, bad, o.material && (o.material.type + ' ' + (o.material.color ? o.material.color.getHexString() : '')), o.position.toArray().join(',')); });

  const BW = Math.round(W * PR), BH = Math.round(H * PR);
  const rt = new THREE.WebGLRenderTarget(BW, BH, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const QUALITY = (new URLSearchParams(location.search).get('q')) || 'high';
  if (QUALITY !== 'fast') {
    const ao = new GTAOPass(scene, camera, BW, BH);
    ao.blendIntensity = 0.9;
    ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 12 });
    composer.addPass(ao);
  }
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 k=c.rgb; if(!(k.r>=0.0)) k.r=0.0; if(!(k.g>=0.0)) k.g=0.0; if(!(k.b>=0.0)) k.b=0.0; gl_FragColor=vec4(min(k,vec3(7.0)),1.0); }',
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(BW, BH), 0.34, 0.6, 1.1);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vig: { value: 0.55 }, sat: { value: 1.1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float vig; uniform float sat; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.2126,.7152,.0722)); c.rgb=mix(vec3(l),c.rgb,sat); vec2 d=vUv-.5; c.rgb*=1.0-vig*dot(d,d)*1.5; gl_FragColor=c; }',
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // image-based light from the sky, rebuilt only when the sky changes
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, ground: { value: new THREE.Color() }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ vec3 d=normalize(vP); vec3 c=mix(bottom,top,pow(max(d.y,0.0),0.6)); c=mix(c,ground,smoothstep(0.0,-0.25,d.y)); c+=sunCol*pow(max(dot(d,sunDir),0.0),60.0)*3.0; gl_FragColor=vec4(c,1.0); }',
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), envMat));
  const envCache = new Map();

  const ui = makeUI();
  const dyn = [];
  const D = o => { dyn.push(o.g || o); scene.add(o.g || o); return o; };

  // ---------- actors ----------
  const kid = D(makeKid({ shirt: 0x2f9bff, pants: 0x39457f, hair: 0x5a3a22, pack: 0xffc928 }));
  const kid2 = D(makeKid({ shirt: 0x37c871, pants: 0x6b4a8c, hair: 0xe8b657, pack: 0xff7a59, hairTuft: true, skin: 0xf6c9a4, shoes: 0x3d8bff, hairSeed: 9 }));
  const ghost = D(makeKid({ ghost: true }));
  const caleb = D(makeMonster({ color: 0x1fc4b4, shape: 'egg', eyes: 1, iris: 0xff9d1c, top: 'antenna', tipColor: 0xfff27a, gloss: true, pattern: 'spots', patColor: 0x118f96, tail: 'dino', earFins: true, teeth: 'under', size: 0.78 }));
  const logan = D(makeMonster({ color: 0xff9422, shape: 'round', eyes: 2, iris: 0x7a3d0c, top: 'horns', fur: true, pattern: 'stripes', patColor: 0xb9500e, tail: 'fluff', teeth: 'one', size: 0.78 }));
  const emma = D(makeMonster({ color: 0xff86bd, shape: 'squat', eyes: 2, iris: 0x7b5cff, eyeSize: 1.15, top: 'floppy', fur: true, pattern: 'heart', belly: 0xfff0f6, tail: 'fluff', acc: 'bow', accColor: 0xa66bff, lashes: true, size: 0.7 }));
  const rival = D(makeMonster({ color: 0x8b6cff, shape: 'pear', eyes: 2, iris: 0xffd23f, top: 'horns', hornColor: 0xffe14d, hornSize: 1.2, pattern: 'stripes', backSpikes: true, tail: 'devil', teeth: 'grin', acc: 'headband', size: 1.05 }));
  const splash = D(makeMonster({ color: 0x3f97ff, shape: 'drop', eyes: 1, iris: 0x16e0c0, top: 'fin', gloss: true, pattern: 'scales', arms: 'fins', tail: 'fish', earFins: true, teeth: 'fang', size: 0.92 }));
  const greeter = D(makeMonster({ color: 0xffd23f, shape: 'bean', eyes: 2, top: 'stalks', iris: 0x2f9e44, pattern: 'spots', patColor: 0xf08c00, tail: 'cone', acc: 'bowtie', armLen: 0.6, size: 0.9 }));
  const keeper = D(makeMonster({ color: 0x4ecb71, shape: 'squat', eyes: 3, iris: 0x7048e8, top: 'antenna', tipColor: 0xff7ad9, arms: 4, pattern: 'patches', patColor: 0x2f9e58, acc: 'apron', teeth: 'under', size: 1.05 }));
  const villain = D(makeMonster({ color: 0x57428f, belly: 0x9a86d8, shape: 'pear', eyes: 2, iris: 0xff5a2a, brows: true, lid: 0.2, top: 'ram', hornColor: 0xff6a4d, hornSize: 1.45, wings: true, fur: true, furLen: 0.09, pattern: 'stripes', patColor: 0x2f2360, tail: 'devil', teeth: 'under', claws: true, backSpikes: true, size: 2.3, wide: 1.08 }));
  const babies = [
    D(makeMonster({ color: 0xffb3d1, eyes: 2, top: 'ears', fur: true, tail: 'fluff', eyeSize: 1.25, size: 0.34 })),
    D(makeMonster({ color: 0x9cf0cf, eyes: 1, top: 'antenna', gloss: true, shape: 'egg', eyeSize: 1.15, size: 0.34 })),
    D(makeMonster({ color: 0xc9b6ff, eyes: 2, top: 'tuft', shape: 'squat', pattern: 'spots', eyeSize: 1.25, size: 0.36 })),
  ];
  const cr = rng(5);
  const crowdCols = [0xff7a59, 0x7fd8ff, 0xb388ff, 0xff9ecb, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xfda4af, 0x93c5fd];
  const shapesL = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], topsL = ['horns', 'antenna', 'ears', 'tuft', 'fin', 'spikes', 'floppy', 'stalks'];
  const patsL = ['spots', 'stripes', 'patches', 'scales', undefined], tailsL = ['cone', 'fluff', 'devil', 'dino', 'fish'];
  const accL = [undefined, 'scarf', 'cap', undefined, 'bowtie', 'headband', undefined], teethL = ['one', 'under', undefined, 'fang', 'grin'], irisL = [0x3a2a1a, 0x1c7ed6, 0x2f9e44, 0xe8590c, 0x7048e8];
  const randomMonster = (c, i, size) => makeMonster({ color: c, shape: shapesL[i % 6], eyes: 1 + (i % 3), top: topsL[(i * 3 + 1) % 8], pattern: patsL[i % 5], tail: tailsL[(i * 2) % 5], acc: topsL[(i * 3 + 1) % 8] === 'stalks' ? 'bowtie' : accL[i % 7], fur: i % 3 === 0, gloss: i % 3 === 1, teeth: teethL[i % 5], iris: irisL[i % 5], size });
  const crowd = crowdCols.map((c, i) => {
    const m = randomMonster(c, i, lerp(0.7, 1.1, cr()));
    scene.add(m.g);
    const inner = i < 4;
    m.walk = inner
      ? { r: 6.3 + (i % 2) * 1.5, a0: lerp(3.0, 4.2, cr()), span: lerp(0.3, 0.45, cr()), sp: lerp(0.18, 0.3, cr()), ph: cr() * 6 }
      : { r: 16.2 - (i % 3) * 1.1, a0: lerp(3.6, 5.8, i / 10), span: lerp(0.25, 0.5, cr()), sp: lerp(0.1, 0.18, cr()), ph: cr() * 6 };
    return m;
  });

  const walkers = [[-150, 7.3, -34, 7.3], [-60, -7.3, -170, -7.3], [-120, 7.9, -40, 7.9], [-36, -7.6, -110, -7.6], [-90, 6.9, -150, 6.9], [7.3, -40, 7.3, -130], [-3.6, 84, -3.6, 50], [3.4, 52, 3.4, 86], [-7.4, -120, -7.4, -36], [40, 7.4, 120, 7.4], [-6.9, 36, -6.9, 78], [-48, -7.2, -130, -7.2]].map((w, i) => {
    const m = randomMonster(crowdCols[(i * 3 + 2) % crowdCols.length], i + 4, lerp(0.75, 1.15, cr())); m.path = w; m.sp = lerp(1.1, 1.7, cr()); m.ph = cr() * 40; scene.add(m.g); return m; });
  const critters = [0, 1, 2, 3].map(i => D(makeMonster({ color: 0xf4f8ff, belly: 0xffffff, shape: i % 2 ? 'egg' : 'round', eyes: 2, iris: 0x4d9bff, eyeSize: 1.2, top: 'ears', fur: true, furLen: 0.07, tail: 'fluff', size: 0.42 })));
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
  const fire = instanced(G.sphLo, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), 150, scene); D(fire);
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
  function petOnBack(k, pet, tAnim, pp = {}) {
    const ry = k.g.rotation.y, p = k.g.position;
    const ox = 0.0, oy = 1.58, oz = -0.4;
    place(pet, p.x + Math.sin(ry) * oz + Math.cos(ry) * ox, p.y + oy + k.inner.position.y, p.z + Math.cos(ry) * oz - Math.sin(ry) * ox, ry + PI, 0.3);
    poseMonster(pet, tAnim, { emo: 'happy', ...pp });
  }
  const caps = (t, list) => { for (const [a, b, text] of list) { const o = pulse(t, a, b, 0.3); if (o > 0) ui.caption(text, o); } };
  const hop = (ph, h = 0.22) => Math.abs(Math.sin(ph)) * h;

  // ================= environment =================
  const DAY = { top: 0x2a78f0, bot: 0xb5dcfb, sun: 0xffedd2, si: 4.0, hemi: 0.95, night: 0, el: 0.5, az: 0.75, cov: 0.5 };
  const NIGHT = { top: 0x0a1242, bot: 0x2b3c8c, sun: 0xa9c0ff, si: 1.3, hemi: 0.7, night: 1, el: 0.6, az: -0.5, cov: 0.56 };
  const MORN = { top: 0x4a86f0, bot: 0xffc9a0, sun: 0xffc488, si: 3.6, hemi: 0.8, night: 0, el: 0.22, az: 1.15, cov: 0.46 };
  const SKY = [
    [-11.6, MORN],
    [-6.5, MORN],
    [5.9, { top: 0x3a80f0, bot: 0xffd9b4, sun: 0xffd6a4, si: 3.8, hemi: 0.88, night: 0, el: 0.32, az: 1.0, cov: 0.48 }],
    [9, DAY],
    [88, DAY],
    [91.5, { top: 0x5a55c8, bot: 0xff9d78, sun: 0xff9a5a, si: 2.6, hemi: 0.85, night: 0.4, el: 0.2, az: -0.9, cov: 0.4 }],
    [95, NIGHT],
    [109, NIGHT],
    [114, { top: 0x5a7ae0, bot: 0xffb5c6, sun: 0xffc2a2, si: 2.4, hemi: 0.9, night: 0.15, el: 0.22, az: 1.0, cov: 0.5 }],
    [120, { top: 0x4a94ff, bot: 0xffdcc4, sun: 0xffe2c0, si: 3.0, hemi: 1.0, night: 0, el: 0.36, az: 1.0, cov: 0.5 }],
  ];
  const cA = new THREE.Color(), cB = new THREE.Color(), white = new THREE.Color(0xffffff), nightCloud = new THREE.Color(0x6a78c0), grassC = new THREE.Color(0x8fd07a);
  const sunDir = V(0, 1, 0), vTmp = V(0, 0, 0); let shadowR = 42, shadowC = null, rimAmt = 1;
  function skyAt(t) {
    let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++;
    const [t0, a] = SKY[i], [t1, b] = SKY[i + 1]; const u = eio(clamp((t - t0) / (t1 - t0)));
    const L = k => lerp(a[k], b[k], u);
    const key = a === b ? 'c' + i : i + ':' + Math.round(u * (t1 - t0) * 3);
    return { key, cov: L('cov'), top: cA.set(a.top).lerp(cB.set(b.top), u).clone(), bot: cA.set(a.bot).lerp(cB.set(b.bot), u).clone(), sun: cA.set(a.sun).lerp(cB.set(b.sun), u).clone(), si: L('si'), hemi: L('hemi'), night: L('night'), el: L('el'), az: L('az') };
  }
  function env(t, wt) {
    const k = skyAt(t);
    S.skyMat.uniforms.top.value.copy(k.top); S.skyMat.uniforms.bottom.value.copy(k.bot);
    scene.fog.color.copy(k.bot).lerp(k.top, 0.12);
    S.hemi.color.copy(k.top).lerp(white, 0.55); S.hemi.groundColor.copy(grassC).lerp(k.bot, 0.4); S.hemi.intensity = k.hemi * 0.3;
    const ea = k.el * 1.25;
    sunDir.set(Math.cos(ea) * Math.sin(k.az), Math.sin(ea), Math.cos(ea) * Math.cos(k.az));
    S.dir.color.copy(k.sun); S.dir.intensity = k.si;
    S.dir.target.position.set(shadowC ? shadowC[0] : camTgt.x, 0, shadowC ? shadowC[1] : camTgt.z);
    S.dir.position.copy(S.dir.target.position).addScaledVector(sunDir, 420);
    S.dir.target.updateMatrixWorld();
    const sc = S.dir.shadow.camera; sc.left = -shadowR; sc.right = shadowR; sc.top = shadowR; sc.bottom = -shadowR; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    S.dir.shadow.normalBias = 0.05 * shadowR / 42; S.dir.shadow.radius = shadowR > 80 ? 1.2 : 2.5;
    // back light so characters separate from the street behind them
    camera.getWorldDirection(vTmp); S.rim.target.position.copy(camTgt); S.rim.position.copy(camTgt).addScaledVector(vTmp, 30).add(V(0, 22, 0)); S.rim.target.updateMatrixWorld();
    S.rim.color.copy(k.sun).lerp(white, 0.5); S.rim.intensity = rimAmt * lerp(1.1, 0.7, k.night);
    if (!envCache.has(k.key)) {
      if (envCache.size > 5) { const old = envCache.keys().next().value; envCache.get(old).dispose(); envCache.delete(old); }
      envMat.uniforms.top.value.copy(k.top); envMat.uniforms.bottom.value.copy(k.bot); envMat.uniforms.ground.value.copy(grassC).lerp(k.bot, 0.5).multiplyScalar(0.55);
      envMat.uniforms.sunDir.value.copy(sunDir); envMat.uniforms.sunCol.value.copy(k.sun).multiplyScalar(k.night > 0.5 ? 0.5 : 2.0);
      envCache.set(k.key, pmrem.fromScene(envScene, 0.02).texture);
    }
    scene.environment = envCache.get(k.key); scene.environmentIntensity = lerp(0.8, 0.6, k.night);
    S.sunDir = sunDir; S.skyK = k;
    const n = k.night;
    const su = S.skyMat.uniforms; su.uSunDir.value.copy(sunDir); su.uSunCol.value.copy(k.sun); su.uNight.value = sstep(0.3, 0.8, n); su.uCov.value = k.cov ?? 0.5;
    su.uLit.value.copy(white).lerp(k.sun, 0.35).multiplyScalar(lerp(1.05, 0.22, n)); su.uDark.value.copy(k.top).lerp(k.bot, 0.6).multiplyScalar(lerp(0.85, 0.3, n)); su.uAurora.value = camPos.x > 400 ? sstep(0.6, 1, n) : 0;
    S.moon.visible = n > 0.5;
    S.moon.position.copy(camPos).add(V(-800, 1500, -2200)); S.moon.material.opacity = sstep(0.5, 0.9, n); S.moon.material.color.set(0xeef3ff).multiplyScalar(1.5);
    S.sky.position.copy(camPos); S.stars.position.copy(camPos);
    S.starMat.opacity = sstep(0.4, 1, n);
    renderer.toneMappingExposure = lerp(1.0, 1.3, n);
    WU.uSky.value.copy(k.top); WU.uHorizon.value.copy(k.bot); WU.uSunDir.value.copy(sunDir); WU.uSunCol.value.copy(k.sun).multiplyScalar(n > 0.5 ? 0.25 : 1); WU.uLight.value.copy(white).multiplyScalar(lerp(1, 0.32, n)); WU.fogColor.value.copy(scene.fog.color); WU.fogDensity.value = scene.fog.density;
    S.update(wt, n, camera);
    // crowd
    for (const m of crowd) {
      const w = m.walk, sw = Math.sin(wt * w.sp + w.ph), cw = Math.cos(wt * w.sp + w.ph);
      const a = w.a0 + sw * w.span, x = Math.cos(a) * w.r, z = Math.sin(a) * w.r;
      const dirSign = cw >= 0 ? 1 : -1;
      m.g.position.set(x, 0, z);
      m.g.rotation.y = Math.atan2(-Math.sin(a) * dirSign, Math.cos(a) * dirSign);
      const moving = Math.abs(cw);
      poseMonster(m, wt, { hop: hop(wt * 5 + w.ph, 0.2 * moving), wave: 0, emo: 'happy' });
    }
    for (const m of walkers) {
      const w = m.path, len = Math.hypot(w[2] - w[0], w[3] - w[1]), d = (wt * m.sp + m.ph) % (len * 2), fwd = d < len, u = (fwd ? d : len * 2 - d) / len;
      m.g.position.set(lerp(w[0], w[2], u), 0, lerp(w[1], w[3], u)); m.g.rotation.y = faceTo(w[0], w[1], w[2], w[3]) + (fwd ? 0 : PI);
      poseMonster(m, wt, { hop: hop(wt * 5.5 + m.ph, 0.16), emo: 'happy' });
    }
    // rain
    const rainOp = t > 91.5 && t < 98 ? kf(t, [[91.5, 0], [94, 0.55], [97.9, 0.55], [98, 0]]) : 0;
    S.rainMat.opacity = rainOp; S.rain.visible = rainOp > 0.01; S.setWet(t > 91 && t < 98.2 ? sstep(91.5, 93.5, t) : 0);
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

  function segIntro(T, wt) {
    if (T < 5.2) {                                   // the whole city from the air
      const u = eio(T / 5.2);
      setCam([lerp(-205, -128, u), lerp(150, 92, u), lerp(250, 176, u)], [lerp(-10, 6, u), lerp(26, 14, u), lerp(-40, -14, u)], 44);
      shadowR = 300; shadowC = [-20, -10]; rimAmt = 0;
      ui.title(pulse(T, 0.4, 4.7, 0.6));
    } else if (T < 9.6) {                            // street level, behind a monster car heading for the square
      const s0 = 96 + (T - 5.2) * 12.5, c = S.life.heroAt(s0), b = S.life.heroAt(s0 - 9.5), a = S.life.heroAt(s0 + 22);
      setCam([b[0] - 0.6, 2.9 + (T - 5.2) * 0.12, b[2] + 1.5], [a[0], 2.6, a[2] - 0.6], 50);
      shadowR = 80; shadowC = [c[0] + 30, c[2]]; rimAmt = 0.4;
      caps(T, [[5.5, 9.4, 'A whole monster city to explore']]);
    } else if (T < 13.4) {                           // low along the river towards the waterfall
      const u = (T - 9.6) / 3.8, e = eio(u);
      setCam([lerp(66.5, 62.5, e), lerp(1.2, 3.4, e), lerp(33.5, 20.5, e)], [lerp(63, 66, e), lerp(1.6, 4.0, e), lerp(0, -60, e)], 52);
      shadowR = 90; shadowC = [62, 0]; rimAmt = 0;
      caps(T, [[9.9, 13.2, 'Rivers, waterfalls, birds and animals']]);
    } else {                                         // around the fountain
      const u = (T - 13.4) / 4.2, a = lerp(1.25, -0.2, eio(u)), r = lerp(13.5, 11.2, u);
      setCam([Math.sin(a) * r, lerp(4.6, 2.5, eio(u)), Math.cos(a) * r], [0, lerp(2.6, 3.3, u), 0], 46);
      shadowR = 46; rimAmt = 0.5;
      caps(T, [[13.7, 17.3, 'The world is alive, down to the fountain']]);
    }
    S.life.heroS = T >= 4 && T < 10.5 ? 96 + (T - 5.2) * 12.5 : -1;
  }

  function segPick(t, wt) {
    const z0 = STAGE_Z;
    const p = kf(t, [[6, [0, 4.6, z0 + 16]], [13, [0.3, 3.8, z0 + 12.5]], [16, [1.7, 3.7, z0 + 14.5]], [18, [1.9, 3.6, z0 + 14]]], eio);
    const tg = kf(t, [[13, [0, 2.4, z0]], [16, [1.6, 2.3, z0]]], eio);
    setCam(p, tg, 38);
    const ringX = kf(t, [[6, 0], [7.8, 0], [8.4, -3.7], [9.6, -3.7], [10.2, 3.7], [11.4, 3.7], [12, 0], [18, 0]], eio);
    const picked = t >= 13;
    S.pickRing.visible = t < 15.3; S.pickRing.position.x = ringX; S.pickRing.scale.setScalar(1 + 0.08 * Math.sin(t * 8) + (picked ? 0.25 * pulse(t, 13, 13.8, 0.2) : 0));
    const st = [[caleb, -3.7, 'Caleb'], [logan, 0, 'Logan'], [emma, 3.7, 'Emma']];
    st.forEach(([m, x, name], i) => {
      const under = Math.abs(ringX - x) < 0.6 && t > 7 && t < 13;
      let y = 1.4, ry = 0, sc = 0.78, xx = x, zz = z0;
      let hp = hop(t * 3 + i * 1.3, under ? 0.3 : 0.1), wave = under ? 1 : 0;
      if (i === 1 && picked) {
        hp = 1.7 * Math.sin(PI * seg(t, 13, 13.9)); ry = PI * 2 * eio(seg(t, 13, 13.9)); wave = t < 15.2 ? 1 : 0;
        if (t >= 15.4) return;                    // leaps to the backpack (handled below)
      }
      if (i !== 1 && picked) wave = pulse(t, 13.2, 15.2, 0.3);
      const camL = [camPos.x, camPos.y, camPos.z];
      let emo = under ? 'happy' : 'neutral', look = under ? camL : [ringX, 2.2, z0 + 6];
      if (picked) { emo = i === 1 ? 'laugh' : em(t, [[13, 'wow'], [13.9, 'happy']]); look = i === 1 ? camL : [0, 2.6, z0]; }
      place(m, xx, y, zz, ry, sc); poseMonster(m, t, { hop: hp, wave, emo, lookAt: look, cheer: i === 1 && picked ? 1 : 0 });
      ui.lab('nm' + i, 'name', name, V(x, 0.55, z0 + 1.7), pulse(t, 6.9, 15.2, 0.3));
    });
    if (picked) hearts('ph', '💛', [0, 3.2, z0], t, 13.1, 3, 2);
    // kid arrives
    if (t >= 13.6) {
      const kx = kf(t, [[13.6, 10.5], [15.2, 6.2]], eout);
      const ry = kf(t, [[13.6, -PI / 2], [15.2, -PI / 2], [15.6, -1.1], [16.7, -1.1], [17.5, -3.6]], eio);
      place(kid, kx, 0.5, z0 + 2.4, ry);
      poseKid(kid, t, { walk: t < 15.2 ? 1 : 0, phase: (10.5 - kx) * 3.4, cheer: pulse(t, 16.6, 17.4, 0.25) * 0.9, hop: pulse(t, 16.6, 17.4, 0.2) * hop(t * 8, 0.14), headTurn: kf(t, [[17.1, 0], [17.6, -1.0]], eio), emo: em(t, [[13.6, 'happy'], [15.3, 'wow'], [16.5, 'laugh'], [17.4, 'happy']]), lookAt: t < 15.4 ? [0, 2, z0] : undefined });
      if (t >= 15.4) {
        const u = eio(seg(t, 15.4, 16.6));
        if (u < 1) {
          const ry0 = kid.g.rotation.y, bx = 6.2 + Math.sin(ry0) * -0.52, bz = z0 + 2.4 + Math.cos(ry0) * -0.52;
          const q = arc([0, 1.4, z0], [bx, 2.0, bz], u, 2.4);
          place(logan, q[0], q[1], q[2], u * PI * 2, lerp(0.78, 0.3, u)); poseMonster(logan, t, { cheer: 1, emo: 'laugh' });
        } else petOnBack(kid, logan, t);
      }
    }
    ui.banner(t < 13 ? 'Pick your starter monster' : 'Logan joins you!', Math.max(pulse(t, 6.6, 12.8, 0.3), pulse(t, 13.2, 15.3, 0.3)));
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
    const lookG = t > 25.6 && t < 29 ? [7.8, 1.9, 17.8] : t > 33 ? [11, 2.0, 7.5] : undefined;
    poseKid(kid, t, { walk: walking, phase: townDist(t) * 3.4, headTurn: lookG ? 0 : Math.sin(t * 0.9) * 0.55, emo: em(t, [[18, 'happy'], [20, 'wow'], [22.5, 'happy'], [26.9, 'laugh'], [28.9, 'happy'], [33.2, 'wow'], [34.7, 'brave']]), lookAt: lookG, think: pulse(t, 34.4, 35.4, 0.3) });
    petOnBack(kid, logan, t, { emo: em(t, [[18, 'happy'], [33.2, 'wow'], [34.7, 'brave']]) });
    // greeter
    const gx = kf(t, [[28.9, 7.8], [30.4, 16.5]], eio), gGo = t > 28.9 && t < 30.4;
    place(greeter, gx, 0, 17.8, gGo ? PI / 2 : -PI / 2);
    poseMonster(greeter, t, { wave: pulse(t, 25.2, 29.2, 0.3), talk: pulse(t, 26.7, 28.8, 0.2), hop: gGo ? hop(t * 7, 0.3) : hop(t * 4, 0.08), emo: em(t, [[18, 'happy'], [26.7, 'laugh'], [28.9, 'happy']]), lookAt: gGo ? undefined : [p[0], 1.6, p[2]] });
    ui.lab('act', 'act', '<b>E</b>Talk', V(7.8, 2.75, 17.8), pulse(t, 25.0, 26.6, 0.25));
    ui.lab('gb', 'bubble', 'Nice day for pie!', V(7.8, 2.85, 17.8), pulse(t, 26.7, 28.9, 0.25));
    // rival arrives
    if (t > 32.2) {
      const rx = kf(t, [[32.2, 18], [34, 11]], eout);
      place(rival, rx, 0, 7.5, -PI / 2);
      poseMonster(rival, t, { hop: t < 34 ? hop(t * 7, 0.35) : hop(t * 4, 0.06), talk: pulse(t, 34.3, 35.9, 0.2), point: pulse(t, 34.2, 36, 0.3), emo: em(t, [[32, 'smug'], [34.3, 'brave']]), lookAt: [p[0], 1.6, p[2]] });
      ui.lab('rb', 'bubble', 'Duel me!', V(11, 3.0, 7.5), pulse(t, 34.2, 36.1, 0.25));
      const cop = pulse(t, 34.7, 36.05, 0.25);
      ui.choices(`<div class="${t > 35.3 ? 'on' : ''}">Yes!</div><div>No thanks</div>`, cop);
    }
    const co = kf(t, [[18, [-1.2, 8.5, 17]], [22, [-0.8, 3.1, 8.2]], [26, [2.0, 3.1, 8.6]], [30, [3.2, 3.2, 9.0]], [33.5, [3.5, 3.5, 11.5]]], eio);
    const to = kf(t, [[18, [-1, 5, -14]], [22, [-0.6, 2.6, -6]], [30, [0, 2.3, -3]], [33.5, [3.5, 3.0, 0]]], eio);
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
    poseKid(kid, wt, { cheer: pulse(t, 56.2, 58.2, 0.3) * 0.9, tilt: Math.sin(t * 24) * 0.07 * pulse(t, 53.1, 54.0, 0.15), cream: kCream, hop: pulse(t, 56.3, 58.2, 0.2) * hop(t * 7, 0.18), think: Math.max(pulse(t, 39.2, 42.9, 0.3), pulse(t, 48.6, 50.3, 0.3)), lookAt: [Rv[0], 2.2, Rv[2]],
      emo: em(t, [[36, 'brave'], [36.6, 'scared'], [38.8, 'think'], [43.05, 'happy'], [45.7, 'laugh'], [47.2, 'scared'], [48.3, 'think'], [50.5, 'sad'], [53.1, 'wow'], [53.6, 'laugh'], [54.0, 'brave'], [56.1, 'laugh']]) });
    // pet out of the backpack
    const pu = eio(seg(t, 36.3, 37.1));
    if (pu <= 0) petOnBack(kid, logan, t, { emo: 'brave' });
    else {
      const q = arc([K[0] - 0.52, 1.5, K[2]], [5.7, 0, 8.7], pu, 1.2);
      const shots = [44.6, 54.0, 54.9, 55.8];
      let kick = 0; for (const s of shots) kick = Math.max(kick, pulse(t, s - 0.25, s + 0.3, 0.2));
      place(logan, q[0], q[1], q[2], PI / 2 - 0.65 + (1 - pu) * PI, lerp(0.3, 0.42, pu));
      poseMonster(logan, wt, { hop: kick * 0.5 + pulse(t, 53.2, 54.0, 0.2) * hop(t * 9, 0.2) + pulse(t, 56.3, 58.2, 0.2) * hop(t * 8, 0.3), wave: kick, talk: kick, cheer: pulse(t, 56.3, 58.2, 0.25), lookAt: [Rv[0], 2, Rv[2]],
        emo: em(t, [[36, 'brave'], [44.6, 'roar'], [45.7, 'laugh'], [47.2, 'scared'], [53.1, 'wow'], [54, 'roar'], [56.1, 'laugh']]) });
    }
    // rival
    const windUp = Math.max(pulse(t, 36.5, 38.35, 0.3), pulse(t, 47.1, 47.75, 0.2));
    const rCream = pulse(t, 45.7, 47.2, 0.2);
    const gig = Math.max(pulse(t, 45.7, 47.0, 0.2), pulse(t, 54.2, 54.7, 0.15), pulse(t, 55.1, 55.6, 0.15));
    const fall = eio(seg(t, 56.0, 56.7));
    place(rival, Rv[0], 0, Rv[2], -PI / 2 + 0.55);
    poseMonster(rival, wt, { waveR: windUp, waveL: fall, tilt: Math.sin(t * 26) * 0.1 * gig, cream: rCream, lean: -1.35 * fall, hop: fall * 0.25 + hop(t * 9, 0.12) * gig, talk: Math.max(gig, fall), squash: 0.06 * gig, lookAt: fall > 0.3 ? undefined : [K[0], 1.5, K[2]],
      emo: em(t, [[36, 'smug'], [44.9, 'scared'], [45.7, 'wow'], [46.1, 'laugh'], [47.1, 'smug'], [53.1, 'laugh'], [54.15, 'wow'], [54.5, 'laugh'], [55.05, 'wow'], [55.4, 'laugh']]) });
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
    poseKid(kid, t, { cheer: pulse(t, 68.2, 70.4, 0.3) * 0.9, hop: pulse(t, 68.3, 70.2, 0.2) * hop(t * 7, 0.15), point: pulse(t, 60.4, 61.7, 0.25), emo: em(t, [[58, 'happy'], [62.8, 'love'], [66.2, 'wow'], [68.2, 'laugh'], [70.6, 'love']]), lookAt: t < 61.9 ? [-13, 2.6, -7.6] : [-14.4, 0.8, -2.9] });
    place(keeper, -13, 1.0, -7.6, 0); poseMonster(keeper, t, { wave: pulse(t, 58.3, 60.2, 0.3), talk: pulse(t, 58.6, 60, 0.2), hop: hop(t * 3, 0.06), emo: em(t, [[58, 'happy'], [58.6, 'laugh'], [60.2, 'happy'], [67.7, 'wow'], [69, 'laugh']]), lookAt: t < 61.9 ? [-10.2, 1.5, -2.9] : [-14.4, 0.8, -2.9] });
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
    place(logan, pp[0], 0, pp[2], 0.35, sc);
    poseMonster(logan, t, { squash: 0.12 * Math.abs(Math.sin((t - 62.8) * 8)) * eat, talk: eat, hop: joy * hop(t * 6.5, 0.4) + hop(t * 3, 0.05), cheer: joy, emo: em(t, [[58, 'happy'], [60.4, 'wow'], [62.8, 'love'], [65.6, 'happy'], [66.2, 'wow'], [68.5, 'laugh']]), lookAt: t > 61.6 && t < 62.8 ? [-14.6, 1.3, -4.4] : [-10.2, 1.6, -2.9] });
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
    poseKid(kid2, wt, { cheer: pulse(t, 86.3, 88.2, 0.3) * 0.9, hop: pulse(t, 86.4, 88.2, 0.2) * hop(t * 7, 0.18), think: Math.max(pulse(t, 74, 77.1, 0.3), pulse(t, 81, 84.1, 0.3)), lookAt: [O[0], 2, O[2]], emo: em(t, [[72, 'scared'], [73.8, 'think'], [77.2, 'happy'], [79.5, 'brave'], [80.4, 'laugh'], [81.0, 'think'], [84.2, 'happy'], [85.6, 'brave'], [86, 'laugh']]) });
    const shots = [79.5, 85.6];
    let kick = 0; for (const s of shots) kick = Math.max(kick, pulse(t, s - 0.25, s + 0.35, 0.2));
    place(caleb, -7.4, 0, 11.3, PI / 2 - 0.65, 0.74);
    poseMonster(caleb, wt, { hop: kick * 0.5 + hop(t * 3, 0.05) + pulse(t, 86.4, 88.2, 0.2) * hop(t * 8, 0.3), wave: kick, talk: kick, cheer: pulse(t, 86.4, 88.2, 0.25), lookAt: [O[0], 2, O[2]], emo: em(t, [[72, 'brave'], [79.4, 'roar'], [80.4, 'laugh'], [81.6, 'brave'], [85.5, 'roar'], [86, 'laugh']]) });
    const wind = Math.max(pulse(t, 72.3, 73.35, 0.25), pulse(t, 80.2, 85.9, 0.25));
    const gig = Math.max(pulse(t, 80.4, 81.6, 0.2), pulse(t, 86.0, 86.6, 0.2));
    place(splash, O[0], 0, O[2], -PI / 2 + 0.55);
    poseMonster(splash, wt, { waveR: wind, waveL: fall, tilt: Math.sin(t * 26) * 0.1 * gig, lean: -1.35 * fall, hop: fall * 0.25 + hop(t * 9, 0.12) * gig, talk: Math.max(gig, fall), squash: 0.07 * gig, lookAt: fall > 0.3 ? undefined : [K[0], 1.5, K[2]], emo: em(t, [[72, 'smug'], [79.8, 'scared'], [80.4, 'wow'], [80.9, 'laugh'], [82, 'smug'], [85.6, 'scared'], [86, 'laugh']]) });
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
      const gu = eio(seg(t, 90.4, 93.3)), gp = [lerp(K[0], Tp[0], gu), 1.2, lerp(K[2], Tp[2], gu)];
      poseKid(kid, t, { headTurn: t < 90.3 ? Math.sin(t * 2.3) * 0.5 : 0, think: pulse(t, 88.2, 90.2, 0.3), point: pulse(t, 91.2, 93.3, 0.3), emo: em(t, [[88, 'sad'], [89.6, 'think'], [90.4, 'wow'], [91.4, 'happy']]), lookAt: t > 90.3 ? gp : undefined });
      place(logan, 1.0, 0, 5.9, PI - 0.3, 0.8); poseMonster(logan, t, { hop: hop(t * 3, 0.06), emo: em(t, [[88, 'think'], [90.4, 'wow'], [91.4, 'happy']]), lookAt: t > 90.3 ? gp : [K[0], 1.6, K[2]] });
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
      place(kid, 7.5, 0, -5.4, faceTo(7.5, -5.4, 9, -9)); poseKid(kid, t, { armsUp: gasp * 0.7, hop: gasp * hop(t * 9, 0.15), emo: em(t, [[93.6, 'wow'], [95.2, 'scared'], [96.5, 'brave']]), lookAt: [8.8, 3.7, -8.7], point: pulse(t, 96.5, 98, 0.3) });
      place(logan, 6.0, 0, -5.0, faceTo(6.0, -5.0, 9, -9), 0.8); poseMonster(logan, t, { hop: gasp * hop(t * 9, 0.3) + hop(t * 3, 0.05), emo: em(t, [[93.6, 'wow'], [95.2, 'angry'], [96.5, 'brave']]), lookAt: [8.8, 3.7, -8.7] });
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
      const col = cA.setRGB(lerp(1.3, 0.85, u0), lerp(0.5, 0.05, u0), lerp(0.08, 0.0, u0));
      fire.setAt(i, lerp(from[0], to[0], u) + sx * spread * 0.6, lerp(from[1], to[1], u) + sy * spread + Math.sin(wt * 9 + i) * 0.06 + u0 * u0 * 0.5, lerp(from[2], to[2], u) + sz * spread, (0.1 + 0.3 * u0) * amt * (u0 > 0.85 ? (1 - u0) / 0.15 : 1), col);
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
      place(kid, kx, 0, kz, ry); poseKid(kid, t, { walk: 1, phase: u * 12 * 3.3, emo: 'brave', lookAt: [Vp[0], 3, Vp[2]] });
      place(logan, kx - 1.5, 0, kz + 1.3, ry, 0.8); poseMonster(logan, t, { hop: hop(u * 12 * 3 + 1, 0.25), emo: 'brave', lookAt: [Vp[0], 3, Vp[2]] });
      setCam([kx - 8.5, 5.6, kz + 10.5], [kx + 4.5, 1.3, kz - 2.2], 42);
      place(villain, Vp[0], 0, Vp[2], -PI / 2); poseMonster(villain, t, { hop: hop(t * 2, 0.05), emo: 'smug', lookAt: [kx, 1.5, kz] });
      caps(t, [[98.3, 102.4, 'The first mission: rescue the baby monsters']]);
    } else {
      setCam(kf(t, [[102.6, [MX + 1.3, 5.0, 23]], [113, [MX + 1.5, 4.7, 21.5]]]), [MX + 1.4, 4.6, 3], 40);
      const cheer = pulse(t, 110.3, 113.2, 0.3);
      place(kid, K[0], 0, K[2], PI / 2 - 0.5); poseKid(kid, wt, { cheer: cheer * 0.9, hop: cheer * hop(t * 7, 0.16), think: pulse(t, 105, 107.3, 0.3), lookAt: [Vp[0], 3.4, Vp[2]], emo: em(t, [[102.6, 'scared'], [104.8, 'think'], [107.4, 'brave'], [110.2, 'laugh']]) });
      const kick = pulse(t, 109.1, 109.9, 0.2);
      place(logan, P[0], 0, P[2], PI / 2 - 0.6, 0.8); poseMonster(logan, wt, { hop: kick * 0.5 + cheer * hop(t * 8, 0.3) + hop(t * 3, 0.04), wave: kick, cheer, talk: kick, lookAt: [Vp[0], 3.4, Vp[2]], emo: em(t, [[102.6, 'scared'], [104.6, 'brave'], [109.1, 'roar'], [110.2, 'laugh']]) });
      const roar = pulse(t, 102.7, 104.4, 0.3), fall = eio(seg(t, 110.2, 110.9)), gig = pulse(t, 109.8, 110.4, 0.15);
      const breathing = t > 103.5 && t < 110;
      place(villain, Vp[0], 0, Vp[2], -PI / 2 + 0.4);
      poseMonster(villain, wt, { wave: roar * 0.8 + fall, talk: Math.max(roar, fall, breathing ? 1 : 0), lean: -1.3 * fall, hop: fall * 0.12, tilt: Math.sin(t * 24) * 0.08 * Math.max(gig, fall * 0.6), lookAt: fall > 0.3 ? undefined : [K[0], 1.4, K[2]], emo: em(t, [[102.6, 'roar'], [109.75, 'wow'], [110.2, 'laugh']]) });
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
      poseMonster(b, t, { hop: hop(t * (u > 0 ? 8 : 5) + i * 2, u > 0 ? 0.25 : 0.1), cheer: u, emo: u > 0.2 ? 'love' : (t > 110.3 ? 'happy' : 'scared'), lookAt: u > 0.2 ? [MX - 3.5, 1.5, 3] : [MX + 4.3, 3, 3] });
    });
    // snow critters watch from the trees
    [[-11.5, -7.5], [-8.6, -10.2], [22.5, -1.5], [-15.5, -3.2]].forEach(([x, z], i) => { const sc = t > 102.6 && t < 110.2; place(critters[i], MX + x, 0, z, faceTo(x, z, 2, 3)); poseMonster(critters[i], t, { hop: hop(t * (sc ? 9 : 4) + i * 1.7, sc ? 0.06 : 0.22), emo: sc ? 'scared' : (t > 110.2 ? 'laugh' : 'wow'), lookAt: [MX + 4.3, 3, 3], cheer: t > 110.4 ? 1 : 0 }); });
    if (t > 111.4) hearts('bh', '💖', [MX - 0.3, 1.2, 5.5], t, 111.6, 3, 1.6);
    hud(t, 22, 1);
  }

  function segEnd(t, wt) {
    S.fill.intensity = 0;
    S.cageTop.position.y = 4.2;
    setCam(kf(t, [[113, [MX - 1.3, 2.7, 14.2]], [120, [MX - 1.3, 2.4, 12.6]]], eio), [MX - 1.3, 1.45, 4.5], 40);
    place(kid, MX - 3.6, 0, 3.4, 0.5); poseKid(kid, t, { cheer: pulse(t, 115.6, 117.5, 0.3) * 0.8, hop: pulse(t, 115.6, 117.5, 0.2) * hop(t * 7, 0.15), emo: em(t, [[113, 'love'], [115.6, 'laugh']]), lookAt: [MX - 0.3, 0.5, 5.5] });
    place(logan, MX - 5.2, 0, 4.0, 0.5, 0.8); poseMonster(logan, t, { hop: hop(t * 4, 0.12), cheer: pulse(t, 115.6, 118, 0.3), emo: em(t, [[113, 'happy'], [115.6, 'laugh']]), lookAt: [MX - 0.3, 0.5, 5.5] });
    place(villain, MX + 5.6, 0, 2.2, -PI / 2); poseMonster(villain, t, { lean: -1.3, hop: 0.12, talk: 1, wave: 1, tilt: Math.sin(t * 20) * 0.04, emo: 'laugh' });
    [[-11.5, -7.5], [-8.6, -10.2], [22.5, -1.5], [-15.5, -3.2]].forEach(([x, z], i) => { place(critters[i], MX + x, 0, z, faceTo(x, z, 0, 5)); poseMonster(critters[i], t, { hop: hop(t * 5 + i * 1.7, 0.25), emo: 'happy', cheer: 1 }); });
    const idx = t < 114.1 ? 0 : t < 114.8 ? 1 : t < 115.4 ? 2 : 1;
    const chosen = t >= 115.6;
    babies.forEach((b, i) => {
      const x = MX - 1.6 + i * 1.3, z = 5.3 + (i % 2) * 0.5;
      const sel = idx === i && t > 113.4;
      place(b, x, 0, z, 0.1 * (1 - i));
      poseMonster(b, t, { hop: hop(t * 6 + i * 2, sel ? 0.32 : 0.12) + (chosen && i === 1 ? 0.5 * Math.abs(Math.sin((t - 115.6) * 5)) * pulse(t, 115.6, 117.4, 0.2) : 0), cheer: sel ? 1 : 0, emo: chosen && i === 1 ? 'love' : sel ? 'happy' : 'neutral', lookAt: [MX - 3.6, 1.6, 3.4] });
      if (sel) { babyRing.visible = true; babyRing.position.set(x, 0.2, z); babyRing.scale.setScalar(1 + 0.1 * Math.sin(t * 8)); }
    });
    if (chosen) hearts('eh', '💖', [MX - 0.3, 1.1, 5.8], t, 115.6, 3, 0.75);
    ui.banner(chosen ? 'A new pet joins the family!' : 'Choose one baby to keep', Math.max(pulse(t, 113.3, 115.5, 0.25), pulse(t, 115.7, 117.0, 0.25)));
    hud(t, 22, 1);
    caps(t, [[113.3, 116.6, 'Pick one rescued baby to raise as your second pet']]);
    ui.end(sstep(116.7, 117.7, t));
  }

  // ================= frame =================
  function segDebug(n, t) {
    const z0 = 24, EM = ['happy', 'laugh', 'wow', 'angry', 'sad', 'scared', 'smug', 'love', 'brave', 'roar', 'think', 'neutral'];
    if (n === 3) {
      setCam([0, 1.9, z0 + 5.2], [0, 1.35, z0], 36);
      place(kid, -2.2, 0, z0, 0.35); poseKid(kid, t, { emo: 'wow', lookAt: [0, 2, z0 + 5] });
      place(kid2, -0.7, 0, z0, 0.1); poseKid(kid2, t, { cheer: 1, hop: 0.2 });
      place(ghost, 3.4, 0, z0 - 1, -0.3); poseKid(ghost, t, { walk: 1, phase: 1.3 });
      place(logan, 0.7, 0, z0 + 0.4, 0, 0.5); poseMonster(logan, t, { emo: 'love', lookAt: [-0.7, 2, z0] });
      place(kid, -2.2, 0, z0, 0.35);
      const k3 = kid; return;
    }
    setCam([0, 1.7, z0 + (n === 1 ? 13 : 6.6)], [0, n === 1 ? 2.2 : 1.15, z0], 36);
    const row = n === 0 ? [caleb, logan, emma] : n === 1 ? [rival, splash, greeter, keeper, villain] : babies;
    row.forEach((m, i) => { const x = (i - (row.length - 1) / 2) * (n === 1 ? 3.1 : n === 2 ? 1.2 : 2.4); place(m, x, 0, z0 + (m === villain ? -3 : n === 2 ? 3 : 0), (i - (row.length - 1) / 2) * -0.25, n === 0 ? 1 : undefined); poseMonster(m, t + n, { emo: n === 0 ? ['happy', 'wow', 'love'][i] : EM[(i + n * 3) % 12], lookAt: [0, 1.7, z0 + 7] }); });
  }
  function update(T) {
    const t = T - SHIFT, wt = worldTime(t);
    for (const d of dyn) d.visible = false;
    S.tvRing.visible = false; S.tvNews.visible = false; S.tvIdle.visible = true; S.fill.intensity = 0; S.fill.distance = 40;
    S.goods[0].visible = true; S.cageTop.position.y = 0; S.pickRing.visible = false;
    shadowR = 42; shadowC = null; rimAmt = 1;
    ui.begin();
    ui.wm(t < 116.7 ? 0.92 : 0);
    if (T >= 9000) segDebug(Math.round(T - 9000), 5);
    else if (T < INTRO) segIntro(T, wt);
    else if (t < 18) segPick(t, wt);
    else if (t < 36) segTown(t, wt);
    else if (t < 58) segDuel(t, wt);
    else if (t < 72) segShop(t, wt);
    else if (t < 88) segRead(t, wt);
    else if (t < 98) segHelp(t, wt);
    else if (t < 113) segMtn(t, wt);
    else segEnd(t, wt);
    if (window.CAM) { const c = window.CAM; setCam([c[0], c[1], c[2]], [c[3], c[4], c[5]], c[6] || 40); shadowR = c[7] || 60; ui.begin(); }
    const f = frozenAmt(t);
    ui.frozen(f); if (f > 0.01) ui.tint('#7fb0ff', f * 0.16);
    camera.position.copy(camPos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(camTgt); camera.updateMatrixWorld(true);
    env(T >= 9000 ? 20 : t, wt);
    scene.updateMatrixWorld(true);
    ui.flush(camera);
  }

  renderer.info.autoReset = false;
  window.renderAt = T => { renderer.info.reset(); const t0 = performance.now(); update(T); const t1 = performance.now(); composer.render(); renderer.getContext().finish(); window.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, upd: Math.round(t1 - t0), draw: Math.round(performance.now() - t1) }; };
  window.DURATION = 120 + SHIFT;
  window.renderAt(0);
  window.ready = true;
}
init().catch(e => { window.initError = String(e && e.stack || e); console.error(e); });
