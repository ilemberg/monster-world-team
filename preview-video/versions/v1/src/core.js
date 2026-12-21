import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const W = 1280, H = 720;

// ---------- math helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const eio = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
export const eout = x => 1 - Math.pow(1 - x, 3);
export const backOut = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
// visibility envelope: fades in after a, out before b
export const pulse = (t, a, b, f = 0.35) => sstep(a, a + f, t) * (1 - sstep(b - f, b, t));
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// keyframes: keys = [[time, number | number[]], ...]
export function kf(t, keys, ease = x => x) {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const u = ease((t - t0) / (t1 - t0 || 1));
      if (Array.isArray(v0)) return v0.map((v, k) => lerp(v, v1[k], u));
      return lerp(v0, v1, u);
    }
  }
  return last[1];
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- mesh helpers ----------
export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
}
export function glow(color, o = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
}
export function mesh(geo, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export const G = {
  sph: new THREE.SphereGeometry(1, 28, 20),
  sphLo: new THREE.SphereGeometry(1, 12, 8),
  cone: new THREE.ConeGeometry(1, 1, 20),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  box: new THREE.BoxGeometry(1, 1, 1),
};
export function rbox(w, h, d, r = 0.3) { return new RoundedBoxGeometry(w, h, d, 4, r); }

export function textPlane(lines, w, h, o = {}) {
  const c = document.createElement('canvas');
  const s = o.res || 128;
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext('2d');
  if (o.draw) o.draw(x, c.width, c.height);
  else {
    x.fillStyle = o.bg || '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = o.fg || '#23305a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${o.size || 80}px Fredoka`;
    const arr = Array.isArray(lines) ? lines : [lines];
    arr.forEach((l, i) => x.fillText(l, c.width / 2, c.height * (i + 1) / (arr.length + 1)));
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = o.basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  return p;
}

// ---------- monsters ----------
let monsterSeed = 1;
export function makeMonster(o = {}) {
  const c = new THREE.Color(o.color ?? 0xff9933);
  const bellyC = o.belly !== undefined ? new THREE.Color(o.belly) : c.clone().lerp(new THREE.Color(0xffffff), 0.6);
  const dark = c.clone().multiplyScalar(0.6);
  const bodyM = mat(c), bellyM = mat(bellyC), darkM = mat(dark);
  const whiteM = mat(0xffffff, { roughness: 0.3 }), blackM = mat(0x1b1b2f, { roughness: 0.25 });
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const wide = o.wide ?? 1, tall = o.tall ?? 1.08;
  const body = mesh(G.sph, bodyM, inner, 0, 1.05, 0); body.scale.set(wide, tall, 0.95);
  const belly = mesh(G.sph, bellyM, inner, 0, 0.62, 0.42); belly.scale.set(0.62 * wide, 0.5, 0.6);
  for (const s of [-1, 1]) { const f = mesh(G.sph, darkM, inner, 0.42 * s * wide, 0.14, 0.22); f.scale.set(0.3, 0.16, 0.4); }
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.9 * s * wide, 1.25, 0.1); inner.add(p);
    const a = mesh(G.sph, bodyM, p, 0, -0.3, 0); a.scale.set(0.17, 0.36, 0.17);
    p.rotation.z = 0.35 * s; arms.push(p);
  }
  // eyes
  const eyes = new THREE.Group(); eyes.position.set(0, 1.5, 0); inner.add(eyes);
  const n = o.eyes ?? 2;
  const ex = n === 1 ? [0] : n === 2 ? [-0.34, 0.34] : [-0.5, 0, 0.5];
  const er = n === 1 ? 0.42 : n === 2 ? 0.27 : 0.21;
  for (const x of ex) {
    const z = 0.95 * Math.sqrt(Math.max(0.05, 0.826 - (x / wide) * (x / wide))) - 0.09;
    const ey = n === 3 && x === 0 ? 0.14 : 0;
    const e = mesh(G.sph, whiteM, eyes, x, ey, z); e.scale.set(er, er, er * 0.8);
    const p = mesh(G.sph, blackM, eyes, x, ey, z + er * 0.6); p.scale.setScalar(er * 0.5);
    const h = mesh(G.sph, whiteM, eyes, x + er * 0.2, ey + er * 0.22, z + er * 0.98); h.scale.setScalar(er * 0.15);
    for (const q of [e, p, h]) q.castShadow = false;
  }
  if (o.brows) {
    for (const s of [-1, 1]) {
      const b = mesh(G.box, blackM, eyes, 0.34 * s, 0.34, 0.72); b.scale.set(0.42, 0.09, 0.12); b.rotation.z = -0.5 * s;
    }
  }
  const smile = mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20, Math.PI), blackM, inner, 0, 1.2, 0.93); smile.rotation.z = Math.PI; smile.castShadow = false;
  const open = mesh(G.sph, mat(0x6a1b2e), inner, 0, 1.08, 0.9); open.scale.set(0.2, 0.14, 0.1); open.visible = false; open.castShadow = false;
  const top = o.top ?? 'horns';
  if (top === 'horns') {
    for (const s of [-1, 1]) {
      const h = mesh(G.cone, mat(o.hornColor ?? 0xfff3d6), inner, 0.45 * s * wide, 2.08, 0);
      h.scale.set(0.15 * (o.hornSize ?? 1), 0.5 * (o.hornSize ?? 1), 0.15 * (o.hornSize ?? 1)); h.rotation.z = -0.4 * s;
    }
  } else if (top === 'antenna') {
    for (const s of [-1, 1]) {
      const st = mesh(G.cyl, darkM, inner, 0.3 * s, 2.3, 0); st.scale.set(0.035, 0.6, 0.035); st.rotation.z = -0.3 * s;
      const b = mesh(G.sph, glow(o.tipColor ?? 0xfff27a), inner, 0.4 * s, 2.62, 0); b.scale.setScalar(0.13);
    }
  } else if (top === 'ears') {
    for (const s of [-1, 1]) { const e = mesh(G.sph, bodyM, inner, 0.72 * s * wide, 1.95, 0); e.scale.set(0.3, 0.3, 0.16); }
  } else if (top === 'tuft') {
    for (let i = -1; i <= 1; i++) { const h = mesh(G.cone, darkM, inner, 0.16 * i, 2.22 - Math.abs(i) * 0.04, 0); h.scale.set(0.1, 0.36, 0.1); h.rotation.z = -0.3 * i; }
  }
  if (o.tail !== false) { const tl = mesh(G.cone, bodyM, inner, 0, 0.55, -0.95); tl.scale.set(0.22, 0.7, 0.22); tl.rotation.x = -Math.PI / 2 - 0.5; }
  if (o.spots) {
    const dirs = [[0.6, 0.7, -0.4], [-0.35, 0.9, -0.25], [0.1, 0.55, -0.83], [-0.7, 0.45, -0.55], [0.75, 0.3, 0.1], [-0.8, 0.5, 0.2]];
    for (const d of dirs) {
      const l = Math.hypot(d[0], d[1], d[2]);
      const sp = mesh(G.sph, darkM, inner, d[0] / l * wide * 0.97, 1.05 + d[1] / l * tall * 0.97, d[2] / l * 0.95 * 0.97); sp.scale.setScalar(0.13); sp.castShadow = false;
    }
  }
  if (o.wings) {
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.ConeGeometry(0.6, 1.1, 3), darkM, inner, 0.85 * s, 1.55, -0.55);
      w.scale.set(1, 1, 0.12); w.rotation.z = -1.1 * s; w.rotation.y = 0.4 * s;
    }
  }
  const cream = mesh(G.sph, mat(0xffffff, { roughness: 0.5 }), inner, 0, 1.38, 0.72); cream.scale.set(0.6, 0.5, 0.32); cream.visible = false; cream.castShadow = false;
  g.scale.setScalar(o.size ?? 1);
  return { g, inner, eyes, smile, open, arms, cream, size: o.size ?? 1, seed: (monsterSeed++) * 1.618 };
}

export function poseMonster(m, t, p = {}) {
  const b = Math.sin(t * 2.3 + m.seed) * 0.02;
  const sq = p.squash ?? 0;
  m.inner.scale.set(1 - b + sq * 0.6, 1 + b * 2 - sq, 1 - b + sq * 0.6);
  m.inner.position.y = p.hop ?? 0;
  m.inner.rotation.z = p.tilt ?? 0;
  m.inner.rotation.x = p.lean ?? 0;
  const bt = (t + m.seed * 1.37) % 3.3;
  m.eyes.scale.y = p.eyesClosed ? 0.12 : (bt < 0.13 ? 0.12 : 1);
  const talk = p.talk ?? 0;
  m.open.visible = talk > 0.02; m.smile.visible = !m.open.visible;
  if (m.open.visible) m.open.scale.y = 0.05 + 0.13 * talk * (0.4 + 0.6 * Math.abs(Math.sin(t * 13 + m.seed)));
  const wl = p.waveL ?? p.wave ?? 0, wr = p.waveR ?? p.wave ?? 0;
  m.arms[0].rotation.z = -(0.35 + wl * 2.1 + (wl > 0 ? Math.sin(t * 9 + m.seed) * 0.25 * wl : 0));
  m.arms[1].rotation.z = 0.35 + wr * 2.1 + (wr > 0 ? Math.sin(t * 9 + m.seed + 1) * 0.25 * wr : 0);
  m.cream.visible = (p.cream ?? 0) > 0.02;
  if (m.cream.visible) m.cream.scale.set(0.6 * p.cream, 0.5 * p.cream, 0.32);
}
export function place(obj, x, y, z, ry, scale) {
  const g = obj.g || obj;
  g.visible = true; g.position.set(x, y, z);
  if (ry !== undefined) g.rotation.y = ry;
  if (scale !== undefined) g.scale.setScalar(scale);
}
export const faceTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);

// ---------- kid ----------
export function makeKid(o = {}) {
  const ghost = o.ghost ? new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }) : null;
  const M = c => ghost || mat(c);
  const skin = M(o.skin ?? 0xffd3b0), shirt = M(o.shirt ?? 0x3aa0ff), pants = M(o.pants ?? 0x3b4a8c), hairM = M(o.hair ?? 0x6b4226), shoeM = M(o.shoes ?? 0xffffff), dark = M(0x2a2238);
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const legs = [], arms = [];
  const legGeo = new THREE.CapsuleGeometry(0.13, 0.36, 6, 12), armGeo = new THREE.CapsuleGeometry(0.1, 0.34, 6, 12);
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.17 * s, 0.74, 0); inner.add(p);
    mesh(legGeo, pants, p, 0, -0.3, 0);
    const sh = mesh(G.sph, shoeM, p, 0, -0.63, 0.07); sh.scale.set(0.16, 0.11, 0.25);
    legs.push(p);
  }
  mesh(new THREE.CapsuleGeometry(0.34, 0.3, 8, 16), shirt, inner, 0, 1.08, 0);
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.42 * s, 1.36, 0); inner.add(p);
    mesh(armGeo, shirt, p, 0, -0.24, 0);
    const h = mesh(G.sph, skin, p, 0, -0.52, 0); h.scale.setScalar(0.11);
    p.rotation.z = 0.15 * s; arms.push(p);
  }
  const head = new THREE.Group(); head.position.set(0, 1.92, 0); inner.add(head);
  const hd = mesh(G.sph, skin, head); hd.scale.setScalar(0.44);
  const hair = mesh(new THREE.SphereGeometry(0.475, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hairM, head); hair.rotation.x = -0.5;
  if (o.hairTuft) { const tf = mesh(G.sph, hairM, head, 0.05, 0.4, 0.2); tf.scale.set(0.22, 0.14, 0.2); }
  for (const s of [-1, 1]) {
    const e = mesh(G.sph, dark, head, 0.16 * s, 0.03, 0.405); e.scale.setScalar(0.058); e.castShadow = false;
    if (!ghost) { const ck = mesh(G.sph, mat(0xff9aa8), head, 0.27 * s, -0.1, 0.33); ck.scale.set(0.075, 0.055, 0.03); ck.castShadow = false; }
  }
  const sm = mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI), dark, head, 0, -0.1, 0.415); sm.rotation.z = Math.PI; sm.castShadow = false;
  mesh(rbox(0.6, 0.66, 0.32, 0.1), M(o.pack ?? 0xffc928), inner, 0, 1.1, -0.44);
  const cream = mesh(G.sph, M(0xffffff), head, 0, 0, 0.36); cream.scale.set(0.38, 0.34, 0.16); cream.visible = false; cream.castShadow = false;
  if (ghost) g.traverse(x => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; x.renderOrder = 5; } });
  return { g, inner, legs, arms, head, cream };
}
export function poseKid(k, t, p = {}) {
  const walk = p.walk ?? 0, ph = p.phase ?? 0;
  const sw = Math.sin(ph) * 0.8 * walk;
  k.legs[0].rotation.x = sw; k.legs[1].rotation.x = -sw;
  const up = p.armsUp ?? 0;
  k.arms[0].rotation.x = -sw * 0.8; k.arms[1].rotation.x = sw * 0.8;
  k.arms[0].rotation.z = -(0.15 + up * 2.5); k.arms[1].rotation.z = 0.15 + up * 2.5;
  k.inner.position.y = Math.abs(Math.cos(ph)) * 0.05 * walk + (p.hop ?? 0);
  k.inner.rotation.z = p.tilt ?? 0;
  k.head.rotation.y = p.headTurn ?? 0;
  k.head.rotation.x = p.headNod ?? 0;
  k.cream.visible = (p.cream ?? 0) > 0.02;
  if (k.cream.visible) k.cream.scale.set(0.38 * p.cream, 0.34 * p.cream, 0.16);
}

// ---------- instanced particle helper ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
export function instanced(geo, material, n, parent) {
  const im = new THREE.InstancedMesh(geo, material, n);
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false;
  if (parent) parent.add(im);
  im.setAt = (i, x, y, z, s, color) => {
    _p.set(x, y, z); _s.set(s, s, s); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m);
    if (color !== undefined) { _c.set(color); im.setColorAt(i, _c); }
  };
  im.done = () => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  return im;
}
