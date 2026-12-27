// The deep sea, put together: the ground, the algae, the bubble city and its rooms, everything
// outside, and the submarine that brought the child here. The child drives it, gets out anywhere,
// and walks or swims with a bubble over the head; inside the big bubble there is air.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Actions } from '../../engine/input';
import { Under, O, V } from '../under/base';
import type { HallTools } from '../halls/hall';
import type { Room, Usable } from '../interiors';
import { grow } from './algae';
import { city, filmMat } from './city';
import { rooms } from './rooms';
import { BUBBLE, DOCK, EDGE, WAYS, bedMat, deep, floorAt, ground } from './shape';
import { SUBS, Sub, type SubId, type Water } from './subs';
import { rack } from '../getabout';
import { wild, type Deep } from './wild';

type World = InstanceType<R['World']>;
/** above this the sub is on its way home */
const UP = 78;
export interface DeepHooks { sub: SubId; /** back to the open sea */ home(): void }
export function buildDeep(RAPIER: R, world: World, env: THREE.Texture | null, T: HallTools, H0: DeepHooks): Room {
  const U = new Under(RAPIER, world, env, T, {
    name: 'THE BUBBLE CITY', id: 'deep:', fog: [0x0a2a52, 0.0105], back: 0x0a2a52, hemi: [0x7ac0ff, 0x4a3a80, 1.25], sun: [0xb8dcff, 0.9], env: 0.16,
    ground(u) { const G = ground(), m = new THREE.Mesh(G.geo, bedMat()); m.receiveShadow = true; m.userData.keep = true; m.userData.noCollide = true; u.root.add(m); world.createCollider(RAPIER.ColliderDesc.trimesh(G.v, G.i), u.body); },
  }), P = T.player, sub = new Sub(H0.sub);
  sub.pos.set(0, 30, 104); sub.yaw = Math.PI; U.root.add(sub.g);
  let inside = true, wet = false, leaving = false; Object.defineProperty(U.room, 'wheels', { get: () => !inside && !wet && !leaving });
  // e-scooters behind both gates of the bubble
  for (const [x, z, yaw, a, b] of [[7.5, 40.5, Math.PI, 0x22c9a0, 0xff5ca8], [-7.5, -40.5, 0, 0xffb03a, 0x5a8cff]]) rack(U.root, x, 0.05, z, yaw, [['scooter', a], ['scooter', b]], (p, verb, go) => U.use(p.clone().add(V(0, 1.3, 0)), 1.9, () => (inside || wet ? '' : verb), go, 'scooter'), (k, c) => T.lend(k as 'scooter', c));
  const C = city(U), D: Deep = { U, C, sub, inSub: () => inside, wet: () => wet }, plants = grow(U), W = wild(D), HO = rooms(U, C); C.hush = () => HO.inside;

  // ================= the landing place at the front gate =================
  { const { k, lit } = U.zone('dock'), y = floorAt(DOCK.x, DOCK.z); k.cyl(DOCK.r, DOCK.r + 0.8, 0.5, 0x6a7ac8, DOCK.x, y + 0.1, DOCK.z, {}, 44).add(new THREE.TorusGeometry(DOCK.r, 0.3, 9, 50), 0xffe07a, DOCK.x, y + 0.36, DOCK.z, { rx: Math.PI / 2 }); lit.add(new THREE.TorusGeometry(DOCK.r * 0.62, 0.12, 6, 44), 0x5affe0, DOCK.x, y + 0.37, DOCK.z, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(DOCK.r * 0.3, 0.12, 6, 34), 0xff9ae0, DOCK.x, y + 0.37, DOCK.z, { rx: Math.PI / 2 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, x = DOCK.x + Math.sin(a) * DOCK.r, z = DOCK.z + Math.cos(a) * DOCK.r; k.cyl(0.14, 0.2, 1.4, 0x8a9ae8, x, y + 0.8, z, {}, 8); lit.ball(0.27, i % 2 ? 0xfff0a0 : 0x7affe0, x, y + 1.65, z); } U.round(DOCK.x, y + 0.1, DOCK.z, DOCK.r, 0.25); U.lamp(DOCK.x, y + 4, DOCK.z, 0x9ae8ff, 1);
    }
  // bent stalks with a glowing drop light every way out here
  { const cs = [0x7affe0, 0xff9ae0, 0xfff0a0, 0x9ab0ff]; let n = 0; WAYS.forEach((w, wi) => { let run = 4; for (let i = 1; i < w.length; i++) { const [ax, az] = w[i - 1], [bx, bz] = w[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; for (; run < L; run += 9.5) { const side = n++ % 2 ? 1 : -1, x = ax + dx * run - dz * side * 3.3, z = az + dz * run + dx * side * 3.3; if (Math.hypot(x, z) < BUBBLE.foot + 3 || Math.hypot(x - DOCK.x, z - DOCK.z) < DOCK.r + 2) continue; const { k, lit } = U.zone('way' + wi), y = floorAt(x, z), c = cs[(n + wi) % 4]; for (let j = 0; j < 8; j++) { const u = j / 7; k.ball(0.15 - u * 0.07, j % 2 ? 0x3a8a8a : 0x2a6a7a, x + dz * side * u * u * 1.1, y + u * 2.5 - u * u * 0.3, z - dx * side * u * u * 1.1); } lit.add(new THREE.SphereGeometry(0.24, 12, 10), c, x + dz * side * 1.12, y + 1.98, z - dx * side * 1.12, { sy: 1.25 }); } run -= L; } }); }

  // ================= in and out of the submarine =================
  const water: Water = {
    floor: (x, z) => Math.max(floorAt(x, z), Math.hypot(x - DOCK.x, z - DOCK.z) < DOCK.r + 1 ? floorAt(DOCK.x, DOCK.z) + 0.4 : -99), top: UP + 6,
    hit: (from, dir, len) => { ray.origin.x = from.x + O.x; ray.origin.y = from.y + O.y; ray.origin.z = from.z + O.z; ray.dir.x = dir.x; ray.dir.y = dir.y; ray.dir.z = dir.z; const h = world.castRay(ray, len, true, undefined, undefined, P.collider); return !!h; },
    hold: (p) => { const r = Math.hypot(p.x, p.z), dy = p.y - BUBBLE.y, l = Math.hypot(p.x, dy, p.z), m = BUBBLE.r + 2.6; if (l < m) { const f = m / (l || 1); p.x *= f; p.z *= f; p.y = BUBBLE.y + dy * f; if (Math.abs(sub.speed) > 4 && !sub.bumped) { sub.bumped = 1; U.burst(V(p.x * 0.96, p.y, p.z * 0.96), 26, [0xffffff, 0x7affe0, 0xff9ae0], 3, 0.16, 1); } sub.speed *= 0.93; } if (r > EDGE - 3) { p.x *= (EDGE - 3) / r; p.z *= (EDGE - 3) / r; } },
  }; const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }), sp = V(), vp = V();
  const sit = () => { sub.seat(sp); P.seat = { x: sp.x, y: sp.y, z: sp.z, facing: sub.yaw }; };
  const getIn = () => { if (inside || HO.inside || W.riding) return; inside = true; sub.driven = true; P.act = null; P.setSolid(false); sit(); U.burst(sub.pos, 30, [0xffffff, 0xbff8ff], 3, 0.15, 1.5); };
  const getOut = () => {
    if (!inside || leaving || U.film) return; const g = Math.max(floorAt(sub.pos.x, sub.pos.z), water.floor(sub.pos.x, sub.pos.z)); let best: THREE.Vector3 | null = null; for (const a of [Math.PI / 2, -Math.PI / 2, 2.4, -2.4, Math.PI, 0]) { const x = sub.pos.x + Math.sin(sub.yaw + a) * 3, z = sub.pos.z + Math.cos(sub.yaw + a) * 3; if (Math.hypot(x, floorAt(x, z) - BUBBLE.y, z) < BUBBLE.r + 0.6 || Math.hypot(x, z) > EDGE - 1) continue; best = V(x, Math.max(floorAt(x, z) + 0.4, Math.min(sub.pos.y - 0.6, g + 40)), z); break; }
    if (!best) return; inside = false; sub.driven = false; sub.speed = 0; sub.vy = 0; P.seat = null; P.setSolid(true); P.teleport(O.x + best.x, O.y + best.y, O.z + best.z, sub.yaw); U.burst(best, 30, [0xffffff, 0xbff8ff], 3, 0.15, 1.5);
  };
  const su = U.use(V(), 4.4, () => (inside || W.riding || HO.inside ? '' : 'Get in the submarine'), getIn, 'sub'), ou = U.use(V(), 3, () => (inside && Math.abs(sub.speed) < 5 && sub.pos.y - floorAt(sub.pos.x, sub.pos.z) < 7 && !U.film ? 'Get out' : ''), getOut, 'sub out');

  // ================= the bubble over the child's head =================
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.76, 26, 18), filmMat(1.7, false)); helmet.renderOrder = 8; helmet.userData.noCollide = true; U.scene.add(helmet); let puff = 0, upT = 0, act: Actions | null = null;
  const pop = () => U.burst(U.me.clone().add(V(0, 1.3, 0)), 34, [0xffffff, 0xbff8ff, 0xff9ae0], 3.4, 0.12, 0.6);
  U.ticks.push((p, me) => {
    const dt = 1 / 60, a = act; if (leaving) return;
    if (inside) {
      const free = !U.film && !W.busy && !!a && !T.ui.open; sub.drive(dt, free ? { moveX: a.moveX, moveY: a.moveY, up: a.hold, down: a.fire, turbo: a.boost } : { moveX: 0, moveY: 0, up: false, down: false, turbo: false }, water); sit(); if (sub.pos.y > UP) { leaving = true; H0.home(); } return;
    }
    const air = HO.inside || Math.hypot(me.x, me.y + 1 - BUBBLE.y, me.z) < BUBBLE.r; if (air === wet) { wet = !air; pop(); if (wet && U.find('outside')) U.tell('🫧', 'Pop! A bubble over your head. Now you can breathe out here. Hold jump to swim up!', { pitch: 1.4, rate: 1.05 }); }
    if (HO.inside) return; p.gravityK = wet ? 0.34 : 1; if (!wet || p.seat || p.carry) return;
    // hold jump to swim up, let go to sink slowly
    upT = p.grounded ? 0 : upT + dt; if (a?.hold && upT > 0.22 && me.y < 60 && p.vel.y < 4.6) p.vel.y = Math.min(4.6, p.vel.y + 24 * dt); else if (p.vel.y < -5.5) p.vel.y = -5.5;
    const r = Math.hypot(me.x, me.z); if (r > EDGE - 1) p.teleport(O.x + (me.x * (EDGE - 1.2)) / r, p.position.y, O.z + (me.z * (EDGE - 1.2)) / r, p.facing);
  });
  U.steps.push((dt, _t, me) => {
    deep.uKid.value.set(me.x, me.y + 0.6, me.z); if (inside) deep.uKid.value.copy(sub.pos); if (!inside) sub.sync(dt);
    su.p.set(O.x + sub.pos.x, O.y + Math.min(sub.pos.y + 1.2, U.me.y + 2.4), O.z + sub.pos.z); ou.p.copy(P.mesh.position).add(V(0, 1.6, 0)); su.reach = Math.abs(me.y - sub.pos.y) < 5 ? 4.6 : 0;
    // the child's light hangs in front of the sub's nose
    if (inside) U.ahead.set(Math.sin(sub.yaw) * 7, -2.6, Math.cos(sub.yaw) * 7); else U.ahead.set(0, 0, 0); U.head.color.set(inside ? 0xffeec0 : wet ? 0xbfe8ff : 0xffe0c0); U.head.intensity = inside ? 90 : 26; U.head.distance = inside ? 34 : 19; sub.beam.visible = inside && !U.film;
    helmet.visible = wet && !inside; if (helmet.visible) { const s = P.mesh.scale.x * (P.kid.size.userData.k as number); helmet.position.set(0, 1.74 * s, 0.02).applyQuaternion(P.mesh.quaternion).add(P.mesh.position); helmet.scale.setScalar(s); }
    puff -= dt; if (puff < 0) { if (inside && (Math.abs(sub.speed) > 2 || Math.abs(sub.vy) > 2)) { sub.tail(vp); puff = 0.12; U.burst(vp, sub.speed > 16 ? 5 : 2, [0xffffff, 0xbff8ff, 0x7affe0], sub.speed > 16 ? 2.6 : 1, 0.16, 1.4); } else if (wet) { puff = 1.6 + Math.random() * 2; U.burst(me.clone().add(V(0, 1.9, 0)), 4, [0xffffff, 0xbff8ff], 0.7, 0.13, 1.8); } else puff = 0.3; }
  });
  { const v0 = () => ({ p: vp2.set(O.x + sub.pos.x, O.y + sub.pos.y + 0.7, O.z + sub.pos.z), h: sub.yaw, v: Math.abs(sub.speed), far: 3.4 }), vp2 = V(); U.steps.push(() => { if (inside && !W.riding) U.view = v0; else if (!inside && U.view === v0) U.view = null; }); }

  // ================= coming down =================
  const arrive = () => { sub.driven = true; P.setSolid(false); sit(); const t0 = U.t, y0 = sub.pos.y, L = 7.5, end = () => { if (U.film !== film) return; U.film = null; U.skipFilm = () => {}; sub.pos.set(0, y0, 104); T.cam.snap(V(O.x, O.y + y0, O.z + 104), 0); T.title?.('THE BUBBLE CITY'); if (U.find('arrived')) U.tell('🫧', 'Look! A whole city in a bubble! Drive down to the lights by the gate, then get out.', { pitch: 1.3, rate: 1 }); };
    const film = () => { const u = Math.min(1, (U.t - t0) / L), e = u * u * (3 - 2 * u); sub.pos.set(Math.sin(u * 3) * 6 * (1 - u), y0 + 40 * (1 - e), 104 + 24 * (1 - e)); sub.yaw = Math.PI + Math.sin(u * 3) * 0.3 * (1 - u); if (u >= 1) queueMicrotask(end); return { eye: V(O.x + 26 - e * 26, O.y + y0 + 46 - e * 38, O.z + 150 - e * 27), at: V(O.x, O.y + 26 + (1 - e) * 30, O.z + 40 + (1 - e) * 40) }; };
    U.film = film; U.skipFilm = end; };
  const offCoil: Usable = { p: V(), reach: 9, verb: () => 'Get off', name: 'snake', use: () => W.getOff() };
  const room = U.finish(); Object.assign(room, {
    pad: (a: Actions) => { act = a; }, inSub: () => inside, noPets: () => inside || W.riding || wet, arrive, sub,
    // what the action button does while the child sits in or on something
    riding: () => { if (inside) return ou.verb() ? ou : null; if (W.riding) { offCoil.p.copy(P.mesh.position).add(V(0, 1.9, 0)); return offCoil; } return P.seat || W.busy ? null : undefined; },
    how: () => (inside ? 'sub' : W.riding ? 'coil' : wet ? 'deepwalk' : null),
    /** Esc, ○ or the door button: first out of what the child is in, then home */
    getOff: () => { if (HO.inside) { HO.out(); return true; } if (HO.busy) return true; if (W.riding) { W.getOff(); return true; } return false; },
    exit: () => { if (leaving || U.film) return; if (HO.inside) { HO.out(); return; } if (HO.busy || W.busy) return; if (W.riding) { W.getOff(); return; } if (inside && sub.pos.y - floorAt(sub.pos.x, sub.pos.z) < 7 && Math.abs(sub.speed) < 5) { getOut(); return; } leaving = true; H0.home(); },
  });
  { const was = room.dispose; room.dispose = () => { P.gravityK = 1; P.act = null; P.seat = null; P.setSolid(true); was(); }; }
  Object.assign(U, { parts: { city: C, wild: W, houses: HO, sub, plants, getIn, getOut, floor: floorAt, wet: () => wet } });
  return room;
}
export { SUBS };
