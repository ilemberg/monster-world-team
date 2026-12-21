// Monsters strolling the square and sidewalks. They are solid: the child bumps into
// them, they wobble and look surprised, wait for the child to pass, then carry on.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
// @ts-ignore
import { rng, lerp, faceTo } from '../world/v2/core.js';
import type { R } from '../engine/physics';

type World = InstanceType<R['World']>;

export interface Walker {
  m: any; r: number; // body radius
  name: string;
  /** in a pie duel: stands still and the duel poses it */
  duel?: boolean;
  kind: 'ring' | 'line';
  // ring walkers circle the fountain; line walkers pace a sidewalk
  ring?: { r: number; a: number; dir: number; sp: number };
  line?: { x0: number; z0: number; x1: number; z1: number; s: number; sp: number; fwd: boolean };
  body: InstanceType<R['RigidBody']>;
  pos: THREE.Vector3; yaw: number; go: number; bump: number; hop: number; ph: number;
}

export function buildCrowd(scene: THREE.Scene, RAPIER: R, world: World) {
  const cr = rng(5);
  const cols = [0xff7a59, 0x7fd8ff, 0xb388ff, 0xff9ecb, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xfda4af, 0x93c5fd];
  const shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['horns', 'antenna', 'ears', 'tuft', 'fin', 'spikes', 'floppy', 'stalks'];
  const pats = ['spots', 'stripes', 'patches', 'scales', undefined], tails = ['cone', 'fluff', 'devil', 'dino', 'fish'];
  const accs = [undefined, 'scarf', 'cap', undefined, 'bowtie', 'headband', undefined], teeth = ['one', 'under', undefined, 'fang', 'grin'], iris = [0x3a2a1a, 0x1c7ed6, 0x2f9e44, 0xe8590c, 0x7048e8];
  const randomMonster = (c: number, i: number, sz: number): any => makeMonster({ color: c, shape: shapes[i % 6], eyes: 1 + (i % 3), top: tops[(i * 3 + 1) % 8], pattern: pats[i % 5], tail: tails[(i * 2) % 5], acc: tops[(i * 3 + 1) % 8] === 'stalks' ? 'bowtie' : accs[i % 7], fur: i % 3 === 0, gloss: i % 3 === 1, teeth: teeth[i % 5], iris: iris[i % 5], size: sz });

  const NAMES = ['Bloop', 'Wobble', 'Fizz', 'Snorkel', 'Muffin', 'Pickle', 'Noodle', 'Zuzu', 'Bonk', 'Jelly', 'Mumble', 'Squish', 'Doodle', 'Puddles', 'Gloop', 'Waffle', 'Biscuit', 'Sprout', 'Tumble', 'Boing', 'Nibbles', 'Gumdrop', 'Fuzzle'];
  const all: Walker[] = [];
  const add = (m: any, w: Partial<Walker>) => {
    scene.add(m.g);
    const r = 0.62 * m.size;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    world.createCollider(RAPIER.ColliderDesc.capsule(0.35 * m.size, r), body);
    const it = { m, r, name: NAMES[all.length % NAMES.length], body, pos: new THREE.Vector3(), yaw: 0, go: 1, bump: 0, hop: 0, ph: cr() * 9, ...w } as Walker;
    all.push(it);
  };
  cols.forEach((c, i) => {
    const m = randomMonster(c, i, lerp(0.7, 1.1, cr()));
    add(m, { kind: 'ring', ring: { r: 10 + (i % 4) * 2.2, a: cr() * 6.28, dir: i % 2 ? 1 : -1, sp: lerp(0.9, 1.4, cr()) } });
  });
  [[-150, 7.3, -34, 7.3], [-60, -7.3, -170, -7.3], [-120, 7.9, -40, 7.9], [-36, -7.6, -110, -7.6], [-90, 6.9, -150, 6.9], [7.3, -40, 7.3, -130], [-3.6, 84, -3.6, 50], [3.4, 52, 3.4, 86], [-7.4, -120, -7.4, -36], [40, 7.4, 120, 7.4], [-6.9, 36, -6.9, 78], [-48, -7.2, -130, -7.2]].forEach((w, i) => {
    const m = randomMonster(cols[(i * 3 + 2) % cols.length], i + 4, lerp(0.75, 1.15, cr()));
    const len = Math.hypot(w[2] - w[0], w[3] - w[1]);
    add(m, { kind: 'line', line: { x0: w[0], z0: w[1], x1: w[2], z1: w[3], s: cr() * len, sp: lerp(1.1, 1.7, cr()), fwd: true } });
  });

  const tmp = new THREE.Vector3();
  let t = 0;
  function update(dt: number, player: THREE.Vector3, playerVel: THREE.Vector3, onBump: (w: Walker, strength: number) => void, reach = 0) {
    t += dt;
    for (const w of all) {
      if (w.duel) continue;
      // where it wants to go next
      let nx: number, nz: number, yaw: number;
      if (w.kind === 'ring') {
        const g = w.ring!, a = g.a + (g.dir * g.sp * dt * w.go) / g.r;
        nx = Math.cos(a) * g.r; nz = Math.sin(a) * g.r;
        yaw = Math.atan2(-Math.sin(a) * g.dir, Math.cos(a) * g.dir);
      } else {
        const L = w.line!, len = Math.hypot(L.x1 - L.x0, L.z1 - L.z0);
        let s = L.s + (L.fwd ? 1 : -1) * L.sp * dt * w.go;
        if (s > len) { s = len; L.fwd = false; } else if (s < 0) { s = 0; L.fwd = true; }
        const u = s / len;
        nx = lerp(L.x0, L.x1, u); nz = lerp(L.z0, L.z1, u);
        yaw = faceTo(L.x0, L.z0, L.x1, L.z1) + (L.fwd ? 0 : Math.PI);
      }
      // stop when the child is in the way, a little ahead
      const dx = player.x - w.pos.x, dz = player.z - w.pos.z, dist = Math.hypot(dx, dz);
      const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const blocked = dist < w.r + 1.6 + reach * 1.5 && ahead > -0.2 - reach && Math.abs(player.y - w.pos.y) < 1.5;
      w.go += ((blocked ? 0 : 1) - w.go) * Math.min(1, dt * (blocked ? 10 : 2));
      if (w.kind === 'ring') {
        const g = w.ring!; g.a += (g.dir * g.sp * dt * w.go) / g.r;
        w.pos.set(Math.cos(g.a) * g.r, 0, Math.sin(g.a) * g.r);
      } else {
        const L = w.line!, len = Math.hypot(L.x1 - L.x0, L.z1 - L.z0);
        L.s = Math.min(len, Math.max(0, L.s + (L.fwd ? 1 : -1) * L.sp * dt * w.go));
        const u = L.s / len; w.pos.set(lerp(L.x0, L.x1, u), 0, lerp(L.z0, L.z1, u));
      }
      // bump: the child touched it
      const touch = dist < w.r + 0.42 + reach && Math.abs(player.y - w.pos.y) < 1.6;
      if (touch && w.bump <= 0) {
        const strength = Math.min(1, 0.35 + Math.hypot(playerVel.x, playerVel.z) / 8);
        w.bump = 1.1; w.hop = 0.18 * strength + 0.06;
        onBump(w, strength);
      }
      w.bump = Math.max(0, w.bump - dt);
      w.hop = Math.max(0, w.hop - dt * 0.6);
      // face the child while surprised or waiting, otherwise face the walk direction
      const want = w.bump > 0 || w.go < 0.5 ? Math.atan2(dx, dz) : yaw;
      let d = want - w.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      w.yaw += d * Math.min(1, dt * 6);
      w.m.g.position.copy(w.pos);
      w.m.g.rotation.y = w.yaw;
      w.body.setNextKinematicTranslation({ x: w.pos.x, y: w.pos.y + 0.35 * w.m.size + w.r, z: w.pos.z });
      const walkHop = Math.abs(Math.sin(t * 5.2 + w.ph)) * 0.18 * w.go;
      const b = w.bump;
      poseMonster(w.m, t + 100, {
        hop: walkHop + (b > 0.75 ? Math.sin((1.1 - b) / 0.35 * Math.PI) * w.hop : 0),
        squash: b > 0.9 ? (b - 0.9) * 2.5 : 0,
        lean: b > 0 ? -0.25 * b : 0,
        emo: b > 0 ? 'wow' : w.go < 0.5 ? 'think' : 'happy',
        lookAt: w.go < 0.5 || b > 0 ? [player.x, player.y + 1.3, player.z] : undefined,
      });
    }
    void tmp;
  }
  /** Something startling nearby (a honk): everyone close jumps and looks. */
  function startle(at: THREE.Vector3, r: number) {
    for (const w of all) if (w.bump <= 0 && Math.hypot(w.pos.x - at.x, w.pos.z - at.z) < r) { w.bump = 1.1; w.hop = 0.3; }
  }
  return { update, all, startle };
}
