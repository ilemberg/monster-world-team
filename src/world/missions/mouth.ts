// Inside the mouth of the King T. rex (mission 4). It is a place of its own high up in the air over
// his court, so that the child looks out between the teeth and sees the whole island. Here are the
// place itself (tongue, 24 teeth like towers, throat with the thing that dangles), the ride on the
// giant toothbrush along the teeth, and the hunt for the sugar bugs. It is made when it is needed
// and goes away with the act.
import * as THREE from 'three';
import { DINO, KING } from '../isles/dino/plan';
import { decoMat } from '../year/deco';
import { noClimb } from '../../engine/thin';
import { say } from '../../audio/voice';
import { int, Mold, pick, PI, rand, shuffle, TAU, V, type Stage } from '../tales/stage';
import { hopTo } from './props';
import { figure, side } from './two';

export const MOUTH = { x: DINO.x + KING.x, y: 62, z: DINO.z + KING.z };
const W = 10.5, BACK = -14, TURN = 5, DEEP = 12, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** the row of teeth seen from above: up the left side, round the front, down the right side */
const LINE = (() => { const l: [number, number][] = []; for (let z = BACK; z < TURN; z += 0.5) l.push([-W, z]); for (let i = 0; i <= 60; i++) { const a = PI - (i / 60) * PI; l.push([Math.cos(a) * W, TURN + Math.sin(a) * DEEP]); } for (let z = TURN - 0.5; z >= BACK; z -= 0.5) l.push([W, z]); return l; })();
const SUM = LINE.reduce<number[]>((o, p, i) => { o.push(i ? o[i - 1] + Math.hypot(p[0] - LINE[i - 1][0], p[1] - LINE[i - 1][1]) : 0); return o; }, []);
export const LEN = SUM[SUM.length - 1], TEETH = 24;
/** a place on the row of teeth, `s` metres along it: x, z, the way it goes, and the way out (away from the tongue) */
export function row(s: number) { s = Math.max(0, Math.min(LEN - 0.001, s)); let i = 1; while (SUM[i] < s) i++; const a = LINE[i - 1], b = LINE[i], u = (s - SUM[i - 1]) / (SUM[i] - SUM[i - 1]), d = SUM[i] - SUM[i - 1], tx = (b[0] - a[0]) / d, tz = (b[1] - a[1]) / d; return { x: mix(a[0], b[0], u), z: mix(a[1], b[1], u), tx, tz, nx: -tz, nz: tx }; }
const roofAt = (z: number) => 9 + (z - BACK) * 0.17;
/** how high the tongue is */
export function tongue(x: number, z: number) { const w = Math.abs(x) / 6.3, l = ss(-17, -12, z) * ss(13.5, 7.5, z); return w >= 1 ? 0 : 2.5 * l * (1 - Math.pow(w, 2.6)) * (1 - 0.13 * Math.exp(-x * x * 1.6)) + 0.12 * l * Math.sin(z * 1.1) * (1 - w); }

/** a bent sheet with colours, seen from the side where `see` is */
function sheet(nu: number, nv: number, f: (u: number, v: number) => [number, number, number], col: (u: number, v: number) => number, see: THREE.Vector3, g = 0.3) {
  const P: number[] = [], C: number[] = [], I: number[] = [], k = new THREE.Color(), n = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); k.set(col(i / nu, j / nv)); C.push(k.r, k.g, k.b); }
  const a = V(...P.slice(0, 3)), m = ((nv >> 1) * n + (nu >> 1)) * 3, p = V(...P.slice(m, m + 3)), q = V(...P.slice(m + 3, m + 6)), r = V(...P.slice(m + n * 3, m + n * 3 + 3)), flip = q.sub(p).cross(r.sub(p)).dot(see.clone().sub(p)) < 0; void a;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * n + i; if (flip) I.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); else I.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const G = new Float32Array((P.length / 3) * 2); for (let i = 0; i < G.length; i += 2) G[i] = g; geo.setAttribute('aG', new THREE.BufferAttribute(G, 2)); geo.setIndex(I); geo.computeVertexNormals(); return geo;
}
const GUM = 0xff8c9f, GUM2 = 0xf5738c, CHEEK = 0xd9566f, DARK = 0x7a1f3c, TONGUE = 0xff6d8b, TONGUE2 = 0xff94a8, LIP = 0x8a3f4a;
const TOOTH: number[][] = [[1.0, -0.4], [1.2, 0], [1.14, 1.3], [0.95, 2.6], [0.66, 3.6], [0.34, 4.05], [0.001, 4.15]];
const toothGeo = (c: number, dirt: boolean, g: number) => { const q = new Mold(); q.spin(TOOTH, c, 0, 0, 0, { seg: 18, g }); if (dirt) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.7 + (i % 4) * 0.75, r = 1.17 - Math.max(0, y - 1.3) * 0.2; q.ball(0.3 + (i % 3) * 0.08, [0xa8742e, 0xb98a35, 0x8a9a3a][i % 3], Math.sin(a) * r * 0.86, y, Math.cos(a) * r * 0.86, { sy: 1.2, seg: 8, g: 0.2 }); } else q.slab([[-0.09, -0.5], [0.09, -0.5], [0.14, 0.5], [-0.05, 0.5]], 0.05, 0xffffff, -0.34, 2.3, 0.98, { rx: -0.16, ry: -0.32, g: 0.5 }); return q.geo(); };

export interface Tooth { s: number; x: number; z: number; clean: boolean; sore: boolean; /** where the dirt sits: -1 inside, 0 on top, 1 outside */ lane: number; blob: THREE.Mesh | null }
export type Mouth = ReturnType<typeof makeMouth>;
/** `sore`: which tooth hurts (counted from the left back) */
export function makeMouth(S: Stage, sore = 6) {
  const root = new THREE.Group(), up = new THREE.Group(), at = (x: number, y: number, z: number) => V(MOUTH.x + x, MOUTH.y + y, MOUTH.z + z), put = (g: Mold | THREE.BufferGeometry, parent: THREE.Object3D = root, x = 0, y = 0, z = 0, ry = 0) => { const m = S.mesh(g instanceof Mold ? g.geo() : g, x, y, z, ry, parent), geo = m.geometry; S.after(() => geo.dispose()); return m; }; root.position.set(MOUTH.x, MOUTH.y, MOUTH.z); S.group.add(root); root.add(up); up.position.set(0, 5, -16);
  const mid = V(0, 5, 0), C = (u: number) => { const q = row(u * LEN); return { ...q, cz: Math.min(q.z, 5.5) }; }, n = 84, speck = (a: number, b: number) => Math.sin(a * 91.7 + b * 47.3) * Math.sin(a * 23.1 - b * 71.9);
  // the floor of the mouth, the gum with the lip outside it
  put(sheet(n, 6, (u, v) => { const q = C(u); return [q.x * v, 0.5 * v * v * v, mix(q.cz, q.z, v)]; }, (u, v) => (v > 0.75 ? GUM : speck(u, v) > 0.35 ? 0xe5627c : CHEEK), mid));
  const rim = [[0, 0.5], [0.8, 0.95], [1.5, 0.85], [2.2, 1.5], [3.1, 2.1], [4.1, 1.6], [4.6, 0], [4.4, -3]]; put(sheet(n, 7, (u, v) => { const q = C(u), r = rim[Math.round(v * 7)], f = ss(-2, 8, q.z), d = r[0] * mix(0.62, 1, f), y = mix(Math.min(r[1], 0.95), r[1], f); return [q.x + q.nx * d, y, q.z + q.nz * d]; }, (_u, v) => (v < 0.3 ? GUM : v < 0.45 ? GUM2 : v < 0.62 ? 0xb8505f : LIP), V(0, 40, 6)));
  // the cheeks: open in front, so that one looks out
  const cheek = (e: number) => put(sheet(20, 10, (u, v) => { const z = mix(BACK - 1, 8.5 - Math.sin(v * PI) * 3.2, u), k = Math.max(0, z - TURN) / DEEP, x = W * Math.sqrt(Math.max(0, 1 - k * k)) + 1.5 + Math.sin(v * PI) * 1.9; return [e * x, mix(0.4, roofAt(z) + 0.3, v), z]; }, (u, v) => (u > 0.9 ? 0xb8505f : Math.sin(v * 26 + u * 3) > 0.7 ? 0xc94a64 : CHEEK), mid)); cheek(-1); cheek(1);
  { const q = new Mold(); for (const e of [-1, 1]) q.tube([0, 0.25, 0.5, 0.75, 1].map((v) => { const z = 8.5 - Math.sin(v * PI) * 3.2, k = Math.max(0, z - TURN) / DEEP; return [e * (W * Math.sqrt(1 - k * k) + 1.7 + Math.sin(v * PI) * 1.9), mix(0.8, roofAt(z) + 0.3, v), z]; }), 0.62, 0xb8505f, { n: 20, seg: 9, g: 0.25 }); put(q); }
  // the throat, dark at the end, with two round things at its sides
  put(sheet(26, 9, (u, v) => { const a = u * TAU, k = v * v * (3 - 2 * v), w = mix(12.6, 2.2, k), h = mix(7.4, 2.2, k), y = mix(5.2, 2.6, k); return [Math.cos(a) * w, Math.max(v < 0.5 ? -0.05 : -3, y + Math.sin(a) * h), mix(-12.5, -30, v)]; }, (_u, v) => (v < 0.2 ? CHEEK : v < 0.4 ? 0xb53f5c : v < 0.65 ? 0x96304e : DARK), V(0, 5, 10), 0.2));
  put(new Mold().ball(2.1, 0xe5627c, -8.6, 3.2, -16.6, { sy: 1.5, seg: 18, g: 0.25 }).ball(2.1, 0xe5627c, 8.6, 3.2, -16.6, { sy: 1.5, seg: 18, g: 0.25 }));
  // the tongue, with small bumps
  const TN = 30, TM = 44, tz = (v: number) => mix(-17, 13.5, v), tx = (u: number) => (u * 2 - 1) * 6.3, tg = sheet(TN, TM, (u, v) => [tx(u), tongue(tx(u), tz(v)) + 0.02, tz(v)], (u, v) => (Math.abs(u - 0.5) < 0.035 ? 0xe2506f : speck(Math.round(u * TN) * 1.7, Math.round(v * TM) * 2.3) > 0.42 ? TONGUE2 : TONGUE), V(0, 9, 0)), tm = put(tg);
  // up there: the roof with its waves, the lip, and the upper teeth (they move when he talks)
  const T = V(0, -5, 16); up.add(new THREE.Group()); put(sheet(n, 8, (u, v) => { const q = C(u), y = roofAt(mix(q.cz, q.z, v)); return [q.x * v + T.x, y + 3.3 * (1 - v * v) + (v > 0.2 && v < 0.85 ? Math.sin(q.z * v * 1.9) * 0.22 : 0) + T.y, mix(q.cz, q.z, v) + T.z]; }, (u, v) => (v > 0.8 ? GUM : speck(u, v) > 0.4 ? 0xe06a80 : 0xd95f78), mid.clone().add(T).setY(-5)), up);
  const lip = [[0, 0], [0.8, -0.35], [1.7, -0.2], [2.6, -0.5], [3.4, 0.4], [3.6, 2], [3.2, 5]]; put(sheet(n, 6, (u, v) => { const q = C(u), r = lip[Math.round(v * 6)]; return [q.x + q.nx * r[0], roofAt(q.z) + r[1] + T.y, q.z + q.nz * r[0] + T.z]; }, (_u, v) => (v < 0.3 ? GUM : v < 0.5 ? 0xb8505f : LIP), V(0, -60, 40)), up);
  const upper = (c: number, white: boolean) => { const q = new Mold(); for (let i = 0; i < 26; i++) { const p = row(((i + 0.5) / 26) * LEN), h = 2.5 + (i % 3) * 0.45; q.cone(1.0, h, c, p.x, roofAt(p.z) - h / 2 + 0.25 + T.y, p.z + T.z, { rx: PI, seg: 12, g: white ? 0 : 0.2 }); } return q.geo(); }, upDirty = put(upper(0xe0c070, false), up), upClean = put(upper(0xcfcfc4, true), up); upClean.visible = false;
  const uv = new THREE.Group(); uv.position.set(0, 4.2, 2.2); up.add(uv); put(new Mold().tube([[0, 2.6, 0], [0, 0.6, 0.1], [0, -1.4, 0]], 0.5, 0xf5738c, { n: 12, seg: 10, g: 0.3 }).ball(0.98, 0xff7f96, 0, -2.1, 0, { sy: 1.15, seg: 18, g: 0.35 }), uv);
  // ---------- 24 teeth: dirty ones and clean ones are two sets, each tooth is in one of them ----------
  const all: Tooth[] = Array.from({ length: TEETH }, (_, i) => { const s = ((i + 0.5) / TEETH) * LEN, p = row(s); return { s, x: p.x, z: p.z, clean: false, sore: i === sore, lane: [-1, 0, 1, 0, -1, 1, 0][(i * 5 + 2) % 7], blob: null }; }), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
  const set = (c: number, dirt: boolean, g: number) => { const geo = toothGeo(c, dirt, g), m = new THREE.InstancedMesh(geo, decoMat(), TEETH); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.userData.noCollide = m.userData.keep = true; root.add(m); S.after(() => { m.removeFromParent(); m.dispose(); geo.dispose(); }); return m; }, dirty = set(0xe6c46a, true, 0.22), white = set(0xcdcfc8, false, 0);
  const pop: number[] = all.map(() => 1), paint = () => { all.forEach((t, i) => { const p = row(t.s), a = Math.atan2(-p.nx, -p.nz), k = pop[i]; for (const [m, on] of [[dirty, !t.clean], [white, t.clean]] as const) m.setMatrixAt(i, M4.compose(V(t.x, 0.35, t.z), Q.setFromAxisAngle(Y, a), on && !t.sore ? V(1, k, 1) : V(0.0001, 0.0001, 0.0001))); }); dirty.instanceMatrix.needsUpdate = white.instanceMatrix.needsUpdate = true; }; paint();
  // the sore one: grey, with a hole that somebody has made into a castle
  const st = all[sore], sp = row(st.s), bad = new THREE.Group(); bad.position.set(st.x, 0.35, st.z); bad.rotation.y = Math.atan2(-sp.nx, -sp.nz); root.add(bad); { const q = new Mold(); q.spin(TOOTH.map(([r, y]) => [r * 1.18, y * 1.12]), 0x8d7f9c, 0, 0, 0, { seg: 20, g: 0.25 }).ball(0.78, 0x2a1838, 0, 2.0, 0.72, { sy: 1.25, sz: 0.62, seg: 18 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; q.ball(0.17, [0xff5ca8, 0xffe14d, 0x5ce1ff][i % 3], Math.sin(a) * 0.86, 2.0 + Math.cos(a) * 1.04, 1.12 - Math.abs(Math.cos(a)) * 0.2, { g: 1.1, seg: 8 }); } for (const e of [-1, 1]) q.ball(0.24, 0xffd23f, e * 0.52, 3.35, 0.66, { sz: 0.5, g: 1.3, seg: 10 }); q.cyl(0.04, 0.04, 1.5, 0x5a3418, 0, 5.2, 0).slab([[0, 0.3], [0.9, 0.1], [0.55, -0.05], [0.9, -0.25], [0, -0.35]], 0.05, 0xff5ca8, 0, 5.6, 0, { g: 0.4 }); q.tube([[0.5, 4.2, 0.3], [0.2, 3.3, 0.85], [-0.5, 2.9, 0.85]], 0.05, 0x3a2a44, { n: 10 }); put(q, bad); }
  // the dirt that the brush has to touch
  const blob = new Mold().ball(0.62, 0x7f6a2a, 0, 0, 0, { sy: 0.8, seg: 10, g: 0.35 }).ball(0.4, 0x9aa83a, 0.4, 0.12, 0.2, { seg: 8, g: 0.35 }).ball(0.34, 0x6f5a22, -0.4, 0.05, -0.2, { seg: 8, g: 0.35 }).ball(0.13, 0xffffff, -0.17, 0.4, 0.33, { g: 0.6, seg: 7 }).ball(0.13, 0xffffff, 0.17, 0.4, 0.33, { g: 0.6, seg: 7 }).ball(0.06, 0x1c1626, -0.17, 0.42, 0.44, { seg: 6 }).ball(0.06, 0x1c1626, 0.17, 0.42, 0.44, { seg: 6 }).geo(); S.after(() => blob.dispose());
  for (const t of all) if (!t.sore) { const p = row(t.s); t.blob = S.mesh(blob, t.x + p.nx * t.lane * 1.05, t.lane ? 3.75 : 4.55, t.z + p.nz * t.lane * 1.05, Math.atan2(p.tx, p.tz) + PI, root); }
  // what the child stands on and bumps into
  const R = S.k.RAPIER, hard = (d: any, x: number, y: number, z: number, ry = 0) => { const c = S.solid(d.setTranslation(MOUTH.x + x, MOUTH.y + y, MOUTH.z + z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) })); noClimb.add(c.handle); S.after(() => noClimb.delete(c.handle)); return c; };
  hard(R.ColliderDesc.cuboid(16, 1, 24), 0, -1, 0); { const p = tg.attributes.position.array as Float32Array, i = tg.index!.array; hard(R.ColliderDesc.trimesh(new Float32Array(p), new Uint32Array(i)), 0, 0, 0); }
  for (let i = 0; i < 40; i++) { const a = row((i / 40) * LEN), b = row(((i + 1) / 40) * LEN), m = row(((i + 0.5) / 40) * LEN); hard(R.ColliderDesc.cuboid(0.5, 6, Math.hypot(b.x - a.x, b.z - a.z) / 2 + 0.1), m.x - m.nx * 0.55, 6, m.z - m.nz * 0.55, Math.atan2(m.tx, m.tz)); } hard(R.ColliderDesc.cuboid(14, 7, 0.5), 0, 6, -16.8);
  // ---------- it lives ----------
  let talk = 0, wave = 0, jaw = 0, swing = 0, sv = 0, cool = 0; const kid = S.k.player;
  S.every((dt) => {
    talk = Math.max(0, talk - dt); wave = Math.max(0, wave - dt * 0.7); const t = S.t, open = (talk > 0 ? -0.045 - 0.05 * Math.abs(Math.sin(t * 8)) : 0) + Math.sin(t * 1.3) * 0.012 + jaw; up.rotation.x += (-open - up.rotation.x) * Math.min(1, dt * 12); tm.scale.y = 1 + Math.sin(t * 1.3) * 0.02 + (talk > 0 ? Math.sin(t * 16) * 0.03 : 0) + wave * Math.sin(t * 13) * 0.16;
    for (let i = 0; i < pop.length; i++) if (pop[i] !== 1) { pop[i] = Math.max(1, pop[i] - dt * 0.9); paint(); } for (const q of all) if (q.blob) q.blob.scale.setScalar(1 + Math.sin(t * 5 + q.s) * 0.09); bad.rotation.z = Math.sin(t * 9) * 0.025;
    // the thing that dangles: it swings when the child bumps into it, and that tickles
    sv += (-swing * 9 - sv * 0.7) * dt; swing += sv * dt; uv.rotation.x = swing; uv.rotation.z = Math.sin(t * 1.7) * 0.05; cool -= dt; const p = kid.position, dx = p.x - MOUTH.x, dz = p.z - MOUTH.z + 13.8; if (cool < 0 && Math.hypot(dx, dz) < 1.7 && p.y > MOUTH.y - 1 && p.y < MOUTH.y + 6 && !S.k.held()) { cool = 5; sv = -3.4; o.shake(); S.k.ui.toast('👑 Ahaha! That tickles! Stop it! Hee hee!', 2.6); say('Ahaha! That tickles! Stop it! Hee hee!', { pitch: 0.1, rate: 0.95 }); kid.knock(0, 7); }
  });
  const o = {
    root, at, all, bad, dirty: () => all.filter((t) => !t.clean && !t.sore), /** he says something: the whole room moves */ say: (secs: number) => { talk = secs; },
    /** the tongue throws everybody up */ shake() { wave = 1; if (kid.grounded && Math.abs(kid.position.x - MOUTH.x) < 6 && kid.position.y > MOUTH.y + 0.3 && kid.position.y < MOUTH.y + 6 && !S.k.held()) kid.bounce(8.5); S.k.cam.kick(0.05, 0.5); },
    set jaw(v: number) { jaw = v; }, clean(i: number) { const t = all[i]; if (t.clean || t.sore) return; t.clean = true; pop[i] = 1.35; t.blob?.removeFromParent(); t.blob = null; paint(); if (!o.dirty().length) { upClean.visible = true; upDirty.visible = false; } },
    /** is the child in here? */ get inside() { const p = kid.position; return p.y > MOUTH.y - 6 && p.y < MOUTH.y + 26 && Math.abs(p.x - MOUTH.x) < 22 && Math.abs(p.z - MOUTH.z) < 34; },
  };
  return o;
}

/** The giant toothbrush: 2 metres of bristles, a long striped handle. It looks along +z. */
export function brushShape() { const q = new Mold(), C = [0x9fe8ff, 0xffffff, 0xff9ecb]; for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) q.cyl(0.15, 0.12, 1.0, C[(i + j) % 3], (j - 2) * 0.3, -0.55, (i - 3.5) * 0.31, { seg: 6, g: 0.4 }); q.box(1.7, 0.34, 2.75, 0x2f9cf0, 0, 0.08, 0, { g: 0.25 }).ball(0.85, 0x2f9cf0, 0, 0.08, 1.36, { sy: 0.2, sz: 0.35, seg: 14, g: 0.25 }); for (let i = 0; i < 9; i++) q.cyl(0.24 + i * 0.012, 0.23 + i * 0.012, 0.76, i % 2 ? 0xffe14d : 0x2f9cf0, 0, 0.12 + i * 0.075, -1.7 - i * 0.72, { rx: PI / 2 - 0.1, seg: 12, g: 0.25 }); q.ball(0.4, 0xff5ca8, 0, 0.84, -8.0, { seg: 14, g: 0.4 }); return q; }
/** for tests: where the brush has to be next */ export const brushNow = { want: 0, u: 0 };
/** Ride the toothbrush up and down the row of teeth until all of them shine. Two begin at the two ends, and a tooth that one has brushed is clean for both. */
export async function brushRide(S: Stage, M: Mouth) {
  const g = new THREE.Group(); S.group.add(g); S.mesh(brushShape(), 0, 0, 0, 0, g); const kid = S.k.player, total = M.all.length - 1, eye = V(), look = V(), pos = V(); const P = S.pair, far = side(S) > 0, g2 = new THREE.Group(); S.group.add(g2); g2.visible = false; S.after(() => g2.removeFromParent()); { let m2: THREE.Mesh | null = null; if (S.mate) m2 = S.mesh(brushShape(), 0, 0, 0, 0, g2); void m2; }
  let s = far ? LEN - 1.5 : 1.5, dir = far ? -1 : 1, u = 0, t = 0, lap = 0, end = 0, yaw = 0, scrub = 0, first = true, foam = 0; const paint = () => S.show(`🪥 <b>${total - M.dirty().length}</b> / ${total}`); paint(); S.k.title('Brush, brush, brush!');
  await S.held({ how: 'brush', off: () => { kid.seat = null; kid.orient = null; kid.act = null; g.removeFromParent(); g2.visible = false; const p = M.at(side(S), 3.2, 3); kid.teleport(p.x, p.y, p.z, PI); }, shot: () => ({ eye, at: look, fov: 62 }), step: (dt, x, _y, push) => {
    t += dt; if (P?.here) M.all.forEach((q, i) => { if (!q.clean && !q.sore && P.marked('t' + i)) { M.clean(i); paint(); S.k.sp.burst(M.at(q.x, 4, q.z), 16, [0xffffff, 0x9fe8ff], 4, 0.2, -3); } }); { const f = figure(S); g2.visible = !!f && f.pos.y > MOUTH.y + 3 && !!P?.here; if (f && g2.visible) { g2.position.set(f.pos.x + Math.sin(f.facing) * 1.7, f.pos.y - 0.42, f.pos.z + Math.cos(f.facing) * 1.7); g2.rotation.y = f.facing; } }
    const left = M.dirty(), v = end ? 3 : t < 1.2 ? t * 4 : push ? 8.5 : 5.6; s += dir * v * dt; if (s > LEN - 1.2 && dir > 0) { dir = -1; lap++; } else if (s < 1.2 && dir < 0) { dir = 1; lap++; }
    const p = row(s); let want = x * 1.35; /* right on the stick is right on the screen */ if (dir > 0) want = -want; const next = left.filter((q) => (q.s - s) * dir > -0.6).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))[0]; brushNow.want = next ? next.lane * (dir > 0 ? -1 : 1) : 0; brushNow.u = u; if (lap >= 3 && next && Math.abs(next.s - s) < 5) want = next.lane * 1.1; u += (want - u) * Math.min(1, dt * 7);
    scrub += dt * 22; const jig = Math.sin(scrub) * 0.22; pos.set(MOUTH.x + p.x + p.nx * u + p.tx * jig, MOUTH.y + 5.35 - Math.abs(u) * 0.42 + Math.sin(s * 2.1) * 0.12, MOUTH.z + p.z + p.nz * u + p.tz * jig); const f = Math.atan2(p.tx * dir, p.tz * dir); yaw = first ? f : yaw + Math.atan2(Math.sin(f - yaw), Math.cos(f - yaw)) * Math.min(1, dt * 7); g.position.copy(pos); g.rotation.set(0, yaw, (dir > 0 ? 1 : -1) * u * 0.28);
    kid.seat = { x: pos.x - Math.sin(yaw) * 1.7, y: pos.y + 0.42, z: pos.z - Math.cos(yaw) * 1.7, facing: yaw, legsOut: false }; kid.act = { emo: 'laugh', cheer: end ? 1 : 0.15 };
    if ((foam -= dt) < 0) { foam = 0.09; S.k.sp.burst(pos.clone().add(V(0, -0.9, 0)), 3, [0xffffff, 0xd8f4ff, 0xffe3f2], 2.4, 0.26, 0.4); }
    M.all.forEach((q, i) => { if (q.clean || q.sore || Math.abs(q.s - s) > 1.25 || Math.abs(q.lane * 1.05 - u) > 0.72) return; M.clean(i); P?.mark('t' + i); paint(); S.k.sp.burst(M.at(q.x, 4, q.z), 34, [0xffffff, 0xd8f4ff, 0x9fe8ff, 0xffe14d], 5, 0.24, -3); if (i % 5 === 2) { M.say(1.2); void say(pick(['Ahhh! Minty!', 'More! More!', 'Oh, that is good!']), { pitch: 0.1, rate: 0.95 }); } });
    const a = first ? 1 : Math.min(1, dt * 4.5), bx = -Math.sin(yaw), bz = -Math.cos(yaw), e = V(pos.x + bx * 7.2 - p.nx * 1.5, pos.y + 3.5, pos.z + bz * 7.2 - p.nz * 1.5); eye.lerp(e, a); look.lerp(V(pos.x - bx * 4.5 - p.nx * 0.6, pos.y - 0.5, pos.z - bz * 4.5 - p.nz * 0.6), a); first = false;
    if (!left.length) { if (!end) { S.k.title('SO SHINY!'); S.confetti(M.at(0, 9, 4), 90, 9); } end += dt; } return end < 1.8; } });
  S.show(null); S.score(lap < 3);
}

const BUG = [0xff5ca8, 0x7bdc6a, 0xffa53c, 0x8f7bff];
export const bugShape = (c: number) => { const q = new Mold(); q.ball(0.4, c, 0, 0.5, 0, { sy: 0.86, sz: 1.15, seg: 14, g: 0.4 }).tor(0.36, 0.06, 0xffffff, 0, 0.52, 0.12, { n: 16, g: 0.5 }).tor(0.33, 0.06, 0xffffff, 0, 0.5, -0.2, { n: 16, g: 0.5 }); for (const e of [-1, 1]) { q.ball(0.15, 0xffffff, e * 0.16, 0.72, 0.36, { g: 0.5, seg: 10 }).ball(0.075, 0x1c1626, e * 0.15, 0.73, 0.47, { seg: 8 }).cyl(0.02, 0.02, 0.36, 0x5a3418, e * 0.16, 1.0, 0.2, { rz: -e * 0.4, seg: 5 }).ball(0.08, 0xffe14d, e * 0.24, 1.18, 0.2, { g: 0.9, seg: 7 }); for (let i = 0; i < 3; i++) q.cyl(0.035, 0.03, 0.36, 0x5a3418, e * 0.38, 0.2, (i - 1) * 0.26, { rz: e * 0.7, seg: 5 }); } return q.geo(); };
/** Sugar bugs run about on the tongue: whoever is touched sails out of the mouth in a bubble of foam. With two, one browser moves
 *  them for both (eight times a second, as long as the hunt goes on), so that both chase the same ones. */
export async function bugHunt(S: Stage, M: Mouth, n: number) {
  const gs = BUG.map(bugShape), ball = new Mold().ball(0.85, 0xe8fbff, 0, 0, 0, { seg: 16, g: 0.6 }); for (let i = 0; i < 12; i++) ball.ball(0.3, i % 2 ? 0xffffff : 0xd8f4ff, Math.sin(i * 2.4) * 0.72 * Math.sqrt(1 - ((i - 5.5) / 6) ** 2), ((i - 5.5) / 6) * 0.72, Math.cos(i * 2.4) * 0.72 * Math.sqrt(1 - ((i - 5.5) / 6) ** 2), { seg: 8, g: 0.6 }); const bg = ball.geo(); S.after(() => { gs.forEach((g) => g.dispose()); bg.dispose(); }); const kid = S.k.player; let got = 0; const paint = () => S.show(`🫧 ${'🐞'.repeat(n - got)}${'✨'.repeat(got)}`); paint();
  const l = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = Math.sin(a) * 4, z = -2 + Math.cos(a) * 7; return { m: S.mesh(gs[i % gs.length], 0, 0, 0), b: null as THREE.Mesh | null, x, z, a: rand(0, TAU), v: 3.2, hop: rand(0, 3), t: 0, p: V(), turn: 0, from: V() }; });
  const P = S.pair; let sayT = 0, heard = -9; const goal: number[] = []; P?.on('bugs', (q: number[]) => { heard = S.t; goal.length = 0; goal.push(...q); });
  const stop = S.every((dt) => { const mate = P?.here ? figure(S) : null, lead = !P || P.lead, led = !lead && !!P?.here && S.t - heard < 1; sayT -= dt; if (mate && lead && sayT < 0) { sayT = 0.12; P!.tell('bugs', l.flatMap((b) => [Math.round(b.x * 20), Math.round(b.z * 20)])); }
    const kx = kid.position.x - MOUTH.x, kz = kid.position.z - MOUTH.z; for (const [i, b] of l.entries()) {
    if (b.b) { b.t += dt; const u = Math.min(1, b.t / 3.2), q = hopTo(b.from, M.at(b.from.x > MOUTH.x ? 5 : -5, 9, 70), 5, u); b.b.position.copy(q); b.m.position.set(q.x, q.y - 0.55, q.z); b.m.rotation.set(b.t * 3, b.t * 2, 0); b.b.scale.setScalar(Math.min(1, b.t * 5)); if (u >= 1) b.b.visible = b.m.visible = false; continue; }
    if (led) { const x = goal[i * 2] / 20 - b.x, z = goal[i * 2 + 1] / 20 - b.z, d = Math.hypot(x, z); if (d > 0.05) b.a += Math.atan2(Math.sin(Math.atan2(x, z) - b.a), Math.cos(Math.atan2(x, z) - b.a)) * Math.min(1, dt * 8); b.x += x * Math.min(1, dt * 9); b.z += z * Math.min(1, dt * 9); b.hop += dt * 7; b.p.copy(M.at(b.x, tongue(b.x, b.z), b.z)); b.m.position.set(b.p.x, b.p.y + Math.abs(Math.sin(b.hop)) * 0.35, b.p.z); b.m.rotation.set(0, b.a, Math.sin(b.hop * 2) * 0.12); continue; }
    let dx = b.x - kx, dz = b.z - kz, d = Math.hypot(dx, dz); if (mate) { const x = b.x - mate.pos.x + MOUTH.x, z = b.z - mate.pos.z + MOUTH.z, e = Math.hypot(x, z); if (e < d) { dx = x; dz = z; d = e; } } const near = d < 4.6; b.turn -= dt; if (near && b.turn < 0.4) { const w = Math.atan2(dx, dz); b.a += Math.atan2(Math.sin(w - b.a), Math.cos(w - b.a)) * Math.min(1, dt * 5); } else if (b.turn < 0) { b.a += rand(-1.6, 1.6); b.turn = rand(0.7, 1.8); }
    const v = near ? 4.3 : 2.4, nx = b.x + Math.sin(b.a) * v * dt, nz = b.z + Math.cos(b.a) * v * dt, k = Math.max(0, nz - TURN) / (DEEP - 1.8), w = (W - 2.4) * Math.sqrt(Math.max(0, 1 - k * k)); if (Math.abs(nx) > w || nz < -13 || nz > TURN + DEEP - 3) { b.a = Math.atan2(-b.x + rand(-3, 3), -2 - b.z + rand(-3, 3)); b.turn = 1.1; } else { b.x = nx; b.z = nz; }
    b.hop += dt * v * 2.3; b.p.copy(M.at(b.x, tongue(b.x, b.z), b.z)); b.m.position.set(b.p.x, b.p.y + Math.abs(Math.sin(b.hop)) * 0.35, b.p.z); b.m.rotation.set(0, b.a, Math.sin(b.hop * 2) * 0.12); } });
  let shake = S.t + 5; const jump = S.every(() => { if (S.t > shake) { shake = S.t + rand(6, 9); M.shake(); } });
  await S.visit(l.map((b) => ({ p: b.p, reach: 1.35, arrow: 0, on: () => { b.b = S.mesh(bg, 0, 0, 0); b.from.copy(b.p).setY(b.p.y + 0.9); S.sparkle(b.from.clone(), 30, [0xffffff, 0xd8f4ff, 0x9fe8ff], 4); void say(pick(['Eek! Soap!', 'No! I hate mint!', 'Wheee! Bubble!', 'So clean! So clean!']), { pitch: 2, rate: 1.2 }); } })), (k) => { got = k; paint(); });
  S.show(null); jump(); void S.wait(3.4).then(stop, () => {}); void int; void shuffle;
}
