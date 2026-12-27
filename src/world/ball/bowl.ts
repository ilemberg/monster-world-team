// Monster bowling: two lanes side by side, so each child has a lane and nobody waits for the other one. At the end of a
// lane sits a monster with an open mouth who swallows the pins. Walk left and right, an arrow swings, press when it
// points at the pins, then lean to steer the ball. Every lane is worked out by the browser of the one who throws there
// (`go` = the ball leaves the hand, `b` = where it rolls, `hit` = it is at the pins); pins.ts makes the same crash of it
// everywhere. The host only counts. Every pin is a point, all ten at once 5 more, the rest with the second ball 2 more.
import * as THREE from 'three';
import { HOW } from '../../ui/hud';
import { hum } from '../../audio/sfx';
import { staticBox } from '../../engine/physics';
import { FLOOR, LAND, LANES as L0 } from './plan';
import { Body, clamp, pick, rnd, Sim, V, type Setup, type Slot, type Snap, type Tools } from './sim';
import { Game, type Info, type Park } from './base';
import { Board, type Shown } from './board';
import { lamp, painted, tex, type Ground } from './site';
import { Kit } from '../kit';
import { r2 } from './feed';
import { ALL, BALL, count, crash, GIANT, HALF, LAST, RATE, SPOTS, type Crash } from './pins';
import type { Pose } from '../court/ballers';

const PI = Math.PI, B = { x: L0.x, z: (L0.z0 + L0.z1) / 2, l: 7.5, w: 12 }, FR = 5, HEAD = L0.z1 + 1.6, FOUL = L0.z0, STAND = FOUL + 0.75, HAND = 0.46, GUT = HALF + 0.22, STRIKE = 5, SPARE = 2, HIGH = 1.05;
/** the middle of a lane */ const X = (i: number) => B.x + (i ? 1 : -1) * L0.gap / 2;
Object.assign(HOW, { bowl: ['A and D to move, Space when the arrow points at the pins, then A and D to steer the ball', 'Stick to move, ✕ when the arrow points at the pins, then the stick steers the ball'] } as Record<string, [string, string]>);

/** what goes on at one lane. `k` counts the throws; `who` = whose turn (-1 = everybody here is done), `n` = 0 first ball, 1 second */
interface Lane { i: number; k: number; who: number; mask: number; n: number; st: 'aim' | 'roll' | 'crash' | 'sweep'; t: number; /** the ball, from the middle of the lane */ x: number; z: number; vx: number; v: number; big: boolean; gut: boolean; /** where the own child or a monster stands to throw */ px: number; plan: number; left: number; c: Crash | null; banged: boolean; /** pins before this throw, and new ones come */ old: number; fresh: boolean; late: number; send: number }

export class BowlSim extends Sim {
  readonly lanes: Lane[]; cells: number[][]; private end = 0; private stop = 0; private roll = V(B.x, 0.5, HEAD);
  constructor(T: Tools, set: Setup, mirror: boolean) {
    super(T, set, mirror, B); this.cells = this.men.map(() => []); this.lanes = [0, 1].map((i): Lane => ({ i, k: mirror ? -1 : 0, who: i, mask: ALL, n: 0, st: 'aim', t: 0, x: 0, z: 0, vx: 0, v: 9, big: false, gut: false, px: 0, plan: 9, left: ALL, c: null, banged: false, old: ALL, fresh: true, late: 0, send: 0 }));
    this.men.forEach((m, i) => { const [x, z] = this.seat(i); m.p.set(x, 0, z); m.face = 0; });
  }
  get eye() { return this.roll; }
  lane(m: Body) { return this.lanes[this.men.indexOf(m) % 2]; }
  turnOf(m: Body) { return this.lane(m).who === this.men.indexOf(m); }
  sum(i: number) { return this.cells[i].reduce((a, b) => a + b, 0); }
  /** monsters see how the children do, turn by turn */ get edge() { const av = (t: 0 | 1) => { let s = 0, n = 0; this.men.forEach((m, i) => { if (m.team === t) { s += this.sum(i); n += this.cells[i].length; } }); return n ? s / n : 9; }; return clamp(this.set.hard * 0.4 + (av(0) - av(1)) * 0.11, 0, 0.9); }
  /** where somebody waits for the next turn */ private seat(i: number): [number, number] { return this.men.length > 2 && i > 1 || this.lanes?.[i % 2] && this.lanes[i % 2].who !== i ? [X(i % 2) + (i % 2 ? 1 : -1) * 2.7, FOUL + 1.7] : [X(i % 2) - HAND, STAND]; }
  protected ballOut() { return []; } protected ballIn() {}
  protected extra() { return { l: this.lanes.map((l) => [l.k, l.who, l.mask, l.n]), c: this.cells }; }
  private adopt(l: Lane, p: number[], c: number[][]) { [l.k, l.who, l.mask, l.n] = p; l.st = 'aim'; l.t = 0; l.late = 0; l.c = null; l.big = false; l.plan = 9; this.men.forEach((_, i) => { if (i % 2 === l.i) this.cells[i] = [...(c[i] ?? [])]; }); }
  protected extraIn(e: any) { this.lanes.forEach((l, i) => { const p = e.l[i]; if (!this.mirror || l.k < 0) { this.adopt(l, p, e.c); return; } if (p[0] <= l.k) { l.late = 0; return; } l.late ||= this.clock; if (this.clock - l.late > 1.2) this.adopt(l, p, e.c); }); }
  load(s: Snap) { super.load(s); this.half = this.kids.some((k) => this.cells[this.men.indexOf(k)].length >= 3); }
  begin(first: string[]) { for (const k of this.kids) if (first.includes(k.id!)) k.star = 1; }
  protected keep(m: Body) { m.p.x = clamp(m.p.x, B.x - 6.5, B.x + 6.5); m.p.z = clamp(m.p.z, FOUL + 0.4, FOUL + 5); }
  protected look(m: Body) { return this.phase === 'ready' ? V(m.p.x + 0.4, 0, m.p.z + 4) : m.joy > 0 ? V(m.p.x, 0, m.p.z + 4) : this.roll; }

  // ---------- a throw ----------
  private runs(m?: Body) { return !!m && (m.own || !!m.rig && !this.mirror); }
  private launch(l: Lane, x: number, a: number, big: boolean) { const m = this.men[l.who], v = m.kid ? 9.4 - m.kind * 1.2 : 8.6 + rnd() * 1.4; this.T.out('go', [l.i, l.k, l.who, l.mask, l.n, r2(x), r2(v * Math.tan(a)), r2(v), big ? 1 : 0, this.men.map((_, i) => (i % 2 === l.i ? this.cells[i] : 0))]); this.go(l, x, v * Math.tan(a), v, big); }
  private go(l: Lane, x: number, vx: number, v: number, big: boolean) { const m = this.men[l.who]; Object.assign(l, { st: 'roll', t: 0, x, z: STAND - 0.5, vx, v, big, gut: false, c: null, banged: false, send: 0 }); m.star = big ? 0 : m.star; if (!m.far) { m.start('hit', 0.6); this.tell(m); } this.T.sound('thump', V(X(l.i) + x, 0, FOUL), 0.8, big ? 0.6 : 1, true); if (big && !this.mirror) { this.T.title('GIANT BALL!', m); this.T.burst(V(X(l.i) + x, 0.6, STAND), 40, [0xffc83d, 0xff5c7a, 0x4aa3ff], 5, 0.13, -1); } }
  /** the ball is at the pins: `left` = what stays, when another browser says so */
  private bang(l: Lane, left?: number) { l.st = 'crash'; l.t = 0; l.banged = false; l.old = l.mask; if (l.gut) { l.c = null; l.left = l.mask; } else { l.c = crash(l.mask, l.x, l.vx, l.v, l.big); l.left = left ?? l.c.left; } }
  private next(l: Lane) { const i = l.who, o = i + 2; return o < this.men.length || i > 1 ? (() => { const q = i > 1 ? i - 2 : o; return this.cells[q].length < FR ? q : this.cells[i].length < FR ? i : -1; })() : this.cells[i].length < FR ? i : -1; }
  /** the pins lie still: count */
  private settle(l: Lane) {
    const i = l.who, m = this.men[i], c = this.cells[i], had = count(l.mask), down = had - count(l.left), all = !l.left, pts = down + (all ? (l.n ? SPARE : STRIKE) : 0); if (l.n && c.length) c[c.length - 1] += pts; else c.push(pts); l.fresh = all || l.n === 1; const strike = all && !l.n;
    l.mask = l.fresh ? ALL : l.left; l.n = l.fresh ? 0 : 1; if (l.fresh) l.who = this.next(l); l.k++; l.st = 'sweep'; l.t = 0; l.big = false; l.plan = 9; m.add('pin', down); if (strike) m.add('strike'); if (all) m.joy = 1.8; else if (!down) m.sad = 1.4;
    if (this.mirror) return; const t = m.team; this.score[t] += pts; const at = V(X(l.i), 0.8, HEAD); if (all) { this.T.burst(at, strike ? 130 : 70, undefined, 7, 0.14, -2); this.T.sound('cheer', at, strike ? 0.8 : 0.5); this.T.hype(strike ? 1 : 0.7); if (strike) this.T.shake(0.5); }
    if (pts) this.T.scored(t, pts, m, strike ? 'STRIKE!' : all ? 'ALL DOWN!' : down === 1 ? '1 pin!' : `${down} pins!`); else this.T.title(m.kind ? 'Missed! Try again!' : 'Oops! In the gutter!', m); if (m.kid && m.star < 1) { m.star = Math.min(1, m.star + down * 0.025 + (strike ? 0.45 : all ? 0.3 : 0)); if (m.star >= 1) this.T.sound('shimmer', m.p, 0.6); } if (m.rig && !down) this.T.say(m, pick(['My ball likes the gutter!', 'The pins jumped away!', 'I was aiming at the sky!']));
  }
  // (every lane belongs to the one who throws there, so what comes is about a lane, not about the sender)
  got(id: string, what: string, d: any[]) { if (what === 'go' || what === 'b' || what === 'hit') this.event(this.men[0], what, d); else super.got(id, what, d); }
  protected event(_m: Body, what: string, d: any[]) {
    const l = this.lanes[d[0]]; if (!l || d[1] < l.k) return;
    if (what === 'go') { if (l.st === 'roll' && l.k === d[1]) return; if (l.k !== d[1] || l.st === 'crash') { d[9].forEach((c: number[] | 0, i: number) => { if (c && this.cells[i]) this.cells[i] = [...c]; }); } if (!this.men[d[2]]) return; l.k = d[1]; l.who = d[2]; l.mask = d[3]; l.n = d[4]; this.go(l, d[5], d[6], d[7], !!d[8]); if (!this.mirror) for (const t of [0, 1] as const) this.score[t] = this.men.reduce((a, m, i) => a + (m.team === t ? this.sum(i) : 0), 0); }
    else if (d[1] !== l.k || l.st !== 'roll') return; else if (what === 'b') { l.x += (d[2] - l.x) * 0.5; l.vx = d[4]; l.z += (d[3] - l.z) * 0.3; l.gut = !!d[5]; } else { l.x = d[2]; l.vx = d[3]; l.gut = !!d[5]; this.bang(l, d[4]); }
  }

  // ---------- the players ----------
  /** which way the arrow points right now */ swing(m: Body) { return Math.sin(this.lane(m).t * (m.kind ? 1.7 : 2.3)) * (m.kind ? 0.07 : 0.09); }
  private wait(m: Body) { const [x, z] = this.seat(this.men.indexOf(m)); this.goTo(m, x, z, 4); }
  protected human(m: Body, dt: number) {
    const a = this.hands, l = this.lane(m); if (!this.turnOf(m)) { this.wait(m); return; }
    if (l.st === 'roll') { if (!l.gut) l.vx = clamp(l.vx + a.x * 2.6 * dt, -1.4, 1.4); return; } if (l.st === 'crash') return;
    l.px = clamp(l.px + a.x * 2.4 * dt, -HALF + 0.35, HALF - 0.35); this.goTo(m, X(l.i) + l.px - HAND, STAND, 5); if (l.st !== 'aim') return; if (a.power && m.star >= 1 && !l.big) { l.big = true; this.T.sound('zap', m.p, 0.6, 0.8, true); }
    if ((a.jump || a.act) && l.t > 0.3 || l.t > 22) this.launch(l, m.p.x + HAND - X(l.i), this.swing(m), l.big);
  }
  protected brain(m: Body, dt: number) {
    void dt; const l = this.lane(m); if (!this.turnOf(m)) { this.wait(m); return; } if (l.st !== 'aim') { if (l.st === 'sweep') this.goTo(m, X(l.i) - HAND, STAND, 4); return; }
    if (l.plan > 8) { const foe = this.kids.length > 0 && !this.team(m.team).some((q) => q.kid), e = foe ? this.edge : 0.5; let s = 0, n = 0; SPOTS.forEach(([x], i) => { if (l.mask & (1 << i)) { s += x; n++; } }); l.plan = clamp((n === 10 ? (rnd() < 0.5 ? 0.2 : -0.2) : s / Math.max(1, n)) + (rnd() + rnd() + rnd() - 1.5) * (2.5 - 2.3 * e), -1.45, 1.45); }
    const d = this.goTo(m, X(l.i) + l.plan - HAND, STAND, 3.4); l.px = m.p.x + HAND - X(l.i); if (d < 0.15 && l.t > 1.1) this.launch(l, l.plan, (rnd() - 0.5) * 0.02, false);
  }
  protected play(dt: number) {
    let busy = false, eye: Lane | null = null;
    for (const l of this.lanes) {
      if (l.k < 0) continue; l.t += dt; const m = this.men[l.who], runs = this.runs(m); if (m && !m.far && l.st !== 'sweep' && (l.st !== 'aim' || Math.abs(m.p.z - STAND) < 0.2)) m.face = PI;
      if (l.st === 'aim') { if (m?.far && !this.mirror && this.phase === 'play' && l.t > 32) this.launch(l, 0.2, 0, false); /* (a child who is not there) */ } else busy = true;
      if (l.st === 'roll') {
        eye = l; const R = l.big ? GIANT : BALL, rails = m?.kind === 1, lim = HALF + 0.08 - R * (rails ? 1 : 0); l.x += l.vx * dt; l.z -= l.v * dt; if (rails && Math.abs(l.x) > lim) { l.x = Math.sign(l.x) * lim; l.vx *= -0.7; this.T.sound('tap', V(X(l.i) + l.x, 0, l.z), 0.7, 0.8, true); } else if (!rails && !l.gut && Math.abs(l.x) > HALF + (l.big ? 0.3 : 0)) { l.gut = true; l.vx = 0; this.T.sound('thump', V(X(l.i) + l.x, 0, l.z), 0.6, 0.8, true); } if (l.gut) { l.x += (Math.sign(l.x) * GUT - l.x) * Math.min(1, dt * 12); l.vx = 0; }
        const at = HEAD + 1 + R; if (runs) { if ((l.send -= dt) <= 0) { l.send = 0.12; this.T.out('b', [l.i, l.k, r2(l.x), r2(l.z), r2(l.vx), l.gut ? 1 : 0]); } if (l.z <= at) { l.x = r2(l.x); l.vx = r2(l.vx); l.v = r2(l.v); this.bang(l); this.T.out('hit', [l.i, l.k, l.x, l.vx, l.left, l.gut ? 1 : 0]); } } else { l.z = Math.max(at, l.z); if (!this.mirror && l.t > 7) { l.gut = true; this.bang(l); } }
      } else if (l.st === 'crash') { eye ??= l; if (!l.banged && l.c && l.t >= l.c.first) { l.banged = true; const p = V(X(l.i), 0.5, HEAD); this.T.sound('crash', p, 0.9, 1.25, true); this.T.sound('ball', p, 0.7, 1.5, true); } if (l.t >= (l.c ? LAST : 1.1)) this.settle(l); }
      else if (l.st === 'sweep' && l.t > (l.fresh ? 1.5 : 1)) { l.st = 'aim'; l.t = 0; const q = this.men[l.who]; if (q?.own && this.phase === 'play' && this.men.length > 2 && !l.n) this.T.title('Your turn!', q); }
    }
    if (eye) this.roll.set(X(eye.i) + eye.x, 0.5, eye.st === 'roll' ? eye.z : HEAD); else this.roll.lerp(V(B.x, 0.5, HEAD), Math.min(1, dt * 2));
    if (this.mirror || this.phase !== 'play' || busy) { this.stop = 0; return; }
    if (this.lanes.every((l) => l.who < 0)) { if ((this.end += dt) < 0.6) return; const [a, b] = this.score, w = a === b ? -1 : a > b ? 0 : 1; this.phase = 'over'; for (const m of this.men) if (w < 0 || m.team === w) m.joy = 3; else m.sad = 2; this.T.sound('cheer', V(B.x, 1, FOUL), 0.8); this.T.over(w); }
    else if (!this.half && this.kids.some((k) => { const c = this.cells[this.men.indexOf(k)].length; return c > 3 || c === 3 && !(this.turnOf(k) && this.lane(k).n); }) && (this.stop += dt) > 0.3) { this.half = true; this.phase = 'pause'; this.T.half(); }
  }
  resume() { for (const l of this.lanes) if (l.st === 'aim') l.t = Math.min(l.t, 0.2); super.resume(); }
  protected moves(m: Body, q: Pose, u: number) { const l = this.lane(m), mine = this.turnOf(m); if (m.move === 'hit') { q.up = Math.sin(Math.min(1, u * 1.4) * PI) * 0.9; q.both = true; q.lean = 0.35 * (1 - u); } else if (mine && l.st === 'aim' && this.phase !== 'ready') { q.up = 0.3; q.both = true; q.look = [X(l.i), 0.5, HEAD]; } if (mine && (l.st === 'roll' || l.st === 'crash') && m.move !== 'hit') { q.tilt = Math.sin(this.clock * 6) * 0.12; q.emo = 'wow'; } }
}

const I: Info = {
  id: 'bowl', name: 'Bowling', icon: '🎳', at: [B.x + 6.6, FOUL + 4.2, -PI / 2], out: [B.x + 6.4, FOUL + 6.4, PI], look: { color: 0xff8f4a, shape: 'squat', eyes: 2, top: 'horns', teeth: 'grin', accColor: 0x3f55c9, size: 0.95 }, voice: [59, 1.05], verb: 'Go bowling',
  hello: 'Hello hello! I am Rollo! Everybody gets a lane! Against each other, or together against two monsters?', hi: ['Roll, roll, crash! Want to bowl?', 'The pins taste like marshmallows!', 'Feed my big friends some pins!'],
  modes: [{ id: 'one', text: 'Against each other', icon: '⚡', what: 'a bowling duel' }, { id: 'two', text: 'Together', icon: '👾', what: 'bowling' }],
  first: ['A gift for you?', '🎳', 'Answer right and get a GIANT BALL!'], half: ['Snack time!', '🍿', 'Answer right and get a GIANT BALL!'], gift: ['⭐ Press F for the GIANT BALL!', '⭐ Press △ for the GIANT BALL!'], how: 'bowl',
  cheer: ['Crash!', 'Yum, pins!', 'What a roll!', 'Rolling rolling!'], prizes: [[1, 'ball-pin', '🎳 You got the bowling pin hat! It is in your closet.']], near: 26,
};

export class Bowl extends Game<BowlSim> {
  private mid3: Board; private rows: Board[]; private pins: THREE.InstancedMesh; private balls: THREE.Mesh[]; private rails: THREE.Mesh[]; private jaws: THREE.Mesh[]; private arr: THREE.Mesh; private spin = [0, 0]; private key = ''; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private ax = V(); private p = V(); private s3 = V(); readonly box = new THREE.Box3(V(B.x - 10, -1, L0.z1 - 5), V(B.x + 10, 9, FOUL + 8));
  constructor(P: Park, G: Ground) {
    super(P, I, B); const { k, g } = G, y = FLOOR, len = FOUL - L0.z1 + 1.6, mz = FOUL - len / 2;
    painted(G, B.x, FOUL + 3, 15, 6, 1024, (x) => { x.fillStyle = '#c98a4e'; x.fillRect(-7.5, -3, 15, 6); for (let i = 0; i < 38; i++) { x.fillStyle = ['#c98a4e', '#d3965a', '#bf8045', '#cf9153'][(i * 7) % 4]; x.fillRect(-7.5 + i * 0.4, -3, 0.385, 6); } for (const s of [0, 1]) { const c = X(s) - B.x; x.fillStyle = s ? '#ff6b76' : '#4aa3ff'; x.fillRect(c - HALF, -3, HALF * 2, 0.16); for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(c + i * 0.5, -1.5, 0.08, 0, 7); x.fill(); } } });
    for (const s of [0, 1]) {
      const c = X(s), col = s ? 0xe8434f : 0x2f7fe0, dark = s ? 0x9c2733 : 0x1d4f94;
      painted(G, c, mz, 4.6, len, 512, (x) => { x.fillStyle = '#2b3350'; x.fillRect(-2.3, -len / 2, 4.6, len); x.fillStyle = '#1b2140'; x.fillRect(-HALF - 0.42, -len / 2, 3.84, len); for (let i = 0; i < 12; i++) { x.fillStyle = ['#f0c98a', '#eabf7c', '#f5d49b', '#e6b872'][(i * 5) % 4]; x.fillRect(-HALF + i * 0.25, -len / 2, 0.24, len); } x.fillStyle = s ? '#e8434f' : '#2f7fe0'; for (let i = -2; i <= 2; i++) for (const o of [0.12, 0.28]) { const a = len / 2 - len * o + Math.abs(i) * 0.5; x.beginPath(); x.moveTo(i * 0.55, a - 0.6); x.lineTo(i * 0.55 + 0.14, a); x.lineTo(i * 0.55 - 0.14, a); x.fill(); } }, 0.3);
      // the monster at the end: a wall with an open mouth, the pins stand on its tongue
      const z = L0.z1 - 1.75, w = 2.5, sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, 2.7); sh.absarc(0, 2.0, 2.5, PI - 0.28, 0.28, true); sh.lineTo(w, 0); const ho = new THREE.Path(); ho.moveTo(-1.9, 0.001); ho.lineTo(-1.9, 1.25); ho.absellipse(0, 1.25, 1.9, 0.95, PI, 0, true); ho.lineTo(1.9, 0.001); sh.holes.push(ho);
      k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false, curveSegments: 20 }), col, c, y, z - 0.7).box(4, 2.4, 0.1, 0x3a0f1e, c, y + 1.2, z - 2.1).box(0.1, 2.4, 1.5, 0x4a1426, c - 1.95, y + 1.2, z - 1.4).box(0.1, 2.4, 1.5, 0x4a1426, c + 1.95, y + 1.2, z - 1.4).box(4, 0.1, 1.5, 0x4a1426, c, y + 2.35, z - 1.4).box(3.7, 0.03, 1.6, 0xff7a90, c, y + 0.01, z - 1.3);
      for (const e of [-1, 1]) k.ball(0.56, 0xffffff, c + e * 0.72, y + 3.25, z - 0.05, { sz: 0.7 }).ball(0.26, 0x1b2140, c + e * 0.66, y + 3.18, z + 0.24, { sz: 0.6 }).ball(0.08, 0xffffff, c + e * 0.58, y + 3.3, z + 0.38).cone(0.3, 0.9, 0xffe9b0, c + e * 1.9, y + 4.1, z - 0.35, { rz: -e * 0.35 }).ball(0.3, dark, c + e * 2.15, y + 1.7, z - 0.02, { sz: 0.3 });
      for (let i = 0; i < 7; i++) { const u = (i - 3) / 3.5, h = i % 2 ? 0.3 : 0.44; k.cone(0.2, h, 0xffffff, c + u * 1.62, y + 1.25 + 0.95 * Math.sqrt(1 - u * u * 0.72) - h / 2, z - 0.2, { rx: PI }); }
      for (const e of [-1, 1]) k.box(0.16, 0.7, 4.2, dark, c + e * 2.12, y + 0.35, z + 2.1).box(0.24, 0.1, 4.2, 0xffffff, c + e * 2.12, y + 0.72, z + 2.1); staticBox(G.RAPIER, G.world, c, LAND + 2, z - 1.1, 2.5, 2, 1.1);
    }
    // the ball rack between the lanes
    k.box(1, 0.5, 3.4, 0x3f55c9, B.x, y + 0.25, FOUL - 0.6).box(1.12, 0.1, 3.5, 0xffc83d, B.x, y + 0.52, FOUL - 0.6); [0xff5c7a, 0xffc83d, 0x59c46b, 0x4aa3ff, 0xb07aff].forEach((c, i) => k.ball(0.29, c, B.x, y + 0.82, FOUL + 0.7 - i * 0.66).ball(0.035, 0x1b2140, B.x - 0.07, y + 1.09, FOUL + 0.76 - i * 0.66).ball(0.035, 0x1b2140, B.x + 0.07, y + 1.09, FOUL + 0.76 - i * 0.66)); staticBox(G.RAPIER, G.world, B.x, LAND + 0.4, FOUL - 0.6, 0.5, 0.45, 1.7);
    for (const s of [-1, 1]) { lamp(G, B.x + s * 8.2, FOUL + 2, 3.4); lamp(G, B.x + s * 5.6, L0.z1 + 6, 3.4); }
    this.mid3 = new Board(g, k, B.x, 7.2, L0.z1 - 3.7, 4.6); this.rows = [0, 1].map((i) => new Board(g, k, X(i), 5.2, L0.z1 - 1.95, 5.05));
    const add = <M extends THREE.Mesh>(m: M) => { m.userData.noCollide = true; g.add(m); return m; }, paint = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), mat = paint();
    { const pts: [number, number][] = [[0, 0], [0.09, 0], [0.13, 0.12], [0.165, 0.32], [0.14, 0.52], [0.075, 0.72], [0.07, 0.78], [0.1, 0.9], [0.09, 1], [0, HIGH]], q = new Kit(), body = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(22), 16); q.add(body, 0xffffff).cyl(0.082, 0.094, 0.05, 0xe8344e, 0, 0.7, 0, {}, 16).cyl(0.086, 0.08, 0.04, 0xe8344e, 0, 0.8, 0, {}, 16); this.pins = new THREE.InstancedMesh(q.geo(), mat, 40); this.pins.frustumCulled = false; this.pins.castShadow = true; add(this.pins); }
    this.balls = [0x3f8cff, 0xff4a58].map((c) => { const q = new Kit(); q.ball(BALL, c, 0, 0, 0); q.add(new THREE.SphereGeometry(BALL, 24, 16), c); for (const s of [-1, 1]) q.ball(0.085, 0xffffff, s * 0.1, 0.12, 0.235).ball(0.042, 0x1b2140, s * 0.095, 0.125, 0.305); q.add(new THREE.TorusGeometry(0.1, 0.02, 6, 12, PI), 0x1b2140, 0, -0.04, 0.29, { rz: PI }); const m = add(new THREE.Mesh(q.geo(), paint())); (m.material as THREE.MeshStandardMaterial).emissive.setHex(0xffb020); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; m.castShadow = true; return m; });
    { const q = new Kit(); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) q.box(0.13, 0.36, 2.02, i % 2 ? 0xffffff : 0x59c46b, s * (HALF + 0.12), 0, -9 * 1.02 + i * 2.04); const o = q.geo(); this.rails = [0, 1].map((i) => { const m = add(new THREE.Mesh(o, mat)); m.position.set(X(i), y - 0.4, FOUL - 10.4); return m; }); }
    { const q = new Kit(); q.box(3.7, 0.5, 0.22, 0xffffff, 0, 0.55, 0); for (let i = 0; i < 6; i++) q.cone(0.28, 0.5, 0xffffff, (i - 2.5) * 0.6, 0.1, 0, { rx: PI }); const o = q.geo(); this.jaws = [0, 1].map((i) => { const m = add(new THREE.Mesh(o, mat)); m.position.set(X(i), y + 3, L0.z1 - 2.2); m.visible = false; return m; }); }
    { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d')!; for (let i = 0; i < 6; i++) { const a = 505 - i * 84; x.globalAlpha = 1 - i * 0.1; x.lineJoin = 'round'; for (const [w, s] of [[20, '#1b2140'], [11, '#ffe14d']] as const) { x.lineWidth = w; x.strokeStyle = s; x.beginPath(); x.moveTo(12, a - 12); x.lineTo(32, a - 46); x.lineTo(52, a - 12); x.stroke(); } } this.arr = add(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 9).rotateX(-PI / 2).translate(0, 0, -4.7), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, toneMapped: false }))); this.arr.renderOrder = 3; this.arr.visible = false; }
    this.redraw();
  }
  protected make(T: Tools, set: Setup, mirror: boolean) { return new BowlSim(T, set, mirror); }
  protected cast(mode: string, kids: Slot[], mon: (team: 0 | 1, role?: string) => Slot) { return mode === 'one' ? { men: [kids[0], kids[1] ? { ...kids[1], team: 1 as const } : mon(1)], goal: 0 } : { men: [kids[0], kids[1] ?? mon(0), mon(1), mon(1)], goal: 0 }; }
  protected demoCast() { return { men: this.P.crew.pick(2).map((mon, i): Slot => ({ team: i as 0 | 1, mon })), goal: 0 }; }
  protected opening(m: BowlSim, foe: string, vs: boolean) { return `${vs || m.men.length < 3 ? `You against ${vs ? foe : m.men[1].name}` : `Your team against ${foe}`}! ${FR} turns each! Roll!`; }
  protected told(k: Body): [number | undefined, string][] { return [[k.stats.pin, 'pin'], [k.stats.strike, 'strike']]; }
  protected board(b: Shown) { this.mid3?.show(b); }
  protected point(m: BowlSim, team: 0 | 1, by: Body | undefined, how: string) { const big = how[0] > '9' && how !== ''; if (by?.own || by?.kid && big) super.point(m, team, by, by.own ? how : `${by.name}: ${how}`); else if (big && by?.rig) super.point(m, team === m.me!.team ? (1 - team) as 0 | 1 : team, by, ''); }
  protected arrow() { return false; }
  protected superNow(m: BowlSim, k: Body) { const l = m.lane(k); return m.turnOf(k) && l.st === 'aim' && !l.big; }
  protected view(m: BowlSim, k: Body) {
    const mine = m.lane(k), other = m.lanes[1 - mine.i], l = mine.who < 0 && mine.st === 'aim' ? other : mine, c = X(l.i), own = m.men[l.who] === k; if (l.st === 'roll' || l.st === 'crash') { const z = l.st === 'crash' ? HEAD : l.z, e = Math.max(HEAD + 5.4, z + 5.2); return { eye: V(c + l.x * 0.35, l.st === 'crash' ? 3.1 : 2.7, Math.min(FOUL + 5.3, e)), at: V(c + l.x * 0.25, 0.55, Math.min(z - 1.5, HEAD + 6)), fov: 46, q: own ? 4.5 : 3 }; }
    if (l.st === 'sweep' && l.t < (l.fresh ? 0.9 : 0.55)) return { eye: V(c, 3.1, HEAD + 5.4), at: V(c, 0.55, HEAD - 1.2), fov: 46, q: 4 }; return { eye: V(c + (own ? l.px * 0.4 : 0), 3.35, FOUL + 5.3), at: V(c + (own ? l.px * 0.15 : 0), 0.7, FOUL - 9), fov: 44, q: 5 };
  }
  protected limbs(k: Body, kid: any) { const m = this.sim; if (!m) return; const l = m.lane(k), mine = m.turnOf(k), u = clamp(k.t / k.dur, 0, 1); if (k.move === 'hit') { kid.arms[1].rotation.set(0.9 - 2.9 * Math.min(1, u * 1.8), 0, 0.1); kid.arms[0].rotation.set(0.3, 0, -0.5); kid.inner.rotation.x = 0.4 * Math.sin(u * PI); kid.legs[0].rotation.x = 0.5 * (1 - u); } else if (mine && l.st === 'aim') { kid.arms[1].rotation.set(-0.75, 0, 0.12); kid.elbows[1].rotation.x = -0.75; } else if (mine && l.st === 'roll') kid.inner.rotation.z = -clamp(m.hands.x, -1, 1) * 0.3; }
  private put(i: number, x: number, y: number, z: number, tip: number, dir: number, s = 1) { this.ax.set(Math.cos(dir), 0, -Math.sin(dir)); this.pins.setMatrixAt(i, this.m4.compose(this.p.set(x, y + Math.sin(tip) * 0.15, z), this.q.setFromAxisAngle(this.ax, tip), this.s3.setScalar(s))); }
  protected draw(dt: number, m: BowlSim | null, _kid: THREE.Vector3) {
    let n = 0; const y = FLOOR; this.arr.visible = false;
    for (const i of [0, 1]) {
      const l = m?.lanes[i], c = X(i), ball = this.balls[i], who = l && m!.men[l.who], jaw = this.jaws[i]; const stand = l ? (l.st === 'sweep' ? 0 : l.st === 'crash' && l.c ? 0 : l.mask) : ALL; for (let j = 0; j < 10; j++) if (stand & (1 << j)) this.put(n++, c + SPOTS[j][0], y, HEAD - SPOTS[j][1], 0, 0);
      if (l && (l.st === 'crash' || l.st === 'sweep')) {
        const C = l.c, f = C ? (l.st === 'sweep' ? C.n - 1 : Math.min(C.n - 1, Math.floor(l.t * RATE))) * 52 : 0, sw = l.st === 'sweep' ? l.t : 0; if (C || sw) for (let j = 0; j < 10; j++) if (l.old & (1 << j)) { const up = !!(l.left & (1 << j)), goes = sw && (!up || l.fresh), a = f + 2 + j * 5, x = C ? C.f[a] : SPOTS[j][0], z = C ? C.f[a + 1] : SPOTS[j][1]; if (up && !goes) { this.put(n++, c + SPOTS[j][0], y, HEAD - SPOTS[j][1], 0, 0); continue; } const back = goes ? sw * sw * 9 : 0, zz = HEAD - z - back, s = clamp(1 - (HEAD - zz - 4.6) * 0.8, 0, 1); if (s <= 0 || goes && sw > 0.95) continue; this.put(n++, c + x * (1 - Math.min(0.5, back * 0.1)), y + (C && !up ? C.f[a + 2] : 0), zz, up ? Math.min(PI / 2, sw * 4) : C ? C.f[a + 3] : 0, up ? PI : -(C ? C.f[a + 4] : 0) + PI, s); }
        if (sw && l.fresh && l.who >= 0 && sw > 0.8) for (let j = 0; j < 10; j++) { const h = Math.max(0, 1 - (sw - 0.8 - SPOTS[j][1] * 0.06) / 0.42); this.put(n++, c + SPOTS[j][0], y + h * h * 2.6, HEAD - SPOTS[j][1], 0, 0, clamp(1.6 - h, 0.3, 1)); }
      }
      { const u = l?.st === 'sweep' ? clamp((l.t - 0.45) / 0.5, 0, 1) : 0, a = Math.sin(u * PI); jaw.visible = a > 0.01; jaw.position.y = y + 1.9 - a * 1.75; }
      const up = !!l && who?.kind === 1 && !!who.kid; this.rails[i].position.y += ((up ? y + 0.17 : y - 0.3) - this.rails[i].position.y) * Math.min(1, dt * 5); this.rails[i].visible = this.rails[i].position.y > y - 0.22;
      // the ball: in the hand, on the lane, in the pins, in the mouth
      ball.visible = false; const mat = ball.material as THREE.MeshStandardMaterial; if (!l || !who && l.st === 'aim') continue; const R = l.big ? GIANT : BALL, s = R / BALL; mat.emissiveIntensity = l.big ? 0.35 + 0.15 * Math.sin(this.t * 9) : 0;
      if (l.st === 'aim' && who && m!.phase !== 'ready' && Math.abs(who.p.z - STAND) < 0.4) { ball.visible = true; const h = who.kid ? 0.95 : 0.85 * who.rig!.m.size; ball.position.set(who.p.x + HAND + (l.big ? 0.3 : 0), y + h, who.p.z - 0.42 * (who.kid ? 1 : 1.25)); ball.scale.setScalar(s * Math.min(1, 0.3 + l.t * 4)); this.spin[i] = 0; ball.rotation.set(-0.3, Math.sin(this.t * 2) * 0.3, 0); }
      else if (l.st === 'roll') { ball.visible = true; const h = Math.max(0, 0.75 - l.t * l.t * 9); ball.position.set(c + l.x, y + R + h - (l.gut ? 0.12 : 0), l.z); this.spin[i] -= (l.v * dt) / R; ball.rotation.set(this.spin[i], 0, -l.vx * 0.08); ball.scale.setScalar(s); if (this.on || this.T.player.position.distanceTo(this.mid) < 40) hum('roll', 0.34, l.big ? 0.6 : 0.85, ball.position); }
      else if (l.st === 'crash') { const o = l.c ? Math.min(l.c.n - 1, Math.floor(l.t * RATE)) * 52 : 0, z = l.c ? HEAD - l.c.f[o + 1] : HEAD + 1 - l.t * l.v; if (z > HEAD - 5) { ball.visible = true; ball.position.set(c + (l.c ? l.c.f[o] : l.x), y + R - (l.gut ? 0.12 : 0), z); this.spin[i] -= (l.v * 0.8 * dt) / R; ball.rotation.x = this.spin[i]; ball.scale.setScalar(s); } }
      if (this.on && who?.own && l.st === 'aim' && m!.phase === 'play' && ball.visible) { this.arr.visible = true; this.arr.position.set(who.p.x + HAND, y + 0.03, FOUL + 0.2); this.arr.rotation.y = -m!.swing(who); }
    }
    this.pins.count = n; this.pins.instanceMatrix.needsUpdate = true; void this.q2;
    // who has what, over each lane
    const key = m ? m.lanes.map((l) => `${l.k},${l.who}`).join() + m.set.n + m.phase : ''; if (key === this.key) return; this.key = key; this.rows.forEach((b, i) => { if (!m) { b.show({ text: i ? 'STRIKE!' : 'HUNGRY!' }); return; } const at = m.men.length > 2 ? [i, i + 2] : [i, 1 - i]; b.show({ rows: at.map((j) => ({ name: m.men[j].name, cells: Array.from({ length: FR }, (_, a) => String(m.cells[j][a] ?? '')), sum: String(m.sum(j)), turn: m.lanes[j % 2].who === j, red: m.men[j].team === 1 })) }); });
  }
}
void LAND;
