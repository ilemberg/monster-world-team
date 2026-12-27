import * as THREE from 'three';
import { glow, mesh, G, rbox, lerp, sstep, rng, taperTube, pmat } from './core.js';
import { canvas, tex, T } from './tex.js';
import { tidy } from './tidy.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const SHAPES = {
  round: { tall: 1.06, f: () => 1 },
  pear: { tall: 1.14, f: v => lerp(1.1, 0.7, sstep(0.2, 1, v)) },
  egg: { tall: 1.2, f: v => 0.98 - 0.26 * Math.pow(v, 1.6) },
  bean: { tall: 1.32, f: () => 0.84 },
  drop: { tall: 1.14, f: v => 1.05 - 0.5 * Math.pow(v, 2.2) },
  squat: { tall: 0.88, f: () => 1.14 },
};
const flat = y => (y < -0.8 ? -0.8 - (-0.8 - y) * 0.3 : y);
function bodyGeo(sh, wide, deep, tall, seg = 36, rows = 26) {
  const g = new THREE.SphereGeometry(1, seg, rows), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = sh.f((y + 1) / 2);
    p.setXYZ(i, x * k * wide, flat(y) * tall, z * k * deep);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;      // weld the seam normals
  for (let r = 0; r <= rows; r++) {
    const a = r * (seg + 1), b = a + seg;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}
const EYE_W = pmat(0xffffff, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
const EYE_B = pmat(0x14142a, { roughness: 0.1, clearcoat: 1 });
const EYE_H = glow(new THREE.Color(0xffffff).multiplyScalar(1.6));
const TOOTH = pmat(0xfffbef, { roughness: 0.25, clearcoat: 0.6 });
const MOUTH = pmat(0x5a1028, { roughness: 0.6 }), TONGUE = pmat(0xff6f91, { roughness: 0.45 });
const LID_GEO = new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI * 0.5);
const BROW_GEO = new THREE.TorusGeometry(1.13, 0.1, 6, 14, 1.5); BROW_GEO.rotateZ(PI / 2 - 0.75);
const IRIS_GEO = new THREE.SphereGeometry(1, 28, 8, 0, PI * 2, 0, 0.74); IRIS_GEO.rotateX(PI / 2);
const noShadow = (...ms) => ms.forEach(m => (m.castShadow = false));
const irisCache = new Map();
function irisMat(color) {
  if (!irisCache.has(color)) {
    const c = new THREE.Color(color), hx = k => '#' + k.getHexString(), R = rng((color & 0xffff) + 7);
    const t = tex(canvas(64, 64, x => {
      const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0.36, hx(c.clone().lerp(new THREE.Color(0xffffff), 0.4))); g.addColorStop(0.8, hx(c)); g.addColorStop(1, hx(c.clone().multiplyScalar(0.3)));
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      for (let k = 0; k < 44; k++) { x.strokeStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},${0.08 + R() * 0.16})`; x.lineWidth = 1 + R(); const px = R() * 64; x.beginPath(); x.moveTo(px, 22); x.lineTo(px, 60); x.stroke(); }
      x.fillStyle = '#0b0b18'; x.fillRect(0, 0, 64, 24);
    }));
    irisCache.set(color, pmat(0xffffff, { map: t, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  }
  return irisCache.get(color);
}
// eye with a movable iris (gaze), upper and lower lids and a brow
function eyeball(parent, r, iris, x, y, z, lidM, browM, turn, side) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g);
  const w = mesh(G.sph, EYE_W, g); w.scale.setScalar(r);
  const look = new THREE.Group(); g.add(look);
  const ir = mesh(IRIS_GEO, irisMat(iris), look); ir.scale.setScalar(r * 1.012);
  const h1 = mesh(G.sph, EYE_H, g, r * 0.3, r * 0.34, r * 0.9); h1.scale.setScalar(r * 0.13);
  const h2 = mesh(G.sph, EYE_H, g, -r * 0.24, -r * 0.2, r * 0.95); h2.scale.setScalar(r * 0.06);
  const lidU = mesh(LID_GEO, lidM, g); lidU.scale.setScalar(r * 1.06);
  const lidLp = new THREE.Group(); lidLp.rotation.z = PI; g.add(lidLp);
  const lidL = mesh(LID_GEO, lidM, lidLp); lidL.scale.setScalar(r * 1.05);
  const brow = mesh(BROW_GEO, browM, g, 0, r * 0.12, r * 0.42); brow.scale.setScalar(r);
  noShadow(w, ir, h1, h2, lidU, lidL, brow);
  return { g, look, lidU, lidL, brow, r, turn, side, by: r * 0.12 };
}

let seedN = 1;
export function makeMonster(o = {}) {
  const sh = SHAPES[o.shape || 'round'];
  const wide = o.wide ?? 1, deep = o.deep ?? 0.94, tall = sh.tall * (o.tall ?? 1);
  const col = new THREE.Color(o.color ?? 0xff9933);
  const bellyC = o.belly !== undefined ? new THREE.Color(o.belly) : col.clone().lerp(new THREE.Color(0xfff6e0), 0.66);
  const dark = col.clone().multiplyScalar(0.55), light = col.clone().lerp(new THREE.Color(0xffffff), 0.32);
  const sd = seedN++, R = rng(sd * 977 + 13);
  const cy = 0.8 * tall + 0.14, fl = o.fur ? (o.furLen ?? 0.12) : 0;
  const at = (a, v, out = 1) => { const y = 2 * v - 1, r = Math.sqrt(Math.max(0, 1 - y * y)) * sh.f(v) * out; return [Math.sin(a) * r * wide, cy + flat(y) * tall, Math.cos(a) * r * deep]; };
  const hex = c => '#' + c.getHexString();

  // skin texture: u=0.25 (x=64) is the front, top of the canvas is the top of the head
  const skin = tex(canvas(256, 256, x => {
    const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, hex(light)); gr.addColorStop(0.45, hex(col)); gr.addColorStop(1, hex(col.clone().multiplyScalar(0.74)));
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    x.fillStyle = hex(o.patColor !== undefined ? new THREE.Color(o.patColor) : dark);
    const el = (cx, cy2, rx, ry) => { for (const ox of [0, -256, 256]) { x.beginPath(); x.ellipse(cx + ox, cy2, rx, ry, 0, 0, 7); x.fill(); } };
    if (o.pattern === 'stripes') for (let i = 0; i < 7; i++) el(192 + (i % 2 ? 12 : -12), 26 + i * 30, 66 - Math.abs(i - 3) * 7, 6.5);
    else if (o.pattern === 'spots') for (let i = 0; i < 30; i++) { const px = R() * 256, py = 12 + R() * 205, r = 5 + R() * 10; if (Math.abs(px - 64) < 44 && py > 100) continue; el(px, py, r * 0.55, r); }
    else if (o.pattern === 'patches') for (let i = 0; i < 7; i++) { const px = 110 + R() * 170, py = 20 + R() * 200; el(px, py, 12 + R() * 16, 20 + R() * 26); }
    else if (o.pattern === 'scales') { x.globalAlpha = 0.35; for (let r2 = 0; r2 < 12; r2++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(112 + i * 16 + (r2 & 1) * 8, r2 * 20, 8, 0, PI); x.fill(); } x.globalAlpha = 1; }
    x.fillStyle = hex(bellyC);
    if (o.pattern === 'heart') { x.beginPath(); x.moveTo(64, 222); x.bezierCurveTo(20, 186, 34, 146, 64, 168); x.bezierCurveTo(94, 146, 108, 186, 64, 222); x.fill(); }
    else if (o.bellyPatch !== false) { x.beginPath(); x.ellipse(64, 192, 29, 60, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,80,120,0.38)'; for (const cx of [31, 97]) { x.beginPath(); x.ellipse(cx, 112, 7, 8, 0, 0, 7); x.fill(); }
  }));
  const surf = o.gloss
    ? { roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.2 }
    : { roughness: 0.74, sheen: 1, sheenRoughness: 0.55, sheenColor: light, bumpMap: T.skinBump, bumpScale: 1.2 };
  const bodyM = pmat(0xffffff, { map: skin, ...surf });
  const limbM = pmat(col, surf), darkM = pmat(dark, surf), bellyM = pmat(bellyC, surf), lightM = pmat(light, surf);
  const hornM = pmat(o.hornColor ?? 0xfff1d0, { roughness: 0.35, clearcoat: 0.5 });

  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const body = mesh(bodyGeo(sh, wide, deep, tall), bodyM, inner, 0, cy, 0);
  if (o.fur) {
    const N = 11, base = bodyGeo(sh, wide, deep, tall, 30, 20), bp = base.attributes.position, bn = base.attributes.normal;
    for (let i = 1; i <= N; i++) {
      const g2 = base.clone(), p = g2.attributes.position, u = i / N;
      for (let k = 0; k < p.count; k++) p.setXYZ(k, bp.getX(k) + bn.getX(k) * fl * u, bp.getY(k) + bn.getY(k) * fl * u - fl * 0.35 * u * u, bp.getZ(k) + bn.getZ(k) * fl * u);
      const m = new THREE.MeshStandardMaterial({ map: skin, color: new THREE.Color().setScalar(lerp(0.6, 1.15, u)), alphaMap: T.fur, alphaTest: 0.1 + 0.78 * u, alphaToCoverage: true, roughness: 0.95 });
      const s = new THREE.Mesh(g2, m); s.position.y = cy; s.receiveShadow = true; inner.add(s);
    }
  }
  const sway = [];
  // feet
  const feet = [];
  for (const s of [-1, 1]) {
    const fg = new THREE.Group(); fg.position.set(0.44 * s * wide, 0, 0.26); inner.add(fg); feet.push(fg);
    const f = mesh(G.sph, darkM, fg, 0, 0.13, 0); f.scale.set(0.3, 0.15, 0.4);
    for (let k = -1; k <= 1; k++) { const toe = mesh(G.sph, o.claws ? hornM : darkM, fg, k * 0.16, 0.1, 0.34 - Math.abs(k) * 0.05); toe.scale.set(0.09, 0.09, 0.12); }
  }
  // arms: shoulder -> upper arm -> elbow -> forearm + hand
  const arms = [], elbows = [];
  const addArm = (sd2, v, len, r) => {
    const a = at(sd2 * 1.5, v, 0.96 + fl * 0.4);
    const p = new THREE.Group(); p.position.set(a[0], a[1], a[2] + 0.08); inner.add(p);
    const el = new THREE.Group(); p.add(el);
    if (o.arms === 'fins') { const fin = mesh(G.sph, limbM, p, 0, -len * 0.35, 0); fin.scale.set(0.07, len * 0.5, 0.24); el.position.y = -len * 0.6; const f2 = mesh(G.sph, limbM, el, 0, -len * 0.3, 0); f2.scale.set(0.06, len * 0.42, 0.3); }
    else {
      const l1 = len * 0.5;
      mesh(new THREE.CapsuleGeometry(r, l1, 6, 12), limbM, p, 0, -l1 * 0.5 - r * 0.3, 0);
      el.position.y = -l1 - r * 0.6;
      mesh(new THREE.CapsuleGeometry(r * 0.92, l1, 6, 12), limbM, el, 0, -l1 * 0.5, 0);
      const h = mesh(G.sph, limbM, el, 0, -l1 - r * 0.9, 0); h.scale.setScalar(r * 1.4);
      for (let k = -1; k <= 1; k++) { const fg = mesh(G.sph, o.claws ? hornM : limbM, el, k * r * 1.0, -l1 - r * 2.05, 0.03); fg.scale.set(r * 0.52, r * 0.8, r * 0.52); }
    }
    p.rotation.z = 0.35 * sd2; arms.push(p); elbows.push(el);
  };
  addArm(-1, 0.57, o.armLen ?? 0.5, 0.15); addArm(1, 0.57, o.armLen ?? 0.5, 0.15);
  if (o.arms === 4) { addArm(-1, 0.38, 0.4, 0.13); addArm(1, 0.38, 0.4, 0.13); }

  // eyes
  const n = o.eyes ?? 2, stalk = o.top === 'stalks';
  const ev = o.eyeV ?? (n === 1 ? 0.66 : 0.69), ey = stalk ? cy + tall + 0.62 : at(0, ev)[1];
  const eyes = new THREE.Group(); eyes.position.set(0, ey, 0); inner.add(eyes);
  const iris = o.iris ?? 0x3a2a1a, browM = pmat(dark.clone().multiplyScalar(0.7), { roughness: 0.8 });
  const er = (o.eyeSize ?? 1) * (n === 1 ? 0.46 : n === 2 ? 0.33 : 0.24);
  const az = n === 1 ? [0] : n === 2 ? [-0.42, 0.42] : [-0.62, 0, 0.62];
  const eyeParts = az.map((a, i) => {
    if (stalk) {
      const sx = (i - (n - 1) / 2) * 0.66, top2 = cy + tall * 0.95;
      mesh(taperTube([[sx * 0.5, top2 - 0.25, 0.1], [sx * 0.8, top2 + 0.25, 0.16], [sx, ey - 0.1, 0.2]], 0.09, 0.07, 8, 8), limbM, inner);
      return eyeball(eyes, er, iris, sx, 0, 0.24, limbM, browM, 0, Math.sign(a));
    }
    const v = ev + (n === 3 && i === 1 ? 0.07 : 0), p = at(a, v, 0.88 + fl * 0.5);
    const e = eyeball(eyes, er, iris, p[0], p[1] - ey, p[2] + fl * 0.3, limbM, browM, a * 0.7, Math.sign(a));
    if (o.lashes) for (let k = -1; k <= 1; k++) { const l = mesh(G.cone, EYE_B, e.lidU, (Math.sign(a) * 0.5 + k * 0.35), 0.18, 0.98); l.scale.set(0.07, 0.42, 0.07); l.rotation.x = 1.2; l.rotation.z = -(Math.sign(a) * 0.4 + k * 0.3); l.castShadow = false; }
    return e;
  });

  // mouth: a lip line that bends from frown to smile, and an opening with teeth and tongue
  const mv = o.mouthV ?? 0.47, mp = at(0, mv, 1.0), ms = (o.mouthSize ?? 1) * 1.15, mz = mp[2] + fl * 0.9;
  const mouth = new THREE.Group(); mouth.position.set(0, mp[1], mz); mouth.rotation.x = -0.12; inner.add(mouth);
  const smile = new THREE.Group(); mouth.add(smile);
  const sm = mesh(new THREE.TorusGeometry(0.27 * ms, 0.042, 8, 24, PI), EYE_B, smile, 0, 0.08, 0); sm.rotation.z = PI; sm.castShadow = false;
  const tooth = (parent, x, y, z, up, s = 1) => { const t = mesh(G.cone, TOOTH, parent, x, y, z); t.scale.set(0.055 * s, 0.15 * s, 0.055 * s); if (!up) t.rotation.z = PI; t.castShadow = false; };
  if (o.teeth === 'fang') { tooth(smile, -0.15 * ms, -0.2 * ms, 0.03, false); tooth(smile, 0.15 * ms, -0.2 * ms, 0.03, false); }
  else if (o.teeth === 'under') { tooth(smile, -0.19 * ms, -0.08 * ms, 0.05, true, 1.1); tooth(smile, 0.19 * ms, -0.08 * ms, 0.05, true, 1.1); }
  else if (o.teeth === 'one') tooth(smile, 0.06, -0.2 * ms, 0.04, false, 1.2);
  else if (o.teeth === 'grin') for (let k = -2; k <= 2; k++) { const t = mesh(rbox(0.09, 0.11, 0.05, 0.025), TOOTH, smile, k * 0.095 * ms, -0.16 * ms + Math.abs(k) * 0.04, 0.02 - Math.abs(k) * 0.02); t.castShadow = false; }
  const open = new THREE.Group(); open.position.set(0, -0.04, -0.06 + fl * 0.5); mouth.add(open); open.visible = false;
  const cav = mesh(G.sph, MOUTH, open); cav.scale.set(0.3 * ms, 0.24 * ms, 0.13);
  const tg = mesh(G.sph, TONGUE, open, 0, -0.11 * ms, 0.05); tg.scale.set(0.19 * ms, 0.1 * ms, 0.09);
  const upT = mesh(rbox(0.3 * ms, 0.085 * ms, 0.06, 0.03), TOOTH, open, 0, 0.145 * ms, 0.085);
  if (o.teeth === 'under' || o.teeth === 'fang' || o.claws) for (const k of [-1, 1]) tooth(open, k * 0.17 * ms, -0.15 * ms, 0.08, true, 1.15);
  noShadow(cav, tg, upT);

  // head tops
  const top = o.top ?? 'horns', hs = o.hornSize ?? 1, ty = cy + tall;
  const swing = (obj, axis, amp, ph) => sway.push({ obj, axis, amp, ph, base: obj.rotation[axis] });
  if (top === 'horns' || top === 'ram') {
    for (const s of [-1, 1]) {
      const b = at(s * 1.2, 0.86);
      const pts = top === 'ram'
        ? [[0, 0, 0], [0.3 * s, 0.42, -0.1], [0.75 * s, 0.4, -0.05], [0.95 * s, 0.02, 0.15], [0.7 * s, -0.22, 0.35]]
        : [[0, 0, 0], [0.1 * s, 0.25, 0], [0.26 * s, 0.46, 0.04], [0.3 * s, 0.62, 0.1]];
      const h = mesh(taperTube(pts.map(p => p.map(c => c * hs)), 0.17 * hs, 0.02 * hs, 14, 10), hornM, inner, b[0] * 0.9, b[1] - 0.06, b[2]);
    }
  } else if (top === 'antenna') {
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(0.24 * s, ty - 0.12, 0); inner.add(p);
      mesh(taperTube([[0, 0, 0], [0.05 * s, 0.3, 0], [0.2 * s, 0.56, 0.05], [0.24 * s, 0.7, 0.14]], 0.05, 0.03, 10, 6), darkM, p);
      const b = mesh(G.sph, glow(new THREE.Color(o.tipColor ?? 0xfff27a).multiplyScalar(1.7)), p, 0.25 * s, 0.76, 0.16); b.scale.setScalar(0.13);
      swing(p, 'z', 0.1, s);
    }
  } else if (top === 'ears') {
    for (const s of [-1, 1]) { const b = at(s * 1.3, 0.87, 1.0 + fl); const e = mesh(G.sph, limbM, inner, b[0], b[1] + 0.12, 0); e.scale.set(0.32, 0.32, 0.14); const i2 = mesh(G.sph, pmat(0xffb7c9, { roughness: 0.6 }), inner, b[0], b[1] + 0.12, 0.07); i2.scale.set(0.2, 0.2, 0.09); i2.castShadow = false; }
  } else if (top === 'floppy') {
    for (const s of [-1, 1]) {
      const b = at(s * 1.15, 0.9, 1.0), p = new THREE.Group(); p.position.set(b[0], b[1], 0); inner.add(p);
      const e = mesh(taperTube([[0, 0, 0], [0.3 * s, 0.22, 0], [0.62 * s, 0.0, 0.02], [0.72 * s, -0.5, 0.06]], 0.13, 0.2, 12, 10, 0.3), limbM, p); e.scale.z = 0.5;
      const i2 = mesh(G.sph, pmat(0xffc4d6, { roughness: 0.6 }), p, 0.7 * s, -0.42, 0.1); i2.scale.set(0.13, 0.2, 0.04); i2.castShadow = false;
      swing(p, 'z', 0.12, s * 2);
    }
  } else if (top === 'tuft') {
    for (let i = -2; i <= 2; i++) mesh(taperTube([[i * 0.1, 0, 0], [i * 0.17, 0.28, -0.03], [i * 0.3 + 0.05, 0.5 - Math.abs(i) * 0.07, -0.1]], 0.085, 0.012, 8, 6), darkM, inner, 0, ty - 0.1, 0);
  } else if (top === 'fin') {
    const s2 = new THREE.Shape(); s2.moveTo(-0.75, 0); s2.quadraticCurveTo(-0.5, 0.75, 0.05, 0.62); s2.quadraticCurveTo(0.5, 0.5, 0.7, 0); s2.closePath();
    const fin = mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), darkM, inner, 0.035, ty - 0.28, -0.1); fin.rotation.y = -PI / 2;
  } else if (top === 'spikes') {
    for (let i = 0; i < 5; i++) { const v = 0.98 - i * 0.11, b = at(PI, v, i === 0 ? 0 : 1); const sp = mesh(G.cone, hornM, inner, 0, b[1] + 0.1, b[2] * 0.97); sp.scale.set(0.11, 0.36 - i * 0.03, 0.11); sp.rotation.x = -i * 0.42; }
  }
  if (o.backSpikes) for (let i = 0; i < 5; i++) { const v = 0.86 - i * 0.14, b = at(PI, v, 1.0 + fl * 0.5); const sp = mesh(G.cone, hornM, inner, 0, b[1], b[2]); sp.scale.set(0.12, 0.34, 0.12); sp.rotation.x = -0.6 - i * 0.32; }
  if (o.earFins) for (const s of [-1, 1]) { const b = at(s * 1.55, 0.66); const e = mesh(G.cone, darkM, inner, b[0] + 0.16 * s, b[1], b[2]); e.scale.set(0.2, 0.5, 0.05); e.rotation.z = -1.25 * s; }

  // tail
  const tb = at(PI, 0.22, 0.95), tail = new THREE.Group(); tail.position.set(0, tb[1], tb[2]); inner.add(tail);
  const tk = o.tail ?? 'cone';
  if (tk === 'cone') { const tl = mesh(G.cone, limbM, tail, 0, 0.1, -0.2); tl.scale.set(0.22, 0.7, 0.22); tl.rotation.x = -PI / 2 - 0.5; }
  else if (tk === 'fluff') { const b = mesh(G.sph, lightM, tail, 0, 0.05, -0.12 - fl); b.scale.setScalar(0.24); }
  else if (tk === 'devil') { mesh(taperTube([[0, 0, 0], [0, -0.1, -0.4], [0.1, 0.25, -0.8], [0.05, 0.7, -0.75]], 0.09, 0.04, 14, 8), limbM, tail); const sp = mesh(G.cone4, hornM, tail, 0.04, 0.86, -0.74); sp.scale.set(0.16, 0.3, 0.06); }
  else if (tk === 'dino') { mesh(taperTube([[0, 0.1, 0.1], [0, 0, -0.45], [0, 0.05, -0.85], [0, 0.22, -1.1]], 0.3, 0.03, 12, 10), limbM, tail); for (let i = 0; i < 3; i++) { const sp = mesh(G.cone, hornM, tail, 0, 0.26 - i * 0.03, -0.3 - i * 0.27); sp.scale.set(0.07, 0.2, 0.07); } }
  else if (tk === 'fish') { mesh(taperTube([[0, 0.1, 0.1], [0, 0.05, -0.4], [0, 0.2, -0.7]], 0.26, 0.06, 8, 8), limbM, tail); for (const s of [-1, 1]) { const f = mesh(G.sph, darkM, tail, 0, 0.26 + s * 0.2, -0.86); f.scale.set(0.05, 0.3, 0.2); f.rotation.x = s * 0.6; } }
  if (tk !== 'none') swing(tail, 'y', 0.22, 0.7);

  // wings
  if (o.wings) {
    const ws = new THREE.Shape(); ws.moveTo(0, 0); ws.quadraticCurveTo(0.5, 0.95, 1.5, 1.0); ws.quadraticCurveTo(1.25, 0.6, 1.4, 0.32); ws.quadraticCurveTo(1.0, 0.3, 0.95, 0.0); ws.quadraticCurveTo(0.65, 0.05, 0.55, -0.25); ws.quadraticCurveTo(0.3, -0.05, 0, 0);
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.04, bevelEnabled: false });
    for (const s of [-1, 1]) { const b = at(s * 2.35, 0.7, 0.9), p = new THREE.Group(); p.position.set(b[0], b[1], b[2]); p.rotation.y = s > 0 ? -0.5 : PI + 0.5; inner.add(p); const w = mesh(wg, darkM, p); w.material.side = THREE.DoubleSide; swing(p, 'z', 0.12, 3 + s); }
  }
  // accessories
  const ac = o.acc;
  if (ac === 'bow') { const p = at(0.75, 0.93, 1.0 + fl), bm = pmat(o.accColor ?? 0xff3b6b, { roughness: 0.4, sheen: 1 }); for (const s of [-1, 1]) { const l = mesh(G.sph, bm, inner, p[0] + s * 0.15, p[1] + 0.12, p[2] + 0.02); l.scale.set(0.16, 0.12, 0.07); l.rotation.z = s * 0.4; } const k = mesh(G.sph, bm, inner, p[0], p[1] + 0.12, p[2] + 0.04); k.scale.setScalar(0.07); }
  if (ac === 'bowtie') { const p = at(0, 0.36, 1.02), bm = pmat(o.accColor ?? 0xe8344e, { roughness: 0.4, sheen: 1 }); for (const s of [-1, 1]) { const l = mesh(G.cone, bm, inner, s * 0.14, p[1], p[2] + 0.04 + fl); l.scale.set(0.11, 0.26, 0.06); l.rotation.z = s * PI / 2; } }
  if (ac === 'tophat') { const hm = pmat(o.accColor ?? 0x2b2350, { roughness: 0.5, sheen: 1 }); const br = mesh(G.cyl, hm, inner, 0, ty - 0.02, 0); br.scale.set(0.62, 0.06, 0.62); const cr = mesh(G.cyl, hm, inner, 0, ty + 0.3, 0); cr.scale.set(0.4, 0.62, 0.4); const bd = mesh(G.cyl, pmat(0xffd23f, { roughness: 0.4 }), inner, 0, ty + 0.08, 0); bd.scale.set(0.41, 0.1, 0.41); }
  if (ac === 'apron') { const p = at(0, 0.4, 1.03), am = pmat(o.accColor ?? 0xffffff, { roughness: 0.8, sheen: 1 }); const a = mesh(rbox(0.9 * wide, 0.74, 0.12, 0.08), am, inner, 0, p[1] - 0.05, p[2] - 0.02); a.rotation.x = -0.16; const pk = mesh(rbox(0.36, 0.2, 0.05, 0.04), pmat(0xff8fb0), inner, 0, p[1] - 0.12, p[2] + 0.06); pk.rotation.x = -0.16; const st = mesh(new THREE.TorusGeometry(0.98 * wide * sh.f(0.5), 0.035, 6, 40), am, inner, 0, cy - 0.02, 0); st.rotation.x = PI / 2; st.scale.y = deep; }
  if (ac === 'headband') { const b = mesh(new THREE.TorusGeometry(wide * sh.f(0.82) * 0.6 + fl, 0.06, 8, 36), pmat(o.accColor ?? 0xff3b3b, { roughness: 0.5 }), inner, 0, at(0, 0.82)[1], 0); b.rotation.x = PI / 2; b.scale.y = deep; }
  if (ac === 'scarf') { const b = mesh(new THREE.TorusGeometry(wide * sh.f(0.42) * 0.99 + fl, 0.1, 8, 36), pmat(o.accColor ?? 0xff5d73, { roughness: 0.7, sheen: 1 }), inner, 0, at(0, 0.42)[1], 0); b.rotation.x = PI / 2; b.scale.y = deep; }
  if (ac === 'cap') { const cm = pmat(o.accColor ?? 0x2f6fe4, { roughness: 0.5 }); const d = mesh(new THREE.SphereGeometry(0.52, 20, 10, 0, PI * 2, 0, PI / 2), cm, inner, 0, ty - 0.2, 0); const v = mesh(G.cyl, cm, inner, 0, ty - 0.17, 0.45); v.scale.set(0.36, 0.04, 0.3); }

  const fp = at(0, 0.6, 1.0);
  const cream = mesh(G.sph, pmat(0xffffff, { roughness: 0.5 }), inner, 0, fp[1], fp[2] - 0.2 + fl); cream.scale.set(0.6, 0.5, 0.32); cream.visible = false; cream.castShadow = false;
  tidy(g, new Set([body, cream, ...eyeParts.flatMap(q => [q.lidU, q.lidL, q.brow])]));
  g.scale.setScalar(o.size ?? 1);
  return { g, inner, eyes, eyeParts, mouth, smile, open, arms, elbows, feet, cream, sway, size: o.size ?? 1, seed: sd * 1.618, mouthY: mp[1], top: ty, eyeY: ey, angry: !!o.brows, hat: ac === 'cap' || ac === 'tophat' };
}

// ---------- expressions shared by monsters and kids ----------
// lu/ll upper and lower lid closure, br brow raise, ba brow angle (-1 angry .. +1 worried), sm smile (-1 frown .. 1), op mouth open, mw mouth width
const EMO = {
  neutral: { lu: 0.08, ll: 0.05, br: 0, ba: 0, sm: 0.6, op: 0, mw: 1 },
  happy: { lu: 0.05, ll: 0.3, br: 0.4, ba: 0.1, sm: 1, op: 0.3, mw: 1.1 },
  laugh: { lu: 0.5, ll: 0.82, br: 0.55, ba: 0.25, sm: 1, op: 1, mw: 1.3 },
  wow: { lu: 0, ll: 0, br: 1, ba: 0.2, sm: 0, op: 0.8, mw: 0.55 },
  angry: { lu: 0.34, ll: 0.2, br: -0.6, ba: -1, sm: -0.75, op: 0, mw: 1.05 },
  roar: { lu: 0.24, ll: 0.12, br: -0.5, ba: -1, sm: -0.3, op: 1, mw: 1.25 },
  sad: { lu: 0.3, ll: 0.1, br: 0.2, ba: 1, sm: -0.9, op: 0, mw: 0.8 },
  scared: { lu: 0, ll: 0, br: 0.85, ba: 0.9, sm: -0.4, op: 0.45, mw: 0.7 },
  smug: { lu: 0.42, ll: 0.28, br: 0.15, ba: -0.4, sm: 0.95, op: 0, mw: 1.15 },
  love: { lu: 0.1, ll: 0.45, br: 0.45, ba: 0.3, sm: 1, op: 0.15, mw: 0.9 },
  brave: { lu: 0.18, ll: 0.18, br: -0.25, ba: -0.65, sm: 0.65, op: 0, mw: 1 },
  think: { lu: 0.18, ll: 0.1, br: 0.55, ba: -0.2, sm: 0.1, op: 0, mw: 0.7 },
};
const EK = ['lu', 'll', 'br', 'ba', 'sm', 'op', 'mw'];
export const emix = (a, b, u) => [[a, 1 - u], [b, u]];
function emoOf(e) {
  if (!e) return EMO.neutral;
  if (typeof e === 'string') return EMO[e] || EMO.neutral;
  const out = { lu: 0, ll: 0, br: 0, ba: 0, sm: 0, op: 0, mw: 0 }; let tw = 0;
  for (const [nm, w] of e) { if (w <= 0) continue; const q = EMO[nm]; for (const k of EK) out[k] += q[k] * w; tw += w; }
  if (tw < 1) { for (const k of EK) out[k] += EMO.neutral[k] * (1 - tw); tw = 1; }
  for (const k of EK) out[k] /= tw;
  return out;
}
const _v = new THREE.Vector3();
function gazeOf(g, eyeY, p, t, seed) {
  if (p.lookAt) {
    _v.set(p.lookAt[0], p.lookAt[1], p.lookAt[2]).sub(g.position); const ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), sc = g.scale.x;
    const lx = (_v.x * c - _v.z * s) / sc, lz = (_v.x * s + _v.z * c) / sc, ly = _v.y / sc - eyeY;
    return [Math.max(-0.75, Math.min(0.75, Math.atan2(lx, Math.max(0.2, lz)))), Math.max(-0.45, Math.min(0.5, Math.atan2(ly, Math.hypot(lx, lz))))];
  }
  if (p.look) return p.look;
  return [Math.sin(t * 0.7 + seed) * 0.28 + Math.sin(t * 1.9 + seed * 3) * 0.08, Math.sin(t * 0.9 + seed * 2) * 0.1];
}

export function poseMonster(m, t, p = {}) {
  const sd = m.seed, hopv = p.hop ?? 0, air = Math.min(1, hopv / 0.3), talk = p.talk ?? 0;
  const wl = p.waveL ?? p.wave ?? 0, wr = p.waveR ?? p.wave ?? 0, cheer = p.cheer ?? 0;
  const auto = (p.cream ?? 0) > 0.02 ? 'wow' : (p.lean ?? 0) < -0.4 ? 'laugh' : (wl + wr + cheer) > 0.3 ? 'happy' : m.angry ? 'angry' : 'neutral';
  const e = emoOf(p.emo ?? auto);
  const joy = Math.max(0, e.sm) * e.op, fear = Math.max(0, e.ba) * e.br * (e.sm < 0 ? 1 : 0);
  // body: breathing, weight shift, squash on landing and stretch in the air, giggle bounce
  const b = Math.sin(t * 2.3 + sd) * 0.022, gig = joy * Math.abs(Math.sin(t * 13 + sd)) * 0.05;
  const sq = (p.squash ?? 0) + (hopv > 0.001 ? 0.08 * (1 - Math.min(1, hopv / 0.06)) : 0) - 0.1 * air + gig * 0.8;
  m.inner.scale.set(1 - b + sq * 0.6, 1 + b * 2 - sq, 1 - b + sq * 0.6);
  m.inner.position.set(fear * Math.sin(t * 43) * 0.02, hopv + gig, 0);
  m.inner.rotation.z = (p.tilt ?? 0) + Math.sin(t * 1.7 + sd) * 0.03;
  m.inner.rotation.x = (p.lean ?? 0) + e.br * -0.04 + Math.max(0, -e.ba) * 0.07;
  m.inner.rotation.y = (p.twist ?? 0) + Math.sin(t * 1.1 + sd * 2) * 0.07;
  // eyes
  const bt = (t + sd * 1.37 + 100) % 3.3, blink = p.eyesClosed ? 1 : (bt < 0.14 ? Math.sin(bt / 0.14 * PI) : 0);
  const gz = gazeOf(m.g, m.eyeY, p, t, sd);
  for (const q of m.eyeParts) {
    q.look.rotation.set(-gz[1], gz[0] - q.turn * 0.85, 0);
    q.lidU.rotation.set(lerp(-1.18, 0.5, Math.max(e.lu, blink)) + gz[1] * -0.3, 0, -q.side * e.ba * -0.32);
    q.lidL.rotation.x = lerp(-1.18, 0.5, Math.max(e.ll, blink * 0.9));
    q.brow.position.y = q.by + e.br * q.r * 0.38 - Math.max(0, -e.ba) * q.r * 0.2;
    q.brow.rotation.z = -q.side * e.ba * 0.55;
  }
  // mouth
  const op = Math.max(e.op * (1 - 0.25 * Math.abs(Math.sin(t * 11 + sd)) * joy), talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 13 + sd))));
  m.open.visible = op > 0.07; m.smile.visible = !m.open.visible;
  if (m.open.visible) m.open.scale.set(e.mw * (0.75 + 0.25 * op), 0.25 + 0.95 * op, 1);
  else m.smile.scale.set(e.mw, Math.abs(e.sm) < 0.15 ? 0.15 * (e.sm < 0 ? -1 : 1) : e.sm, 1);
  m.smile.position.y = e.sm < 0 ? -0.16 : 0;
  // arms
  const up = [Math.max(wl, cheer), Math.max(wr, cheer)];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, u = up[i], flap = Math.sin(t * 10 + sd + i * 1.3);
    m.arms[i].rotation.z = s * (0.35 + u * 2.0 + e.br * 0.12 + joy * 0.5 + (u > 0 ? flap * 0.12 * u : 0));
    m.arms[i].rotation.x = Math.sin(t * 1.9 + sd + i * 2) * 0.14 - air * 0.6 - (i ? (p.point ?? 0) * 1.5 : 0);
    m.elbows[i].rotation.z = s * (0.3 + u * (0.45 + flap * 0.5) + joy * Math.abs(flap) * 0.6);
    m.elbows[i].rotation.x = -0.25 - fear * 0.9;
  }
  if (m.arms[2]) for (let i = 2; i < 4; i++) { const s = i === 3 ? 1 : -1; m.arms[i].rotation.z = s * (0.5 + 0.18 * Math.sin(t * 2.6 + sd + i)); m.elbows[i].rotation.z = s * (0.5 + 0.3 * Math.sin(t * 3.1 + sd + i * 2)); }
  // feet: step when asked, dangle in the air
  const st = p.step ?? 0;
  for (let i = 0; i < 2; i++) { const f = m.feet[i]; f.position.y = st > 0 ? Math.max(0, Math.sin(st + i * PI)) * 0.14 : -air * 0.05; f.rotation.x = air * 0.6 + (st > 0 ? Math.sin(st + i * PI) * 0.3 : 0); }
  for (const s of m.sway) s.obj.rotation[s.axis] = s.base + Math.sin(t * (3.1 + joy * 6) + s.ph + sd) * s.amp * (1 + joy * 1.5) + air * s.amp * 1.5 * Math.sin(s.ph * 5) + e.br * s.amp * 0.5 * Math.sign(s.ph || 1) * (s.axis === 'z' ? -1 : 0);
  m.cream.visible = (p.cream ?? 0) > 0.02;
  if (m.cream.visible) m.cream.scale.set(0.6 * p.cream, 0.5 * p.cream, 0.32);
}

// ---------- kid: jointed arms and legs, a face that can act ----------
/** GAME: the lashes of a girl's eyes, one shape for the left and one for the right; every child shares them. */
const lashes = {};
function lashGeo(s) {
  return (lashes[s] ??= (() => {
    const l = [taperTube([[-0.06 * s, 0.076, 0.012], [-0.02 * s, 0.097, 0.024], [0.03 * s, 0.096, 0.024], [0.072 * s, 0.069, 0.012], [0.094 * s, 0.036, -0.004]], 0.003, 0.012, 12, 6)];
    for (const [x, y, a, n] of [[0.05, 0.088, 1.0, 0.034], [0.076, 0.066, 0.65, 0.042], [0.092, 0.042, 0.25, 0.044]]) l.push(taperTube([[x * s, y, 0.01], [(x + Math.cos(a) * n * 0.55) * s, y + Math.sin(a) * n * 0.45, 0.014], [(x + Math.cos(a) * n) * s, y + Math.sin(a) * n, 0.01]], 0.009, 0.002, 5, 5));
    return mergeGeometries(l);
  })());
}
export const KID_SHARED = new Set([lashGeo(-1), lashGeo(1)]);
/** GAME: girl or boy, small or tall. The whole body is `k` times as big, seen from the feet, but whatever the child sits or
 *  stands on stays where it is: sitting, the hips keep their place (and only half of the size shows, so hands still reach
 *  the handlebars and tall heads stay under the roof). Works for every pose, because it looks at the legs by itself. */
function sized(k, inner, legs) {
  const g = new THREE.Group(); g.userData.k = k; g.add(inner); if (k === 1) return g;
  const set = g.updateMatrix; g.updateMatrix = function () {
    const sit = sstep(0.62, 0.98, -(legs[0].rotation.x + legs[1].rotation.x) / 2), s = 1 + (k - 1) * (1 - sit * 0.5), up = Math.max(0, inner.position.y) * Math.max(0, Math.cos(inner.rotation.x));
    this.scale.setScalar(s); this.position.y = (1 - s) * (up + 0.95 * sit); set.call(this);
  };
  return g;
}
export function makeKid(o = {}) {
  const ghost = o.ghost ? new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }) : null;
  const M = (c, x = {}) => ghost || pmat(c, { roughness: 0.7, ...x });
  const cloth = { sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x6a6a78), roughness: 0.85, bumpMap: T.fine, bumpScale: 0.5 };
  const sc = new THREE.Color(o.shirt ?? 0x3aa0ff), hx = c => '#' + c.getHexString();
  // GAME: a shirt design drawn elsewhere (o.shirtMap), bare shins under shorts and skirts (o.bare), hair styles that need no cap or no tufts
  const shirtTex = o.shirtMap ?? tex(canvas(64, 128, x => { x.fillStyle = hx(sc); x.fillRect(0, 0, 64, 128); x.fillStyle = hx(sc.clone().lerp(new THREE.Color(0xffffff), 0.75)); for (let k = 0; k < 4; k++) x.fillRect(0, 34 + k * 20, 64, 7); x.fillStyle = hx(sc.clone().multiplyScalar(0.7)); for (let k = 0; k < 4; k++) x.fillRect(0, 41 + k * 20, 64, 2); }));
  const skin = M(o.skin ?? 0xffd3b0, { roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xff9a80) }), shirt = M(0xffffff, { ...cloth, map: shirtTex }), sleeve = M(o.shirt ?? 0x3aa0ff, cloth), pants = M(o.pants ?? 0x3b4a8c, cloth), hairM = M(o.hair ?? 0x6b4226, { roughness: 0.45, sheen: 1 });
  const shoeM = M(o.shoes ?? 0xff5a4d, { roughness: 0.45 }), white = M(0xffffff, { roughness: 0.5 }), dark = M(0x2a2238, { roughness: 0.3 }), packM = M(o.pack ?? 0xffc928, cloth);
  const g = new THREE.Group(), inner = new THREE.Group(), girl = !!o.girl, tall = o.tall ?? 1;
  const cap = (r, l, m, parent, y) => mesh(new THREE.CapsuleGeometry(r, l, 6, 12), m, parent, 0, y, 0);
  const legs = [], knees = [], arms = [], elbows = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.15 * s, 0.95, 0); inner.add(p);
    cap(0.128, 0.3, pants, p, -0.2);
    const k = new THREE.Group(); k.position.y = -0.42; p.add(k);
    const kn = mesh(G.sph, o.bare ? skin : pants, k); kn.scale.setScalar(o.bare ? 0.1 : 0.118);
    cap(o.bare ? 0.09 : 0.105, 0.26, o.bare ? skin : pants, k, -0.17);
    const sock = mesh(G.cyl, white, k, 0, -0.36, 0); sock.scale.set(0.095, 0.08, 0.095);
    const sh = mesh(rbox(0.2, 0.15, 0.4, 0.07), shoeM, k, 0, -0.43, 0.07);
    const sole = mesh(rbox(0.21, 0.05, 0.42, 0.02), white, k, 0, -0.505, 0.07);
    const lace = mesh(rbox(0.12, 0.03, 0.12, 0.01), white, k, 0, -0.36, 0.14);
    legs.push(p); knees.push(k);
  }
  const size = sized(tall, inner, legs); g.add(size);
  const hipsM = mesh(G.sph, pants, inner, 0, 0.97, 0); hipsM.scale.set(0.29, 0.2, 0.22);
  const torso = new THREE.Group(); torso.position.y = 0.95; inner.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.26, 0.26, 8, 16), shirt, torso, 0, 0.33, 0); chest.scale.z = 0.82; if (girl) chest.scale.x = 0.94;
  const neck = mesh(G.cyl, skin, torso, 0, 0.72, 0); neck.scale.set(0.1, 0.16, 0.1);
  const collar = mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 20), sleeve, torso, 0, 0.67, 0); collar.rotation.x = PI / 2;
  const armM = o.arms != null ? M(o.arms, cloth) : skin, handM = o.hands != null ? M(o.hands, cloth) : skin; // GAME: long sleeves and gloves
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set((girl ? 0.285 : 0.3) * s, 0.55, 0); torso.add(p);
    const shd = mesh(G.sph, sleeve, p); shd.scale.setScalar(0.11);
    cap(0.092, 0.14, sleeve, p, -0.1);
    cap(o.arms != null ? 0.082 : 0.074, 0.2, armM, p, -0.17);
    const el = new THREE.Group(); el.position.y = -0.3; p.add(el);
    const eb = mesh(G.sph, armM, el); eb.scale.setScalar(o.arms != null ? 0.083 : 0.076);
    cap(o.arms != null ? 0.078 : 0.068, 0.2, armM, el, -0.13);
    const h = mesh(G.sph, handM, el, 0, -0.29, 0); h.scale.set(0.085, 0.1, 0.07);
    const th = mesh(G.sph, handM, el, 0.02 * s, -0.26, 0.07); th.scale.setScalar(0.04);
    p.rotation.z = 0.15 * s; arms.push(p); elbows.push(el);
    const strap = mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 16), packM, torso, 0.17 * s, 0.4, -0.04); strap.rotation.y = PI / 2; strap.scale.set(1, 1.2, 1);
  }
  const pack = new THREE.Group(); pack.position.set(0, 0.36, -0.34); torso.add(pack);
  mesh(rbox(0.5, 0.56, 0.26, 0.09), packM, pack);
  mesh(rbox(0.34, 0.22, 0.09, 0.04), M(0xffffff, cloth), pack, 0, -0.1, -0.15);
  mesh(rbox(0.52, 0.2, 0.28, 0.09), packM, pack, 0, 0.24, 0);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.02, 0); head.scale.setScalar(0.8 * Math.pow(tall, -0.4)); torso.add(head); // small children have bigger heads for their size
  const hd = mesh(G.sph, skin, head); hd.scale.set(0.45, 0.46, 0.43);
  const jaw = mesh(G.sph, skin, head, 0, -0.17, 0.05); jaw.scale.set(0.34, 0.3, 0.34);
  const hair = mesh(new THREE.SphereGeometry(0.485, 24, 16, 0, PI * 2, 0, PI * 0.52), hairM, head); hair.rotation.x = -0.42; hair.visible = o.cap !== false;
  const hr = rng(o.hairSeed ?? 3), tufts = new THREE.Group(); head.add(tufts);
  if (o.tufts !== false) for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.37; const tf = mesh(G.sph, hairM, tufts, Math.sin(a) * 0.35, 0.27 + hr() * 0.06, 0.27 * Math.cos(a) + 0.1); tf.scale.set(0.16, 0.11, 0.15); tf.rotation.z = -a * 0.6; if (girl) { tf.position.set(Math.sin(a) * 0.36, 0.305 - Math.abs(a - 0.3) * 0.075, 0.3 * Math.cos(a) + 0.09); tf.scale.set(0.15, 0.085, 0.09); tf.rotation.z = 0.35 - a * 0.75; } }
  if (o.cap !== false) for (const s of [-1, 1]) { const sb = mesh(G.sph, hairM, head, 0.42 * s, 0.02, -0.02); sb.scale.set(0.09, 0.2, 0.16); }
  if (o.hairTuft) for (let i = 0; i < 4; i++) mesh(taperTube([[0, 0, 0], [0.07 * (i - 1.5), 0.18, 0.02], [0.17 * (i - 1.5), 0.34, 0.1]], 0.075, 0.015, 6, 6), hairM, tufts, 0.03, 0.42, 0.05);
  else if (!girl && o.tufts !== false && o.tip !== false) mesh(taperTube([[0, 0, 0], [0.05, 0.14, -0.02], [0.16, 0.2, -0.06]], 0.06, 0.012, 6, 6), hairM, tufts, -0.05, 0.46, -0.05);
  const eyeParts = [];
  for (const s of [-1, 1]) {
    const ear = mesh(G.sph, skin, head, 0.45 * s, -0.04, 0); ear.scale.set(0.06, 0.1, 0.08);
    const eg = new THREE.Group(); eg.position.set(0.17 * s, 0.03, 0.355); head.add(eg);
    const ew = mesh(G.sph, white, eg); ew.scale.set(0.085, 0.095, 0.06);
    const look = new THREE.Group(); eg.add(look);
    const ir = mesh(G.sph, ghost || pmat(o.eyes ?? 0x6b4a2a, { roughness: 0.15, clearcoat: 1 }), look, 0, 0, 0.04); ir.scale.set(0.056, 0.064, 0.03);
    const pu = mesh(G.sph, dark, look, 0, 0, 0.055); pu.scale.set(0.032, 0.038, 0.02);
    const lid = mesh(G.sph, skin, eg, 0, 0.1, 0.01); lid.scale.set(0.095, 0.1, 0.068);
    const lidL = mesh(G.sph, skin, eg, 0, -0.17, 0.01); lidL.scale.set(0.095, 0.08, 0.066);
    const arc = mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 14, PI), dark, eg, 0, -0.03, 0.06); arc.castShadow = false;
    if (!ghost) { const hl = mesh(G.sph, EYE_H, eg, 0.02, 0.03, 0.072); hl.scale.setScalar(0.016); hl.castShadow = false; const ck = mesh(G.sph, pmat(0xff8fa0, { roughness: 0.8 }), head, 0.28 * s, -0.13, 0.3); ck.scale.set(0.08, 0.055, 0.03); ck.castShadow = false; }
    const brow = mesh(girl ? rbox(0.135, 0.024, 0.04, 0.012) : rbox(0.15, 0.036, 0.04, 0.015), hairM, head, 0.17 * s, 0.19, 0.4), lash = girl ? mesh(lashGeo(s), dark, eg, 0, 0, 0.055) : null;
    noShadow(ew, ir, pu, lid, lidL, brow); if (lash) lash.castShadow = false;
    eyeParts.push({ look, lid, lidL, brow, arc, ew, lash, side: s });
  }
  const nose = mesh(G.sph, skin, head, 0, -0.06, 0.43); nose.scale.set(0.055, 0.05, 0.055);
  const mouth = new THREE.Group(); mouth.position.set(0, -0.2, 0.385); mouth.rotation.x = 0.22; head.add(mouth);
  const smile = mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16, PI), girl ? M(0xb23a55, { roughness: 0.45 }) : dark, mouth, 0, 0.04, 0); smile.rotation.z = PI;
  const open = new THREE.Group(); mouth.add(open);
  const cav = mesh(G.sph, ghost || MOUTH, open); cav.scale.set(0.1, 0.085, 0.04);
  const tg = mesh(G.sph, ghost || TONGUE, open, 0, -0.04, 0.015); tg.scale.set(0.06, 0.035, 0.03);
  const tt = mesh(rbox(0.11, 0.035, 0.02, 0.01), white, open, 0, 0.055, 0.025);
  noShadow(smile, cav, tg, tt);
  const cream = mesh(G.sph, M(0xffffff), head, 0, 0, 0.36); cream.scale.set(0.38, 0.34, 0.16); cream.visible = false; cream.castShadow = false;
  if (ghost) g.traverse(x => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; x.renderOrder = 5; } });
  return { g, size, inner, torso, legs, knees, arms, elbows, head, pack, tufts, eyeParts, smile, open, cream, seed: (o.hairSeed ?? 3) * 1.3 };
}
export function poseKid(k, t, p = {}) {
  k.said = p; // what it was told last (net/pose.ts passes the face on to the others)
  const walk = p.walk ?? 0, run = p.run ?? 0, ph = p.phase ?? 0, mv = Math.max(walk, run), sd = k.seed;
  const up = Math.max(p.armsUp ?? 0, p.cheer ?? 0), hopv = p.hop ?? 0, air = Math.min(1, hopv / 0.2);
  const auto = (p.cream ?? 0) > 0.02 ? 'wow' : up > 0.3 ? 'laugh' : mv > 0.5 ? 'happy' : 'neutral';
  const e = emoOf(p.emo ?? auto), joy = Math.max(0, e.sm) * e.op;
  const amp = 0.7 + run * 0.45;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, a = Math.sin(ph) * s;
    k.legs[i].rotation.y = k.legs[i].rotation.z = k.arms[i].rotation.y = k.elbows[i].rotation.y = 0; // GAME: whatever riding, climbing or swimming left behind (this crossed the legs)
    k.legs[i].rotation.x = a * amp * mv - air * 0.5 * (i ? 1 : 0.4);
    k.knees[i].rotation.x = mv * (0.15 + Math.max(0, Math.cos(ph) * s) * (0.9 + run * 0.7)) + air * 0.9;
    const think = i ? (p.think ?? 0) : 0, point = i ? (p.point ?? 0) : 0;
    k.arms[i].rotation.x = -a * (0.75 + run * 0.4) * mv * (1 - up) - think * 1.0 - point * 1.45 + Math.sin(t * 1.4 + i * 2 + sd) * 0.05;
    k.arms[i].rotation.z = (i ? 1 : -1) * (0.15 + up * (2.45 + Math.sin(t * 11 + i * 1.7) * 0.18) + joy * 0.25 - think * 0.25);
    k.elbows[i].rotation.x = -(mv * (0.45 + run * 0.9) + think * 2.1 + 0.12 + e.br * 0.1);
    k.elbows[i].rotation.z = (i ? 1 : -1) * up * (0.35 + Math.sin(t * 11 + i * 2.2) * 0.4);
  }
  k.inner.rotation.x = k.inner.rotation.y = k.inner.position.x = k.inner.position.z = 0; // GAME: left behind by riding
  k.inner.position.y = Math.abs(Math.cos(ph)) * (0.07 + run * 0.08) * mv + hopv;
  k.inner.rotation.z = (p.tilt ?? 0) + Math.sin(ph) * 0.045 * mv;
  k.torso.rotation.x = 0.07 * walk + 0.24 * run - air * 0.1 + Math.max(0, -e.ba) * 0.06;
  k.torso.rotation.y = Math.sin(ph) * 0.16 * mv + Math.sin(t * 0.9 + sd) * 0.04;
  k.torso.scale.y = 1 + Math.sin(t * 2.2 + sd) * 0.012 + air * 0.04;
  k.pack.position.y = 0.36 - Math.abs(Math.sin(ph)) * 0.03 * mv - air * 0.05;
  const gz = gazeOf(k.g, 1.9, p, t, sd);
  k.head.rotation.y = (p.headTurn ?? 0) + gz[0] * 0.55;
  k.head.rotation.x = (p.headNod ?? 0) - gz[1] * 0.5 + Math.sin(t * 1.3 + sd) * 0.03 - e.br * 0.06 + joy * Math.sin(t * 12) * 0.05;
  k.head.rotation.z = Math.sin(t * 0.8 + sd) * 0.04 + (p.think ?? 0) * 0.18;
  k.tufts.rotation.x = -Math.abs(Math.sin(ph)) * 0.08 * mv - air * 0.15;
  const bt = (t + sd * 2.1 + 100) % 3.7, blink = bt < 0.13 ? 1 : 0;
  for (const q of k.eyeParts) {
    q.look.position.set(gz[0] * 0.03, gz[1] * 0.03, 0);
    const squint = e.ll > 0.6 && e.lu > 0.35, cu = squint ? 0 : Math.max(e.lu, blink), cl = squint ? 0 : Math.max(e.ll, blink * 0.5);
    q.arc.visible = squint; q.ew.visible = q.look.visible = !squint;
    q.lid.position.set(0, lerp(0.15, 0.02, cu), lerp(-0.035, 0.012, Math.min(1, cu * 2.5))); q.lid.rotation.z = q.side * e.ba * 0.3;
    q.lidL.position.set(0, lerp(-0.2, -0.07, cl), lerp(-0.04, 0.012, Math.min(1, cl * 2.5)));
    if (q.lash) q.lash.position.y = squint ? -0.03 : (q.lid.position.y - 0.15) * 0.95; // down with the lid
    q.brow.position.y = (q.lash ? 0.205 : 0.19) + e.br * 0.05 - Math.max(0, -e.ba) * 0.02; q.brow.rotation.z = -q.side * (e.ba * 0.5 + 0.1);
  }
  const op = Math.max(e.op, (p.talk ?? 0) * (0.35 + 0.65 * Math.abs(Math.sin(t * 12))));
  k.open.visible = op > 0.07; k.smile.visible = !k.open.visible;
  if (k.open.visible) k.open.scale.set(e.mw * (0.8 + 0.2 * op), 0.3 + 0.9 * op, 1);
  else k.smile.scale.set(e.mw, Math.abs(e.sm) < 0.15 ? 0.15 : e.sm, 1);
  k.smile.position.y = e.sm < 0 ? -0.03 : 0.04;
  k.cream.visible = (p.cream ?? 0) > 0.02;
  if (k.cream.visible) k.cream.scale.set(0.38 * p.cream, 0.34 * p.cream, 0.16);
}

// free-standing eye for buildings and vehicles
export function bigEye(parent, r, iris, lidColor) { const m = pmat(lidColor, { roughness: 0.7 }); const e = eyeball(parent, r, iris, 0, 0, 0, m, m, 0, 0); e.brow.visible = false; return e; }
export function poseEye(e, yaw, pitch, lu = 0.1, ll = 0.05) {
  e.look.rotation.set(-pitch, yaw, 0);
  e.lidU.rotation.x = lerp(-1.18, 0.5, lu); e.lidL.rotation.x = lerp(-1.18, 0.5, ll);
}
