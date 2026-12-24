import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const W = 1280, H = 720, PR = 1.5;   // CSS size; buffers are W*PR x H*PR (1920x1080)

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
// Working one out takes a millisecond or more, a copy next to nothing: the last 150 sizes are kept.
const boxes = new Map();
export function rbox(w, h, d, r = 0.3) {
  const k = w + ',' + h + ',' + d + ',' + r; let b = boxes.get(k); if (b) boxes.delete(k); else b = new RoundedBoxGeometry(w, h, d, 4, r);
  boxes.set(k, b); if (boxes.size > 150) boxes.delete(boxes.keys().next().value);
  const g = new THREE.BufferGeometry().copy(b); g.type = b.type; return g;
}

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

export function place(obj, x, y, z, ry, scale) {
  const g = obj.g || obj;
  g.visible = true; g.position.set(x, y, z);
  if (ry !== undefined) g.rotation.y = ry;
  if (scale !== undefined) g.scale.setScalar(scale);
}
export const faceTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
export function pmat(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, ...o }); }
// tube along a curve whose radius tapers from r0 to r1 (bulge fattens the middle)
export function taperTube(pts, r0, r1, seg = 14, rad = 8, bulge = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; curve.getPointAt(u, c);
    const r = lerp(r0, r1, u) * (1 + bulge * Math.sin(u * Math.PI));
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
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
