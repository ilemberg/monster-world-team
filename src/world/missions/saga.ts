// The big missions from the third on, one after the other: news on the town TV, a story in several
// acts all over the world, and at the end a new baby who moves in. Each act is written like a mini
// adventure (tales/stage.ts) and the saved game remembers the act, so a child who stops goes on
// there next time. While a mini adventure is played the mission waits. The missions themselves are
// in m03.ts, m04.ts and so on.
import * as THREE from 'three';
import { say, monsterVoice } from '../../audio/voice';
import { STORY_DONE } from '../../learn/awards';
import { Cast, pick, PI, PIC, Stage, STOP, V, type StageTools } from '../tales/stage';
import { TV_POS } from '../mission';
import { decoMat } from '../year/deco';
import type { Usable } from '../interiors';
import type { Quest } from '../../ui/missionButton';
import { BABIES, pages, type Parade } from './babies';
import { HOMES, LINES } from './crew';
import { MISSIONS, type MissionId, type MissionInfo } from './list';
import { M03 } from './m03';
import { M04 } from './m04';
import { M05 } from './m05';
import { M06 } from './m06';
import { M07 } from './m07';
import { M08 } from './m08';
import { GRACE, MOST } from '../../net/story';
import { Dumpling } from './dumpling';
import { M09 } from './m09';
import { M10 } from './m10';
import { M11 } from './m11';
import { M12 } from './m12';
import { dressBlank } from './blank';
import { copyOf, dressTwo } from './copykit';
import { WeatherHouse } from './weatherhouse';
import type { Ocean } from '../ocean';
import type { Race } from '../isles/race/race';
import type { Paper } from '../../fx/paper';
import type { Desert } from '../desert';
import type { SeaGiants } from '../sea/giants';
import { GIANT } from '../isles/giant/plan';
import type { GiantIsle } from '../isles/giant/giantIsle';
import type { DinoIsle } from '../isles/dino/dinoIsle';
import type { CarStyle } from '../carModel';
import type { Carousel } from '../park/spins';
import type { Music } from '../../audio/music';
import type { Weather } from '../weather';
import type { Year } from '../year/year';
import type { YearWheel } from '../year/wheel';
import type { Drakes } from '../drake/dragons';

export interface Wheels { readonly g: THREE.Object3D; readonly p: THREE.Vector3; /** the child is driving it */ readonly on: boolean; readonly speed: number }
export interface SagaTools {
  /** three lines on the town TV */ tv(l: [string, string, string]): void; /** the first two missions are done */ ready(): boolean; /** nothing else is going on */ free(): boolean;
  /** how much power the city's lights have (0 = all out) */ power(k: number): void; /** the same for the Fun Park */ park(k: number): void; /** a night darker than others (1) or like others (0) */ dark(k: number): void; /** a lamp the child has with them, and the colour of its light (red, green, blue) */ light(p: THREE.Vector3 | null, c?: [number, number, number]): void; /** Boo the helper ghost stays away */ noBoo(on: boolean): void; /** he wears his medal */ medal(on: boolean): void; /** Grumbo is out of the silly jail; `open` (0 to 1) = how far the bars are pushed apart */ jail(out: boolean, open?: number): void; /** a ring of coloured light runs over the ground */ wave(x: number, z: number): void;
  readonly music: Music; readonly carousel: Carousel; readonly desert: Desert; readonly giants: GiantIsle; /** the races of Race Island */ race(): Race; /** the world as a colouring book */ readonly paper: Paper; /** the holiday things on the plaza are put away, or stand there again */ square(empty: boolean): void; /** the sea itself, which can run away */ readonly ocean: Ocean; /** the five giants who live in it */ readonly whales: SeaGiants; readonly dino: DinoIsle; /** the screen goes dark for a moment */ fade(on: boolean): void; /** no rain in here */ indoors(on: boolean): void; readonly weather: Weather; readonly year: Year; readonly wheel: YearWheel; readonly drakes: Drakes; /** the vehicle of this kind that is nearest; `home`: one waits there if there is none close by */ vehicle(style: CarStyle, home: THREE.Vector3, yaw: number): Wheels;
  sky: { readonly top: THREE.Vector3; readonly end: THREE.Vector3; readonly door: THREE.Vector3; readonly ride: string | null; ahead(m: number): THREE.Vector3; toSlide(p: THREE.Vector3): Usable | null };
}
export interface Act { (S: Stage, M: Saga): Promise<void> }
export interface Mission { /** what the town TV shows and tells */ tv: [string, string, string]; news: string; go: string; acts: Act[]; /** what is said when it is over */ win: string; /** for a child who stops in the middle, or a world left half changed: everything back to normal */ calm?(M: Saga): void }
const PLAYS: Record<MissionId, Mission> = { lights: M03, tooth: M04, mixup: M05, songs: M06, baby: M07, weather: M08, plug: M09, boo: M10, copy: M11, nothing: M12 };

export class Saga {
  /** the child is in a story place outside the world: no weather, no small map, and the Hopper has to wait */ away = false;
  /** a mission is in a place with a sky of its own: it changes the haze and the sky after everybody else did */ veil: ((fog: THREE.FogExp2, sky: Record<string, { value: any }>, stars: { opacity: number }, eye: THREE.Vector3) => void) | null = null;
  /** the giant baby of mission 7: he lives on Giants' Island afterwards */ readonly dump = new Dumpling(); /** the Weather House of mission 8, in Dragon Land */ readonly house: WeatherHouse;
  readonly stage: Stage; private rest = false; private wait = 5; /** a new baby moved in */ onBaby: (id: string) => void = () => {}; /** a mission is done */ onWin: (m: MissionInfo) => void = () => {}; private now: MissionInfo | null = null; private again = false;
  constructor(readonly k: StageTools, readonly cast: Cast, readonly T: SagaTools, readonly parade: Parade) {
    copyOf(() => this.k.player.clothes);
    this.stage = new Stage(k, cast, 'mission'); this.house = new WeatherHouse(k, () => T.weather); k.scene.add(this.dump.g); this.dump.floor = (x, z) => k.ground(x, z); this.stage.onLater = () => { this.rest = true; }; { const f = T.fade.bind(T); let dark = false; T.fade = (on) => { dark = on; f(on); }; this.stage.onEnd = () => { if (this.now) PLAYS[this.now.id].calm?.(this); if (dark) T.fade(false); }; }
  }
  private get p() { return this.k.learner()?.p ?? null; }
  step(id: MissionId) { return this.p?.story?.[id] ?? 0; }
  done(id: MissionId) { return this.step(id) >= STORY_DONE; }
  /** the mission the child is on */ get next() { return this.p && this.T.ready() ? MISSIONS.find((m) => !this.done(m.id)) ?? null : null; }
  /** a story, a card or a film of a mission is going on right now */ get busy() { const s = this.stage; return !!s.on && !s.paused && !!s.goal && (this.k.held() || s.dist < 34); }
  private save(id: MissionId, n: number) { const L = this.k.learner(); if (!L) return; (L.p.story ??= {})[id] = n; L.save(); this.family.put(id, Math.min(n, PLAYS[id].acts.length + 1)); }
  // ---------- one story for the whole family ----------
  /** how far the family is (the act that comes next), kept online; set in main.ts */ family: { get(id: MissionId): number; put(id: MissionId, n: number): void } = { get: () => 0, put: () => {} };
  /** What the others did counts for this child as well; the celebration and the new baby are still their own. */
  catchUp() { const L = this.k.learner(); if (!L) return; let more = false; for (const m of MISSIONS) { const own = this.step(m.id), f = this.family.get(m.id); if (own < STORY_DONE && f > own && !(this.stage.on && this.now === m)) { (L.p.story ??= {})[m.id] = f; more = true; } else if (own > f) this.family.put(m.id, Math.min(own, PLAYS[m.id].acts.length + 1)); } if (more) L.save(); }
  /** the friend began a mission or the next act of it: this child comes along */
  joined(story: string, act: number, name: string) { const m = this.next; if (!m || story !== m.id || this.stage.on) return; if (this.rest && act > 1) return; if (this.rest || this.wait > 2) this.k.ui.toast(`${m.icon} ${name} starts "${m.name}"!`, 3); this.rest = false; this.wait = Math.min(this.wait, 1); this.hurry = act > 0; }
  private late = 0;
  /** The friend is an act further: a little time to finish, then this child is taken along. */
  private follow(dt: number) {
    const s = this.stage, m = this.now; if (!s.on || !m || s.paused) { this.late = 0; return; } const b = s.pair?.friend, own = this.step(m.id), n = Math.max(b?.act ?? 0, this.family.get(m.id)); if (n <= own || !own) { this.late = 0; if (!own && n > 0) this.hurry = true; return; }
    this.late += dt; const idle = this.t - this.gone; if (s.pair && s.pair.steps !== this.steps) { this.steps = s.pair.steps; this.gone = this.t; } if (!(this.late > GRACE && idle > GRACE || this.late > MOST) || this.late < MOST + 60 && (this.k.held() || this.k.ui.open)) return;
    this.late = 0; this.k.ui.toast(b ? `🙌 ${b.name} did it! On we go!` : '🙌 That part is done! On we go!', 3); s.end(); this.save(m.id, n); this.wait = 0.5; }
  private t = 0; private lookT = 0; private gone = 0; private steps = 0;

  /** Dumpling is where he belongs: at home when his mission is done, nowhere before that */
  home() { const D = this.dump; D.g.visible = false; if (this.done('baby')) { const x = GIANT.x + 17, z = GIANT.z + 3; D.put(x, this.k.ground(x, z), z, PI, 'sit'); } }
  /** another child, or the same one again */
  load() { this.rest = false; this.wait = 5; this.stage.end(); this.parade.set([]); this.settle(); /* the babies live at home (homes/nursery.ts) */ }
  /** the friends of the missions that are done live in the world from now on */
  private settle() { this.home(); dressTwo(this.cast.get('two'), this.done('copy') ? this.p?.two : undefined); dressBlank(this.cast.get('blank'), this.done('nothing') ? this.p?.blank : undefined); this.T.medal(this.done('boo')); { const w = this.done('weather'), r = this.cast.get('rumble'); this.house.on = w; r.voice = { who: w ? 'rumblet' : 'rumble' }; r.base = w ? 0.8 : 1; r.idle = w ? { soft: true } : {}; } this.T.dino.king.golden(this.done('tooth')); for (const [id, l] of Object.entries(HOMES)) for (const [who, h] of Object.entries(l!)) { const a = this.cast.get(who), on = this.done(id as MissionId); if (on === !!a.home) continue; a.home = on ? V(h[0], h[3] ?? 0, h[1]) : null; a.homeYaw = h[2]; if (!a.stage) a.goHome(); } }
  private u: Usable = { p: V(), reach: 4, verb: () => '', use: () => {} };
  /** what the button does here: something of the mission, a word with an old friend, or going on after a rest */
  best(p: THREE.Vector3): { u: Usable; d: number; first?: boolean } | null {
    const s = this.stage.best(p); if (s) return s; const u = this.u; { const h = this.house.best(p); if (h) return h; }
    if (this.resting && !this.stage.on) { const d = Math.hypot(p.x - TV_POS.x, p.z - TV_POS.z); if (d < 5) { u.p.set(TV_POS.x, TV_POS.y + 2.6, TV_POS.z); u.verb = () => 'Go on with the mission'; u.use = () => this.resume(); return { u, d: d - 2 }; } }
    if (this.k.how() !== 'foot') return null; for (const who in LINES) { const a = this.cast.get(who), d = Math.hypot(a.at.x - p.x, a.at.z - p.z); if (!a.home || a.stage || !a.show || a.talkT > 0 || d > 3.4 || Math.abs(a.at.y - p.y) > 4) continue; u.p.set(a.at.x, a.at.y + a.tall + 0.9, a.at.z); u.verb = () => 'Talk'; u.name = a.name; u.use = () => { const t = pick(LINES[who]); a.talkT = 1 + t.length * 0.06; a.feel('laugh', 3); void say(t, a.voice); this.k.ui.toast(`${a.name}: ${t}`, 1.6 + t.length * 0.06); }; return { u, d: d - 1.4 }; }
    return null;
  }
  /** the mission goes on after a rest */ resume() { this.rest = false; this.wait = 0; }
  /** the child wants to start (or go on with) the mission right now: the news comes to them, wherever they are */ private hurry = false;
  begin() { this.resume(); this.hurry = !!this.next && !this.step(this.next.id); }
  /** for the mission button */
  quest(): Quest | null {
    const s = this.stage, m = this.next; if (s.on) { const q = s.quest(); return q && m && this.now === m && !this.step(m.id) ? { icon: m.icon, text: m.name, waits: true, go: () => this.begin() } : q; }
    return m && !s.paused ? { icon: m.icon, text: m.name, waits: true, go: () => this.begin() } : null;
  }
  /** what Boo says about a mission that waits */
  idea(): { text: string; how: string; at: (() => THREE.Vector3) | null; waits?: boolean } | null { const m = this.next; if (this.stage.on) return this.stage.idea(); return m && (this.rest || this.wait > 6) ? { text: this.step(m.id) ? `Remember "${m.name}"? Shall we go on?` : `A new mission is waiting: "${m.name}"!`, how: '', at: null, waits: true } : null; }
  get resting() { return this.rest && !!this.next; }

  private async play(m: MissionInfo, from?: number) {
    const q = PLAYS[m.id]; this.now = m; if (from != null) this.save(m.id, from);
    const pair = this.stage.pair, ok = await this.stage.run(m.id, null, async (S) => {
      pair?.at(`${m.id}:${this.step(m.id)}`);
      if (!this.step(m.id)) { await this.news(S, m, q); this.save(m.id, 1); pair?.at(`${m.id}:1`); }
      for (let i = this.step(m.id); i <= q.acts.length; i++) { S.scene(); if (i === q.acts.length) void this.ready(m.id).catch(() => {}); await q.acts[i - 1](S, this); this.save(m.id, i + 1); pair?.at(`${m.id}:${i + 1}`); await S.gather(); }
      await this.reward(S, m, q);
    });
    this.wait = ok ? 40 : 2; if (ok) { this.now = null; this.onWin(m); }
  }
  /** the shapes of the three babies are worked out one by one, long before they are needed */ private async ready(id: MissionId) { for (const b of BABIES[id]) { await this.stage.wait(3); pages(b); } }
  private async news(S: Stage, m: MissionInfo, q: Mission) {
    this.T.tv(q.tv); S.aim('There is new news on the town TV!', '📺', TV_POS.clone(), 'Press N to hear it right here, or follow the arrows to the big TV.'); await S.other(Promise.race([S.press(V(TV_POS.x, TV_POS.y, TV_POS.z), 'Watch the news', { reach: 4.5, arrow: 0, tall: 2.6 }), S.until(() => this.hurry)])); this.hurry = false;
    await S.other(this.k.ui.story(m.icon, `<p class="news">NEWS</p><p style="font-size:30px;font-weight:700;margin:4px 0">${m.name}</p><p style="font-size:22px;margin:4px 0">${q.news}</p>`, [{ text: q.go }], `${m.name}! ${q.news}`)); this.T.tv(['LIVE', `${m.icon}🧒`, 'The hero is on it!']);
  }
  /** Everybody cheers, and three babies come: one of them moves in. */
  private async reward(S: Stage, m: MissionInfo, q: Mission) {
    S.scene(); S.quiet(); this.k.stay(false); const k = this.k, pl = k.player, L = S.L; await S.until(() => k.how() === 'foot' && pl.grounded); const p = pl.position.clone(), f = pl.facing, dir = V(Math.sin(f), 0, Math.cos(f)), side = V(dir.z, 0, -dir.x); pl.act = { emo: 'laugh', cheer: 1 };
    k.title('MISSION COMPLETE!'); for (let i = 0; i < 6; i++) void S.wait(i * 0.45).then(() => k.rocket(V(p.x + (Math.random() - 0.5) * 24, p.y, p.z + (Math.random() - 0.5) * 24)), () => {}); S.confetti(V(p.x, p.y + 3.4, p.z), 130, 7); S.cheer(5); this.parade.party = 9; void S.film(3.6, (t) => ({ eye: V(p.x + Math.sin(f + 0.6 - t * 0.2) * 6.4, p.y + 2.4, p.z + Math.cos(f + 0.6 - t * 0.2) * 6.4), at: V(p.x, p.y + 1.5, p.z) })).catch(() => {}); await S.wait(3.4);
    S.coins(50); await S.tell(null, `<b style="font-size:32px">Mission complete!</b><br>${q.win}`, ['Woo hoo! 🎉'], m.icon, `Mission complete! ${q.win}`);
    // three babies hop out of nowhere
    const l = BABIES[m.id], at = l.map((_, i) => { const a = p.clone().addScaledVector(dir, 3.1 - Math.abs(i - 1) * 0.35).addScaledVector(side, (1 - i) * 1.75 + 1.2); a.y = k.ground(a.x, a.z); return a; }), ms = l.map((b, i) => { const g = pages(b).map((x) => x), o = new THREE.Mesh(g[0], decoMat()); o.position.copy(at[i]); o.rotation.y = f + PI; o.castShadow = true; o.userData.noCollide = true; S.group.add(o); S.puff(V(at[i].x, at[i].y + 0.8, at[i].z), 26); return { o, g, i }; }); S.after(() => { for (const q2 of ms) q2.o.removeFromParent(); });
    let joy = 0, chosen = -1; S.every((dt) => { joy += dt; for (const q2 of ms) { const h = Math.abs(Math.sin(joy * 5 + q2.i * 1.1)); q2.o.geometry = q2.g[h > 0.6 || chosen === q2.i ? 3 : 0]; q2.o.position.y = at[q2.i].y + h * (chosen === q2.i ? 0.7 : 0.28); q2.o.scale.setScalar(Math.min(1, joy * 3) * 0.95 * (chosen >= 0 && chosen !== q2.i ? Math.max(0.01, 1 - (joy - when) * 2) : 1)); } }); let when = 0;
    void S.film(600, () => ({ eye: V(p.x - dir.x * 1.6 + side.x * 1.5, p.y + 2.5, p.z - dir.z * 1.6 + side.z * 1.5), at: V(p.x + dir.x * 3 + side.x * 0.7, p.y + 0.4, p.z + dir.z * 3 + side.z * 0.7), fov: 58 })).catch(() => {}); say('Hello! Hello! Pick me!', monsterVoice(12, 0.4)); await S.wait(1.7);
    const b = await S.other(k.ui.story('', `<p style="font-size:30px;font-weight:700;margin:4px 0">Who will come home with you?</p>`, l.map((x) => ({ text: `${x.name}<small style="display:block;font-size:15px;opacity:.8">${x.blurb}</small>`, face: x.face, color: x.color })), `One of them wants to live with you. ${l.map((x) => x.name).join(', ')}! Who will it be?`));
    chosen = b; when = joy; const c = l[b]; (L.p.pets ??= []).includes(c.id) || L.p.pets.push(c.id); this.save(m.id, STORY_DONE); this.settle(); k.ui.toast(`💖 ${c.name} is your new pet!`, 3.4); say(pick(['Yay! I love you!', 'Hooray! My new home!', 'Me! Me! Yippee!']), monsterVoice(20 + b, 0.35)); S.sparkle(V(at[b].x, at[b].y + 1, at[b].z), 60, [0xff5ca8, 0xffffff, 0xffe14d], 5); S.confetti(V(at[b].x, at[b].y + 2, at[b].z), 60, 5, [PIC.heartP, PIC.heartP, PIC.star]); await S.wait(2.2);
    k.hold(null); this.parade.add(c.id, at[b]); this.onBaby(c.id); pl.act = null;
  }
  /** a mini adventure borrowed somebody of this mission: the act starts again from its beginning */
  calm() { const s = this.stage; if (s.on && s.robbed) { this.again = true; s.end(); this.wait = 1; } }
  /** for tests: this mission, at this act (1 is the first) */
  start(id: MissionId, act = 1) { const m = MISSIONS.find((q) => q.id === id)!; this.stage.end(); this.rest = false; void this.play(m, act); }

  /** `other`: a mini adventure is played, so the mission waits */
  update(dt: number, out: boolean, other: boolean) {
    const s = this.stage; if (s.on && other !== s.paused) { if (!other && s.robbed) this.calm(); else s.pause(other); } if (!s.on && !this.rest && !other && out && this.T.free() && this.next) { this.wait -= dt; if (this.wait <= 0) { this.wait = 2; void this.play(this.next); } }
    this.t += dt; this.follow(dt); if (this.t > this.lookT) { this.lookT = this.t + 1; this.catchUp(); } this.T.paper.hush = s.paused; s.update(dt, out); this.house.update(dt, this.k.where()); if (!s.on && this.done('baby')) { const p = this.k.where(), q = this.dump.at; this.dump.g.visible = Math.hypot(p.x - q.x, p.z - q.z) < 260; } this.dump.update(dt);
  }
}
export { STOP };
