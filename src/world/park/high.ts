// Above the clouds: what SKY SCREAMER flies through on its way to the edge of space. The masts that
// carry its track, a layer of clouds with a hole in it, and up there a dark sky with stars, the
// round blue world far below, a moon with a face and three monster astronauts, planets and a UFO.
// `veil` changes the sky and the haze with the height of the camera, after the city set them.
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { bulbs, shine, type Riders } from './ride';
import type { RideTrack } from './track';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how high the clouds lie; the middle of the turn in space, where the moon hangs */
export const CLOUD_Y = 300, SPACE = V(-2040, 588, -500);
let seed = 9127; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------- clouds ----------
const haze = { value: new THREE.Color(0xdfeeff) };
/** White puffs: soft at the rim, thin right in front of the camera; `show` 0..1 lets a whole layer come and go. */
function cloudMat(show: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xdfe6f2, roughness: 1, envMapIntensity: 0.7, emissive: 0x111111 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uHaze = haze; s.uniforms.uShow = show;
    s.fragmentShader = 'uniform vec3 uHaze; uniform float uShow;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float cd = length(vViewPosition), dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (dz > uShow * smoothstep(9.0, 34.0, cd) + 0.001) discard; }`)
      .replace('#include <opaque_fragment>', `{ float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight = mix(outgoingLight, uHaze, smoothstep(0.45, 1.0, rim) * 0.65); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'park-cloud'; m.userData.water = true; return m;
}
function puff(fine: number) {
  const k = new Kit(); k.add(new THREE.IcosahedronGeometry(0.72, fine), 0xffffff, 0, 0.06, 0, { sy: 0.66 });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd() * 0.5, d = 0.62 + rnd() * 0.4, r = 0.36 + rnd() * 0.24; k.add(new THREE.IcosahedronGeometry(r, fine), 0xffffff, Math.cos(a) * d, (rnd() - 0.35) * 0.2, Math.sin(a) * d * 0.8, { sy: 0.7 }); }
  const g = k.geo(); g.deleteAttribute('color'); return g;
}

export class High {
  /** seen from the park: masts, hoops of light, the clouds round them */ readonly near = new THREE.Group();
  /** only drawn once the camera is high up */ readonly far = new THREE.Group();
  /** 0 on the ground, 1 at the edge of space */ k = 0;
  private show = { value: 0 }; private mats: THREE.MeshStandardMaterial[] = []; private ufo = new THREE.Group(); private sat = new THREE.Group(); private moon = new THREE.Group(); private t = 0; private white = false;
  private band = new THREE.Color(); private dark = new THREE.Color();

  constructor(parent: THREE.Object3D, tr: RideTrack, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    this.near.name = 'park-high'; this.far.name = 'park-space'; parent.add(this.near, this.far); this.far.visible = false;
    this.masts(tr); this.clouds(tr); this.space(tr, glow);
  }

  private masts(tr: RideTrack) {
    // one piece of mast, 12 m long, lying along z; painted white and red by turns
    const k = new Kit(), w = 0xffffff, R = 2.7; for (const x of [-R, R]) for (const y of [-R, R]) k.cyl(0.3, 0.3, 12, w, x, y, 0, { rx: Math.PI / 2 }, 8);
    for (const s of [-R, R]) { k.box(R * 2, 0.26, 0.26, w, 0, s, 6).box(0.26, R * 2, 0.26, w, s, 0, 6); const l = Math.hypot(12, R * 2), a = Math.atan2(R * 2, 12); k.box(0.2, 0.2, l, w, s, 0, 0, { rx: a }).box(0.2, 0.2, l, w, 0, s, 0, { ry: a }); }
    const arm = new Kit(); arm.box(0.5, 1, 0.5, w, 0, 0.5, 0).box(0.16, 1, 0.16, w, 0.9, 0.5, 0, { rz: 0.3 }).box(0.16, 1, 0.16, w, -0.9, 0.5, 0, { rz: -0.3 });
    const spans: [number, number, number][] = [[tr.at('up'), tr.at('coast'), 5], [tr.at('dive'), tr.at('pull'), 8.5]], list: THREE.Matrix4[] = [], arms: THREE.Matrix4[] = [], b = new Kit(true), foot = new Kit(), s0 = tr.at('spin'), s1 = tr.at('spin1');
    for (const [a, z, off] of spans) {
      const p0 = tr.P[a], x = p0.x - off, top = Math.max(tr.P[a].y, tr.P[z].y), n = Math.ceil((top + 4) / 12);
      for (let i = 0; i < n; i++) { const y = i * 12 + 6; list.push(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y, p0.z)); for (const q of [-R, R]) b.ball(0.42, [0xffe14d, 0x5ce1e6, 0xff5ca8][i % 3], x, y + 6, p0.z + q); }
      for (let i = Math.min(a, z); i < Math.max(a, z); i += 12) { if (i > s0 - 4 && i < s1 + 4) continue; const l = off - 2.7 - 0.7; arms.push(new THREE.Matrix4().makeRotationZ(-Math.PI / 2).scale(V(1, l, 1)).setPosition(x + 2.7, tr.P[i].y, p0.z)); }
      foot.cyl(8, 10, 2.4, 0x5b2bd6, x, 0.9, p0.z, {}, 24).cyl(6.4, 7.6, 1.6, 0xffc928, x, 2.8, p0.z, {}, 24).ball(2.1, 0xffc928, x, n * 12 + 2, p0.z).cone(1.2, 5, 0xff3d6e, x, n * 12 + 6, p0.z); for (let q = 0; q < 8; q++) { const g = (q / 8) * TAU; foot.box(1.1, 5, 2.4, 0xff3d6e, x + Math.sin(g) * 6.4, 3.4, p0.z + Math.cos(g) * 6.4, { ry: g }); }
    }
    const inst = (g: THREE.BufferGeometry, l: THREE.Matrix4[], c: number[]) => { const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 }), l.length), q = new THREE.Color(); l.forEach((m, i) => { o.setMatrixAt(i, m); o.setColorAt(i, q.set(c[i % c.length])); }); o.frustumCulled = false; o.castShadow = true; this.near.add(o); };
    inst(k.geo(), list, [0xff5470, 0xf2efff]); inst(arm.geo(), arms, [0xffc928]); shine(foot.mesh(this.near, { roughness: 0.5 }), 0.5);
    // hoops of light to fly through
    const hoop = (i: number, c: number) => { tr.on(b, i, 1.2); b.add(new THREE.TorusGeometry(6.2, 0.3, 6, 40), c, 0, 0, 0); }, col = [0x5ce1e6, 0xff5ca8, 0xffe14d, 0x5cffb0, 0xb388ff], U = tr.at('up'), C = tr.at('coast'); let n = 0;
    for (let i = U + 6; i < C; i += 48) hoop(i, col[n++ % 5]); for (const i of [tr.at('spin') + 6, tr.at('spin1') - 6, tr.at('spin1') + 70, tr.at('pull') - 14]) hoop(i, col[n++ % 5]); b.at.identity(); b.mesh(this.near).material = bulbs.m;
    // how high you are: signs that look down at the children coming up
    for (const y of [100, 200, 300, 400, 500]) { let i = U; while (i < C && tr.P[i].y < y) i++; const f = tr.frame(i), t = signTex(`${y} m`, ['#ff3d6e', '#3d8bff', '#2f9e55', '#ff8a3c', '#5b2bd6'][y / 100 - 1], '#ffffff', 256, 110), m = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.5 })); m.matrix.makeBasis(f.S.clone().negate(), f.U, f.T.clone().negate()).setPosition(f.p.clone().addScaledVector(f.S, y % 200 ? 8.5 : -8.5).addScaledVector(f.U, 3)); m.matrix.decompose(m.position, m.quaternion, m.scale); this.near.add(m); }
  }

  private clouds(tr: RideTrack) {
    const A = tr.P[tr.at('up')], B = tr.P[tr.at('pull')], free = (x: number, z: number, r: number) => Math.hypot(x - A.x + 3, z - A.z) > r && Math.hypot(x - B.x + 4, z - B.z) > r, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), list: THREE.Matrix4[] = [], sea: THREE.Matrix4[] = [];
    for (let i = 0; i < 400 && list.length < 26; i++) { const o = i % 2 ? A : B, s = 15 + rnd() * 24, a = rnd() * TAU, d = 12 + s * 1.3 + rnd() * 70, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (!free(x, z, 11 + s * 1.3)) continue; list.push(m.clone().compose(V(x, CLOUD_Y - 26 + rnd() * 52, z), q.setFromAxisAngle(up, rnd() * TAU).clone(), V(s, s * 0.8, s))); }
    // the sea of clouds: thick in some places, open in others, so the world shows through
    for (let i = 0; i < 2600 && sea.length < 250; i++) { const a = rnd() * TAU, d = 130 + Math.pow(rnd(), 0.75) * 1750, x = SPACE.x + 60 + Math.cos(a) * d, z = SPACE.z + Math.sin(a) * d, s = 34 + rnd() * 62; if (Math.sin(x * 0.0058 + 1) + Math.sin(z * 0.0071 + 2) + Math.sin((x + z) * 0.0033) < 0.25 || !free(x, z, 60 + s * 1.3)) continue; sea.push(m.clone().compose(V(x, CLOUD_Y - 40 + rnd() * 44, z), q.setFromAxisAngle(up, rnd() * TAU).clone(), V(s, s * 0.6, s))); }
    const make = (g: THREE.BufferGeometry, l: THREE.Matrix4[], show: { value: number }, to: THREE.Group) => { const mat = cloudMat(show), o = new THREE.InstancedMesh(g, mat, l.length); l.forEach((e, i) => o.setMatrixAt(i, e)); o.frustumCulled = false; this.mats.push(mat); to.add(o); };
    make(puff(2), list, { value: 1 }, this.near); make(puff(1), sea, this.show, this.far);
  }

  private space(tr: RideTrack, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    // the round world: a huge blue bowl upside down, under the land
    { const g = new THREE.RingGeometry(1, 4300, 96, 26).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -4 - (p.getX(i) ** 2 + p.getZ(i) ** 2) / 15000); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: 0x1f78c8, roughness: 0.6 }); m.userData.water = true; const o = new THREE.Mesh(g, m); o.position.set(SPACE.x, 0, SPACE.z); o.frustumCulled = false; this.far.add(o); }
    // the moon, fast asleep until you come by
    { const k = new Kit(), R = 23, c = 0xf3e2a4, d = 0xd9bf78; k.add(new THREE.IcosahedronGeometry(R, 5), c); for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.4; if (Math.cos(a) * r > 0.45 && Math.abs(y) < 0.7) continue; const s = 1.6 + (i % 4) * 1.1, n = V(Math.sin(a) * r, y, Math.cos(a) * r), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n)); k.add(new THREE.TorusGeometry(s, s * 0.22, 8, 20), 0xffefbf, n.x * R, n.y * R, n.z * R, { rx: e.x, ry: e.y, rz: e.z }).ball(s, d, n.x * (R - s * 0.72), n.y * (R - s * 0.72), n.z * (R - s * 0.72)); }
      for (const s of [-1, 1]) k.ball(4.4, 0xffffff, s * 7, 5, R - 3.6, { sz: 0.6 }).ball(2.1, 0x2a2350, s * 6.6, 4.6, R - 0.9, { sz: 0.6 }).ball(0.7, 0xffffff, s * 6.6 + 0.8, 5.6, R + 0.2).ball(2.6, 0xff9ec4, s * 11.5, -2.4, R - 5.6, { sz: 0.5 }); k.add(new THREE.TorusGeometry(6.4, 0.8, 8, 26, Math.PI), 0x8a4a3a, 0, -3.4, R - 1.6, { rz: Math.PI }).ball(2.2, 0xff7f92, 0, -8.6, R - 2.8, { sz: 0.5 });
      k.cyl(0.14, 0.14, 6, 0xe8ecff, 4, R + 2.4, -4, {}, 8).box(4, 2.3, 0.1, 0xff3d6e, 6, R + 4.2, -4).ball(0.6, 0xffe14d, 6, R + 4.2, -3.95, { sz: 0.2 });
      const m = shine(k.mesh(this.moon, { roughness: 0.9, emissive: 0xffe9b0, emissiveIntensity: 0.12 }), 0.3); m.castShadow = false; this.moon.position.copy(SPACE); this.far.add(this.moon);
      const glass = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }), 3), M = new THREE.Matrix4(); for (let i = 0; i < 3; i++) glass.setMatrixAt(i, M.makeScale(1.5, 1.6, 1.5).setPosition(this.men[i].clone().add(V(0, 1.3, 0)))); glass.frustumCulled = false; this.far.add(glass); }
    // two planets, a satellite, a flying saucer, and the floating rocks that carry the track
    const k = new Kit(); k.add(new THREE.IcosahedronGeometry(52, 4), 0xffa24d, -2420, 800, -900).add(new THREE.TorusGeometry(84, 9, 4, 60), 0xffe2a8, -2420, 800, -900, { rx: 1.25, ry: 0.4, sz: 0.12 }).add(new THREE.TorusGeometry(104, 5, 4, 60), 0xff9ec4, -2420, 800, -900, { rx: 1.25, ry: 0.4, sz: 0.12 }); for (let i = -2; i <= 2; i++) k.add(new THREE.TorusGeometry(Math.sqrt(1 - (i / 3) ** 2) * 51.4, 3.4, 5, 50), i % 2 ? 0xffc27d : 0xe8803a, -2420, 800 + i * 17, -900, { rx: Math.PI / 2, sz: 0.8 });
    k.add(new THREE.IcosahedronGeometry(34, 4), 0x6fe0c8, -1500, 860, -1000); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1 - 2 * (i + 0.5) / 16, r = Math.sqrt(1 - y * y); k.ball(5 + (i % 3) * 3, 0x3fb8a4, -1500 + Math.cos(a) * r * 31, 860 + y * 31, -1000 + Math.sin(a) * r * 31); }
    shine(k.mesh(this.far, { roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.06 }), 0.4).castShadow = false;
    const rk = new Kit(); for (let i = tr.at('coast') + 34; i < tr.at('edge') - 6; i += 27) { const f = tr.frame(i); if (f.U.y < 0.6) continue; const g = i * 1.7; rk.origin(f.p.x, f.p.y, f.p.z, g).add(new THREE.IcosahedronGeometry(4.2, 1), 0x8f7fb8, 0, -7, 0, { sy: 0.8, sx: 1.2 }).add(new THREE.IcosahedronGeometry(2.8, 1), 0xa694cf, 2.8, -7.6, 1.4).add(new THREE.IcosahedronGeometry(2.4, 1), 0x77689f, -3, -8.2, -1).cone(2.6, 5, 0x77689f, 0, -11.4, 0, { rx: Math.PI }, 7).cyl(0.4, 0.7, 4.4, 0xffc928, 0, -2.8, 0, {}, 10); for (let q = 0; q < 3; q++) rk.cone(0.4, 1.8, [0x5ce1e6, 0xff6bd6, 0xffe14d][q], Math.sin(q * 2.1) * 3, -4, Math.cos(q * 2.1) * 2.6, { rz: Math.sin(q * 2.1) * -0.5 }, 6); } shine(rk.mesh(this.far, { roughness: 0.85 }), 0.4).castShadow = false;
    const u = new Kit(); u.ball(5, 0xb9c2e0, 0, 0, 0, { sy: 0.24 }).ball(3, 0x7f8bb8, 0, -0.5, 0, { sy: 0.3 }).ball(1.15, 0x7ed957, 0, 1.7, 0).ball(0.42, 0xffffff, 0, 2.1, 0.95).ball(0.2, 0x1b1b2f, 0, 2.1, 1.3).cyl(0.05, 0.05, 1, 0x7ed957, 0, 3.1, 0, {}, 5).ball(0.22, 0xff5ca8, 0, 3.7, 0); shine(u.mesh(this.ufo, { roughness: 0.3, metalness: 0.2 }), 0.6).castShadow = false; const ub = new Kit(true); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ub.ball(0.4, [0xffe14d, 0xff5ca8, 0x5ce1e6][i % 3], Math.sin(a) * 4.7, 0, Math.cos(a) * 4.7); } ub.mesh(this.ufo).material = bulbs.m;
    const s = new Kit(); s.box(2.4, 2.4, 3.4, 0xe8ecff, 0, 0, 0).cyl(1.3, 0.3, 0.9, 0xffc928, 0, 0, 2.2, { rx: Math.PI / 2 }, 16); for (const q of [-1, 1]) { s.cyl(0.12, 0.12, 2, 0x9aa3bd, q * 2, 0, 0, { rz: Math.PI / 2 }, 6); for (let i = 0; i < 3; i++) s.box(2.2, 0.1, 2.8, i % 2 ? 0x3d8bff : 0x2f6fe0, q * (4.2 + i * 2.3), 0, 0); } shine(s.mesh(this.sat, { roughness: 0.4 }), 0.4).castShadow = false; this.far.add(this.ufo, this.sat); void glow;
  }
  private men = [V(SPACE.x - 4, SPACE.y + 22.6, SPACE.z + 3), V(SPACE.x + 1, SPACE.y + 22.9, SPACE.z + 1), V(SPACE.x + 7, SPACE.y + 21.8, SPACE.z + 2)];

  /** once a frame: `kid` = where the child is, `eye` = where the camera is */
  update(dt: number, eye: THREE.Vector3, kid: THREE.Vector3, night: number, riders: Riders, riding: boolean) {
    this.t += dt; const t = this.t, close = Math.hypot(eye.x - SPACE.x, eye.z - SPACE.z) < 700; this.k = close ? ss(215, 500, eye.y) : 0; this.show.value = close ? ss(80, 200, eye.y) : 0; this.far.visible = this.show.value > 0.004; for (const m of this.mats) m.emissive.setHex(0xffffff).multiplyScalar(0.07).lerp(this.dark.setHex(0x2c3a86), night * 0.55);
    const w = riding ? Math.max(0, 1 - Math.abs(eye.y - CLOUD_Y) / 34) * 0.7 : 0; if (w > 0 || this.white) { this.fog(w); this.white = w > 0; }
    if (!this.far.visible) return; const h = Math.atan2(kid.x - SPACE.x, kid.z - SPACE.z); this.moon.rotation.y += Math.atan2(Math.sin(h - this.moon.rotation.y), Math.cos(h - this.moon.rotation.y)) * Math.min(1, dt * 1.6);
    const a = t * 0.34; this.ufo.position.set(SPACE.x + Math.sin(a) * 96, SPACE.y + 16 + Math.sin(t * 0.9) * 5, SPACE.z + Math.cos(a) * 96); this.ufo.rotation.set(Math.sin(t * 1.3) * 0.16, a + Math.PI / 2, 0.22); this.sat.position.set(SPACE.x + 118, SPACE.y + 34, SPACE.z + 34 - ((t * 5) % 150) + 60); this.sat.rotation.set(0.3, t * 0.16, 0.25);
    this.men.forEach((p, i) => riders.stand(i * 2 + 1, V(p.x, p.y + Math.abs(Math.sin(t * 1.7 + i)) * 1.5, p.z), h, 0, 0, 1.15, true));
  }
  private fog: (k: number) => void = () => {}; set onWhite(f: (k: number) => void) { this.fog = f; }
  /** The sky up there: dark and full of stars over a bright band of air. `hide`: rain and snow, which stay below. */
  veil(fog: THREE.FogExp2, sky: Record<string, { value: any }>, stars: { opacity: number }, night: number, hide: (THREE.Object3D | undefined)[]) {
    haze.value.copy(fog.color).lerp(this.band.setHex(0xffffff).multiplyScalar(1 - night * 0.85), 0.5); const k = this.k; sky.uHigh.value = k; if (k < 0.003) return;
    this.band.setHex(0x5aaef5).lerp(this.dark.setHex(0x1d3a86), night); fog.color.lerp(this.band, k); fog.density += (0.00052 - fog.density) * k;
    sky.bottom.value.lerp(this.band, k); sky.top.value.lerp(this.dark.setHex(0x05061c), ss(0, 0.9, k)); sky.uCov.value += (1.6 - sky.uCov.value) * ss(0, 0.5, k); stars.opacity = Math.max(stars.opacity, ss(0.35, 0.9, k)); if (k > 0.25) for (const o of hide) if (o) o.visible = false;
  }
}

/** White lines in the air that shoot past while the train is fast. */
export class Wind {
  private o: THREE.InstancedMesh; private at: THREE.Vector3[] = []; private m = new THREE.Matrix4();
  constructor(parent: THREE.Object3D, private n = 44) {
    this.o = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }), n); this.o.frustumCulled = false; this.o.visible = false; this.o.userData.noCollide = true; this.o.renderOrder = 5; parent.add(this.o);
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = 3.4 + (i % 7) * 1.1; this.at.push(V(Math.cos(a) * r, 1.4 + Math.sin(a) * r * 0.8, -10 + (i * 37) % 70)); this.o.setMatrixAt(i, this.m); }
  }
  update(dt: number, on: boolean, p: THREE.Vector3, q: THREE.Quaternion, speed: number) {
    const k = on ? ss(26, 62, speed) : 0; this.o.visible = k > 0.01; if (!this.o.visible) return; this.o.position.copy(p); this.o.quaternion.copy(q); (this.o.material as THREE.MeshBasicMaterial).opacity = k * 0.5; const l = 2 + speed * 0.09;
    this.at.forEach((v, i) => { v.z -= speed * dt; if (v.z < -14) v.z += 74; this.o.setMatrixAt(i, this.m.makeScale(1, 1, l).setPosition(v)); }); this.o.instanceMatrix.needsUpdate = true;
  }
}
