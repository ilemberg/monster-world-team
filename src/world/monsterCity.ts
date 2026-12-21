// The monster city from preview video v2, running live.
// World geometry comes straight from the preview code in ./v2; this file adds
// the renderer pipeline, the day/night clock, the crowd, and physics colliders.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
// @ts-ignore preview code is plain JS
import { buildTextures } from './v2/tex.js';
// @ts-ignore
import { WU } from './v2/water.js';
// @ts-ignore
import { buildWorld } from './v2/world.js';
// @ts-ignore
import { makeMonster, poseMonster } from './v2/actors.js';
// @ts-ignore
import { rng, lerp, sstep, faceTo } from './v2/core.js';
import type { R } from '../engine/physics';

type Sky = { top: number; bot: number; sun: number; si: number; hemi: number; night: number; el: number; az: number; cov: number };
const DAY: Sky = { top: 0x2a78f0, bot: 0xb5dcfb, sun: 0xffedd2, si: 4.0, hemi: 0.95, night: 0, el: 0.5, az: 0.75, cov: 0.5 };
const NIGHT: Sky = { top: 0x0a1242, bot: 0x2b3c8c, sun: 0xa9c0ff, si: 1.3, hemi: 0.7, night: 1, el: 0.6, az: -0.5, cov: 0.56 };
const MORN: Sky = { top: 0x4a86f0, bot: 0xffc9a0, sun: 0xffc488, si: 3.6, hemi: 0.8, night: 0, el: 0.22, az: 1.15, cov: 0.46 };
const DUSK: Sky = { top: 0x5a55c8, bot: 0xff9d78, sun: 0xff9a5a, si: 2.6, hemi: 0.85, night: 0.4, el: 0.2, az: -0.9, cov: 0.4 };
// one full day is 20 minutes; phase 0..1
const DAY_SECONDS = 20 * 60;
const CYCLE: [number, Sky][] = [[0, MORN], [0.08, DAY], [0.55, DAY], [0.62, DUSK], [0.68, NIGHT], [0.92, NIGHT], [1, MORN]];

const eio = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

export async function buildMonsterCity(renderer: THREE.WebGLRenderer, RAPIER: R, world: InstanceType<R['World']>) {
  await Promise.all(['700 60px Fredoka', '600 30px Fredoka', '500 30px Fredoka'].map((f) => document.fonts.load(f)));
  buildTextures();

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbfe6ff, 0.0015);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 6000);
  const S: any = buildWorld(scene);
  // resting state of things the video animated
  S.tvRing.visible = false; S.tvNews.visible = false; S.tvIdle.visible = true; S.fill.intensity = 0;
  S.goods[0].visible = true; S.cageTop.position.y = 0; S.pickRing.visible = false;
  addColliders(scene, S, RAPIER, world);

  // ---------- post-processing, as in the video ----------
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.blendIntensity = 0.9;
  ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 12 });
  ao.enabled = new URLSearchParams(location.search).get('q') !== 'fast';
  composer.addPass(ao);
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 k=c.rgb; if(!(k.r>=0.0)) k.r=0.0; if(!(k.g>=0.0)) k.g=0.0; if(!(k.b>=0.0)) k.b=0.0; gl_FragColor=vec4(min(k,vec3(7.0)),1.0); }',
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.34, 0.6, 1.1);
  composer.addPass(bloom);
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vig: { value: 0.55 }, sat: { value: 1.1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float vig; uniform float sat; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.2126,.7152,.0722)); c.rgb=mix(vec3(l),c.rgb,sat); vec2 d=vUv-.5; c.rgb*=1.0-vig*dot(d,d)*1.5; gl_FragColor=c; }',
  }));
  composer.addPass(new OutputPass());
  const resize = () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(size);
    composer.setSize(innerWidth, innerHeight);
    ao.setSize(size.x, size.y);
  };
  addEventListener('resize', resize);

  // ---------- sky light probe, rebuilt only when the sky changes ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, ground: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ vec3 d=normalize(vP); vec3 c=mix(bottom,top,pow(max(d.y,0.0),0.6)); c=mix(c,ground,smoothstep(0.0,-0.25,d.y)); c+=sunCol*pow(max(dot(d,sunDir),0.0),60.0)*3.0; gl_FragColor=vec4(c,1.0); }',
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), envMat));
  const envCache = new Map<string, THREE.Texture>();

  const cA = new THREE.Color(), cB = new THREE.Color(), white = new THREE.Color(0xffffff), grassC = new THREE.Color(0x8fd07a);
  const sunDir = new THREE.Vector3(0, 1, 0), vTmp = new THREE.Vector3();
  function skyAt(phase: number) {
    let i = 0; while (i < CYCLE.length - 2 && phase > CYCLE[i + 1][0]) i++;
    const [t0, a] = CYCLE[i], [t1, b] = CYCLE[i + 1];
    const u = eio(Math.min(1, Math.max(0, (phase - t0) / (t1 - t0))));
    const L = (k: keyof Sky) => lerp(a[k], b[k], u);
    const key = a === b ? 'c' + i : i + ':' + Math.round(u * 40);
    return {
      key, cov: L('cov'), si: L('si'), hemi: L('hemi'), night: L('night'), el: L('el'), az: L('az'),
      top: cA.set(a.top).lerp(cB.set(b.top), u).clone(), bot: cA.set(a.bot).lerp(cB.set(b.bot), u).clone(), sun: cA.set(a.sun).lerp(cB.set(b.sun), u).clone(),
    };
  }

  // ---------- crowd: monsters strolling the square and the sidewalks ----------
  const cr = rng(5);
  const cols = [0xff7a59, 0x7fd8ff, 0xb388ff, 0xff9ecb, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xfda4af, 0x93c5fd];
  const shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['horns', 'antenna', 'ears', 'tuft', 'fin', 'spikes', 'floppy', 'stalks'];
  const pats = ['spots', 'stripes', 'patches', 'scales', undefined], tails = ['cone', 'fluff', 'devil', 'dino', 'fish'];
  const accs = [undefined, 'scarf', 'cap', undefined, 'bowtie', 'headband', undefined], teeth = ['one', 'under', undefined, 'fang', 'grin'], iris = [0x3a2a1a, 0x1c7ed6, 0x2f9e44, 0xe8590c, 0x7048e8];
  const randomMonster = (c: number, i: number, sz: number): any => makeMonster({ color: c, shape: shapes[i % 6], eyes: 1 + (i % 3), top: tops[(i * 3 + 1) % 8], pattern: pats[i % 5], tail: tails[(i * 2) % 5], acc: tops[(i * 3 + 1) % 8] === 'stalks' ? 'bowtie' : accs[i % 7], fur: i % 3 === 0, gloss: i % 3 === 1, teeth: teeth[i % 5], iris: iris[i % 5], size: sz });
  const crowd = cols.map((c, i) => {
    const m = randomMonster(c, i, lerp(0.7, 1.1, cr())); scene.add(m.g);
    m.walk = { r: 10 + (i % 4) * 2.2, a0: cr() * 6.28, sp: lerp(0.06, 0.12, cr()) * (i % 2 ? 1 : -1) };
    return m;
  });
  const walkers = [[-150, 7.3, -34, 7.3], [-60, -7.3, -170, -7.3], [-120, 7.9, -40, 7.9], [-36, -7.6, -110, -7.6], [-90, 6.9, -150, 6.9], [7.3, -40, 7.3, -130], [-3.6, 84, -3.6, 50], [3.4, 52, 3.4, 86], [-7.4, -120, -7.4, -36], [40, 7.4, 120, 7.4], [-6.9, 36, -6.9, 78], [-48, -7.2, -130, -7.2]].map((w, i) => {
    const m = randomMonster(cols[(i * 3 + 2) % cols.length], i + 4, lerp(0.75, 1.15, cr())); m.path = w; m.sp = lerp(1.1, 1.7, cr()); m.ph = cr() * 40; scene.add(m.g); return m;
  });
  const hop = (ph: number, h = 0.22) => Math.abs(Math.sin(ph)) * h;

  let clock = DAY_SECONDS * 0.1; // start in the morning light
  let wt = 100;

  function update(dt: number, focus: THREE.Vector3) {
    clock = (clock + dt) % DAY_SECONDS;
    wt += dt;
    const k = skyAt(clock / DAY_SECONDS), n = k.night;
    S.skyMat.uniforms.top.value.copy(k.top); S.skyMat.uniforms.bottom.value.copy(k.bot);
    scene.fog!.color.copy(k.bot).lerp(k.top, 0.12);
    S.hemi.color.copy(k.top).lerp(white, 0.55); S.hemi.groundColor.copy(grassC).lerp(k.bot, 0.4); S.hemi.intensity = k.hemi * 0.3;
    const ea = k.el * 1.25;
    sunDir.set(Math.cos(ea) * Math.sin(k.az), Math.sin(ea), Math.cos(ea) * Math.cos(k.az));
    S.dir.color.copy(k.sun); S.dir.intensity = k.si;
    S.dir.target.position.set(focus.x, 0, focus.z);
    S.dir.position.copy(S.dir.target.position).addScaledVector(sunDir, 420);
    S.dir.target.updateMatrixWorld();
    const sr = 42, sc = S.dir.shadow.camera;
    sc.left = -sr; sc.right = sr; sc.top = sr; sc.bottom = -sr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    S.dir.shadow.normalBias = 0.05; S.dir.shadow.radius = 2.5;
    camera.getWorldDirection(vTmp);
    S.rim.target.position.copy(focus); S.rim.position.copy(focus).addScaledVector(vTmp, 30).add(new THREE.Vector3(0, 22, 0)); S.rim.target.updateMatrixWorld();
    S.rim.color.copy(k.sun).lerp(white, 0.5); S.rim.intensity = lerp(1.1, 0.7, n);
    if (!envCache.has(k.key)) {
      if (envCache.size > 5) { const old = envCache.keys().next().value!; envCache.get(old)!.dispose(); envCache.delete(old); }
      envMat.uniforms.top.value.copy(k.top); envMat.uniforms.bottom.value.copy(k.bot); envMat.uniforms.ground.value.copy(grassC).lerp(k.bot, 0.5).multiplyScalar(0.55);
      envMat.uniforms.sunDir.value.copy(sunDir); envMat.uniforms.sunCol.value.copy(k.sun).multiplyScalar(n > 0.5 ? 0.5 : 2.0);
      envCache.set(k.key, pmrem.fromScene(envScene, 0.02).texture);
    }
    scene.environment = envCache.get(k.key)!; scene.environmentIntensity = lerp(0.8, 0.6, n);
    S.sunDir = sunDir; S.skyK = k;
    const su = S.skyMat.uniforms;
    su.uSunDir.value.copy(sunDir); su.uSunCol.value.copy(k.sun); su.uNight.value = sstep(0.3, 0.8, n); su.uCov.value = k.cov;
    su.uLit.value.copy(white).lerp(k.sun, 0.35).multiplyScalar(lerp(1.05, 0.22, n)); su.uDark.value.copy(k.top).lerp(k.bot, 0.6).multiplyScalar(lerp(0.85, 0.3, n)); su.uAurora.value = 0;
    const cp = camera.position;
    S.moon.visible = n > 0.5;
    S.moon.position.copy(cp).add(new THREE.Vector3(-800, 1500, -2200)); S.moon.material.opacity = sstep(0.5, 0.9, n);
    S.sky.position.copy(cp); S.stars.position.copy(cp);
    S.starMat.opacity = sstep(0.4, 1, n);
    renderer.toneMappingExposure = lerp(1.0, 1.3, n);
    WU.uSky.value.copy(k.top); WU.uHorizon.value.copy(k.bot); WU.uSunDir.value.copy(sunDir); WU.uSunCol.value.copy(k.sun).multiplyScalar(n > 0.5 ? 0.25 : 1);
    WU.uLight.value.copy(white).multiplyScalar(lerp(1, 0.32, n)); WU.fogColor.value.copy(scene.fog!.color); WU.fogDensity.value = (scene.fog as THREE.FogExp2).density;
    S.update(wt, n, camera);

    for (const m of crowd) {
      const w = m.walk, a = w.a0 + wt * w.sp;
      m.g.position.set(Math.cos(a) * w.r, 0, Math.sin(a) * w.r);
      m.g.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(w.sp), Math.cos(a) * Math.sign(w.sp));
      poseMonster(m, wt, { hop: hop(wt * 5 + w.r, 0.2), emo: 'happy' });
    }
    for (const m of walkers) {
      const w = m.path, len = Math.hypot(w[2] - w[0], w[3] - w[1]), d = (wt * m.sp + m.ph) % (len * 2), fwd = d < len, u = (fwd ? d : len * 2 - d) / len;
      m.g.position.set(lerp(w[0], w[2], u), 0, lerp(w[1], w[3], u)); m.g.rotation.y = faceTo(w[0], w[1], w[2], w[3]) + (fwd ? 0 : Math.PI);
      poseMonster(m, wt, { hop: hop(wt * 5.5 + m.ph, 0.16), emo: 'happy' });
    }
  }

  return {
    scene, camera, composer, ao, update,
    skipTime: (s: number) => { clock = (clock + s) % DAY_SECONDS; },
    get timeOfDay() { return clock / DAY_SECONDS; },
  };
}

/**
 * Static triangle-mesh colliders from the world's solid meshes. Water, glass panes,
 * particles, instanced life and anything see-through are skipped, so the child walks
 * on streets, plaza and bridges and bumps into buildings, the fountain and trees.
 */
function addColliders(scene: THREE.Scene, S: any, RAPIER: R, world: InstanceType<R['World']>) {
  const skipMats = new Set<THREE.Material>([S.riverMat, S.skyMat, S.starMat, S.mistMat, S.rainMat, S.snowMat, S.lampPoolMat].filter(Boolean));
  const skipRoots = new Set<THREE.Object3D>([S.sky, S.moon, S.stars, S.rain, S.snow].filter(Boolean));
  // moving things (cars, airship, ducks, fish, shop goods, cage lid) never get static colliders
  const addRoot = (x: any) => {
    if (!x) return;
    if (x.isObject3D) skipRoots.add(x);
    else if (x.g?.isObject3D) skipRoots.add(x.g);
    else if (Array.isArray(x)) x.forEach(addRoot);
  };
  if (S.life) for (const k of Object.keys(S.life)) addRoot(S.life[k]);
  addRoot(S.goods); addRoot(S.cageTop);
  scene.updateMatrixWorld(true);
  let tris = 0, meshes = 0;
  const v = new THREE.Vector3();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as any).isInstancedMesh || skipRoots.has(m)) return;
    let p: THREE.Object3D | null = m.parent; while (p) { if (skipRoots.has(p)) return; p = p.parent; }
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (mats.some((x) => skipMats.has(x) || x.transparent || (x as any).isShaderMaterial || x.depthWrite === false)) return;
    if (m.userData.dyn || m.userData.noCollide) return;
    const g = m.geometry;
    const pos = g.attributes.position;
    if (!pos || pos.count < 3) return;
    const verts = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); verts[i * 3] = v.x; verts[i * 3 + 1] = v.y; verts[i * 3 + 2] = v.z; }
    let idx: Uint32Array;
    if (g.index) idx = new Uint32Array(g.index.array);
    else { idx = new Uint32Array(pos.count); for (let i = 0; i < pos.count; i++) idx[i] = i; }
    const desc = RAPIER.ColliderDesc.trimesh(verts, idx);
    if (desc) { world.createCollider(desc); tris += idx.length / 3; meshes++; }
  });
  console.info(`[colliders] ${meshes} meshes, ${tris} triangles`);
}
