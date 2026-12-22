// The five buildings you drive and walk straight into: fire station, police station, hospital, the
// child's own garage and the car shop. This puts them on their city blocks, parks their vehicles,
// runs the jobs and changes cars at the shop.
import * as THREE from 'three';
import { Lot, HALF, type LotTools } from './lot';
import { fireStation } from './fire';
import { policeStation } from './police';
import { hospital } from './hospital';
import { Garage } from './garage';
import { isRace } from '../isles/race/raceCars';
import { ISLE_PIER } from '../isles/express';
import { carShop, PLATE } from './shop';
import { Jobs, type JobId, type Shot } from './jobs';
import { buildLook, forget, type CarLook } from '../carLook';
import { partsOf, type Car, type Drive } from '../cars';
import type { CarFun } from '../carFun';
import type { R } from '../../engine/physics';
import type { Usable } from '../interiors';
import { Riders } from '../park/ride';
// @ts-ignore preview code is plain JS
import { LOTS } from '../v2/city.js';

const PI = Math.PI, NAMES: Record<string, string> = { fire: 'Fire station', police: 'Police station', hospital: 'Hospital', garage: 'My garage', shop: 'Monster Motors' };
export class Lots {
  readonly group = new THREE.Group(); readonly lots: Record<string, Lot> = {}; readonly jobs: Jobs; readonly garage: Garage;
  private slide: { on: boolean }; private riders: Riders; private plate: THREE.Group; private changing: { car: THREE.Group; look: CarLook; yaw: number; to: number; pop: number } | null = null; private done: Car | null = null; private kid = '';
  private change: Usable = { p: new THREE.Vector3(), reach: 99, verb: () => 'Change this car', use: () => { void this.shop(); } };
  constructor(scene: THREE.Object3D, RAPIER: R, world: InstanceType<R['World']>, private T: LotTools, carFun: CarFun) {
    scene.add(this.group); this.group.name = 'lots'; this.riders = new Riders(this.group, 14); for (const o of this.group.children) { o.userData.noCollide = true; o.castShadow = false; o.layers.set(2); }
    for (const l of LOTS as { id: string; x: number; z: number; ry: number }[]) this.lots[l.id] = new Lot(RAPIER, world, T, NAMES[l.id], l.x, l.z, l.ry, this.riders);
    const job = (j: string) => { void this.jobs.start(j as JobId); }, F = fireStation(this.lots.fire, job), P = policeStation(this.lots.police, job), H = hospital(this.lots.hospital, job), S = carShop(this.lots.shop); this.slide = F.slide; this.plate = S.plate;
    const door = (id: string) => ({ name: NAMES[id], icon: { fire: '🚒', police: '🚓', hospital: '🏥' }[id]!, p: this.lots[id].w(0, 0, 17) });
    this.garage = new Garage(this.lots.garage, (id) => { const L = T.learner(), j = L?.p.jobs ?? {}; if (id === 'race') return { name: 'Race Island', icon: '🏁', p: new THREE.Vector3(ISLE_PIER.x + 1, ISLE_PIER.y, 458) }; if (id === 'fire' || id === 'police' || id === 'hospital') return door(id); return door((['fire', 'police', 'hospital'] as const).find((k) => !j[k]) ?? 'fire'); });
    this.jobs = new Jobs(scene, { fire: F, police: P, hospital: H, garage: this.garage, carFun }, this.lots.fire, this.lots.police, this.lots.hospital);
    for (const l of Object.values(this.lots)) l.finish(this.group);
    // the vehicles that live at the stations
    const park = (L: Lot, s: { x: number; z: number; ry: number }, look: CarLook) => { const p = L.w(s.x, 0.03, s.z); T.newCar(look, p.x, p.y, p.z, L.ry + s.ry); };
    park(this.lots.fire, F.trucks[0], { style: 'fire', acc: 0 }); park(this.lots.fire, F.trucks[2], { style: 'fire', acc: 0, paint: 'yellow' }); for (const c of P.cars) park(this.lots.police, c, { style: 'police', acc: 0 }); park(this.lots.hospital, H.cars[0], { style: 'ambulance', acc: 0 });
  }
  /** for the weather: snow and rain stay off these */ get groups() { return [this.group, this.jobs.g]; }
  /** where the arrow of the map leads */ door(id: string) { return this.lots[id].w(0, 0, HALF + 3.2); } mid(id: string) { return new THREE.Vector3(this.lots[id].cx, 0, this.lots[id].cz); }
  /** the child slides down the pole, or a car is being changed: nobody else may move the child */ get busy() { return this.slide.on || !!this.changing; }
  /** is this spot under one of the roofs (no rain there)? */ under(p: { x: number; y: number; z: number }) { return p.y < 7 && Object.values(this.lots).some((l) => l.under(p)); }
  /** the kid playing changed: their cars stand in the garage */ load() { this.garage.load(this.T.learner()); this.kid = this.T.learner()?.p.name ?? ''; }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    let u: Usable | null = null, d = Infinity; for (const l of Object.values(this.lots)) { if (Math.abs(p.x - l.cx) > 20 || Math.abs(p.z - l.cz) > 20) continue; for (const q of l.usables) { const e = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (e < q.reach && e < d && Math.abs(q.p.y - 1.3 - p.y) < 2.2 && q.verb()) { u = q; d = e; } } } return u ? { u, d } : null;
  }
  /** E in a car on the turning plate opens the shop, once; after that E gets out as always */
  onPlate(D: Drive): Usable | null { const q = this.lots.shop.l(D.position), on = Math.hypot(q.x - PLATE.x, q.z - PLATE.z) < 3.4; if (!on) { if (this.done === D.car) this.done = null; return null; } if (this.done === D.car || Math.abs(D.speed) > 2.5 || D.flying) return null; this.change.p.copy(D.position).add(new THREE.Vector3(0, 2.8, 0)); return this.change; }
  /** a camera shot, while there is one */
  shot(): Shot | null {
    if (this.jobs.film) return this.jobs.film; const c = this.changing; if (!c) return null; const L = this.lots.shop, P = partsOf(c.car), big = Math.max(P.half.z * 1.5, P.half.y * 2.6, 3.0), far = big * 2.35 + 1.4, a = 0.42; // the car stands in the left half of the picture
    return { eye: L.w(PLATE.x + Math.sin(a) * far, P.half.y * 1.3 + 1.7, PLATE.z + Math.cos(a) * far), at: L.w(PLATE.x + Math.cos(a) * big * 0.78, P.half.y * 0.95, PLATE.z - Math.sin(a) * big * 0.78), fov: 44 };
  }

  private async shop() {
    const T = this.T, D = T.drive(), L = T.learner(); if (!D || !L || this.changing) return; const car = D.car, P = partsOf(car); if (isRace(P.style)) { T.ui.toast(`${P.name} is a race car. It is perfect already!`, 3); return; } const old = (car.g.userData.look as CarLook | undefined) ?? { style: P.style, acc: 0 }, look: CarLook = { ...old }; if (!look.wings && car.wings) look.wings = 'wings';
    T.getOut(); const at = this.lots.shop.w(PLATE.x, 0.08, PLATE.z); car.g.visible = false; car.g.position.y -= 40; T.settle(car);
    const make = (k: CarLook) => { const g = buildLook(k); g.position.copy(at); this.group.add(g); return g; };
    this.changing = { car: make(look), look, yaw: 0.6, to: 0.5, pop: 1 };
    const out = await T.ui.openCarShop(L, look, (k, pop) => { const c = this.changing!; if (JSON.stringify(k) === JSON.stringify(c.look)) return; c.look = { ...k }; const g = make(k); this.group.remove(c.car); forget(c.car); c.car = g; if (pop) { c.pop = 1; T.sp.burst(at.clone().add(new THREE.Vector3(0, 1.4, 0)), 26, undefined, 4, 0.13, -2); } }, (d) => { this.changing!.to += d; });
    const c = this.changing!; this.group.remove(c.car); forget(c.car); this.changing = null; const same = JSON.stringify(out) === JSON.stringify(look);
    // the changed car is a car of the child's own from now on
    let next = car; const face = this.lots.shop.ry; if (same) { car.g.visible = true; car.g.position.copy(at); car.g.rotation.set(0, face, 0); T.settle(car); }
    else { const own = car.own, home = { ...car.home }, traffic = car.traffic; next = T.newCar(out, at.x, at.y, at.z, face, own); if (own) { next.home = home; this.garage.here.set(own, next); } T.dropCar(car); if (traffic) traffic.taken = true;
      const kept = this.garage.adopt(next, out); T.ui.toast(kept ? '🚗 Wow! This car lives in your garage now.' : '🚗 Wow! Your garage is full, so this one stays only for today.', 4); T.sp.firework(at.clone().add(new THREE.Vector3(0, 4, 0))); }
    this.done = next; T.getIn(next);
  }

  update(dt: number, t: number, p: THREE.Vector3, eye: THREE.Vector3, night: number) {
    const who = this.T.learner()?.p.name ?? ''; if (who !== this.kid) this.load();
    this.riders.begin(); for (const l of Object.values(this.lots)) l.update(dt, t, p, eye, night); this.riders.end(); this.jobs.update(dt, t, p);
    const c = this.changing; if (c) { c.to += dt * 0.35; c.yaw += (c.to - c.yaw) * Math.min(1, dt * 8); c.pop = Math.max(0, c.pop - dt * 2.4); c.car.rotation.y = this.lots.shop.ry + c.yaw; this.plate.rotation.y = c.yaw; const s = 1 + Math.sin(c.pop * PI) * 0.1; c.car.scale.set(s, 1 + Math.sin(c.pop * PI * 2) * 0.12, s); }
  }
}
