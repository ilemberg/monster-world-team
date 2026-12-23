// Everybody in the stories: who they are, what they look like and where they stand when nobody needs
// them. The same monsters turn up again in the big missions and remember the child.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';
import { monster, type Cast, type Rig } from './stage';
import { penguin, puppy } from './rigs';

const PI = Math.PI;
/** something on a monster's head (or round its middle) */
function wear(r: Rig, f: (q: Mold, top: number) => void) { const q = new Mold(), top = r.m.top as number; f(q, top); const m = new THREE.Mesh(q.geo(), decoMat()); m.castShadow = true; r.m.inner.add(m); return r; }
/** Eight monsters who play whoever is needed. No two are alike in eyes, head and colour, so clues work. */
export const EXTRAS = [
  { id: 'momo', name: 'Momo', color: 'green', eyes: 1, top: 'horns' }, { id: 'gus', name: 'Gus', color: 'blue', eyes: 2, top: 'ears' }, { id: 'lulu', name: 'Lulu', color: 'pink', eyes: 3, top: 'antenna' }, { id: 'pickle', name: 'Pickle', color: 'green', eyes: 2, top: 'antenna' },
  { id: 'bibi', name: 'Bibi', color: 'yellow', eyes: 1, top: 'ears' }, { id: 'otto', name: 'Otto', color: 'blue', eyes: 3, top: 'horns' }, { id: 'zaza', name: 'Zaza', color: 'pink', eyes: 2, top: 'horns' }, { id: 'fipp', name: 'Fipp', color: 'yellow', eyes: 3, top: 'ears' },
] as const;
const TINT = { green: 0x5fc84e, blue: 0x3f8cff, pink: 0xff74b4, yellow: 0xffc72e } as const, FACES = ['🟢', '🔵', '🌸', '🥒', '🌼', '🫐', '🎀', '🍋'];
const SHAPE = ['round', 'pear', 'bean', 'egg', 'squat', 'drop', 'pear', 'round'], TEETH = ['one', 'fang', 'grin', 'under'], PATTERN = ['stripes', 'plain', 'spots', 'patches', 'plain', 'stripes', 'heart', 'spots'];

export function fillCast(c: Cast) {
  EXTRAS.forEach((e, i) => c.add(e.id, e.name, FACES[i], monster({ color: TINT[e.color], shape: SHAPE[i], eyes: e.eyes, top: e.top, teeth: TEETH[i % 4], pattern: PATTERN[i], size: 0.86 + (i % 3) * 0.05, tail: i % 2 ? 'dino' : 'cone' })));
  // ---------- the ones who need help ----------
  c.add('crumble', 'Chef Crumble', '👨‍🍳', wear(monster({ color: 0xff9a4a, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', size: 1.05, brows: true }), (q, t) => { q.cyl(0.4, 0.36, 0.26, 0xffffff, 0, t + 0.06, 0, { seg: 18 }); for (let i = 0; i < 6; i++) q.ball(0.25, 0xffffff, Math.sin(i * 1.05) * 0.25, t + 0.34, Math.cos(i * 1.05) * 0.25); q.ball(0.28, 0xffffff, 0, t + 0.42, 0).box(0.5, 0.62, 0.05, 0xffffff, 0, 0.75, 0.99, { rx: -0.12 }).box(0.16, 0.16, 0.06, 0xff5470, 0, 0.62, 1.05); }), [56, 103, -PI / 2]);
  c.add('zip', 'Zip the mail monster', '📮', wear(monster({ color: 0x4aa3ff, shape: 'bean', eyes: 1, top: 'none', teeth: 'one', size: 0.95 }), (q, t) => { q.cyl(0.36, 0.4, 0.24, 0x1f4fb8, 0, t + 0.02, 0, { seg: 18 }).cyl(0.42, 0.36, 0.08, 0x1f4fb8, 0, t + 0.16, 0, { seg: 18 }).box(0.5, 0.05, 0.3, 0x14306e, 0, t - 0.07, 0.42, { rx: 0.12 }).box(0.2, 0.14, 0.04, 0xffffff, 0, t + 0.05, 0.4).box(0.5, 0.44, 0.2, 0xb8733a, 0.92, 0.62, 0.1).box(0.52, 0.2, 0.22, 0x9a5a2a, 0.92, 0.78, 0.1).box(0.24, 0.16, 0.05, 0xffffff, 0.92, 0.9, 0.12, { rz: 0.2 }); }), [-38.6, 134.5, -PI / 2]);
  c.add('mimi', 'Mimi', '🎀', wear(monster({ color: 0xc58bff, shape: 'drop', eyes: 2, top: 'tuft', teeth: 'fang', fur: true, size: 0.95 }), (q, t) => { for (const s of [-1, 1]) q.ball(0.2, 0xff5ca8, s * 0.2 + 0.32, t - 0.02, 0.3, { sy: 0.75, sz: 0.5 }); q.ball(0.1, 0xffd23f, 0.32, t - 0.02, 0.36); }), [6.5, 123, PI]);
  c.add('waffle', 'Waffle', '🐶', puppy(), undefined, { pitch: 1.95, rate: 1.3 });
  c.add('boulder', 'Boulder Bob', '🧌', wear(monster({ color: 0x8fa36a, shape: 'squat', eyes: 2, top: 'none', teeth: 'under', size: 1.05, brows: true, pattern: 'patches' }), (q, t) => { for (let i = 0; i < 9; i++) q.ball(0.17 + (i % 3) * 0.05, i % 2 ? 0x4f8a3a : 0x6fae4a, Math.sin(i * 2.4) * (0.1 + (i % 4) * 0.1), t - 0.02 - (i % 4) * 0.035, Math.cos(i * 2.4) * (0.1 + (i % 4) * 0.09), { sy: 0.7, seg: 10 }); q.ball(0.17, 0xa9bd84, 0, t * 0.5, 0.98, { sx: 1.25, seg: 14 }); for (const s of [-1, 1]) q.ball(0.16, 0x9aa1a8, s * 0.86, t * 0.66, 0.05, { sy: 0.75, seg: 7 }); }), [75.5, 53.5, PI * 0.35], { pitch: 0.45, rate: 0.92, who: 'he' }, 1.75);
  c.add('ivy', 'Ivy', '👣', wear(monster({ color: 0x7df0b8, shape: 'egg', eyes: 3, top: 'antenna', teeth: 'one', size: 0.92 }), (q, t) => { for (let i = 0; i < 7; i++) q.ball(0.1, i % 2 ? 0x2f9a5a : 0x5fd08a, Math.sin(i * 0.9) * 0.36, t - 0.12 + Math.sin(i * 2) * 0.03, Math.cos(i * 0.9) * 0.36, { sy: 0.45, sz: 1.5, ry: i * 0.9, seg: 8 }); }), [-15, 393, 0], { pitch: 1.7, rate: 1.12, who: 'she' }).shy = true;
  { const a = c.get('ivy'), q = new Mold(); for (let i = 0; i < 18; i++) { const v = (i / 18) * PI * 2, r = 1.5 + (i % 2) * 0.34, x = a.home!.x + Math.sin(v) * r, z = a.home!.z + Math.cos(v) * r; q.ball(0.17, 0x9a7a4a, x, c.k.ground(x, z) + 0.03, z, { sy: 0.12, sz: 1.35, ry: v + PI / 2, seg: 8 }); } a.marks = new THREE.Mesh(q.geo(), decoMat()); a.marks.userData.noCollide = true; c.group.add(a.marks); }
  c.add('pepe', 'Pepe', '🍕', wear(monster({ color: 0xff6a4d, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', size: 1.02 }), (q, t) => { q.cyl(0.36, 0.34, 0.2, 0xffffff, 0, t + 0.02, 0, { seg: 18 }).ball(0.44, 0xffffff, 0, t + 0.26, 0, { sy: 0.55, seg: 18 }).tor(0.35, 0.03, 0x2fa84a, 0, t + 0.02, 0, { rx: PI / 2, n: 20 }); for (const s of [-1, 1]) q.ball(0.13, 0x2a1a14, s * 0.13, t * 0.47, 0.97, { sx: 1.5, sy: 0.5, sz: 0.6, rz: s * -0.3, seg: 12 }).ball(0.06, 0x2a1a14, s * 0.35, t * 0.47 + 0.07, 0.9, { seg: 8 }); }), [24.5, 285.5, 0.6], { pitch: 0.9, rate: 1.08, who: 'he' });
  c.add('splat', 'Splat', '🎨', wear(monster({ color: 0xcfc6b8, shape: 'bean', eyes: 1, top: 'none', teeth: 'fang', size: 0.98, belly: 0xe2dccf }), (q, t) => { q.ball(0.43, 0xd6336c, 0.08, t + 0.06, 0, { sy: 0.36, rz: -0.2, seg: 20 }).cyl(0.03, 0.03, 0.12, 0xd6336c, 0.12, t + 0.24, 0); const C = [0xff3b3b, 0xffd21f, 0x2f6bff, 0x5fc84e, 0xff8a1f, 0x8a3fd6]; for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.35 + (i % 5) * t * 0.14; q.ball(0.1 + (i % 3) * 0.03, C[i % 6], Math.sin(a) * 0.95, y, Math.cos(a) * 0.9, { sx: 0.6, sz: 0.6, seg: 8 }); } }), [68, 145, PI * 0.4], { pitch: 1.25, rate: 1.15 });
  const cap = penguin(0x1c2440, 0xffc928); { const q = new Mold(); q.cyl(0.3, 0.27, 0.12, 0xffffff, 0, 1.4, 0, { seg: 18 }).cyl(0.36, 0.33, 0.07, 0xffffff, 0, 1.49, 0, { seg: 18 }).box(0.42, 0.03, 0.2, 0x14141f, 0, 1.35, 0.3, { rx: 0.2 }).ball(0.06, 0xffc928, 0, 1.42, 0.3); const m = new THREE.Mesh(q.geo(), decoMat()); cap.g.children[0].add(m); }
  c.add('waddle', 'Captain Waddle', '🐧', cap, [-101, 384, PI * 0.9], { pitch: 1.5, rate: 1.05, who: 'captain' }, 1.45);
  for (let i = 0; i < 8; i++) c.add('peng' + i, ['Pip', 'Pop', 'Flip', 'Flop', 'Bop', 'Skip', 'Nip', 'Tuck'][i], '🐧', penguin([0x2b3350, 0x3a3f66, 0x24485e][i % 3], [0xff5470, 0x3dc8b8, 0xffc928, 0xb388ff, 0x7bdc6a, 0xff8a3c, 0x5ce1ff, 0xff9ecb][i]), undefined, { pitch: 1.8, rate: 1.25 });
}
