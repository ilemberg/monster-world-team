// The way of the king's cart through the caves. The roof reads it too, so that it stays clear of the
// child's head all the way round.
import * as THREE from 'three';
import { Layout } from '../park/track';

export function layout() {
  const l = new Layout();
  l.mark('home').go([68, -2.2, -27.4], [62, -2.2, -27.8]).mark('lift').go([55, -0.4, -32], [48.6, 2.8, -41], [43, 4.2, -47.6], [35, 5.2, -50.2], [26, 8, -49.5]).mark('up').go([13, 13, -41], [-5, 15.5, -39]).mark('top').go([-20, 11.5, -49], [-23, 5, -66], [-12, 2.2, -83], [6, 3.6, -86.5], [20, 7.5, -77], [23.5, 9, -62], [14, 8.4, -47], [-3, 7.2, -43])
    .go([-18, 5.6, -49.5], [-29, 4.4, -53.8], [-40, 4.8, -50.4]).mark('push').go([-49, 6, -46.6], [-57, 8.6, -44.5], [-65, 10.4, -40], [-68, 9.8, -36]).mark('push1').go([-64, 7, -28.6], [-55, 4.6, -30], [-50.5, 3.6, -38], [-54, 4, -48], [-62, 4.6, -57], [-67, 4.4, -66], [-66.5, 3.6, -78], [-61, 2.2, -89], [-56, 0.6, -98])
    .go([-60, -1.6, -106], [-64, -3.5, -115], [-59, -4.0, -125], [-49, -3.9, -128.4], [-39, -2.6, -124.5], [-29, 0.4, -122.6]).mark('pull').go([-18, 2.6, -129.2], [-8, 5, -125], [4, 7.4, -119.5], [16, 6.4, -122.4], [24, 4.4, -128.6]).mark('pull1').go([33, 3, -126.4], [42, 2.2, -120], [51, 3.6, -124], [62, 5.2, -127], [74, 4.6, -121], [79.5, 3, -110], [75.4, 1.6, -99], [69.8, 1.4, -89])
    .go([70.6, 1.8, -78], [71.6, 1.6, -67], [73.4, 0.8, -58]).mark('brake').go([79.4, -0.6, -51.5], [82, -1.6, -43], [79.4, -2.2, -34], [74, -2.2, -28.6]);
  return l;
}

/** a point every two metres or so: x, y, z */
const P = (() => { const l = layout(), n = l.pts.length * 6, c = new THREE.CatmullRomCurve3(l.pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal'), o = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) c.getPoint(i / n, v).toArray(o, i * 3); return o; })();
export const RAIL = P;
/** how high the roof has to hang here because of the rails near by */
export function railTop(x: number, z: number) { let h = -99; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - x, dz = P[i + 2] - z, d = dx * dx + dz * dz; if (d > 100) continue; h = Math.max(h, P[i + 1] + 6.4 - Math.max(0, Math.sqrt(d) - 3.5) * 1.3); } return h; }
/** how far away the nearest rail is, seen from above */
export function railDist(x: number, z: number) { let b = 1e9; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - x, dz = P[i + 2] - z, d = dx * dx + dz * dz; if (d < b) b = d; } return Math.sqrt(b); }
