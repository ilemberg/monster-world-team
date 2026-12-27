// Who swims in Bibi's adventure: six creatures to ride, Bibi the baby whale, her Mama and Clonk the itchy crab. Each
// one is a few painted shapes in one material; what moves is a part of its own. They look along +z.
import * as THREE from 'three';
import { INK, L, part as part0, PI, Skin, TAU, WHITE } from '../zoo/rig';
import { shine } from '../park/ride';
import type { VoiceStyle } from '../../audio/voice';

/** the zoo's paint for whoever swims: no snow stays on them and rain does not make them wetter */
export const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); skin.userData.water = true; shine({ material: skin } as unknown as THREE.Object3D, 0.38);
export const part = (p: THREE.Object3D, k: Skin | null, x = 0, y = 0, z = 0, m: THREE.Material = skin) => part0(p, k, x, y, z, m);
const PINK = 0xff9ab8, CREAM = 0xfff0d0, GOLD = 0xffc93a, wave = Math.sin;
export interface Mount { g: THREE.Group; /** where the child sits: up and forward from the middle */ seat: [number, number]; /** `v` = how fast, 1 is normal; `turn` = to which side */ move(t: number, v: number, turn: number): void }
export interface Kind { name: string; icon: string; what: string; voice: VoiceStyle; hello: string; make(): Mount }
const both = (f: (s: number) => void) => { f(-1); f(1); };
/** two sleepy, friendly lids over eyes are left out: these creatures swim too fast to blink */
const saddle = (k: Skin, y: number, z: number, c: number) => k.s(1, c, 0, y - 0.09, z, { sx: 0.5, sy: 0.14, sz: 0.55 }, 18).add(new THREE.TorusGeometry(0.44, 0.07, 8, 20), GOLD, 0, y - 0.04, z, { rx: L, sy: 1.15 });

function manta(): Mount {
  const g = new THREE.Group(), B = 0x3f7dff, D = 0x2a57c9, k = new Skin(); k.s(1, B, 0, 0, 0, { sx: 1.05, sy: 0.42, sz: 1.6 }, 30).s(1, CREAM, 0, -0.1, 0.05, { sx: 0.95, sy: 0.36, sz: 1.45 }, 26); saddle(k, 0.44, -0.1, 0xff5a7a);
  both((s) => { k.s(0.25, B, s * 0.62, 0.2, 1.2, {}, 16).s(1, D, s * 0.52, -0.02, 1.85, { sx: 0.13, sy: 0.17, sz: 0.5, ry: s * -0.25 }, 14).s(0.13, PINK, s * 0.6, -0.02, 1.38, { sy: 0.7 }, 12); for (let i = 0; i < 3; i++) k.s(0.09, 0x9fd0ff, s * (0.42 + i * 0.12), 0.37 - i * 0.05, 0.85 - i * 0.6, { sy: 0.4 }, 10); }); k.eyes(0.68, 0.26, 1.3, 0.24, 0.3).smile(0, 0.0, 1.56, 0.26, { rx: -0.1 }); part(g, k);
  const wing = [-1, 1].map((s) => { const w = new Skin().s(1, B, s * 0.75, 0, 0.1, { sx: 1.0, sy: 0.16, sz: 1.15 }, 24).s(1, 0x9fd0ff, s * 0.7, 0.13, 0.15, { sx: 0.5, sy: 0.05, sz: 0.55 }, 16), i = part(g, w, s * 0.7, 0, 0), t = new Skin().s(1, B, s * 0.55, 0, -0.1, { sx: 0.95, sy: 0.12, sz: 0.68, ry: s * 0.25 }, 22).s(1, D, s * 1.2, 0.01, -0.25, { sx: 0.4, sy: 0.09, sz: 0.3, ry: s * 0.4 }, 14); return { s, i, o: part(i, t, s * 1.35, 0, 0) }; });
  const tail = part(g, new Skin().cyl(0.03, 0.11, 2.0, D, 0, 0, -1.0, { rx: L }, 10).s(0.14, GOLD, 0, 0, -2.05, {}, 12), 0, 0, -1.4);
  return { g, seat: [0.46, -0.1], move(t, v, turn) { const w = wave(t * (2.4 + v * 1.6)); for (const q of wing) { q.i.rotation.z = q.s * (w * 0.42 + 0.06); q.o.rotation.z = q.s * wave(t * (2.4 + v * 1.6) - 0.8) * 0.5; } tail.rotation.y = wave(t * 2.6) * 0.25 - turn * 0.5; tail.rotation.x = wave(t * 2) * 0.12; } };
}
function seahorse(): Mount {
  const g = new THREE.Group(), O = 0xff9a3c, D = 0xe86f2a, k = new Skin(); k.s(1, O, 0, 0.05, 0.1, { sx: 0.66, sy: 0.95, sz: 0.82 }, 28).s(1, 0xffe0a0, 0, -0.02, 0.36, { sx: 0.5, sy: 0.8, sz: 0.65 }, 22); for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.64 - Math.abs(i - 1.5) * 0.1, 0.05, 7, 22), D, 0, -0.55 + i * 0.36, 0.1, { rx: L }); saddle(k, 0.6, -0.55, 0x4fb8ff); k.s(1, O, 0, 0.25, -0.5, { sx: 0.5, sy: 0.36, sz: 0.6 }, 20); part(g, k);
  const h = new Skin().tube([[0, -0.75, -0.25], [0, -0.2, 0.0], [0, 0.25, 0.05]], 0.44, 0.36, O, 14, 14).s(0.5, O, 0, 0.42, 0.18, { sz: 1.1 }, 24).cyl(0.15, 0.2, 0.75, O, 0, 0.28, 0.85, { rx: L }, 16).s(0.21, D, 0, 0.28, 1.22, { sz: 0.6 }, 16).s(0.08, INK, 0, 0.3, 1.33, { sz: 0.5 }, 10).eyes(0.36, 0.55, 0.42, 0.22, 0.5); for (let i = 0; i < 5; i++) h.cone(0.12, 0.42 - i * 0.03, i % 2 ? 0xff5a8a : GOLD, 0, 0.98 - i * 0.24, -0.1 - Math.min(i, 2) * 0.13, { rx: -0.35 - i * 0.28, sx: 0.5 }, 10); both((s) => h.s(0.11, PINK, s * 0.4, 0.3, 0.42, { sx: 0.5 }, 12)); const head = part(g, h, 0, 1.25, 0.55);
  const tail: THREE.Group[] = []; let p: THREE.Object3D = g; for (let i = 0; i < 6; i++) { const r = 0.42 - i * 0.055, q = part(p, new Skin().s(r, i % 2 ? O : D, 0, -0.16, 0, { sy: 1.05 }, 18), 0, i ? -0.34 : -0.8, i ? 0 : 0.05); tail.push(q); p = q; }
  const fins = [-1, 1].map((s) => { const f = new Skin(); for (let i = 0; i < 4; i++) f.cone(0.13, 0.85 - Math.abs(i - 1.5) * 0.12, i % 2 ? 0xffd27a : 0xff7ab0, s * Math.cos(-0.6 + i * 0.4) * 0.42, Math.sin(-0.6 + i * 0.4) * 0.42, -0.05, { rz: s * (-L + (-0.6 + i * 0.4)), sz: 0.25 }, 8); return part(g, f, s * 0.6, 0.2, -0.15); }), back = part(g, new Skin().s(1, 0xff7ab0, 0, 0, -0.3, { sx: 0.06, sy: 0.5, sz: 0.42 }, 16), 0, -0.25, -0.62);
  return { g, seat: [0.62, -0.5], move(t, v, turn) { const f = t * (9 + v * 5); fins.forEach((q, i) => { q.rotation.y = (i ? 1 : -1) * (0.35 + wave(f) * 0.4); }); back.rotation.y = wave(f * 1.1) * 0.5; tail.forEach((q, i) => { q.rotation.x = 0.36 + i * 0.13 + wave(t * 3 - i * 0.6) * 0.1; }); head.rotation.set(wave(t * 3.2) * 0.09, -turn * 0.35, 0); } };
}
function turtle(): Mount {
  const g = new THREE.Group(), G = 0x7ad06a, D = 0x4ea84e, k = new Skin(); k.s(1, 0x2f9a86, 0, 0, 0, { sx: 1.18, sy: 0.62, sz: 1.4 }, 30).s(1, CREAM, 0, -0.16, 0, { sx: 1.08, sy: 0.46, sz: 1.3 }, 26).add(new THREE.TorusGeometry(1.14, 0.12, 9, 34), 0x1f7466, 0, -0.06, 0, { rx: L, sy: 1.18 }).patches([0, 0, 0], [1.18, 0.62, 1.4], 26, 0.23, 0xffd24d, (_x, y) => y > 0.15); saddle(k, 0.66, 0, 0xff5a7a); both((s) => k.cyl(0.12, 0.17, 0.5, 0xc9ced8, s * 0.42, 0.18, -1.35, { rx: L }, 14).cyl(0.13, 0.13, 0.06, 0xff5a3c, s * 0.42, 0.18, -1.62, { rx: L }, 14)); part(g, k);
  const h = new Skin().tube([[0, -0.1, -0.5], [0, 0.05, 0]], 0.3, 0.32, G, 8, 14).s(0.5, G, 0, 0.18, 0.3, { sz: 1.12 }, 26).s(0.3, G, 0, 0.02, 0.66, { sx: 1.1, sy: 0.75 }, 20).eyes(0.27, 0.4, 0.52, 0.22, 0.25).smile(0, 0.0, 0.93, 0.18); both((s) => h.s(0.09, PINK, s * 0.4, 0.1, 0.62, { sx: 0.5 }, 12)); h.add(new THREE.TorusGeometry(0.47, 0.07, 8, 24), 0xff5a3c, 0, 0.42, 0.18, { rx: L - 0.3 }); const head = part(g, h, 0, 0.12, 1.55);
  const fins = ([[-1.0, 0.85, -0.5, 1], [1.0, 0.85, 0.5, 1], [-0.85, -1.05, -2.3, 0.6], [0.85, -1.05, 2.3, 0.6]] as const).map(([x, z, ry, n]) => { const o = part(g, new Skin().s(1, G, 0, 0, 0.75, { sx: 0.36, sy: 0.1, sz: 0.92 }, 20).s(1, D, 0.02, 0.06, 0.85, { sx: 0.2, sy: 0.07, sz: 0.62 }, 14), x, -0.12, z); o.rotation.order = 'YXZ'; o.rotation.y = ry * 2.2; o.scale.setScalar(n); return { o, ry: Math.sign(x) * (n < 1 ? 2.4 : 1.35), s: Math.sign(x), n }; });
  return { g, seat: [0.68, 0], move(t, v, turn) { const f = t * (2.6 + v * 1.7); for (const q of fins) { q.o.rotation.y = q.ry + q.s * wave(f + (q.n < 1 ? 1 : 0)) * 0.35; q.o.rotation.x = -wave(f + 1.2) * 0.45 * q.n; } head.rotation.set(wave(f) * 0.06, -turn * 0.4, 0); } };
}
/** a round whale: Bibi, her Mama and (with a horn) the narwhal */
function whaleBody(c: number, d: number, belly: number, seg = 28) {
  const k = new Skin(); k.s(1, c, 0, 0, 0.1, { sx: 0.95, sy: 0.86, sz: 1.5 }, seg).s(1, belly, 0, -0.17, 0.2, { sx: 0.88, sy: 0.74, sz: 1.42 }, seg).s(1, c, 0, 0.02, -1.15, { sx: 0.55, sy: 0.5, sz: 1.0 }, seg).s(0.11, d, 0, 0.84, 0.2, { sy: 0.35 }, 14); for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.72, 0.022, 5, 22, 1.5), 0xdcc8b8, 0, -0.2 - Math.abs(i - 2) * 0.0, 0.25 + 0, { rx: L, rz: -0.75 - L, sx: 0.55 + i * 0.16, sy: 1.72 }); return k;
}
function whaleParts(g: THREE.Group, c: number, d: number, seg = 18) {
  const tail = part(g, new Skin().s(1, c, 0, 0, -0.3, { sx: 0.3, sy: 0.26, sz: 0.55 }, seg), 0, 0.04, -1.9), fl = new Skin(); both((s) => fl.s(1, d, s * 0.46, 0, -0.2, { sx: 0.56, sy: 0.09, sz: 0.3, ry: s * 0.45 }, seg)); const fluke = part(tail, fl, 0, 0, -0.72);
  const fin = [-1, 1].map((s) => part(g, new Skin().s(1, d, s * 0.42, 0, -0.12, { sx: 0.55, sy: 0.09, sz: 0.27, ry: s * 0.4 }, seg), s * 0.82, -0.32, 0.45)); return { tail, fluke, fin };
}
const swim = (q: ReturnType<typeof whaleParts>, t: number, v: number, turn: number) => { const f = t * (3 + v * 2.2); q.tail.rotation.x = wave(f) * 0.32; q.tail.rotation.y = -turn * 0.3; q.fluke.rotation.x = wave(f - 0.9) * 0.45; q.fin.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (wave(f * 0.6) * 0.3 - 0.25); }); };
function narwhal(): Mount {
  const g = new THREE.Group(), k = whaleBody(0x8fa8d8, 0x5f78b0, WHITE); k.eyes(0.6, 0.18, 1.22, 0.2, 0.55).smile(0, -0.12, 1.6, 0.2).patches([0, 0, 0.1], [0.95, 0.86, 1.5], 40, 0.09, 0x5f78b0, (_x, y, z) => y > 0.25 && z < 0.4, 8); for (let i = 0; i < 9; i++) k.cyl(0.125 - i * 0.0125, 0.14 - i * 0.0125, 0.21, i % 2 ? 0xffe9b0 : GOLD, 0, 0.36 + i * 0.045, 1.6 + i * 0.2, { rx: L - 0.22 }, 12); both((s) => k.s(0.12, PINK, s * 0.66, -0.06, 1.2, { sx: 0.5 }, 12)); saddle(k, 0.9, -0.05, 0x9b5cff); part(g, k); const q = whaleParts(g, 0x8fa8d8, 0x5f78b0); return { g, seat: [0.92, -0.05], move: (t, v, turn) => swim(q, t, v, turn) };
}
function dragon(): Mount {
  const g = new THREE.Group(), G = 0x27c4b0, D = 0x169184, k = new Skin(); k.s(1, G, 0, 0, 0, { sx: 0.74, sy: 0.7, sz: 1.2 }, 28).s(1, 0xd8f7a8, 0, -0.14, 0.08, { sx: 0.66, sy: 0.6, sz: 1.12 }, 24); saddle(k, 0.73, -0.1, 0xff8a3c); part(g, k);
  const h = new Skin().tube([[0, -0.3, -0.75], [0, 0.25, -0.35], [0, 0.55, 0.05]], 0.46, 0.34, G, 14, 14).s(0.52, G, 0, 0.72, 0.22, { sz: 1.05 }, 26).s(0.36, 0x7fe0c8, 0, 0.56, 0.68, { sx: 1.1, sy: 0.72, sz: 1.05 }, 22).eyes(0.29, 0.95, 0.5, 0.24, 0.25).smile(0, 0.52, 1.03, 0.19); both((s) => { h.s(0.05, INK, s * 0.13, 0.7, 1.02, {}, 8).cone(0.09, 0.42, GOLD, s * 0.22, 1.3, 0.02, { rx: -0.5, rz: s * -0.25 }, 10); for (let i = 0; i < 3; i++) h.cone(0.13, 0.62, i % 2 ? 0xff7ab0 : 0xff9a3c, s * 0.66, 0.6 + i * 0.22, -0.05, { rz: s * (-1.75 + i * 0.4), sz: 0.25 }, 8); }); const head = part(g, h, 0, 0.35, 1.25);
  const seg: THREE.Group[] = []; let p: THREE.Object3D = g; for (let i = 0; i < 6; i++) { const r = 0.52 - i * 0.075, q = part(p, new Skin().s(r, G, 0, 0, -0.22, { sz: 1.25 }, 18).s(r * 0.85, 0xd8f7a8, 0, -r * 0.24, -0.22, { sz: 1.2 }, 14).cone(0.15, 0.42 - i * 0.03, i % 2 ? 0xff9a3c : 0xff7ab0, 0, r + 0.1, -0.22, { rx: -0.5, sx: 0.35 }, 8), 0, 0, i ? -0.48 : -0.95); seg.push(q); p = q; } part(p, new Skin().s(1, 0xff7ab0, 0, 0, -0.35, { sx: 0.08, sy: 0.42, sz: 0.42 }, 16).s(1, 0xff9a3c, 0, 0, -0.2, { sx: 0.1, sy: 0.24, sz: 0.3 }, 12), 0, 0, -0.42);
  const paw = [-1, 1].map((s) => part(g, new Skin().s(1, D, s * 0.3, -0.12, -0.12, { sx: 0.4, sy: 0.1, sz: 0.24, ry: s * 0.4 }, 16), s * 0.6, -0.25, 0.5));
  return { g, seat: [0.75, -0.1], move(t, v, turn) { const f = t * (3 + v * 2.4); seg.forEach((q, i) => { q.rotation.y = wave(f - i * 0.75) * 0.3 - turn * 0.12; }); head.rotation.set(wave(f * 0.5) * 0.05, wave(f + 0.8) * -0.1 - turn * 0.35, 0); paw.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * wave(f * 0.8) * 0.4; }); } };
}
function axolotl(): Mount {
  const g = new THREE.Group(), P2 = 0xff9ec4, D = 0xf06a9c, k = new Skin(); k.s(1, P2, 0, 0, -0.05, { sx: 0.72, sy: 0.6, sz: 1.3 }, 28).s(1, 0xffe3ee, 0, -0.14, 0, { sx: 0.63, sy: 0.5, sz: 1.2 }, 22).patches([0, 0, -0.05], [0.72, 0.6, 1.3], 34, 0.1, D, (_x, y) => y > 0.4, 10); saddle(k, 0.64, -0.15, 0x57d06a); part(g, k);
  const h = new Skin().s(1, P2, 0, 0, 0.3, { sx: 0.92, sy: 0.6, sz: 0.74 }, 30).eyes(0.6, 0.24, 0.72, 0.18, 0.4, 0.72).smile(0, -0.02, 1.0, 0.34); both((s) => h.s(0.13, D, s * 0.66, -0.06, 0.82, { sy: 0.7, sz: 0.5 }, 12)); const head = part(g, h, 0, 0.08, 1.1);
  const frill: { o: THREE.Group; s: number; i: number }[] = []; both((s) => { for (let i = 0; i < 3; i++) { const f = new Skin().cyl(0.05, 0.1, 0.8, D, 0, 0.4, 0, {}, 8).s(0.09, D, 0, 0.82, 0, {}, 10); for (let j = 0; j < 5; j++) both((e) => f.cone(0.055, 0.28, 0xff4f8a, e * 0.13, 0.25 + j * 0.13, 0, { rz: e * -1.0 }, 6)); const o = part(head, f, s * 0.72, 0.16 - i * 0.12, 0.02); o.rotation.z = -s * (0.55 + i * 0.5); frill.push({ o, s, i }); } });
  const tail = part(g, new Skin().s(1, P2, 0, 0, -0.55, { sx: 0.26, sy: 0.34, sz: 0.85 }, 20).s(1, D, 0, 0.14, -0.75, { sx: 0.05, sy: 0.52, sz: 0.95 }, 18), 0, 0, -1.05), tip = part(tail, new Skin().s(1, P2, 0, 0, -0.35, { sx: 0.13, sy: 0.2, sz: 0.55 }, 14).s(1, D, 0, 0.08, -0.4, { sx: 0.04, sy: 0.38, sz: 0.55 }, 14), 0, 0, -1.2);
  const leg = ([[-1, 0.6], [1, 0.6], [-1, -0.8], [1, -0.8]] as const).map(([s, z]) => ({ s, z, o: part(g, new Skin().s(1, P2, s * 0.24, -0.1, 0, { sx: 0.34, sy: 0.12, sz: 0.15 }, 14).s(0.12, D, s * 0.52, -0.14, 0.03, { sy: 0.6 }, 10), s * 0.55, -0.28, z) }));
  return { g, seat: [0.66, -0.15], move(t, v, turn) { const f = t * (3.4 + v * 2.6); tail.rotation.y = wave(f) * 0.42 - turn * 0.3; tip.rotation.y = wave(f - 1) * 0.5; head.rotation.set(0, -wave(f + 0.5) * 0.1 - turn * 0.35, 0); for (const q of frill) q.o.rotation.z = -q.s * (0.55 + q.i * 0.5 + wave(t * 4 + q.i) * 0.12 + v * 0.15); for (const q of leg) q.o.rotation.y = q.s * wave(f + q.z * 2) * 0.6; } };
}
/** the six to choose from */
export const KINDS: Kind[] = [
  { name: 'Flappy', icon: '🌊', what: 'the manta ray', voice: { who: 'sporty' }, hello: 'I flap, flap, flap!', make: manta },
  { name: 'Gallop', icon: '🟠', what: 'the seahorse', voice: { who: 'fairy' }, hello: 'Neigh! I am a horse of the sea!', make: seahorse },
  { name: 'Turbo', icon: '🐢', what: 'the turtle', voice: { who: 'oldman' }, hello: 'Slow? Me? Look at my rockets!', make: turtle },
  { name: 'Sir Poke', icon: '🦄', what: 'the narwhal', voice: { who: 'captain' }, hello: 'My horn is ready for adventure!', make: narwhal },
  { name: 'Ziggy', icon: '🐉', what: 'the sea dragon', voice: { pitch: 0.8, rate: 1.05 }, hello: 'Grrr! Just kidding. Hop on!', make: dragon },
  { name: 'Lotti', icon: '🌸', what: 'the axolotl', voice: { pitch: 1.5, rate: 1.1 }, hello: 'Wiggle, wiggle! Choose me!', make: axolotl },
];

export interface Whale { g: THREE.Group; move(t: number, v: number, turn: number): void }
export const BIBI: VoiceStyle = { pitch: 1.7, rate: 1.05 }, MAMA: VoiceStyle = { who: 'queen' }, CLONK: VoiceStyle = { who: 'grumbo' };
export function bibi(): Whale { const g = new THREE.Group(), k = whaleBody(0x6fc3ff, 0x3f8fe0, 0xfff4e0); k.eyes(0.56, 0.1, 1.3, 0.25, 0.4, 0.66).smile(0, -0.2, 1.58, 0.2).add(new THREE.ConeGeometry(0.17, 0.32, 10), 0xff6f91, 0.36, 0.86, 0.72, { rz: 1.2 }).add(new THREE.ConeGeometry(0.17, 0.32, 10), 0xff6f91, 0.04, 0.96, 0.72, { rz: -1.45 }).s(0.09, 0xff4f7a, 0.2, 0.93, 0.74, {}, 10); both((s) => k.s(0.15, PINK, s * 0.72, -0.14, 1.1, { sx: 0.5 }, 12)); part(g, k); const q = whaleParts(g, 0x6fc3ff, 0x3f8fe0); return { g, move: (t, v, turn) => swim(q, t, v, turn) }; }
/** Mama is 40 m long; her back is flat enough to ride on */
export const MAMA_BACK = 9.1;
export function mama(): Whale {
  const g = new THREE.Group(), i = new THREE.Group(); g.add(i); i.scale.setScalar(10.5); const k = whaleBody(0x3f86c8, 0x2a5f9a, 0xf2ead8, 64); k.eyes(0.62, 0.06, 1.3, 0.13, 0.7, 0.62).smile(0, -0.24, 1.5, 0.34, {}, INK, 0.014); both((s) => k.s(0.13, PINK, s * 0.78, -0.12, 1.06, { sx: 0.4 }, 18)); for (let n = 0; n < 26; n++) { const a = n * 2.4, d = 0.12 + (n % 7) * 0.06; k.s(0.03 + (n % 3) * 0.012, n % 2 ? 0x8fd0ff : 0xd8f0ff, Math.cos(a) * d * 1.1, 0.835 - d * d * 0.5, -0.1 + Math.sin(a) * d * 1.9, { sy: 0.2 }, 10); }
  k.add(new THREE.TorusGeometry(0.15, 0.035, 8, 26), 0x2a5f9a, 0, 0.85, 0.2, { rx: L }); part(i, k); const q = whaleParts(i, 0x3f86c8, 0x2a5f9a, 32); return { g, move: (t, v, turn) => swim(q, t * 0.3, v, turn) };
}

export interface Crab { g: THREE.Group; /** `itch` 1 = scratches like mad, 0 = happy; `throwing` 0..1 = the right claw comes up; `laugh` 0..1 */ move(t: number, itch: number, throwing: number, laugh: number): void }
/** Clonk: 13 m wide, looks along +z, his middle is the middle of the shell */
export function crab(): Crab {
  const g = new THREE.Group(), R = 0xf0523c, D = 0xc23626, k = new Skin(); k.s(1, R, 0, 0, 0, { sx: 6.6, sy: 3.6, sz: 4.0 }, 48).s(1, 0xffd9b0, 0, -1.0, 0.5, { sx: 5.7, sy: 2.6, sz: 3.7 }, 40); for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; k.cone(0.5, 1.3, 0xffb35c, Math.cos(a) * 6.2, Math.sin(a) * 3.2 + 0.2, -0.8, { rz: a - L }, 10); } both((s) => k.s(0.7, PINK, s * 3.3, -0.4, 3.3, { sz: 0.4, sy: 0.7 }, 18)); part(g, k);
  const mouth = part(g, new Skin().s(1, 0x7a1c2a, 0, 0, 0, { sx: 1.3, sy: 0.75, sz: 0.4 }, 26).s(0.7, 0xff7a8a, 0, -0.25, 0.18, { sy: 0.45, sz: 0.4 }, 18).box(0.42, 0.34, 0.2, WHITE, -0.26, 0.48, 0.3).box(0.42, 0.34, 0.2, WHITE, 0.26, 0.48, 0.3), 0, -0.9, 3.95);
  const eye = [-1, 1].map((s) => part(g, new Skin().cyl(0.24, 0.34, 2.2, R, 0, 0.9, 0, {}, 14).s(0.92, WHITE, 0, 2.4, 0.1, {}, 26).s(0.5, INK, s * -0.08, 2.4, 0.72, {}, 20).s(0.17, WHITE, 0.2, 2.68, 1.14, {}, 10).box(1.5, 0.26, 0.4, D, 0, 3.32, 0.45, { rz: s * 0.28 }), s * 1.5, 2.9, 1.2));
  const claw = [-1, 1].map((s) => { const a = part(g, new Skin().tube([[0, 0, 0], [s * 1.8, -0.5, 1.2], [s * 2.6, 0.5, 2.4]], 0.62, 0.72, D, 16, 12), s * 5.6, -0.4, 1.0), h = part(a, new Skin().s(1, R, s * 0.3, 1.5, 0.2, { sx: 1.5, sy: 1.9, sz: 0.95 }, 28).s(1, R, s * 0.95, 3.6, 0.2, { sx: 0.62, sy: 1.6, sz: 0.6, rz: s * 0.15 }, 20), s * 2.6, 0.6, 2.4), f = part(h, new Skin().s(1, D, s * -0.2, 1.3, 0, { sx: 0.5, sy: 1.5, sz: 0.52, rz: s * 0.2 }, 20), s * -0.7, 2.2, 0.2); return { s, a, h, f }; });
  const leg = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => { const o = part(g, new Skin().tube([[0, 0, 0], [s * 2.6, 1.0, 0], [s * 4.2, -3.0, 0.2]], 0.5, 0.16, D, 16, 10), s * 4.6, -1.6, -0.4 - i * 1.5); o.rotation.order = 'YXZ'; o.rotation.y = s * (0.15 + i * 0.3); return { o, s, i }; }));
  return { g, move(t, itch, th, laugh) {
    const f = t * (itch > 0.02 ? 9 : 2.4); g.rotation.z = wave(f * 0.5) * 0.03 * itch + wave(t * 11) * 0.03 * laugh; mouth.scale.set(1 - itch * 0.2, 0.55 + itch * 0.35 * Math.abs(wave(t * 6)) + laugh * 0.9 * Math.abs(wave(t * 9)), 1);
    claw.forEach((q) => { const up = q.s > 0 ? th : 0; q.a.rotation.set(-0.2 * itch - up * 1.2, q.s * (0.35 * itch * (0.6 + 0.4 * wave(f + q.s)) - laugh * 0.2), q.s * (0.12 + laugh * 0.5 + wave(t * 8 + q.s) * 0.2 * laugh)); q.h.rotation.set(itch * wave(f + q.s) * 0.4 + up * 0.8, 0, q.s * itch * 0.5); q.f.rotation.z = q.s * (0.15 + Math.abs(wave(t * (itch > 0.02 ? 7 : 2))) * 0.45); });
    eye.forEach((q, i) => { q.rotation.set(wave(t * 1.7 + i) * 0.08 + laugh * wave(t * 9) * 0.1, 0, (i ? -1 : 1) * (0.12 + itch * 0.12 * wave(t * 5 + i))); }); leg.forEach((q) => { q.o.rotation.z = q.s * wave(t * (itch > 0.02 ? 7 : 2) + q.i * 1.4) * (0.06 + itch * 0.1 + laugh * 0.12); });
  } };
}
export { TAU };
