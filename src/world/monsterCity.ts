// The monster city: puts the parts in v2/ together and runs them.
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
import { lerp, sstep } from './v2/core.js';
import type { R } from '../engine/physics';
import { SOFT } from '../engine/thin';
import { updateMatrices } from '../engine/cull';
import { buildPrograms, sendAll, letGo } from '../engine/warm';
import { step } from '../ui/loading';
import { Paper } from '../fx/paper';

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
  await step('textures');
  buildTextures();
  await step('city');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbfe6ff, 0.0015);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 6000);
  const S: any = buildWorld(scene);
  // resting state of things the video animated
  S.tvRing.visible = false; S.tvNews.visible = false; S.tvIdle.visible = true; S.fill.intensity = 0;
  S.goods[0].visible = true; S.cageTop.position.y = 0; S.pickRing.visible = false;
  await step('walls');
  addColliders(scene, S, RAPIER, world);
  // the walls have holes where the windows are (glass has no collider): a full block inside every building, right behind the wall, so nobody climbs in through a window
  for (const b of S.facades) world.createCollider(RAPIER.ColliderDesc.cuboid((b.x1 - b.x0) / 2 - 0.1, (b.H + 1) / 2, (b.z1 - b.z0) / 2 - 0.1).setTranslation((b.x0 + b.x1) / 2, (b.H - 1) / 2 + 0.5, (b.z0 + b.z1) / 2));

  // ---------- post-processing, as in the video ----------
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.blendIntensity = 0.9;
  ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 12 });
  ao.enabled = new URLSearchParams(location.search).get('q') === 'best'; // it draws the whole city a second time, so only when asked for (or Q)
  composer.addPass(ao);
  const paper = new Paper(); paper.into(composer);
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 k=c.rgb; if(!(k.r>=0.0)) k.r=0.0; if(!(k.g>=0.0)) k.g=0.0; if(!(k.b>=0.0)) k.b=0.0; gl_FragColor=vec4(min(k,vec3(7.0)),1.0); }',
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.34, 0.6, 1.1);
  composer.addPass(bloom); paper.bloom = bloom;
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vig: { value: 0.55 }, sat: { value: 1.1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float vig; uniform float sat; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.2126,.7152,.0722)); c.rgb=mix(vec3(l),c.rgb,sat); vec2 d=vUv-.5; c.rgb*=1.0-vig*dot(d,d)*1.5; gl_FragColor=c; }',
  }));
  const last = new OutputPass() as OutputPass & { uniforms: Record<string, THREE.IUniform>; material: THREE.RawShaderMaterial };
  // By day the picture ends in softer tones: white walls and yellow signs keep their colour in the noon sun.
  // `uDay` 1 = that, 0 = the film look the nights, rooms, caves and space were made with.
  last.uniforms.uDay = { value: 0 };
  last.material.fragmentShader = last.material.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float uDay;').replace('gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );', 'gl_FragColor.rgb = mix( ACESFilmicToneMapping( gl_FragColor.rgb ), NeutralToneMapping( gl_FragColor.rgb * 1.16 ), uDay );');
  composer.addPass(last);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight; camera.zoom = Math.max(0.78, Math.min(1, camera.aspect / 1.5)); camera.updateProjectionMatrix(); // half a screen wide: step back a little, so both sides are still seen
    renderer.getDrawingBufferSize(size);
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
    ao.setSize(size.x, size.y);
    reflRT.setSize(Math.max(2, Math.round(size.x / 2.5)), Math.max(2, Math.round(size.y / 2.5)));
  };
  addEventListener('resize', resize);

  // ---------- water mirror ----------
  // One extra half-size picture of the world, seen from under the water surface nearest the
  // camera (the fountain basin on the plaza, otherwise the river), so the water reflects
  // the real buildings, trees and monsters. Water at another height uses the sky colours.
  const reflRT = new THREE.WebGLRenderTarget(Math.max(2, size.x >> 1), Math.max(2, size.y >> 1), { type: THREE.HalfFloatType });
  WU.tRefl.value = reflRT.texture as any;
  const mirrorCam = new THREE.PerspectiveCamera();
  const SKY_LAYER = 5;
  const waters: THREE.Mesh[] = [];
  scene.traverse((o: any) => { if (o.isMesh && o.material?.uniforms?.uDeep) waters.push(o); });
  const basin = waters.filter((w) => S.fWater?.includes(w.material)).map((w) => { w.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(w.matrixWorld); return { p, r: (w.geometry as any).parameters?.radius ?? 1 }; }).sort((x, y) => y.r - x.r)[0];
  // what is under the water must not show up in the mirror: the mirror camera's near plane lies on the
  // water itself (a clipping plane would do too, but needs a second program for every material)
  const under = new THREE.Plane(), cut = new THREE.Vector4(), corner = new THREE.Vector4();
  const cutAt = (h: number) => {
    under.normal.set(0, 1, 0); under.constant = -h + 0.02; under.applyMatrix4(mirrorCam.matrixWorldInverse); const m = mirrorCam.projectionMatrix, e = m.elements;
    cut.set(under.normal.x, under.normal.y, under.normal.z, under.constant);
    corner.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(corner));
    e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; mirrorCam.projectionMatrixInverse.copy(m).invert();
  };
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  const frustum = new THREE.Frustum(), viewM = new THREE.Matrix4(), ball = new THREE.Sphere();
  const spheres = new Map<THREE.Mesh, THREE.Sphere>();
  /** is any water close by and in view? if not, there is no need for the mirror picture at all */
  function waterInView() {
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(viewM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const w of waters) {
      let b = spheres.get(w); if (!b) { if (!w.geometry.boundingBox) w.geometry.computeBoundingBox(); w.updateWorldMatrix(true, false); const bx = w.geometry.boundingBox!.clone().applyMatrix4(w.matrixWorld); boxes.set(w, bx); b = bx.getBoundingSphere(new THREE.Sphere()); spheres.set(w, b); }
      if (boxes.get(w)!.distanceToPoint(camera.position) >= 60 || !frustum.intersectsSphere(ball.copy(b))) continue;
      // a river winds through a box as big as half the city: look at its pieces
      let bits = pieces.get(w); if (bits === undefined) pieces.set(w, bits = piecesOf(w, b)); if (!bits) return true;
      for (const c of bits) if (c.center.distanceTo(camera.position) - c.radius < 60 && frustum.intersectsSphere(c)) return true;
    }
    return false;
  }
  const pieces = new Map<THREE.Mesh, THREE.Sphere[] | null>();
  /** a long water mesh as balls of about 24 m, null when it is small or made of a few big triangles */
  function piecesOf(w: THREE.Mesh, whole: THREE.Sphere) {
    if (whole.radius < 80) return null;
    const p = w.geometry.attributes.position, ix = w.geometry.index, n = ix ? ix.count : p.count, cells = new Map<string, THREE.Box3>(), t = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i + 2 < n; i += 3) {
      t.forEach((v, k) => v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(w.matrixWorld)); if (t[0].distanceTo(t[1]) > 60 || t[1].distanceTo(t[2]) > 60) return null;
      const key = `${Math.floor(t[0].x / 24)},${Math.floor(t[0].z / 24)}`; let b = cells.get(key); if (!b) cells.set(key, b = new THREE.Box3()); for (const v of t) b.expandByPoint(v);
    }
    return [...cells.values()].map((b) => b.getBoundingSphere(new THREE.Sphere()));
  }
  const boxes = new Map<THREE.Mesh, THREE.Box3>();
  function reflect() {
    if (renderPass.scene !== scene || !waterInView()) { WU.uReflOn.value = 0; return; }
    if (WU.uReflOn.value && frameN % 2) return; // every other frame is plenty for a rippling mirror
    WU.uReflOn.value = 0;
    const cp = camera.position;
    const h = basin && Math.hypot(cp.x - basin.p.x, cp.z - basin.p.z) < 40 ? basin.p.y : -1.25;
    if (cp.y < h + 0.1) return;
    // mirror the camera through the water plane
    camera.updateMatrixWorld();
    camera.getWorldDirection(vA);
    mirrorCam.copy(camera);
    mirrorCam.position.set(cp.x, 2 * h - cp.y, cp.z);
    vB.copy(cp).add(vA); vB.y = 2 * h - vB.y;
    mirrorCam.up.set(0, 1, 0); mirrorCam.lookAt(vB);
    // rippling water shows no more than the houses round it, and every metre further costs the processor dearly
    const reach = h > -1 ? 92 : 115; mirrorCam.far = reach; mirrorCam.updateProjectionMatrix(); mirrorCam.updateMatrixWorld();
    S.sky.layers.enable(SKY_LAYER);
    WU.uTexMat.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    WU.uReflY.value = h;
    for (const w of waters) w.visible = false;
    const oldShadow = renderer.shadowMap.needsUpdate, oldTarget = renderer.getRenderTarget();
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(reflRT); renderer.clear();
    // the sky dome first (it is far beyond the mirror's reach), then the world near the water on top
    const oldAuto = renderer.autoClear; renderer.autoClear = false;
    mirrorCam.far = 4000; mirrorCam.updateProjectionMatrix(); mirrorCam.layers.set(SKY_LAYER); renderer.render(scene, mirrorCam);
    mirrorCam.far = reach; mirrorCam.updateProjectionMatrix(); cutAt(h); mirrorCam.layers.set(0); renderer.clearDepth(); renderer.render(scene, mirrorCam);
    renderer.autoClear = oldAuto;
    renderer.setRenderTarget(oldTarget); renderer.shadowMap.needsUpdate = oldShadow;
    for (const w of waters) w.visible = true;
    WU.uReflOn.value = 1;
  }
  let ready = true, turn = 0;
  const composerRender = composer.render.bind(composer);
  let frameN = 0;
  composer.render = (dt?: number) => {
    if (!ready) return; // a room is still being made ready, behind the black screen
    // place everything once a frame (three.js would do it again for every picture it draws)
    const other = renderPass.scene !== scene;
    if (!other) { scene.matrixWorldAutoUpdate = false; updateMatrices(scene); }
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = other || frameN++ % 2 === 0; // shadows every other frame, the frames the mirror rests, so every frame costs the same
    last.uniforms.uDay.value = other ? 0 : noon * (1 - (paper.on && !paper.hush ? Math.min(1, paper.k * 3) : 0));
    paper.frame(renderPass.camera as THREE.PerspectiveCamera); reflect(); composerRender(dt);
  };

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
  // One picture, painted over each time the sky changes. A new one each time was never given back to the
  // graphics card (4 MB, about 160 times in a day of the game); rooms and the dressing room share it.
  let envWait = 0, envNow = '', envPic: THREE.WebGLRenderTarget | null = null; { const P = pmrem as unknown as { _allocateTarget(): THREE.WebGLRenderTarget }, make = P._allocateTarget.bind(pmrem); P._allocateTarget = () => (envPic ??= make()); }

  const cA = new THREE.Color(), cB = new THREE.Color(), white = new THREE.Color(0xffffff), grassC = new THREE.Color(0x8fd07a);
  /** the colours of the season's sky by day (year/year.ts) */
  const tint = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), k: 0 };
  const sunDir = new THREE.Vector3(0, 1, 0), vTmp = new THREE.Vector3();
  function skyAt(phase: number) {
    let i = 0; while (i < CYCLE.length - 2 && phase > CYCLE[i + 1][0]) i++;
    const [t0, a] = CYCLE[i], [t1, b] = CYCLE[i + 1];
    const u = eio(Math.min(1, Math.max(0, (phase - t0) / (t1 - t0))));
    const L = (k: keyof Sky) => lerp(a[k], b[k], u);
    const key = a === b ? 'c' + i : i + ':' + Math.round(u * 40);
    const tk = Math.round(tint.k * (1 - L('night')) * 24) / 24;
    return {
      key: key + '|' + (tk ? tk.toFixed(2) + tint.bot.getHexString().replace(/(.)./g, '$1') : ''), cov: L('cov'), si: L('si'), hemi: L('hemi'), night: L('night'), el: L('el'), az: L('az'),
      top: cA.set(a.top).lerp(cB.set(b.top), u).lerp(tint.top, tk).clone(), bot: cA.set(a.bot).lerp(cB.set(b.bot), u).lerp(tint.bot, tk).clone(), sun: cA.set(a.sun).lerp(cB.set(b.sun), u).lerp(tint.sun, tk).clone(),
    };
  }

  let clock = DAY_SECONDS * 0.1; // start in the morning light
  let still = false, dark = 0, darkTo = 0;
  /** 1 by day, 0 at night: how much of the calm daylight there is */ let noon = 0;
  let wt = 100;

  function update(dt: number, focus: THREE.Vector3) {
    if (!still) clock = (clock + dt) % DAY_SECONDS; // (net/sky.ts keeps it together with the family's clock)
    wt += dt;
    const k = skyAt(clock / DAY_SECONDS), n = k.night;
    S.skyMat.uniforms.top.value.copy(k.top); S.skyMat.uniforms.bottom.value.copy(k.bot);
    scene.fog!.color.copy(k.bot).lerp(k.top, 0.12);
    S.hemi.color.copy(k.top).lerp(white, 0.55); S.hemi.groundColor.copy(grassC).lerp(k.bot, 0.4); S.hemi.intensity = k.hemi * 0.3;
    // the noon sun is bright, not blinding: the light goes back a little where it is strongest
    noon = 1 - sstep(0.1, 0.7, n); const calm = noon * sstep(2.6, 4, k.si);
    const ea = k.el * 1.25;
    sunDir.set(Math.cos(ea) * Math.sin(k.az), Math.sin(ea), Math.cos(ea) * Math.cos(k.az));
    S.dir.color.copy(k.sun); S.dir.intensity = k.si * (1 - 0.3 * calm);
    S.dir.target.position.set(focus.x, 0, focus.z);
    S.dir.position.copy(S.dir.target.position).addScaledVector(sunDir, 420);
    S.dir.target.updateMatrixWorld();
    const sr = S.shade || 38, sc = S.dir.shadow.camera;
    sc.left = -sr; sc.right = sr; sc.top = sr; sc.bottom = -sr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    S.dir.shadow.normalBias = S.shade ? 0.4 : 0.05; S.dir.shadow.radius = 2.5;
    camera.getWorldDirection(vTmp);
    S.rim.target.position.copy(focus); S.rim.position.copy(focus).addScaledVector(vTmp, 30).add(new THREE.Vector3(0, 22, 0)); S.rim.target.updateMatrixWorld();
    S.rim.color.copy(k.sun).lerp(white, 0.5); S.rim.intensity = lerp(1.1, 0.7, n) * (1 - 0.5 * calm);
    // a night without lamps is darker than others (mission 3)
    dark += (darkTo - dark) * Math.min(1, dt * 0.9); const dim = 1 - 0.62 * dark * n; S.hemi.intensity *= dim; S.dir.intensity *= dim; S.rim.intensity *= dim;
    // the light from the sky is a small picture of its own: while the weather turns, a new one three times a second is plenty
    envWait -= dt;
    if (envNow !== k.key && (envWait <= 0 || !scene.environment)) {
      envWait = 0.35; envNow = k.key;
      envMat.uniforms.top.value.copy(k.top); envMat.uniforms.bottom.value.copy(k.bot); envMat.uniforms.ground.value.copy(grassC).lerp(k.bot, 0.5).multiplyScalar(0.55);
      envMat.uniforms.sunDir.value.copy(sunDir); envMat.uniforms.sunCol.value.copy(k.sun).multiplyScalar(n > 0.5 ? 0.5 : 2.0);
      scene.environment = pmrem.fromScene(envScene, 0.02).texture;
    }
    scene.environmentIntensity = lerp(0.8, 0.6, n) * dim;
    S.sunDir = sunDir; S.skyK = k;
    const su = S.skyMat.uniforms;
    su.uSunDir.value.copy(sunDir); su.uSunCol.value.copy(k.sun); su.uNight.value = sstep(0.3, 0.8, n); su.uCov.value = k.cov;
    su.uLit.value.copy(white).lerp(k.sun, 0.35).multiplyScalar(lerp(1.05, 0.22, n)); su.uDark.value.copy(k.top).lerp(k.bot, 0.6).multiplyScalar(lerp(0.85, 0.3, n)); su.uAurora.value = sstep(0.55, 1, n) * (S.aurora ?? 0);
    const cp = camera.position;
    S.moon.visible = n > 0.5;
    S.moon.position.copy(cp).add(new THREE.Vector3(-800, 1500, -2200)); S.moon.material.opacity = sstep(0.5, 0.9, n);
    S.sky.position.copy(cp); S.stars.position.copy(cp);
    S.starMat.opacity = sstep(0.4, 1, n);
    renderer.toneMappingExposure = lerp(1.0, 1.3, n);
    WU.uSky.value.copy(k.top); WU.uHorizon.value.copy(k.bot); WU.uSunDir.value.copy(sunDir); WU.uSunCol.value.copy(k.sun).multiplyScalar(n > 0.5 ? 0.25 : 1);
    WU.uLight.value.copy(white).multiplyScalar(lerp(1, 0.32, n)); WU.fogColor.value.copy(scene.fog!.color); WU.fogDensity.value = (scene.fog as THREE.FogExp2).density;
    S.update(wt, n, camera);

  }

  return {
    scene, camera, composer, ao, update, S, resize, renderPass, reflRT,
    tint,
    /** water meshes hidden while the mirror picture is taken (add the sea's) */
    waters,
    /** the world as a colouring book (mission 12) */ paper,
    /** Draw a different scene (a room) through the same post-processing, or the city again with null. */
    show(other: THREE.Scene | null, made = false) {
      const was = renderPass.scene; if (was !== scene && was !== other) letGo(was); // the room the child just left
      renderPass.scene = other ?? scene; ao.scene = other ?? scene; const n = ++turn; ready = true;
      if (!other || made || ((window as any).__noLoop && !/[?&]warm/.test(location.search))) return;
      ready = false; void buildPrograms(renderer, other, camera).then(() => sendAll(renderer, other, camera, undefined, Infinity)).catch((e) => console.error('ERR room', e)).then(() => { if (n === turn) ready = true; });
    },
    /** Get a scene ready while the game goes on: `show(it, true)` then changes to it at once. */
    prepare(other: THREE.Scene) { if ((window as any).__noLoop && !/[?&]warm/.test(location.search)) return; other.updateMatrixWorld(true); void buildPrograms(renderer, other, camera).then(() => sendAll(renderer, other, camera, undefined, 12e6)).catch((e) => console.error('ERR prepare', e)); },
    /** false while a room's programs are being built: keep the screen black until then */
    get ready() { return ready; },
    /** the sun and the moon stand still (a mission that needs the night) */ set still(v: boolean) { still = v; }, get still() { return still; },
    /** the time of the day, in seconds of play */ get clock() { return clock; }, set clock(v: number) { clock = v; }, DAY: DAY_SECONDS,
    /** 0 = a night like others, 1 = pitch dark (comes and goes softly) */ set dark(v: number) { darkTo = v; },
    skipTime: (s: number) => { clock = (clock + s) % DAY_SECONDS; },
    /** on to the next night, or the next day */
    sleep: (day: boolean) => { for (let i = 0; i < 400; i++) { clock = (clock + 3) % DAY_SECONDS; const k = skyAt(clock / DAY_SECONDS); if (day ? k.night < 0.02 : k.night > 0.98) break; } },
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
  const v = new THREE.Vector3(), box = new THREE.Box3();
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
    if (desc) {
      // a single pole or post: cars pass through it
      box.setFromArray(verts); if (box.max.y - box.min.y > 1.2 && box.max.x - box.min.x < 1.3 && box.max.z - box.min.z < 1.3) desc.setCollisionGroups(SOFT); world.createCollider(desc); tris += idx.length / 3; meshes++; }
  });
  console.info(`[colliders] ${meshes} meshes, ${tris} triangles`);
}
