// The secret volcano island: palms and jungle, tiki monsters, a temple with an X on the floor,
// a slide down the volcano, and everything the eruption needs: lava rivers, flying lava bombs,
// smoke, and the island going under with a giant boom. What the child has to do there is in mission2.ts.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import { thin } from '../engine/thin';
import { Kit, signTex } from './kit';
import { ISLE, VOLCANO, TEMPLE, STRIP, LANDING, isle, islandAt, islandMesh, coast } from './islandShape';
import type { Usable } from './interiors';
import type { FunTools } from './cityFun';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
let seed = 777; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd();
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TIKI = ['Aloha! You found our secret island!', 'The mountain is grumpy today. Rumble rumble.', 'Slide down the volcano! We do it before lunch.', 'X marks the spot. Which spot? Shhh!', 'Coconut soup again. Yum!', 'Nobody ever comes here. We love visitors!'];

export class Island {
  group = new THREE.Group();
  /** what stands on the island (it all goes down with it) */
  private land = new THREE.Group();
  /** 0 calm, 1 the volcano is erupting */
  heat = 0;
  /** seconds since the big bang began, or null */
  boom: number | null = null;
  onGone: () => void = () => {};
  private t = 0;
  private body: InstanceType<R['RigidBody']>;
  private lavaT = { value: 0 }; private flow = { value: 0 };
  private lava: THREE.Mesh; private glow: THREE.Mesh;
  private rivers: { pts: THREE.Vector3[]; m: THREE.Mesh }[] = [];
  private bombs: { m: THREE.Mesh; v: THREE.Vector3; on: boolean; mark: THREE.Mesh; to: THREE.Vector3 }[] = []; private bombIn = 1;
  private smoke: THREE.InstancedMesh; private puffs: { t: number; dur: number; p: THREE.Vector3; v: THREE.Vector3; s: number; hot: number }[] = [];
  private folk: { m: any; p: THREE.Vector3; ry: number; u: Usable; line: number; talk: number }[] = [];
  private slideC: THREE.CatmullRomCurve3; private slideU: Usable; private sliding = -1; private hurt = 0; private quake = 0;
  private ruins = new THREE.Group(); private wave: THREE.Mesh; private flash: HTMLDivElement;
  slab: THREE.Group; xMark: THREE.Mesh;
  get busy() { return this.sliding >= 0; }

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: FunTools) {
    scene.add(this.group); this.group.add(this.land, this.ruins); this.group.name = 'island'; this.ruins.visible = false;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const { pos, idx } = islandMesh(), H = (x: number, z: number) => islandAt(x, z) ?? -20;
    { // the ground
      const n = pos.length / 3, col = new Float32Array(n * 3), sand = new THREE.Color(0xf0d592), grass = new THREE.Color(0x4fae4a), deepG = new THREE.Color(0x338c42), rock = new THREE.Color(0x5b4a58), dark = new THREE.Color(0x3a2f3f), red = new THREE.Color(0xb0452c), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), nz = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.5 + 0.5;
        c.copy(sand).lerp(grass, ss(1.4, 3.2, y + nz)).lerp(deepG, nz * 0.6 * ss(3, 6, y)); c.lerp(rock, ss(16, 26, y + nz * 9)).lerp(dark, ss(34, 60, y + nz * 8)); if (v < VOLCANO.rim + 6) c.lerp(red, ss(70, 90, y) * 0.8);
        const sx = Math.max(STRIP.x0 - x, x - STRIP.x1, 0); if (sx === 0 && Math.abs(z - STRIP.z) < STRIP.half) c.set(0x8fce62).lerp(sand, Math.abs(z - STRIP.z) > STRIP.half - 2 ? 0.7 : 0);
        col.set([c.r, c.g, c.b], i * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; m.userData.noCollide = true; this.land.add(m); world.createCollider(RAPIER.ColliderDesc.trimesh(pos, idx)!, this.body);
    }
    const solid = (x: number, y: number, z: number, hx: number, hy: number, hz: number, soft = false) => { const c = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), this.body); if (soft) thin.add(c.handle); };
    // ---------- lava ----------
    const lavaM = (flowing: boolean) => { const m = new THREE.ShaderMaterial({ uniforms: { uT: this.lavaT, uF: this.flow }, transparent: flowing, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT; uniform float uF; varying vec2 vU; float n(vec2 p){ return sin(p.x + sin(p.y * 1.7)) * sin(p.y + sin(p.x * 1.3)); }
        void main(){ vec2 q = ${flowing ? 'vec2(vU.x * 3.0, vU.y * 26.0 - uT * 2.2)' : 'vU * 14.0 + vec2(uT * 0.25, uT * 0.18)'}; float v = 0.5 + 0.5 * n(q + n(q * 1.8 + uT * 0.4)); vec3 c = mix(vec3(0.5, 0.05, 0.01), vec3(1.0, 0.34, 0.03), smoothstep(0.15, 0.6, v)); c = mix(c, vec3(1.0, 0.8, 0.25), smoothstep(0.75, 1.0, v));
        ${flowing ? 'if (vU.y > uF) discard; float e = 1.0 - smoothstep(0.75, 1.0, abs(vU.x * 2.0 - 1.0) + 0.12 * v); if (e < 0.3) c *= 0.35; if (abs(vU.x * 2.0 - 1.0) > 0.9 + 0.1 * v) discard;' : ''} gl_FragColor = vec4(c, 1.0); }` }); return m; };
    this.lava = new THREE.Mesh(new THREE.CircleGeometry(VOLCANO.rim, 36).rotateX(-Math.PI / 2), lavaM(false)); this.lava.position.set(VOLCANO.x, VOLCANO.lava, VOLCANO.z); this.land.add(this.lava);
    this.glow = new THREE.Mesh(new THREE.SphereGeometry(13, 18, 12), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.12, depthWrite: false })); this.glow.position.set(VOLCANO.x, VOLCANO.lava + 6, VOLCANO.z); this.land.add(this.glow);
    for (const a of [-2.35, -1.2, 0.2, 1.6, 2.75]) {
      const pts: THREE.Vector3[] = [], P: number[] = [], U: number[] = [], I: number[] = []; let ang = a;
      for (let i = 0; i <= 60; i++) { const r = VOLCANO.rim - 2 + i * 1.9; ang = a + Math.sin(i * 0.17 + a * 3) * 0.12; const x = VOLCANO.x + Math.cos(ang) * r, z = VOLCANO.z + Math.sin(ang) * r; if (H(x, z) < -1.4) break; pts.push(new THREE.Vector3(x, H(x, z), z)); }
      pts.forEach((p, i) => { const w = 1.7 + i * 0.03, b = pts[Math.min(pts.length - 1, i + 1)], c = pts[Math.max(0, i - 1)], dx = b.x - c.x, dz = b.z - c.z, l = Math.hypot(dx, dz) || 1; for (const s of [-1, 0, 1]) { const x = p.x - (dz / l) * w * s, z = p.z + (dx / l) * w * s; P.push(x, Math.max(H(x, z), p.y - 0.4) + 0.22, z); U.push((s + 1) / 2, i / (pts.length - 1)); } if (i) for (const s of [0, 1]) { const o = (i - 1) * 3 + s; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, lavaM(true)); m.visible = false; this.land.add(m); this.rivers.push({ pts, m });
    }
    // ---------- plants ----------
    const free = (x: number, z: number, y: number) => y > 0.4 && y < 26 && Math.hypot(x - TEMPLE.x, z - TEMPLE.z) > 21 && !(Math.abs(x - TEMPLE.x) < 11 && z > STRIP.z && z < TEMPLE.z + 34) && !(x > STRIP.x0 - 14 && x < STRIP.x1 + 14 && Math.abs(z - STRIP.z) < STRIP.half + 7) && Math.hypot(x - LANDING.x, z - LANDING.z) > 12 && !this.rivers.some((r) => r.pts.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) && !(Math.abs(x - 588) < 5 && z > 905 && z < 1000);
    const trunk = new Kit(); for (let s = 0; s < 7; s++) trunk.cyl(0.24 - s * 0.017, 0.28 - s * 0.017, 1.16, s % 2 ? 0xa87f52 : 0x97704a, s * s * 0.05, 0.5 + s * 1.08, 0, { rz: -s * 0.09 }, 8); for (let l = 0; l < 8; l++) { const a = l * 0.785; for (let s = 0; s < 4; s++) trunk.box(0.95, 0.06, 0.85 - s * 0.17, s % 2 ? 0x4fbf4a : 0x3aa848, 2.0 + Math.cos(a) * (0.5 + s * 0.8), 7.75 - s * s * 0.17, Math.sin(a) * (0.5 + s * 0.8), { ry: -a, rz: -0.12 - s * 0.26 }); } for (const q of [0, 2, 4]) trunk.ball(0.24, 0x7a4a26, 2 + Math.cos(q) * 0.3, 7.4, Math.sin(q) * 0.3);
    const bush = new Kit().ball(1, 0x3a9e48, 0, 0.7, 0).ball(0.8, 0x4fbf4a, 0.8, 0.6, 0.3).ball(0.75, 0x2f8f3f, -0.7, 0.55, -0.3).ball(0.16, 0xff5ca8, 0.4, 1.55, 0.5).ball(0.16, 0xffc928, -0.5, 1.3, 0.5).ball(0.16, 0xff5ca8, 0.9, 1.2, 0.8);
    const tree = new Kit().cyl(0.45, 0.8, 9, 0x7a5236, 0, 4.5, 0, {}, 9); for (const [x, y, z, r] of [[0, 10, 0, 4], [2.6, 9.2, 1.4, 2.8], [-2.4, 9.4, -1.2, 3], [0.6, 11.6, -0.6, 2.6]]) tree.ball(r, [0x2f8f3f, 0x3a9e48, 0x27803a, 0x4fae4a][(r * 10) % 4 | 0], x, y, z, { sy: 0.62 });
    const inst = (kit: Kit, n: number, f: () => [number, number, number] | null, col = 0) => { const at: THREE.Matrix4[] = [], q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < n * 8 && at.length < n; i++) { const p = f(); if (!p) continue; const [x, z, s] = p, y = H(x, z); at.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.15, z), q.setFromEuler(e.set(0, rnd() * 6.28, 0)), new THREE.Vector3(s, s, s))); if (col) solid(x, y + 2, z, col, 2.2, col, true); }
      const im = new THREE.InstancedMesh(kit.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), at.length); at.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.noCollide = true; this.land.add(im); };
    const ring = (lo: number, hi: number, s0: number, s1: number, y0 = 0.4, y1 = 26) => (): [number, number, number] | null => { const a = rnd() * 6.283, R = coast(a) - rr(lo, hi), x = ISLE.x + Math.cos(a) * R, z = ISLE.z + Math.sin(a) * R, y = H(x, z); return free(x, z, y) && y > y0 && y < y1 ? [x, z, rr(s0, s1)] : null; };
    inst(trunk, 90, ring(9, 34, 0.8, 1.25), 0.3); inst(tree, 90, ring(34, 100, 0.7, 1.3, 3), 0.6); inst(bush, 130, ring(16, 105, 0.6, 1.5, 1.6));
    // ---------- the temple: steps, broken columns, stone heads, and the X ----------
    {
      const { x, z } = TEMPLE, y = H(x, z), g = new THREE.Group(); g.position.set(x, y, z); this.land.add(g); const q = new Kit(), st = [0x9a93a3, 0x8b8496, 0xa8a1b0], moss = 0x5f9e52;
      q.cyl(13.5, 14.2, 0.5, st[1], 0, 0.05, 0, {}, 28).cyl(11.5, 12, 0.35, st[0], 0, 0.42, 0, {}, 28);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.314, h = [5.5, 3.1, 5.5, 1.6, 4.4, 5.5, 2.4, 5.5, 5.5, 3.6][i], px = Math.cos(a) * 10.3, pz = Math.sin(a) * 10.3; q.cyl(0.75, 0.85, h, st[i % 3], px, 0.6 + h / 2, pz, {}, 14).box(2, 0.4, 2, st[(i + 1) % 3], px, 0.75, pz); if (h > 5) q.box(2.1, 0.5, 2.1, st[2], px, 0.6 + h, pz); q.ball(0.6, moss, px + 0.3, 0.6 + h, pz, { sy: 0.4 }); solid(x + px, y + h / 2 + 0.6, z + pz, 0.8, h / 2, 0.8); }
      for (const [hx, hz, ry] of [[0, -16.5, 0], [-15, 7, 2.1], [15, 7, -2.1]] as const) { q.origin(hx, 0, hz, ry + Math.PI); q.box(3.4, 6.2, 2.8, st[0], 0, 3, 0).box(3.8, 0.9, 3.2, st[1], 0, 6.2, 0).box(3.0, 0.6, 0.6, st[1], 0, 4.6, 1.5).box(0.8, 1.7, 0.8, st[1], 0, 3.6, 1.6).box(2.2, 0.8, 0.3, 0x2c2433, 0, 1.8, 1.35); for (const s of [-1, 1]) q.ball(0.42, 0xffd23f, s * 0.9, 4.05, 1.4).box(0.5, 0.5, 0.2, 0xffffff, s * 0.6, 1.9, 1.5); q.ball(1, moss, 0.6, 6.7, 0.2, { sy: 0.35 }); solid(x + hx, y + 3, z + hz, 1.9, 3.3, 1.6); }
      q.origin(0, 0, 0); q.mesh(g, { roughness: 0.92 }); solid(x, y + 0.3, z, 9.5, 0.3, 9.5);
      this.slab = new THREE.Group(); g.add(this.slab); new Kit().cyl(3.1, 3.2, 0.3, 0xb8b0be, 0, 0.72, 0, {}, 24).mesh(this.slab);
      const c = document.createElement('canvas'); c.width = c.height = 256; const cx = c.getContext('2d')!; cx.lineCap = 'round'; cx.lineWidth = 44; cx.strokeStyle = '#7a1420'; for (const o of [6, 0]) { cx.strokeStyle = o ? '#7a1420' : '#e8344a'; cx.beginPath(); cx.moveTo(52, 52 + o); cx.lineTo(204, 204 + o); cx.moveTo(204, 52 + o); cx.lineTo(52, 204 + o); cx.stroke(); }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.xMark = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.8 })); this.xMark.position.y = 0.89; this.slab.add(this.xMark);
    }
    // ---------- a small dock for boats, and a hut village on the beach ----------
    {
      const q = new Kit(), x = LANDING.x, y = 0.35; let z1 = LANDING.z; while (H(x, z1) < 0.2 && z1 < 900) z1 += 1; const z0 = LANDING.z - 26, len = z1 - z0; q.box(3.4, 0.2, len, 0xa9764a, x, y, (z0 + z1) / 2); for (let z = z0 + 1; z < z1; z += 4.5) for (const s of [-1, 1]) q.cyl(0.16, 0.18, 6, 0x7a5236, x + s * 1.7, y - 2.2, z, {}, 8).ball(0.22, 0xffe14d, x + s * 1.7, y + 0.9, z); q.mesh(this.land).userData.noCollide = true; solid(x, y, (z0 + z1) / 2, 1.7, 0.12, len / 2);
      this.dock = { x, z0, y: y + 0.12, z1 };
      const hx = 598, hz = 872; for (const [ox, oz, c] of [[0, 0, 0xff8a3c], [-14, 5, 0x5ce1e6]] as const) { const yy = H(hx + ox, hz + oz); q.origin(hx + ox, yy, hz + oz, Math.PI); q.cyl(2.2, 2.3, 2.6, 0xd9b27a, 0, 1.2, 0, {}, 16).cone(3.6, 2.6, 0xc9a24a, 0, 3.6, 0, {}, 14).cone(2.4, 1.6, 0xe0bc62, 0, 4.6, 0, {}, 12).box(1.4, 2.1, 0.2, c, 0, 1.05, 2.2); for (const s of [-1, 1]) q.ball(0.3, 0xffffff, s * 1.2, 2.0, 1.95).ball(0.15, 0x15121f, s * 1.2, 2.0, 2.2); solid(hx + ox, yy + 1.6, hz + oz, 1.9, 1.8, 1.9); } q.origin(0, 0, 0); q.mesh(this.land).userData.noCollide = true;
      [[605, 866, 0xff8a3c], [591, 866, 0x36c5d8], [628, 868, 0xffc928]].forEach(([fx, fz, c], i) => { const m = makeMonster({ color: c, shape: ['round', 'bean', 'pear'][i], eyes: i + 1, top: 'tuft', tipColor: 0x4fbf4a }); m.g.scale.setScalar(0.65); this.land.add(m.g); const sk = new Kit(); for (let a = 0; a < 14; a++) sk.cone(0.16, 0.8, a % 2 ? 0x6fbf4a : 0x9ed05a, Math.cos(a * 0.449) * 0.78, 0.5, Math.sin(a * 0.449) * 0.78, { rx: Math.PI }, 5); sk.mesh(m.g); const p = new THREE.Vector3(fx, H(fx, fz), fz), f = { m, p, ry: Math.PI, line: i * 2, talk: 0, u: { p: p.clone().add(new THREE.Vector3(0, 2.1, 0)), reach: 2.4, verb: () => 'Say hi', use: () => { f.talk = 2.5; const s = this.heat > 0.5 ? 'Run! The mountain is waking up! We have our own boat!' : TIKI[f.line++ % TIKI.length]; say(s, monsterVoice(m.seed, 0.62)); this.k.ui.toast(s, 3); } } as Usable }; m.g.position.copy(p); this.folk.push(f); });
      const s = new THREE.Group(); s.position.set(x + 4.5, H(x + 4.5, z1 + 3), z1 + 3); s.rotation.y = Math.PI; this.land.add(s); const k2 = new Kit(); for (const e of [-1, 1]) k2.cyl(0.12, 0.15, 3, 0x7a5236, e * 1.9, 1.5, 0); k2.mesh(s); for (const e of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshStandardMaterial({ map: signTex('SECRET ISLAND', '#5e3a1c', '#ffe9a8', 512, 128) })); m.position.set(0, 2.6, e * 0.05); m.rotation.y = e > 0 ? 0 : Math.PI; s.add(m); }
      const mk = new Kit(); for (let i = 0; i <= 8; i++) for (const e of [-1, 1]) { const mx = STRIP.x0 + ((STRIP.x1 - STRIP.x0) * i) / 8, mz = STRIP.z + e * (STRIP.half - 1); mk.cyl(0.35, 0.4, 0.5, i % 2 ? 0xff5470 : 0xffffff, mx, H(mx, mz) + 0.2, mz, {}, 10); } mk.mesh(this.land).userData.noCollide = true;
    }
    // ---------- the slide down the volcano ----------
    {
      const a = 2.0, pts: THREE.Vector3[] = []; for (let i = 0; i <= 26; i++) { const r = VOLCANO.rim + 1 + i * 3.3, an = a + Math.sin(i * 0.42) * 0.22, x = VOLCANO.x + Math.cos(an) * r, z = VOLCANO.z + Math.sin(an) * r; pts.push(new THREE.Vector3(x, H(x, z) + 0.55, z)); } this.slideC = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const n = 130, P: number[] = [], I: number[] = [], C: number[] = [], c1 = new THREE.Color(0xffc928), c2 = new THREE.Color(0xff5ca8), sd = new THREE.Vector3(), prof = [[-1.25, 0.75], [-1.05, 0.12], [0, -0.08], [1.05, 0.12], [1.25, 0.75]];
      for (let i = 0; i <= n; i++) { const p = this.slideC.getPointAt(i / n), d = this.slideC.getTangentAt(i / n); sd.set(-d.z, 0, d.x).normalize(); for (const [o, h] of prof) { P.push(p.x + sd.x * o, p.y + h, p.z + sd.z * o); const c = (i >> 2) % 2 ? c1 : c2; C.push(c.r, c.g, c.b); } if (i) for (let q = 0; q < 4; q++) { const o = (i - 1) * 5 + q; I.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.35 })); m.castShadow = true; m.userData.noCollide = true; this.land.add(m);
      const top = pts[0]; this.slideU = { p: top.clone().add(new THREE.Vector3(0, 2.2, 0)), reach: 5, verb: () => 'Slide down the volcano', use: () => { this.sliding = 0; this.k.player.setSolid(false); say('Wheeeeeee!', monsterVoice(71, 0.5)); } };
    }
    // ---------- bombs, smoke, what is left afterwards ----------
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0x3a2020, emissive: 0xff4a10, emissiveIntensity: 0.9, roughness: 0.9 })), mark = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.8, depthWrite: false })); m.visible = mark.visible = false; this.group.add(m, mark); this.bombs.push({ m, v: new THREE.Vector3(), on: false, mark, to: new THREE.Vector3() }); }
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x3a3030 }), 130); this.smoke.frustumCulled = false; this.smoke.userData.noCollide = true; this.group.add(this.smoke);
    for (let i = 0; i < 130; i++) { this.puffs.push({ t: 9, dur: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, hot: 0 }); this.smoke.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.smoke.setColorAt(i, new THREE.Color(0x666070)); }
    { const q = new Kit(); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 12 + (i % 3) * 11, s = 2.5 + (i % 4) * 1.6; q.add(new THREE.DodecahedronGeometry(s, 0), i % 2 ? 0x3a2f3f : 0x4a3c48, VOLCANO.x + Math.cos(a) * r, -1.8, VOLCANO.z + Math.sin(a) * r, { ry: i, sy: 0.8 }); } q.mesh(this.ruins, { roughness: 1 }).userData.noCollide = true; }
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); this.wave.visible = false; this.group.add(this.wave);
    this.flash = document.createElement('div'); this.flash.style.cssText = 'position:fixed;inset:0;background:#ffe9c0;opacity:0;pointer-events:none;z-index:2'; document.body.appendChild(this.flash);
    void staticBox;
  }
  dock: { x: number; z0: number; y: number; z1: number };

  /** Put the island back, or take it away for good (kept per kid by the mission). */
  setGone(gone: boolean) { isle.gone = gone; this.land.visible = !gone; this.land.position.y = 0; this.body.setEnabled(!gone); this.ruins.visible = gone; this.boom = null; this.heat = 0; this.flow.value = 0; this.rivers.forEach((r) => { r.m.visible = false; }); this.bombs.forEach((b) => { b.on = b.m.visible = b.mark.visible = false; }); }
  /** The end of the island: a flash, a giant cloud, and it sinks. */
  explode() { if (this.boom != null || isle.gone) return; this.boom = 0; }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (isle.gone || Math.abs(p.x - ISLE.x) > ISLE.reach || Math.abs(p.z - ISLE.z) > ISLE.reach || this.busy) return null;
    let b: { u: Usable; d: number } | null = null; const con = (u: Usable, q: THREE.Vector3) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < u.reach && Math.abs(q.y - p.y) < 4 && (!b || d < b.d)) b = { u, d }; };
    for (const f of this.folk) if (f.m.g.visible) con(f.u, f.p); con(this.slideU, this.slideC.points[0]); return b;
  }
  private puff(p: THREE.Vector3, v: THREE.Vector3, s: number, dur: number, hot: number) { const q = this.puffs.reduce((a, b) => (b.t / b.dur > a.t / a.dur ? b : a)); q.t = 0; q.dur = dur; q.p.copy(p); q.v.copy(v); q.s = s; q.hot = hot; }

  /** Physics steps while the child is on the slide. */
  step(dt: number) {
    if (this.sliding < 0) return; const P = this.k.player, c = this.slideC, L = c.getLength(); this.sliding += (dt * (7 + this.sliding * 22)) / L;
    if (this.sliding >= 1) { const p = c.getPointAt(1), d = c.getTangentAt(1); this.sliding = -1; P.seat = null; P.setSolid(true); P.teleport(p.x + d.x * 2, (islandAt(p.x + d.x * 2, p.z + d.z * 2) ?? p.y) + 0.3, p.z + d.z * 2, Math.atan2(d.x, d.z)); P.vel.set(d.x * 12, 5, d.z * 12); P.grounded = false; this.k.fx.dust(p, 1.4, 0xf0d592); return; }
    const p = c.getPointAt(this.sliding), d = c.getTangentAt(this.sliding); P.seat = { x: p.x, y: p.y + 0.15, z: p.z, facing: Math.atan2(d.x, d.z) };
  }

  update(dt: number, kid: THREE.Vector3, onFoot: boolean) {
    this.t += dt; this.lavaT.value += dt; const D = Math.hypot(kid.x - ISLE.x, kid.z - ISLE.z), { fx, cam, player: P, sp } = this.k, t = this.t;
    this.group.visible = D < 1500; if (!this.group.visible) return;
    const V = new THREE.Vector3(VOLCANO.x, VOLCANO.lava + 8, VOLCANO.z);
    // smoke from the top: a thin plume, or a black tower while it erupts
    if (!isle.gone && this.boom == null && Math.random() < dt * (2.4 + this.heat * 15)) { const h = this.heat; this.puff(V.clone().add(new THREE.Vector3(rr(-6, 6), 0, rr(-6, 6))), new THREE.Vector3(rr(-1, 3), 5 + h * 13, rr(-2, 2)), 2.6 + h * 8, 6 + h * 2, h > 0.3 && Math.random() < 0.35 ? 1 : 0); }
    if (isle.gone && Math.random() < dt * 1.6) this.puff(new THREE.Vector3(VOLCANO.x + rr(-15, 15), 1, VOLCANO.z + rr(-15, 15)), new THREE.Vector3(1.5, 4, 0), 4, 6, 0);
    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(), c = new THREE.Color();
    this.puffs.forEach((p, i) => { p.t += dt; const u = Math.min(1, p.t / p.dur); p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-dt * 0.25)); this.smoke.setMatrixAt(i, m4.compose(p.p, q0, s3.setScalar(u >= 1 ? 0 : p.s * (0.35 + u * 1.1) * Math.min(1, (1 - u) * 4)))); this.smoke.setColorAt(i, c.set(p.hot ? 0xd8501c : 0x8d8488).lerp(new THREE.Color(0x5e5658), p.hot ? u * 2 > 1 ? 1 : u * 2 : 0)); }); this.smoke.instanceMatrix.needsUpdate = true; this.smoke.instanceColor!.needsUpdate = true;
    if (this.boom != null) { this.bang(dt, D); return; }
    if (isle.gone) return;
    (this.glow.material as THREE.MeshBasicMaterial).opacity = 0.08 + this.heat * 0.18 + Math.sin(t * 3) * 0.02; this.lava.position.y = VOLCANO.lava + Math.sin(t * 0.8) * 0.3 + this.heat * 6;
    if (D < 320) for (const f of this.folk) { const near = Math.hypot(f.p.x - kid.x, f.p.z - kid.z) < 9; f.talk = Math.max(0, f.talk - dt); const want = near ? Math.atan2(kid.x - f.p.x, kid.z - f.p.z) : f.ry; f.m.g.rotation.y += Math.atan2(Math.sin(want - f.m.g.rotation.y), Math.cos(want - f.m.g.rotation.y)) * Math.min(1, dt * 5); poseMonster(f.m, t + f.line, { emo: this.heat > 0.4 ? 'wow' : 'happy', wave: near ? 0.8 : 0, talk: f.talk > 0 ? 1 : 0, cheer: this.heat > 0.4 ? 1 : 0.4 + 0.4 * Math.sin(t * 4 + f.line), hop: Math.abs(Math.sin(t * (this.heat > 0.4 ? 9 : 4) + f.line)) * 0.2 }); }
    // the volcano's crater: too hot, boing!
    this.hurt -= dt;
    const ouch = (away: THREE.Vector3, up: number) => { if (this.hurt > 0) return; this.hurt = 1.1; P.bounce(up); P.knock(away.x, away.z); sp.burst(kid.clone().add(new THREE.Vector3(0, 0.4, 0)), 26, [0xff7a1f, 0xffd23f, 0xff3b2f], 4, 0.12, -2); say(['Hot hot hot!', 'Ouch! Hot feet!', 'Yikes! Lava!'][(Math.random() * 3) | 0], monsterVoice(71, 0.5)); };
    if (onFoot) { const v = Math.hypot(kid.x - VOLCANO.x, kid.z - VOLCANO.z); if (v < VOLCANO.rim && kid.y < this.lava.position.y + 0.9) { const o = new THREE.Vector3(kid.x - VOLCANO.x, 0, kid.z - VOLCANO.z).normalize(); ouch(o.multiplyScalar(16), 24); } }
    if (this.heat <= 0) return;
    // ---------- the eruption ----------
    this.heat = Math.min(1, this.heat + dt * 0.12); this.flow.value = Math.min(1, this.flow.value + dt * 0.03); this.rivers.forEach((r) => { r.m.visible = true; });
    if (D < ISLE.reach) { this.quake -= dt; if (this.quake <= 0) { this.quake = 2.2 + Math.random() * 3; cam.kick(0.12 + Math.random() * 0.12, 0.9); if (onFoot && P.grounded) P.knock((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3); this.k.startle(kid, 10); } }
    if (Math.random() < dt * 12 && D < 700) sp.burst(V.clone(), 6, [0xff5a1f, 0xffc928, 0xff3b2f], 18, 0.8, -9);
    if (onFoot && P.grounded) for (const r of this.rivers) { const n = Math.floor(r.pts.length * this.flow.value); for (let i = 0; i < n; i++) { const p = r.pts[i]; if (Math.abs(p.x - kid.x) < 2.2 && Math.abs(p.z - kid.z) < 2.2 && Math.abs(p.y - kid.y) < 1.2) { const f = P.facing; ouch(new THREE.Vector3(-Math.sin(f) * 9, 0, -Math.cos(f) * 9), 11); break; } } }
    this.bombIn -= dt; if (this.bombIn <= 0 && D < ISLE.reach) { this.bombIn = 0.55; const b = this.bombs.find((x) => !x.on); if (b) { const a = Math.random() * 6.28, r = 3 + Math.random() * 20, x = kid.x + P.vel.x * 1.2 + Math.cos(a) * r, z = kid.z + P.vel.z * 1.2 + Math.sin(a) * r, y = Math.max(-1.2, islandAt(x, z) ?? -1.2); b.to.set(x, y, z); b.on = b.m.visible = b.mark.visible = true; b.m.position.set(x + rr(-14, 14), y + 46, z + rr(-14, 14)); b.v.copy(b.to).sub(b.m.position).multiplyScalar(1 / 1.9); b.mark.position.set(x, y + 0.25, z); } }
    for (const b of this.bombs) if (b.on) { b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 6; b.mark.scale.setScalar(1 + Math.sin(t * 14) * 0.12); if (Math.random() < dt * 20) sp.burst(b.m.position.clone(), 1, [0xff8a2a, 0xffc928], 0.6, 0.3, 0); if (b.m.position.y <= b.to.y + 0.4) { b.on = b.m.visible = b.mark.visible = false; fx.dust(b.to, 1.6, 0x6a5a60); sp.burst(b.to, 22, [0xff5a1f, 0xffc928, 0x5b4a58], 6, 0.2, -8); if (b.to.y < -1) fx.splash(b.to, -1.25, 1.6); const dx = kid.x - b.to.x, dz = kid.z - b.to.z, d = Math.hypot(dx, dz); if (d < 12) cam.kick(0.1, 0.25); if (onFoot && d < 2.4 && Math.abs(kid.y - b.to.y) < 3) ouch(new THREE.Vector3((dx / (d || 1)) * 8, 0, (dz / (d || 1)) * 8), 9); } }
  }

  private bang(dt: number, D: number) {
    const b0 = this.boom!, b = (this.boom = b0 + dt), at = new THREE.Vector3(VOLCANO.x, 30, VOLCANO.z), { sp, cam, fx } = this.k;
    if (b0 === 0) { say('KA BOOM!', { pitch: 0.2, rate: 0.7 }); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4, v = 22 + Math.random() * 34; this.puff(at.clone(), new THREE.Vector3(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 8, Math.sin(a) * Math.cos(e) * v), 16 + Math.random() * 14, 7 + Math.random() * 4, Math.random() < 0.5 ? 1 : 0); } cam.kick(0.5, 2.5); this.bombs.forEach((x) => { x.on = x.m.visible = x.mark.visible = false; }); this.wave.visible = true; }
    this.flash.style.opacity = String(Math.max(0, 0.9 - b * 1.1));
    if (b < 5 && Math.random() < dt * 16) { sp.burst(at.clone().add(new THREE.Vector3(rr(-50, 50), rr(0, 50), rr(-50, 50))), 24, [0xff5a1f, 0xffd23f, 0xff3b2f, 0xffffff], 34, 1.6, -12); const s = new THREE.Vector3(ISLE.x + rr(-150, 150), -1.25, ISLE.z + rr(-150, 150)); fx.splash(s, -1.25, 6); }
    if (b < 6 && Math.random() < dt * 14) this.puff(at.clone().add(new THREE.Vector3(rr(-60, 60), 0, rr(-60, 60))), new THREE.Vector3(rr(-4, 4), rr(10, 26), rr(-4, 4)), 14, 7, Math.random() < 0.4 ? 1 : 0);
    if (b < 4 && D < 900) cam.kick(0.12, 0.2);
    this.land.position.y = -Math.pow(Math.max(0, b - 0.5) / 5, 2) * 115; this.land.rotation.z = 0;
    const w = 60 + b * 95; this.wave.position.set(ISLE.x, -1.0, ISLE.z); this.wave.scale.set(w, 1, w); (this.wave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - b * 0.1);
    if (b > 6.2) { this.wave.visible = false; this.flash.style.opacity = '0'; this.setGone(true); this.onGone(); }
  }
}
