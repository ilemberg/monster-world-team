// Little shops out in the world: a counter with a striped roof and a monster who sells the
// things that only this place has (`actors/goods.ts`), and pet snacks.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import { Kit } from './kit';
import type { Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
import { GOODS, goodBack, goodHat } from '../actors/goods';
import { fuse } from './fuse';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
/** [name, x, z, facing, roof colour, which goods it sells, what the monster calls out, height if it is not on the ground] */
type Spot = [string, number, number, number, number, string, string, number?];

export class Stalls {
  group = new THREE.Group();
  onShop: (name: string, id: string) => void = () => {};
  private list: { g: THREE.Group; m: any; p: THREE.Vector3; ready: boolean; hi: number; ry: number; u: Usable; cry: string }[] = [];
  private t = 0;
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, roofY: number, private groundAt: (x: number, z: number) => number | null) {
    scene.add(this.group); this.group.name = 'stalls';
    const spots: Spot[] = [
      ['Airport shop', 285, -200, -Math.PI / 2, 0x3d8bff, 'air', 'Pilot caps! Rain clouds! Tiny UFOs!'], ['Beach shop', 29, 396, Math.PI / 2, 0x2ec4b6, 'beach', 'Snappy crabs! Duck rings! Get them here!'], ['Mountain shop', -545, -268, -Math.PI / 2, 0xb388ff, 'snow', 'Brrr! Warm hats! Warm scarves!'],
      ['Jungle shop', -597, 292, -Math.PI / 2, 0x4fae52, 'jungle', 'Parrots! Frogs! Banana peels!'], ['Park shop', 15.6, 111, Math.PI / 2, 0xff8a3c, 'park', 'Ice cream for your head!'], ['Pool shop', -61.6, 53.3, 0, 0xff5ca8, 'pool', 'Rubber ducks! Octopus hugs!', roofY],
    ];
    const cols = [0xffc44d, 0x7fd8ff, 0xff9ecb, 0x9be15d, 0xb388ff, 0xff7a59], shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['ears', 'horns', 'tuft', 'antenna', 'fin', 'floppy'];
    spots.forEach(([name, x, z, ry, col, shop, cry, up], i) => {
      const g = new THREE.Group(); g.position.set(x, up ?? 0, z); g.rotation.y = ry; g.visible = up != null; this.group.add(g);
      const k = new Kit(), cream = 0xfff3dc, wood = 0xb07a4a;
      k.box(3.2, 1.0, 0.7, wood, 0, 0.5, 0.7).box(3.4, 0.1, 0.9, cream, 0, 1.04, 0.7);
      for (let q = 0; q < 6; q++) k.box(0.27, 0.86, 0.02, q % 2 ? col : cream, -1.35 + q * 0.54, 0.5, 1.06);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(0.06, 0.06, 2.7, wood, sx * 1.6, 1.35, sz * 0.95);
      for (let q = 0; q < 8; q++) k.box(0.43, 0.08, 2.7, q % 2 ? cream : col, -1.505 + q * 0.43, 2.85, 0.05, { rx: 0.16 }).cyl(0.215, 0.215, 0.08, q % 2 ? cream : col, -1.505 + q * 0.43, 2.62, 1.37, { rx: Math.PI / 2 });
      k.box(3.2, 1.9, 0.08, wood, 0, 1.0, -0.95); for (const yy of [1.35, 1.9]) k.box(3.0, 0.06, 0.35, cream, 0, yy, -0.78);
      k.mesh(g);
      // what it sells: hats on the counter and the shelves, big things on the back wall
      { const show = new THREE.Group(), hats = GOODS.filter((q) => q.shop === shop && q.slot === 'hat'), rest = GOODS.filter((q) => q.shop === shop && q.slot === 'back'); hats.forEach((q, n) => { const o = goodHat(q.id)!; o.position.set([-1.2, 1.2, -0.72][n], 0.98, 0.72); o.scale.setScalar(0.52); o.rotation.y = 0.2; show.add(o); }); rest.forEach((q, n) => { const o = goodBack(q.id)!.g; o.position.set(n ? 1.05 : -1.05, 1.62, -0.62); o.scale.setScalar(0.62); o.rotation.y = Math.PI; show.add(o); }); show.updateMatrixWorld(true); fuse(show); g.add(show); }
      const m = makeMonster({ color: cols[i], shape: shapes[i], eyes: 1 + (i % 3), top: tops[i], acc: i % 2 ? 'bowtie' : 'cap', teeth: 'grin', size: 0.95 }); m.g.position.set(0.2, 0.25, -0.15); g.add(m.g);
      const p = new THREE.Vector3(x + Math.sin(ry) * 1.6, up ?? 0, z + Math.cos(ry) * 1.6);
      const it = { g, m, p, ready: up != null, hi: 0, ry, u: { p: p.clone().add(new THREE.Vector3(0, 2.3, 0)), reach: 2.4, verb: () => 'Shop', name, use: () => this.onShop(name, shop) } as Usable };
      this.list.push({ ...it, cry }); if (it.ready) this.solid(it);
    });
  }
  private solid(it: { g: THREE.Group; ry: number }) { const q = it.g.position; staticBox(this.RAPIER, this.world, q.x, q.y + 1.4, q.z, 1.7, 1.4, 1.0, it.ry); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    for (const s of this.list) { if (!s.ready || Math.abs(s.p.y - p.y) > 2) continue; const d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (d < s.u.reach) return { u: s.u, d }; }
    return null;
  }
  update(dt: number, kid: THREE.Vector3, quiet: boolean) {
    this.t += dt;
    this.list.forEach((s, i) => {
      if (!s.ready) { const y = this.groundAt(s.g.position.x, s.g.position.z); if (y == null) return; s.ready = true; s.g.position.y = y; s.p.y = y; s.u.p.y = y + 2.3; s.g.visible = true; this.solid(s); }
      const d = Math.hypot(s.p.x - kid.x, s.p.z - kid.z); if (d > 70) return;
      s.hi -= dt;
      if (d < 7 && s.hi <= 0 && !quiet) { s.hi = 60; say(s.cry, monsterVoice(i + 40, 0.9)); }
      poseMonster(s.m, this.t + i * 2, { emo: 'happy', waveR: d < 16 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0, hop: Math.abs(Math.sin(this.t * 2.4)) * 0.06, lookAt: d < 16 ? [kid.x, kid.y + 1.3, kid.z] : undefined });
    });
  }
}
