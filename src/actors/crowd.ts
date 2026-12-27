// Monsters strolling the square and sidewalks. They are solid: the child bumps into
// them, they wobble and look surprised, wait for the child to pass, then carry on.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
// @ts-ignore
import { rng, lerp, faceTo } from '../world/v2/core.js';
import type { R } from '../engine/physics';
import { TOYS } from '../world/cityFun';
import { dressFor, actPose, animateProp } from './life';
import { standIn } from './bake';

/** Where the child is, for everything that gathers round it (`unseen`: nobody is looking there just now). */
export interface Gather { x: number; z: number; /** just arrived from far away: everything may move at once */ fresh: boolean; unseen: (x: number, y: number, z: number) => boolean }

type World = InstanceType<R['World']>;

export interface Walker {
  m: any; r: number; // body radius
  name: string;
  /** in a pie duel: stands still and the duel poses it */
  duel?: boolean;
  /** the friend plays with it: it stands still */ held?: boolean;
  /** the friend's browser says where it walks (net/street.ts): there, this way, so fast; `t` = seconds since */ led?: { x: number; z: number; yaw: number; v: number; t: number } | null; /** waits for a moment when nobody looks */ late?: number;
  kind: 'ring' | 'line' | 'route' | 'spot';
  // ring walkers circle the fountain; line walkers pace a sidewalk
  ring?: { r: number; a: number; dir: number; sp: number };
  line?: { x0: number; z0: number; x1: number; z1: number; s: number; sp: number; fwd: boolean };
  body: InstanceType<R['RigidBody']>;
  pos: THREE.Vector3; yaw: number; go: number; bump: number; hop: number; ph: number;
  /** route walkers go round their block's sidewalk and now and then stop to do their thing */
  route?: { pts: [number, number][]; i: number; sp: number; doing: number; next: number; /** a sidewalk with something in the way on one side: there and back again */ open?: boolean; dir?: number; loop?: Loop };
  /** spot monsters stay put doing their thing (chatting, juggling, music, painting, playing catch) */
  spot?: { x: number; y: number; z: number; yaw: number };
  /** what this monster does (life.ts props and poses) */
  act?: Act; prop?: THREE.Group; buddy?: Walker; dog?: { m: any; pos: THREE.Vector3; yaw: number };
  /** the whole monster as one shape, for when it is far away */ far?: THREE.Mesh;
  /** a silly moment in progress (fart, dance, wobble, flop, bounce), and seconds until the next one */
  /** floating up in the spaceship's beam (metres) */
  lift?: number;
  /** a snowball in the face: it laughs, then throws one back (seconds since it was hit; `arm` is the throwing arm) */
  snow?: { t: number; back: boolean; arm: number; /** it was water: no snow on its nose */ wet?: boolean } | null;
  silly?: { kind: Silly; t: number; dur: number; puffed?: boolean } | null; sillyIn?: number;
}
/** a way round a block's sidewalk */
interface Loop { pts: [number, number][]; x: number; z: number; most: number; open?: boolean; bad?: boolean }
export type Silly = 'fart' | 'dance' | 'wobble' | 'flop' | 'bounce';
export type Act = 'broom' | 'paper' | 'phone' | 'window' | 'icecream' | 'bags' | 'jog' | 'skate' | 'dog' | 'balloon' | 'chat' | 'juggle' | 'guitar' | 'paint' | 'catch';
const PAUSES: Act[] = ['broom', 'paper', 'phone', 'window', 'icecream', 'bags', 'dog', 'balloon'];
const ACT_SPEED: Partial<Record<Act, number>> = { jog: 3.4, skate: 5.2, dog: 1.3, bags: 1.1 };
const SILLY_DUR: Record<Silly, number> = { fart: 1.8, dance: 2.4, wobble: 1.6, flop: 2.2, bounce: 1.8 };

export function buildCrowd(scene: THREE.Scene, RAPIER: R, world: World, buildings: { x0: number; z0: number; x1: number; z1: number }[] = []) {
  const cr = rng(5);
  const cols = [0xff7a59, 0x7fd8ff, 0xb388ff, 0xff9ecb, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xfda4af, 0x93c5fd];
  const shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['horns', 'antenna', 'ears', 'tuft', 'fin', 'spikes', 'floppy', 'stalks'];
  const pats = ['spots', 'stripes', 'patches', 'scales', undefined], tails = ['cone', 'fluff', 'devil', 'dino', 'fish'];
  const accs = [undefined, 'scarf', 'cap', undefined, 'bowtie', 'headband', undefined], teeth = ['one', 'under', undefined, 'fang', 'grin'], iris = [0x3a2a1a, 0x1c7ed6, 0x2f9e44, 0xe8590c, 0x7048e8];
  const randomMonster = (c: number, i: number, sz: number): any => makeMonster({ color: c, shape: shapes[i % 6], eyes: 1 + (i % 3), top: tops[(i * 3 + 1) % 8], pattern: pats[i % 5], tail: tails[(i * 2) % 5], acc: tops[(i * 3 + 1) % 8] === 'stalks' ? 'bowtie' : accs[i % 7], fur: i % 3 === 0, gloss: i % 3 === 1, teeth: teeth[i % 5], iris: iris[i % 5], size: sz });

  const NAMES = ['Bloop', 'Wobble', 'Fizz', 'Snorkel', 'Muffin', 'Pickle', 'Noodle', 'Zuzu', 'Bonk', 'Jelly', 'Mumble', 'Squish', 'Doodle', 'Puddles', 'Gloop', 'Waffle', 'Biscuit', 'Sprout', 'Tumble', 'Boing', 'Nibbles', 'Gumdrop', 'Fuzzle'];
  const all: Walker[] = [], loops: Loop[] = [];
  const add = (m: any, w: Partial<Walker>) => {
    scene.add(m.g);
    const r = 0.62 * m.size;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    world.createCollider(RAPIER.ColliderDesc.capsule(0.35 * m.size, r), body);
    const it = { m, r, name: NAMES[all.length % NAMES.length], body, pos: new THREE.Vector3(), yaw: 0, go: 1, bump: 0, hop: 0, ph: cr() * 9, ...w } as Walker;
    all.push(it);
  };
  cols.slice(0, 2).forEach((c, i) => { // only two at the fountain: the others live all over the town
    const m = randomMonster(c, i, lerp(0.7, 1.1, cr()));
    add(m, { kind: 'ring', ring: { r: 7.2 + i * 1.6, a: cr() * 6.28, dir: i % 2 ? 1 : -1, sp: lerp(0.9, 1.4, cr()) } });
  });
  [[-150, 7.3, -34, 7.3], [-60, -7.3, -170, -7.3], [-120, 7.9, -40, 7.9], [-36, -7.6, -110, -7.6], [-90, 6.9, -150, 6.9], [7.3, -40, 7.3, -130], [-3.6, 84, -3.6, 50], [3.4, 52, 3.4, 86], [-7.4, -120, -7.4, -36], [40, 7.4, 120, 7.4], [-6.9, 36, -6.9, 78], [-48, -7.2, -130, -7.2]].filter((_, i) => i === 0 || i === 5 || i === 7).forEach((w, i) => {
    const m = randomMonster(cols[(i * 3 + 2) % cols.length], i + 4, lerp(0.75, 1.15, cr()));
    const len = Math.hypot(w[2] - w[0], w[3] - w[1]);
    add(m, { kind: 'line', line: { x0: w[0], z0: w[1], x1: w[2], z1: w[3], s: cr() * len, sp: lerp(1.1, 1.7, cr()), fwd: true } });
  });

  // ---------- monsters with their own lives: round-the-block walkers and monsters busy in one spot ----------
  {
    const hw = (k: number) => (k === 0 ? 5 : 4);
    const blocks = new Map<string, [number, number]>();
    for (const b of buildings) { const i = Math.floor((b.x0 + b.x1) / 2 / 44), j = Math.floor((b.z0 + b.z1) / 2 / 44); if (i >= -5 && i < 5 && j >= -5 && j < 5 && !((i === -1 || i === 0) && (j === -1 || j === 0))) blocks.set(i + ',' + j, [i, j]); }
    // one block near the middle, then always the block furthest from the ones already chosen: the whole town gets its share
    const rest = [...blocks.values()].filter(([i, j]) => !TOYS.some((t) => t[1] === i && t[2] === j)), list: [number, number][] = [rest.splice(rest.findIndex(([i, j]) => i === -2 && j === 0), 1)[0]];
    for (const [i, j] of [...list, ...rest]) loops.push({ pts: [[i * 44 + hw(i) + 2, j * 44 + hw(j) + 2], [(i + 1) * 44 - hw(i + 1) - 2, j * 44 + hw(j) + 2], [(i + 1) * 44 - hw(i + 1) - 2, (j + 1) * 44 - hw(j + 1) - 2], [i * 44 + hw(i) + 2, (j + 1) * 44 - hw(j + 1) - 2]], x: i * 44 + 22, z: j * 44 + 22, most: 4 });
    for (const a of [1, -1]) for (const b of [1, -1]) loops.push({ pts: ([[28, 7.6], [37.6, 7.6], [37.6, 37.6], [7.6, 37.6], [7.6, 28], [20, 20]] as [number, number][]).map(([x, z]) => [x * a, z * b]), x: 22 * a, z: 22 * b, most: 2 }); // the four corners of the square
    for (let j = -5; j < 5; j++) for (const x of [50.2, 81.8]) loops.push({ pts: [[x, j * 44 + hw(j) + 3], [x, (j + 1) * 44 - hw(j + 1) - 3]], x, z: j * 44 + 22, most: 2, open: true }); // both banks of the river
    while (list.length < 16 && rest.length) { let bi = 0, bd = -1; rest.forEach((q, n) => { const d = Math.min(...list.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))); if (d > bd) { bd = d; bi = n; } }); list.push(rest.splice(bi, 1)[0]); }
    const acts: Act[] = ['broom', 'jog', 'dog', 'paper', 'skate', 'phone', 'bags', 'icecream', 'window', 'balloon', 'jog', 'dog', 'skate', 'broom', 'phone', 'paper', 'balloon', 'icecream'];
    list.forEach(([i, j], k) => {
      const x0 = i * 44 + hw(i) + 2.0, x1 = (i + 1) * 44 - hw(i + 1) - 2.0, z0 = j * 44 + hw(j) + 2.0, z1 = (j + 1) * 44 - hw(j + 1) - 2.0;
      const pts: [number, number][] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      if (k % 2) pts.reverse();
      const start = k % 4, act = acts[k % acts.length];
      const m = randomMonster(cols[(k * 5 + 1) % cols.length], k + 9, lerp(0.75, 1.1, cr()));
      add(m, { kind: 'route', act, route: { pts, i: (start + 1) % 4, sp: ACT_SPEED[act] ?? lerp(1.2, 1.6, cr()), doing: 0, next: 4 + cr() * 14 } });
      const w = all[all.length - 1]; w.pos.set(pts[start][0], 0, pts[start][1]);
    });
    // and more who have no block of their own: they walk wherever the child is (see `gather`)
    const more: Act[] = ['phone', 'jog', 'bags', 'skate', 'icecream', 'paper', 'balloon', 'dog', 'broom', 'jog', 'window', 'skate', 'phone', 'icecream', 'balloon', 'bags', 'paper', 'dog'];
    more.forEach((act, k) => { const L = loops[(k * 7 + 3) % loops.length], at = k % L.pts.length; add(randomMonster(cols[(k * 4 + 2) % cols.length], k + 52, lerp(0.72, 1.12, cr())), { kind: 'route', act, route: { pts: L.pts, i: (at + 1) % L.pts.length, sp: ACT_SPEED[act] ?? lerp(1.2, 1.6, cr()), doing: 0, next: 4 + cr() * 14, loop: L } }); all[all.length - 1].pos.set(L.pts[at][0], 0, L.pts[at][1]); });
    // busy spots: chatting pairs, a juggler and a musician on the park stage, a painter, two playing catch
    // near the street toys and at the three new parks, so there is somebody to play with everywhere
    const at = (n: number, dx = 6): [number, number] => { const [, i, j] = TOYS[n]; return [i * 44 + hw(i) + 2 + dx, j * 44 + hw(j) + 1.6]; };
    const spots: [number, number, number, number, Act][] = [
      [-1.4, 0.5, 103.5, 0.3, 'juggle'], [4.2, 0.5, 104.5, -0.3, 'guitar'], [-26, 0, 104, 2.4, 'paint'],
      [98, 0, 206, 1, 'catch'], [98, 0, 199, 1, 'catch'],
      [...at(5), 1.57, 'chat'], [...at(5, 8.6), -1.57, 'chat'], [...at(13), 1.57, 'chat'], [...at(13, 8.6), -1.57, 'chat'],
      [...at(2), 1.57, 'chat'], [...at(2, 8.6), -1.57, 'chat'], [100, 0, -160, 1.57, 'chat'], [100, 0, -157.4, 1.57, 'chat'],
      [...at(3), Math.PI, 'juggle'], [...at(12, 14), Math.PI, 'guitar'], [...at(7), Math.PI, 'juggle'], [...at(10, 14), Math.PI, 'guitar'], [...at(14), Math.PI, 'paint'],
    ].map((s) => (s.length === 4 ? [s[0], 0, s[1], s[2], s[3]] : s) as [number, number, number, number, Act]);
    spots.forEach(([x, y, z, yaw, act], k) => {
      const m = randomMonster(cols[(k * 7 + 3) % cols.length], k + 31, lerp(0.8, 1.1, cr()));
      add(m, { kind: 'spot', act, spot: { x, y, z, yaw } });
      const w = all[all.length - 1]; w.pos.set(x, y, z); w.yaw = yaw;
    });
    // pairs: each chatter and each catcher has a buddy
    const pairUp = (a: Act) => { const ws = all.filter((w) => w.act === a); for (let q = 0; q + 1 < ws.length; q += 2) { ws[q].buddy = ws[q + 1]; ws[q + 1].buddy = ws[q]; } };
    pairUp('chat'); pairUp('catch');
    for (const w of all) if (w.act) dressFor(scene, w);
    for (const w of all) w.far = standIn(w.m);
  }

  const tmp = new THREE.Vector3();
  let t = 0;
  /** Called when a monster toots: where the puff comes out. */
  let onFart: ((w: Walker, at: THREE.Vector3) => void) | null = null;
  function fart(w: Walker) {
    w.silly = { kind: 'fart', t: 0, dur: SILLY_DUR.fart };
  }
  /** the other children on the street: a monster waits for them too */ const others: THREE.Vector3[] = [];
  const by = (w: Walker, yaw: number) => others.some((o) => { const dx = o.x - w.pos.x, dz = o.z - w.pos.z; return Math.hypot(dx, dz) < w.r + 1.6 && dx * Math.sin(yaw) + dz * Math.cos(yaw) > -0.2 && Math.abs(o.y - w.pos.y) < 1.5; });
  /** after the friend's browser let it walk: goes on from here on the nearest way that fits */
  function settle(w: Walker) {
    if (w.ring) w.ring.a = Math.atan2(w.pos.z, w.pos.x);
    if (w.line) { const L = w.line, dx = L.x1 - L.x0, dz = L.z1 - L.z0, n = Math.hypot(dx, dz); L.s = Math.max(0, Math.min(n, ((w.pos.x - L.x0) * dx + (w.pos.z - L.z0) * dz) / n)); L.fwd = dx * Math.sin(w.yaw) + dz * Math.cos(w.yaw) > 0; }
    if (!w.route) return; let bd = 1e9; const R2 = w.route, take = (pts: [number, number][], open: boolean | undefined, loop: Loop | undefined) => { const n = pts.length; for (let i = 0; i < (open ? n - 1 : n); i++) { const p = pts[i], e = pts[(i + 1) % n], ex = e[0] - p[0], ez = e[1] - p[1], u = Math.max(0, Math.min(1, ((w.pos.x - p[0]) * ex + (w.pos.z - p[1]) * ez) / (ex * ex + ez * ez))), d = Math.hypot(p[0] + ex * u - w.pos.x, p[1] + ez * u - w.pos.z); if (d > bd - 0.01) continue; bd = d; const back = ex * Math.sin(w.yaw) + ez * Math.cos(w.yaw) < 0; R2.loop = loop; R2.open = open; if (open) { R2.pts = pts; R2.dir = back ? -1 : 1; R2.i = back ? i : i + 1; } else { R2.pts = back ? [...pts].reverse() : pts; R2.i = back ? (n - 1 - i) : (i + 1) % n; } } };
    const own = R2.pts, o = R2.open, l = R2.loop; take(own, o, l); for (const L of loops) if (!L.bad) take(L.pts, L.open, L);
  }
  function update(dt: number, player: THREE.Vector3, playerVel: THREE.Vector3, onBump: (w: Walker, strength: number) => void, reach = 0) {
    t += dt;
    for (const w of all) {
      if (w.duel) continue;
      // where it wants to go next
      let nx: number, nz: number, yaw: number; const led = w.led;
      if (led) { led.t += dt; yaw = led.yaw; nx = led.x; nz = led.z; }
      else if (w.kind === 'ring') {
        const g = w.ring!, a = g.a + (g.dir * g.sp * dt * w.go) / g.r;
        nx = Math.cos(a) * g.r; nz = Math.sin(a) * g.r;
        yaw = Math.atan2(-Math.sin(a) * g.dir, Math.cos(a) * g.dir);
      } else if (w.kind === 'route') {
        const R2 = w.route!, [tx, tz] = R2.pts[R2.i];
        nx = tx; nz = tz; yaw = Math.atan2(tx - w.pos.x, tz - w.pos.z);
      } else if (w.kind === 'spot') {
        nx = w.spot!.x; nz = w.spot!.z; yaw = w.spot!.yaw;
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
      const blocked = w.held || by(w, yaw) || dist < w.r + 1.6 + reach * 1.5 && ahead > -0.2 - reach && Math.abs(player.y - w.pos.y) < 1.5;
      // silly moments: every few seconds each monster toots, dances, wobbles, falls over or bounces
      if (w.sillyIn === undefined) w.sillyIn = 2 + Math.random() * 10;
      if (!led && !w.held && !w.silly && w.bump <= 0) { w.sillyIn -= dt; if (w.sillyIn <= 0) { const k: Silly = Math.random() < 0.45 ? 'fart' : (['dance', 'wobble', 'flop', 'bounce'] as Silly[])[(Math.random() * 4) | 0]; w.silly = { kind: k, t: 0, dur: SILLY_DUR[k] }; } }
      const sl = w.silly;
      if (sl) { sl.t += dt; if (sl.t >= sl.dur) { w.silly = null; w.sillyIn = 5 + Math.random() * 10; } }
      // route walkers stop now and then to do their thing (sweep, read, call, look in a window...)
      const R3 = w.route;
      if (R3 && !led && w.act && PAUSES.includes(w.act)) {
        if (R3.doing > 0) R3.doing -= dt;
        else { R3.next -= dt; if (R3.next <= 0 && !w.silly) { R3.doing = 4 + Math.random() * 4; R3.next = 12 + Math.random() * 18; } }
      }
      const busy = !!R3 && R3.doing > 0;
      if (w.snow && (w.snow.t += dt) > 3.4) w.snow = null;
      const still = (!!w.silly && w.silly.kind !== 'bounce') || busy || !!w.snow;
      if (led) w.go += (Math.min(1, led.v / 1.2) - w.go) * Math.min(1, dt * 6);
      else w.go += ((blocked || still ? 0 : 1) - w.go) * Math.min(1, dt * (blocked || still ? 10 : 2));
      if (led) { // glides after what the other browser said, and a little ahead of it while it walks
        const on = Math.min(0.6, led.t) * led.v, tx = led.x + Math.sin(led.yaw) * on, tz = led.z + Math.cos(led.yaw) * on, k = Math.min(1, dt * 5); w.pos.x += (tx - w.pos.x) * k; w.pos.z += (tz - w.pos.z) * k;
      } else if (w.kind === 'ring') {
        const g = w.ring!; g.a += (g.dir * g.sp * dt * w.go) / g.r;
        w.pos.set(Math.cos(g.a) * g.r, 0, Math.sin(g.a) * g.r);
      } else if (w.kind === 'route') {
        const R2 = w.route!, [tx, tz] = R2.pts[R2.i], ddx = tx - w.pos.x, ddz = tz - w.pos.z, dd = Math.hypot(ddx, ddz), st = R2.sp * dt * w.go;
        if (dd <= st + 0.05) { w.pos.set(tx, 0, tz); const n = R2.pts.length; if (R2.open) { R2.dir ??= 1; if (R2.i + R2.dir < 0 || R2.i + R2.dir >= n) R2.dir = -R2.dir; R2.i += R2.dir; } else R2.i = (R2.i + 1) % n; } else w.pos.set(w.pos.x + (ddx / dd) * st, 0, w.pos.z + (ddz / dd) * st);
      } else if (w.kind === 'spot') {
        w.pos.set(w.spot!.x, w.spot!.y, w.spot!.z);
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
        if (Math.random() < 0.35) { w.silly = { kind: 'fart', t: -0.6, dur: SILLY_DUR.fart }; } // the surprise squeezes one out
      }
      w.bump = Math.max(0, w.bump - dt);
      w.hop = Math.max(0, w.hop - dt * 0.6);
      // face the child while surprised or waiting, otherwise face the walk direction
      if (w.buddy && w.kind === 'spot') yaw = Math.atan2(w.buddy.pos.x - w.pos.x, w.buddy.pos.z - w.pos.z);
      if (busy && w.act === 'window') yaw += Math.PI / 2 * (w.route!.pts.length && (w.route!.i % 2 ? 1 : -1));
      const spotIdle = w.kind === 'spot' && w.bump <= 0;
      const want = w.snow || !spotIdle && !busy && (w.bump > 0 || w.go < 0.5) ? Math.atan2(dx, dz) : w.bump > 0 ? Math.atan2(dx, dz) : yaw;
      let d = want - w.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      w.yaw += d * Math.min(1, dt * 6);
      w.m.g.position.copy(w.pos);
      if (w.lift) { w.lift = Math.max(0, w.lift - dt * 2.5); w.m.g.position.y += w.lift; }
      w.m.g.rotation.y = w.yaw;
      // the silly moment's pose
      let sHop = 0, sSquash = 0, sLean = 0, sTilt = 0, sSpin = 0, sEmo: string | null = null, sCheer = 0;
      const S2 = w.silly;
      if (S2 && S2.t > 0) {
        const u = S2.t / S2.dur, k = S2.kind;
        if (k === 'fart') {
          // a squat and a lean... toot! then a giggle
          if (u < 0.3) { sLean = 0.35 * (u / 0.3); sSquash = 0.12 * (u / 0.3); sEmo = 'smug'; }
          else { if (!S2.puffed) { S2.puffed = true; const back = new THREE.Vector3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)).multiplyScalar(0.55 * w.m.size); onFart?.(w, w.pos.clone().add(back).add(new THREE.Vector3(0, 0.45 * w.m.size, 0))); }
            sHop = Math.abs(Math.sin((u - 0.3) * 18)) * 0.12; sLean = -0.35 * Math.sin((u - 0.3) / 0.7 * Math.PI); sEmo = 'laugh'; }
        } else if (k === 'dance') { sSpin = u * Math.PI * 4; sHop = Math.abs(Math.sin(u * Math.PI * 8)) * 0.2; sCheer = 1; sEmo = 'laugh'; }
        else if (k === 'wobble') { sTilt = Math.sin(u * 30) * 0.3 * Math.sin(u * Math.PI); sEmo = 'wow'; }
        else if (k === 'flop') { const f = u < 0.25 ? u / 0.25 : u < 0.65 ? 1 : 1 - (u - 0.65) / 0.35; sTilt = 1.35 * f * f * (3 - 2 * f) * (w.ph > 3 ? 1 : -1); sEmo = u < 0.65 ? 'wow' : 'laugh'; sHop = u > 0.65 ? Math.sin((u - 0.65) / 0.35 * Math.PI) * 0.25 : 0; }
        else if (k === 'bounce') { sHop = Math.abs(Math.sin(u * Math.PI * 5)) * 0.55; sSquash = Math.max(0, -Math.sin(u * Math.PI * 10)) * 0.15; sEmo = 'happy'; }
      }
      w.m.g.rotation.y = w.yaw + sSpin;
      w.body.setNextKinematicTranslation({ x: w.pos.x, y: w.pos.y + 0.35 * w.m.size + w.r, z: w.pos.z });
      if (dist > 95) continue; // too far away to see: it keeps walking, but nobody watches it wiggle
      const skate = w.act === 'skate', jog = w.act === 'jog';
      const walkHop = skate ? 0 : Math.abs(Math.sin(t * (jog ? 9 : 5.2) + w.ph)) * (jog ? 0.3 : 0.18) * (w.kind === 'spot' ? 0 : w.go);
      const b = w.bump;
      const A = actPose(w, t, busy, dist);
      poseMonster(w.m, t + 100, {
        hop: walkHop + sHop + A.hop + (b > 0.75 ? Math.sin((1.1 - b) / 0.35 * Math.PI) * w.hop : 0),
        squash: sSquash + A.squash + (b > 0.9 ? (b - 0.9) * 2.5 : 0),
        lean: sLean + A.lean + (b > 0 ? -0.25 * b : 0),
        tilt: sTilt + A.tilt, cheer: Math.max(sCheer, A.cheer), waveR: w.snow ? w.snow.arm : A.waveR, talk: A.talk, cream: w.snow && !w.snow.wet ? Math.max(0, 1 - w.snow.t / 2.6) : 0,
        emo: (w.snow ? 'laugh' : null) ?? sEmo ?? (b > 0 ? 'wow' : A.emo ?? (w.go < 0.5 && w.kind !== 'spot' ? 'think' : 'happy')),
        lookAt: (w.go < 0.5 && w.kind !== 'spot' && !busy) || b > 0 ? [player.x, player.y + 1.3, player.z] : A.look,
      });
      animateProp(w, t, busy, dt);
    }
    void tmp;
  }
  // ---------- the town is busy wherever the child is ----------
  let checked = false, turn = 0;
  /** a sidewalk with a wall across one side is walked there and back; one with more in the way is left alone */
  function check() {
    checked = true;
    const clear = (a: [number, number], b: [number, number]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ray = new RAPIER.Ray({ x: a[0], y: 0.9, z: a[1] }, { x: (b[0] - a[0]) / L, y: 0, z: (b[1] - a[1]) / L }); return !world.castRay(ray, L, true, RAPIER.QueryFilterFlags.ONLY_FIXED); };
    for (const L of loops) { const n = L.pts.length, bad = L.pts.map((p, i) => i).filter((i) => !clear(L.pts[i], L.pts[(i + 1) % n])); if (bad.length > 1) L.bad = true; else if (bad.length) { L.pts = [...L.pts.slice(bad[0] + 1), ...L.pts.slice(0, bad[0] + 1)]; L.open = true; } }
  }
  /** Walkers who are far from the child come and walk near it instead, where nobody sees them turn up. */
  function gather(k: Gather) {
    if (!checked) check(); if (Math.max(Math.abs(k.x), Math.abs(k.z)) > 320) return;
    const ws = all.filter((w) => w.kind === 'route'), away = (w: Walker) => Math.hypot(w.pos.x - k.x, w.pos.z - k.z); let moved = 0;
    for (let q = 0; q < ws.length && moved < (k.fresh ? 99 : 2); q++) {
      const w = ws[(turn + q) % ws.length]; if (w.duel || w.silly || w.snow || w.lift || away(w) < 102 || others.some((o) => Math.hypot(o.x - w.pos.x, o.z - w.pos.z) < 102)) continue;
      for (let n = 0; n < (k.fresh ? 30 : 8); n++) {
        // more of them close by than far off
        const r = (k.fresh ? 12 : 34) + Math.random() * (k.fresh ? 78 : 58), a = Math.random() * Math.PI * 2; let x = k.x + Math.sin(a) * r, z = k.z + Math.cos(a) * r;
        if (Math.random() < 0.7) { const sx = Math.round(k.x / 44) * 44, sz = Math.round(k.z / 44) * 44, s = Math.random() < 0.5 ? 7 : -7; if (Math.abs(k.x - sx) < 11 && (Math.abs(k.z - sz) >= 11 || Math.random() < 0.5)) { x = sx + s; z = k.z + (Math.cos(a) < 0 ? -r : r); } else if (Math.abs(k.z - sz) < 11) { z = sz + s; x = k.x + (Math.cos(a) < 0 ? -r : r); } } // mostly along the street the child is in
        let L: Loop | null = null, bd = 34; for (const o of loops) { const d = Math.max(Math.abs(o.x - x), Math.abs(o.z - z)); if (!o.bad && d < bd) { bd = d; L = o; } } if (!L || ws.filter((o) => o.route!.loop === L && o !== w).length >= L.most) continue;
        const m = L.pts.length; let i = 0, u = 0.5, near = 1e9; for (let q = 0; q < (L.open ? m - 1 : m); q++) { const p = L.pts[q], e = L.pts[(q + 1) % m], ex = e[0] - p[0], ez = e[1] - p[1], v = Math.max(0.04, Math.min(0.96, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez))), d = Math.hypot(p[0] + ex * v - x, p[1] + ez * v - z); if (d < near) { near = d; i = q; u = v; } }
        const p = L.pts[i], e = L.pts[(i + 1) % m], px = p[0] + (e[0] - p[0]) * u, pz = p[1] + (e[1] - p[1]) * u, d = Math.hypot(px - k.x, pz - k.z);
        if (d < (k.fresh ? 9 : 30) || d > 94 || ws.some((o) => o !== w && Math.abs(o.pos.x - px) + Math.abs(o.pos.z - pz) < 4) || (!k.fresh && d < 86 && !k.unseen(px, 1, pz)) || others.some((o) => Math.hypot(o.x - px, o.z - pz) < 60)) continue;
        const R2 = w.route!, back = Math.random() < 0.5; R2.loop = L; R2.open = L.open; R2.doing = 0;
        if (L.open) { R2.pts = L.pts; R2.dir = back ? -1 : 1; R2.i = back ? i : i + 1; } else { R2.pts = back ? [...L.pts].reverse() : L.pts; R2.i = back ? (m - 1 - i) : (i + 1) % m; }
        w.pos.set(px, 0, pz); w.yaw = Math.atan2(R2.pts[R2.i][0] - px, R2.pts[R2.i][1] - pz); w.dog?.pos.copy(w.pos); w.m.g.position.copy(w.pos); w.body.setTranslation({ x: px, y: 0.35 * w.m.size + w.r, z: pz }, true); moved++; break;
      }
    }
    turn = (turn + 5) % ws.length;
  }
  /** Something startling nearby (a honk): everyone close jumps and looks. */
  function startle(at: THREE.Vector3, r: number) {
    for (const w of all) if (w.bump <= 0 && Math.hypot(w.pos.x - at.x, w.pos.z - at.z) < r) { w.bump = 1.1; w.hop = 0.3; }
  }
  return { update, all, others, settle, startle, fart, gather, set onFart(f: ((w: Walker, at: THREE.Vector3) => void) | null) { onFart = f; } };
}
