// BIG BOOMER, the giant rocket that carries the little spaceship up: striped, with a big face
// that blinks, talks and looks about, and four baby boosters with faces of their own. His own
// middle is at his feet; the ship stands on his head at TOP. Used at the space base
// (spaceBase.ts) and on the way up (space.ts). Everything that stands still on him is one mesh.
import * as THREE from 'three';
import { Kit } from '../kit';
import { makeFire } from '../../fx/rocket';

/** where the tail of the ship stands, metres above his feet */
export const TOP = 26.4;
const W = 0xe9e3d6, R = 0xff4a5c, B = 0x2f57d8, Y = 0xffc928, D = 0x39405a, G = 0x9aa3b8, INK = 0x1b1b2f;

function nameTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 768; const x = c.getContext('2d')!; x.fillStyle = '#2f57d8'; x.fillRect(0, 0, 128, 768); x.fillStyle = '#ffc928'; x.fillRect(0, 0, 8, 768); x.fillRect(120, 0, 8, 768);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 112px Fredoka, system-ui, sans-serif'; [...'BOOMER'].forEach((l, i) => x.fillText(l, 64, 70 + i * 126));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function boomerModel() {
  const g = new THREE.Group(), q = new Kit();
  // the big body, a red shoulder, the ring the ship stands in
  q.cyl(4, 4, 17.6, W, 0, 11.4, 0, {}, 56).cyl(2.7, 4, 3.4, R, 0, 21.9, 0, {}, 56).cyl(2.5, 2.7, 1.0, Y, 0, 24.1, 0, {}, 40).cyl(2.1, 2.5, 1.9, D, 0, 25.55, 0, {}, 40).cyl(4.02, 4.5, 1.5, D, 0, 1.95, 0, {}, 48);
  q.cyl(4.07, 4.07, 1.3, R, 0, 3.9, 0, {}, 56).cyl(4.1, 4.1, 0.26, Y, 0, 4.7, 0, {}, 56).cyl(4.07, 4.07, 0.8, B, 0, 19.4, 0, {}, 56).cyl(4.1, 4.1, 0.24, Y, 0, 20.0, 0, {}, 56).cyl(3.3, 3.42, 0.3, Y, 0, 22.2, 0, {}, 48);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; q.box(0.92, 0.62, 0.1, (i + j) % 2 ? INK : 0xffffff, Math.sin(a) * 4.03, 5.5 + j * 0.62, Math.cos(a) * 4.03, { ry: a }); }
  for (const y of [7.6, 9.6]) q.cyl(4.025, 4.025, 0.05, G, 0, y, 0, {}, 56); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; q.ball(0.07, G, Math.sin(a) * 4.03, 7.85, Math.cos(a) * 4.03).ball(0.07, G, Math.sin(a) * 4.03, 9.35, Math.cos(a) * 4.03); }
  // round windows on his back and sides, a hatch, ladders
  for (const a of [2.3, 3.14, 3.98]) for (const y of [15.4, 17.4]) q.cyl(0.62, 0.62, 0.2, Y, Math.sin(a) * 4, y, Math.cos(a) * 4, { rx: Math.PI / 2, ry: 0, rz: 0 }, 22);
  // his engines
  for (const [x, z, s] of [[0, 0, 1.25], [2.3, 0, 1], [-2.3, 0, 1], [0, 2.3, 1], [0, -2.3, 1]]) q.cyl(0.55 * s, 1.0 * s, 1.7, D, x, 0.75, z, {}, 24).add(new THREE.TorusGeometry(1.0 * s, 0.09, 8, 26), Y, x, -0.08, z, { rx: Math.PI / 2 }).cyl(0.5 * s, 0.5 * s, 0.5, G, x, 1.7, z, {}, 16);
  const body = q.mesh(g, { roughness: 0.38, metalness: 0.08 }); body.userData.noCollide = true;
  // his name, down both sides
  const nm = new THREE.MeshStandardMaterial({ map: nameTex(), roughness: 0.45 }); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.05, 11.6, 10, 1, true, -0.24 + (s > 0 ? Math.PI / 2 : -Math.PI / 2), 0.48), nm); m.position.y = 12.9; m.castShadow = false; m.userData.noCollide = true; g.add(m); }
  // ---------- the face ----------
  const face = new THREE.Group(); g.add(face); const eyes: { ball: THREE.Object3D; lid: THREE.Object3D; brow: THREE.Object3D }[] = [], add = (k: Kit, at: THREE.Object3D, o = {}) => { const m = k.mesh(at, { roughness: 0.3, ...o }); m.userData.noCollide = true; return m; };
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 1.5, 16.2, 3.55); e.rotation.y = s * 0.4; e.scale.setScalar(1.2); face.add(e); add(new Kit().add(new THREE.SphereGeometry(1.26, 28, 20), INK, 0, 0, -0.1, { sz: 0.34, sy: 1.12 }).add(new THREE.SphereGeometry(1.16, 28, 20), 0xffffff, 0, 0, 0, { sz: 0.42, sy: 1.12 }), e, { roughness: 0.6 });
    const b = new THREE.Group(); e.add(b); add(new Kit().add(new THREE.SphereGeometry(0.7, 24, 16), 0x0f8a5f, 0, 0, 0.34, { sz: 0.3 }).add(new THREE.SphereGeometry(0.46, 20, 14), INK, 0, 0, 0.45, { sz: 0.3 }).ball(0.15, 0xffffff, 0.2, 0.22, 0.56, { sz: 0.4 }), b, { roughness: 0.6 });
    // eyelids: the upper half of a slightly bigger ball that turns down over the eye
    const lid = new THREE.Group(); e.add(lid); const l = add(new Kit().add(new THREE.SphereGeometry(1.22, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xff8a7a), lid, { side: THREE.DoubleSide }); l.scale.set(1, 1.12, 0.5); lid.rotation.x = -1.35;
    const brow = new THREE.Group(); brow.position.set(0, 1.62, 0.32); e.add(brow); add(new Kit().add(new THREE.CapsuleGeometry(0.17, 1.1, 6, 12), INK, 0, 0, 0, { rz: Math.PI / 2 }), brow); eyes.push({ ball: b, lid, brow });
  }
  add(new Kit().ball(0.72, 0xff6f86, -2.65, 13.6, 2.86, { sy: 0.7, sz: 0.3, ry: -0.75 }).ball(0.72, 0xff6f86, 2.65, 13.6, 2.86, { sy: 0.7, sz: 0.3, ry: 0.75 }).ball(0.7, R, 0, 14.7, 4.2, { sz: 0.8 }), face);
  const mouth = new THREE.Group(); mouth.position.set(0, 12.5, 3.86); face.add(mouth); add(new Kit().add(new THREE.SphereGeometry(1.75, 32, 20), INK, 0, 0, -0.04, { sz: 0.2, sy: 0.84 }).add(new THREE.SphereGeometry(1.6, 32, 20), 0x8a1238, 0, 0, 0.03, { sz: 0.2, sy: 0.8 }).add(new THREE.SphereGeometry(0.9, 20, 12), 0xff5f80, 0, -0.62, 0.14, { sz: 0.22, sy: 0.6 }).box(0.62, 0.46, 0.18, 0xffffff, -0.38, 0.84, 0.27).box(0.62, 0.46, 0.18, 0xffffff, 0.38, 0.84, 0.27), mouth);
  // ---------- the four little ones ----------
  const kids = [0, 1, 2, 3].map((i) => {
    const a = Math.PI / 4 + (i * Math.PI) / 2, p = new THREE.Group(); p.position.set(Math.sin(a) * 5.7, 0, Math.cos(a) * 5.7); p.rotation.y = a; p.scale.y = 0.88; g.add(p); const k = new Kit(), C = [Y, 0x3ec7a8, 0xff8a3c, 0xb06cff][i];
    k.cyl(1.55, 1.55, 11, W, 0, 7.2, 0, {}, 32).cone(1.55, 2.9, C, 0, 14.15, 0, {}, 32).ball(0.24, 0xffffff, 0, 15.65, 0).cyl(1.6, 1.6, 0.8, C, 0, 11.7, 0, {}, 32).cyl(1.6, 1.6, 0.8, C, 0, 3.6, 0, {}, 32).cyl(1.6, 1.6, 0.18, INK, 0, 11.15, 0, {}, 32).cyl(1.1, 1.62, 1.2, D, 0, 1.2, 0, {}, 26).cyl(0.9, 1.35, 0.9, D, 0, 0.35, 0, {}, 24).add(new THREE.TorusGeometry(1.34, 0.08, 8, 26), Y, 0, -0.08, 0, { rx: Math.PI / 2 });
    for (const s of [-1, 1]) k.ball(0.46, 0xffffff, s * 0.52, 9.5, 1.38, { sz: 0.5 }).ball(0.24, INK, s * 0.5, 9.5, 1.58, { sz: 0.5 }).ball(0.08, 0xffffff, s * 0.5 + 0.08, 9.62, 1.7).ball(0.24, 0xff9aa8, s * 1.0, 8.75, 1.16, { sz: 0.4, sy: 0.7 });
    k.ball(0.38, 0x6a1230, 0, 8.5, 1.46, { sz: 0.3, sy: 0.75 }).box(0.24, 4.2, 2.3, C, 0, 3.0, 1.9, { rx: -0.32 }).box(0.26, 0.4, 2.2, INK, 0, 1.2, 2.5, { rx: -0.32 }).box(0.7, 0.5, 1.2, G, 0, 11.7, -1.6).box(0.7, 0.5, 1.2, G, 0, 3.6, -1.6);
    const m = k.mesh(p, { roughness: 0.38, metalness: 0.08 }); m.userData.noCollide = true; const f = makeFire(1.25, 11); f.g.rotation.x = -Math.PI / 2; f.g.position.y = -0.1; p.add(f.g); return { g: p, fire: f, home: p.position.clone(), turn: a };
  });
  const main = [makeFire(2.7, 19), ...[[2.3, 0], [-2.3, 0], [0, 2.3], [0, -2.3]].map(() => makeFire(0.95, 9))]; main.forEach((f, i) => { f.g.rotation.x = -Math.PI / 2; const [x, z] = i ? [[2.3, 0], [-2.3, 0], [0, 2.3], [0, -2.3]][i - 1] : [0, 0]; f.g.position.set(x, -0.1, z); g.add(f.g); });
  let lid = 0, open = 0.25, blinkT = 2, gx = 0, gy = 0;
  return {
    g, kids,
    /** how hard he burns: himself, and the little ones (one number each, or one for all) */
    burn(core: number, side: number | number[] = core) { main[0].set(core); for (let i = 1; i < 5; i++) main[i].set(core); kids.forEach((k, i) => k.fire.set(Array.isArray(side) ? side[i] : side)); },
    /** `x`, `y` where he looks (-1..1), `talk` how far the mouth is open (0..1), `mood`: 0 happy, 1 excited, -1 straining, -2 asleep */
    pose(dt: number, x: number, y: number, talk: number, mood = 0) {
      blinkT -= dt; if (blinkT < -0.14) blinkT = 1.6 + Math.random() * 2.6; const want = mood === -2 ? 1 : mood === -1 ? 0.62 : blinkT < 0 ? 1 : mood === 1 ? 0 : 0.14, k = Math.min(1, dt * (mood === -2 ? 5 : 22)), s = Math.min(1, dt * 7);
      lid += (want - lid) * k; open += (Math.max(mood === 1 ? 0.75 : mood === -1 ? 0.22 : 0.3, talk) - open) * Math.min(1, dt * 16); gx += (x - gx) * s; gy += (y - gy) * s;
      eyes.forEach((e, i) => { e.ball.position.set(gx * 0.42, gy * 0.42, 0); e.lid.rotation.x = -1.35 + lid * 1.5; e.brow.rotation.z = (i ? -1 : 1) * (mood === -1 ? -0.4 : mood === 1 ? 0.18 : 0.05); e.brow.position.y = 1.62 + (mood === 1 ? 0.3 : mood === -1 ? -0.22 : 0); });
      mouth.scale.set(mood === -1 ? 0.8 : 1, 0.12 + open * 0.95, 1);
    },
    /** all four back on */
    reset() { for (const k of kids) { g.add(k.g); k.g.position.copy(k.home); k.g.rotation.set(0, k.turn, 0); k.g.visible = true; } g.rotation.set(0, 0, 0); this.burn(0); },
  };
}
export type Boomer = ReturnType<typeof boomerModel>;
