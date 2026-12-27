// The secret handshake. The first time both children pick two moves each, at the same moment on their own screens; the
// four moves together are their handshake from then on (kept for both with `team.put('shake')`). E beside the friend
// asks for it, E of the friend says yes, and both browsers play it by the shared clock: each one poses BOTH children
// itself, so hands meet exactly, however slow the line is.
import * as THREE from 'three';
import type { Mate } from '../../net/friends';
import type { Usable } from '../interiors';
import { say } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { V, type Film } from '../beach/house';
import type { DuoTools } from './index';
// @ts-ignore preview code is plain JS
import { poseKid } from '../v2/actors.js';

/** how a child stands: half the way between the two, turned, off the ground, leaning, tipped to the side, right arm (forward, inward, elbow), left arm, right leg (forward, knee), left leg */
type Pose = [d: number, turn: number, y: number, lean: number, roll: number, a0: number, i0: number, e0: number, a1: number, i1: number, e1: number, l0: number, k0: number, l1: number, k1: number];
const REST: Pose = [0.85, 0, 0, 0, 0, -0.1, -0.15, -0.1, -0.1, -0.15, -0.1, 0, 0, 0, 0];
const at = (o: Partial<Record<'d' | 'turn' | 'y' | 'lean' | 'roll', number>> & { r?: number[]; l?: number[]; foot?: number[] }): Pose => { const p = [...REST] as Pose; if (o.d != null) p[0] = o.d; p[1] = o.turn ?? 0; p[2] = o.y ?? 0; p[3] = o.lean ?? 0; p[4] = o.roll ?? 0; o.r?.forEach((x, i) => { p[5 + i] = x; }); o.l?.forEach((x, i) => { p[8 + i] = x; }); o.foot?.forEach((x, i) => { p[11 + i] = x; }); return p; };
interface Move { id: string; name: string; face: string; color: string; /** get ready, and the moment it happens */ a: Pose; b: Pose; emo: string; sound: string; /** where it sparks: height */ h: number; live?: (p: Pose, u: number, t: number) => void }
const PI = Math.PI;
export const MOVES: Move[] = [
  { id: 'five', name: 'High five', face: '✋', color: '#ffd23f', a: at({ d: 0.8, lean: -0.12, r: [-2.9, -0.35, -0.5] }), b: at({ d: 0.64, lean: -0.04, r: [-2.0, 0.28, 0] }), emo: 'laugh', sound: 'thump', h: 1.75 },
  { id: 'low', name: 'Low five', face: '👇', color: '#7ee08a', a: at({ d: 0.8, lean: 0.15, r: [0.9, -0.1, -0.3] }), b: at({ d: 0.62, lean: 0.02, r: [-1.0, 0.28, 0] }), emo: 'happy', sound: 'thump', h: 0.95 },
  { id: 'fist', name: 'Fist bump', face: '👊', color: '#ff8a5c', a: at({ d: 0.85, lean: -0.1, r: [0.6, 0, -1.7] }), b: at({ d: 0.68, lean: 0, r: [-1.5, 0.28, 0] }), emo: 'brave', sound: 'boom', h: 1.25 },
  { id: 'elbow', name: 'Elbow bump', face: '💪', color: '#7cc8ff', a: at({ d: 0.75, roll: -0.15, r: [-0.3, -0.7, -1.9] }), b: at({ d: 0.56, turn: 0.6, lean: -0.12, r: [-1.35, 0.1, -2.2] }), emo: 'smug', sound: 'boing', h: 1.25 },
  { id: 'bottom', name: 'Bottom bump', face: '🍑', color: '#ffb3a0', a: at({ d: 0.8, turn: PI, lean: 0.1, r: [-0.5, -0.5, -0.9], l: [-0.5, -0.5, -0.9] }), b: at({ d: 0.3, turn: PI, lean: 0.6, r: [-0.9, -0.8, -0.4], l: [-0.9, -0.8, -0.4] }), emo: 'laugh', sound: 'boing', h: 0.8 },
  { id: 'belly', name: 'Belly bump', face: '🐻', color: '#c89bff', a: at({ d: 1.15, lean: 0.2, r: [0.5, -0.5, -0.6], l: [0.5, -0.5, -0.6], foot: [-0.6, 1, -0.6, 1] }), b: at({ d: 0.44, y: 0.5, lean: -0.32, r: [0.3, -1.3, 0], l: [0.3, -1.3, 0] }), emo: 'wow', sound: 'boing', h: 1.5 },
  { id: 'ten', name: 'High ten', face: '🙌', color: '#ff7ac8', a: at({ d: 0.85, lean: -0.15, r: [-3, -0.4, -0.5], l: [-3, -0.4, -0.5] }), b: at({ d: 0.64, y: 0.16, lean: -0.05, r: [-2.0, 0, 0], l: [-2.0, 0, 0] }), emo: 'laugh', sound: 'thump', h: 1.8 },
  { id: 'spin', name: 'Spin around', face: '🌀', color: '#5ce0d8', a: at({ d: 0.85, r: [-2.7, -0.5, -0.4], l: [-2.7, -0.5, -0.4] }), b: at({ d: 0.8, y: 0.12, r: [-2.9, -0.7, 0], l: [-2.9, -0.7, 0] }), emo: 'wow', sound: 'swish', h: 1.5, live: (p, u) => { p[1] = ease(u, 0.12, 0.8) * PI * 4; } },
  { id: 'claws', name: 'Monster claws', face: '🦖', color: '#9bd64a', a: at({ d: 0.9, lean: -0.2, r: [-2.4, -0.4, -1], l: [-2.4, -0.4, -1] }), b: at({ d: 0.95, lean: 0.35, r: [-1.9, 0.1, -0.5], l: [-1.9, 0.1, -0.5] }), emo: 'roar', sound: 'whine', h: 1.7, live: (p, u, t) => { const k = Math.sin(t * 17) * 0.3 * ease(u, 0.45, 0.6); p[5] += k; p[8] -= k; } },
  { id: 'wiggle', name: 'Silly wiggle', face: '🐛', color: '#ffe06b', a: at({ d: 0.8, r: [-2.6, -0.6, -0.6], l: [-0.3, -0.7, -1.4] }), b: at({ d: 0.7, r: [-2.6, -0.6, -0.6], l: [-0.3, -0.7, -1.4] }), emo: 'laugh', sound: 'honk', h: 1.3, live: (p, u, t) => { const k = ease(u, 0, 0.2) * (1 - ease(u, 0.85, 1)); p[4] = Math.sin(t * 13) * 0.28 * k; p[5] += Math.sin(t * 13) * 0.5 * k; p[8] -= Math.sin(t * 13) * 0.7 * k; p[2] = Math.abs(Math.sin(t * 13)) * 0.07 * k; } },
  { id: 'foot', name: 'Foot tap', face: '🦶', color: '#ff9ecf', a: at({ d: 0.72, r: [-0.3, -0.9, 0], l: [-0.3, -0.9, 0], foot: [0.6, 0.7] }), b: at({ d: 0.5, lean: -0.2, r: [-0.3, -1.1, 0], l: [-0.3, -1.1, 0], foot: [-0.95, 0.05] }), emo: 'happy', sound: 'tap', h: 0.45 },
];
/** moves in which hands have to meet */ const REACHES = new Set(['five', 'low', 'fist', 'ten']);
const moveOf = (id: string) => MOVES.find((m) => m.id === id) ?? MOVES[0];

/** seconds: one move, the moment in it when the hands meet, walking up to each other, the cheering at the end */
const BEAT = 1.45, HIT = 0.56, WALK = 0.9, END = 2.3, ASK = 12, REACH = 3.4;
const ease = (u: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (u - a) / (b - a))); return k * k * (3 - 2 * k); };
const mixed = [...REST] as Pose;
/** how both stand `u` (0..1) into a move */
function poseAt(m: Move, u: number, t: number): Pose { const a = ease(u, 0, 0.36), b = ease(u, 0.42, HIT) , c = ease(u, 0.72, 1); for (let i = 0; i < REST.length; i++) { const q = REST[i] + (m.a[i] - REST[i]) * a, h = q + (m.b[i] - q) * b; mixed[i] = h + (REST[i] - h) * c; } m.live?.(mixed, u, t); return mixed; }
/** put arms, legs and back of a child into it (the rest of the pose was done before) */
/** how tall a child is (0.84 to 1.16) */ const tall = (kid: any): number => kid?.size?.userData.k ?? 1;
/** `up` = how much higher (or lower) than usual the hands go: the two may be of different heights */
function bend(kid: any, p: Pose, up = 0) {
  kid.inner.position.y = p[2]; kid.inner.rotation.z = p[4]; kid.torso.rotation.x = p[3];
  kid.arms[0].rotation.set(p[5] - up, 0, p[6]); kid.elbows[0].rotation.set(p[7], 0, 0); kid.arms[1].rotation.set(p[8] - up, 0, -p[9]); kid.elbows[1].rotation.set(p[10], 0, 0);
  for (let i = 0; i < 2; i++) { const l = p[11 + i * 2]; if (l || p[12 + i * 2]) { kid.legs[i].rotation.set(l, 0, 0); kid.knees[i].rotation.x = p[12 + i * 2]; } }
}

interface Go { /** the shared clock when the first move begins */ t: number; x: number; y: number; z: number; /** from the one who asked to the other */ yaw: number; m: string[] }
interface Kept { m: string[] }

export class Shakes {
  /** what goes on: nothing, waiting for a yes, picking moves, shaking */ phase: '' | 'ask' | 'pick' | 'go' = '';
  /** the friend waits for a yes: seconds left */ private asked = 0; private left = 0; private host = false; private friend = ''; private go: Go | null = null; private from: { me: THREE.Vector3; it: THREE.Vector3 } | null = null; private side = 1; private camD = 4.4;
  private mine: string[] | null = null; private theirs: string[] | null = null; private done = -1; private good = 0; private hits = new Set<number>(); private fresh = false; private paid = -1e9; private held = false; private turn = 0; private lastE = 0;
  private film: Film = { eye: V(), at: V(), fov: 46 };
  private yes: Usable = { p: V(), reach: 9, verb: () => 'Do our secret handshake', use: () => this.accept() } as Usable;
  private can: Usable = { p: V(), reach: REACH, verb: () => (this.known ? 'Do our secret handshake' : 'Make up a secret handshake'), use: () => this.ask() } as Usable;
  constructor(private T: DuoTools) {
    T.team.on('shake', ([w, d]: [string, any], f) => {
      const m = this.T.mate();
      if (w === 'ask') { if (!m || m.f.id !== f.id || !T.foot() || this.phase === 'pick' || this.phase === 'go') return; if (this.phase === 'ask') { if (T.team.me.id < f.id) this.begin(m); return; } this.asked = ASK; this.friend = f.id; m.hi = 2.6; sfx('blip'); T.ui.toast(`🤝 ${f.name} wants to do your secret handshake!`, 4); void say(`${f.name} wants to do your secret handshake!`); return; }
      if (w === 'yes') { if (this.phase === 'ask' && m && m.f.id === f.id) this.begin(m); return; }
      if (w === 'no') { if (this.phase === 'ask') this.end(); return; }
      if (f.id !== this.friend && this.phase !== 'ask') return;
      if (w === 'pick') { if (m && (T.foot() || this.phase === 'go')) { this.friend = f.id; this.host = false; this.pick(d); } else T.team.tell('shake', ['stop']); }
      else if (w === 'mine') { this.theirs = d; this.ready(); }
      else if (w === 'go') { if (m && (T.foot() || this.phase === 'pick')) { this.friend = f.id; this.start(d, false); } else T.team.tell('shake', ['stop']); }
      else if (w === 'hit') this.spark(d, 1);
      else if (w === 'new') this.fresh = true;
      else if (w === 'stop') { if (this.phase) { this.end(); T.ui.toast(`👋 ${f.name} had to go. Next time!`, 2.4); } }
    });
  }
  private get known() { return this.T.team.get('shake') as Kept | null | undefined; }
  /** the friend asked: E says yes, whatever else is near */
  answer(p: THREE.Vector3) { const m = this.asked > 0 && !this.phase ? this.T.mate() : null; if (!m || m.pos.distanceTo(p) > 9) return null; this.yes.p.copy(m.pos).setY(m.pos.y + 2.4); return { u: this.yes, d: -5 }; }
  offer(p: THREE.Vector3) { const m = this.phase ? null : this.T.mate(); if (!m || m.busy || m.look?.thing || m.pos.distanceTo(p) > REACH || !this.T.foot()) return null; this.can.p.copy(m.pos).setY(m.pos.y + 2.4); return { u: this.can, d: 7.9 }; }
  private ask() { const m = this.T.mate(); if (!m) return; this.T.wave(m); this.phase = 'ask'; this.left = ASK; this.friend = m.f.id; this.host = true; this.T.team.tell('shake', ['ask'], m.f); this.T.ui.toast(`🤝 Waiting for ${m.name}...`, 2.6); }
  private accept() { const m = this.T.mate(); this.asked = 0; if (!m || !this.T.foot()) return; this.friend = m.f.id; this.phase = 'ask'; this.left = 4; this.host = false; this.T.team.tell('shake', ['yes'], m.f); }

  /** the one who asked leads: a new handshake first, or right away */
  private begin(m: Mate) {
    this.host = true; this.friend = m.f.id; this.asked = 0; if (this.known) return this.send(this.known.m);
    const all = [...MOVES].sort(() => Math.random() - 0.5).map((q) => q.id), d = { a: all.slice(0, 5), b: all.slice(5, 10) }; this.T.team.tell('shake', ['pick', d.b], m.f); this.pick(d.a);
  }
  /** both choose at the same time, each from cards of their own */
  private pick(list: string[]) {
    if (this.phase === 'go') this.letGo(); this.phase = 'pick'; this.left = 60; this.mine = this.theirs = null; this.fresh = false; const P = this.T.player, p = P.position, m = this.T.mate();
    const c = { x: p.x, y: p.y, z: p.z, facing: m ? Math.atan2(m.pos.x - p.x, m.pos.z - p.z) : P.facing }; P.carry = c; this.hold('', () => true);
    void (async () => {
      const got: string[] = [];
      for (const w of ['first', 'second'] as const) {
        const left = list.filter((q) => !got.includes(q)).slice(0, 4).map(moveOf), i = await this.T.ui.story('🤝', `<p id="duo-pick" style="font-size:28px;font-weight:700;margin:6px 0">Pick your ${w} secret move!</p>`, left.map((q) => ({ text: q.name, face: q.face, color: q.color })), `Pick your ${w} secret move! ${left.map((q) => q.name).join(', ')}.`, 'KeyQ');
        if (this.phase !== 'pick') return; if (i < 0) { this.stop(); return; } got.push(left[i].id);
      }
      this.mine = got; this.T.team.tell('shake', ['mine', got]); this.T.ui.toast('🤝 Now the other two moves...', 2.4); this.ready();
    })();
  }
  private ready() { if (!this.host || this.phase !== 'pick' || !this.mine || !this.theirs) return; const m = [this.mine[0], this.theirs[0], this.mine[1], this.theirs[1]]; this.T.team.put('shake', { m } satisfies Kept); this.send(m); }
  private send(moves: string[]) {
    const m = this.T.mate(), T = this.T, a = T.player.position; if (!m) return this.stop(); const b = m.pos, dx = b.x - a.x, dz = b.z - a.z, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = T.ground(x, Math.max(a.y, b.y) + 0.6, z);
    if (Math.abs(a.y - b.y) > 0.7 || Math.abs(y - a.y) > 0.7) { T.team.tell('shake', ['stop']); this.end(); T.ui.toast('🤝 Find a flat place for it!', 2.6); return; }
    const g: Go = { t: T.team.now() + WALK * 1000 + 250, x, y, z, yaw: Math.atan2(dx, dz), m: moves }; T.team.tell('shake', ['go', g], m.f); this.start(g, true);
  }

  private start(g: Go, host: boolean) {
    const T = this.T, m = T.mate(); if (!m) return; const p = T.player.position; if (this.phase === 'go') this.letGo(); this.phase = 'go'; this.host = host; this.asked = 0; this.go = g; this.from = { me: p.clone(), it: m.pos.clone() }; this.done = -1; this.good = 0; this.hits.clear(); this.fresh = false; this.held = true; this.lastE = -9;
    const c = V(g.x, g.y, g.z), e = T.cam.camera.position, rx = Math.cos(g.yaw), rz = -Math.sin(g.yaw); this.side = (e.x - g.x) * rx + (e.z - g.z) * rz >= 0 ? 1 : -1; const free = (s: number) => this.room(c, V(rx * s, 0.22, rz * s)); let f = free(this.side); if (f < 3) { const o = free(-this.side); if (o > f) { f = o; this.side = -this.side; } } this.camD = Math.max(1.8, Math.min(4.6, f - 0.3));
    m.place = (q) => this.put(q); T.player.arms = (kid) => { if (this.go) bend(kid, this.pose(this.e), this.up(kid)); };
    this.hold('shake', (push, fire) => {
      const e = this.e; if (push && !this.held) { const i = Math.floor(e / BEAT); if (i >= 0 && i < g.m.length && !this.hits.has(i) && Math.abs(e / BEAT - i - HIT) < 0.3) { this.hits.add(i); this.spark(i, 0); T.team.tell('shake', ['hit', i]); } } this.held = push;
      if (fire && !this.fresh) { this.fresh = true; T.team.tell('shake', ['new']); T.ui.toast('🤝 A new handshake comes next!', 2); } this.stand(); return this.phase === 'go';
    });
    this.stand();
  }
  /** how far the camera can go back from there */
  private room(c: THREE.Vector3, d: THREE.Vector3) { const { RAPIER, world } = this.T; d.normalize(); const h = world.castRay(new RAPIER.Ray({ x: c.x + d.x * 0.7, y: c.y + 1.2, z: c.z + d.z * 0.7 }, d), 5, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); return h ? h.timeOfImpact + 0.7 : 5.7; }
  private hold(how: string, step: (push: boolean, fire: boolean) => boolean) { this.T.S.hold = { verb: '', how: how || undefined, off: () => this.stop(), shot: () => (this.phase === 'go' ? this.shot() : null), step: (_dt, _x, _y, push, fire) => (this.phase ? step(push, !!fire) : false) }; }
  /** seconds since the first move began */ private get e() { return this.go ? (this.T.team.now() - this.go.t) / 1000 : 0; }
  /** the middle of the two heights */ private get both() { return (tall(this.T.player.kid) + tall(this.T.mate()?.kid)) / 2; }
  /** how much further up this child has to reach so that the hands meet in the middle */
  private up(kid: any) { const g = this.go!, i = Math.floor(this.e / BEAT), m = g.m[i] && moveOf(g.m[i]); if (!m || !REACHES.has(m.id)) return 0; const u = this.e / BEAT - i, k = tall(kid); return ((this.both - k) * m.h * 1.5 / k) * ease(u, 0.36, HIT) * (1 - ease(u, 0.72, 1)); }
  private pose(e: number): Pose {
    const g = this.go!, n = g.m.length; if (e < 0) return REST; if (e < n * BEAT) { const i = Math.floor(e / BEAT); return poseAt(moveOf(g.m[i]), e / BEAT - i, e); }
    const u = e - n * BEAT, k = ease(u, 0, 0.25), p = mixed; for (let i = 0; i < REST.length; i++) p[i] = REST[i]; p[0] = 0.75; p[2] = Math.abs(Math.sin(u * 7)) * 0.42 * k * (1 - ease(u, 1.9, 2.3)); p[5] = p[8] = -2.9 * k; p[6] = p[9] = -0.3 - Math.sin(u * 14) * 0.2; p[7] = p[10] = -0.2; return p;
  }
  /** where one of the two stands: 0 = who asked, 1 = the other */
  private spot(who: number, from: THREE.Vector3, o: { x: number; y: number; z: number; h: number; walk: number }) {
    const g = this.go!, e = this.e, p = this.pose(e), s = who ? 1 : -1, sx = Math.sin(g.yaw), cz = Math.cos(g.yaw), w = ease(e, -WALK, 0), d = p[0] * this.both, x = g.x + sx * s * d, z = g.z + cz * s * d; o.x = from.x + (x - from.x) * w; o.z = from.z + (z - from.z) * w; o.y = from.y + (g.y - from.y) * w; o.h = g.yaw + (who ? PI : 0) + p[1]; o.walk = e < 0 && w > 0.02 ? 0.8 : 0; return p;
  }
  private o = { x: 0, y: 0, z: 0, h: 0, walk: 0 };
  private stand() { if (!this.go || !this.from) return; const P = this.T.player, o = this.o; this.spot(this.host ? 0 : 1, this.from.me, o); P.carry = { x: o.x, y: o.y, z: o.z, facing: o.h, vx: Math.sin(o.h) * o.walk * 2.5, vz: Math.cos(o.h) * o.walk * 2.5 }; P.act = { emo: this.emo(this.e) }; }
  private emo(e: number) { const g = this.go!; return e < 0 ? 'happy' : e < g.m.length * BEAT ? moveOf(g.m[Math.floor(e / BEAT)]).emo : 'laugh'; }
  /** the friend, posed here by the same sums */
  private put(m: Mate) { if (!this.go || !this.from || !m.kid) return; const o = this.o, p = this.spot(this.host ? 1 : 0, this.from.it, o), q = m.kid.g as THREE.Object3D; poseKid(m.kid, this.e, { emo: this.emo(this.e), walk: o.walk, phase: this.e * 9 }); q.position.set(o.x, o.y, o.z); q.quaternion.setFromAxisAngle(UP, o.h); bend(m.kid, p, this.up(m.kid)); m.pos.copy(q.position); }
  private shot() { const g = this.go!, e = this.e, a = Math.sin(e * 0.5) * 0.22, y = g.yaw + (this.side > 0 ? PI / 2 : -PI / 2) + a, d = this.camD - ease(e, -WALK, 0) * 0.5 + ease(e, g.m.length * BEAT, g.m.length * BEAT + 0.6) * 0.6, f = this.film; f.eye.set(g.x + Math.sin(y) * d, g.y + 1.65, g.z + Math.cos(y) * d); f.at.set(g.x, g.y + 1.15, g.z); return f; }

  /** pressed right on the beat: extra sparks */
  private spark(i: number, _who: number) { const g = this.go; if (!g || typeof i !== 'number' || !g.m[i]) return; this.good++; this.T.sp.burst(V(g.x, g.y + moveOf(g.m[i]).h * this.both, g.z), 16, [0xffe14d, 0xff7ac8, 0x7cf0ff], 3.4, 0.12, -1); sfx('sparkle', { vol: 0.7 }); }
  private meet(i: number) {
    const g = this.go!, m = moveOf(g.m[i]), c = V(g.x, g.y + m.h * this.both, g.z); sfx(m.sound, { at: c, near: 9, rate: 1 + i * 0.06 }); this.T.sp.burst(c, m.id === 'fist' ? 26 : 12, [parseInt(m.color.slice(1), 16), 0xffffff], m.id === 'fist' ? 4 : 2.6, 0.12, -1); if (m.id === 'belly' || m.id === 'fist') this.T.fx.dust(V(g.x, g.y + 0.1, g.z), 0.7, 0xffffff); 
    sfx('beep', { rate: 0.8 + i * 0.15, vol: 0.5 });
  }
  private finale() {
    const g = this.go!, c = V(g.x, g.y, g.z), T = this.T, L = T.learner(); sfx('cheer', { vol: 0.8 }); sfx('win', { vol: 0.7 }); T.sp.burst(c.clone().setY(g.y + 2.2), 34, [0xffd23f, 0xff7ac8, 0x7cf0ff, 0x9bff8a], 4.6, 0.14, -2); T.sp.firework(c.clone().add(V(0, 9, 0))); if (this.good >= 4) { T.sp.firework(c.clone().add(V(4, 11, -3))); T.sp.firework(c.clone().add(V(-4, 12, 3))); }
    if (!L) return; const f = (L.p.found ??= []); if (!f.includes('duo:shake')) { f.push('duo:shake'); L.save(); T.pay(5); T.title('🤝 Our secret handshake!'); void say('Your very own secret handshake!'); } else if (performance.now() - this.paid > 120000) T.pay(1); else return; this.paid = performance.now();
  }
  update(dt: number) {
    this.asked = Math.max(0, this.asked - dt); if (!this.phase) return; const T = this.T, m = T.mate(); this.left -= dt;
    if (this.phase === 'ask') { if (this.left <= 0 || !m) this.end(); else if (this.host && m.pos.distanceTo(T.player.position) > 12) this.end(); return; }
    if (!m || m.f.id !== this.friend) { this.end(); return; }
    if (this.phase === 'pick') { if (this.left <= 0) this.stop(); return; }
    const g = this.go!, e = this.e; for (let i = 0; i < g.m.length; i++) { const t = (i + HIT) * BEAT; if (this.lastE < t && e >= t) this.meet(i); } const n = g.m.length * BEAT; if (this.lastE < n && e >= n) this.finale(); this.lastE = e;
    if (e > n + END) { const again = this.fresh, h = this.host; this.end(); if (again && h) { T.team.put('shake', null); this.begin(m); } else if (again) { this.phase = 'ask'; this.left = 4; this.host = false; this.friend = m.f.id; } }
  }
  /** this child stopped: the friend is told */ private stop() { if (this.phase) this.T.team.tell('shake', ['stop']); this.end(); }
  private letGo() { const P = this.T.player, m = this.T.mate(); this.T.S.hold = null; P.carry = null; P.arms = null; P.act = null; if (m) m.place = null; this.go = null; }
  private end() { const was = this.phase; this.phase = ''; if (was === 'pick' || was === 'go') this.letGo(); if (was === 'pick') document.getElementById('duo-pick')?.parentElement?.querySelector<HTMLElement>('button')?.click(); /* the card goes away, its answer counts for nothing */ }
}
const UP = V(0, 1, 0);
