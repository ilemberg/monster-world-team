// The basketball court in the park. Coach Whistle starts a game: 2 on 2 or 3 on 3, the child picks
// the monsters for the team, a right answer brings the first ball, and at half time another one
// fills the star for a super dunk. Team after team gets harder. While nobody plays, monsters play
// on their own; the ball in the rack is for shooting alone (`practice.ts`).
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { HOW } from '../../ui/hud';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import type { Usable } from '../interiors';
import type { Actions } from '../../engine/input';
import type { Film } from '../beach/house';
import type { Stage } from '../beach/houses';
import { BALLERS, Rig, shirt, TEAMS, type TeamSpec } from './ballers';
import { CX, CZ, FLOOR, HL, HW, Match, RIM, type Man, type MatchTools } from './match';
import { ballTex, Place, STAND_Z } from './place';
import { Practice } from './practice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], lerp = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
Object.assign(HOW, { hoops: ['Space shoots and dunks, E passes and steals, Shift runs faster', '✕ shoots and dunks, □ passes and steals, R2 runs faster'] } as Record<string, [string, string]>);
const COACH = V(CX - 4.4, 0, CZ + 8.3), CHEER = { dunk: ['SLAM DUNK!', 'BOOM! What a dunk!', 'Wow! Monster dunk!'], shot: ['Swish!', 'Nothing but net!', 'What a shot!'], three: ['THREE points!', 'From far away! Three!'], super: ['SUPER DUNK! Three points!', 'I have never seen that before!'] };

export class Court {
  readonly teams = TEAMS; readonly place: Place; readonly practice: Practice; readonly rigs: Rig[] = []; private byId = new Map<string, Rig>(); match: Match | null = null; /** the child is in it */ on = false; private demoT = 0; private hype = 0; private t = 0; private S: Stage;
  private ball: THREE.Mesh; private balls: THREE.Mesh[] = []; private rings: THREE.InstancedMesh; private seg: THREE.InstancedMesh; private aim: THREE.Mesh; private me: THREE.Mesh; private zzz: THREE.Sprite; readonly coach: any; private coachAt = COACH.clone(); private coachV: VoiceStyle = monsterVoice(77, 0.9); private coachTalk = 0; private hiT = 0; private sayT = 0; private vest: THREE.Group;
  private keys = { jump: false, act: false, power: false }; private pad = { hold: false, turbo: false }; private team: TeamSpec | null = null; private n: 2 | 3 = 2; private busy = false; private eye = V(); private at = V(); private fov = 42; private cut = true; private intro = 0; private shakeK = 0; private sumT = 0; private overT = 0; private won = false; private hintT = 0; private m4 = new THREE.Matrix4(); private qt = new THREE.Quaternion(); private col = new THREE.Color();
  private uPlay: Usable; readonly group: THREE.Group; readonly actors: THREE.Object3D[] = [];
  constructor(scene: THREE.Scene, RAPIER: R, world: World, S: Stage) {
    this.S = S; this.place = new Place(scene, RAPIER, world); const g = (this.group = this.place.group);
    BALLERS.forEach((b, i) => { const r = new Rig(scene, b, i); r.team(null); this.rigs.push(r); this.byId.set(b.id, r); this.actors.push(r.g); });
    this.coach = makeMonster({ color: 0x5fc7c0, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', acc: 'cap', accColor: 0xe8434f, size: 0.92 }); shirt(this.coach, null, 0.5); scene.add(this.coach.g); this.coach.g.position.copy(COACH); this.actors.push(this.coach.g); { const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffd84d, roughness: 0.3, metalness: 0.4 })); w.position.set(0, this.coach.mouthY - 0.22, 1.04); this.coach.inner.add(w); }
    for (const a of this.actors) a.traverse((o) => { o.userData.noCollide = true; });
    const bm = new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.75 }), bg = new THREE.SphereGeometry(0.26, 20, 14); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(bg, bm); b.castShadow = true; b.userData.noCollide = true; g.add(b); this.balls.push(b); } this.ball = this.balls[0];
    const im = (geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), n); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; m.userData.noCollide = true; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); g.add(m); return m; };
    this.rings = im(new THREE.RingGeometry(0.52, 0.66, 30), 6); this.seg = im(new THREE.RingGeometry(0.74, 0.92, 4, 1, 0, (Math.PI * 2) / 12 - 0.09), 12);
    this.aim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); this.aim.visible = false; g.add(this.aim);
    // an arrow over the child, seen through the big monsters
    this.me = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff3d9a, toneMapped: false, transparent: true, depthTest: false, depthWrite: false })); this.me.renderOrder = 6; this.me.visible = false; this.me.userData.noCollide = true; g.add(this.me);
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.font = '700 76px Fredoka, system-ui'; x.fillStyle = '#fff'; x.strokeStyle = '#4a5fae'; x.lineWidth = 10; x.lineJoin = 'round'; x.textAlign = 'center'; for (const [s, px, py] of [['Z', 34, 116], ['z', 74, 84], ['z', 102, 46]] as const) { x.strokeText(s, px, py); x.fillText(s, px, py); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); this.zzz.visible = false; g.add(this.zzz); }
    // the child's shirt for the game, over whatever is worn
    { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#2f7fe0'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.fillRect(0, 6, 512, 6); x.fillRect(0, 116, 512, 6); x.font = '700 92px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of [128, 384]) x.fillText('1', q, 68); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.283, 0.3, 0.46, 26, 1, true), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide })); v.rotation.y = -Math.PI / 2; v.scale.set(0.86, 1, 1); v.position.y = 0.32; this.vest = new THREE.Group(); this.vest.add(v); this.vest.visible = false; g.add(this.vest); }
    this.practice = new Practice(S.T, this.balls[1], () => this.stopDemo(), () => this.board(), () => {}); this.board();
    this.uPlay = { p: COACH.clone().add(V(0, 2.6, 0)), reach: 3.4, name: 'Coach', verb: () => 'Play basketball', use: () => void this.ask() };
  }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { this.place.lights(put); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (Math.abs(p.x - CX) > 26 || Math.abs(p.z - CZ) > 22 || this.busy) return null; const b = this.practice.best(p); if (b && b.d < 0) return b; const d = Math.hypot(p.x - this.coachAt.x, p.z - this.coachAt.z); if (!this.on && d < this.uPlay.reach && (!b || d < b.d)) return { u: this.uPlay, d }; return b; }
  /** the buttons, once a frame, before anything else uses them */
  press(a: Actions) { if (!this.on) return; this.pad = { hold: a.hold, turbo: a.boost }; if (a.jump) this.keys.jump = true; if (a.action) this.keys.act = true; if (a.fire) this.keys.power = true; }

  // ---------- before a game ----------
  private got(n: 2 | 3) { return this.S.T.learner()?.p.scores?.['hoops' + n] ?? 0; }
  private async ask(again?: TeamSpec) {
    const T = this.S.T, L = T.learner(); if (this.busy || !L) return; this.busy = true; try {
      let n = this.n, team = again ?? null; if (!team) {
        const i = await T.ui.story('🏀', '<p style="font-size:34px;font-weight:700;margin:0">Monster basketball!</p>', [{ text: '2 on 2' }, { text: '3 on 3' }, { text: 'Not now' }], 'Hello! I am Coach Whistle! Do you want to play two on two, or three on three?'); if (i > 1) return; n = i ? 3 : 2; const list = TEAMS[n], k = Math.min(this.got(n), list.length - 1); team = list[k];
        if (k > 0 || this.got(n) >= list.length) { const j = await T.ui.story('', '<p style="font-size:30px;font-weight:700;margin:0">Who do you want to play?</p>', list.slice(0, k + 1).map((q, m) => ({ text: `${q.name}${m < this.got(n) ? ' ⭐' : ''}`, face: q.icon, color: '#cfe6ff' })), 'Who do you want to play against?'); team = list[j]; }
      }
      const mates: string[] = []; for (let k = 1; k < n; k++) { const free = BALLERS.filter((b) => !team!.who.includes(b.id) && !mates.includes(b.id) && (b.id !== 'king' || (L.p.found ?? []).includes('hoops:royal') || (L.p.found ?? []).includes('hoops:super'))).sort(() => Math.random() - 0.5).slice(0, 3); const j = await T.ui.story('', `<p style="font-size:30px;font-weight:700;margin:0">Pick a monster for your team!</p>`, free.map((b) => ({ text: `${b.name}<br><small>${b.can}</small>`, face: b.icon, color: '#ffe9a8' })), `Pick a monster for your team! ${free.map((b) => `${b.name} ${b.can}`).join('. ')}.`); mates.push(free[j].id); }
      const ok = await T.ask('Who gets the ball first?', '🏀', 'Answer right and your team starts!'); if (ok == null) return; if (ok) T.pay(1); this.n = n; this.start(team, mates, ok);
    } finally { this.busy = false; }
  }
  private tools(real: boolean): MatchTools {
    const T = this.S.T; return {
      sp: T.sp, say: (s, v) => { if (this.sayT > 0 || !real && T.player.position.distanceTo(V(CX, 0, CZ)) > 22) return; this.sayT = 3.2; say(s, v); }, shout: (s) => { if (real) T.title(s); }, shake: (k) => { if (real) this.shakeK = Math.max(this.shakeK, k * 0.16); }, hype: (k) => { this.hype = Math.max(this.hype, real ? k : k * 0.5); },
      scored: (t, pts, by, how) => { const m = this.match!; this.board(t === 0 && real ? `${m.score[0] - pts} + ${pts} = ${m.score[0]}` : undefined); this.sumT = 2.4; if (!real) return; if (t === 0) { const line = pick(CHEER[how === 'super' ? 'super' : how === 'dunk' ? 'dunk' : pts === 3 ? 'three' : 'shot']); T.title(line); say(line, this.coachV); this.coachTalk = 1.4; this.sayT = 2.4; } else if (by.rig && Math.random() < 0.6) { say(pick(by.spec.lines), by.rig.voice); by.talk = 1.4; this.sayT = 2.6; } },
      halfway: () => void this.half(), over: (won) => { this.won = won; this.overT = real ? 3.4 : 7; if (real) { T.title(won ? 'YOU WIN!' : 'So close!'); if (won) for (let i = 0; i < 6; i++) T.sp.firework(V(CX - 8 + i * 3.2, 7 + (i % 3) * 1.4, CZ - 5)); say(won ? 'You win! You win! What a team!' : 'What a game! They got lucky! Play again?', this.coachV); } },
    };
  }
  private async half() {
    const T = this.S.T, m = this.match; if (!m) return; T.title('Time out!'); say('Time out! Drink some water!', this.coachV); this.coachTalk = 2; await new Promise((r) => setTimeout(r, 900)); if (this.match !== m) return; const ok = await T.ask('Time out!', '🥤', 'Answer right and get a SUPER DUNK!'); if (this.match !== m) return; if (ok) { T.pay(1); m.star = 1; if (m.kid) T.sp.burst(m.kid.p.clone().add(V(0, 1.2, 0)), 90, undefined, 6, 0.13, -1); T.ui.toast(T.pad() ? '⭐ Get the ball and press △ for a SUPER DUNK!' : '⭐ Get the ball and press F for a SUPER DUNK!', 4); } m.resume();
  }
  /** a game with the child in it */
  start(team: TeamSpec, mates: string[], first: boolean) {
    const T = this.S.T, get = (id: string) => this.byId.get(id)!; this.clear(); this.practice.away = true; this.practice.reset(); this.team = team; const small = T.learner()?.track === 'reading'; const m = (this.match = new Match(this.tools(true), mates.map(get), team.who.map(get), team.hard, true, small ? 1 : 0)); this.on = true; this.intro = 2.6; this.cut = true; this.keys = { jump: false, act: false, power: false }; this.hintT = 0; this.board();
    T.player.kid.torso.add(this.vest); this.vest.visible = true; T.title(team.name + '!'); say(`Your team against ${team.name}! First to ${m.goal} wins!`, this.coachV); this.coachTalk = 2; this.sayT = 3; this.hype = 1;
    this.S.hold = { verb: '', how: 'hoops', off: () => this.leave(), shot: () => this.film, step: (dt, x, y) => { if (!this.on || !this.match) return false; const q = this.match, a = this.keys, busy = T.ui.open; q.hands = { x, z: -y, hold: this.pad.hold && !busy, jump: a.jump && !busy, act: a.act && !busy, turbo: this.pad.turbo, power: a.power && !busy }; this.keys = { jump: false, act: false, power: false }; if (this.intro > 0) { this.intro -= dt; q.hands = { x: 0, z: 0, hold: false, jump: false, act: false, turbo: false, power: false }; if (this.intro <= 0) q.begin(first ? 0 : 1); } q.step(dt * (1 - 0.45 * q.slow)); this.carry(q.kid!); return true; } };
  }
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
  private clear() { this.match = null; this.rigs.forEach((r) => r.team(null)); this.rings.visible = this.seg.visible = this.aim.visible = this.zzz.visible = this.me.visible = false; }
  private stopDemo() { if (!this.on && this.match) { this.clear(); this.board(); } this.demoT = 12; }
  /** the game is over or the child walked off */
  private leave() {
    if (!this.on) return; const T = this.S.T, P = T.player, k = this.match?.kid; this.on = false; this.S.hold = null; P.carry = null; P.arms = null; P.act = null; this.vest.visible = false; this.group.add(this.vest); this.clear(); this.practice.away = false; this.demoT = 9; P.teleport(clamp(k?.p.x ?? CX, CX - 9, CX + 9), 0.2, CZ + HW + 1.6, 0); T.cam.yaw = 0; T.cam.pitch = 0.36; this.board();
  }
  private async finish() {
    const T = this.S.T, L = T.learner(), team = this.team!, m = this.match!, n = this.n, won = this.won, s = m.stats, list = TEAMS[n], i = list.indexOf(team); this.overT = 0; let coins = won ? 5 + Math.round(team.hard * 5) : 2, line = ''; if (L) { const sc = (L.p.scores ??= {}), f = (L.p.found ??= []); if (won && !f.includes('hoops:' + team.id)) { f.push('hoops:' + team.id); coins += 5; } if (won && (sc['hoops' + n] ?? 0) <= i) { sc['hoops' + n] = i + 1; if (i + 1 < list.length) line = `Next team: ${list[i + 1].icon} ${list[i + 1].name}`; }
      const gift = (id: string, text: string) => { if (!L.p.owned.includes(id)) { L.p.owned.push(id); line = text; } }; if (won) gift('hoops-band', 'You got a basketball headband! It is in your closet.'); if ((sc.hoops2 ?? 0) >= 4 && (sc.hoops3 ?? 0) >= 4) gift('hoops-cup', '🏆 You beat ALL the teams! The golden cup is in your closet!'); else if (won && i === list.length - 1) gift('hoops-ball', '👑 You beat the champions! You got a basketball hat!'); T.pay(coins); L.save(); }
    this.busy = true; const j = await T.ui.story(won ? '🏆' : '🏀', `<p style="font-size:40px;font-weight:700;margin:0">${m.score[0]} : ${m.score[1]}</p><p style="font-size:26px;margin:6px 0 0">${[[s.dunks, 'dunk'], [s.steals, 'steal'], [s.blocks, 'block'], [s.passes, 'super pass']].filter(([a]) => a).map(([a, b]) => `${a} ${b}${a === 1 ? '' : b === 'super pass' ? 'es' : 's'}`).join(' · ')}</p><p style="font-size:26px;margin:6px 0 0">🪙 +${coins}${line ? '<br>' + line : ''}</p>`, [{ text: won && i + 1 < list.length ? 'Next team' : 'Play again' }, { text: 'Done' }], won ? `You win ${m.score[0]} to ${m.score[1]}! ${line.replace(/[^\w !.:,']/g, '')}` : `${m.score[0]} to ${m.score[1]}. Good game! You can beat them!`); this.busy = false; if (j === 1) { this.leave(); return; } this.leave(); await this.ask(won && i + 1 < list.length ? list[i + 1] : team);
  }
  private board(sum?: string) { const m = this.match, r = this.practice?.streak ?? 0; if (m) this.place.show({ a: m.score[0], b: m.score[1], ai: this.on ? '⭐' : '😺', bi: this.on ? this.team!.icon : '👾', sum, goal: m.goal }); else if (r) this.place.show({ row: r }); else this.place.show({ text: 'MONSTER HOOPS' }); }

  // ---------- every frame ----------
  private film: Film = { eye: this.eye, at: this.at, fov: 42 };
  private camera(dt: number) {
    const m = this.match!, k = m.kid!, b = m.ball.p, eye = V(), at = V(); let fov = 40, q = 4.5; const big = m.superOn ? 1 : m.slow;
    if (this.intro > 0.35) { const u = 1 - (this.intro - 0.35) / 2.25; const f = m.team(1); eye.set(CX + 1.2, 1.9, CZ + 5.4 - u * 4.6); at.set(f[0].p.x + 0.8, 1.2, CZ + 1.6 - u * 3.2); fov = 48; q = 30; }
    else { const fx = CX + clamp((b.x * 0.5 + k.p.x * 0.5 - CX) * 0.7, -6, 6); eye.set(fx, 7, CZ + 13.8); at.set(fx, 1.35, CZ - 0.5); if (big > 0.02) { const e = V(RIM[0].x - 5.2, 2.7, CZ + 7.4), a = k.move === 'super' ? V(k.p.x * 0.55 + RIM[0].x * 0.45, k.p.y * 0.7 + 1.3, k.p.z * 0.6 + CZ * 0.4) : V(k.p.x * 0.6 + RIM[0].x * 0.4, 2.3, k.p.z * 0.6 + CZ * 0.4); if (m.superOn) { const w = Math.max(0, RIM[0].x - k.p.x), h = k.p.y + 1.1 * k.size; a.set(k.p.x + w * 0.42, h * 0.55 + 1.0, k.p.z * 0.6 + CZ * 0.4); e.set(a.x - 1.2, 2.6 + h * 0.35, CZ + 8.2 + w * 0.42); } eye.lerp(e, big); at.lerp(a, big); fov = lerp(fov, 46, big); q = m.superOn ? 9 : 6; } }
    if (this.cut) { this.eye.copy(eye); this.at.copy(at); this.fov = fov; this.cut = false; } const s = 1 - Math.exp(-q * dt); this.eye.lerp(eye, s); this.at.lerp(at, s); this.fov += (fov - this.fov) * s; this.shakeK = Math.max(0, this.shakeK - dt * 0.35); this.film = { eye: this.eye, at: this.at, fov: this.fov, ...(this.shakeK > 0 ? { shake: this.shakeK } : {}) } as Film;
  }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    const far = Math.hypot(kid.x - CX, kid.z - CZ); if (far > 130 && !this.on) { if (this.match) this.clear(); return; } this.t += dt; const t = this.t, m = this.match, T = this.S.T; this.hype = Math.max(0, this.hype - dt * 0.55); this.sayT = Math.max(0, this.sayT - dt); this.coachTalk = Math.max(0, this.coachTalk - dt); if (this.sumT > 0 && (this.sumT -= dt) <= 0) this.board();
    // monsters play on their own while the child is somewhere near
    if (!m && !this.on && !this.practice.used && !this.busy && far < 75 && (this.demoT -= dt) <= 0) { const ids = this.rigs.slice(0, 8).sort(() => Math.random() - 0.5).slice(0, 4); this.match = new Match(this.tools(false), ids.slice(0, 2), ids.slice(2), 0.5, false, 0); this.match.begin(Math.random() < 0.5 ? 0 : 1); this.board(); }
    if (m && !this.on) m.step(Math.min(dt, 0.05)); if (m?.phase === 'over' && this.overT > 0 && (this.overT -= dt) <= 0) { if (this.on) void this.finish(); else { this.clear(); this.demoT = 5; this.board(); } }
    const q = this.match; if (q) {
      q.pose(dt, t); this.ball.visible = !q.ball.hidden; this.ball.position.copy(q.ball.p); this.ball.position.y += FLOOR; this.ball.rotation.set(q.ball.spin, q.ball.spin * 0.6, 0); const list = q.men; this.rings.visible = this.on; if (this.on) { list.forEach((o, i) => { const s = (o.kid ? 1.15 : 1) * Math.max(0.9, o.r * 1.7) * Math.max(0.5, 1 - o.p.y * 0.15); this.rings.setMatrixAt(i, this.m4.compose(V(o.p.x, FLOOR + 0.02, o.p.z), this.qt.identity(), V(s, 1, s))); this.rings.setColorAt(i, this.col.setHex(o.kid ? 0xffe14d : o.team ? 0xff5a66 : 0x4aa3ff)); }); this.rings.count = list.length; this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor!.needsUpdate = true; }
      const k = q.kid; this.me.visible = !!k && this.on && this.intro <= 0 && q.slow < 0.3 && k.move !== 'shoot'; if (k && this.me.visible) { this.me.position.set(k.p.x, k.p.y + 2.75 + Math.sin(t * 5) * 0.08, k.p.z); this.me.rotation.y = t * 2; }
      this.seg.visible = !!k && this.on && q.star > 0.02; if (k && this.seg.visible) { const full = q.star >= 1; for (let i = 0; i < 12; i++) { const on = q.star * 12 > i + 0.01, a = (i / 12) * Math.PI * 2 + (full ? t * 3 : 0), s = (full ? 1.12 + Math.sin(t * 8) * 0.07 : 1.05) * (on ? 1 : 0); this.seg.setMatrixAt(i, this.m4.compose(V(k.p.x, FLOOR + 0.025, k.p.z), this.qt.setFromAxisAngle(V(0, 1, 0), a), V(s, 1, s))); this.seg.setColorAt(i, full ? this.col.setHSL((i / 12 + t * 0.4) % 1, 1, 0.62) : this.col.setHex(0xffc928)); } this.seg.instanceMatrix.needsUpdate = true; this.seg.instanceColor!.needsUpdate = true; }
      if (k && this.on && q.superReady && k.move === 'play') { if ((this.hintT -= dt) <= 0) { this.hintT = 6; T.ui.toast(T.pad() ? '⭐ △ SUPER DUNK!' : '⭐ F: SUPER DUNK!', 2.4); } }
      // the ring round the ball closes: let go while it is green
      this.aim.visible = !!k && this.on && k.move === 'shoot' && q.ball.by === k && !k.auto; if (this.aim.visible) { const top = Math.sqrt((2 * 1.15) / 14.5), d = k!.t - top, s = clamp(1.1 - (k!.t / top) * 0.5 - Math.max(0, d) * 0.6, 0.45, 1.2); this.aim.position.copy(this.ball.position); this.aim.scale.setScalar(s); this.aim.lookAt(this.eye); (this.aim.material as THREE.MeshBasicMaterial).color.setHex(Math.abs(d) < 0.105 ? 0x5cff6a : 0xffffff); }
      const z = list.find((o) => o.move === 'nap'); this.zzz.visible = !!z; if (z) { this.zzz.position.set(z.p.x + 0.7, z.tall + 0.7 + Math.sin(t * 2) * 0.1, z.p.z); this.zzz.scale.setScalar(1.1 + Math.sin(t * 3) * 0.1); }
      if (this.on) this.camera(dt);
    } else { this.ball.visible = false; if (this.practice.away) this.practice.away = this.on; }
    this.practice.update(dt, kid, play && !this.on); this.balls[1].visible = true;
    const pr = this.practice.netT; this.place.update(t, this.hype, q ? q.netT : pr, q ? q.bend : [0, 0], this.on && !!q && q.phase === 'play' && q.ball.by?.team === 0);
    // the ones who do not play sit on the benches or cheer beside them
    const idle = this.rigs.filter((r) => !q || !q.men.some((o) => o.rig === r)); idle.forEach((r, i) => { const s = i % 2 ? 1 : -1, j = i >> 1, x = CX + s * (5.4 + j * 1.75), z = CZ - HW - 1.1 - (j > 2 ? 0 : 0); r.g.position.set(x, 0.32, z); const p = this.idle; p.cheer = this.hype > 0.4 ? this.hype : 0; p.emo = this.hype > 0.3 ? 'laugh' : 'happy'; const b = q ? q.ball.p : kid; p.look = [b.x, b.y + (q ? 0 : 1.3), b.z]; r.g.rotation.set(0, clamp(Math.atan2(b.x - x, b.z - z), -0.7, 0.7) * 0.6, 0); if (r.spec.trick === 'nap') { p.sleep = this.hype < 0.5; } r.pose(t + i * 1.3, p); p.sleep = false; });
    // Coach Whistle runs along the side line with the ball, or waves the child over
    const c = this.coach.g, want = this.on ? V(clamp(this.match?.ball.p.x ?? CX, CX - 9, CX + 9), 0, CZ - HW - 0.35) : COACH; const dx = want.x - this.coachAt.x, dz = want.z - this.coachAt.z, d = Math.hypot(dx, dz), v = d > 6 && !this.on ? d : Math.min(this.on ? 7 : 5, d * 3) * dt; if (d > 0.02) { this.coachAt.x += (dx / d) * Math.min(d, v); this.coachAt.z += (dz / d) * Math.min(d, v); } if (this.on && Math.abs(dz) > 6) this.coachAt.z = want.z; const near = !this.on && Math.hypot(kid.x - this.coachAt.x, kid.z - this.coachAt.z) < 12; c.position.copy(this.coachAt); const look = this.on ? this.match?.ball.p : near ? kid : null; c.rotation.y = this.on ? 0 : near ? Math.atan2(kid.x - this.coachAt.x, kid.z - this.coachAt.z) : 0; poseMonster(this.coach, t, { emo: 'happy', step: d > 0.2 ? t * 14 + 20 : 0, talk: this.coachTalk > 0 ? 1 : 0, waveR: near && !this.on ? 0.55 + 0.45 * Math.sin(t * 6) : 0, cheer: this.on ? this.hype * 0.8 : 0, hop: this.hype > 0.4 && this.on ? Math.abs(Math.sin(t * 9)) * 0.2 : 0, lookAt: look ? [look.x, look.y + (this.on ? 0 : 1.3), look.z] : undefined }); this.uPlay.p.set(this.coachAt.x, 2.6, this.coachAt.z);
    if (near && play && !this.on && (this.hiT -= dt) <= 0) { this.hiT = 45; this.coachTalk = 1.8; say(pick(['Hey you! Want to play basketball?', 'Tweet! We need one more player!', 'Come and play! Bring your best dunk!']), this.coachV); }
  }
  private idle = { run: 0, phase: 0, air: 0, up: 0, both: false, dribble: null, lean: 0, tilt: 0, spin: 0, flip: 0, emo: 'happy', talk: 0, cheer: 0, squash: 0, sleep: false, belly: 0, arms: 1, grab: 0, size: 1, fear: 0, look: undefined as [number, number, number] | undefined };
}
void HL; void STAND_Z;
