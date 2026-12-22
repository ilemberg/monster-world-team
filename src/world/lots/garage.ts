// The child's own garage across from the front door: twelve bays. Vehicles earned on jobs and
// missions and the cars changed at the car shop live here; an empty bay shows what can still be won.
import * as THREE from 'three';
import { CREAM, HALF, INK, Lot } from './lot';
import { bigEye } from './fire';
import { Kit } from '../kit';
import { makeStyle } from '../carModel';
import { partsOf, type Car } from '../cars';
import type { CarLook } from '../carLook';
import { shine } from '../park/ride';
import type { Learner } from '../../learn/engine';
import { RACERS, racerOf, type RaceStyle } from '../isles/race/raceCars';

const PI = Math.PI, DARK = 0x3a3f56, STEEL = 0x8f99a8, HOT = 0xff4f9a, CYAN = 0x39d8f0, GOLD = 0xe8b33a;
export const BAYS = 12, OWN_MAX = 6;
/** what can be won, in the order of the bays; `how` is told at the empty bay */
export const PRIZES: { id: string; look: CarLook; name: string; how: string; icon: string }[] = [
  { id: 'fire', look: { style: 'fire', acc: 0 }, name: 'fire truck', how: 'Help the firefighters! Ring the bell in the fire station.', icon: '🚒' },
  { id: 'police', look: { style: 'police', acc: 0 }, name: 'police car', how: 'Solve a mystery at the police station!', icon: '🚓' },
  { id: 'hospital', look: { style: 'ambulance', acc: 0 }, name: 'ambulance', how: 'Help Dr. Wobble at the hospital!', icon: '🚑' },
  { id: 'monster', look: { style: 'monster', acc: 1, paint: 'lime', pattern: 'flames', wheels: 'gold', top: 'horns' }, name: 'monster truck', how: 'Do all three jobs: fire station, police station and hospital!', icon: '🛻' },
  { id: 'bus', look: { style: 'bus', acc: 0 }, name: 'monster bus', how: 'Do 6 jobs at the stations, any you like!', icon: '🚌' },
  { id: 'truck', look: { style: 'truck', acc: 0 }, name: 'candy truck', how: 'Do 10 jobs at the stations, any you like!', icon: '🚚' },
];
export type MyCar = { id: string; look: CarLook };
/** the round plate at the back: a race car won on Race Island stands here, one at a time */
const RACE_SPOT = { x: 0, z: -7.4, ry: 0 };

export class Garage {
  /** the cars that stand here now, by id */ readonly here = new Map<string, Car>(); private ghosts = new Map<string, THREE.Group>(); private ghostM: THREE.MeshStandardMaterial; private who = '';
  readonly bays: { x: number; z: number; ry: number }[] = [];
  constructor(readonly L: Lot, private jobAt: (id: string) => { name: string; icon: string; p: THREE.Vector3 } | null) {
    const H = 6.6, k = L.k, s = L.small, lit = L.lit; for (let i = 0; i < BAYS; i++) { const right = i % 2, n = Math.floor(i / 2); this.bays.push({ x: right ? 9.1 : -9.1, z: 9.9 - n * 4.55, ry: right ? -PI / 2 : PI / 2 }); }
    L.floorRoof('check', 0xb7b4c2, H, 0x4a4c60, HOT, 0x7f8098);
    L.wall('s', 'plaster', DARK, H, [{ a: -5.6, b: 5.6, y1: 5.3 }, { a: -12.6, b: -7.4, y0: 1.2, y1: 4.4, glass: true }, { a: 7.4, b: 12.6, y0: 1.2, y1: 4.4, glass: true }], { trim: CYAN });
    L.wall('n', 'plaster', 0x5a5f80, H, [{ a: -4, b: 4, y0: 3.6, y1: 5.6, glass: true }], { trim: HOT }); for (const e of ['e', 'w'] as const) L.wall(e, 'plaster', 0x5a5f80, H, [{ a: -10.6, b: -5.4, y0: 4.3, y1: 5.8, glass: true }, { a: -2.4, b: 2.8, y0: 4.3, y1: 5.8, glass: true }, { a: 5.4, b: 10.6, y0: 4.3, y1: 5.8, glass: true }], { trim: CYAN });
    L.drive(0, 5.6); k.cyl(0.42, 0.42, 11.2, STEEL, 0, 5.3, HALF - 0.8, { rz: PI / 2 }, 16).box(11.1, 0.5, 0.12, STEEL, 0, 5.12, HALF - 0.4);
    // stripes of light round the walls
    for (const e of [-1, 1]) lit.box(0.08, 0.12, HALF * 2 - 0.9, HOT, e * (HALF - 0.46), 3.7, 0).box(0.08, 0.08, HALF * 2 - 0.9, CYAN, e * (HALF - 0.46), 3.45, 0); lit.box(HALF * 2 - 0.9, 0.12, 0.08, HOT, 0, 3.2, -HALF + 0.46); for (const e of [-1, 1]) lit.box(8.3, 0.14, 0.1, HOT, e * 9.95, 5.0, HALF + 0.08).box(8.3, 0.1, 0.1, CYAN, e * 9.95, 0.7, HALF + 0.08);
    lit.box(0.14, 5.3, 0.14, CYAN, -5.75, 2.65, HALF + 0.12).box(0.14, 5.3, 0.14, CYAN, 5.75, 2.65, HALF + 0.12).box(11.6, 0.14, 0.14, CYAN, 0, 5.42, HALF + 0.12);
    // the sign: a big board on the roof with light bulbs round it, held by two giant tyres with eyes
    L.sign('MY GARAGE', '#241f4a', '#ffd23f', 12.5, 2.3, 0, H + 2.5, HALF - 0.35, 0, 1.7); k.box(13.1, 2.9, 0.5, HOT, 0, H + 2.5, HALF - 0.68); for (let i = 0; i < 30; i++) { const u = i / 30, per = 2 * (12.8 + 2.6), d = u * per, [x, y] = d < 12.8 ? [-6.4 + d, 1.3] : d < 15.4 ? [6.4, 1.3 - (d - 12.8)] : d < 28.2 ? [6.4 - (d - 15.4), -1.3] : [-6.4, -1.3 + (d - 28.2)]; lit.ball(0.12, 0xffe29a, x, H + 2.5 + y, HALF - 0.36); }
    for (const e of [-1, 1]) { const q = new Kit(); q.add(new THREE.TorusGeometry(1.75, 0.8, 12, 32), 0x2b2b35, 0, 0, 0).cyl(1.25, 1.25, 0.7, STEEL, 0, 0, 0, { rx: PI / 2 }, 26); for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; q.box(0.5, 0.24, 1.3, 0x202028, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, { rz: a + PI / 2 }); } bigEye(q, 0, 0, 0.35, 1.05, e > 0 ? 0x35c6b0 : 0xe88a2f, e > 0 ? 0x9a6fd8 : 0x5fae5a, e * 0.15); const m = shine(q.mesh(L.g, { roughness: 0.55 }), 0.45); m.position.set(e * 9.6, H + 3.0, HALF - 1.5); }
    // ---------- the bays ----------
    this.bays.forEach((b, i) => { const e = Math.sign(b.x); for (const d of [-1, 1]) k.box(8.6, 0.02, 0.1, GOLD, e * 9.5, 0.045, b.z + d * 2.16); L.sign(String(i + 1), '#241f4a', '#ffd23f', 0.9, 0.9, e * (HALF - 0.44), 2.5, b.z, -e * PI / 2, 1); });
    // the workbench at the back: tools, a sofa, a fridge full of slime
    s.box(6.2, 0.14, 1.1, 0x8a5a3a, 0, 1.0, -13.1).box(6.0, 0.9, 0.9, 0x4b5f86, 0, 0.5, -13.1); for (let i = 0; i < 6; i++) s.box(0.9, 0.3, 0.04, i % 2 ? 0x5f79a8 : 0x3f5276, -2.5 + i, 0.72, -12.63).ball(0.05, GOLD, -2.5 + i, 0.72, -12.58); L.solid(0, 0.55, -13.1, 3.1, 0.55, 0.55); s.box(6.2, 1.7, 0.08, 0x9a7a54, 0, 2.1, -13.72);
    for (let i = 0; i < 9; i++) { const x = -2.7 + i * 0.67, c = [0xe8505e, 0x4fa8e0, 0xe8b83a, 0x5fc06a][i % 4]; s.box(0.09, 0.75, 0.06, STEEL, x, 2.1, -13.64).box(0.14, 0.34, 0.1, c, x, 1.75, -13.62); if (i % 3 === 0) s.add(new THREE.TorusGeometry(0.14, 0.05, 6, 14, PI * 1.5), STEEL, x, 2.55, -13.62); if (i % 3 === 1) s.box(0.34, 0.16, 0.12, STEEL, x, 2.5, -13.62); }
    s.box(0.6, 0.35, 0.4, 0xd8443f, -2.2, 1.25, -13.0).cyl(0.13, 0.13, 0.3, 0x5fc06a, 1.4, 1.22, -13).cyl(0.13, 0.13, 0.3, 0xe8b83a, 1.8, 1.22, -13.1); s.box(0.5, 0.46, 0.06, 0x20283a, 0.2, 1.42, -13.2);
    for (const [x, n] of [[-4.6, 4], [-4.6, 2], [4.7, 3]] as const) for (let i = 0; i < n; i++) s.add(new THREE.TorusGeometry(0.42, 0.2, 8, 20), 0x26262e, x + (n === 2 ? 1.0 : 0) * 0, 0.22 + i * 0.4, n === 2 ? -11.9 : -13.0, { rx: PI / 2 }); s.box(1.0, 2.0, 0.9, 0xd85a6a, 5.9, 1.0, -13.2).box(0.08, 0.6, 0.08, STEEL, 5.5, 1.3, -12.72).box(0.94, 0.04, 0.02, INK, 5.9, 1.45, -12.74); L.solid(5.9, 1, -13.2, 0.5, 1, 0.45); L.solid(-4.6, 0.8, -12.9, 0.6, 0.8, 0.9); L.solid(4.7, 0.6, -13, 0.6, 0.6, 0.6);
    L.lamps(H, [-9.1, 0, 9.1], [9.9, 5.3, 0.8, -3.7, -8.3], 0xe6e2f0, 0.3, 2.4);
    // what is still to win: see-through blue shapes
    const m = this.ghostM = new THREE.MeshStandardMaterial({ color: 0x2a3c78, emissive: 0x2f58c8, emissiveIntensity: 0.55, transparent: true, opacity: 0.34, roughness: 0.5 }); PRIZES.forEach((p, i) => { const b = this.bays[i], g = makeStyle(p.look.style, p.look.acc); g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = m; q.castShadow = q.receiveShadow = false; } }); g.position.set(b.x, 0.05, b.z); g.rotation.y = b.ry; L.inn.add(g); this.ghosts.set(p.id, g); });
    PRIZES.forEach((p, i) => { const b = this.bays[i]; L.use(b.x - Math.sign(b.x) * 3.6, 1.6, b.z, 2.2, () => (this.ghosts.get(p.id)!.visible ? `Find out how to win the ${p.name}` : ''), () => { L.t.ui.toast(`${p.icon} ${p.how}`, 4.5); const to = this.jobAt(p.id); if (to) L.t.go(to); }); });
    L.use(0.2, 1.6, -12.2, 2.2, 'Look at my cars', () => { void this.list(); });
    // the plate for the race car: chequered, with a ring of light and a flag on each side
    k.cyl(3.2, 3.3, 0.06, 0x2b2550, RACE_SPOT.x, 0.05, RACE_SPOT.z, {}, 44); for (let i = 0; i < 28; i++) for (let j = 0; j < 2; j++) { const a = ((i + 0.5) / 28) * PI * 2, r = 2.72 + j * 0.28; k.box((r * PI * 2) / 28, 0.02, 0.28, (i + j) % 2 ? 0x1b1c26 : 0xaeb3c0, RACE_SPOT.x + Math.sin(a) * r, 0.085, RACE_SPOT.z + Math.cos(a) * r, { ry: a }); } lit.add(new THREE.TorusGeometry(3.25, 0.05, 6, 52), CYAN, RACE_SPOT.x, 0.08, RACE_SPOT.z, { rx: PI / 2 });
    { const g = makeStyle('fang'); g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = m; q.castShadow = q.receiveShadow = false; } }); g.position.set(RACE_SPOT.x, 0.08, RACE_SPOT.z); L.inn.add(g); this.ghosts.set('race', g); L.use(RACE_SPOT.x, 1.6, RACE_SPOT.z + 3.9, 2.0, () => (g.visible ? 'Find out how to win a race car' : ''), () => { L.t.ui.toast('🏁 Win a race on Race Island! The plane waits at the beach pier.', 4.5); const to = this.jobAt('race'); if (to) L.t.go(to); }); }
    let t = 0; L.steps.push((dt, _t, _m, near) => { if (!near) return; t += dt; m.opacity = 0.3 + Math.sin(t * 2) * 0.08; });
    L.lights.push({ p: L.w(0, H + 2.5, HALF + 1), c: 0xff6fb0 }, { p: L.w(0, 3, HALF + 2), c: 0x5fe0f4 }, { p: L.w(10, 3, HALF + 1), c: 0xff6fb0 }, { p: L.w(-10, 3, HALF + 1), c: 0xff6fb0 });
  }

  /** where a car lives here: prizes have their own bay, the child's own ones take the rest */
  private bayOf(id: string, own: MyCar[]) { if (id === 'race') return RACE_SPOT; const i = PRIZES.findIndex((p) => p.id === id); return this.bays[i >= 0 ? i : PRIZES.length + Math.max(0, own.filter((c) => c.id !== 'race' && !PRIZES.some((p) => p.id === c.id)).findIndex((c) => c.id === id))]; }
  /** Put the right cars here for this child (at the start, and when the other child plays). */
  load(L: Learner | null) {
    const P = L?.p, who = P?.name ?? ''; const want: MyCar[] = [...(P?.garage ?? []), ...(P?.racer && racerOf(P.racer) ? [{ id: 'race', look: { style: P.racer as RaceStyle, acc: 0 } }] : [])]; if (who !== this.who) { for (const c of this.here.values()) this.L.t.dropCar(c); this.here.clear(); this.who = who; }
    for (const [id, c] of [...this.here]) if (!want.some((w) => w.id === id && (id !== 'race' || w.look.style === partsOf(c).style))) { if (this.L.t.drive()?.car === c) continue; this.L.t.dropCar(c); this.here.delete(id); }
    for (const w of want) if (!this.here.has(w.id)) this.park(w, want); for (const [id, g] of this.ghosts) g.visible = !want.some((w) => w.id === id);
  }
  private park(w: MyCar, all: MyCar[]) { const b = this.bayOf(w.id, all), p = this.L.w(b.x, 0.03, b.z), c = this.L.t.newCar(w.look, p.x, p.y, p.z, this.L.ry + b.ry, w.id); this.here.set(w.id, c); return c; }
  /** A car won: it stands in its bay from now on. True when it is new. */
  win(id: string): boolean { const L = this.L.t.learner(), pr = PRIZES.find((p) => p.id === id); if (!L || !pr) return false; const g = (L.p.garage ??= []); if (g.some((c) => c.id === id)) return false; g.push({ id, look: { ...pr.look } }); L.save(); this.load(L); return true; }
  /** how many cars of their own the child keeps here */ own() { return (this.L.t.learner()?.p.garage ?? []).filter((c) => !PRIZES.some((p) => p.id === c.id)); }
  /** A car the child made: the car itself moves in (its home is a bay here). Null when the garage is full. */
  adopt(car: Car, look: CarLook): boolean {
    const L = this.L.t.learner(); if (!L) return false; const g = (L.p.garage ??= []); if (car.own) { const m = g.find((c) => c.id === car.own); if (m) m.look = { ...look }; L.save(); return true; }
    if (this.own().length >= OWN_MAX) return false; let n = 1; while (g.some((c) => c.id === `my${n}`)) n++; const id = `my${n}`; g.push({ id, look: { ...look } }); L.save();
    car.own = id; const b = this.bayOf(id, g), p = this.L.w(b.x, 0.03, b.z); car.home = { x: p.x, y: p.y, z: p.z, ry: this.L.ry + b.ry }; car.traffic = null; this.here.set(id, car); return true;
  }
  /** The computer on the workbench: every car, call one home, or give one of your own away. */
  private async list() {
    const L = this.L.t.learner(); if (!L) return; const own = () => L.p.garage ?? [], fast = L.p.racers ?? []; if (!own().length && !fast.length) { this.L.t.ui.toast('No cars yet! Do a job at the fire station, or change a car at the car shop.', 4); return; }
    const name = (c: MyCar) => PRIZES.find((p) => p.id === c.id)?.name ?? partsOf(this.here.get(c.id)!).name, icon = (c: MyCar) => PRIZES.find((p) => p.id === c.id)?.icon ?? '🚗';
    const i = await this.L.t.ui.story('🚗', `<b>${own().length + fast.length}</b> ${own().length + fast.length === 1 ? 'car lives' : 'cars live'} in your garage.`, [{ text: 'Bring them all home', face: '🏠' }, ...(this.own().length ? [{ text: 'Give one away', face: '🎁' }] : []), ...(fast.length > 1 ? [{ text: 'My race cars', face: '🏁' }] : []), { text: 'Bye!', face: '👋' }], 'These are your cars!'), race = fast.length > 1 && i === (this.own().length ? 2 : 1);
    if (race) await this.L.t.ui.pickGrid('Which race car stands on the plate?', () => null, () => fast.map((id) => ({ icon: racerOf(id)?.icon ?? '🏎️', name: racerOf(id)?.name ?? id, on: L.p.racer === id })), (n) => { if (this.L.t.drive()?.car.own === 'race') return 'Get out of it first!'; L.p.racer = fast[n]; L.save(); this.load(L); return `Here comes ${racerOf(fast[n])?.name}!`; }, 3);
    if (i === 0) { const d = this.L.t.drive()?.car; for (const c of this.here.values()) if (c !== d) { const h = c.home; c.g.position.set(h.x, h.y, h.z); c.g.rotation.set(0, h.ry, 0); c.moved = false; this.L.t.settle(c); } this.L.t.ui.toast('All your cars are home!', 2.4); }
    if (i === 1 && !race && this.own().length) await this.L.t.ui.pickGrid('Which one do you want to give away?', () => null, () => this.own().map((c) => ({ icon: icon(c), name: `${c.look.paint ?? ''} ${name(c)}`.trim(), note: 'give away' })), (n) => { const c = this.own()[n]; if (!c) return; L.p.garage = own().filter((q) => q.id !== c.id); L.save(); this.load(L); return 'Somebody is very happy now!'; }, 3);
  }
}
void CREAM;
