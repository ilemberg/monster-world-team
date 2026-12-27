// What the parts of mission 10 share: the green ghost lamp and the invisible ink it shows, many small
// ghosts at once, the flying bed, the sheet that turns a child into a ghost, and Grumbo who comes along.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import { Mold, PI, V, type Stage } from '../tales/stage';
import { decoMat } from '../year/deco';
import type { Film } from '../beach/house';
import { makeNight, sign } from './props';
import type { Saga } from './saga';
import { beside, bothTools, Duo, figure } from './both';
import { bigSheet, ghostBed, ghostLamp, ghostShape, kidSheet } from './spooks';

export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const GREEN: [number, number, number] = [0.42, 1.0, 0.62];
export const yell = (text: string) => void say(text, { who: 'kid' });

/** The ghost lamp floats beside the child and makes everything round it green. */
export interface Lamp { readonly at: THREE.Vector3; /** the friend's lamp, when they carry one too: it shows our ink as well */ mate: THREE.Vector3 | null; g: THREE.Group; /** off: it is somewhere else, or not needed */ on: boolean }
export function greenLamp(S: Stage, M: Saga, from?: THREE.Vector3): Lamp {
  const g = new THREE.Group(); S.group.add(g); S.mesh(ghostLamp(), 0, 0, 0, 0, g).scale.setScalar(0.72); const at = from ? from.clone() : V(S.kid.x, S.kid.y + 2, S.kid.z), to = V(), o: Lamp = { at, mate: null, g, on: true }, g2 = new THREE.Group(), at2 = V(); g2.visible = false; S.group.add(g2); S.after(() => g2.removeFromParent()); S.mesh(ghostLamp(), 0, 0, 0, 0, g2).scale.setScalar(0.72); S.pair?.mark('lamp'); S.after(() => { g.removeFromParent(); M.T.light(null); });
  S.every((dt) => { const b = S.pair?.here, m = b && S.pair!.marked('lamp') ? bothTools.mate(b.f.id) : null; g2.visible = !!m?.here && m.pos.y < 200; o.mate = g2.visible ? at2 : null; if (!m || !g2.visible) return; const f = m.facing; to.set(m.pos.x + Math.cos(f) * 1.05, m.pos.y + 1.5 + Math.sin(S.t * 2.1 + 2) * 0.1, m.pos.z - Math.sin(f) * 1.05); if (at2.distanceTo(to) > 14) at2.copy(to); else at2.lerp(to, Math.min(1, dt * 6)); g2.position.copy(at2); g2.rotation.set(0, f, Math.sin(S.t * 2.3 + 1) * 0.12); });
  S.every((dt) => { const k = S.k.player, f = k.facing; g.visible = o.on; M.T.light(o.on ? at : null, GREEN); if (!o.on) return; to.set(S.kid.x + Math.cos(f) * 1.05 + Math.sin(f) * 0.25, S.kid.y + 1.5 + Math.sin(S.t * 2.1) * 0.1, S.kid.z - Math.sin(f) * 1.05 + Math.cos(f) * 0.25); if (at.distanceTo(to) > 14) at.copy(to); else at.lerp(to, Math.min(1, dt * 5)); g.position.copy(at); g.rotation.set(Math.sin(S.t * 1.7) * 0.1, f, Math.sin(S.t * 2.3) * 0.12); });
  return o;
}

/** Written on the ground with invisible ink: it only glows when the lamp is close. */
export interface Ink { p: THREE.Vector3; text: string; m: THREE.Mesh; k: number; /** always visible */ show: boolean; gone: boolean }
export function ink(S: Stage, L: Lamp, l: { p: THREE.Vector3; text: string }[], w = 3.1): Ink[] {
  const r: Ink[] = l.map(({ p, text }) => {
    const m = sign(w, w, (x, W) => { x.shadowColor = '#19ff8c'; x.shadowBlur = 20; x.strokeStyle = '#9dffcb'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 46; i++) { const a = (i / 44) * PI * 2 - 1.2, q = W * (0.415 + Math.sin(a * 3 + text.length) * 0.012 + i * 0.0004); x.lineTo(W / 2 + Math.cos(a) * q, W / 2 + Math.sin(a) * q); } x.stroke(); let s = W * 0.36; x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; const n = x.measureText(text).width; if (n > W * 0.66) { s *= (W * 0.66) / n; x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e6fff2'; x.fillText(text, W / 2, W / 2 + s * 0.05); x.fillText(text, W / 2, W / 2 + s * 0.05); }, 256);
    m.position.set(p.x, p.y + 0.55, p.z); m.rotation.order = 'YXZ'; m.renderOrder = 3; (m.material as THREE.Material).depthWrite = false; m.visible = false; S.group.add(m); S.after(() => { m.removeFromParent(); m.geometry.dispose(); const t = m.material as THREE.MeshBasicMaterial; t.map?.dispose(); t.dispose(); }); return { p, text, m, k: 0, show: false, gone: false };
  });
  let t = 0; S.every((dt) => { t += dt; const c = S.k.cam.camera.position; for (const q of r) { const d = Math.min(Math.hypot(q.p.x - L.at.x, q.p.z - L.at.z), L.mate ? Math.hypot(q.p.x - L.mate.x, q.p.z - L.mate.z) : 99), to = q.gone ? 0 : q.show ? 1 : ss(8.5, 5.2, d); q.k += (to - q.k) * Math.min(1, dt * 5); const m = q.m; m.visible = q.k > 0.12; if (m.visible) { (m.material as THREE.MeshBasicMaterial).opacity = q.k * (0.9 + Math.sin(t * 5 + q.p.x) * 0.1); m.rotation.set(-0.95, Math.atan2(c.x - q.p.x, c.z - q.p.z), 0); m.scale.setScalar(0.7 + q.k * 0.3); } else if (!q.gone && Math.random() < dt * 1.6) S.k.sp.burst(V(q.p.x + Math.sin(t * 9) * 0.6, q.p.y + 0.3, q.p.z + Math.cos(t * 7) * 0.6), 2, [0x7dffb0, 0xd8ffe9], 0.7, 0.13, 1.2); } });
  return r;
}

/** Many ghosts at once, each going its own way: `fly` says where number `i` is at time `t`. */
export interface Bit { x: number; y: number; z: number; yaw: number; tilt: number; roll: number; s: number }
export function flit(S: Stage, n: number, fly: (i: number, t: number, o: Bit) => void, parent: THREE.Object3D = S.group) {
  const C = [0xe6e0fb, 0xbfe6ff, 0xffd3e8], g = C.map((c, k) => { const m = new THREE.InstancedMesh(ghostShape(c, k === 2).geo(), decoMat(), Math.ceil(n / 3)); m.frustumCulled = false; m.userData.noCollide = m.userData.noHide = true; parent.add(m); return m; }), o: Bit = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, roll: 0, s: 1 }, d = new THREE.Object3D(); d.rotation.order = 'YXZ'; let t = 0; S.after(() => { for (const m of g) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } });
  const step = (dt: number) => { t += dt; for (const m of g) m.count = 0; for (let i = 0; i < n; i++) { o.tilt = o.roll = 0; o.s = 1; fly(i, t, o); if (o.s < 0.02) continue; const m = g[i % 3]; d.position.set(o.x, o.y, o.z); d.rotation.set(o.tilt, o.yaw, o.roll); d.scale.setScalar(o.s); d.updateMatrix(); m.setMatrixAt(m.count++, d.matrix); } for (const m of g) m.instanceMatrix.needsUpdate = true; };
  step(0); S.every(step); return g;
}

/** Grumbo, who is out of the silly jail for this mission and helps where he can. He can not. */
export function grumbo(S: Stage, M: Saga) { M.T.noBoo(true); M.T.jail(true, 1); const a = S.a('grumbo'), p = S.kid; a.base = a.scale = 0.78; a.range = 260; if (!a.show || Math.hypot(a.at.x - p.x, a.at.z - p.z) > 30 || Math.abs(a.at.y - p.y) > 8) { a.put(p.x - 1.8, p.z - 1.5); a.far = true; } a.show = 1; a.fly = false; a.lift = 0; a.pose = {}; a.side = null; a.chain = 0; return a; }
/** he jumps with fright */
export function fright(S: Stage, secs = 1.6) { const a = S.a('grumbo'); a.feel('wow', secs); let t = 0; const f = S.every((dt) => { t += dt; a.lift = Math.abs(Math.sin(t * 7)) * Math.max(0, 1 - t / secs) * 1.5; a.pose = { ...a.pose, cheer: t < secs ? 1 : 0, tilt: t < secs ? Math.sin(t * 40) * 0.05 : 0 }; if (t >= secs) { a.lift = 0; delete a.pose.cheer; delete a.pose.tilt; f(); } }); }

/** The flying bed: the child sits in front and Grumbo behind. `path` gives the place, `shot` the picture, both from the seconds gone by. */
export interface Lie { p: THREE.Vector3; yaw: number; pitch: number; roll: number }
export function theBed(S: Stage, p: THREE.Vector3, yaw = 0) { const g = new THREE.Group(); g.position.copy(p); g.rotation.order = 'YXZ'; g.rotation.y = yaw; S.group.add(g); S.after(() => g.removeFromParent()); S.mesh(ghostBed(), 0, 0, 0, 0, g); return g; }
export function bedRide(S: Stage, bed: THREE.Group, secs: number, path: (t: number, o: Lie) => void, shot: (t: number, o: Lie) => Film, on?: (t: number, dt: number) => void) {
  const kid = S.k.player, G = S.a('grumbo'), o: Lie = { p: bed.position.clone(), yaw: bed.rotation.y, pitch: 0, roll: 0 }, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = V(), dx = beside(S, 0.95), D = new Duo(S, 'bed'); let t = 0, two = false; G.chain = G.side = null; G.fly = true; G.path = []; path(0, o);
  const off = figure(S, (_, g) => { if (two) sit(g, v.set(0.1 - dx, 1.12, 0.72).applyQuaternion(q).add(o.p), q); return two; }); // the friend sits on this very bed
  return S.held({ lift: 99, off: () => { off(); kid.carry = kid.seat = kid.orient = null; kid.act = null; }, shot: () => shot(t, o), step: (dt) => {
    two = !!D.step(dt, [1]); t += dt; path(Math.min(t, secs), o); e.set(o.pitch, o.yaw, o.roll); q.setFromEuler(e); bed.position.copy(o.p); bed.rotation.set(o.pitch, o.yaw, o.roll); v.set(0.1 + dx, 1.12, 0.72).applyQuaternion(q).add(o.p); kid.seat = { x: v.x, y: v.y, z: v.z, facing: o.yaw }; kid.orient = q; v.set(0, 1.0, -0.75).applyQuaternion(q).add(o.p); G.at.copy(v); G.look = o.yaw; G.yaw = o.yaw; if (Math.random() < dt * 26) S.k.sp.burst(V(o.p.x - Math.sin(o.yaw) * 1.8, o.p.y + 0.4, o.p.z - Math.cos(o.yaw) * 1.8), 2, [0x9dffcb, 0xd8c8ff, 0xffffff], 0.8, 0.16, -0.4); on?.(t, dt); return t < secs; } });
}
/** a child's figure with its hips here, turned like the seat */
export function sit(g: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion) { const u = V(0, 1, 0).applyQuaternion(q); g.quaternion.copy(q); g.position.set(p.x - u.x * 0.82, p.y - u.y * 0.82, p.z - u.z * 0.82); }
export { Mold };

/** The child and Grumbo are ghosts now: each under a bed sheet, with holes for the eyes. */
export function sheets(S: Stage) {
  const kid = S.k.player, G = S.a('grumbo'), a = S.mesh(kidSheet(), 0, 0, 0), b = S.mesh(bigSheet(), 0, 0, 0, 0, G.g), c = S.mesh(kidSheet(), 0, 0, 0); c.visible = false; S.pair?.mark('sheet'); let t = 0; const o = { on: true, /** 1 = as big as it is; larger for a moment when the child scares somebody */ big: 1, scare: 0, a, b }; S.every((dt) => { t += dt; const p = S.kid, v = Math.min(1, Math.hypot((kid as unknown as { velocity?: THREE.Vector3 }).velocity?.x ?? 0, (kid as unknown as { velocity?: THREE.Vector3 }).velocity?.z ?? 0) / 6); a.visible = b.visible = o.on; { const f = S.pair?.here, m = f && S.pair!.marked('sheet') ? bothTools.mate(f.f.id) : null; c.visible = o.on && !!m?.here && m.pos.distanceTo(p) < 90; if (m && c.visible) { c.position.set(m.pos.x, m.pos.y + 0.12, m.pos.z); c.rotation.y = m.facing; c.scale.set(1 + Math.sin(t * 2.4 + 1) * 0.015, 1 + Math.sin(t * 2.4 + 3) * 0.02, 1); } } a.position.set(p.x, p.y + 0.12 + Math.abs(Math.sin(t * 6)) * 0.05 * v, p.z); a.rotation.set(0.08 * v, kid.facing, Math.sin(t * 5) * 0.04 * v); a.scale.set(o.big * (1 + Math.sin(t * 2.4) * 0.015 + o.scare * 0.2), o.big * (1 + Math.sin(t * 2.4 + 2) * 0.02 + o.scare * 0.12), o.big * (1 + o.scare * 0.2)); b.scale.set(1 + Math.sin(t * 2.1) * 0.015, 1 + Math.sin(t * 2.1 + 2) * 0.02, 1); });
  return o;
}

/** the way to the far places of this mission: a child who is not there yet takes the bed in the Fun Park, and the screen is dark when it arrives */
export async function byBed(S: Stage, M: Saga, there: THREE.Vector3, icon: string, text: string, B: THREE.Vector3, fly: (bed: THREE.Group) => Promise<void>) {
  const k = S.kid; if (k.y > 200 && Math.hypot(k.x - there.x, k.z - there.z) < 90) { M.T.fade(true); return; } grumbo(S, M); void makeNight(S).catch(() => {}); const bed = theBed(S, V(B.x, 0.35, B.z), PI / 2); bed.userData.yaw = PI / 2; S.aim(text, icon, V(B.x, 0, B.z), 'Follow the arrows to the flying bed in the Fun Park. The train and the Hopper go there too.'); await S.press(V(B.x, 0, B.z), 'Climb into bed', { reach: 3.8, arrow: 4.2, tall: 3.4 }); S.quiet(); await fly(bed); S.drop(bed); bed.visible = false;
}
/** high above the world: no weather and no map, a sky of its own */
export function farAway(S: Stage, M: Saga, fogC: number, dense: number, top: number, low: number, star = 1) { M.away = true; M.T.indoors(true); S.alone = { at: S.k.player.mesh.position, r: 9 }; /* (no snow in there, no snowballs and no handshakes in between) */ const p = { c: fogC, d: dense, top, low, star }; M.veil = (fog, sky, stars) => { fog.color.setHex(p.c); fog.density = p.d; sky.top.value.setHex(p.top); sky.bottom.value.setHex(p.low); stars.opacity = p.star; }; S.after(() => { M.away = false; M.veil = null; M.T.indoors(false); }); return p; }
