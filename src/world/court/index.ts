// The basketball court in the park, for two. Coach Whistle knows four games: two children against two random
// monsters, one on one, HORSE, and shooting around (`practice.ts`). Whoever picks one calls the friend (net/invite.ts);
// when nobody comes a monster plays, and the friend can walk up to the coach and take its place in the middle of the
// game. One browser works the game out (`Table`), see `match.ts`. A question comes before the game (who gets the ball
// first) and at half time (a super dunk for everybody who is right). While nobody plays, monsters do.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { HOW } from '../../ui/hud';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import type { Usable } from '../interiors';
import type { Actions } from '../../engine/input';
import type { Film } from '../beach/house';
import type { Stage } from '../beach/houses';
import { BALLERS, Rig, shirt, TEAM_COL } from './ballers';
import { CX, CZ, FLOOR, green, HL, HW, Match, RIM, WORD, type Man, type MatchTools, type Mode, type Setup, type Slot, type Snap } from './match';
import { ballTex, Place } from './place';
import { Practice } from './practice';
import type { Team } from '../../net/team';
import type { Friends } from '../../net/friends';
import type { Invite } from '../../net/invite';
import { Table } from '../../net/table';
import { players } from '../../learn/engine';
import { r2 } from '../ball/feed';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], lerp = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
Object.assign(HOW, { hoophorse: ['Hold Space, let go when the ring is green', 'Hold ✕, let go when the ring is green'], hoops: ['Space shoots and dunks, E passes and steals, Shift runs faster', '✕ shoots and dunks, □ passes and steals, R2 runs faster'] } as Record<string, [string, string]>);
const COACH = V(CX - 4.4, 0, CZ + 8.3), CHEER = { dunk: ['SLAM DUNK!', 'BOOM! What a dunk!', 'Wow! Monster dunk!'], shot: ['Swish!', 'Nothing but net!', 'What a shot!'], three: ['THREE points!', 'From far away! Three!'], super: ['SUPER DUNK! Three points!', 'I have never seen that before!'] };

const NAMES: Record<Mode | 'free', string> = { two: '2 on 2', three: '3 on 3', one: 'one on one', horse: 'HORSE', free: 'basketball' };
/** two random monsters are a team for one game, with a name that is just as random */
const CREWS: [string, string][] = [['The Wobbly Socks', '🧦'], ['The Slime Dunkers', '🟢'], ['The Giggle Giants', '🤣'], ['The Pizza Pirates', '🍕'], ['The Jumping Beans', '🫘'], ['The Burping Bears', '🐻'], ['The Sleepy Heads', '🛌'], ['The Moon Monkeys', '🌙'], ['The Pickle Kings', '🥒'], ['The Stinky Cheese', '🧀']];
interface Shared { set: Setup; s: Snap }

export class Court {
  readonly place: Place; readonly practice: Practice; readonly rigs: Rig[] = []; private byId = new Map<string, Rig>(); match: Match | null = null; /** the child is in it */ on = false; private demoT = 0; private hype = 0; private t = 0; private S: Stage;
  readonly table: Table<Shared>; private mates: Friends | null = null; private invite: Invite | null = null; /** who wants to play once more */ private again = new Set<string>(); private answers = new Map<string, boolean>(); private quizOn: ((id: string) => void) | null = null; private ended = false; private demoAt = 0; private wait = 0;
  private ball: THREE.Mesh; private balls: THREE.Mesh[] = []; private rings: THREE.InstancedMesh; private seg: THREE.InstancedMesh; private aim: THREE.Mesh; /** HORSE: the shot has to come from here */ private star3: THREE.Mesh; private me3: THREE.Mesh; private zzz: THREE.Sprite; readonly coach: any; private coachAt = COACH.clone(); private coachV: VoiceStyle = monsterVoice(77, 0.9); private coachTalk = 0; private hiT = 0; private sayT = 0; private vests: THREE.Group[] = []; private vestM: THREE.MeshStandardMaterial[][] = [];
  private keys = { jump: false, act: false, power: false }; private pad = { hold: false, turbo: false }; private busy = false; private eye = V(); private at = V(); private fov = 42; private cut = true; private intro = 0; private shakeK = 0; private sumT = 0; private overT = 0; private wonBy: 0 | 1 = 0; private hintT = 0; private m4 = new THREE.Matrix4(); private qt = new THREE.Quaternion(); private col = new THREE.Color();
  private uPlay: Usable; readonly group: THREE.Group; readonly actors: THREE.Object3D[] = [];
  constructor(scene: THREE.Scene, RAPIER: R, world: World, S: Stage, private team: Team) {
    this.S = S; this.table = new Table<Shared>(team, 'court', 2); this.place = new Place(scene, RAPIER, world); const g = (this.group = this.place.group);
    BALLERS.forEach((b, i) => { const r = new Rig(scene, b, i); r.team(null); this.rigs.push(r); this.byId.set(b.id, r); this.actors.push(r.g); });
    this.coach = makeMonster({ color: 0x5fc7c0, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', acc: 'cap', accColor: 0xe8434f, size: 0.92 }); shirt(this.coach, null, 0.5); scene.add(this.coach.g); this.coach.g.position.copy(COACH); this.actors.push(this.coach.g); { const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffd84d, roughness: 0.3, metalness: 0.4 })); w.position.set(0, this.coach.mouthY - 0.22, 1.04); this.coach.inner.add(w); }
    for (const a of this.actors) a.traverse((o) => { o.userData.noCollide = true; });
    const bm = new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.75 }), bg = new THREE.SphereGeometry(0.26, 20, 14); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(bg, bm); b.castShadow = true; b.userData.noCollide = true; g.add(b); this.balls.push(b); } this.ball = this.balls[0];
    const im = (geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), n); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; m.userData.noCollide = true; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); g.add(m); return m; };
    this.rings = im(new THREE.RingGeometry(0.52, 0.66, 30), 6); this.seg = im(new THREE.RingGeometry(0.74, 0.92, 4, 1, 0, (Math.PI * 2) / 12 - 0.09), 12);
    this.aim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); this.aim.visible = false; g.add(this.aim);
    { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? 0.42 : 0.95; if (i) sh.lineTo(Math.sin(a) * q, Math.cos(a) * q); else sh.moveTo(0, q); } this.star3 = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd21f, toneMapped: false, side: THREE.DoubleSide })); this.star3.visible = false; this.star3.userData.noCollide = true; g.add(this.star3); }
    // an arrow over the child, seen through the big monsters
    this.me3 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff3d9a, toneMapped: false, transparent: true, depthTest: false, depthWrite: false })); this.me3.renderOrder = 6; this.me3.visible = false; this.me3.userData.noCollide = true; g.add(this.me3);
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.font = '700 76px Fredoka, system-ui'; x.fillStyle = '#fff'; x.strokeStyle = '#4a5fae'; x.lineWidth = 10; x.lineJoin = 'round'; x.textAlign = 'center'; for (const [s, px, py] of [['Z', 34, 116], ['z', 74, 84], ['z', 102, 46]] as const) { x.strokeText(s, px, py); x.fillText(s, px, py); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); this.zzz.visible = false; g.add(this.zzz); }
    // the children's shirts for the game, over whatever is worn: number 1 and number 2, blue or red
    for (const n of [0, 1]) {
      this.vestM.push(TEAM_COL.map((col) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.fillRect(0, 6, 512, 6); x.fillRect(0, 116, 512, 6); x.font = '700 92px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of [128, 384]) x.fillText(String(n + 1), q, 68); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide }); }));
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.283, 0.3, 0.46, 26, 1, true), this.vestM[n][0]); v.rotation.y = -Math.PI / 2; v.scale.set(0.86, 1, 1); v.position.y = 0.32; const h = new THREE.Group(); h.add(v); h.visible = false; g.add(h); this.vests.push(h);
    }
    this.practice = new Practice(S.T, [this.balls[1], this.balls[2]], team, () => (this.mates?.near ?? []).filter((m) => Math.hypot(m.pos.x - CX, m.pos.z - CZ) < 34), () => this.stopDemo(), () => this.board()); this.board();
    this.uPlay = { p: COACH.clone().add(V(0, 2.6, 0)), reach: 3.4, name: 'Coach', verb: () => { const p = this.table.players; return p.length === 1 && !p[0].me ? `Play with ${p[0].name}` : p.length ? '' : 'Play basketball'; }, use: () => { if (this.table.players.length) this.sit(); else void this.ask(); } };
    this.wire();
  }
  /** everybody who plays in this world, and the way to call them (made after the court) */
  friends(mates: Friends, invite: Invite) { this.mates = mates; this.invite = invite; invite.add('court', { place: { name: 'Basketball', icon: '🏀', p: V(CX - 2, 0, CZ + 9) }, come: (d: { mode: string }) => { if (d.mode === 'free') this.free(); else this.sit(); } }); }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { this.place.lights(put); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (Math.abs(p.x - CX) > 26 || Math.abs(p.z - CZ) > 22 || this.busy) return null; const b = this.practice.best(p); if (b && b.d < 0) return b; const d = Math.hypot(p.x - this.coachAt.x, p.z - this.coachAt.z); if (!this.on && d < this.uPlay.reach && this.uPlay.verb() && (!b || d < b.d)) return { u: this.uPlay, d }; return b; }
  /** the buttons, once a frame, before anything else uses them */
  press(a: Actions) { if (!this.on) return; this.pad = { hold: a.hold, turbo: a.boost }; if (a.jump) this.keys.jump = true; if (a.action) this.keys.act = true; if (a.fire) this.keys.power = true; }

  // ---------- before a game ----------
  private get me() { return this.team.me.id; }
  /** wins against monsters: they get better with every one */
  private get wins() { return this.S.T.learner()?.p.scores?.hoops2 ?? 0; }
  private free() { this.S.T.ui.toast('🏀 Take a ball from the rack!', 3); say('Take a ball from the rack! Every hit counts for both of you!', this.coachV); this.coachTalk = 2.4; }
  private async ask() {
    const T = this.S.T; if (this.busy || !T.learner()) return; this.busy = true; try {
      const list: [Mode | 'free', string, string][] = [['two', '2 on 2', '👾'], ['one', 'One on one', '⚡'], ['horse', 'HORSE', '🐴'], ['free', 'Shoot around', '🏀'], ['three', '3 on 3', '🎽']];
      const i = await T.ui.story('🏀', '<p style="font-size:34px;font-weight:700;margin:0">Monster basketball!</p>', list.map(([, text, face]) => ({ text, face, color: '#cfe6ff' })), 'Hello! I am Coach Whistle! Two on two against monsters, one on one, HORSE, or just shoot around?', 'KeyB'); if (i < 0) return; const mode = list[i][0];
      if (mode !== 'free' && !this.table.join()) return; const yes = this.invite?.friend ? await this.invite.call('court', NAMES[mode], { mode }) : false; if (yes == null) { this.table.leave(); return; } if (mode === 'free') { this.free(); return; }
      if (yes) await this.invite!.waitFor(this.table); await this.begin(mode);
    } finally { this.busy = false; }
  }
  /** this child sits down at a game the friend has started */
  private sit() { this.practice.reset(); if (!this.table.join()) this.S.T.ui.toast('Two are playing already!', 2); }
  /** the host: a question for everybody, then the game */
  private async begin(mode: Mode) {
    const ids = this.table.players.map((p) => p.id), first = await this.quiz('first', ids); if (!this.table.host) { this.table.leave(); return; }
    const set = this.setup(mode); this.build(set, false); const m = this.match!; let t: 0 | 1 = ids.length && first.length ? 0 : 1; if (mode === 'one' || mode === 'horse') { const w = m.men.findIndex((q) => q.id === first[0]); t = w < 0 ? (Math.random() < 0.5 ? 0 : 1) : m.men[w].team; } this.wait = 2.6; this.firstT = t;
  }
  private firstT: 0 | 1 = 0;
  /** Everybody at the table gets a question of their own at the same moment. The ones who were right, the fastest first. */
  private async quiz(kind: 'first' | 'half', ids: string[]) { this.answers.clear(); const order: string[] = []; this.quizOn = (id) => { if (this.answers.get(id)) order.push(id); }; this.table.tell('quiz', kind); void this.question(kind); const t0 = performance.now(); while (performance.now() - t0 < 60_000 && this.table.players.some((p) => ids.includes(p.id) && !this.answers.has(p.id) && !(p.friend ?? this.team).asleep)) await new Promise((r) => setTimeout(r, 100)); this.quizOn = null; this.table.tell('late'); this.late(); return order; }
  private asking = false;
  /** everybody waited long enough: the game goes on without the last answer */
  private late() { if (this.asking) this.S.T.ui.onQuit?.(); }
  private async question(kind: 'first' | 'half') {
    const T = this.S.T; if (kind === 'half') { T.title('Time out!'); say('Time out! Drink some water!', this.coachV); this.coachTalk = 2; await new Promise((r) => setTimeout(r, 900)); } const was = this.busy; this.busy = this.asking = true;
    const ok = kind === 'half' ? await T.ask('Time out!', '🥤', 'Answer right and get a SUPER DUNK!') : await T.ask('Who gets the ball first?', '🏀', 'Answer right and you start!'); this.busy = was; this.asking = false; const o = this.table.players.find((p) => !p.me); if (o && !this.answers.has(o.id)) T.ui.toast(`Waiting for ${o.name}...`, 5); if (ok) { T.pay(1); if (kind === 'half') T.ui.toast(T.pad() ? '⭐ Get the ball and press △ for a SUPER DUNK!' : '⭐ Get the ball and press F for a SUPER DUNK!', 4); } this.answer(this.me, !!ok); this.table.tell('answer', !!ok);
  }
  private answer(id: string, ok: boolean) { this.answers.set(id, ok); this.quizOn?.(id); if (ok && this.match?.phase === 'pause' && !this.match.mirror) { const m = this.match.men.find((q) => q.id === id); if (m) { m.star = 1; this.S.T.sp.burst(m.p.clone().add(V(0, 1.2, 0)), 90, undefined, 6, 0.13, -1); } } }
  /** who plays: the children at the table, and random monsters in all other places */
  private setup(mode: Mode): Setup {
    const kids = this.table.players.map((p): Slot => ({ team: 0, kid: p.id, name: p.name, kind: this.small(p.name) ? 1 : 0 })), pool = BALLERS.map((b) => b.id).sort(() => Math.random() - 0.5), mon = (team: 0 | 1): Slot => ({ team, mon: pool.pop()! }); const [name, icon] = pick(CREWS), hard = clamp(this.wins * 0.11, 0, 1); let men: Slot[];
    if (mode === 'one' || mode === 'horse') { const b = kids[1] ? { ...kids[1], team: 1 as const } : mon(1); men = [kids[0], b]; } else { const n = mode === 'two' ? 2 : 3; men = kids.slice(0, n); while (men.length < n) men.push(mon(0)); for (let i = 0; i < n; i++) men.push(mon(1)); }
    return { n: 1 + ((Math.random() * 1e9) | 0), mode, men, hard, goal: mode === 'one' ? 11 : 15, name, icon };
  }
  private small(name: string) { return players().find((p) => p.name === name)?.track === 'reading'; }
  private wire() {
    const t = this.table; t.onState = (x) => this.shown(x);
    t.on('quiz', (k: 'first' | 'half') => { if (t.playing) { this.answers.clear(); void this.question(k); } }); t.on('late', () => this.late()); t.on('answer', (ok: boolean, f) => this.answer(f.id, ok));
    t.on('do', ([what, d]: [string, unknown[]], f) => this.match?.got(f.id, what, d)); t.on('fx', (d: unknown[]) => this.effect(d)); t.on('again', (_, f) => { this.again.add(f.id); this.oncemore(); });
    t.onPlayers = () => { if (this.match && !this.match.mirror && this.match.set.mode !== 'demo') this.recast(); this.oncemore(); };
    t.onHost = (x) => { const o = this.match; if (!x || !o || !o.mirror || o.set.mode === 'demo') return; const s = x.s; if (s.ph === 'over') return; this.build(this.cast(o.set), false, s, o.me?.p); };
    t.onFull = () => { this.S.T.ui.toast('Two are playing already!', 2); };
    // monsters who play on their own are the same for everybody who stands there
    this.team.on('court:demo', (x: Shared) => { if (t.players.length || this.on || this.practice.used) return; this.demoAt = performance.now(); if (this.match?.set.n !== x.set.n) this.build(x.set, true); this.match!.feed.add(x.s); });
  }
  /** the state of a game that another browser works out */
  private shown(x: Shared) { if (this.match?.set.n !== x.set.n) { const p = this.match?.me?.p, on = this.on; this.practice.reset(); this.build(x.set, true, undefined, on ? p : undefined); } this.match!.feed.add(x.s); }
  /** somebody came or went in the middle of a game: a child for a monster, a monster for a child */
  private cast(set: Setup): Setup {
    const at = this.table.players, men = set.men.map((m): Slot => (m.kid && !at.some((p) => p.id === m.kid) ? { team: m.team, mon: pick(BALLERS.filter((b) => !set.men.some((q) => q.mon === b.id))).id } : m));
    for (const p of at) if (!men.some((m) => m.kid === p.id)) { const i = men.findIndex((m) => m.mon && (set.mode === 'one' || set.mode === 'horse' || m.team === 0)); if (i >= 0) men[i] = { team: men[i].team, kid: p.id, name: p.name, kind: this.small(p.name) ? 1 : 0 }; }
    return { ...set, men, n: set.n + 1 };
  }
  private recast() { const m = this.match!; if (m.phase === 'over') return; const set = this.cast(m.set); if (JSON.stringify(set.men) === JSON.stringify(m.set.men)) return; this.build(set, false, m.snap(), m.me?.p); if (m.phase === 'pause') this.match!.phase = 'play'; if (m.phase === 'ready') this.match!.phase = 'ready'; }
  /** everything a game shows or says, here and in the other browser */
  private effect(d: unknown[]) {
    const m = this.match, T = this.S.T; if (!m) return; const [what, a, b, c, e] = d as [string, any, any, any, any], mine = this.on;
    if (what === 'burst') T.sp.burst(V(...(a as [number, number, number])), b[0], c ?? undefined, b[1], b[2], b[3]);
    else if (what === 'say') { const o = m.men[a]; if (!o?.rig || this.sayT > 0 || !mine && T.player.position.distanceTo(V(CX, 0, CZ)) > 22) return; this.sayT = 3.2; say(b, o.rig.voice); }
    else if (what === 'shout') { if (mine && (a < 0 || m.men[a]?.own)) T.title(b); } else if (what === 'shake') { if (mine) this.shakeK = Math.max(this.shakeK, a * 0.16); } else if (what === 'hype') this.hype = Math.max(this.hype, mine ? a : a * 0.5);
    else if (what === 'score') {
      const by = m.men[c], team = a as 0 | 1, how = e as string; m.noise(RIM[team], mine && m.me!.team !== team ? 1 : 0, how); if (m.mirror) { m.netT[team] = 0.6; if (how !== 'shot') m.bend[team] = how === 'super' ? 1.6 : 1; } const had = m.mirror ? this.shownScore(team, b) : m.score[team]; this.sum = `${had - b} + ${b} = ${had}`; this.board(this.sum); this.sumT = 2.4; if (!mine || !by) return;
      if (team === m.me!.team) { const line = pick(CHEER[how === 'super' ? 'super' : how === 'dunk' ? 'dunk' : b === 3 ? 'three' : 'shot']); T.title(by.own || by.rig ? line : `${this.nameOf(by)}: ${line}`); say(line, this.coachV); this.coachTalk = 1.4; this.sayT = 2.4; } else if (by.rig && Math.random() < 0.6) { say(pick(by.spec.lines), by.rig.voice); by.talk = 1.4; this.sayT = 2.6; } else if (!by.rig) T.title(`${this.nameOf(by)} scores!`);
    } else if (what === 'letter') { const o = m.men[a], n = (c as number[])[a]; this.board(); if (m.mirror) { m.netT[0] = b ? 0.6 : 0.25; } if (!mine) return; if (b) { const w = o.own ? 'You' : this.nameOf(o); T.title(o.own ? pick(CHEER.shot) : `${w}: ${pick(CHEER.shot)}`); say(pick(CHEER.shot), this.coachV); this.sayT = 2; } else if (n) { T.title(`${o.own ? 'You get' : this.nameOf(o) + ' gets'} ${WORD.slice(0, n).split('').join(' ')}`); say(`${WORD[n - 1]}!`, this.coachV); this.sayT = 2; } this.coachTalk = 1.4; }
    else if (what === 'over') this.over(a);
  }
  private shownScore(team: 0 | 1, pts: number) { const s = this.match!.feed.last?.sc[team] ?? 0, at = Math.max(s, this.match!.score[team]); return at === this.match!.score[team] ? at + (this.boardAt[team] === at ? pts : 0) : at; }
  private boardAt = [0, 0]; private sum = '';
  private nameOf(m: Man) { return m.rig ? m.spec.name : this.match!.set.men[this.match!.men.indexOf(m)]?.name ?? 'Friend'; }
  private over(won: 0 | 1) { if (this.ended) return; const T = this.S.T, m = this.match!; this.ended = true; this.wonBy = won; this.overT = this.on ? 3.4 : 7; if (!this.on) return; const good = m.me!.team === won, vs = m.kids.length > 1 && m.team(0).some((q) => q.kid) && m.team(1).some((q) => q.kid); T.title(good ? 'YOU WIN!' : vs ? `${this.nameOf(m.team(won)[0])} wins!` : 'So close!'); if (good || vs) for (let i = 0; i < 6; i++) T.sp.firework(V(CX - 8 + i * 3.2, 7 + (i % 3) * 1.4, CZ - 5)); say(good ? 'You win! You win! What a team!' : vs ? 'What a game! High five, you two!' : 'What a game! They got lucky! Play again?', this.coachV); }
  private tools(host: boolean): MatchTools {
    const at = (m?: Man) => (m ? this.match!.men.indexOf(m) : -1), fx = (d: unknown[], far = true) => { if (host && far && this.team.friends.size && this.match?.set.mode !== 'demo') this.table.tell('fx', d); if (host || d[0] !== 'hype' && d[0] !== 'shake') this.effect(d); };
    return {
      me: this.me, rig: (id) => this.byId.get(id)!, where: (id) => { const m = this.mates?.mates.get(id); return m?.here ? { p: m.pos, face: m.facing } : null; }, out: (what, d) => { if (this.team.friends.size) this.table.tell('do', [what, d]); },
      burst: (p, n, cols, v, size, g) => fx(['burst', [r2(p.x), r2(p.y), r2(p.z)], [n, v, size, g], cols ?? null], n > 5), say: (s, m) => fx(['say', at(m), s]), shout: (s, m) => fx(['shout', at(m), s], !m?.own), shake: (k) => fx(['shake', k]), hype: (k) => fx(['hype', k]),
      scored: (t, pts, by, how) => fx(['score', t, pts, at(by), how]), letter: (m, good) => fx(['letter', at(m), good, this.match!.horse!.letters]), over: (won) => fx(['over', won]), halfway: () => void this.half(),
    };
  }
  private async half() { const m = this.match!; if (m.set.mode === 'demo') { m.resume(); return; } await this.quiz('half', m.kids.map((k) => k.id!)); this.match?.resume(); }

  // ---------- a game ----------
  /** A game with these players. `mirror`: another browser works it out. `from` = go on from there. */
  private build(set: Setup, mirror: boolean, from?: Snap, at?: THREE.Vector3) {
    const was = this.match?.set.mode === set.mode && this.on; this.clear(); this.ended = false; this.again.clear(); const m = (this.match = new Match(this.tools(!mirror), set, mirror)); if (from) m.load(from); if (at && m.me) m.me.p.copy(at).setY(0); this.boardAt = [0, 0]; if (m.me) this.enter(!was || !from && !at); else if (this.on) this.leave(); this.board();
  }
  /** the child is in it now */
  private enter(fresh: boolean) {
    const T = this.S.T, m = this.match!; this.on = true; this.practice.away = true; this.practice.reset(); if (fresh) { this.intro = 2.6; this.cut = true; this.hintT = 0; this.hype = 1; const foe = m.team(m.me!.team ? 0 : 1)[0], who = m.kids.length > 1 && foe.kid || m.set.mode !== 'two' && m.set.mode !== 'three' ? this.nameOf(foe) : m.set.name; T.title(m.horse ? `HORSE against ${who}!` : `${who}!`); say(m.horse ? `HORSE! Make a shot, then ${who} has to make the same one. Whoever misses gets a letter!` : `${foe.kid ? `You against ${who}` : `Your team against ${who}`}! First to ${m.goal} wins!`, this.coachV); this.coachTalk = 2; this.sayT = 3; } this.keys = { jump: false, act: false, power: false };
    this.S.hold = { verb: '', how: m.horse ? 'hoophorse' : 'hoops', off: () => this.leave(), shot: () => this.film, step: (dt, x, y) => { const q = this.match; if (!this.on || !q?.me) return false; const a = this.keys, busy = T.ui.open || this.intro > 0; q.hands = { x: busy ? 0 : x, z: busy ? 0 : -y, hold: this.pad.hold && !busy, jump: a.jump && !busy, act: a.act && !busy, turbo: this.pad.turbo, power: a.power && !busy }; this.keys = { jump: false, act: false, power: false }; this.intro = Math.max(0, this.intro - dt); this.run(q, dt * (q.kids.length > 1 ? 1 : 1 - 0.45 * q.slow)); this.carry(q.me); return true; } };
  }
  /** one step of the game, and the other browser hears about it */
  private run(m: Match, dt: number) { if (!m.mirror && m.phase === 'ready' && (this.wait -= dt) <= 0) m.begin(this.firstT); m.step(dt); }
  /** the child stands where the game says, and moves the arms the way the game says */
  private carry(k: Man) {
    const P = this.S.T.player, air = !k.grounded || k.move === 'dunk' || k.move === 'super' || k.move === 'hang'; P.carry = { x: k.p.x, y: k.p.y + FLOOR, z: k.p.z, facing: k.face, vx: air ? 0 : k.vx, vz: air ? 0 : k.vz }; const q = k.q; P.act = { emo: q.emo, cheer: q.cheer, scale: k.size };
    P.arms = (kid) => {
      const arm = (i: number, x: number, z: number, e: number) => { kid.arms[i].rotation.set(x, 0, (i ? 1 : -1) * z); kid.elbows[i].rotation.set(e, 0, 0); };
      if (q.dribble != null) arm(0, -0.62 + q.dribble * 0.3, 0.3, -0.75 - q.dribble * 0.5); if (q.up > 0.01) { arm(0, lerp(-0.8, -3.0, q.up), 0.12, -0.9 * (1 - q.up) - (k.move === 'shoot' ? 0.35 : 0)); if (q.both || k.move === 'shoot') arm(1, lerp(-0.8, -3.0, q.up), 0.12, -0.9 * (1 - q.up) - (k.move === 'shoot' ? 0.35 : 0)); } else if (air) for (const i of [0, 1]) arm(i, -2.7, 0.25, -0.1); if (q.grab > 0.01) for (const i of [0, 1]) arm(i, -1.5 * q.grab, 0.2, -0.2);
      if (air) { const hang = k.move === 'hang', s = Math.sin(this.t * 9) * 0.35; kid.legs[0].rotation.x = hang ? s : -0.9; kid.legs[1].rotation.x = hang ? -s : 0.25; kid.knees[0].rotation.x = hang ? 0.5 : 1.3; kid.knees[1].rotation.x = hang ? 0.6 : 0.7; }
      kid.inner.rotation.y = q.spin; if (q.flip) { kid.inner.rotation.x = q.flip; const c = 1.0; kid.inner.position.y = c - Math.cos(q.flip) * c; kid.inner.position.z = -Math.sin(q.flip) * c; } if (q.tilt) kid.inner.rotation.z = q.tilt;
    };
  }
  /** the shirts sit on the children who play, also on the friend's figure */
  private dress(m: Match) { m.kids.slice(0, 2).forEach((k, i) => { const kid = k.own ? this.S.T.player.kid : this.mates?.mates.get(k.id!)?.kid, v = this.vests[i]; if (!kid) { v.visible = false; return; } if (v.parent !== kid.torso) kid.torso.add(v); v.visible = true; (v.children[0] as THREE.Mesh).material = this.vestM[i][k.team]; }); }
  private clear() { this.match = null; this.rigs.forEach((r) => r.team(null)); this.rings.visible = this.seg.visible = this.aim.visible = this.zzz.visible = this.me3.visible = this.star3.visible = false; for (const v of this.vests) { v.visible = false; if (v.parent !== this.group) this.group.add(v); } }
  private stopDemo() { if (!this.on && this.match?.set.mode === 'demo') { this.clear(); this.board(); } this.demoT = 12; }
  /** the child walked off, or had enough */
  private leave() {
    if (!this.on) return; const T = this.S.T, P = T.player, k = this.match?.me; this.on = false; this.S.hold = null; P.carry = null; P.arms = null; P.act = null; this.table.leave(); this.clear(); this.practice.away = false; this.demoT = 9; P.teleport(clamp(k?.p.x ?? CX, CX - 9, CX + 9), 0.2, CZ + HW + 1.6, 0); T.cam.yaw = 0; T.cam.pitch = 0.36; this.board();
  }
  private async finish() {
    const T = this.S.T, L = T.learner(), m = this.match!, me = m.me!, mode = m.set.mode as Mode, won = me.team === this.wonBy, s = me.stats, foes = mode === 'two' || mode === 'three', vs = m.kids.some((k) => k.team !== me.team); let coins = won ? 6 + Math.round(m.set.hard * 6) : vs ? 5 : 3, line = '';
    if (L) { const sc = (L.p.scores ??= {}), f = (L.p.found ??= []); if (won && !f.includes('hoops:' + mode)) { f.push('hoops:' + mode); coins += 5; } if (won && foes) { const n = (sc.hoops2 = (sc.hoops2 ?? 0) + 1), gift = (at: number, id: string, text: string) => { if (n >= at && !L.p.owned.includes(id)) { L.p.owned.push(id); line = text; } }; gift(1, 'hoops-band', 'You got a basketball headband! It is in your closet.'); gift(4, 'hoops-ball', '⛹️ Four wins! You got a basketball hat!'); gift(8, 'hoops-cup', '🏆 Eight wins! The golden cup is in your closet!'); } T.pay(coins); L.save(); }
    const a = m.score[me.team], b = m.score[1 - me.team], head = m.horse ? m.men.map((q, i) => `${q.own ? 'You' : this.nameOf(q)}: ${WORD.slice(0, m.horse!.letters[i]).split('').join(' ') || '⭐'}`).join('<br>') : `${a} : ${b}`, told = won ? (m.horse ? 'You win!' : `You win ${a} to ${b}!`) : 'Good game!';
    this.busy = true; const j = await T.ui.story(won ? '🏆' : vs ? '🤝' : '🏀', `<p style="font-size:40px;font-weight:700;margin:0">${head}</p>${m.horse ? '' : `<p style="font-size:26px;margin:6px 0 0">${[[s.dunks, 'dunk'], [s.steals, 'steal'], [s.blocks, 'block'], [s.passes, 'super pass']].filter(([a]) => a).map(([a, b]) => `${a} ${b}${a === 1 ? '' : b === 'super pass' ? 'es' : 's'}`).join(' · ')}</p>`}<p style="font-size:26px;margin:6px 0 0">🪙 +${coins}${line ? '<br>' + line : ''}</p>`, [{ text: 'Play again', face: '🏀', color: '#9be15d', good: true }, { text: 'Done', face: '👋', color: '#ffd9a0' }], `${told} ${line.replace(/[^\w !.:,']/g, '')}`); this.busy = false;
    if (!this.on) return; if (j !== 0) { this.leave(); return; } this.again.add(this.me); this.table.tell('again'); const o = this.table.players.find((p) => !p.me); if (o && !this.again.has(o.id)) T.ui.toast(`Waiting for ${o.name}...`, 4); this.oncemore();
  }
  /** once everybody at the table wants to, the next game starts: the same kind, other monsters */
  private oncemore() { const m = this.match, p = this.table.players; if (!m || m.phase !== 'over' || !this.on || this.busy || !this.table.host || !p.every((q) => this.again.has(q.id))) return; this.again.clear(); void this.begin(m.set.mode as Mode); }
  private board(sum?: string) {
    const m = this.match, r = this.practice?.streak ?? 0; if (!m) { this.place.show(r ? { row: r } : { text: 'MONSTER HOOPS' }); return; } if (m.horse) { this.place.show({ word: WORD, who: m.men.map((q, i) => ({ name: this.nameOf(q), n: m.horse!.letters[i], turn: m.horse!.turn === i })) }); this.turn = m.horse.turn; return; }
    const demo = m.set.mode === 'demo', icon = (t: 0 | 1) => { const k = m.team(t).filter((q) => q.kid); return demo ? (t ? '👾' : '😺') : k.length > 1 ? '⭐' : k.length ? this.nameOf(k[0])[0] : m.set.mode === 'one' ? m.team(t)[0].spec.icon : m.set.icon; }; this.boardAt = [...m.score]; this.place.show({ a: m.score[0], b: m.score[1], ai: icon(0), bi: icon(1), sum, goal: m.goal });
  }
  private turn = -1;
  /** the games nobody here has to steer: monsters on their own, and games this child only watches */
  private watch(dt: number, far: number) {
    const m = this.match, demo = m?.set.mode === 'demo', at = this.table.players.length, near = (this.mates?.near ?? []).some((q) => Math.hypot(q.pos.x - CX, q.pos.z - CZ) < 75), boss = !near || this.team.leading;
    if (m && !this.on && (demo ? at > 0 || m.mirror && (boss || performance.now() - this.demoAt > 1500) : !at)) { this.clear(); this.board(); this.demoT = 5; return; }
    if (!m && !this.on && !at && boss && !this.practice.used && !this.busy && far < 75 && (this.demoT -= dt) <= 0) { const w = this.rigs.slice(0, 8).map((r) => r.spec.id).sort(() => Math.random() - 0.5), men = w.slice(0, 4).map((mon, i): Slot => ({ team: i < 2 ? 0 : 1, mon })); this.build({ n: 1 + ((Math.random() * 1e9) | 0), mode: 'demo', men, hard: 0.5, goal: 15, name: '', icon: '' }, false); this.match!.begin(Math.random() < 0.5 ? 0 : 1); }
    const q = this.match; if (!q) return; if (!this.on) this.run(q, Math.min(dt, 0.05)); if (q.horse && (q.horse.turn !== this.turn || q.mirror && q.horse.tries !== this.tries)) { this.tries = q.horse.tries; this.board(); } if (q.mirror && !q.horse && (q.score[0] !== this.boardAt[0] || q.score[1] !== this.boardAt[1])) this.board(this.sumT > 0 ? this.sum : undefined);
    if (!q.mirror) { if (!demo && this.table.host) this.table.share({ set: q.set, s: q.snap() }); else if (demo && near && (this.shareT -= dt) <= 0) { this.shareT = 0.09; this.team.tell('court:demo', { set: q.set, s: q.snap() }); } }
    if (this.overT > 0 && (this.overT -= dt) <= 0) { if (this.on) void this.finish(); else if (demo) { this.clear(); this.demoT = 5; this.board(); } }
  }
  private shareT = 0; private tries = 0;

  // ---------- every frame ----------
  private film: Film = { eye: this.eye, at: this.at, fov: 42 };
  private camera(dt: number) {
    const m = this.match!, k = m.me!, rim = RIM[m.rim(k)], side = m.rim(k) ? -1 : 1, b = m.ball.p, eye = V(), at = V(); let fov = 40, q = 4.5; const big = m.superOn ? 1 : m.slow;
    if (this.intro > 0.35) { const u = 1 - (this.intro - 0.35) / 2.25; const f = m.team(k.team ? 0 : 1); eye.set(CX + 1.2, 1.9, CZ + 5.4 - u * 4.6); at.set(f[0].p.x + 0.8, 1.2, CZ + 1.6 - u * 3.2); fov = 48; q = 30; }
    else { const fx = CX + clamp((b.x * 0.5 + k.p.x * 0.5 - CX) * 0.7, -6, 6); eye.set(fx, 7, CZ + 13.8); at.set(fx, 1.35, CZ - 0.5); if (big > 0.02) { const e = V(rim.x - side * 5.2, 2.7, CZ + 7.4), a = k.move === 'super' ? V(k.p.x * 0.55 + rim.x * 0.45, k.p.y * 0.7 + 1.3, k.p.z * 0.6 + CZ * 0.4) : V(k.p.x * 0.6 + rim.x * 0.4, 2.3, k.p.z * 0.6 + CZ * 0.4); if (m.superOn) { const w = Math.max(0, side * (rim.x - k.p.x)), h = k.p.y + 1.1 * k.size; a.set(k.p.x + side * w * 0.42, h * 0.55 + 1.0, k.p.z * 0.6 + CZ * 0.4); e.set(a.x - side * 1.2, 2.6 + h * 0.35, CZ + 8.2 + w * 0.42); } eye.lerp(e, big); at.lerp(a, big); fov = lerp(fov, 46, big); q = m.superOn ? 9 : 6; } }
    if (this.cut) { this.eye.copy(eye); this.at.copy(at); this.fov = fov; this.cut = false; } const s = 1 - Math.exp(-q * dt); this.eye.lerp(eye, s); this.at.lerp(at, s); this.fov += (fov - this.fov) * s; this.shakeK = Math.max(0, this.shakeK - dt * 0.35); this.film = { eye: this.eye, at: this.at, fov: this.fov, ...(this.shakeK > 0 ? { shake: this.shakeK } : {}) } as Film;
  }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    const far = Math.hypot(kid.x - CX, kid.z - CZ); if (far > 130 && !this.on) { if (this.match) this.clear(); if (this.table.playing && !this.busy) this.table.leave(); return; } this.t += dt; const t = this.t, T = this.S.T; this.hype = Math.max(0, this.hype - dt * 0.55); this.sayT = Math.max(0, this.sayT - dt); this.coachTalk = Math.max(0, this.coachTalk - dt); if (this.sumT > 0 && (this.sumT -= dt) <= 0) this.board();
    this.table.update(); this.watch(dt, far);
    const q = this.match; if (q) {
      q.pose(dt, t); this.ball.visible = !q.ball.hidden; this.ball.position.copy(q.ball.p); this.ball.position.y += FLOOR; this.ball.rotation.set(q.ball.spin, q.ball.spin * 0.6, 0); const list = q.men; this.rings.visible = this.on; if (this.on) { this.dress(q); list.forEach((o, i) => { const s = (o.kid ? 1.15 : 1) * Math.max(0.9, o.r * 1.7) * Math.max(0.5, 1 - o.p.y * 0.15); this.rings.setMatrixAt(i, this.m4.compose(V(o.p.x, FLOOR + 0.02, o.p.z), this.qt.identity(), V(s, 1, s))); this.rings.setColorAt(i, this.col.setHex(o.own ? 0xffe14d : o.team ? 0xff5a66 : 0x4aa3ff)); }); this.rings.count = list.length; this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor!.needsUpdate = true; }
      const k = q.me; this.me3.visible = !!k && this.on && this.intro <= 0 && q.slow < 0.3 && k.move !== 'shoot'; if (k && this.me3.visible) { this.me3.position.set(k.p.x, k.p.y + 2.75 + Math.sin(t * 5) * 0.08, k.p.z); this.me3.rotation.y = t * 2; }
      this.seg.visible = !!k && this.on && k.star > 0.02 && !q.horse; if (k && this.seg.visible) { const full = k.star >= 1; for (let i = 0; i < 12; i++) { const on = k.star * 12 > i + 0.01, a = (i / 12) * Math.PI * 2 + (full ? t * 3 : 0), s = (full ? 1.12 + Math.sin(t * 8) * 0.07 : 1.05) * (on ? 1 : 0); this.seg.setMatrixAt(i, this.m4.compose(V(k.p.x, FLOOR + 0.025, k.p.z), this.qt.setFromAxisAngle(V(0, 1, 0), a), V(s, 1, s))); this.seg.setColorAt(i, full ? this.col.setHSL((i / 12 + t * 0.4) % 1, 1, 0.62) : this.col.setHex(0xffc928)); } this.seg.instanceMatrix.needsUpdate = true; this.seg.instanceColor!.needsUpdate = true; }
      if (k && this.on && q.ready(k) && k.move === 'play') { if ((this.hintT -= dt) <= 0) { this.hintT = 6; T.ui.toast(T.pad() ? '⭐ △ SUPER DUNK!' : '⭐ F: SUPER DUNK!', 2.4); } }
      // the ring round the ball closes: let go while it is green
      this.aim.visible = !!k && this.on && k.move === 'shoot' && q.ball.by === k && !k.auto; if (this.aim.visible) { const top = Math.sqrt((2 * 1.15) / 14.5), d = k!.t - top, s = clamp(1.1 - (k!.t / top) * 0.5 - Math.max(0, d) * 0.6, 0.45, 1.2); this.aim.position.copy(this.ball.position); this.aim.scale.setScalar(s); this.aim.lookAt(this.eye); (this.aim.material as THREE.MeshBasicMaterial).color.setHex(Math.abs(d) < green(k!) ? 0x5cff6a : 0xffffff); }
      const z = list.find((o) => o.move === 'nap'); this.zzz.visible = !!z; if (z) { this.zzz.position.set(z.p.x + 0.7, z.tall + 0.7 + Math.sin(t * 2) * 0.1, z.p.z); this.zzz.scale.setScalar(1.1 + Math.sin(t * 3) * 0.1); }
      this.star3.visible = !!q.horse?.spot && q.phase === 'play'; if (this.star3.visible) { const h = q.horse!; this.star3.position.set(h.spot![0], FLOOR + 0.05, h.spot![1]); this.star3.rotation.y = t; this.star3.scale.setScalar(1 + Math.sin(t * 5) * 0.08); }
      if (this.on) this.camera(dt);
    } else { this.ball.visible = this.star3.visible = false; if (this.practice.away) this.practice.away = this.on; }
    this.practice.update(dt, kid, play && !this.on); 
    const pr = this.practice.netT; this.place.update(t, this.hype, q ? q.netT : pr, q ? q.bend : [0, 0], this.on && !!q?.me && q.phase === 'play' && (q.horse ? q.ball.by === q.me : q.ball.by?.team === q.me.team) ? q.rim(q.me) : null);
    // the ones who do not play sit on the benches or cheer beside them
    const idle = this.rigs.filter((r) => !q || !q.men.some((o) => o.rig === r)); idle.forEach((r, i) => { const s = i % 2 ? 1 : -1, j = i >> 1, x = CX + s * (5.4 + j * 1.75), z = CZ - HW - 1.1 - (j > 2 ? 0 : 0); r.g.position.set(x, 0.32, z); const p = this.idle; p.cheer = this.hype > 0.4 ? this.hype : 0; p.emo = this.hype > 0.3 ? 'laugh' : 'happy'; const b = q ? q.ball.p : kid; p.look = [b.x, b.y + (q ? 0 : 1.3), b.z]; r.g.rotation.set(0, clamp(Math.atan2(b.x - x, b.z - z), -0.7, 0.7) * 0.6, 0); if (r.spec.trick === 'nap') { p.sleep = this.hype < 0.5; } r.pose(t + i * 1.3, p); p.sleep = false; });
    // Coach Whistle runs along the side line with the ball, or waves the child over
    const c = this.coach.g, want = this.on ? V(clamp(this.match?.ball.p.x ?? CX, CX - 9, CX + 9), 0, CZ - HW - 0.35) : COACH; const dx = want.x - this.coachAt.x, dz = want.z - this.coachAt.z, d = Math.hypot(dx, dz), v = d > 6 && !this.on ? d : Math.min(this.on ? 7 : 5, d * 3) * dt; if (d > 0.02) { this.coachAt.x += (dx / d) * Math.min(d, v); this.coachAt.z += (dz / d) * Math.min(d, v); } if (this.on && Math.abs(dz) > 6) this.coachAt.z = want.z; const near = !this.on && Math.hypot(kid.x - this.coachAt.x, kid.z - this.coachAt.z) < 12; c.position.copy(this.coachAt); const look = this.on ? this.match?.ball.p : near ? kid : null; c.rotation.y = this.on ? 0 : near ? Math.atan2(kid.x - this.coachAt.x, kid.z - this.coachAt.z) : 0; poseMonster(this.coach, t, { emo: 'happy', step: d > 0.2 ? t * 14 + 20 : 0, talk: this.coachTalk > 0 ? 1 : 0, waveR: near && !this.on ? 0.55 + 0.45 * Math.sin(t * 6) : 0, cheer: this.on ? this.hype * 0.8 : 0, hop: this.hype > 0.4 && this.on ? Math.abs(Math.sin(t * 9)) * 0.2 : 0, lookAt: look ? [look.x, look.y + (this.on ? 0 : 1.3), look.z] : undefined }); this.uPlay.p.set(this.coachAt.x, 2.6, this.coachAt.z);
    if (near && play && !this.on && (this.hiT -= dt) <= 0) { this.hiT = 45; this.coachTalk = 1.8; say(pick(['Hey you! Want to play basketball?', 'Tweet! We need one more player!', 'Come and play! Bring your best dunk!']), this.coachV); }
  }
  private idle = { run: 0, phase: 0, air: 0, up: 0, both: false, dribble: null, lean: 0, tilt: 0, spin: 0, flip: 0, emo: 'happy', talk: 0, cheer: 0, squash: 0, sleep: false, belly: 0, arms: 1, grab: 0, size: 1, fear: 0, look: undefined as [number, number, number] | undefined };
}
