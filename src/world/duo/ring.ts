// A place for a silly fight of two (bout.ts holds the rules): who starts it, calling the friend, picking, the questions
// before and in the middle, the camera, the prizes. The sword play (swords.ts) and the robot battles build on it and
// only say how it looks. Whoever just stands beside it sees everything too.
import * as THREE from 'three';
import type { Actions } from '../../engine/input';
import type { Mate } from '../../net/friends';
import { Table } from '../../net/table';
import type { Place } from '../../ui/map';
import type { Usable } from '../interiors';
import { say, type VoiceStyle } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { V, pick, type Film } from '../beach/house';
import { Bout, type Hands, type Man, type Mode, type Phase, type Rules, type Shared, type View } from './bout';
import type { DuoTools } from './index';

export interface RingLook { id: string; /** "Come and play ..." */ what: string; icon: string; title: string; /** the one who starts it */ boss: string; voice: VoiceStyle; /** middle of the ring, and its floor */ at: THREE.Vector3; /** where the starter stands, and where the child is afterwards */ host: THREE.Vector3; exit: THREE.Vector3; /** the line of buttons (HOW in hud.ts) */ how: string; /** camera: height, back, look at, seen as far as */ cam: [up: number, back: number, look: number, fov: number]; note: [first: string, middle: string]; lines: { hello: string; win: string[]; mid: string } }

export abstract class Ring implements View {
  /** all of it, for hiding it when far */ abstract readonly box: THREE.Box3; /** monsters, and everything else that moves */ readonly actors: THREE.Object3D[] = []; readonly moving: THREE.Object3D[] = [];
  abstract lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void): void;
  readonly group = new THREE.Group(); readonly table: Table<Shared>; readonly bout: Bout; /** the child is in it */ on = false; protected t = 0; private busy = false;
  private keys: Hands = { x: 0, y: 0, swing: false, dodge: false, power: false }; private cut = true; private eye = V(); private look = V(); private kick = 0; private film: Film; private again = false; private readonly said = new Set<string>(); private sayN = ''; private beepN = -1; private overT = 0; private asked = ''; protected slow = 0; protected talk = 0; private place: Mate | null = null; private stand = { x: 0, z: 0, f: 0 };
  readonly spot: Place; private uHost: Usable;
  constructor(readonly T: DuoTools, readonly L: RingLook, K: Rules) {
    this.group.name = `duo ${L.id}`; T.scene.add(this.group); this.table = new Table<Shared>(T.team, `duo:${L.id}`, 2); this.bout = new Bout(T.team, this.table, K, this); this.film = { eye: this.eye, at: this.look, fov: L.cam[3] };
    this.uHost = { p: L.host.clone().add(V(0, 2.7, 0)), reach: 4.2, name: L.boss, verb: () => (this.open ? `Play ${L.what} too` : `Play ${L.what}`), use: () => void this.start() } as Usable; this.spot = { name: L.title, icon: L.icon, p: L.exit.clone() };
    this.table.on('begin', ([mode, skill]: [Mode, number]) => { if (this.on && !this.bout.s) this.bout.begin(mode, skill); });
    this.table.on('again', (_d, f) => { this.said.add(f.id); });
  }
  init() { this.T.invite().add(this.L.id, { place: this.spot, come: () => { this.enter(); } }); }
  /** the friend plays and there is room */ private get open() { return this.bout.live && !this.table.full; }
  best(p: THREE.Vector3) { const d = Math.hypot(p.x - this.L.host.x, p.z - this.L.host.z); return this.on || this.busy || d > this.uHost.reach || Math.abs(p.y - this.L.host.y) > 3 ? null : { u: this.uHost, d }; }
  /** the buttons, before anything else gets them */
  press(a: Actions) { if (!this.on) return; const k = this.keys; k.swing ||= a.jump; k.dodge ||= a.action; k.power ||= a.fire; }

  // ---------- before ----------
  private async start() {
    const T = this.T, L = this.L; if (this.busy || this.on) return; if (this.open) { this.enter(); return; } this.busy = true; let mode: Mode = 'monsters', yes: boolean | null = false; try {
      this.talk = 2.5; const f = T.invite().friend, i = await T.ui.story(L.icon, `<p style="font-size:34px;font-weight:700;margin:0">${L.title}</p>`, f ? [{ text: `Against ${f.name}`, face: '😜', color: '#ffd23f' }, { text: 'Together', face: '🤝', color: '#9be15d' }, { text: 'Not now', face: '✋', color: '#ffd9a0' }] : [{ text: "Let's play!", face: '🙌', color: '#9be15d' }, { text: 'Not now', face: '✋', color: '#ffd9a0' }], L.lines.hello, 'KeyQ');
      if (i < 0 || i === (f ? 2 : 1)) return; if (f) { mode = i === 0 ? 'versus' : 'monsters'; yes = await T.invite().call(L.id, L.what); if (yes == null) return; }
    } finally { this.busy = false; } if (!T.foot() || !this.enter()) return; if (yes) { T.ui.toast(`${L.icon} Waiting for your friend...`, 3); await T.invite().waitFor(this.table, 2, 12); } if (!this.on || this.bout.s) return; if (this.table.host) this.bout.begin(mode, this.skill()); else this.table.tell('begin', [mode, this.skill()]); // the friend was a moment earlier in the ring, so that browser runs it
  }
  /** how good the monsters are: a little better with every win */ private skill() { return Math.min(1, (this.T.learner()?.p.scores?.[this.L.id + 'win'] ?? 0) / 8); }
  private enter() {
    if (this.on) return true; if (!this.table.join()) { this.T.ui.toast('😅 The ring is full!', 2); return false; } const T = this.T, k = this.table.host ? 0 : 1, h = this.bout.home(k, 0, 1); this.on = true; this.cut = true; this.again = false; this.asked = ''; this.overT = 0; this.stand = { x: h.x, z: h.z, f: h.f }; this.keys = { x: 0, y: 0, swing: false, dodge: false, power: false };
    T.S.hold = { verb: '', how: this.L.how, off: () => this.leave(), shot: () => this.film, step: (dt, x, y) => { if (!this.on) return false; const q = this.keys, busy = T.ui.open; this.bout.step(dt * (this.slow > 0 ? 0.35 : 1), busy ? NONE : { ...q, x, y }); q.swing = q.dodge = q.power = false; this.carry(); return this.on; } }; this.carry(); this.entered(); return true;
  }
  /** what this ring needs when the child comes in or goes */ protected entered() {} protected left() {}
  private carry() { const P = this.T.player, m = this.bout.me, C = this.L.at, y = C.y + this.lift(m); if (m) { P.carry = { x: C.x + m.x, y, z: C.z + m.z, facing: m.face, vx: this.walks && m.move === 'go' ? m.vx : 0, vz: this.walks && m.move === 'go' ? m.vz : 0 }; } else P.carry = { x: C.x + this.stand.x, y, z: C.z + this.stand.z, facing: this.stand.f }; P.act = { emo: m ? this.emo(m) : 'happy' }; P.arms = (kid) => { if (m) this.pose(kid, m, true); }; }
  /** the child goes on its own feet */ protected walks = true;
  protected lift(_m: Man | null) { return 0; }
  protected emo(m: Man) { const s = this.bout.s; return s?.phase === 'over' ? 'laugh' : m.move === 'hit' ? 'wow' : m.move === 'down' ? 'laugh' : m.move === 'super' ? 'brave' : m.move === 'swing' ? 'roar' : 'happy'; }
  private leave() {
    if (!this.on) return; const T = this.T, P = T.player; this.on = false; T.S.hold = null; P.carry = null; P.arms = null; P.act = null; this.bout.out(); this.left(); this.slow = 0; document.getElementById(`duo-${this.L.id}`)?.parentElement?.querySelector<HTMLElement>('button')?.click(); const e = this.L.exit; P.teleport(e.x + (Math.random() - 0.5) * 2, e.y + 0.3, e.z, Math.PI); T.cam.yaw = 0; T.cam.pitch = 0.3;
  }

  // ---------- what the match says ----------
  phase(p: Phase, s: Shared) {
    const mine = this.on && s.men.some((r) => r[0] === this.T.team.me.id); if (p === 'ready') { this.said.clear(); this.again = false; this.overT = 0; this.reset(); } if (!mine) return;
    if (p === 'ready' || p === 'half') void this.prepare(s, p); if (p === 'count') this.beepN = -1; if (p === 'fight') { this.T.title(s.mode === 'monsters' ? 'Together!' : 'GO!'); sfx('whistle'); }
    if (p === 'over') { this.overT = 3.6; const won = this.won(s); this.T.title(won ? 'YOU WIN!' : 'What a match!'); say(won ? pick(this.L.lines.win) : 'What a match! You were amazing!', this.L.voice); this.talk = 2.5; sfx('cheer'); sfx(won ? 'win' : 'toot'); for (let i = 0; i < 4; i++) this.T.sp.firework(this.L.at.clone().add(V(-7 + i * 4.6, 9 + (i % 2) * 2, -6))); }
  }
  private won(s: Shared) { const m = this.bout.me; return !!m && s.win === m.side; }
  /** pick what goes in the hand, then a question of the child's own level; both do it at the same moment */
  private async prepare(s: Shared, p: Phase) {
    const T = this.T, key = `${s.id}:${p}`; if (this.asked === key) return; this.asked = key; const still = () => this.on && this.asked === key && this.bout.s?.phase === p; if (p === 'half') { this.T.title('Time out!'); say(this.L.lines.mid, this.L.voice); this.talk = 2; await new Promise((r) => setTimeout(r, 1100)); if (!still()) return; }
    const kind = p === 'ready' ? await this.choose() : this.bout.me?.kind ?? 0; if (!still()) return; const ok = await T.ask(p === 'ready' ? 'Fill your star!' : 'Time out!', '⭐', this.L.note[p === 'ready' ? 0 : 1]); if (!still()) return; if (ok) T.pay(1); this.bout.answer(kind, !!ok); if (this.bout.s?.phase === p) T.ui.toast('⏳ Almost ready...', 2);
  }
  /** a card with what there is to pick; its number */ protected abstract choose(): Promise<number>;
  protected async card(text: string, list: { text: string; face: string; color: string }[]) { return Math.max(0, await this.T.ui.story('', `<p id="duo-${this.L.id}" style="font-size:30px;font-weight:700;margin:0">${text}</p>`, list, `${text} ${list.map((q) => q.text).join(', ')}.`)); }
  private async finish() {
    const T = this.T, s = this.bout.s, L = T.learner(); if (!s || !L) return; const won = this.won(s), sc = (L.p.scores ??= {}), n = (sc[this.L.id] = (sc[this.L.id] ?? 0) + 1); if (won) sc[this.L.id + 'win'] = (sc[this.L.id + 'win'] ?? 0) + 1; const coins = won ? 6 : 5, gift = this.prize(n); T.pay(coins); L.save(); const id = s.id;
    const i = await T.ui.story(won ? '🏆' : this.L.icon, `<p id="duo-${this.L.id}" style="font-size:34px;font-weight:700;margin:0">${won ? 'You win!' : 'Good match!'}</p><p style="font-size:26px;margin:6px 0 0">🪙 +${coins}${gift ? '<br>' + gift : ''}</p>`, [{ text: 'Again!', face: '🔁', color: '#9be15d' }, { text: 'Done', face: '👋', color: '#ffd9a0' }], `${won ? 'You win!' : 'Good match!'} ${gift.replace(/[^\w !.:,']/g, '')} Do you want to play again?`);
    if (!this.on || this.bout.s?.id !== id) return; if (i === 1) return this.leave(); this.again = true; this.overT = -10; this.table.tell('again');
  }
  /** something new for playing often: what the card says */ protected prize(_n: number) { return ''; }

  swing(m: Man) { sfx(m.move === 'super' ? 'wind' : 'swish', { at: this.w(m), near: 14, rate: m.boss ? 0.7 : 1 + Math.random() * 0.2 }); }
  hit(a: Man | undefined, v: Man, n: number) {
    const p = this.w(v, 1.2); sfx(pick(['boing', 'puff', 'honk', 'thump']), { at: p, near: 15 }); this.T.sp.burst(p, n > 1 ? 34 : 16, [0xffe14d, 0xffffff, 0xff7ac8], n > 1 ? 6 : 4, 0.14, -3); this.T.fx.dust(this.w(v, 0.2), 0.8, 0xffffff); if (this.on) { this.kick = Math.max(this.kick, n > 1 ? 0.22 : v === this.bout.me ? 0.14 : 0.07); if (n > 1) this.slow = 0.3; } this.bonk(a, v, n);
  }
  protected bonk(_a: Man | undefined, _v: Man, _n: number) {}
  clang(a: Man, b: Man) { const p = this.w(a, 1.3).lerp(this.w(b, 1.3), 0.5); sfx('honk', { at: p, near: 15, rate: 1.5 }); sfx('boing', { at: p, near: 15 }); this.T.sp.burst(p, 26, [0xffffff, 0x7cf0ff, 0xffe14d], 5.5, 0.12, -2); if (this.on) { this.kick = 0.1; this.cry(pick(['BOINK!', 'SQUEAK!', 'BONK!'])); } }
  miss(m: Man) { sfx('whine', { at: this.w(m), near: 12, rate: 1.4 }); if (m === this.bout.me) this.cry(pick(['Missed me!', 'Too slow!', 'Whoops!'])); }
  private cry(s: string) { if (this.sayN === s) return; this.sayN = s; this.T.ui.toast(s, 0.9); }
  abstract pieces(m: Man, was: number): void; abstract came(m: Man): void; abstract gone(m: Man): void;
  round(n: number, last: boolean) { if (this.on && n > 0) { this.T.title(last ? 'The big one!' : `Round ${n + 1}!`); sfx('go'); } }
  /** a new match begins: tidy up */ protected reset() {}
  /** how a child stands (own or friend's); `own` = the one at this computer */ protected abstract pose(kid: any, m: Man, own: boolean): void;
  /** everything that has to be drawn, once a frame */ protected abstract draw(dt: number): void;
  /** where somebody is in the world */ w(m: Man, up = 0) { return V(this.L.at.x + m.x, this.L.at.y + up * m.size, this.L.at.z + m.z); }
  /** the friend's character, as long as it is in the ring */
  mateOf(m: Man) { const q = this.T.mate(); return q && q.f.id === m.who && q.kid ? q : null; }

  // ---------- every frame ----------
  private camera(dt: number) {
    const B = this.bout, C = this.L.at, [up, back, h, fov] = this.L.cam, list = [...B.men.values()].filter((m) => m.kid || m.left > 0); let x = 0, z = 0, far = 0; for (const m of list) { x += m.x; z += m.z; } if (list.length) { x /= list.length; z /= list.length; } for (const m of list) far = Math.max(far, Math.hypot(m.x - x, (m.z - z) * 1.3)); const R = B.K.R, k = 0.62 + 0.38 * Math.min(1, far / (R * 0.75)), over = B.s?.phase === 'over' ? 0.86 : 1;
    const e = V(C.x + x * 0.75, C.y + up * k * over, C.z + z * 0.5 + back * k * over), a = V(C.x + x * 0.85, C.y + h, C.z + z * 0.7 - R * 0.06), s = this.cut ? 1 : 1 - Math.exp(-3.2 * dt); this.cut = false; this.eye.lerp(e, s); this.look.lerp(a, s); this.kick = Math.max(0, this.kick - dt * 0.6); this.film = { eye: this.eye, at: this.look, fov, ...(this.kick > 0 ? { shake: this.kick } : {}) };
  }
  update(dt: number, kid: THREE.Vector3) {
    const B = this.bout, s = B.s, me = this.T.team.me.id; this.table.update(); this.t += dt; this.slow = Math.max(0, this.slow - dt); this.talk = Math.max(0, this.talk - dt); const near = this.on || kid.distanceTo(this.L.at) < 110; if (this.on && !this.table.playing) { this.leave(); return; }
    if (!this.on && s) { if (!B.live) B.forget(); else if (near) B.step(Math.min(dt, 0.05), null); }
    // the friend stands where the match says
    let q: Mate | null = null; if (B.s && near) for (const m of B.men.values()) if (m.kid && m.who !== me) { const f = this.mateOf(m); if (f) { q = f; f.place = (o) => this.put(o, m); } } if (this.place && this.place !== q) this.place.place = null; this.place = q;
    if (this.on && B.s) {
      if (B.s.phase === 'count') { const n = Math.max(1, 3 - Math.floor(B.since)); if (n !== this.beepN && B.since < 3) { this.beepN = n; this.T.title(String(n)); sfx('beep'); } }
      if (B.s.phase === 'over') { if (this.overT > 0 && (this.overT -= dt) <= 0) void this.finish(); if (this.again && this.table.host) { this.overT += dt; if (this.table.players.every((p) => p.me || this.said.has(p.id)) || this.overT > 5) { const mode = this.table.players.length > 1 ? B.s.mode : 'monsters'; this.again = false; B.begin(mode, this.skill()); } } }
    }
    if (this.on) this.camera(dt); if (near) this.draw(dt);
  }
  protected put(q: Mate, m: Man) { const g = q.kid.g as THREE.Object3D; g.position.set(this.L.at.x + m.x, this.L.at.y + this.lift(m), this.L.at.z + m.z); g.quaternion.setFromAxisAngle(UP, m.face); this.pose(q.kid, m, false); q.pos.copy(g.position); }
}
const UP = V(0, 1, 0), NONE: Hands = { x: 0, y: 0, swing: false, dodge: false, power: false };
