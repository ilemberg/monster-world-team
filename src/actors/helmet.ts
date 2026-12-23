// The helmet goes on by itself when the child gets on something with a handlebar and comes off
// again with it (ilya, 2026-12-23). It fits everybody: a hat waits under it, tall hair goes flat, what hangs
// down stays, and of a costume's hood only the cloth stays, without its horns and spikes. A robot suit or a
// space suit is a helmet already.
import * as THREE from 'three';
import { Kit } from '../world/kit';

/** what is on top of a dressed child's head (look.ts fills it in) */
export interface Top { hat?: THREE.Object3D; /** the hair in full */ hair?: THREE.Object3D | null; /** the same hair as it lies under a hat */ low?: () => THREE.Object3D | null; hood?: THREE.Object3D; /** the head is closed in already */ closed?: boolean }
interface Head { head: THREE.Object3D; tufts: THREE.Object3D; top?: Top; lid?: { all: THREE.Object3D[]; hid: THREE.Object3D[] } | null }

const P = Math.PI, made = new Map<number, THREE.BufferGeometry>(); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: THREE.DoubleSide });
function shape(color: number) {
  let g = made.get(color); if (g) return g; const k = new Kit(), D = 0x2b2440, Y = 0xffe14d, tilt = -0.3, up = 0.075;
  const at = (a: number, b: number, r: number): [number, number, number] => { const y = Math.cos(a) * r, h = Math.sin(a) * r, x = Math.sin(b) * h, z = Math.cos(b) * h, c = Math.cos(tilt), s = Math.sin(tilt); return [x, y * c - z * s + up, y * s + z * c]; }; // `a` from the top, `b` round (0 = front)
  k.add(new THREE.SphereGeometry(0.59, 30, 14, 0, P * 2, 0, P * 0.5), color, 0, up, 0, { rx: tilt }).add(new THREE.SphereGeometry(0.565, 24, 10, 0, P * 2, 0, P * 0.5), D, 0, up, 0, { rx: tilt }).add(new THREE.TorusGeometry(0.58, 0.035, 8, 40), D, 0, up, 0, { rx: P / 2 + tilt });
  // a stripe over the top, holes for the wind, a peak, two small horns
  for (let i = 0; i < 13; i++) { const [x, y, z] = at(P * 0.46 - i * (P * 0.92 / 12), 0, 0.592); k.box(0.12, 0.03, 0.17, 0xffffff, x, y, z, { rx: P * 0.46 - i * (P * 0.92 / 12) + tilt + 0 }); }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[0.62, 0.62], [0.62, 1.7], [0.7, 2.5], [1.05, 1.15]]) { const [x, y, z] = at(a, s * b, 0.585); k.ball(0.075, D, x, y, z, { sx: 0.75, sy: 0.55, sz: 1.5 }); }
    const [x, y, z] = at(0.72, s * 1.05, 0.62); k.cone(0.085, 0.24, Y, x, y + 0.07, z, { rz: -s * 0.62, rx: 0.1 });
    k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), D, s * 0.445, -0.16, 0.05, { rz: s * -0.12, rx: 0.12 });
  }
  k.ball(0.3, color, 0, up + 0.17, 0.53, { sx: 1.15, sy: 0.14, sz: 0.62, rx: 0.2 }).add(new THREE.TorusGeometry(0.3, 0.018, 6, 20, P), D, 0, -0.36, 0.08, { rz: P, rx: -0.12, sy: 0.5, sx: 1.42 });
  g = k.geo(); made.set(color, g); return g;
}
/** Put the helmet on (a colour) or take it off (null). */
export function helmet(kid: Head, color: number | null) {
  if (kid.lid) { for (const o of kid.lid.all) o.parent?.remove(o); for (const o of kid.lid.hid) o.visible = true; kid.lid = null; }
  const T = kid.top; if (color == null || !T || T.closed) return;
  const all: THREE.Object3D[] = [], hid: THREE.Object3D[] = [], hide = (o?: THREE.Object3D | null) => { if (o?.visible) { o.visible = false; hid.push(o); } };
  hide(T.hat); hide(kid.tufts); if (T.low) { hide(T.hair); const l = T.low(); if (l) { kid.head.add(l); all.push(l); } } if (T.hood) T.hood.children.slice(2).forEach(hide);
  const m = new THREE.Mesh(shape(color), mat); m.castShadow = true; kid.head.add(m); all.push(m); kid.lid = { all, hid };
}
