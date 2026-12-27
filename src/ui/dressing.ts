// The dressing room: a little stage with a mirror wall and light bulbs where the child sees itself
// big, turns around, and every hat, hair style and costume shows as a picture on its own body. It
// is drawn instead of the city while it is open, so changing clothes is always smooth.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Kit } from '../world/kit';
import { dressKid, undress, type Wear } from '../actors/look';
import { DEFAULT_WEAR, type Slot } from '../actors/outfit';
import { buildPrograms, sendAll } from '../engine/warm';
// @ts-ignore preview code is plain JS
import { poseKid } from '../world/v2/actors.js';

const PI = Math.PI, HEAD: Slot[] = ['hat', 'glasses', 'style', 'hair', 'face', 'eyes', 'skin'], BEHIND: Slot[] = ['back', 'pack'];
interface Pic { canvas: HTMLCanvasElement; wear: Wear; slot: Slot; key: string }

export class DressingRoom {
  on = false;
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60); private set = new THREE.Group();
  private kid: any = null; private key = ''; private composer: EffectComposer; private w = 0; private h = 0;
  private yaw = 0.35; private yawTo = 0.35; private hop = 0; private t = 0; private slot: Slot = 'suit';
  private look = new THREE.Vector3(0, 1.2, 0); private eye = new THREE.Vector3(0, 1.5, 6);
  private pics: Pic[] = []; private done = new Map<string, HTMLCanvasElement>(); private picCam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  private stars: THREE.InstancedMesh; private star: { p: THREE.Vector3; v: THREE.Vector3; r: number; t: number }[] = []; private bulbs: THREE.MeshBasicMaterial; private glow: THREE.PointsMaterial;

  constructor(private renderer: THREE.WebGLRenderer, private env: () => THREE.Texture | null) {
    const S = this.scene; S.background = new THREE.Color(0x2a1f4e); S.environmentIntensity = 0.34;
    const key = new THREE.DirectionalLight(0xfff0d8, 1.35), fill = new THREE.DirectionalLight(0xc8d8ff, 0.45), rim = new THREE.DirectionalLight(0xff9ad8, 1.1); key.position.set(3, 5, 6); fill.position.set(-5, 2, 4); rim.position.set(-2, 4, -6); S.add(key, fill, rim, new THREE.HemisphereLight(0xffffff, 0x8a6aa8, 0.4)); S.add(this.set);
    // the curtain, a wide half circle of soft folds
    const cur = new THREE.CylinderGeometry(6.4, 6.4, 8, 260, 1, true, PI * 0.5, PI), P = cur.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), r = 6.4 + Math.sin(a * 46) * 0.17 + Math.sin(a * 19) * 0.1; P.setX(i, Math.sin(a) * r); P.setZ(i, Math.cos(a) * r); } cur.computeVertexNormals();
    const curtain = new THREE.Mesh(cur, new THREE.MeshStandardMaterial({ color: 0x8a2a7a, roughness: 0.85, side: THREE.DoubleSide })); curtain.position.set(0, 3.6, 1.6); curtain.rotation.y = 0; this.set.add(curtain);
    const k = new Kit();
    // checkered floor
    for (let i = -8; i <= 8; i++) for (let j = -7; j <= 4; j++) k.box(1, 0.1, 1, (i + j) & 1 ? 0xb9a2dc : 0x6d53a8, i, -0.42, j);
    // the round stage: three steps with a gold rim
    k.cyl(1.9, 1.95, 0.2, 0xd9548f, 0, -0.27, 0, {}, 56).cyl(1.5, 1.55, 0.18, 0xf2c14e, 0, -0.12, 0, {}, 56).cyl(1.42, 1.42, 0.06, 0xf6e7ff, 0, -0.03, 0, {}, 56).add(new THREE.TorusGeometry(1.93, 0.05, 10, 60), 0xe0a92e, 0, -0.17, 0, { rx: PI / 2 });
    // the mirror arch behind the stage
    k.add(new THREE.TorusGeometry(1.75, 0.16, 12, 48, PI), 0xe0a92e, 0, 2.1, -2.3).box(0.32, 2.5, 0.32, 0xe0a92e, -1.75, 0.87, -2.3).box(0.32, 2.5, 0.32, 0xe0a92e, 1.75, 0.87, -2.3);
    // racks of clothes on both sides, hat stands, boxes and shoes
    const C = [0xff5d73, 0xffc928, 0x3d8bff, 0x4fd06a, 0x9b5cff, 0xff8a1f, 0x5ce1e6, 0xff7ac8];
    for (const s of [-1, 1]) {
      const x = s * 3.7; k.cyl(0.04, 0.04, 2.3, 0xc9ccd8, x, 1.9, -2.2, { rz: PI / 2 }, 10); for (const q of [-1.15, 1.15]) k.cyl(0.05, 0.05, 2.3, 0xc9ccd8, x + q, 0.75, -2.2, {}, 10).ball(0.09, 0xe0a92e, x + q, 1.96, -2.2);
      for (let i = 0; i < 8; i++) { const cx = x - 0.95 + i * 0.27, c = C[(i * 3 + (s > 0 ? 1 : 0)) % 8]; k.add(new THREE.TorusGeometry(0.06, 0.012, 6, 12), 0xc9ccd8, cx, 1.86, -2.2, { ry: PI / 2 }); k.box(0.12, 0.62 + (i % 3) * 0.14, 0.5, c, cx, 1.42 - (i % 3) * 0.07, -2.2, { rx: 0.03 * (i % 2 ? 1 : -1) }).box(0.1, 0.24, 0.72, c, cx, 1.62, -2.2); }
      for (let i = 0; i < 4; i++) k.box(0.3, 0.16, 0.42, C[(i * 2 + 3) % 8], x - 0.8 + i * 0.52, -0.28, -1.9).box(0.26, 0.12, 0.16, 0xf4f0e6, x - 0.8 + i * 0.52, -0.15, -1.9);
      // hat stand
      const hx = s * 2.7; k.cyl(0.05, 0.05, 2.2, 0x8a5a32, hx, 0.7, -1.2, {}, 10).cyl(0.36, 0.42, 0.1, 0x8a5a32, hx, -0.33, -1.2, {}, 22); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5, y = 1.75 - (i % 2) * 0.45, ax = hx + Math.sin(a) * 0.26, az = -1.2 + Math.cos(a) * 0.26; k.cyl(0.2, 0.22, 0.2, C[(i * 3 + 2) % 8], ax, y, az, {}, 18).cyl(0.32, 0.32, 0.035, C[(i * 3 + 2) % 8], ax, y - 0.1, az, {}, 22); }
      // a stack of present boxes
      k.box(0.7, 0.5, 0.7, C[s > 0 ? 6 : 0], s * 2.55, -0.12, 0.2, { ry: 0.3 }).box(0.74, 0.1, 0.18, 0xf4f0e6, s * 2.55, 0.1, 0.2, { ry: 0.3 }).box(0.5, 0.38, 0.5, C[s > 0 ? 7 : 1], s * 2.58, 0.33, 0.18, { ry: -0.2 }).ball(0.12, 0xff5d73, s * 2.66, 0.58, 0.18).ball(0.12, 0xff5d73, s * 2.48, 0.58, 0.18);
    }
    k.mesh(this.set, { roughness: 0.55 });
    const glass = new THREE.Mesh(new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(-1.66, -0.35); q.lineTo(1.66, -0.35); q.lineTo(1.66, 2.1); q.absarc(0, 2.1, 1.66, 0, PI, false); q.lineTo(-1.66, -0.35); return q; })(), 30), new THREE.MeshStandardMaterial({ color: 0x9fb8e8, metalness: 0.9, roughness: 0.16, emissive: 0x4a5aa8, emissiveIntensity: 0.35 })); glass.position.z = -2.34; this.set.add(glass);
    // light bulbs all round the arch
    const B = new Kit(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI; B.ball(0.085, 0xfff2c4, Math.cos(a) * 1.75, 2.1 + Math.sin(a) * 1.75, -2.1); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B.ball(0.085, 0xfff2c4, s * 1.75, 0 + i * 0.42, -2.1);
    this.bulbs = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.set.add(new THREE.Mesh(B.geo(), this.bulbs));
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d')!, gg = gx.createRadialGradient(32, 32, 1, 32, 32, 31); gg.addColorStop(0, '#fff0c0'); gg.addColorStop(0.3, '#ffcf6a66'); gg.addColorStop(1, '#ffb84000'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const at: number[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI; at.push(Math.cos(a) * 1.75, 2.1 + Math.sin(a) * 1.75, -2); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) at.push(s * 1.75, i * 0.42, -2);
    this.glow = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(gc), size: 0.75, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.set.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), this.glow));
    // a soft round shadow under the feet
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const x = sc.getContext('2d')!, gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, '#1a0a3acc'); gr.addColorStop(1, '#1a0a3a00'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); sh.position.y = 0.006; this.set.add(sh);
    // stars that jump up at every change
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, r = i % 2 ? 0.45 : 1; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(0, 1); }
    this.stars = new THREE.InstancedMesh(new THREE.ShapeGeometry(st), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), 44); for (let i = 0; i < 44; i++) { this.stars.setColorAt(i, new THREE.Color(C[i % 8])); this.star.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, t: 0 }); } this.stars.frustumCulled = false; this.set.add(this.stars);
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType })); this.composer.addPass(new RenderPass(S, this.cam)); this.composer.addPass(new OutputPass());
  }

  /** Build its programs while the game loads, so the closet opens at once. */
  async warm(wear?: Wear, cloth?: THREE.Object3D) { if (cloth) this.scene.add(cloth); this.scene.environment = this.env(); this.show(wear ?? { ...DEFAULT_WEAR } as Wear);
    // the small pictures on the buttons go straight to the screen, which takes programs of their own
    { const R = this.renderer, was = R.getRenderTarget(); R.setRenderTarget(null); for (const o of [this.kid.g, cloth]) if (o) R.compile(o, this.picCam, this.scene); R.setRenderTarget(was); }
    await buildPrograms(this.renderer, this.scene, this.cam); await sendAll(this.renderer, this.scene, this.cam); if (cloth) this.scene.remove(cloth); this.close(); }
  open(wear: Wear) { this.on = true; this.scene.environment = this.env(); this.yaw = 1.6; this.yawTo = 0.3; this.show(wear); }
  close() { this.on = false; this.pics.length = 0; if (this.kid) { this.scene.remove(this.kid.g); undress(this.kid); this.kid = null; this.key = ''; } }
  /** Dress the child on the stage. */
  show(wear: Wear, pop = false) {
    const key = JSON.stringify(wear); if (key === this.key) return; this.key = key;
    if (this.kid) { this.scene.remove(this.kid.g); undress(this.kid); }
    this.kid = dressKid(wear); this.scene.add(this.kid.g);
    if (pop) { this.hop = 1; for (const s of this.star) { const a = Math.random() * 6.28; s.p.set(Math.sin(a) * 0.5, 0.5 + Math.random() * 1.2, Math.cos(a) * 0.5); s.v.set(Math.sin(a) * (1 + Math.random() * 2), 2 + Math.random() * 3, Math.cos(a) * (1 + Math.random() * 2)); s.t = 0.9 + Math.random() * 0.5; s.r = Math.random() * 6; } }
  }
  /** Which part is being changed: the camera goes close to the face, or the child turns its back. */
  part(slot: Slot) { if (slot === this.slot) return; this.slot = slot; this.yawTo = BEHIND.includes(slot) ? PI - 0.55 : 0.3; this.yaw = this.yaw % (PI * 2); }
  turn(d: number) { this.yawTo += d; }
  /** A picture of the child wearing this, for a button. Made one per frame, kept while nothing else changes. */
  picture(canvas: HTMLCanvasElement, wear: Wear, slot: Slot) { this.pics = this.pics.filter((q) => q.canvas !== canvas); const key = JSON.stringify(Object.entries(wear).sort()) + slot + canvas.width, old = this.done.get(key); if (old) { canvas.getContext('2d')!.drawImage(old, 0, 0); return; } this.pics.push({ canvas, wear, slot, key }); }
  /** a picture right now, for something in the world (the painter in the aquarium) */
  snap(wear: Wear, slot: Slot, n: number) { const canvas = document.createElement('canvas'); canvas.width = canvas.height = n; this.scene.environment = this.env(); this.takePicture({ canvas, wear, slot, key: 'snap' + Math.random() }); return canvas; }
  private takePicture(q: Pic) {
    const R = this.renderer, S = this.scene, kid = dressKid(q.wear), n = q.canvas.width * 2, pr = R.getPixelRatio();
    poseKid(kid, 1.1, { emo: 'happy' }); kid.g.rotation.y = BEHIND.includes(q.slot) ? PI - 0.6 : HEAD.includes(q.slot) ? 0.42 : 0.38; S.add(kid.g); kid.g.updateMatrixWorld(true);
    const at = new THREE.Vector3(), k = kid.size.userData.k as number; let d = 6.1; if (q.slot === 'body') { kid.head.getWorldPosition(at); at.y -= 0.12; d = 3.3; } else if (q.slot === 'tall') { at.set(0, 1.34, 0); d = 6.7; } else if (HEAD.includes(q.slot)) { kid.head.getWorldPosition(at); at.y += q.slot === 'hat' ? 0.16 : 0.04; d = q.slot === 'face' || q.slot === 'glasses' ? 1.95 : 2.7; } else if (q.slot === 'print' || q.slot === 'shirt') { at.set(0, 1.3 * k, 0); d = 1.9 * k; } else if (q.slot === 'legs' || q.slot === 'pants') { at.set(0, 0.72 * k, 0); d = 3.1 * k; } else at.set(0, 1.26, 0);
    this.picCam.position.set(at.x, at.y + d * 0.1, d); this.picCam.lookAt(at);
    const bg = S.background, was = this.kid?.g.visible, ex = R.toneMappingExposure; S.background = new THREE.Color(0xcfe4ff); this.set.visible = false; if (this.kid) this.kid.g.visible = false;
    R.toneMappingExposure = 1; R.setRenderTarget(null); R.setPixelRatio(1); const size = R.getSize(new THREE.Vector2()), m = Math.min(n, size.x, size.y); R.setViewport(0, 0, m, m); R.setScissor(0, 0, m, m); R.setScissorTest(true); R.render(S, this.picCam); R.setScissorTest(false); 
    const x = q.canvas.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, R.domElement.height - m, m, m, 0, 0, q.canvas.width, q.canvas.height);
    R.setPixelRatio(pr); R.setViewport(0, 0, size.x, size.y); R.toneMappingExposure = ex; S.background = bg; this.set.visible = true; if (this.kid) this.kid.g.visible = was; S.remove(kid.g); undress(kid);
    if (this.done.size > 400) this.done.clear(); const c = document.createElement('canvas'); c.width = c.height = q.canvas.width; c.getContext('2d')!.drawImage(q.canvas, 0, 0); this.done.set(q.key, c);
  }

  render(dt: number) {
    const R = this.renderer, size = R.getSize(new THREE.Vector2()); this.t += dt; const t = this.t;
    while (this.pics.length) { const q = this.pics.shift()!; if (q.canvas.isConnected) { this.takePicture(q); break; } }
    if (size.x !== this.w || size.y !== this.h) { this.w = size.x; this.h = size.y; this.composer.setPixelRatio(R.getPixelRatio()); this.composer.setSize(size.x, size.y); }
    const k = this.kid, ease = 1 - Math.exp(-dt * 7);
    this.hop = Math.max(0, this.hop - dt * 1.5); this.yaw += (this.yawTo - this.yaw) * ease;
    if (k) { const h = this.hop, up = h > 0.35 ? Math.sin(((1 - h) / 0.65) * PI) * 0.34 : 0, sq = h > 0 && h < 0.35 ? Math.sin((h / 0.35) * PI) * 0.09 : 0; poseKid(k, t, { emo: h > 0 ? 'laugh' : 'happy', cheer: h > 0.2 ? Math.min(1, h * 2) : 0, hop: up, look: [Math.max(-0.7, Math.min(0.7, -Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * 0.8 + 0.1)), 0.04] }); k.inner.scale.set(1 + sq, 1 - sq, 1 + sq); k.g.rotation.y = this.yaw; }
    const head = HEAD.includes(this.slot), wide = Math.min(1, (this.w / this.h) / 1.6), tall = (k?.size.userData.k ?? 1) as number, look = new THREE.Vector3(0, head ? 1.86 * tall : 1.16, 0), eye = new THREE.Vector3(0, head ? 1.98 * tall : 1.62, (head ? 3.3 : 6.1) / wide); this.look.lerp(look, ease); this.eye.lerp(eye, ease);
    this.cam.aspect = this.w / this.h; this.cam.position.copy(this.eye); this.cam.lookAt(this.look); this.cam.setViewOffset(this.w, this.h, this.w * 0.24, 0, this.w, this.h); this.cam.updateProjectionMatrix();
    this.bulbs.color.setScalar(1.9 + Math.sin(t * 2.4) * 0.2); this.glow.opacity = 0.42 + Math.sin(t * 2.4) * 0.06;
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); this.star.forEach((s, i) => { s.t -= dt; if (s.t > 0) { s.v.y -= 7 * dt; s.p.addScaledVector(s.v, dt); s.r += dt * 5; } m.compose(s.p, q.setFromEuler(e.set(0, s.r * 0.6, s.r)), sc.setScalar(s.t > 0 ? 0.075 * Math.min(1, s.t * 3) : 0)); this.stars.setMatrixAt(i, m); }); this.stars.instanceMatrix.needsUpdate = true;
    const ex = R.toneMappingExposure; R.toneMappingExposure = 1; R.setRenderTarget(null); this.composer.render(dt); R.toneMappingExposure = ex;
  }
}
