// The prizes: what each one looks like in the heap (as big as a car, one shape per kind), and what the child
// really gets for it. Everybody who plays gets every prize; whoever has it already gets the next one or coins.
import * as THREE from 'three';
import { Kit } from '../kit';
import { plush, PLUSH } from '../park/games';
import type { Learner } from '../../learn/engine';
import type { CarLook } from '../carLook';
import { TOYS } from '../stores/toys';
import { PET_HATS } from '../stores/toyStore';
import { SNACKS, type SnackId } from '../stores/snacks';
import { OWN_MAX, PRIZES } from '../lots/garage';
import { KINDS, LETTERS } from './plan';
import { GRAB_GOODS, Low, wearShape } from './wear';

const PI = Math.PI, L = PI / 2, GOLD = 0xe8ac2c, INK = 0x23263a;
/** three cars that only come out of this machine */
export const CARS: Record<string, { look: CarLook; name: string; icon: string }> = {
  duck: { look: { style: 'monster', acc: 0, paint: 'gold', pattern: 'scales', wheels: 'eyes', top: 'duck', horn: 'quack', trail: 'bubbles', glow: 'gold' }, name: 'golden duck truck', icon: '🦆' },
  rocket: { look: { style: 'sports', acc: 0, paint: 'purple', pattern: 'galaxy', wheels: 'glow', top: 'rocket', horn: 'beep', trail: 'stars', glow: 'blue', wings: 'wings' }, name: 'flying rocket car', icon: '🚀' },
  disco: { look: { style: 'bus', acc: 0, paint: 'pink', pattern: 'rainbow', wheels: 'star', top: 'disco', horn: 'lala', trail: 'rainbow', glow: 'rainbow' }, name: 'disco bus', icon: '🪩' },
};

function wheels(k: Kit, c: number, x: number, z: number, r: number) { for (const s of [-1, 1]) for (const e of [-1, 1]) k.cyl(r, r, 0.34, INK, s * x, r, e * z, { rz: L }, 14).cyl(r * 0.55, r * 0.55, 0.37, c, s * x, r, e * z, { rz: L }, 10); }
function shape(letter: string): THREE.BufferGeometry {
  const k = new Low(), id = KINDS[letter].id; if (id.startsWith('grab-')) return wearShape(id);
  switch (id) {
    case 'sack': { k.ball(0.75, 0xc08a4a, 0, 0.66, 0, { sy: 0.9 }).cyl(0.2, 0.46, 0.4, 0xc08a4a, 0, 1.36, 0, {}, 12).add(new THREE.TorusGeometry(0.24, 0.06, 6, 14), 0xe8343f, 0, 1.44, 0, { rx: L }).cyl(0.42, 0.2, 0.26, 0xd8a868, 0, 1.6, 0, {}, 12); for (let i = 0; i < 6; i++) k.cyl(0.14, 0.14, 0.05, GOLD, Math.cos(i * 1.05) * 0.22, 1.74, Math.sin(i * 1.05) * 0.22, { rx: 0.6 + i, rz: i }, 10); k.cyl(0.36, 0.36, 0.06, 0xffd23f, 0, 0.7, 0.68, { rx: L }, 18).cyl(0.26, 0.26, 0.08, GOLD, 0, 0.7, 0.69, { rx: L }, 14).box(0.07, 0.3, 0.1, 0xfff0a8, 0, 0.7, 0.7); break; }
    case 'chest': { k.box(1.7, 0.75, 1.1, 0x8a4f2a, 0, 0.4, 0).add(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 14, 1, false, 0, PI), 0x9c5c32, 0, 1.0, -0.42, { rz: L, rx: -0.9 }); for (const x of [-0.6, 0, 0.6]) k.box(0.14, 0.78, 1.14, GOLD, x, 0.41, 0); k.box(1.74, 0.12, 1.14, GOLD, 0, 0.76, 0).box(0.3, 0.32, 0.08, 0xffd23f, 0, 0.62, 0.58); for (let i = 0; i < 16; i++) k.cyl(0.17, 0.17, 0.06, i % 3 ? GOLD : 0xffd23f, -0.66 + (i % 6) * 0.26, 0.86 + (i > 5 && i < 11 ? 0.12 : 0), 0.32 - Math.floor(i / 6) * 0.26, { rx: i * 0.7, rz: i * 0.4 }, 10); k.ball(0.13, 0xff3d6e, 0.3, 1.02, 0.2).ball(0.12, 0x3d8bff, -0.35, 1.02, 0.1); break; }
    case 'pig': { const g = 0xffc22e; k.ball(0.8, g, 0, 0.9, 0, { sz: 1.15 }).ball(0.5, g, 0, 1.1, 0.75).cyl(0.24, 0.26, 0.22, 0xffd968, 0, 1.02, 1.24, { rx: L }, 14).ball(0.05, INK, -0.09, 1.04, 1.36).ball(0.05, INK, 0.09, 1.04, 1.36); for (const s of [-1, 1]) { k.ball(0.09, 0xffffff, s * 0.22, 1.28, 1.14).ball(0.05, INK, s * 0.22, 1.29, 1.21).cone(0.17, 0.34, g, s * 0.3, 1.6, 0.66, { rz: -s * 0.3 }, 8); for (const z of [-0.45, 0.45]) k.cyl(0.17, 0.2, 0.4, g, s * 0.42, 0.2, z, {}, 10); } k.box(0.5, 0.05, 0.12, INK, 0, 1.69, -0.05).add(new THREE.TorusGeometry(0.13, 0.045, 6, 12), g, 0, 1.0, -0.98, { ry: L }).cone(0.22, 0.3, 0xe8343f, 0, 1.78, 0.62, {}, 5); break; }
    case 'duck': wheels(k, 0xffffff, 0.72, 0.75, 0.46); k.box(1.2, 0.5, 2.1, GOLD, 0, 0.95, 0).box(1.05, 0.48, 1.0, 0x9fd8ff, 0, 1.4, -0.1).box(1.1, 0.1, 1.05, GOLD, 0, 1.68, -0.1).ball(0.33, 0xffe14d, 0, 1.94, -0.15, { sz: 1.25 }).ball(0.22, 0xffe14d, 0, 2.28, 0.1).cone(0.1, 0.22, 0xff7a2a, 0, 2.26, 0.36, { rx: L }, 8).ball(0.04, INK, -0.1, 2.35, 0.27).ball(0.04, INK, 0.1, 2.35, 0.27); break;
    case 'rocket': wheels(k, 0x5fe0f4, 0.62, 0.8, 0.3); k.box(1.2, 0.36, 2.4, 0x7a3fe0, 0, 0.5, 0).ball(0.55, 0x9fd8ff, 0, 0.72, -0.05, { sy: 0.75, sz: 1.2 }).box(1.24, 0.08, 0.6, 0x4a5cff, 0, 0.7, 0.85); for (const s of [-1, 1]) k.box(1.1, 0.07, 0.6, 0x5fe0f4, s * 1.05, 0.72, -0.2, { rz: s * 0.2 }).cyl(0.17, 0.17, 1.1, 0xf4f4f4, s * 0.32, 1.1, -0.75, { rx: L }, 12).cone(0.17, 0.36, 0xe8343f, s * 0.32, 1.1, -0.04, { rx: L }, 12).cone(0.15, 0.4, 0xff9f1c, s * 0.32, 1.1, -1.45, { rx: -L }, 8); break;
    case 'disco': { wheels(k, 0xffd23f, 0.62, 0.85, 0.32); const c = [0xff4d4d, 0xff9f1c, 0xffe14d, 0x4ddc6a, 0x3d8bff]; c.forEach((q, i) => k.box(1.24, 0.27, 2.5, q, 0, 1.62 - i * 0.27, 0)); k.box(1.28, 0.36, 2.0, 0x9fd8ff, 0, 1.36, 0).box(1.0, 0.4, 2.54, 0x9fd8ff, 0, 1.36, 0); for (let i = 0; i < 4; i++) k.box(1.3, 0.4, 0.1, 0xff4f9a, 0, 1.36, -0.75 + i * 0.5); k.ball(0.36, 0xdfe8ff, 0, 2.06, 0); for (let i = 0; i < 12; i++) k.ball(0.07, c[i % 5], Math.cos(i * 2.4) * 0.34, 2.06 + (i / 11 - 0.5) * 0.5, Math.sin(i * 2.4) * 0.34); break; }
    case 'toy': { const c = [0xff4d6e, 0x3d8bff, 0xffd23f]; k.box(1.5, 1.2, 1.5, c[1], 0, 0.6, 0); for (const s of [-1, 1]) k.cyl(0.42, 0.42, 0.06, 0xffffff, s * 0.76, 0.6, 0, { rz: L }, 18).cyl(0.42, 0.42, 0.06, 0xffffff, 0, 0.6, s * 0.76, { rx: L }, 18); k.box(1.62, 0.16, 1.62, c[0], 0, 1.24, 0).ball(0.36, c[2], 0.3, 1.5, 0.2).cone(0.24, 0.6, 0x4ddc6a, -0.36, 1.55, 0.1, { rz: 0.4 }, 10).cyl(0.05, 0.05, 0.7, 0xffffff, 0.0, 1.6, -0.35, { rx: -0.3, rz: -0.4 }, 6).ball(0.13, 0xff4f9a, 0.14, 1.93, -0.46); for (let i = 0; i < 4; i++) { const a = i * L; k.box(0.12, 0.5, 0.07, c[0], Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8, { ry: a }).box(0.12, 0.12, 0.08, c[0], Math.sin(a) * 0.8, 0.2, Math.cos(a) * 0.8, { ry: a }); } break; }
    case 'plush': plush(k, letter === 'o' ? 1 : 3, 0, 0, 0, 1); break;
    case 'egg': { k.ball(0.85, 0xf4e8ff, 0, 1, 0, { sy: 1.25 }); for (let i = 0; i < 20; i++) { const y = 1 - (i / 19) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(0.15, [0xff7ac8, 0x5fe0f4, 0xffd23f, 0x9b5cff][i % 4], Math.cos(a) * r * 0.82, 1 + y * 1.03, Math.sin(a) * r * 0.82, { sy: 1.1 }); } break; }
    default: k.cone(0.7, 1.5, 0x5a3ad0, 0, 1.0, 0, {}, 18).cyl(1.15, 1.2, 0.1, 0x5a3ad0, 0, 0.22, 0, {}, 22).cyl(0.68, 0.72, 0.16, 0xffd23f, 0, 0.36, 0, {}, 18).ball(0.16, 0xffd23f, 0, 1.78, 0); for (let i = 0; i < 7; i++) k.ball(0.09, 0xffe88a, Math.sin(i * 2.4) * (0.55 - i * 0.05), 0.6 + i * 0.13, Math.cos(i * 2.4) * (0.55 - i * 0.05)); for (const s of [-1, 1]) k.ball(0.2, 0xff9fd0, s * 0.3, 0.12, 0.62, { sy: 1.2 }); // a wizard's hat with two paws
  }
  return k.geo();
}
/** every kind as one shape, its middle at 0, about three meters big */
export const shapes = () => new Map(LETTERS.map((l) => { const g = shape(l); g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); const k = 3.0 / Math.max(s.x, s.y, s.z); g.scale(k, k, k); return [l, g] as const; }));

// ---------- what the child gets ----------
export interface GiveTools { learner(): Learner | null; pay(n: number): void; /** the cars of the garage stand in their bays again */ garage(): void; /** the snack out of a magic egg, once the child has its hands free */ later(s: SnackId): void; rainbow(): void }
export interface Won { icon: string; text: string; coins: number; /** new and all theirs */ fresh: boolean }
const EGG: SnackId[] = ['cake', 'gum', 'cookie', 'lolly', 'pepper', 'soda'];
/** `n` is the same number in every browser: the same egg for both children */
export function give(letter: string, n: number, T: GiveTools): Won | null {
  const l = T.learner(), kind = KINDS[letter]; if (!l || !kind) return null; const P = l.p, found = (P.found ??= []), mark = `grab:${kind.id.replace('grab-', '')}`; if (!found.includes(mark)) found.push(mark);
  const coins = (c: number, icon = '🪙', text = `${c} coins!`): Won => { T.pay(c); l.save(); return { icon, text, coins: c, fresh: false }; }, done = (icon: string, text: string): Won => { l.save(); return { icon, text, coins: 0, fresh: true }; }, any = <X,>(list: X[]) => list[(Math.random() * list.length) | 0];
  switch (kind.id) {
    case 'sack': return coins(12); case 'chest': return coins(25); case 'pig': T.rainbow(); return coins(100, '🐷', 'JACKPOT! 100 coins!');
    case 'duck': case 'rocket': case 'disco': {
      const g = (P.garage ??= []), order = [kind.id, ...Object.keys(CARS).filter((c) => c !== kind.id)], id = order.find((c) => !g.some((q) => q.id === 'grab-' + c)); if (!id || g.filter((c) => !PRIZES.some((p) => p.id === c.id)).length >= OWN_MAX) return coins(30, '🪙', 'You have this car. 30 coins!');
      g.push({ id: 'grab-' + id, look: { ...CARS[id].look } }); T.garage(); return done(CARS[id].icon, `The ${CARS[id].name}! It is in your garage.`);
    }
    case 'toy': { const have = (P.toys ??= []), t = any(TOYS.filter((q) => !have.includes(q.id))); if (!t) return coins(15); have.push(t.id); return done(t.icon, `${t.name}! It is in your backpack.`); }
    case 'plush': { const have = (P.plush ??= []), i = any(PLUSH.map((_, q) => q).filter((q) => !have.includes(q))); if (i == null) return coins(10); have.push(i); return done('🧸', `${PLUSH[i][0]}! A cuddly toy for your home.`); }
    case 'pethat': { const have = (P.petHats ??= []), h = P.pet && any(PET_HATS.filter(([id]) => !have.includes(id))); if (!h) return coins(12); have.push(h[0]); return done(h[2], `${h[1]} for ${P.pet!.name}!`); }
    case 'egg': { const id = EGG[n % EGG.length], s = SNACKS.find((q) => q.id === id)!; T.later(id); return done('🥚', `A magic egg! After the game: ${s.does.toLowerCase()}!`); }
    default: { const it = [kind.id, ...GRAB_GOODS.map((g) => g.id)].find((id) => !P.owned.includes(id)), g = GRAB_GOODS.find((q) => q.id === it); if (!g) return coins(20, '🪙', 'You have them all! 20 coins!'); P.owned.push(g.id); return done(g.icon, `${g.name}! It is in your closet.`); }
  }
}
