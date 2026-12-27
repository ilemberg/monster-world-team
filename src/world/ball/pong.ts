// Monster ping pong on a table as big as a car. The ball always lands on the table: what counts is to stand where it comes
// and to swing at the right moment (a ring in the air closes until then). The better the moment, the faster it goes; the
// stick picks the side. A flight is one `Stroke` (from, to, how long), sent once; every browser plays it by itself, and
// the browser of the child it flies to says whether it was hit. So both see their own swing at once, however slow the line.
import * as THREE from 'three';
import { HOW } from '../../ui/hud';
import { staticBox } from '../../engine/physics';
import { FLOOR, LAND, PONG as B } from './plan';
import { Body, clamp, pick, rnd, Sim, V, type Hands, type Setup, type Slot, type Snap, type Tools } from './sim';
import { Game, type Info, type Park } from './base';
import { Board, type Shown } from './board';
import { Fans, fence, lamp, painted, type Ground } from './site';
import { r2 } from './feed';
import type { Pose } from '../court/ballers';

/** half the table, how high, where players stand (from the middle), where the ball is hit */
const TL = 2.7, TW = 1.55, TH = 0.82, HOME = TL + 0.95, HITX = TL + 0.6, HITY = 1.12, R = 0.12, PI = Math.PI;
Object.assign(HOW, { pong: ['Go where the ball comes, press Space when the ring is small. The arrow keys pick the side', 'Go where the ball comes, press ✕ when the ring is small. The stick picks the side'] } as Record<string, [string, string]>);
/** which way a team plays: the first one stands in the west */
const side = (t: 0 | 1) => (t ? -1 : 1);
interface Stroke { by: Body; to: Body; x0: number; y0: number; z0: number; /** where it bounces on the table, and where it is hit */ zb: number; ze: number; /** seconds until it can be hit */ d: number; fire: boolean; t: number; /** a monster made up its mind */ plan: number }

export class PongSim extends Sim {
  readonly ball = V(B.x, 1.2, B.z); str: Stroke | null = null; /** which rally, who begins it, how many hits */ rally = 0; srv: Body | null = null; len = 0; private wait = 1; private srvT = 0; private first: 0 | 1 = 0; private stop = 0; private bounced = false; private gone = false;
  get eye() { return this.ball; } get edge() { return clamp(0.32 + this.set.hard * 0.6 + (this.score[0] - this.score[1]) * 0.11, 0.02, 1); }
  get two() { return this.men.length > 2; }
  protected ballOut() { return []; } protected ballIn() {}
  protected extra() { return { k: this.rally, s: this.srv ? this.men.indexOf(this.srv) : -1, f: this.first }; }
  protected extraIn(e: any) { if (this.mirror) { if (e.k > this.rally && e.s >= 0) this.ready(e.k, this.men[e.s]); } else { this.rally = e.k; this.first = e.f; this.str = this.srv = null; this.wait = 1.4; } }
  load(s: Snap) { super.load(s); this.half = Math.max(...s.sc) >= Math.ceil(this.set.goal / 2); }
  begin(first: string[]) { const k = this.kids.find((m) => m.id === first[0]); this.first = k ? k.team : this.kids.length === 1 ? 1 : rnd() < 0.5 ? 0 : 1; if (this.kids.length > 1 && !this.two && !k) this.first = rnd() < 0.5 ? 0 : 1; this.wait = 0.8; }
  resume() { if (this.phase === 'pause') { super.resume(); this.wait = 1; } }
  /** the ball is hit with the paddle hand, beside the body, so nobody stands in front of it */ private hand(m: Body) { return side(m.team) * 0.58; }
  private lane(m: Body) { return this.two ? (m.n ? 1 : -1) * TW * 0.55 : 0; }
  protected keep(m: Body) { const s = -side(m.team), l = this.lane(m), w = this.two ? 1.45 : 2.5; m.p.x += (B.x + s * HOME - m.p.x) * 0.2; m.p.z = clamp(m.p.z, B.z + l - w, B.z + l + w); }
  protected free(m: Body) { return m.move === 'play' || m.move === 'hit'; }
  private fill(m: Body, n: number) { if (m.kid && m.star < 1) { m.star = Math.min(1, m.star + n); if (m.star >= 1) this.T.sound('shimmer', m.p, 0.6, 1, m.far); } }

  // ---------- a rally ----------
  /** this one begins */
  private ready(k: number, m: Body) { this.rally = k; this.srv = m; this.str = null; this.len = 0; this.srvT = 0; this.gone = false; for (const q of this.men) q.k = 0; if (!this.mirror) this.T.out('srv', [k, this.men.indexOf(m)]); if (m.own) this.T.title('You begin!', m); }
  /** the ball where it is `u` seconds after it was hit */
  private at(s: Stroke, u: number, p: THREE.Vector3) {
    const dir = side(s.by.team), tb = s.d * (s.fire ? 0.62 : 0.56), xb = B.x + dir * TL * (s.fire ? 0.7 : 0.5), xe = B.x + dir * HITX, h = s.fire ? 0.16 : 0.42 + 0.3 * s.d; if (u < tb) { const k = u / tb; return p.set(s.x0 + (xb - s.x0) * k, s.y0 + (TH + R - s.y0) * k + 4 * h * k * (1 - k), s.z0 + (s.zb - s.z0) * k); }
    const k = (u - tb) / (s.d - tb), h2 = s.fire ? 0.12 : 0.36; let y = TH + R + (HITY - TH - R) * k + 4 * h2 * k * (1 - k); if (y < R) { const over = Math.min(1, (R - y) * 0.5); y = R + Math.abs(Math.sin(over * 5)) * 0.4 * (1 - over); } return p.set(xb + (xe - xb) * Math.min(k, 3), y, s.zb + (s.ze - s.zb) * Math.min(k, 3));
  }
  /** `q` = how good the moment was, `z` = -1..1 where to */
  private hit(m: Body, q: number, z: number, fire: boolean) {
    const serve = !this.str, foe = this.team(m.team ? 0 : 1), zb = B.z + clamp(z, -1, 1) * (TW - 0.3), x0 = m.p.x + side(m.team) * 0.35, z0 = serve ? m.p.z + this.hand(m) * 0.6 : clamp(this.ball.z, m.p.z + this.hand(m) - 0.8, m.p.z + this.hand(m) + 0.8), ze = B.z + clamp(zb - B.z + (zb - z0) * 0.35, -1.9, 1.9), to = this.two ? foe.reduce((a, b) => (Math.abs(ze - B.z - this.lane(b)) < Math.abs(ze - B.z - this.lane(a)) ? b : a)) : foe[0];
    const d = serve ? 1.4 + (to.kid ? to.kind * 0.2 : 0) : fire ? 0.62 + (to.kid ? 0.16 + to.kind * 0.12 : 0) : (1.24 - 0.32 * q + (to.kid ? to.kind * 0.2 : 0)) * Math.max(0.76, Math.pow(0.985, this.len));
    this.T.out('st', [this.rally, this.men.indexOf(m), this.men.indexOf(to), r2(x0), r2(serve ? 1.25 : clamp(this.ball.y, 0.8, 1.6)), r2(z0), r2(zb), r2(ze), r2(d), fire ? 1 : 0, r2(q)]); this.fly({ by: m, to, x0, y0: serve ? 1.25 : clamp(this.ball.y, 0.8, 1.6), z0, zb, ze, d, fire, t: 0, plan: -1 }, q);
  }
  private fly(s: Stroke, q: number) {
    const m = s.by; this.str = s; this.srv = null; this.len++; this.bounced = this.gone = false; if (!m.far) { m.start('hit', 0.3); this.tell(m); } this.T.sound('tap', V(s.x0, s.y0, s.z0), 1, s.fire ? 0.6 : 0.95 + q * 0.3, true); if (m.kid) { m.add('hit'); m.stats.long = Math.max(m.stats.long ?? 0, this.len); if (!this.mirror) this.fill(m, 0.05 + q * 0.09); }
    if (s.fire) { this.T.sound('zap', m.p, 0.8, 1, true); if (m.own) { m.star = 0; this.T.shake(0.6); } if (!this.mirror) { m.star = 0; this.T.title('FIRE SMASH!', m); this.T.burst(V(s.x0, s.y0, s.z0), 50, [0xff7a1a, 0xffd21f, 0xff3d3d], 6, 0.14, -1); this.T.hype(0.8); } } else if (q > 0.86 && m.own && this.len > 1) { this.T.title('Perfect!', m); this.T.burst(V(s.x0, s.y0, s.z0), 5, [0xffffff, 0x9be15d], 3, 0.1, -1); }
    if (!this.mirror && this.len % 10 === 0) { this.T.title(`${this.len} hits!`); this.T.hype(1); }
  }
  /** nobody hit it: a point for the others */
  private missed(m: Body) { if (this.gone) return; this.gone = true; if (this.mirror) { this.T.out('miss', [this.rally]); return; } this.point(m.team ? 0 : 1, this.str!.by, this.str!.fire ? 'FIRE SMASH!' : ''); m.sad = 1.6; }
  private point(t: 0 | 1, by: Body, how: string) {
    if (this.phase !== 'play') return; this.score[t]++; by.add('point'); by.joy = 1.3; this.fill(by, 0.12); for (const k of this.kids) if (k.team !== t) this.fill(k, 0.1); this.T.scored(t, 1, by, how); this.T.hype(Math.min(1, 0.4 + this.len * 0.05)); this.wait = 1.7;
    if (this.score[t] >= this.set.goal) { this.phase = 'over'; for (const m of this.men) if (m.team === t) m.joy = 3; else m.sad = 3; this.T.sound('cheer', this.ball, 0.8); this.T.over(t); } else if (!this.half && this.score[t] >= Math.ceil(this.set.goal / 2)) { this.half = true; this.stop = 1.3; }
  }
  /** (a game that only monsters play has nobody to say it) */ got(id: string, what: string, d: any[]) { if (this.mirror && (what === 'st' || what === 'srv')) this.event(this.men[0], what, d); else super.got(id, what, d); }
  protected event(m: Body, what: string, d: any[]) {
    if (what === 'srv') { if (this.mirror && d[0] > this.rally) this.ready(d[0], this.men[d[1]]); }
    else if (what === 'st') { if (d[0] !== this.rally && !this.mirror) return; if (this.mirror) this.rally = Math.max(this.rally, d[0]); const by = this.men[d[1]], to = this.men[d[2]]; if (!by || !to || !this.mirror && (by !== m || this.phase !== 'play' || (this.str ? this.str.to !== m : this.srv !== m))) return; this.fly({ by, to, x0: d[3], y0: d[4], z0: d[5], zb: d[6], ze: d[7], d: d[8], fire: !!d[9], t: 0, plan: -1 }, d[10]); }
    else if (what === 'miss') { if (d[0] === this.rally && this.str?.to === m) this.missed(m); }
  }
  /** how far from the right moment is still good, for this child */ window(m: Body) { return 0.19 + m.kind * 0.09; }
  protected human(m: Body, dt: number) {
    const a = this.hands, s = this.str, mine = s?.to === m && !this.gone; m.wantZ = Math.abs(a.z) > 0.2 ? a.z * 5.4 : 0; m.wantX = 0; if (!m.wantZ && mine) { const v = 1.6 + m.kind * 2.2; m.wantZ = clamp((s!.ze - this.hand(m) - m.p.z) * 5, -v, v); } else if (!m.wantZ && s && !mine) m.wantZ = clamp((B.z + this.lane(m) - m.p.z) * 2, -1.5, 1.5);
    const go = a.jump || a.act || a.power, fire = a.power && m.star >= 1; if (this.srv === m) { this.srvT += dt; if (go && this.srvT > 0.3 || this.srvT > 6) this.hit(m, 0.2, a.z || (rnd() - 0.5), false); return; }
    if (mine) { const w = this.window(m), off = Math.abs(s!.t - s!.d); if (go && m.cool <= 0) { if (off <= w && Math.abs(this.ball.z - this.hand(m) - m.p.z) < 1.05 + m.kind * 0.3) { this.hit(m, 1 - off / w, Math.abs(a.z) > 0.3 ? Math.sign(a.z) * 0.95 : (rnd() - 0.5) * 0.9, fire); return; } m.start('hit', 0.3); this.tell(m); m.cool = 0.26; this.T.sound('swish', m.p, 0.4, 1.4, true); } if (s!.t > s!.d + w) this.missed(m); }
    else if (go && m.cool <= 0 && m.move === 'play') { m.start('hit', 0.3); this.tell(m); m.cool = 0.3; }
  }
  protected brain(m: Body, dt: number) {
    const foe = this.kids.length > 0 && !this.team(m.team).some((q) => q.kid), e = foe ? this.edge : this.kids.length ? 0.55 : 0.6, s = this.str; let z = B.z + this.lane(m) + Math.sin(this.clock * 1.6 + m.n * 2) * 0.25; if (this.srv === m) { this.srvT += dt; if (this.srvT > 1.1) this.hit(m, 0.1, (rnd() - 0.5) * 1.2, false); }
    else if (s?.to === m && !this.gone) {
      if (s.plan < 0) { const q = clamp((1.3 - s.d) / 0.5, 0, 1), far = Math.abs(s.ze - this.hand(m) - m.p.z); s.plan = rnd() < (s.fire ? 0.1 + e * 0.12 : 0.97 - q * (0.34 - 0.27 * e) - far * (0.13 - 0.08 * e) - Math.min(this.len, 16) * (0.022 - 0.018 * e)) ? 1 : rnd() < 0.5 ? 0.5 : 0; m.k = (rnd() < 0.5 ? -1 : 1) * 1.15; }
      z = s.ze - this.hand(m) + (s.plan ? 0 : m.k); if (s.plan === 1 && s.t >= s.d - 0.02 + (rnd() - 0.5) * 0.02) { const o = this.team(m.team ? 0 : 1)[0], open = !this.two && rnd() < e * 0.7 ? (o.p.z > B.z ? -1 : 1) : (rnd() - 0.5) * 2; this.hit(m, rnd() * (0.2 + 0.75 * e), open * (0.35 + 0.6 * e), false); return; }
      if (s.plan === 0.5 && s.t > s.d + 0.1 && m.move === 'play' && m.cool <= 0) { m.start('hit', 0.3); m.cool = 1; } if (s.t > s.d + 0.24) { this.missed(m); if (foe && rnd() < 0.5) this.T.say(m, pick(['Where did it go?', 'My paddle has a hole!', 'Too fast for me!', ...m.spec.lines])); }
    }
    m.wantX = 0; m.wantZ = clamp((z - m.p.z) * 7, -1, 1) * Math.min(4.6 + e * 1.6, Math.abs(z - m.p.z) * 7);
  }
  protected play(dt: number) {
    for (const m of this.men) if (!m.far) { const f = (side(m.team) * PI) / 2; m.face = f; } const s = this.str; if (s) { s.t += dt; this.at(s, s.t, this.ball); const tb = s.d * (s.fire ? 0.62 : 0.56); if (!this.bounced && s.t >= tb) { this.bounced = true; this.T.sound('ball', this.ball, 0.5, 1.7, true); } if (s.fire && rnd() < 0.7) this.T.burst(this.ball.clone(), 3, [0xff7a1a, 0xffd21f, 0xff3d3d], 1.5, 0.12, 1); }
    else if (this.srv) { const m = this.srv; this.ball.set(m.p.x + side(m.team) * 0.42, m.p.y + 1.18 + Math.abs(Math.sin(this.clock * 4)) * 0.16, m.p.z + this.hand(m) * 0.6); }
    if (this.mirror || this.phase !== 'play') return; if (this.stop > 0) { if ((this.stop -= dt) <= 0) { this.phase = 'pause'; this.str = null; this.T.half(); } return; }
    if (this.srv?.far && (this.srvT += dt) > 9) this.hit(this.srv, 0.2, 0, false); // (a child who is not there)
    if (s && !this.gone && s.to.far && s.t > s.d + 2) this.missed(s.to);
    if ((!s && !this.srv || this.gone) && (this.wait -= dt) <= 0) { const n = this.score[0] + this.score[1], t = ((this.first + Math.floor(n / 2)) % 2) as 0 | 1, l = this.team(t); this.ready(this.rally + 1, l[Math.floor(n / 4) % l.length]); }
  }
  protected moves(m: Body, q: Pose, u: number) { q.lean = 0.1; q.up = m.move === 'hit' ? 0.35 + 0.5 * Math.sin(Math.min(1, u * 1.3) * PI) : 0.12; if (m.move === 'hit') q.spin = 0.7 * Math.sin(u * PI); }
}

const I: Info = {
  id: 'pong', name: 'Ping pong', icon: '🏓', at: [B.x, B.z + B.w + 2.6, 0], out: [B.x, B.z + B.w + 5.4, PI], look: { color: 0x5bd0b0, shape: 'pear', eyes: 1, top: 'antenna', teeth: 'one', accColor: 0xe8344e, size: 0.92 }, voice: [83, 0.95], verb: 'Play ping pong',
  hello: 'Ping! Hello! I am Pongo! Pong! Against each other, or together against two monsters?', hi: ['Ping! Pong! Ping! Want to play?', 'My table is as big as a car!', 'Left, right, left, right! Ping pong!'],
  modes: [{ id: 'one', text: 'Against each other', icon: '⚡', what: 'ping pong against you' }, { id: 'two', text: 'Together', icon: '👾', what: 'ping pong' }],
  first: ['Who begins?', '🏓', 'Answer right and you begin!'], half: ['Half time!', '🥤', 'Answer right and get a FIRE SMASH!'], gift: ['⭐ When the ball comes, press F: FIRE SMASH!', '⭐ When the ball comes, press △: FIRE SMASH!'], how: 'pong',
  cheer: ['Point!', 'What a shot!', 'Ping pong power!', 'Too fast for them!', 'Zoom!'], prizes: [[1, 'ball-paddle', '🏓 You got the giant paddle for your back! It is in your closet.']], near: 18,
};

export class Pong extends Game<PongSim> {
  private bd: Board[] = []; private fans: Fans; private ball: THREE.Mesh; private trail: THREE.InstancedMesh; private past: THREE.Vector3[] = Array.from({ length: 9 }, () => V()); private sh: THREE.Mesh; private ring: THREE.Mesh; private spot: THREE.Mesh; private bats: THREE.Mesh[]; private cols: THREE.Material[]; private m4 = new THREE.Matrix4(); private loc = new THREE.Matrix4(); private q = new THREE.Quaternion(); private one = V(1, 1, 1); readonly box = new THREE.Box3(V(B.x - 11, -1, B.z - 12), V(B.x + 11, 9, B.z + 9));
  constructor(P: Park, Gd: Ground) {
    super(P, I, B); const { k, g } = Gd, y = FLOOR;
    painted(Gd, B.x, B.z, B.l * 2, B.w * 2, 1024, (x) => { x.fillStyle = '#6b55c9'; x.fillRect(-B.l, -B.w, B.l * 2, B.w * 2); x.fillStyle = '#7a64d8'; for (let i = -7; i < 7; i++) for (let j = -5; j < 5; j++) if ((i + j) & 1) x.fillRect(i, j, 1, 1); x.strokeStyle = '#ffe14d'; x.lineWidth = 0.14; x.strokeRect(-B.l + 0.3, -B.w + 0.3, B.l * 2 - 0.6, B.w * 2 - 0.6); for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#4aa3ff' : '#ff6b76'; x.beginPath(); x.roundRect(s * HOME - 0.7, -2.6, 1.4, 5.2, 0.5); x.fill(); } });
    for (const s of [-1, 1]) fence(Gd, B.x + s * (B.l + 0.1), B.z - B.w, B.x + s * (B.l + 0.1), B.z + B.w, s < 0 ? 0x2f7fe0 : 0xe8434f, 0xffffff, 0.6);
    // the table
    k.box(TL * 2 + 0.16, 0.1, TW * 2 + 0.16, 0xffffff, B.x, y + TH - 0.09, B.z).box(TL * 2, 0.16, TW * 2, 0x1f8a70, B.x, y + TH - 0.1, B.z).box(TL * 1.5, 0.14, 0.5, 0x14604e, B.x, y + 0.6, B.z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(0.11, 0.16, TH - 0.1, 0xffc83d, B.x + sx * TL * 0.72, y + (TH - 0.1) / 2, B.z + sz * TW * 0.66).ball(0.2, 0xff5c7a, B.x + sx * TL * 0.72, y + 0.1, B.z + sz * TW * 0.66, { sy: 0.6, sz: 1.3 });
    { const t = painted(Gd, B.x, B.z, TL * 2, TW * 2, 1024, (x) => { x.fillStyle = '#1f9a7c'; x.fillRect(-TL, -TW, TL * 2, TW * 2); x.strokeStyle = '#fff'; x.lineWidth = 0.1; x.strokeRect(-TL + 0.05, -TW + 0.05, TL * 2 - 0.1, TW * 2 - 0.1); x.lineWidth = 0.04; x.beginPath(); x.moveTo(-TL, 0); x.lineTo(TL, 0); x.stroke(); }, 0.45, y + TH - 0.012); t.castShadow = false; }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2 + 0.3, 0.26).rotateY(PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); net.position.set(B.x, y + TH + 0.12, B.z); net.userData.noCollide = true; g.add(net); k.box(0.05, 0.05, TW * 2 + 0.36, 0xffffff, B.x, y + TH + 0.25, B.z); for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.32, 0x2b3350, B.x, y + TH + 0.12, B.z + s * (TW + 0.17)).ball(0.09, 0xffc83d, B.x, y + TH + 0.32, B.z + s * (TW + 0.17)); staticBox(Gd.RAPIER, Gd.world, B.x, LAND + 0.5, B.z, TL, 0.5, TW);
    this.fans = new Fans(Gd, B.x, B.z - B.w - 1.9, 13.8, 0, [0xb07aff, 0xffc83d, 0x5bd0b0]); for (const s of [-1, 1]) this.bd.push(new Board(g, k, B.x + s * 9.4, 3.3, B.z, 6.6, (-s * PI) / 2)); for (const s of [-1, 1]) lamp(Gd, B.x + s * (B.l + 0.8), B.z + B.w + 0.8, 3.2);
    const glow = (c: number, o = 1) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }), add = (m: THREE.Mesh) => { m.userData.noCollide = true; g.add(m); return m; };
    this.ball = add(new THREE.Mesh(new THREE.SphereGeometry(R, 18, 12), new THREE.MeshStandardMaterial({ color: 0xff8a1f, roughness: 0.4, emissive: 0xff6a00, emissiveIntensity: 0.5 }))); this.ball.castShadow = true; this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 10, 7), glow(0xffc04a, 0.32), 9); this.trail.frustumCulled = false; this.trail.userData.noCollide = true; g.add(this.trail);
    this.sh = add(new THREE.Mesh(new THREE.CircleGeometry(R * 1.2, 16).rotateX(-PI / 2), glow(0x0c2a22, 0.45))); this.ring = add(new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48), glow(0xffe14d, 0.95))); this.spot = add(new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), glow(0xffffff, 0.35))); for (const q of [this.ring, this.spot]) { q.renderOrder = 7; (q.material as THREE.Material).depthTest = false; q.rotation.order = 'YXZ'; }
    // paddles: blue, red
    const face = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, vertexColors: true }), geo = (() => { const a = new THREE.CylinderGeometry(0.2, 0.2, 0.035, 26).rotateX(PI / 2), h = new THREE.CylinderGeometry(0.035, 0.045, 0.2, 10).translate(0, -0.27, 0), pos: number[] = [], nor: number[] = [], col: number[] = []; for (const [q, c] of [[a.toNonIndexed(), [1, 1, 1]], [h.toNonIndexed(), [0.9, 0.7, 0.42]]] as const) { pos.push(...(q.attributes.position.array as Float32Array)); nor.push(...(q.attributes.normal.array as Float32Array)); for (let i = 0; i < q.attributes.position.count; i++) col.push(...c); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o; })(), mats = [face(0x3f8cff), face(0xff4a58)]; this.cols = mats; this.bats = [0, 1, 2, 3].map((i) => { const b = add(new THREE.Mesh(geo, mats[i % 2])); b.castShadow = true; b.visible = false; b.matrixAutoUpdate = false; return b; });
    this.redraw();
  }
  protected make(T: Tools, set: Setup, mirror: boolean) { return new PongSim(T, set, mirror, B); }
  protected cast(mode: string, kids: Slot[], mon: (team: 0 | 1, role?: string) => Slot) { return mode === 'one' ? { men: [kids[0], kids[1] ? { ...kids[1], team: 1 as const } : mon(1)], goal: 7 } : { men: [kids[0], kids[1] ?? mon(0), mon(1), mon(1)], goal: 7 }; }
  protected demoCast() { return { men: this.P.crew.pick(4).map((mon, i): Slot => ({ team: (i % 2) as 0 | 1, mon })), goal: 5 }; }
  protected opening(m: PongSim, foe: string, vs: boolean) { return `${vs || m.men.length < 3 ? `You against ${vs ? foe : m.men[1].name}` : `Your team against ${foe}`}! ${m.set.goal} points win!`; }
  protected told(k: Body): [number | undefined, string][] { return [[k.stats.point, 'point'], [k.stats.hit, 'hit']]; }
  protected board(b: Shown) { for (const q of this.bd ?? []) q.show(b); }
  /** seen from behind the own child: right on the stick is right in the picture */
  protected steer(h: Hands, k: Body) { h.z = h.x * side(k.team); h.x = 0; }
  protected view(_m: PongSim, k: Body) { const s = side(k.team), z = (k.p.z - B.z) * 0.45; return { eye: V(B.x - s * (HOME + 4.3), 4.5, B.z + z), at: V(B.x + s * 0.6, 0.95, B.z + z * 0.4), fov: 46, q: 6 }; }
  protected arrow() { return false; }
  protected limbs(k: Body, kid: any) { const u = clamp(k.t / k.dur, 0, 1), h = k.move === 'hit', a = h ? Math.sin(Math.min(1, u * 1.25) * PI) : 0; kid.arms[0].rotation.set(-0.95 - 0.75 * a, 0, h ? -0.55 + 1.1 * u : -0.25); kid.elbows[0].rotation.x = -0.5 + 0.4 * a; kid.arms[1].rotation.set(-0.4, 0, 0.35); kid.torso.rotation.y = h ? 0.5 - u : 0; kid.inner.rotation.x = 0.06; }
  protected draw(dt: number, m: PongSim | null, kid: THREE.Vector3) {
    void kid; const t = this.t, b = this.ball.position, live = !!m && (!!m.str || !!m.srv); this.fans.update(t, this.hype); if (m && live) b.set(m.ball.x, m.ball.y + FLOOR, m.ball.z); else b.set(B.x - 1, FLOOR + TH + R, B.z + 0.6); this.ball.scale.setScalar(m?.str?.fire ? 1.5 : 1); (this.trail.material as THREE.MeshBasicMaterial).color.setHex(m?.str?.fire ? 0xff4a1a : 0xffc04a);
    const p = this.past, jump = p[0].distanceTo(b) > 2.5; for (let i = p.length - 1; i > 0; i--) if (jump) p[i].copy(b); else p[i].lerp(p[i - 1], Math.min(1, dt * 45)); p[0].copy(b); this.trail.visible = !!m?.str; if (this.trail.visible) { p.forEach((q, i) => this.trail.setMatrixAt(i, this.m4.compose(q, this.q.identity(), this.one.setScalar((1 - i / 10) * this.ball.scale.x)))); this.trail.instanceMatrix.needsUpdate = true; this.one.setScalar(1); }
    const over = Math.abs(b.x - B.x) < TL && Math.abs(b.z - B.z) < TW; this.sh.position.set(b.x, FLOOR + (over ? TH + 0.004 : 0.02), b.z);
    // the ring that closes until it is time to swing
    const k = this.on ? m?.me : null, s = m?.str, mine = !!k && s?.to === k && m!.phase === 'play' && s.t < s.d + m!.window(k); this.ring.visible = this.spot.visible = mine; if (mine) { const left = s!.d - s!.t, w = m!.window(k!), d = side(k!.team), x = B.x - d * HITX, now = Math.abs(left) <= w; for (const q of [this.spot, this.ring]) { q.position.set(x, FLOOR + HITY, s!.ze); q.rotation.set(-0.6, (-d * PI) / 2, 0); } this.ring.scale.setScalar(0.38 + Math.max(0, left) * 1.25); (this.ring.material as THREE.MeshBasicMaterial).color.setHex(now ? 0x6dff7a : 0xffe14d); (this.spot.material as THREE.MeshBasicMaterial).color.setHex(now ? 0x6dff7a : 0xffffff); }
    this.bats.forEach((o, i) => { const q = m?.men[i], own = q?.own ? this.T.player.kid : q?.kid ? this.P.mates?.mates.get(q.id!)?.kid : null, bone: THREE.Object3D | undefined = q ? (q.rig ? q.rig.m.elbows[0] : own?.elbows[0]) : undefined; o.visible = !!bone; if (!q || !bone) return; o.material = this.cols[q.team]; bone.updateWorldMatrix(true, false); const z = q.rig ? 1.35 : 1; this.loc.compose(this.a3.set(0, q.rig ? -0.5 : -0.36, q.rig ? 0.16 : 0.12), this.q.setFromEuler(this.eu.set(PI - 0.75, 0, 0)), this.b3.setScalar(z)); o.matrix.multiplyMatrices(bone.matrixWorld, this.loc); });
  }
  private a3 = V(); private b3 = V(); private eu = new THREE.Euler();
}
