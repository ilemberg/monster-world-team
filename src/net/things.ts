// What a child can sit in or on, by a name that is the same in every browser ("car:12", "boat:3", "horse:luna"), and
// how each kind behaves here while a friend has it: its own life rests, it stands where the friend's game says it is,
// and nobody else is offered a seat in it. A car or a jet ski of a child's own is made here just for them ("mk:car").
import * as THREE from 'three';
import { addWings, foldWings, showDriven, type buildCars, type Car } from '../world/cars';
import type { Boat, Ocean } from '../world/ocean';
import type { Plane } from '../world/planeModel';
import type { Heli, Helis } from '../world/heli';
import type { Drakes } from '../world/drake/dragons';
import type { Critter } from '../world/wild';
import type { Steed } from '../world/horses';
import { buildLook, forget, type CarLook } from '../world/carLook';
import type { CarParts } from '../world/carModel';
import type { Culler } from '../engine/cull';
import type { Thing } from './friends';

export interface Holds { car: Car | null; boat: Boat | null; plane: Plane | null; heli: Heli | null; ufo: boolean; dragon: { id: string } | null; beast: Critter | null; pet: boolean }
export interface ThingTools {
  scene: THREE.Scene; culler: Culler; cars: ReturnType<typeof buildCars>; life: any; ocean: Ocean; boats: readonly Boat[]; planes: readonly Plane[]; helis: Helis; ufo: { g: THREE.Object3D; flying: boolean; col: any }; parkUfo: (p: THREE.Vector3) => void;
  drakes: Drakes; critters: readonly Critter[]; pose: (c: Critter, dt: number, air: boolean) => void; steeds: readonly Steed[]; more: readonly [string, Critter][]; parkPlane: (p: Plane, off?: boolean) => void; planeHome: (p: Plane) => void; beastHome: (c: Critter) => void;
  ground: (x: number, y: number, z: number) => number;
}
const yawOf = (g: THREE.Object3D) => Math.atan2(2 * (g.quaternion.w * g.quaternion.y + g.quaternion.x * g.quaternion.z), 1 - 2 * (g.quaternion.x ** 2 + g.quaternion.y ** 2));

export class Things {
  private carId = new Map<Car, number>();
  constructor(private k: ThingTools) { k.cars.cars.forEach((c, i) => { if (!c.own) this.carId.set(c, i); }); this.cars = [...k.cars.cars]; }
  private cars: Car[];

  /** What this child has right now: its name, the thing itself, and how to make one like it when it is their own. */
  name(h: Holds): { key: string; g: THREE.Object3D; make?: unknown } | null {
    const k = this.k;
    if (h.car) { const i = this.carId.get(h.car); return i != null ? { key: `car:${i}`, g: h.car.g } : { key: 'mk:car', g: h.car.g, make: h.car.g.userData.look ?? { style: 'sedan', acc: 0 } }; }
    if (h.boat) { const i = k.boats.indexOf(h.boat); return i >= 0 ? { key: `boat:${i}`, g: h.boat.g } : { key: 'mk:ski', g: h.boat.g }; }
    if (h.plane) return { key: `plane:${k.planes.indexOf(h.plane)}`, g: h.plane.g }; if (h.heli) return { key: `heli:${k.helis.list.indexOf(h.heli)}`, g: h.heli.g };
    if (h.ufo) return { key: 'ufo', g: k.ufo.g }; if (h.dragon) { const d = k.drakes.list.find((q) => q.id === h.dragon!.id)!; return { key: `dragon:${d.id}`, g: d.d.g }; }
    const b = h.beast; if (!b) return null; if (h.pet) return { key: 'pet', g: b.g };
    const s = k.steeds.find((q) => q.c === b); if (s) return { key: `horse:${s.b.id}`, g: b.g, make: s.look }; const m = k.more.find(([, c]) => c === b); if (m) return { key: `beast:${m[0]}`, g: b.g };
    const i = k.critters.indexOf(b); return i >= 0 ? { key: `beast:${i}`, g: b.g } : null;
  }

  /** The thing behind a friend's word for it. */
  get(key: string, make: unknown): Thing | null {
    const k = this.k, [kind, id] = key.split(':'), n = Number(id);
    if (kind === 'car') { const c = this.cars[n]; return c ? this.car(c) : null; }
    if (key === 'mk:car') { let g: THREE.Group; const c = {} as Car; try { g = c.g = buildLook(make as CarLook); if ((make as CarLook).wings) addWings(c); showDriven(g, true); } catch { return null; } g.userData.noCollide = true; return { g, hold: (on) => { if (on) { k.scene.add(g); k.culler.actor(g, 190); } else { k.culler.drop(g); g.removeFromParent(); forget(g); } }, live: this.wheels(c) }; }
    if (kind === 'boat' || key === 'mk:ski') { const own = key === 'mk:ski', b = own ? null : k.boats[n]; if (own) { const g = k.ocean.mine.g.clone(); g.visible = true; return { g, hold: (on) => { if (on) k.scene.add(g); else g.removeFromParent(); } }; } return b ? this.boat(b) : null; }
    if (kind === 'plane') { const p = k.planes[n]; return p ? { g: p.g, hold: (on) => { if (on) { p.flying = true; p.host?.taken?.(); k.parkPlane(p, true); return; } const q = p.g.position; if (q.y - k.ground(q.x, q.y + 1, q.z) > 3) { k.planeHome(p); return; } p.flying = false; p.mine = true; k.parkPlane(p); }, live: (dt, v) => { p.prop.rotation.z += dt * (6 + v * 2); } } : null; }
    if (kind === 'heli') { const h = k.helis.list[n]; return h ? { g: h.g, hold: (on) => { if (on) { h.flying = true; h.on = null; h.wet = false; h.body.setEnabled(false); return; } const q = h.g.position; if (q.y - k.ground(q.x, q.y + 1, q.z) > 3) k.helis.goHome(h); else k.helis.land(h, null); } } : null; }
    if (kind === 'ufo') { const u = k.ufo; return { g: u.g, hold: (on) => { if (on) { u.flying = true; u.col.setEnabled(false); return; } const q = u.g.position, y = k.ground(q.x, q.y + 1, q.z); k.parkUfo(new THREE.Vector3(q.x, y, q.z)); } }; }
    if (kind === 'dragon') { const d = k.drakes.list.find((q) => q.id === id); if (!d) return null; return { g: d.d.g, hold: (on) => k.drakes.friend(d, on), live: (_dt, v, air) => { d.pos.copy(d.d.g.position); d.yaw = yawOf(d.d.g); d.pose = { fly: air ? 1 : 0, flap: air ? 0.6 : 0, walk: air ? 0 : v }; } }; }
    if (kind === 'horse') {
      const h = k.steeds.find((q) => q.b.id === id); if (!h) return null; let t = 0, up = 0; const was = h.look;
      return { g: h.rig.g, hold: (on) => { h.c.ridden = h.friend = on; h.mode = on ? 'ridden' : 'wait'; h.yaw = yawOf(h.rig.g); if (on && make) h.rig.dress(make as Steed['look']); else if (!on) h.rig.dress(was); }, live: (dt, v, air) => { t += dt; up += ((air ? 1 : 0) - up) * Math.min(1, dt * 8); h.yaw = yawOf(h.rig.g); h.rig.pose(dt, t, { v, air: up > 0.5, vy: 0 }); } };
    }
    if (kind === 'beast') {
      const c = k.more.find(([q]) => q === id)?.[1] ?? k.critters[n]; if (!c) return null;
      return { g: c.g, hold: (on) => { c.ridden = on; c.facing = yawOf(c.g); if (on) { c.flying = c.flyer; return; } const q = c.g.position; c.flying = false; c.bank = 0; c.target = null; c.idleT = 4; if (q.y - k.ground(q.x, q.y + 1, q.z) > 3) k.beastHome(c); else c.home.copy(q); }, live: (dt, v, air) => { c.moveSpeed = Math.min(v, 26); c.facing = yawOf(c.g); if (c.flyer) c.flap = 0.6; k.pose(c, dt, air); } };
    }
    return null;
  }

  private wheels(c: Car) { const P = c.g.userData.car as CarParts; let w0 = 0; return (dt: number, v: number, air: boolean) => { if (c.wings) { const w = w0 + ((air ? 1 : 0) - w0) * Math.min(1, dt * 5); if (Math.abs(w - w0) > 1e-3) foldWings(c, w); w0 = w; } const a = (v / P.wheelR) * dt; for (const w of P.front) w.rotation.x += a; P.rear.rotation.x += a; }; }
  private car(c: Car): Thing {
    const k = this.k; return { g: c.g, live: this.wheels(c), hold: (on) => {
      showDriven(c.g, on); if (on) { c.friend = true; c.moved = true; if (c.traffic) c.traffic.taken = true; k.life.blockers = k.life.blockers.filter((v: THREE.Vector3) => v !== c.g.position); k.cars.free(c); return; }
      if (c.wings) foldWings(c, 0); c.friend = false; c.awayT = 0; const q = c.g.position, y = k.ground(q.x, q.y + 1, q.z); if (q.y - y > 2) { k.cars.settle(c); k.cars.sendHome(c); return; } // it was up in the air: home with it
      c.g.rotation.set(0, yawOf(c.g), 0); k.cars.settle(c); k.life.blockers.push(q);
    } };
  }
  private boat(b: Boat): Thing {
    const big = this.k.ocean.bigs.find((q) => (q as unknown) === b);
    return { g: b.g, hold: (on) => { b.driven = on; b.speed = 0; if (on) { if (big) big.mooring = false; return; } b.pos.copy(b.g.position); if (!b.pilot) b.pos.y = b.home?.y ?? b.pos.y; b.yaw = yawOf(b.g); for (const f of b.flames ?? []) f.visible = false; if (big) { big.moor(); big.place(); } },
      live: (dt, v) => { b.pos.x = b.g.position.x; b.pos.z = b.g.position.z; if (b.pilot) b.pos.y = b.g.position.y; b.yaw = yawOf(b.g); if (b.prop && b.prop !== b.g) b.prop.rotation.z += dt * v * 2; } };
  }
}
