// Ninja monsters: every minute or so one shows up near the child. They pop out of a puff of
// smoke and shout BOO, or come climbing down a wall, or roll past in a row. It is all a joke:
// they laugh, wait for a high five, run up the nearest wall and vanish.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { FollowCam } from '../engine/camera';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

export interface NinjaTools {
  sp: Sparkles; fx: Particles; player: Player; cam: FollowCam;
  buildings: any[]; groundAt: (x: number, z: number) => number | null;
  /** can a ninja stand here (not in a wall, not in the water)? */
  free: (x: number, z: number) => boolean;
  startle: (at: THREE.Vector3, r: number) => void; onFive: () => void;
}
interface Wall { x: number; z: number; nx: number; nz: number; H: number }
/** one thing a ninja does; `f(u, dt)` gets 0..1 */
interface Step { dur: number; begin?: () => void; f?: (u: number, dt: number) => void }
interface Ninja { m: any; g: THREE.Group; q: Step[]; t: number; on: boolean; pose: any; climb: number; roll: number; stride: number; five: boolean; name: string; tails: THREE.Object3D }

export const LOOKS = [
  { name: 'Shadow', color: 0x3a3f63, band: 0xff4d5e, shape: 'round', eyes: 2 },
  { name: 'Sneaky', color: 0x2f5d57, band: 0xffc928, shape: 'egg', eyes: 1 },
  { name: 'Flip', color: 0x5a3a63, band: 0x4dd6ff, shape: 'pear', eyes: 2 },
];
const BOO = ['BOO!', 'Surprise!', 'Hi-yah! Got you!', 'Peekaboo!', 'Booga booga!'];
const LAUGH = ['Hee hee! You jumped!', 'Ha ha! Ninja wins! High five?', 'You didn\'t see me! High five!', 'I am as quiet as a mouse! High five?', 'That was so funny! High five!'];
const FIVE = ['Yeah! Ninja friends!', 'Woo! Nice one!', 'You would make a great ninja!'];
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

/** One ninja: a small round monster in the dark with a headband, its two tails and a belt. */
export function makeNinja(l: (typeof LOOKS)[number]) {
  const m = makeMonster({ color: l.color, shape: l.shape, eyes: l.eyes, top: 'none', size: 0.62, belly: 0x23263f, teeth: 'grin' }), y = m.eyeY ?? 1.2, r = 0.8;
  new Kit().add(new THREE.TorusGeometry(r * 0.78, 0.09, 8, 28), l.band, 0, y + 0.36, -0.02, { rx: Math.PI / 2, sy: 0.96, sz: 1.5 }).add(new THREE.TorusGeometry(r * 1.0, 0.07, 8, 28), l.band, 0, 0.52, 0, { rx: Math.PI / 2, sy: 0.95 }).ball(0.13, 0xfff3dc, 0, 0.52, r * 0.98).mesh(m.inner);
  const tails = new THREE.Group(); tails.position.set(0, y + 0.36, -r * 0.74); m.inner.add(tails);
  new Kit().ball(0.12, l.band, 0, 0, 0).box(0.14, 0.62, 0.04, l.band, -0.12, -0.28, -0.12, { rx: 0.5, rz: -0.25 }).box(0.14, 0.5, 0.04, l.band, 0.12, -0.22, -0.12, { rx: 0.6, rz: 0.3 }).mesh(tails);
  m.g.visible = false; return { m, tails };
}

export class Ninjas {
  group = new THREE.Group();
  private list: Ninja[] = [];
  private nextIn = 25;
  private kind = 0;
  private t = 0;
  private wowT = 0; private wow = { emo: 'wow', hop: 0 };
  private u: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'High five', use: () => this.highFive() };

  constructor(scene: THREE.Scene, private k: NinjaTools) {
    scene.add(this.group); this.group.name = 'ninjas';
    for (const l of LOOKS) { const { m, tails } = makeNinja(l); this.group.add(m.g); this.list.push({ m, g: m.g, q: [], t: 0, on: false, pose: {}, climb: 0, roll: 0, stride: 0, five: false, name: l.name, tails }); }
  }
  get active() { return this.list.some((n) => n.on); }

  private wall(p: THREE.Vector3, far: number, near = 0): Wall | null {
    let best: Wall | null = null, bd = far;
    for (const b of this.k.buildings) {
      if (p.x < b.x0 - far || p.x > b.x1 + far || p.z < b.z0 - far || p.z > b.z1 + far) continue;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if ((nx > 0 && p.x < b.x1) || (nx < 0 && p.x > b.x0) || (nz > 0 && p.z < b.z1) || (nz < 0 && p.z > b.z0)) continue; // the wall has to face us
        const x = nx ? (nx > 0 ? b.x1 : b.x0) : Math.max(b.x0 + 1.5, Math.min(b.x1 - 1.5, p.x)), z = nz ? (nz > 0 ? b.z1 : b.z0) : Math.max(b.z0 + 1.5, Math.min(b.z1 - 1.5, p.z));
        const d = Math.hypot(x - p.x, z - p.z); if (d < bd && d > near) { bd = d; best = { x, z, nx, nz, H: b.H }; }
      }
    }
    return best;
  }
  private y(x: number, z: number, or: number) { return this.k.groundAt(x, z) ?? or; }
  private smoke(p: THREE.Vector3) { for (const c of [0xffffff, 0xd9d4ff, 0xb9b2e6]) { this.k.fx.dust(p, 1, c); this.k.fx.dust(p.clone().setY(p.y + 0.7), 0.9, c); } this.k.sp.burst(p.clone().setY(p.y + 0.7), 14, [0xb9b2ff, 0xffffff, 0xff8fd0], 3, 0.1, -1); }
  private lookAtKid(n: Ninja) { const k = this.k.player.position; n.g.rotation.y = Math.atan2(k.x - n.g.position.x, k.z - n.g.position.z); }

  // ---------- the moves ----------
  private appear(n: Ninja, p: THREE.Vector3): Step { return { dur: 0.35, begin: () => { n.g.position.copy(p); n.g.visible = true; n.climb = 0; n.roll = 0; this.smoke(p); this.lookAtKid(n); }, f: (u) => { n.g.scale.setScalar(n.m.size * (0.3 + 0.7 * u)); } }; }
  private boo(n: Ninja): Step {
    return { dur: 1.1, begin: () => { say(pick(BOO), monsterVoice(n.m.seed * 3, 0.6)); this.wowT = 0.9; this.k.player.act = this.wow; this.k.cam.kick(0.05, 0.25); this.k.startle(n.g.position, 7); }, f: (u) => { this.lookAtKid(n); this.wow.hop = Math.max(0, Math.sin(Math.min(1, u * 2.4) * Math.PI)) * 0.35; n.pose = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(u * Math.PI * 2)) * 0.5 }; } };
  }
  private giggle(n: Ninja, dur = 5): Step { return { dur, begin: () => { say(pick(LAUGH), monsterVoice(n.m.seed * 3, 0.6)); n.five = true; }, f: (u) => { this.lookAtKid(n); n.pose = { emo: 'laugh', waveR: 1, hop: Math.abs(Math.sin(this.t * 7)) * 0.08, talk: u < 0.35 ? 1 : 0 }; if (u >= 1) n.five = false; } }; }
  private run(n: Ninja, to: () => THREE.Vector3, speed = 8, roll = false): Step {
    let a = new THREE.Vector3(), b = new THREE.Vector3(); const st: Step = { dur: 1, begin: () => { a = n.g.position.clone(); b = to(); st.dur = Math.max(0.1, a.distanceTo(b) / speed); n.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); },
      f: (u, dt) => { const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; n.g.position.set(x, this.y(x, z, a.y + (b.y - a.y) * u), z); n.stride += dt * speed * 2.2; n.roll = roll ? u * Math.round(a.distanceTo(b) / 3) * Math.PI * 2 : 0; n.pose = { emo: 'happy', step: n.stride, lean: roll ? 0 : 0.3 }; if (Math.random() < dt * 8) this.k.fx.dust(n.g.position, 0.25); } };
    return st;
  }
  private climbStep(n: Ninja, w: Wall, y0: number, y1: number, speed = 6): Step {
    return { dur: Math.abs(y1 - y0) / speed, begin: () => { n.climb = 1; n.g.rotation.y = Math.atan2(-w.nx, -w.nz); }, f: (u, dt) => { n.stride += dt * 14; n.g.position.set(w.x + w.nx * 0.62, y0 + (y1 - y0) * u, w.z + w.nz * 0.62); n.pose = { emo: 'happy' }; } };
  }
  private flip(n: Ninja, to: () => THREE.Vector3, dur = 0.8, h = 1.5): Step {
    let a = new THREE.Vector3(), b = new THREE.Vector3();
    return { dur, begin: () => { a = n.g.position.clone(); b = to(); n.climb = 0; }, f: (u) => { n.g.position.lerpVectors(a, b, u); n.g.position.y = a.y + (b.y - a.y) * u * u + Math.sin(u * Math.PI) * h; n.roll = u * Math.PI * 2; if (u >= 1) { n.roll = 0; this.k.fx.dust(n.g.position, 0.8); } n.pose = { emo: 'laugh', cheer: 0.6 }; } };
  }
  private vanish(n: Ninja): Step { return { dur: 0.05, begin: () => { this.smoke(n.g.position); n.g.visible = false; } }; }
  /** up the nearest wall and away, or a spin and gone when there is no wall about */
  private leave(n: Ninja): Step[] {
    const w = this.wall(n.g.position, 34);
    if (!w) return [{ dur: 0.9, f: (u) => { n.g.rotation.y += 0.5; n.pose = { emo: 'laugh', cheer: 1, hop: u * 0.6 }; } }, this.vanish(n)];
    const foot = new THREE.Vector3(w.x + w.nx * 0.7, 0, w.z + w.nz * 0.7);
    return [this.run(n, () => foot, 9), this.climbStep(n, w, 0.1, Math.min(w.H - 0.5, 13), 7), { dur: 0.9, begin: () => say('Bye bye!', monsterVoice(n.m.seed * 3, 0.6)), f: () => { n.pose = { emo: 'laugh', waveL: 1 }; } }, this.vanish(n)];
  }
  private go(n: Ninja, ...steps: Step[]) { n.on = true; n.five = false; n.t = 0; n.q = steps; steps[0].begin?.(); }

  /** Somebody shows up. `kind`: 0 pops out in front, 1 comes down a wall, 2 all three roll past. */
  start(kind = this.kind++ % 3): boolean {
    const p = this.k.player.position, f = this.k.player.facing;
    const at = (d: number, a: number) => { const x = p.x + Math.sin(f + a) * d, z = p.z + Math.cos(f + a) * d; if (!this.k.free(x, z)) return null; const y = this.k.groundAt(x, z); return y == null || Math.abs(y - p.y) > 2.2 ? null : new THREE.Vector3(x, y, z); };
    const front = at(3.4, 0.6) ?? at(3.4, -0.6) ?? at(3.2, 0) ?? at(3, 1.5) ?? at(3, -1.5);
    if (!front) return false;
    const n = this.list[(Math.random() * 3) | 0], w = this.wall(p.clone().add(new THREE.Vector3(Math.sin(f) * 17, 0, Math.cos(f) * 17)), 14) ?? this.wall(p, 30, 5); // a wall the child is looking at, if there is one
    if (kind === 1 && w) {
      const y = Math.min(w.H - 0.5, 6), foot = new THREE.Vector3(w.x + w.nx * 0.62, y, w.z + w.nz * 0.62);
      this.go(n, { dur: 0.7, begin: () => { n.g.position.copy(foot); n.g.visible = true; n.g.scale.setScalar(n.m.size); n.climb = 1; n.g.rotation.y = Math.atan2(-w.nx, -w.nz); this.smoke(foot); say('Psst! Up here!', monsterVoice(n.m.seed * 3, 0.6)); }, f: () => { n.pose = { emo: 'happy', waveR: 1 }; } }, this.climbStep(n, w, y, 2.6, 5),
        this.flip(n, () => { const x = foot.x + w.nx * 2.5, z = foot.z + w.nz * 2.5; return new THREE.Vector3(x, this.y(x, z, p.y), z); }),
        this.run(n, () => { const k = this.k.player.position, d = n.g.position.clone().sub(k).setY(0); const L = Math.max(0.1, d.length()); return k.clone().addScaledVector(d, Math.min(1, 2.4 / L)); }, 9), this.boo(n), this.giggle(n), { dur: 0.01, f: () => {} });
      return true;
    }
    if (kind === 2) {
      const a = at(9, 0.75) ?? at(6, 0.9), b = at(9, -0.75) ?? at(6, -0.9);
      if (a && b) {
        this.list.forEach((x, i) => this.go(x, { dur: 0.01 + i * 0.55 }, this.appear(x, a), this.run(x, () => b, 6.5, true), { dur: 1.8, begin: () => { if (i === 0) say('Ninja roll! Hi-yah!', monsterVoice(x.m.seed * 3, 0.6)); }, f: () => { this.lookAtKid(x); x.pose = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(this.t * 8 + i)) * 0.3 }; } }));
        return true;
      }
    }
    this.go(n, this.appear(n, front), this.boo(n), this.giggle(n));
    return true;
  }
  private highFive() {
    const n = this.list.find((x) => x.five); if (!n) return;
    n.five = false; const mid = n.g.position.clone().lerp(this.k.player.position, 0.5); mid.y += 1.5;
    this.k.sp.burst(mid, 34, undefined, 4, 0.12, -2); this.k.player.act = { emo: 'laugh', cheer: 1, hop: 0 }; this.wowT = 0.8;
    say(pick(FIVE), monsterVoice(n.m.seed * 3, 0.6)); this.k.onFive();
    n.q = [{ dur: 1.2, f: (u) => { this.lookAtKid(n); n.pose = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(u * 9)) * 0.4 }; } }]; n.t = 0;
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    for (const n of this.list) if (n.on && n.five) { const d = Math.hypot(n.g.position.x - p.x, n.g.position.z - p.z); if (d < this.u.reach && Math.abs(n.g.position.y - p.y) < 2) { this.u.p.copy(n.g.position).setY(n.g.position.y + 2.1); return { u: this.u, d: d - 0.6 }; } }
    return null;
  }
  /** `ok`: the child is walking about outside with nothing else going on. */
  update(dt: number, ok: boolean) {
    this.t += dt;
    if (this.wowT > 0) { this.wowT -= dt; if (this.wowT <= 0 && this.k.player.act && (this.k.player.act === this.wow || this.k.player.act.cheer === 1 && this.k.player.act.hop === 0)) this.k.player.act = null; }
    if (ok && !this.active) { this.nextIn -= dt; if (this.nextIn <= 0) this.nextIn = this.start() ? 40 + Math.random() * 35 : 5; }
    if (!ok && this.active && this.wowT <= 0) for (const n of this.list) if (n.on) { if (n.g.visible) this.smoke(n.g.position); n.g.visible = false; n.on = false; n.five = false; }
    for (const n of this.list) {
      if (!n.on) continue;
      const s = n.q[0]; n.t += dt; s.f?.(Math.min(1, n.t / s.dur), dt);
      if (n.t >= s.dur) {
        n.q.shift(); n.t = 0;
        if (!n.q.length) { if (n.g.visible) n.q = this.leave(n); else { n.on = false; continue; } }
        n.q[0].begin?.();
      }
      n.m.inner.rotation.order = 'YXZ';
      poseMonster(n.m, this.t, n.pose);
      if (n.climb) for (let i = 0; i < 2; i++) { const a = Math.sin(n.stride + i * Math.PI), sd = i ? 1 : -1; n.m.arms[i].rotation.set(-1.2, 0, sd * (2.1 + a * 0.45)); n.m.feet[i].position.y = 0.15 + a * 0.16; }
      if (n.roll) { n.m.inner.rotation.x = n.roll; n.m.inner.position.y += 0.7 * (1 - Math.cos(n.roll)); n.m.inner.position.z -= Math.sin(n.roll) * 0.7; }
      n.tails.rotation.x = -0.4 + Math.sin(this.t * 9) * 0.25; 
    }
  }
}
