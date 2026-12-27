// The babies of both children live at home (one pet walks along, never a whole zoo): they play in front of the house,
// and when their own child comes into the yard they run around with them. Whose babies there are is
// `team.put('babies:<name>')`, so both children see both families.
import * as THREE from 'three';
import type { Team } from '../../net/team';
import { Parade, type Baby, type ParadeTools } from '../missions/babies';
import { HOMES, IDS, ROOM, type HomeId } from './plan';

export interface Mine { name: string; ids: string[]; at: THREE.Vector3; facing: number; /** on foot, out of doors */ foot: boolean }
export class Nursery {
  readonly list: { id: HomeId; p: Parade; ids: string; yard: { position: THREE.Vector3; facing: number } }[]; private t = 0;
  constructor(scene: THREE.Scene, private team: Team, k: ParadeTools, more: (id: string) => Baby | undefined) {
    this.list = IDS.map((id) => { const p = new Parade(scene, k, more); p.away = true; return { id, p, ids: '', yard: { position: new THREE.Vector3(HOMES[id].x + (id === 'Logan' ? -5.5 : 5.5), 0, HOMES[id].z + ROOM.r + 5.5), facing: 0 } }; });
  }
  update(dt: number, me: Mine | null, eye: THREE.Vector3, ground: (x: number, z: number) => number, out: boolean) {
    if ((this.t -= dt) < 0) {
      this.t = 1; if (me && this.team.known) { const k = `babies:${me.name}`, was = this.team.get<string[]>(k); if (me.ids.length && me.ids.join() !== was?.join()) this.team.put(k, me.ids); }
      for (const h of this.list) { const ids = me?.name === h.id ? me.ids : this.team.get<string[]>(`babies:${h.id}`) ?? [], s = ids.join(); if (s !== h.ids) { h.ids = s; h.p.set(ids); } h.yard.position.y = ground(h.yard.position.x, h.yard.position.z); }
    }
    for (const h of this.list) { const y = h.yard.position, d = Math.hypot(eye.x - y.x, eye.z - y.z), near = !!me && me.foot && me.name === h.id && Math.hypot(me.at.x - y.x, me.at.z - y.z) < 17 && Math.abs(me.at.y - y.y) < 2 && me.at.z > HOMES[h.id].z + ROOM.r + 1.5; h.p.away = !out || d > 130; h.p.update(dt, near ? { position: me!.at, facing: me!.facing } : h.yard, eye, false); }
  }
}
