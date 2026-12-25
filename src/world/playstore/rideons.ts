// The big toys of the PLAY STORE that the child rides about on by themselves: open toy cars with a
// wind-up key on the back, and wind-up dinosaurs. All of them are moved the same way: push the stick
// to where you want to go. They keep to the floor and stop at walls by themselves (one character
// controller for all), jump off ramps, and send everything loose flying (`smash`).
import type { R } from '../../engine/physics';
import { sfx, hum } from '../../audio/sfx';
import { Dino, type DinoLook } from '../isles/dino/dinos';
import { thin } from '../../engine/thin';
import { Place, V, PI, L, TAU, INK, WHITE, RED, YEL, GRN, PUR, ORA, THREE, Kit, rbox, O, say, pick, clamp, type XYZ, type World } from '../inside/place';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), CHROME = 0xd6dee8, RUBBER = 0x2b2d3a;
/** the wind-up key: a ring with two ears on a stick, pointing back (-z) */
const key = (k: Kit, s = 1) => { k.cyl(0.07 * s, 0.07 * s, 0.5 * s, CHROME, 0, 0, -0.25 * s, { rx: L }, 10); for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(0.24 * s, 0.075 * s, 8, 20), YEL, q * 0.27 * s, 0, -0.55 * s); return k; };

export type CarKind = 'racer' | 'monster' | 'fire' | 'police' | 'duck' | 'taxi';
interface CarSpec { name: string; c: number; c2: number; r: number; lift: number; max: number; turbo: number; seat: [number, number] }
const CARS: Record<CarKind, CarSpec> = {
  racer: { name: 'race car', c: RED, c2: WHITE, r: 0.44, lift: 0, max: 12, turbo: 20, seat: [0.54, -0.25] },
  monster: { name: 'monster truck', c: PUR, c2: 0x9be12f, r: 0.82, lift: 0.75, max: 10, turbo: 16, seat: [1.62, -0.15] },
  fire: { name: 'fire truck', c: 0xd8232f, c2: WHITE, r: 0.5, lift: 0.15, max: 10, turbo: 16, seat: [0.72, 0.35] },
  police: { name: 'police car', c: 0x2747b8, c2: WHITE, r: 0.44, lift: 0.05, max: 11, turbo: 18, seat: [0.6, -0.2] },
  duck: { name: 'duck car', c: 0xffd02e, c2: ORA, r: 0.44, lift: 0.05, max: 10, turbo: 16, seat: [1.04, -0.45] },
  taxi: { name: 'jeep', c: GRN, c2: YEL, r: 0.56, lift: 0.25, max: 10, turbo: 17, seat: [0.82, -0.2] },
};
/** an open toy car, 3 m long, nose to +z: body, and the two axles that turn */
function toyCar(H: Place, kind: CarKind) {
  const S = CARS[kind], g = H.group(), k = new Kit(), y = S.r + S.lift; k.add(rbox(1.5, 0.5, 3.0, 0.22), S.c, 0, y + 0.12, 0);
  const wheel = (z: number) => { const w = new Kit(), t = S.r > 0.7 ? 0.62 : 0.42; for (const s of [-1, 1]) { const x = s * (S.r > 0.7 ? 1.08 : 0.86); w.cyl(S.r, S.r, t, RUBBER, x, 0, 0, { rz: L }, 22).cyl(S.r * 0.62, S.r * 0.62, t + 0.05, S.c2, x, 0, 0, { rz: L }, 16).ball(S.r * 0.24, YEL, x + s * t / 2, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; w.box(t, 0.14, 0.1, 0x3d4052, x, Math.sin(a) * S.r, Math.cos(a) * S.r, { rx: -a }); } } w.cyl(0.08, 0.08, 1.7, CHROME, 0, 0, 0, { rz: L }, 8); const m = H.group(0, S.r, z, 0, g); H.part(m, w); return m; };
  const F = wheel(1.0), B = wheel(-1.0), [sy, sz] = S.seat;
  // a seat with a back, a steering wheel, and eyes for lamps
  k.add(rbox(0.95, 0.2, 0.8, 0.09), S.c2, 0, sy - 0.05, sz).add(rbox(0.95, 0.75, 0.2, 0.09), S.c2, 0, sy + 0.35, sz - 0.46).cyl(0.045, 0.045, 0.5, INK, 0, sy + 0.32, sz + 0.78, { rx: -0.9 }, 8).add(new THREE.TorusGeometry(0.24, 0.05, 8, 20), INK, 0, sy + 0.5, sz + 0.62, { rx: -0.65 });
  const eyes = (ey: number, ez: number, r: number, x = 0.42) => { for (const s of [-1, 1]) k.ball(r, WHITE, s * x, ey, ez).ball(r * 0.5, INK, s * x * 0.94, ey + 0.02, ez + r * 0.68).ball(r * 0.18, WHITE, s * x * 0.94 + 0.05, ey + 0.09, ez + r * 1.08); };
  if (kind === 'racer') { k.add(rbox(1.0, 0.36, 1.3, 0.17), S.c, 0, y + 0.42, 1.0).box(0.3, 0.02, 3.02, WHITE, 0, y + 0.385, 0).box(0.3, 0.02, 1.2, WHITE, 0, y + 0.61, 1.0).add(rbox(1.9, 0.1, 0.5, 0.05), YEL, 0, y + 1.05, -1.4).box(0.1, 0.65, 0.3, INK, -0.6, y + 0.7, -1.4).box(0.1, 0.65, 0.3, INK, 0.6, y + 0.7, -1.4).add(rbox(1.9, 0.1, 0.4, 0.05), YEL, 0, y - 0.05, 1.65); eyes(y + 0.5, 1.45, 0.2, 0.34); }
  if (kind === 'monster') { k.add(rbox(1.5, 0.6, 1.2, 0.2), S.c, 0, y + 0.5, 0.95).box(1.0, 0.7, 2.2, INK, 0, S.r + 0.25, 0).box(1.52, 0.12, 3.02, S.c2, 0, y + 0.05, 0); for (const s of [-1, 1]) { k.cyl(0.09, 0.09, 1.5, CHROME, s * 0.68, y + 1.1, -0.95, {}, 12); for (let i = 0; i < 5; i++) k.cone(0.13, 0.32, S.c2, s * 0.62, y + 0.9, 0.5 + i * 0.22, {}, 8); } for (let i = 0; i < 6; i++) k.cone(0.09, 0.24, WHITE, (i - 2.5) * 0.23, y + 0.2, 1.56, { rx: PI }, 6); eyes(y + 0.8, 1.45, 0.28); }
  if (kind === 'fire') { k.add(rbox(1.5, 0.75, 1.0, 0.18), S.c, 0, y + 0.55, 1.05).add(rbox(1.5, 0.9, 1.0, 0.12), S.c, 0, y + 0.75, -1.0).box(1.54, 0.12, 3.04, YEL, 0, y + 0.1, 0); for (const s of [-1, 1]) k.box(0.1, 0.1, 2.9, CHROME, s * 0.32, y + 1.42, -0.55, { rx: 0.1 }); for (let i = 0; i < 8; i++) k.box(0.64, 0.07, 0.08, CHROME, 0, y + 1.55 - i * 0.034, -1.8 + i * 0.36); k.ball(0.17, 0x3d8bff, -0.45, y + 1.0, 1.05).ball(0.17, 0xff5a4a, 0.45, y + 1.0, 1.05); eyes(y + 0.62, 1.55, 0.2, 0.44); }
  if (kind === 'police') { k.add(rbox(1.3, 0.4, 1.1, 0.17), WHITE, 0, y + 0.45, 0.95).box(1.52, 0.2, 1.1, WHITE, 0, y + 0.1, -0.1).box(0.1, 1.1, 0.1, CHROME, -0.66, y + 0.85, -0.85).box(0.1, 1.1, 0.1, CHROME, 0.66, y + 0.85, -0.85).box(1.4, 0.1, 0.24, CHROME, 0, y + 1.42, -0.85).ball(0.19, 0x3d8bff, -0.4, y + 1.56, -0.85).ball(0.19, 0xff5a4a, 0.4, y + 1.56, -0.85); eyes(y + 0.55, 1.42, 0.2); }
  if (kind === 'duck') { k.ball(1.0, S.c, 0, y + 0.35, -0.05, { sy: 0.62, sz: 1.45, sx: 0.85 }).ball(0.66, S.c, 0, y + 1.25, 1.0).add(rbox(0.7, 0.16, 0.6, 0.07), S.c2, 0, y + 1.12, 1.68).add(rbox(0.6, 0.12, 0.45, 0.05), 0xe06d1f, 0, y + 1.0, 1.62).cone(0.34, 0.8, S.c, 0, y + 0.75, -1.45, { rx: -0.9 }); for (const s of [-1, 1]) k.ball(0.55, 0xffdf6a, s * 0.78, y + 0.55, -0.25, { sx: 0.35, sy: 0.6 }); eyes(y + 1.42, 1.5, 0.17, 0.3); }
  if (kind === 'taxi') { k.add(rbox(1.4, 0.45, 1.1, 0.14), S.c, 0, y + 0.5, 0.95).box(1.3, 0.55, 0.06, 0xbfe4ff, 0, y + 1.0, 0.42, { rx: -0.2 }).box(1.4, 0.08, 0.1, INK, 0, y + 1.28, 0.36).cyl(0.4, 0.4, 0.24, RUBBER, 0, y + 0.55, -1.6, { rx: L }, 20); for (const s of [-1, 1]) { k.cyl(0.05, 0.05, 1.5, YEL, s * 0.65, y + 0.95, -0.95, {}, 8); } k.cyl(0.05, 0.05, 1.3, YEL, 0, y + 1.7, -0.95, { rz: L }, 8); for (let i = 0; i < 5; i++) k.box(0.1, 0.32, 0.06, INK, (i - 2) * 0.2, y + 0.42, 1.51); eyes(y + 0.62, 1.46, 0.19, 0.55); }
  H.part(g, k, { roughness: 0.32 }); const w = H.group(kind === 'taxi' ? 0.55 : 0, y + 0.3, -1.5, 0, g); H.part(w, key(new Kit(), 0.9), { roughness: 0.3, metalness: 0.3 }); return { g, F, B, key: w, S };
}

/** everything loose that a ride or a stomp can throw about */
export interface Loose { near(x: number, y: number, z: number, r: number, f: (p: { x: number; y: number; z: number }, push: (vx: number, vy: number, vz: number) => void) => void): number }
export interface RideOn { name: string; id: string; pos: THREE.Vector3; h: number; v: number; start(): void }

export function rideOns(H: Place, RAPIER: R, world: World, loose: Loose, met: (id: string) => void) {
  const kid = H.kid, ctrl = world.createCharacterController(0.04); ctrl.enableAutostep(0.3, 0.3, false); ctrl.setMaxSlopeClimbAngle(0.62); ctrl.setMinSlopeSlideAngle(1.2); const bodies: ReturnType<World['createRigidBody']>[] = [], list: (RideOn & { step(dt: number, t: number): void })[] = [];
  /** `sit` = where the child sits (world place); `look` = what moves on it */
  const make = (o: { id: string; name: string; at: XYZ; h: number; r: number; tall: number; max: number; turbo: number; turn: number; dino?: boolean; verb: string; how: [string, string]; hi: string[]; g: THREE.Group; sit(out: THREE.Vector3): void; look(dt: number, t: number, s: { v: number; turn: number; air: boolean; on: boolean; roar: number }): void; roar?: number }) => {
    const pos = V(o.at[0], o.at[1], o.at[2]), body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(O.x + pos.x, O.y + pos.y + o.tall / 2 + 0.05, O.z + pos.z)), col = world.createCollider(RAPIER.ColliderDesc.cylinder(o.tall / 2, o.r), body), seat = V(), e = new THREE.Euler(); bodies.push(body); thin.add(col.handle);
    let vy = 0, air = false, rise = 0, roar = 0, hit = 0, tilt = 0, turnV = 0, bumpT = 0, on = false, far = 0, smashT = 0;
    const me: RideOn & { step(dt: number, t: number): void } = { id: o.id, name: o.name, pos, h: o.h, v: 0, start: () => go(), step };
    o.g.position.copy(pos); o.g.rotation.y = o.h;
    const smash = (dt: number) => {
      smashT -= dt; const n = loose.near(pos.x + Math.sin(me.h) * 0.6, pos.y + 0.6, pos.z + Math.cos(me.h) * 0.6, o.r + 1.0, (p, push) => { const s = Math.abs(me.v); if (s < 2) return; const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz) || 1, f = Math.sign(me.v); push(Math.sin(me.h) * s * 0.75 * f + dx / d * s * 0.5, 2 + s * 0.28 * Math.random(), Math.cos(me.h) * s * 0.75 * f + dz / d * s * 0.5); hit = 1; });
      if (n && hit && smashT < 0) { smashT = 0.22; sfx(n > 2 ? 'crash' : 'thump', { vol: 0.6 }); hit = 0; }
    };
    const stomp = () => { roar = 1; H.T.cam.kick(0.12, 0.35); sfx('boom', { vol: 0.8 }); H.puff(pos.x, pos.y + 0.2, pos.z, 26, [0xf3ead2, 0xffffff, 0xd9c7a0], 5, 0.18, -2); loose.near(pos.x, pos.y + 1, pos.z, 9, (p, push) => { const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz) || 1, f = 1 - d / 11; push(dx / d * 3 * f, 6.5 * f, dz / d * 3 * f); }); };
    function drive(dt: number, x: number, y: number, tap: boolean, held: boolean) {
      const am = Math.min(1, Math.hypot(x, y)), yaw = H.T.cam.yaw, fast = held && !o.dino; let want = 0, turn = 0;
      if (am > 0.12) { const wx = -Math.sin(yaw) * y + Math.cos(yaw) * x, wz = -Math.cos(yaw) * y - Math.sin(yaw) * x, d = wrap(Math.atan2(wx, wz) - me.h), back = !o.dino && Math.abs(d) > 2.2; const a = back ? -wrap(d + PI) : d; turn = clamp(a * 5, -o.turn, o.turn) * (o.dino ? 1 : clamp(Math.abs(me.v) / 3, 0.35, 1)); want = (back ? -5 : (fast ? o.turbo : o.max) * (o.dino ? Math.max(0.15, Math.cos(d)) : 1)) * am; } else if (fast) want = o.turbo;
      turnV += (turn - turnV) * Math.min(1, dt * 9); me.h = wrap(me.h + turnV * dt); me.v += clamp(want - me.v, -(want === 0 ? 9 : 22) * dt, (fast ? 20 : 12) * dt);
      if (tap && o.dino && !air) { vy = 8.6; air = true; sfx('jump', { rate: 0.6 }); }
      vy -= 21 * dt; if (!air) vy = Math.min(vy, -2.5); const mx = Math.sin(me.h) * me.v * dt, mz = Math.cos(me.h) * me.v * dt; ctrl.computeColliderMovement(col, { x: mx, y: vy * dt, z: mz }, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, (c) => c.handle !== kid.collider.handle); const m = ctrl.computedMovement(), floor = ctrl.computedGrounded(), asked = Math.hypot(mx, mz), got = Math.hypot(m.x, m.z);
      pos.x += m.x; pos.y += m.y; pos.z += m.z; if (pos.y < -3) { pos.set(...o.at); vy = 0; }
      bumpT -= dt; if (asked > 0.03 && got < asked * 0.4 && !air) { if (bumpT < 0 && Math.abs(me.v) > 4) { bumpT = 0.5; sfx('thump'); H.T.cam.kick(0.07, 0.25); H.puff(pos.x + Math.sin(me.h) * o.r, pos.y + 1, pos.z + Math.cos(me.h) * o.r, 10, [YEL, WHITE], 3, 0.12); me.v *= -0.35; } else me.v *= Math.exp(-8 * dt); }
      if (floor && vy <= 0) { if (air) { if (vy < -4) { if (o.dino) stomp(); else { sfx('land', { rate: 0.7 }); H.T.cam.kick(0.06, 0.2); H.puff(pos.x, pos.y + 0.1, pos.z, 12, [WHITE, CHROME], 3, 0.13); } } air = false; } rise += ((dt > 0 ? m.y / dt : 0) - rise) * Math.min(1, dt * 14); if (vy < -2.5) vy = -2.5; } else { if (!air) { vy = Math.max(0, rise) * 1.15; if (vy > 3) { sfx('swish'); say(pick(['Wheee!', 'I can fly!', 'Woo hoo!']), { pitch: 1.6 }); } } air = true; }
      far += got; if (far > 25) { far = -1e9; met(o.id); }
      return turnV;
    }
    function step(dt: number, t: number) {
      let turn = 0; if (on) { const h = hand; turn = drive(dt, h.x, h.y, h.tap, h.push); h.tap = false; smash(dt); } else if (me.v) me.v = 0;
      roar = Math.max(0, roar - dt * 0.8); tilt += ((air ? clamp(-vy * 0.05, -0.35, 0.35) : -Math.atan2(rise, Math.max(3, Math.abs(me.v))) * Math.sign(me.v || 1)) - tilt) * Math.min(1, dt * 9); if (!on) tilt = 0;
      body.setNextKinematicTranslation({ x: O.x + pos.x, y: O.y + pos.y + o.tall / 2 + 0.05, z: O.z + pos.z }); o.g.position.copy(pos); e.set(tilt, me.h, o.dino ? 0 : -turn * Math.min(1, Math.abs(me.v) / 12) * 0.07, 'YXZ'); o.g.quaternion.setFromEuler(e); o.look(dt, t, { v: me.v, turn, air, on, roar });
      if (on) { o.g.updateMatrixWorld(true); o.sit(seat); kid.seat = { x: seat.x, y: seat.y, z: seat.z, facing: me.h }; kid.orient = null; }
      u.p.set(O.x + pos.x, O.y + pos.y + Math.min(2.6, o.tall + 0.7), O.z + pos.z);
    }
    let hand = { x: 0, y: 0, push: false, tap: false };
    const go = () => { on = true; far = Math.max(far, 0); vy = 0; roar = o.dino ? 0.9 : 0; const R_ = H.room as unknown as { view?: () => object }; R_.view = () => ({ p: V(O.x + pos.x, O.y + pos.y + (o.dino ? o.tall * 0.8 + 0.4 : 0.5), O.z + pos.z), h: me.h, v: Math.abs(me.v), far: o.dino ? 2.5 + o.tall * 0.9 : 2.4 });
      kid.arms = (k: any) => { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; k.arms[i].rotation.set(-1.15, 0, -s * 0.12); k.elbows[i].rotation.set(-0.35, 0, 0); if (o.dino) { k.legs[i].rotation.set(-1.0, 0, s * 0.62); k.knees[i].rotation.x = 1.1; } } if (roar > 0.3 || air) { for (let i = 0; i < 2; i++) k.arms[i].rotation.set(-2.7, 0, (i ? 1 : -1) * 0.25); } }; kid.armsSeated = true;
      H.play({ verb: 'Get off', how: o.how, step: (_dt, _t, h) => { hand = h; }, end: () => { on = false; me.v = 0; delete R_.view; kid.armsSeated = false; kid.arms = null; const s = me.h + L; H.put(pos.x + Math.sin(s) * (o.r + 0.9), pos.y, pos.z + Math.cos(s) * (o.r + 0.9), me.h); kid.unstick(); } });
      say(pick(o.hi), { pitch: 1.5 }); };
    const u = H.use({ p: o.at, reach: o.r + 1.9, name: o.name, verb: o.verb, go }); H.steps.push(step); list.push(me); return me;
  };
  const DRIVE: [string, string] = ['Arrow keys to drive, hold Space for TURBO', 'Stick to drive, hold ✕ for TURBO'], RIDE: [string, string] = ['Arrow keys to go, Space for a big STOMP', 'Stick to go, ✕ for a big STOMP'];
  const car = (kind: CarKind, x: number, z: number, h: number) => {
    const C = toyCar(H, kind), S = C.S, lights = kind === 'fire' || kind === 'police'; let spin = 0;
    return make({ id: kind, name: S.name, at: [x, 0, z], h, r: kind === 'monster' ? 1.4 : 1.15, tall: 1.5, max: S.max, turbo: S.turbo, turn: 3.0, verb: `Drive the ${S.name}`, how: DRIVE, hi: lights ? ['Wee-oo, wee-oo!', 'Out of the way!'] : kind === 'duck' ? ['Quack quack!', 'Quack! Let us go!'] : ['Vroom vroom!', 'Beep beep! Here I come!'], g: C.g, sit: (out) => { out.set(0, S.seat[0] + 0.3, S.seat[1]).applyMatrix4(C.g.matrixWorld); },
      look: (dt, _t, s) => { spin += s.v / S.r * dt; C.F.rotation.x = C.B.rotation.x = spin; C.key.rotation.z += dt * (s.on ? 2 + Math.abs(s.v) * 0.8 : 0); if (s.on) { hum(kind === 'monster' ? 'engine' : 'motor', 0.35 + Math.abs(s.v) * 0.02, 0.8 + Math.abs(s.v) * 0.05); if (lights) hum('siren', 0.25); if (Math.abs(s.v) > S.max * 1.05 && Math.random() < dt * 40) H.puff(C.g.position.x - Math.sin(C.g.rotation.y) * 1.7, C.g.position.y + 0.6, C.g.position.z - Math.cos(C.g.rotation.y) * 1.7, 3, [0xffb52e, 0xff5a2a, 0xfff0a0], 2, 0.16, 1); } } });
  };
  const dino = (look: DinoLook, id: string, name: string, x: number, z: number, h: number, o: { r: number; tall: number; max: number; seat: number; up?: number; steps: number }) => {
    const D = new Dino(look), g = H.group(); g.add(D.g); D.g.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh) { q.castShadow = true; q.userData.keep = false; } }); const kk = H.group(o.r * 0.5, o.tall * 0.5, -0.35, -L, g); H.part(kk, key(new Kit(), 1.5), { roughness: 0.3, metalness: 0.3 });
    return make({ id, name, at: [x, 0, z], h, r: o.r, tall: o.tall, max: o.max, turbo: o.max, turn: 2.4, dino: true, verb: `Ride the ${name}`, how: RIDE, hi: ['ROOOAR!', 'Giddy up, dino!', 'I am riding a dinosaur!'], g, sit: (out) => { D.onBack(o.seat, out, 0.28 + (o.up ?? 0)); },
      look: (dt, t, s) => { kk.rotation.z += dt * (s.on ? 2 + Math.abs(s.v) : 0); const w = Math.abs(s.v) / o.max; D.pose(dt, { walk: w * o.steps, yaw: s.on ? clamp(s.turn * 0.25, -0.6, 0.6) : Math.sin(t * 0.6 + x) * 0.4, up: s.roar > 0.2 ? 0.5 : 0, mouth: s.roar > 0.2 ? 1 : 0.1 + Math.max(0, Math.sin(t * 1.3 + z)) * 0.15, roar: s.roar > 0.2 ? 0.9 : 0, happy: 1 }); } });
  };
  return { list, car, dino, free: () => { world.removeCharacterController(ctrl); for (const b of bodies) world.removeRigidBody(b); } };
}
