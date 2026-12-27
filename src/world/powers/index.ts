// The magical powers of the team world (ilya, 2026-12-27): Logan and Caleb each pick one of eight, never the same one.
// Whose power it is lasts in the family's world (`team.put('power:<name>')`), what happens with it is told as it happens
// (`team.tell('pw:...')`). F or △ outside, on foot or on top of the water; a suit, toy, snack or giant's magic that is
// in use has the button first. The other player can go along: by the hand, on the shoulder, behind the lightning.
import * as THREE from 'three';
import { POWERS, kindOf, type Own, type PowerId } from './kinds';
import { V, cl, type Hand, type Power, type PowerTools } from './tools';
import { Bubble, Fly, Giant, Speed } from './move';
import { Ice, Rainbow } from './make';
import { Hands, place, ridePose, type With } from './carry';
import { Animals } from './animals';
import { Breath } from '../drake/breath';
import { NAMES } from '../../learn/save';
import type { Mate } from '../../net/friends';
import type { Usable } from '../interiors';
import { say, stopVoice } from '../../audio/voice';

const KEY = (name: string) => `power:${name}`;
export class Powers {
  readonly group = new THREE.Group(); readonly all: { [K in PowerId]: Power } & { fly: Fly; speed: Speed; giant: Giant; ice: Ice; rainbow: Rainbow; bubble: Bubble; hands: Hands; animal: Animals };
  /** what the other players do with theirs right now */ private doing = new Map<string, { id: PowerId; t: number }>(); private told = ''; private tellT = 0;
  /** this child goes along with somebody */ private with: { m: Mate; how: With; t: number } | null = null; /** somebody goes along with this child */ private rider: { m: Mate; how: With } | null = null;
  private fx: Breath; private was = false; private held = 0; private upWas = false; private t = 0; private soft = 0; private calm = 0; private asking = false; private later = 0; private last: PowerId | null = null; private a = V();
  private take: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} };
  constructor(private k: PowerTools) {
    this.group.name = 'powers'; k.scene.add(this.group); this.fx = new Breath(this.group); this.fx.mesh.userData.noCollide = true; const mk = <T,>(C: new (k: PowerTools, fx: Breath, g: THREE.Group) => T) => new C(k, this.fx, this.group);
    this.all = { fly: mk(Fly), speed: mk(Speed), giant: mk(Giant), ice: mk(Ice), rainbow: mk(Rainbow), bubble: mk(Bubble), hands: mk(Hands), animal: mk(Animals) };
    const A = this.all; A.bubble.onOut = () => this.down(); A.bubble.onGuest = () => this.mine?.stop(); A.hands.onLifted = (m) => { this.mine?.stop(); A.bubble.stop(); this.go(m, 'hands'); }; A.hands.onDropped = () => { if (this.with?.how === 'hands') this.k.S.hold?.off(); };
    k.team.on('pw:do', (id: PowerId | null, f) => { if (id) this.doing.set(f.id, { id, t: 0 }); else this.doing.delete(f.id); }); k.team.on('pw:with', (how: With | null, f) => { const m = k.mates.mates.get(f.id); this.rider = how && m ? { m, how } : null; }); k.team.on('pw:free', () => A.hands.letGo());
    for (const n of NAMES) k.team.word<Own>(KEY(n), () => this.settle());
  }
  // ---------- whose is which ----------
  private get name() { return this.k.learner()?.p.name ?? ''; }
  of(name: string): PowerId | null { return kindOf(this.k.team.get<Own | null>(KEY(name))?.id)?.id ?? null; }
  get id() { return this.name ? this.of(this.name) : null; }
  private get mine(): Power | null { const id = this.id; return id ? this.all[id] : null; }
  /** who has it already */ owner(id: PowerId) { return NAMES.find((n) => n !== this.name && this.of(n) === id) ?? null; }
  /** Both picked the same one while they could not hear each other: whoever was first keeps it. */
  private settle() {
    const me = this.name, id = this.id; if (!me || !id) return; const o = this.owner(id); if (!o) return; const a = this.k.team.get<Own>(KEY(me))!, b = this.k.team.get<Own>(KEY(o))!; if (a.t < b.t || a.t === b.t && me < o) return;
    this.all[id].stop(); this.k.team.put(KEY(me), null); this.later = 0; this.k.ui.toast(`${kindOf(id)!.icon} ${o} was faster! Pick another power.`, 4);
  }
  set(id: PowerId) { if (this.owner(id)) return false; this.mine?.stop(); this.k.team.put(KEY(this.name), { id, t: this.k.team.now() } satisfies Own); return true; }
  /** the card with all of them; what the other player has is not on it */
  async choose() {
    if (this.asking || !this.name) return; this.asking = true; const ui = this.k.ui, other = NAMES.find((n) => n !== this.name)!; let first = true;
    try { for (;;) {
      const now = this.id, his = this.of(other), list = POWERS.filter((p) => !this.owner(p.id)), i = await ui.story('✨', `<p style="font-size:30px;font-weight:700;margin:6px 0">${now ? 'Which power do you want now?' : 'Pick your magical power!'}</p>${his ? `<p style="margin:0 0 6px">${other}: ${kindOf(his)!.icon} ${kindOf(his)!.name}</p>` : ''}`, list.map((p) => ({ text: p.name, face: p.icon, color: '#' + p.color.toString(16).padStart(6, '0'), good: p.id === now })), first ? `${now ? 'Which power do you want now?' : 'Pick your magical power!'} ${list.map((p) => p.name).join(', ')}.` : '', 'Escape');
      first = false; if (i < 0) return; const p = list[i], help = p.help.replace('%', other), how = p.how[this.k.pad() ? 1 : 0], j = await ui.story(p.icon, `<p style="font-size:32px;font-weight:700;margin:6px 0">${p.name}</p><p style="font-size:22px;margin:4px 0">${p.tell} ${help}</p><p style="font-size:20px;margin:8px 0;opacity:.8">${how}</p>`, [{ text: '✅ I want this one!', good: true }, { text: '↩️ Show me the others' }], `${p.tell} ${help}`, 'Escape'); if (j) continue;
      if (!this.set(p.id)) { ui.toast(`${p.icon} ${other} was faster! Pick another one.`, 3); continue; } stopVoice(); say(`${p.name}! That is your power now.`); const q = this.k.player.mesh.position; this.k.sp.burst(V(q.x, q.y + 1.2, q.z), 80, [p.color, 0xffffff, 0xffe14d], 6, 0.16, -2); ui.toast(`${p.icon} ${how}`, 7); return;
    } } finally { this.asking = false; this.later = 420; }
  }

  get icon() { return kindOf(this.id)?.icon ?? '✨'; }
  /** another child plays now */ quit() { if (this.with) this.k.S.hold?.off(); this.mine?.stop(); this.all.bubble.stop(); this.live = false; this.later = 0; }

  // ---------- each frame ----------
  /** how big the child is drawn (the camera steps back) */ get size() { return this.all.giant.size; }
  /** how far the camera steps back: also for who sits on a giant's shoulder, and to see what floats high up */ get view() { return Math.max(this.size, this.far); }
  /** and how far up it looks */ get up() { return this.all.hands.mine ? Math.max(0, this.far - 1) * 1.8 : 0; } private far = 1;
  /** the button belongs to the power now */ private live = false;
  /** Before the picture goes to the others. `out`: the child stands free outside, on foot or on top of the water. `mayAsk`: nothing else goes on. */
  update(dt: number, out: boolean, mayAsk: boolean, fire: boolean, up: boolean, down: boolean) {
    this.t += dt; { const q = this.all.hands.mine, to = this.with?.how === 'shoulder' ? 2.3 : q ? 1 + q.h * 0.2 : 1; this.far += (to - this.far) * Math.min(1, dt * 4); if (Math.abs(to - this.far) < 0.01) this.far = to; } const A = this.all, k = this.k, P = k.player, id = this.id, mine = this.mine; if (id !== this.last) { if (this.last) this.all[this.last].stop(); this.last = id; }
    const press = fire && !this.was, hop = up && !this.upWas; this.was = fire; this.upWas = up; this.held = fire ? this.held + dt : 0; const h: Hand = { press, fire, held: this.held, up, down }, free = out && !P.carry && !P.seat && !P.script;
    for (const [fid, d] of this.doing) if ((d.t += dt) > 9 || !k.mates.mates.has(fid)) this.doing.delete(fid); if (this.rider && !k.mates.mates.has(this.rider.m.f.id)) this.rider = null;
    A.bubble.may = free && !this.with && !(A.fly.on || A.giant.on); if (!out && !this.with) { if (this.live) mine?.stop(); A.bubble.stop(); this.live = false; } else if (!this.with) { this.live = true;
      if (A.bubble.mine) A.bubble.float(dt, hop || press); else if (mine && free) mine.step(dt, h); }
    const runners = k.mates.near.filter((m) => this.doing.get(m.f.id)?.id === 'speed'); A.speed.follow(dt, runners, free && id !== 'speed' && !mine?.on && !A.bubble.mine && !P.swimming); A.speed.trail(dt, A.speed.on, runners);
    A.fly.hand = this.rider?.how === 'hand' ? 1 : -1; for (const q of Object.values(A)) (q as Power).always(dt); this.steps(dt); this.fx.update(dt, innerHeight);
    // down from high up: softly
    if (this.soft > 0) { this.soft -= dt; if (this.soft <= 0 || P.grounded && this.soft < 11.7 || P.swimming || P.seat || P.carry || mine?.on || !out) { this.soft = 0; if (!mine?.on && !A.bubble.mine) P.floatV = null; } else P.floatV = -5; }
    // the others hear what is going on, and hear it again now and then (somebody may just have come)
    const now = mine?.on && !this.with ? id! : ''; if (now !== this.told || now && (this.tellT -= dt) <= 0) { this.told = now; this.tellT = 3; k.team.tell('pw:do', now || null); }
    this.later -= dt; this.calm = mayAsk && free && P.grounded ? this.calm + dt : 0; if (!id && this.name && this.calm > 5 && this.later <= 0 && !this.asking) void this.choose();
  }
  /** a friend who is a giant makes the ground shake here too */ private foot = 1;
  private steps(dt: number) { for (const m of this.k.mates.near) if (this.doing.get(m.f.id)?.id === 'giant' && m.kid && m.kid.g.scale.y > 3 && m.speed > 2 && this.with?.m !== m) { this.foot -= dt * Math.min(2.4, 0.6 + m.speed / 9); if (this.foot <= 0) { this.foot = 1; this.all.giant.stomp(m.pos, 1); } } }
  private down() { const P = this.k.player; if (!P.grounded && !P.swimming) { this.soft = 12; P.floatV = -5; } }

  // ---------- going along ----------
  /** the button beside a friend who flies or is big, and beside an animal that came */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    for (const m of this.k.mates.near) { const w = this.doing.get(m.f.id)?.id, how: With | null = w === 'fly' ? 'hand' : w === 'giant' && m.kid?.g.scale.y > 3 ? 'shoulder' : null; if (!how || m.look?.room !== '' || this.mine?.on || this.with) continue; const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z), dy = m.pos.y - p.y; if (d > (how === 'hand' ? 5 : 4.5) || dy < -3 || dy > 6) continue;
      this.take.p.copy(p).setY(p.y + 2.5); this.take.name = m.name; this.take.verb = () => how === 'hand' ? `Fly with ${m.name}` : `Climb on ${m.name}'s shoulder`; this.take.use = () => this.go(m, how); return { u: this.take, d: -1 }; }
    return this.all.animal.best(p);
  }
  private go(m: Mate, how: With) {
    if (this.with || this.k.S.hold) { if (how === 'hands') this.all.hands.wriggle(m); return; } const P = this.k.player, from = P.position; this.k.stopRides(); this.mine?.stop(); this.all.bubble.stop(); this.soft = 0; P.floatV = null; const W = (this.with = { m, how, t: 0 }); this.k.team.tell('pw:with', how, m.f); if (how === 'hands') this.k.ui.toast(`🖐️ ${m.name} lifts you up!`, 2.6);
    let over = false; const off = () => { if (over) return; over = true; if (this.k.S.hold === hold) this.k.S.hold = null; P.carry = null; P.seat = null; if (this.with === W) this.with = null; this.k.team.tell('pw:with', null, m.f); if (how === 'hands' && this.all.hands.liftOf(m)) this.all.hands.wriggle(m); const q = P.mesh.position; P.teleport(q.x, q.y + (how === 'shoulder' ? 0.6 : 0.05), q.z, P.facing); this.down(); };
    const to = V(), was = V().copy(from), hold = { verb: how === 'hands' ? 'Wriggle free' : how === 'hand' ? 'Let go' : 'Climb down', how: `pw-${how}`, off, step: (dt: number) => {
      const w = this.doing.get(m.f.id)?.id, still = this.with === W && this.k.mates.mates.get(m.f.id) === m && m.here && !!m.kid && (how === 'hands' ? !!this.all.hands.liftOf(m) : how === 'hand' ? w === 'fly' : w === 'giant' && m.kid.g.scale.y > 1.6); if (!still) { off(); return false; }
      W.t += dt; place(how, m.kid, m.facing, to, this.all.hands.liftOf(m)); const u = cl(W.t / 0.45, 0, 1), e = u * u * (3 - 2 * u); if (u < 1) { to.lerpVectors(from, to, e); to.y += Math.sin(u * Math.PI) * 0.8; } else if (how === 'hands') to.lerpVectors(was, to, 1 - Math.exp(-dt * 8)); if (how === 'hands') to.y = Math.max(to.y, this.k.below(to.x, to.y + 1.6, to.z) + 0.05); const vx = (to.x - was.x) / dt, vz = (to.z - was.z) / dt; was.copy(to); const f = how === 'hands' ? m.facing + Math.PI : m.facing;
      if (how === 'shoulder' && u >= 1) { P.carry = null; P.seat = { x: to.x, y: to.y + 0.05, z: to.z, facing: f }; } else P.carry = { x: to.x, y: to.y, z: to.z, facing: f, vx: cl(vx, -40, 40), vz: cl(vz, -40, 40) }; return true; } };
    this.k.S.hold = hold;
  }
  /** After the friends were put in their places, before the picture is drawn: whoever goes along is exactly where they belong. */
  pose() { const W = this.with; if (W && W.how !== 'shoulder') ridePose(W.how, this.k.player.kid, this.t, cl(W.m.speed / 16, 0, 1)); }
  after() {
    const r = this.rider; if (!r?.m.kid || !r.m.here) return; const P = this.k.player, held = this.all.hands.mine; if (r.how === 'hands' && held?.key !== 'kid:' + r.m.f.id || r.how === 'hand' && !this.all.fly.on || r.how === 'shoulder' && this.size < 2) return; const g = r.m.kid.g as THREE.Object3D; place(r.how, P.kid, P.facing, this.a, held); if (r.how === 'shoulder') this.a.y -= 0.77; if (r.how !== 'hands' || g.position.distanceTo(this.a) > 12) { if (g.position.distanceTo(this.a) < 25) g.position.copy(this.a); } else g.position.lerp(this.a, 0.5); r.m.pos.copy(g.position);
  }
  /** test: what somebody does */ get state() { return { id: this.id, on: this.mine?.on ?? false, with: this.with?.how ?? null, rider: this.rider?.how ?? null, bubble: !!this.all.bubble.mine, doing: [...this.doing.values()].map((d) => d.id) }; }
}
