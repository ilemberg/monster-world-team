// The forest race: once round the trail against three monsters. Every horse runs along the middle line of
// the trail: how far, how far to the side, how high. So nobody gets lost; the child steers, jumps over the
// logs and the river, picks up golden carrots, keeps out of the mud and bursts through the paper banner with
// the right answer.
import * as THREE from 'three';
import type { Stage } from '../beach/houses';
import { say } from '../beach/house';
import { bigText } from '../../fx/rocket';
import { DOOR_COLORS, place, type GateAnswer, type RaceUi } from '../../ui/raceUi';
import { gateQuestion, type GateQ } from '../isles/race/gates';
import { heightAt, wildWater } from '../terrain';
import { Riders } from '../park/ride';
import { Skin, V, PI, fur } from '../zoo/rig';
import { stride } from './herd';
import type { Horse } from './rig';
import { BANNERS, gap, HALF, LAP, LOGS, MUD, RIVER, trail, wrap } from './ranch';

export interface Runner { id: string; rig: Horse }
interface Run extends Runner { me: boolean; s: number; x: number; vx: number; v: number; y: number; vy: number; air: boolean; boost: number; slow: number; trip: number; lane: number; laneT: number; cruise: number; yaw: number; hit: number; drop: number; who: number; clear: number }
const G = 21, LANE = [-2.3, 0, 2.3], clamp = THREE.MathUtils.clamp, PRIZE = [0, 8, 6, 4, 3], COL = DOOR_COLORS.map((c) => parseInt(c.slice(1), 16));
/** golden carrots (a burst of speed) and apples (a coin for every four): metre, side */
const CARROTS: [number, number][] = [[84, 1.6], [262, 1.4], [334, -1.7], [452, 1.5], [612, 1.6], [776, -1.5], [848, -1.4]];
const APPLES: [number, number][] = [[24, -1.6], [28, -1.6], [32, -1.6], [56, 1.5], [60, 1.5], [218, -1.4], [222, -1.4], [288, 0.4], [308, -1.8], [312, -1], [316, 0], [378, 1.6], [382, 1.6], [478, 0], [482, 0], [566, 0], [570, 0], [628, -1.6], [632, -1.6], [636, -1.6], [790, 0], [794, 0], [828, 1.7], [832, 1.7], [862, -1.6], [884, 0], [890, 0], [896, 0]];

/** the ground a horse runs on: the trail, level across the river; and how deep it stands when it did not jump */
const riverAt = (s: number) => RIVER.find(([a, b]) => gap(s, a) > -4 && gap(s, b) < 4);
const f0 = V();
export function deck(s: number) { const r = riverAt(s); if (!r) return trail(s, 0, f0).p.y; const a = trail(r[0] - 4, 0, f0).p.y, b = trail(r[1] + 4, 0, f0).p.y, u = gap(s, r[0] - 4) / (r[1] - r[0] + 8); return a + (b - a) * u; }
export function floor(s: number, x: number) { const p = trail(s, x, f0).p, w = wildWater(p.x, p.z), h = heightAt(p.x, p.z); return w != null ? Math.max(h, w - 0.5) : h; }
/** how high a wild horse leaps here, over logs and water */
export function leap(s: number) { let y = 0; for (const l of LOGS) { const d = Math.abs(gap(s, l)); if (d < 4.4) y = Math.max(y, 1.35 * (1 - (d / 4.4) ** 2)); } for (const [a, b] of RIVER) { const m = (a + b) / 2, r = (b - a) / 2 + 3.4, d = Math.abs(gap(s, m)); if (d < r) y = Math.max(y, 2.1 * (1 - (d / r) ** 2)); } return y; }

export class TrailRace {
  phase: null | 'grid' | 'run' | 'end' = null; readonly runs: Run[] = []; me!: Run; place = 4; got = 0; right = 0; q: GateQ | null = null; private qAt = 0; private qT = 0; private qStart = 0; private gate = 0; private t = 0; private was = false; private kids = 0; private cam = { eye: V(), at: V(), fov: 60, set: false }; private slow = 1; private lookT = 0; readonly best = { clock: 0 };
  private carrots: THREE.InstancedMesh; private apples: THREE.InstancedMesh; private chev: THREE.InstancedMesh; private cGone: number[] = []; private aGone: number[] = []; private doors: THREE.Mesh[] = []; private tex: THREE.CanvasTexture[] = []; private pop = 0; private popI = 0; private m = new THREE.Matrix4(); private qq = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private o1 = V(1, 1, 1);
  onEnd: (place: number) => void = () => {};
  constructor(private S: Stage, near: THREE.Object3D, private ui: RaceUi) {
    const many = (k: Skin, n: number) => { const o = new THREE.InstancedMesh(k.geo(), fur, n); o.frustumCulled = false; o.castShadow = true; o.visible = false; o.userData.noCollide = o.userData.keep = o.userData.noHide = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); near.add(o); return o; };
    { const k = new Skin(); k.cone(0.24, 1.05, 0xffb31a, 0, -0.1, 0, { rx: PI }, 14); for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.2 - i * 0.045, 0.018, 5, 14), 0xe08a10, 0, 0.22 - i * 0.2, 0, { rx: PI / 2 }); for (let i = 0; i < 5; i++) k.s(0.09, i % 2 ? 0x4fbf5a : 0x6fdc6a, Math.cos(i * 1.257) * 0.09, 0.62, Math.sin(i * 1.257) * 0.09, { sy: 2.4, rz: -Math.cos(i * 1.257) * 0.4, rx: Math.sin(i * 1.257) * 0.4 }, 8); this.carrots = many(k, CARROTS.length); }
    { const k = new Skin(); k.s(0.27, 0xe8343f, 0, 0, 0, { sy: 0.92 }, 14).cyl(0.025, 0.03, 0.2, 0x6a4a2a, 0, 0.3, 0, { rz: 0.2 }, 6).s(0.1, 0x5fce5a, 0.12, 0.34, 0, { sx: 1.4, sy: 0.4, sz: 0.7, rz: 0.4 }, 8).s(0.06, 0xffb0b0, -0.12, 0.1, 0.18, {}, 7); this.apples = many(k, APPLES.length); }
    { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(0.6, -0.1); s.lineTo(0.6, -0.5); s.lineTo(0, 0.08); s.lineTo(-0.6, -0.5); s.lineTo(-0.6, -0.1); s.closePath(); this.chev = many(new Skin().add(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), 0xffd93a, 0, 0, -0.06), (LOGS.length + RIVER.length) * 2); this.chev.castShadow = false; }
    for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.tex.push(t); const d = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })); d.renderOrder = 7; d.visible = false; d.userData.noCollide = true; near.add(d); this.doors.push(d); }
  }
  /** `mine` first */
  start(mine: Runner, others: Runner[]) {
    const S = this.S, L = S.T.learner(); L?.startGame(); this.runs.length = 0; this.phase = 'grid'; this.t = 0; this.got = this.right = this.gate = 0; this.q = null; this.place = 4; this.cGone = CARROTS.map(() => 0); this.aGone = APPLES.map(() => 0); this.was = true; this.cam.set = false; this.slow = 1; this.kids = 0; this.pop = 0; this.best.clock = 0;
    const X = [0.9, -2.6, -0.85, 2.6]; [mine, ...others.slice(0, 3)].forEach((r, i) => this.runs.push({ ...r, me: !i, s: 0, x: X[i], vx: 0, v: 0, y: 0, vy: 0, air: false, boost: 0, slow: 0, trip: 0, lane: X[i], laneT: 1, cruise: [0, 13.7, 13.2, 12.7][i], yaw: 0, hit: -1, drop: 0, who: i, clear: 0 })); this.me = this.runs[0]; for (const m of [this.carrots, this.apples, this.chev]) m.visible = true;
    S.hold = { verb: '', how: 'horserace', step: (dt, x, y, push) => this.step(dt, x, y, push), off: () => this.stop(), shot: () => this.cam }; void say('On your marks! Get set!', { pitch: 1.2 });
  }
  stop() { if (!this.phase) return; const S = this.S, kid = S.T.player, m = this.me; this.phase = null; this.ui.hide(); bigText(''); this.q = null; for (const d of this.doors) d.visible = false; for (const o of [this.carrots, this.apples, this.chev]) o.visible = false; if (this.got >= 4) S.T.pay(Math.floor(this.got / 4)); const t = trail(m.s, m.x); kid.carry = null; kid.act = null; kid.setSolid(true); kid.teleport(t.p.x, Math.max(t.p.y, floor(m.s, m.x)) + 0.05, t.p.z, t.h); if (S.hold?.how === 'horserace') S.hold = null; this.runs.length = 0; this.onEnd(0); }
  private kick(r: Run, secs: number) { r.boost = Math.max(r.boost, secs); }
  private step(dt: number, x: number, y: number, push: boolean): boolean {
    const T = this.S.T; this.t += dt; const me = this.me, tap = push && !this.was; this.was = push;
    if (this.phase === 'grid') { const n = 3 - Math.floor(this.t / 0.8), w = 3 - Math.floor((this.t - dt) / 0.8); if (n !== w || this.t <= dt * 1.5) bigText(n > 0 ? String(n) : 'GO!'); if (n <= 0) { this.phase = 'run'; this.t = 0; void say('Go!', { pitch: 1.4 }); setTimeout(() => { if (this.phase === 'run') bigText(''); }, 700); for (const r of this.runs) r.rig.say; } }
    if (this.phase === 'run') this.best.clock += dt; const want = this.q ? 0.7 : 1; this.slow += (want - this.slow) * Math.min(1, dt * 3); const run = this.phase === 'run', st = dt;
    for (const r of this.runs) {
      if (r.me) { r.vx += ((run ? x * 6.2 : 0) - r.vx) * Math.min(1, dt * 7); if (run && tap) this.jump(r, true); } else { r.laneT -= dt; if (r.laneT < 0) { r.laneT = 1.2 + Math.random() * 2; r.lane = clamp(r.lane + (Math.random() - 0.5) * 4, -HALF + 0.6, HALF - 0.6); } let to = r.lane; if (this.q && gap(this.qAt, r.s) > 0) to = LANE[r.clear]; for (const [s, mx] of MUD) { const d = gap(s, r.s); if (d > -2 && d < 15 && Math.abs(to - mx) < 1.7) to = mx > 0 ? mx - 2.5 : mx + 2.5; } { const b = me.s - r.s, cx = me.x * 0.65; if (b > 1.2 && b < 11 && Math.abs(to - cx) < 2.4) to = r.x > cx || cx < -1 ? Math.max(cx + 2.4, HALF * 0.8) : Math.min(cx - 2.4, -HALF * 0.8); } /* never between the camera and the child */ r.vx += (clamp((to - r.x) * 2, -3.6, 3.6) - r.vx) * Math.min(1, dt * 4); if (run) for (const l of [...LOGS, ...RIVER.map((q) => q[0])]) { const d = gap(l, r.s); if (d > 0 && d < 3.6 && !r.air) this.jump(r, false); } }
      r.x = clamp(r.x + r.vx * st, -HALF, HALF); const top = !run ? (this.phase === 'end' ? Math.max(0, r.v - dt * 7) : 0) : (r.me ? 13.6 + y * (y > 0 ? 0.9 : 5) : r.cruise + clamp((me.s - r.s) * 0.09, -1.3, 1.5)) * this.slow + (r.boost > 0 ? 6 : 0) - (r.slow > 0 ? 5.5 : 0) - (r.trip > 0 ? 6.5 : 0);
      r.v += clamp(top - r.v, -26 * dt, (r.boost > 0 ? 22 : 9) * dt); r.boost = Math.max(0, r.boost - dt); r.slow = Math.max(0, r.slow - dt); r.trip = Math.max(0, r.trip - dt); const s0 = r.s; r.s += r.v * st; const s = wrap(r.s), low = floor(s, r.x) - deck(s);
      if (r.air) { r.vy -= G * dt; r.y += r.vy * dt; if (r.y <= low && r.vy < 0) { r.y = low; r.air = false; r.vy = 0; this.puff(r, 8); if (r.me) T.cam.kick(0.03, 0.15); } } else { const wet = low < -0.25, wasWet = r.y < -0.2; r.y += (low - r.y) * Math.min(1, dt * 11); if (wet) { r.slow = Math.max(r.slow, 0.15); if (!wasWet && r.me) T.title('Splash!'); if (Math.random() < dt * 22) this.splash(r); } }
      if (run) this.meet(r, wrap(s0), s);
    }
    for (const a of this.runs) for (const b of this.runs) if (a !== b && Math.abs(a.s - b.s) < 2.3 && Math.abs(a.x - b.x) < 1.15) { const k = (a.x < b.x ? -1 : 1) * dt * 2.2; if (!b.me || a.me) a.x = clamp(a.x + k, -HALF, HALF); }
    if (run) { this.question(dt); this.place = 1 + this.runs.filter((r) => !r.me && r.s > me.s).length; this.ui.show(this.place, me.s / (LAP + 4), 1, -1); if (me.s >= LAP + 4) this.finish(); } else if (this.phase === 'end' && this.t > 3.4) { const p = this.place; this.stop(); this.onEnd(p); return false; }
    this.show(dt); return true;
  }
  /** a jump that always clears the river when it starts anywhere near the water */
  private jump(r: Run, mine: boolean) { if (r.air) return; let secs = 0.74; for (const [a, b] of RIVER) { const d = gap(a, r.s); if (d > -2 && d < 13) { const far = d + b - a + 1.6; r.v = Math.max(r.v, far / 1.15); r.boost = Math.max(r.boost, 0.9); secs = Math.max(secs, far / r.v); } } if (secs > 0.75 && mine) this.S.T.title(['Wheee!', 'Fly, horsey!', 'Woohoo!'][Math.floor(Math.random() * 3)]); r.vy = (G * secs) / 2; r.air = true; this.puff(r, 5); }
  private at(r: Run, o = V()) { const p = trail(r.s, r.x, o); p.p.y = deck(r.s) + r.y; return p; }
  private puff(r: Run, n: number) { this.S.T.sp.burst(this.at(r).p.add(V(0, 0.15, 0)), n, [0xd8b080, 0xb98a58, 0xf0d8b0], 2.6, 0.2, -2); }
  private splash(r: Run) { this.S.T.sp.burst(this.at(r).p.add(V(0, 0.6, 0)), 7, [0x8fe0ff, 0xffffff, 0x5ab8f0], 4.5, 0.17, -9); }
  private meet(r: Run, a: number, b: number) {
    const T = this.S.T, over = (s: number) => { const d = gap(s, a); return d > 0 && d <= gap(b, a) + 1e-6; };
    LOGS.forEach((l, i) => { if (over(l) && r.y < 0.42 && r.hit !== i && Math.abs(r.x) < 3.4) { r.hit = i; r.trip = 0.75; r.vy = 3.4; r.air = true; this.S.T.sp.burst(this.at(r).p.add(V(0, 0.6, 0)), 16, [0xa9713f, 0xc79a62, 0xffffff], 4, 0.2, -6); if (r.me) { T.title(['Oops!', 'Bonk!', 'Whoopsie!'][i % 3]); T.cam.kick(0.09, 0.3); } } });
    for (const [s, x] of MUD) if (over(s) && Math.abs(r.x - x) < 1.35 && r.y < 0.3) { r.slow = 0.7; T.sp.burst(this.at(r).p.add(V(0, 0.3, 0)), 22, [0x5a3a20, 0x7a5230, 0x4a2e18], 4.5, 0.24, -8); if (r.me) { T.title('Splat!'); T.cam.kick(0.05, 0.2); } }
    CARROTS.forEach(([s, x], i) => { if (over(s) && !this.cGone[i] && Math.abs(r.x - x) < 1.15 && r.y < 2.2) { this.cGone[i] = r.me ? 1 : 0; if (r.me) { this.kick(r, 2.4); T.sp.burst(this.at(r).p.add(V(0, 1.5, 0)), 34, [0xffb31a, 0xffe27a, 0xffffff], 5, 0.18, -2); T.title('Turbo carrot!'); } } });
    if (r.me) APPLES.forEach(([s, x], i) => { if (over(s) && !this.aGone[i] && Math.abs(r.x - x) < 1.25 && r.y < 2.0) { this.aGone[i] = 1; this.got++; T.sp.burst(this.at(r).p.add(V(0, 1.4, 0)), 8, [0xff5470, 0xffffff, 0x8fe04a], 2.6, 0.13, -1); } });
  }
  // ---------- the paper banners ----------
  private question(dt: number) {
    if (this.pop) { this.pop += dt * 2.4; this.doors.forEach((d, i) => { const k = Math.max(0, 1 - this.pop * (i === this.popI ? 6 : 1)); d.scale.set(1, k, 1); if (k <= 0) d.visible = false; }); if (this.pop > 1.1) this.pop = 0; }
    const L = this.S.T.learner(), m = this.me, S = BANNERS[this.gate]; if (!L || S == null) return;
    if (!this.q) { if (S - m.s < 92) { this.q = gateQuestion(L); this.qAt = S; this.qT = 0; this.qStart = performance.now(); this.shut(S, this.q.answers); this.ui.ask(this.q.a.q.prompt, this.q.a.q.picture, this.q.answers); if (L.track === 'reading') void say(this.q.say); for (const r of this.runs) r.clear = Math.random() < 0.72 ? this.q.right : Math.floor(Math.random() * 3); } return; }
    const lane = this.lane(m.x), d = S - m.s; this.qT += dt; this.ui.aim(lane, clamp(d / 92, 0, 1)); if (d > 0) return; const q = this.q, ok = lane === q.right, at = this.at(m).p.add(V(0, 1.6, 0)); this.q = null; this.gate++; this.pop = 0.001; this.popI = lane; L.answer(q.a, ok, false, performance.now() - this.qStart); this.ui.reveal(q.right, ok ? 0.8 : 2.6); this.S.T.sp.burst(at, 60, [COL[lane], 0xffffff, COL[lane]], 7, 0.26, -5);
    for (const r of this.runs) if (!r.me) { if (r.clear === q.right) this.kick(r, 0.8); else r.slow = 0.8; }
    if (ok) { this.right++; this.kick(m, 3.2); this.S.T.title(['Right! Gallop!', 'Yes! Go, go, go!', 'Super smart!'][this.gate % 3]); } else { m.slow = 1.1; this.S.T.sp.burst(at.clone(), 26, [0x5a3a20, 0x7a5230], 4, 0.24, -7); this.S.T.title('Mud splash!'); }
  }
  private lane(x: number) { return x < -1.15 ? 0 : x > 1.15 ? 2 : 1; }
  private shut(s: number, a: GateAnswer[]) { this.pop = 0; const t = trail(s); this.doors.forEach((d, i) => { const x = (this.tex[i].image as HTMLCanvasElement).getContext('2d')!, w = a[i], txt = w.pic ?? w.label; x.clearRect(0, 0, 256, 320); x.fillStyle = DOOR_COLORS[i]; x.fillRect(0, 0, 256, 320); x.fillStyle = '#ffffff30'; for (let j = 0; j < 6; j++) x.fillRect(j * 46, 0, 20, 320); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#23305a'; x.lineJoin = 'round'; let z = w.pic ? 130 : 140; x.font = `700 ${z}px Fredoka, sans-serif`; while (x.measureText(txt).width > 230 && z > 30) x.font = `700 ${(z -= 6)}px Fredoka, sans-serif`; x.lineWidth = 14; if (!w.pic) x.strokeText(txt, 128, 165); x.fillText(txt, 128, 165); this.tex[i].needsUpdate = true; const p = trail(s, LANE[i]).p; d.position.set(p.x, t.p.y + 1.6, p.z); d.rotation.y = t.h + PI; d.scale.set(1, 1, 1); d.visible = true; }); }
  private finish() { const T = this.S.T, first = this.place === 1; this.phase = 'end'; this.t = 0; this.q = null; this.ui.hide(); bigText(place(this.place) + '!'); void say(first ? 'You won! You are the fastest rider in the forest!' : this.place < 4 ? 'What a ride! That was close!' : 'What a ride! You finished the whole trail!', { pitch: 1.25 }); T.sp.burst(this.at(this.me).p.add(V(0, 3, 0)), 140, undefined, 10, 0.2, -4); T.pay(PRIZE[this.place]); const l = T.learner(); if (l) { const f = (l.p.found ??= []); if (first && !f.includes('horse:race')) f.push('horse:race'); const sc = (l.p.scores ??= {}), pts = Math.max(1, Math.round(200 - this.best.clock)); if (pts > (sc.trail ?? 0)) sc.trail = pts; l.save(); } }
  // ---------- drawing ----------
  private show(dt: number) {
    const kid = this.S.T.player, me = this.me, tt = performance.now() / 1000; for (const r of this.runs) {
      const p = this.at(r), b = trail(r.s + 1.2, r.x, V()).p, a = trail(r.s - 1.2, r.x, V()).p; const river = riverAt(wrap(r.s)), slope = river || r.air ? 0 : Math.atan2(b.y - a.y, 2.4), yaw = p.h - Math.atan2(r.vx, Math.max(5, r.v)) * 0.8; r.yaw = yaw; const g = r.rig.g; g.position.copy(p.p); g.rotation.y = yaw; const end = this.phase === 'end' && r.v < 5; if (!r.me && this.cam.eye.distanceTo(p.p) < 4.2) g.position.y = -60; /* right in front of the camera */
      r.rig.pose(dt, tt, { v: r.v, air: r.air, vy: r.vy, slope, roll: clamp(-r.vx * 0.03, -0.16, 0.16), rear: end && (r.me || this.t < 2) ? 1 : 0, happy: 0 });
      if (r.v > 9 && !r.air && r.y > -0.2 && (r.drop -= dt) < 0) { r.drop = r.boost > 0 ? 0.045 : 0.14; this.S.T.sp.burst(p.p.clone().add(V(0, 0.12, 0)).addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), -0.9), r.boost > 0 ? 3 : 1, r.boost > 0 ? [0xffd23f, 0xff8a3c, 0xffffff] : [0xd8b080, 0xb98a58], 1.3, r.boost > 0 ? 0.2 : 0.16, -0.5); }
      if (r.me) { kid.carry = { x: p.p.x, y: p.p.y, z: p.p.z, facing: yaw, vx: Math.sin(yaw) * r.v, vz: Math.cos(yaw) * r.v }; if (kid.mount) kid.mount.height = r.rig.seat + r.rig.lift; kid.act = this.phase === 'end' ? { emo: 'laugh', cheer: 1 } : null; }
    }
    // the camera: behind and over the child, along the trail
    const c = this.cam, k = c.set ? 1 - Math.exp(-dt * 5) : 1, s = me.s, back = trail(s - 6.6, me.x * 0.6, V()), fwd = trail(s + 8, me.x * 0.45, V()); back.p.y = deck(s - 6.6) + 3.5 + Math.max(0, me.y) * 0.45; fwd.p.y = deck(s + 8) * 0.5 + deck(s) * 0.5 + 1.35 + Math.max(0, me.y) * 0.3; if (this.phase === 'end') { const u = Math.min(1, this.t / 1.6), a = back.h + 0.5 + u * 1.9, q = this.at(me).p; back.p.set(q.x - Math.sin(a) * 6.4, q.y + 2.6, q.z - Math.cos(a) * 6.4); fwd.p.copy(q).setY(q.y + 1.9); } c.eye.lerp(back.p, k); if (!c.set) c.eye.copy(back.p); c.at.lerp(fwd.p, c.set ? 1 - Math.exp(-dt * 8) : 1); c.fov += ((me.boost > 0 ? 74 : 61) - c.fov) * Math.min(1, dt * 4); c.set = true;
    // carrots, apples, the arrows that say jump
    const e = this.e, put = (m: THREE.InstancedMesh, i: number, s2: number, x: number, y: number, ry: number, rz: number, on: boolean) => { const d = gap(s2, wrap(me.s)), z = on && d > -12 && d < 190 ? 1 : 0; if (!z) { m.setMatrixAt(i, this.m.makeScale(0, 0, 0)); return; } const p = trail(s2, x, f0); this.m.compose(p.p.setY((riverAt(s2) ? deck(s2) : p.p.y) + y), this.qq.setFromEuler(e.set(0, p.h + ry, rz)), this.o1); m.setMatrixAt(i, this.m); };
    CARROTS.forEach(([s2, x], i) => put(this.carrots, i, s2, x, 1.25 + Math.sin(tt * 3 + i) * 0.14, tt * 2.4, 0.5, !this.cGone[i])); APPLES.forEach(([s2, x], i) => put(this.apples, i, s2, x, 1.05 + Math.sin(tt * 3 + i) * 0.08, tt * 2 + i, 0, !this.aGone[i])); [...LOGS, ...RIVER.map((r) => (r[0] + r[1]) / 2)].forEach((l, i) => { for (let j = 0; j < 2; j++) put(this.chev, i * 2 + j, l, 0, 2.6 + j * 0.55 + Math.abs(Math.sin(tt * 4)) * 0.4, PI, 0, true); }); for (const m of [this.carrots, this.apples, this.chev]) m.instanceMatrix.needsUpdate = true;
  }
  /** the monsters who ride the other horses, and those who watch */
  riders(r: Riders, t: number) {
    const p = V(), q = this.qq; for (const c of this.runs) { if (c.me) continue; c.rig.g.updateWorldMatrix(true, false); q.setFromAxisAngle(p.set(0, 1, 0), c.yaw); p.copy(c.rig.g.position); p.y += c.rig.seat + c.rig.lift - 0.12; r.ride(c.who + 1, p, q, 1.05); }
    if (this.phase) for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, a = trail(4 + (i >> 1) * 2.1 - 5, side * (5.7 + (i % 3) * 0.7)); p.copy(a.p); p.y += Math.abs(Math.sin(t * 8 + i)) * 0.4; r.stand(i, p, a.h + (side > 0 ? -PI / 2 : PI / 2) + PI, 0, 0, 0.95, true); }
  }
}
void stride;
