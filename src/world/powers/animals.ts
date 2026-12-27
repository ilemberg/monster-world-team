// Animal friend: two animals of the wild come running, one for each player. From then on they are ridden like any other
// animal, as long as the magic lasts; then they go home. No bird comes: that would be flying without end.
import * as THREE from 'three';
import { Power, V, pick, type Hand } from './tools';
import type { Critter } from '../wild';
import type { Usable } from '../interiors';
import { heightAt } from '../terrain';
import { say } from '../../audio/voice';
import { sfx } from '../../audio/sfx';

const FAST = 15, /** seconds they wait */ WAIT = 40;
interface Guest { c: Critter; i: number; to: THREE.Vector3; home: THREE.Vector3; t: number; here: boolean; name: string; /** how long it can be ridden, and was */ secs: number; rode: number }
export class Animals extends Power {
  private guests: Guest[] = []; private cool = 0; private u: Usable = { p: V(), reach: 4, verb: () => 'Ride', use: () => {} };
  constructor(...a: ConstructorParameters<typeof Power>) { super(...a); this.k.team.on('pw:call', (l: number[][], f) => { for (const [i, x, z, fx, fz, mine, secs] of l) this.come(i, x, z, fx, fz, mine ? f.name : this.k.team.me.name, secs); if (this.k.mates.near.some((m) => m.f.id === f.id)) this.k.ui.toast(`🐾 ${f.name} called an animal for you!`, 3); }); }
  /** free flat ground */
  private ok(x: number, z: number, y: number) { const g = this.k.below(x, y + 3, z), w = this.k.water(x, z); return Math.abs(g - heightAt(x, z)) < 0.35 && Math.abs(g - y) < 3 && (w == null || g > w); }
  step(dt: number, h: Hand) {
    this.cool -= dt; this.on = false; if (!h.press || this.cool > 0) return; const p = this.p, f = this.k.player.facing; const spots: number[][] = [], out: number[][] = []; for (const r of [4.5, 6, 8]) for (let i = 0; i < 12 && spots.length < 2; i++) { const a = f + (i % 2 ? -1 : 1) * (0.5 + (i >> 1) * 0.5), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!this.ok(x, z, p.y) || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4)) continue; let d = 34; while (d > 0 && !this.ok(x + Math.sin(a) * d, z + Math.cos(a) * d, p.y)) d -= 3; spots.push([x, z, x + Math.sin(a) * Math.max(0, d), z + Math.cos(a) * Math.max(0, d)]); }
    if (spots.length < 2) { this.k.ui.toast('🐾 The animals need more room. Go to an open place on the ground!', 3.2); this.cool = 1; return; } this.cool = 4; sfx('whistle', { at: p }); say(pick(['Here, friends!', 'Come to me!', 'Who wants to play?']), { pitch: 1.35, rate: 1 });
    const C = this.k.wild.critters, busy = (i: number) => C[i].ridden || C[i].flying || this.guests.some((g) => g.i === i && !!g.c.ridden), free = C.map((_, i) => i).filter((i) => C[i].rideable && !C[i].flyer && !busy(i) && C[i].kind !== 'snailcorn'), a = pick(free), b = pick(free.filter((i) => C[i].kind !== C[a]?.kind)) ?? pick(free.filter((i) => i !== a)); if (a == null || b == null) return;
    [a, b].forEach((i, n) => { const s = spots[n].map((v) => Math.round(v * 10) / 10); out.push([i, ...s, n ? 0 : 1, this.secs]); }); this.cost = 1; const other = [...this.k.team.friends.values()][0]?.name ?? ''; for (const [i, x, z, fx, fz, mine] of out) this.come(i, x, z, fx, fz, mine ? this.k.team.me.name : other, this.secs); this.k.team.tell('pw:call', out);
  }
  private come(i: number, x: number, z: number, fx: number, fz: number, name: string, secs: number) {
    const c = this.k.wild.critters[i]; if (!c || c.ridden || c.flying) return; const old = this.guests.find((g) => g.i === i), home = old?.home ?? c.home.clone(); this.guests = this.guests.filter((g) => g !== old && (g.name !== name || g.c.ridden || (this.leave(g), false)));
    c.g.position.set(fx, heightAt(fx, fz), fz); c.facing = Math.atan2(x - fx, z - fz); c.home.set(x, heightAt(x, z), z); c.target = V(x, 0, z); c.idleT = 9; this.guests.push({ c, i, to: V(x, 0, z), home, t: 0, here: false, name, secs, rode: 0 }); this.k.sp.burst(V(fx, heightAt(fx, fz) + 1, fz), 13, [0x8fe07a, 0xffffff], 4, 0.14, -2);
  }
  private leave(g: Guest) { const c = g.c, q = c.g.position; this.k.sp.burst(V(q.x, q.y + 1, q.z), 13, [0x8fe07a, 0xffffff, 0xffe14d], 4, 0.14, -1); c.home.copy(g.home); c.g.position.copy(g.home); c.target = null; c.idleT = 3; }
  /** the button beside one of them: no petting first, it came to be ridden */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    let b: { g: Guest; d: number } | null = null; for (const g of this.guests) { const c = g.c; if (c.ridden || c.flying) continue; const q = c.g.position, d = Math.hypot(q.x - p.x, q.z - p.z) - c.size * 0.9; if (d < this.u.reach && Math.abs(q.y - p.y) < 3 && (!b || d < b.d)) b = { g, d }; } if (!b) return null; const { g, d } = b; this.u.p.copy(g.c.g.position).setY(g.c.g.position.y + g.c.saddle + 1.2); this.u.name = g.c.name; this.u.verb = () => g.c.flyer ? 'Fly' : 'Ride'; this.u.use = () => this.k.wild.onRide?.(g.c); return { u: this.u, d: Math.min(d, 1) };
  }
  always(dt: number) {
    this.guests = this.guests.filter((g) => { const c = g.c, q = c.g.position; if (c.ridden || c.flying) { g.t = 0; g.here = true; const me = this.k.wild.riding === c; g.rode += dt; if (me && g.rode > g.secs) { if (g.rode - dt <= g.secs) this.k.ui.toast(`🐾 ${c.name} has to go home now. Bye-bye!`, 3); this.k.offAnimal(); } return true; }
      if (g.rode > g.secs) { this.leave(g); return false; } g.t += dt;
      if (!g.here) { const dx = g.to.x - q.x, dz = g.to.z - q.z, d = Math.hypot(dx, dz); if (d < 1 || g.t > 6) { g.here = true; c.happyT = 1; } else { const s = Math.min(d, FAST * dt); c.facing = Math.atan2(dx, dz); q.x += dx / d * s; q.z += dz / d * s; q.y = heightAt(q.x, q.z); c.g.rotation.y = c.facing; c.moveSpeed = FAST; } return true; }
      c.target = null; c.idleT = 2; c.likeT = 0; { const u = 1 - Math.exp(-dt * 6); q.x += (g.to.x - q.x) * u; q.z += (g.to.z - q.z) * u; q.y = heightAt(q.x, q.z); } // they wait right here, in both games on the same spot
      const far = Math.min(q.distanceTo(this.k.player.mesh.position), ...this.k.mates.near.map((m) => m.pos.distanceTo(q))) > 45; if (g.t > WAIT || far && g.t > 25) { this.leave(g); return false; } return true; });
  }
}
