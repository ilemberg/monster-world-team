// What all the shops, cafes, hotels and homes of the city have in common: a big room with a second
// floor (and sometimes a third), hosts who talk, slides, and the small games that are played there.
// `Place` builds on `Hall`; every business has its own file next to this one, `index.ts` lists them.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';
import type { R } from '../../engine/physics';
import { thin, noClimb } from '../../engine/thin';
import { HOW } from '../../ui/hud';
import { clearView } from '../../engine/clearView';
import type { Room, Usable } from '../interiors';
import type { Shot } from '../lots/jobs';
import { Kit } from '../kit';
import { board } from '../isles/planes';
import { Hall, GY, O, say, monsterVoice, pick, type HallTools } from '../halls/hall';
import type { VoiceStyle } from '../../audio/voice';

export { GY, O, say, monsterVoice, pick, Kit, rbox, board, THREE };
export type World = InstanceType<R['World']>;
export type XYZ = [number, number, number];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, L = PI / 2, TAU = PI * 2, INK = 0x23263a, WHITE = 0xf6efe0, RED = 0xe8434f, YEL = 0xffc93a, BLUE = 0x2f7de1, GRN = 0x4fbf5a, PINK = 0xff7ab8, PUR = 0x8a5cf0, ORA = 0xff8f3a, BRIGHT = [RED, YEL, BLUE, GRN, PINK, PUR];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (u: number) => u * u * (3 - 2 * u), rnd = (a: number, b: number) => a + Math.random() * (b - a), css = (c: number) => '#' + new THREE.Color(c).getHexString(), mix = <T,>(a: readonly T[]) => [...a].sort(() => Math.random() - 0.5);
export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** colours of a place: walls, wood, floors */
export interface Paint { wall: number; panel: number; trim: number; dark: number; floor: [string, string, string]; up?: [string, string, string]; slab: number; post: number; rail: number; step: number; carpet: number }
/** what the hands do: the stick, the jump button held down, and the moment it is pressed */
export interface Hand { x: number; y: number; push: boolean; tap: boolean }
/** a game that is on: `free` = the child walks about by themselves, otherwise the game holds the child */
export interface Game { free?: boolean; step(dt: number, t: number, h: Hand, me: THREE.Vector3): void; /** always called at the end, also when the child stops it */ end?(): void; verb?: string; /** keyboard and gamepad line at the bottom */ how?: [string, string]; shot?(): Shot | null }
export interface Host { m: any; g: THREE.Group; name: string; v: VoiceStyle; say(text: string | string[], emo?: string, secs?: number): Promise<void>; emo: string; joy: number; talk: number; home: THREE.Vector3; face: number; /** does not look at the child (asleep, busy) */ still?: boolean; /** more of a pose, each frame */ pose?: (t: number) => object }
export interface PlaceSpec { key: string; name: string; W: number; D: number; H: number; paint: Paint }

export class Place extends Hall {
  /** a card is open or a game is on: nothing else to press */ busy = false; game: Game | null = null; readonly hosts: Host[] = []; readonly P: Paint; /** what a test wants to look at */ readonly test: Record<string, any> = {};
  private hand: Hand = { x: 0, y: 0, push: false, tap: false }; private readonly offU: Usable; private readonly bubble: { m: THREE.Mesh; g: CanvasRenderingContext2D; t: THREE.CanvasTexture; text: string }; private T0 = 0;
  constructor(RAPIER: R, world: World, env: THREE.Texture | null, T: HallTools, S: PlaceSpec) {
    super(RAPIER, world, env, T, S.key, S.name, S.W, S.D, S.H); this.P = S.paint; const p = S.paint; this.shell(p); this.floor(-S.W / 2, -S.D / 2, S.W / 2, S.D / 2, 0.004, ...p.floor, 2);
    this.offU = { p: V(), reach: 9, verb: () => this.game?.verb ?? 'Stop', use: () => this.stop() };
    // a small bubble over the child: how many, how long
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.renderOrder = 50; m.position.y = -50; m.userData.noCollide = true; this.scene.add(m); this.bubble = { m, g: c.getContext('2d')!, t, text: '' };
    Object.assign(this.room, {
      steer: (x: number, y: number) => { const push = !!this.room.push && !T.ui.open; this.hand = { x: T.ui.open ? 0 : x, y: T.ui.open ? 0 : y, push, tap: this.hand.tap || (push && !this.hand.push) }; },
      shot: () => this.game?.shot?.() ?? null, skip: () => { if (this.game) this.stop(); }, how: () => (this.game?.how ? 'inside' : null),
      getOff: () => { if (!this.game) return false; this.stop(); return true; },
      riding: () => { const g = this.game; if (!g || g.free) return undefined; const q = this.kid.position; this.offU.p.set(q.x, q.y + 2.3, q.z); return g.verb === '' ? null : this.offU; },
    });
    this.steps.push((dt, t, me) => { this.T0 = t; if (this.todo.length) { const l = this.todo.filter((q) => q.t <= t); if (l.length) { this.todo = this.todo.filter((q) => q.t > t); for (const q of l) q.f(); } } this.folks(dt, t, me); const g = this.game; if (g) { const h = this.hand; g.step(dt, t, h, me); h.tap = false; } else this.hand.tap = false; const b = this.bubble; if (b.text) { const k = this.kid.mesh.position; b.m.position.set(k.x, k.y + 2.75 + this.tagUp, k.z); b.m.quaternion.copy(T.cam.camera.quaternion); } });
  }
  get kid() { return this.T.player; }
  get sp() { return this.T.sp; }
  /** Caleb reads, Logan does math */ get reads() { return this.T.learner()?.track === 'reading'; }
  get time() { return this.T0; }
  at(x: number, y: number, z: number) { return V(O.x + x, O.y + y, O.z + z); }
  private todo: { t: number; f: () => void }[] = [];
  /** do this in a moment of game time; forgotten when the game that is on stops */ later(secs: number, f: () => void) { const g = this.game; this.todo.push({ t: this.T0 + secs, f: () => { if (this.game === g) f(); } }); }
  wait(s: number) { return new Promise<void>((r) => setTimeout(r, s * 1000)); }
  cheer(secs = 1.6, emo = 'laugh') { const a = (this.kid.act = { cheer: 1, emo }); setTimeout(() => { if (this.kid.act === a) this.kid.act = null; }, secs * 1000); }
  puff(x: number, y: number, z: number, n = 24, c?: number[], v = 4, size = 0.13, g = -3) { this.sp.burst(this.at(x, y, z), n, c, v, size, g); }
  /** the bubble over the child's head; nothing takes it away */
  /** something tall on the child's head: the little counter floats higher */ tagUp = 0;
  tag(text = '') {
    const b = this.bubble; if (text === b.text) return; b.text = text; if (!text) { b.m.position.y = -50; return; }
    const g = b.g; g.clearRect(0, 0, 512, 96); g.font = '700 58px Fredoka, sans-serif'; const w = Math.min(502, g.measureText(text).width + 50), x = 256 - w / 2; g.fillStyle = '#fffbef'; g.beginPath(); g.roundRect(x, 6, w, 78, 36); g.fill(); g.strokeStyle = '#23305a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#23305a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 49, 466); b.t.needsUpdate = true;
  }
  // ---------- games ----------
  play(g: Game) { if (this.game) this.stop(); if (g.how) HOW.inside = g.free || g.verb === '' ? g.how : [`${g.how[0]} (E: stop)`, `${g.how[1]} (□: stop)`]; this.offU.quiet = !!g.how; this.game = g; this.busy = true; this.hand.tap = false; }
  stop() { const g = this.game; if (!g) return; this.game = null; this.busy = false; this.tag(); if (!g.free) { this.kid.carry = null; this.kid.seat = null; } this.kid.act = null; this.kid.arms = null; this.kid.armsSeated = false; g.end?.(); }
  /** put the child somewhere, looking along `h` */
  put(x: number, y: number, z: number, h = PI) { this.kid.carry = null; this.kid.seat = null; this.kid.teleport(O.x + x, O.y + y + 0.03, O.z + z, h); }
  hold(x: number, y: number, z: number, h: number) { this.kid.carry = { x: O.x + x, y: O.y + y, z: O.z + z, facing: h }; }
  best(id: string) { return this.T.learner()?.p.scores?.[`in-${id}`] ?? 0; }
  /** the end of a game: the best is kept, coins are paid, `win` = the first time counts as something found */
  award(id: string, score: number, coins: number, win: boolean, text: string, face: string) {
    const l = this.T.learner(); if (!l) return false; const old = this.best(id), top = score > old; if (top) { (l.p.scores ??= {})[`in-${id}`] = score; l.save(); } if (coins) this.T.pay(coins); const first = win && this.find(`in:${id}`); if (win) { this.sp.rain(this.kid.position, 70, 3); this.cheer(2.2); }
    this.T.ui.toast(`${face} ${text}${coins ? ` 🪙 +${coins}` : ''}${top && old ? ' Your best ever!' : ''}`, 4); return first;
  }
  /** one learning question; true, false, or null when the child stopped it */
  async quiz(title: string, icon: string, note: string) { const was = this.busy; this.busy = true; try { return await this.T.ask(title, icon, note); } finally { this.busy = was || !!this.game; } }
  // ---------- building ----------
  part(parent: THREE.Object3D, q: Kit, o: THREE.MeshStandardMaterialParameters = {}) { const m = new THREE.Mesh(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o })); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  group(x = 0, y = 0, z = 0, ry = 0, parent: THREE.Object3D = this.root) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }
  sign(text: string, bg: number | string, fg: number | string, w: number, h: number, x: number, y: number, z: number, ry = 0, parent: THREE.Object3D = this.root) { const b = board(text, typeof bg === 'number' ? css(bg) : bg, typeof fg === 'number' ? css(fg) : fg, w, h); b.position.set(x, y, z); b.rotation.y = ry; parent.add(b); return b; }
  /** a board that can be painted again: `draw(g, w, h)` */
  screen(x: number, y: number, z: number, ry: number, w: number, h: number, glow = 0.5) { const p = this.picture(this.root, x, y, z, ry, w, h, (g, a, b) => { g.fillStyle = '#23263a'; g.fillRect(0, 0, a, b); }, glow); (p.m.material as THREE.MeshStandardMaterial).color.setScalar(0.78); /* white paper must not shine */ return { ...p, draw: (f: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { p.g.save(); p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; f(p.g, p.w, p.h); p.g.restore(); p.t.needsUpdate = true; } }; }
  /** an upper floor, `y` is its top */
  deck(x0: number, z0: number, x1: number, z1: number, y: number, s = 1.5) { const p = this.P; this.k.box(x1 - x0, 0.4, z1 - z0, p.slab, (x0 + x1) / 2, y - 0.21, (z0 + z1) / 2); this.solid((x0 + x1) / 2, y - 0.2, (z0 + z1) / 2, (x1 - x0) / 2, 0.2, (z1 - z0) / 2, 0, false); this.floor(x0, z0, x1, z1, y + 0.004, ...(p.up ?? p.floor), s); }
  rail(ax: number, az: number, bx: number, bz: number, y: number) {
    const p = this.P, k = this.k, len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 0.62)), ry = Math.atan2(bx - ax, bz - az); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (i % 6 === 0 || i === n) k.box(0.2, 1.1, 0.2, p.trim, x, y + 0.55, z).ball(0.15, p.rail, x, y + 1.2, z); else k.cyl(0.04, 0.065, 0.86, p.post, x, y + 0.48, z, {}, 6); }
    k.box(0.18, 0.12, len, p.rail, (ax + bx) / 2, y + 0.98, (az + bz) / 2, { ry }).box(0.22, 0.12, len, p.trim, (ax + bx) / 2, y + 0.06, (az + bz) / 2, { ry }); noClimb.add(this.solid((ax + bx) / 2, y + 0.9, (az + bz) / 2, 0.08, 0.9, len / 2, ry).handle);
  }
  post(x: number, z: number, y: number, y0 = 0) { const p = this.P; this.k.cyl(0.24, 0.28, y - 0.4 - y0, p.post, x, (y - 0.4 + y0) / 2, z, {}, 14).box(0.8, 0.3, 0.8, p.trim, x, y0 + 0.15, z).box(0.76, 0.28, 0.76, p.trim, x, y - 0.55, z); this.round(x, (y + y0) / 2 - 0.2, z, 0.3, (y - y0) / 2 - 0.2); }
  /** stairs from the foot (ax, az) at `y0` up to the top (bx, bz) at `y1`, `w` wide, with handrails on the sides in `rails` (-1 left, 1 right going up) */
  stairs(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, w: number, rails: number[] = [-1, 1]) {
    const p = this.P, run = Math.hypot(bx - ax, bz - az), up = y1 - y0, n = Math.round(up / 0.32), h = Math.atan2(bx - ax, bz - az), a = Math.atan2(up, run), len = Math.hypot(run, up), k = this.k; k.origin(ax, y0, az, h);
    for (let i = 0; i < n; i++) { const y = (i + 1) * up / n, z = (i + 0.5) * run / n, d = run / n; k.box(w, Math.min(y, 0.7), d, p.step, 0, y - Math.min(y, 0.7) / 2 - 0.02, z).box(w, 0.05, d + 0.08, p.trim, 0, y - 0.02, z - 0.04).box(w * 0.5, 0.02, d + 0.09, p.carpet, 0, y + 0.015, z - 0.045).box(w * 0.5, up / n, 0.02, p.carpet, 0, y - up / n / 2, z - d / 2 - 0.02); }
    for (const s of rails) { k.box(0.18, 0.12, len, p.rail, s * w / 2, up / 2 + 1.0, run / 2, { rx: -a }).box(0.22, 0.4, len, p.trim, s * w / 2, up / 2, run / 2, { rx: -a }); for (let i = 0; i < n; i++) k.cyl(0.04, 0.06, 0.9, p.post, s * w / 2, (i + 0.5) * up / n + 0.55, (i + 0.5) * run / n, {}, 6); k.box(0.34, 1.3, 0.34, p.trim, s * w / 2, 0.65, 0).ball(0.27, p.rail, s * w / 2, 1.5, 0); }
    k.origin(0, 0, 0); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-a, h, 0, 'YXZ')), box = (x: number, off: number, hw: number, hh: number) => { const o = V(x, off, len / 2 - 0.05).applyQuaternion(q), c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hw, hh, len / 2 + 0.05).setTranslation(ax + o.x, y0 + o.y, az + o.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.solidBody); thin.add(c.handle); noClimb.add(c.handle); };
    box(0, -0.2, w / 2, 0.2); for (const s of rails) box(s * w / 2, 0.9, 0.1, 0.9);
  }
  /** a slide with a half round channel along these points; `go()` sends the child down */
  slide(pts: XYZ[], o: { color: number; rim: number; r?: number; speed?: number; legs?: number[]; land: XYZ; face?: number; done?: () => void; verb: string; word?: string; from: XYZ; reach?: number }) {
    const path = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), r = o.r ?? 0.85, N = Math.max(30, Math.round(path.getLength() * 3)), F = path.getSpacedPoints(N), pos: number[] = [], idx: number[] = [], side = (i: number) => { const q = F[Math.min(N, i + 1)], w = F[Math.max(0, i - 1)], d = V().subVectors(q, w).setY(0).normalize(); return [d.z, -d.x]; };
    for (let i = 0; i <= N; i++) { const p = F[i], [sx, sz] = side(i); for (let j = 0; j <= 10; j++) { const a = -L + (j / 10) * PI; pos.push(p.x + sx * Math.sin(a) * r, p.y - Math.cos(a) * 0.5 + 0.1, p.z + sz * Math.sin(a) * r); if (i < N && j < 10) { const v = i * 11 + j; idx.push(v, v + 11, v + 1, v + 1, v + 11, v + 12); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, clearView(new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.25, side: THREE.DoubleSide }))); m.castShadow = m.receiveShadow = true; this.root.add(m);
    const rim = new Kit(); for (const s of [-1, 1]) rim.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(F.map((p, i) => { const [x, z] = side(i); return V(p.x + x * s * (r + 0.02), p.y + 0.12, p.z + z * s * (r + 0.02)); })), N, 0.08, 6), o.rim, 0, 0, 0); clearView(this.part(this.root, rim, { roughness: 0.4 }).material as THREE.Material); for (const u of o.legs ?? []) { const p = path.getPointAt(u); if (p.y > 1) this.k.cyl(0.12, 0.12, p.y - 0.4, o.rim, p.x, (p.y - 0.4) / 2, p.z, {}, 10); }
    const go = () => { let u = 0; if (this.busy) return; say(o.word ?? 'Wheeeeee!', { pitch: 1.6, rate: 0.8 }); const len = path.getLength(); this.play({ verb: '', step: (dt) => { u += dt * (0.2 + u * 0.7) * (o.speed ?? 1) * 9 / len; const e = Math.min(1, u), p = path.getPointAt(e), q = path.getTangentAt(e); this.hold(p.x, p.y - 0.42, p.z, Math.atan2(q.x, q.z)); this.kid.act = { emo: 'laugh', cheer: 1 }; if (u >= 1) { this.stop(); o.done?.(); } }, end: () => { this.put(...o.land, o.face ?? 0); } }); };
    this.use({ p: o.from, reach: o.reach ?? 2.1, name: 'slide', verb: o.verb, go }); return { go, path };
  }
  /** something to press E at; `p` is on the floor, the label floats over it */
  use(o: { p: XYZ; reach?: number; up?: number; name?: string; verb: string | (() => string); go: () => void; /** works while a free game is on */ always?: boolean }) { const self = this, u: Usable = { get quiet() { return self.busy && !o.always; }, p: this.at(o.p[0], o.p[1] + (o.up ?? 2.4), o.p[2]), reach: o.reach ?? 2.2, name: o.name, verb: () => (self.busy && !o.always ? '' : typeof o.verb === 'string' ? o.verb : o.verb()), use: () => { if (!self.busy || o.always) o.go(); } }; this.usables.push(u); return u; }
  // ---------- hosts ----------
  /** a monster who lives here: looks at the child, talks; `verb` = what pressing E does with it */
  host(spec: Record<string, unknown>, at: XYZ, face: number, name: string, voice: VoiceStyle, o: { verb?: string | (() => string); go?: () => void; reach?: number; hi?: string[]; solid?: boolean } = {}): Host {
    const m = makeMonster(spec), g = m.g as THREE.Group; g.position.set(...at); g.rotation.y = face; this.root.add(g); if (o.solid !== false) this.round(at[0], at[1] + 1, at[2], 0.6 * ((spec.size as number) ?? 1), 1); let n = 0;
    const h: Host = { m, g, name, v: voice, emo: 'happy', joy: 0, talk: 0, home: V(...at), face, say: (text, emo = 'happy', secs = 2.4) => { const s = typeof text === 'string' ? text : text[n++ % text.length]; h.emo = emo; h.joy = secs; h.talk = 1; return say(s, voice).finally(() => { h.talk = 0; }); } }; this.hosts.push(h);
    if (o.verb) this.use({ p: at, reach: o.reach ?? 2.6, up: 2.85, name, verb: o.verb, go: () => { if (o.go) o.go(); else if (o.hi) void h.say(o.hi, 'laugh'); } }); return h;
  }
  private folks(dt: number, t: number, me: THREE.Vector3) { for (const h of this.hosts) { h.joy = Math.max(0, h.joy - dt); const p = h.g.position, d = Math.hypot(me.x - p.x, me.z - p.z), near = !h.still && d < 8 && Math.abs(me.y - p.y) < 3, w = near ? Math.atan2(me.x - p.x, me.z - p.z) : h.face; h.g.rotation.y += Math.atan2(Math.sin(w - h.g.rotation.y), Math.cos(w - h.g.rotation.y)) * Math.min(1, dt * 4); poseMonster(h.m, t, { emo: h.joy ? h.emo : 'happy', cheer: h.joy && h.emo === 'laugh' ? 0.8 : 0, talk: h.talk || h.joy > 0.4 ? Math.max(0, Math.sin(t * 11)) * 0.4 : 0, waveR: near && d > 3.4 && !h.joy ? Math.max(0, Math.sin(t * 3)) : 0, ...h.pose?.(t) }); } }
  /** monsters who sit or stand here for good, moving a little: [look, x, y, z, turned, size] */
  crowd(list: [number, number, number, number, number, number?][], happy: () => boolean = () => false) { const p = V(); this.crew.push((r, t) => { const w = happy(); list.forEach(([i, x, y, z, h, s], n) => { const u = Math.sin(t * (w ? 9 : 2) + n * 1.7); r.stand(i, p.set(x, y + (w ? Math.abs(u) * 0.22 : 0), z), h + Math.sin(t * 0.7 + n) * 0.15, u * 0.03, u * 0.02, s ?? 0.9, w); }); }); }
}
/** a round table with a cloth */
export function table(k: Kit, x: number, z: number, y: number, c: number, r = 0.95) { k.cyl(r, r, 0.1, c, x, y + 0.92, z, {}, 28).cyl(r + 0.03, r + 0.03, 0.05, WHITE, x, y + 0.85, z, {}, 28).cyl(0.12, 0.16, 0.85, WHITE, x, y + 0.42, z, {}, 12).cyl(0.5, 0.55, 0.08, WHITE, x, y + 0.04, z, {}, 20); }
/** a counter with a coloured front and a white top, along x (turned by ry) */
export function counter(H: Place, x: number, y: number, z: number, ry: number, w: number, c: number, top = WHITE, d = 1.2) { H.k.origin(x, y, z, ry).add(rbox(w, 1.0, d, 0.12), c, 0, 0.5, 0).add(rbox(w + 0.2, 0.14, d + 0.2, 0.06), top, 0, 1.05, 0).add(rbox(w, 0.16, d + 0.06, 0.05), INK, 0, 0.09, 0); for (let i = 0; i < Math.floor(w / 1.1); i++) H.k.add(rbox(0.8, 0.6, 0.06, 0.05), top, (i - (Math.floor(w / 1.1) - 1) / 2) * 1.1, 0.55, d / 2); H.k.origin(0, 0, 0); H.solid(x, y + 0.55, z, w / 2 + 0.05, 0.55, d / 2 + 0.05, ry); }
/** big buttons on the floor that sink in when the child stands on them; `on(i, dt)` every frame while it does */
export function pads(H: Place, list: { x: number; z: number; y?: number; color: number; icon?: string; r?: number }[], on: (i: number, dt: number, fresh: boolean) => void) {
  const tops = list.map((p) => { const y = p.y ?? 0, r = p.r ?? 0.85; H.k.cyl(r + 0.2, r + 0.28, 0.1, WHITE, p.x, y + 0.05, p.z, {}, 32); const g = H.group(p.x, y + 0.12, p.z); H.part(g, new Kit().cyl(r, r + 0.03, 0.14, p.color, 0, 0, 0, {}, 32), { roughness: 0.3 }); if (p.icon) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.font = '86px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(p.icon, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.4, r * 1.4).rotateX(-L), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); m.position.y = 0.08; g.add(m); } return g; });
  let was = -1; H.steps.push((dt, _t, me) => { let at = -1; list.forEach((p, i) => { if (Math.hypot(me.x - p.x, me.z - p.z) < (p.r ?? 0.85) + 0.05 && Math.abs(me.y - (p.y ?? 0)) < 0.5) at = i; tops[i].position.y += ((p.y ?? 0) + (at === i ? 0.05 : 0.12) - tops[i].position.y) * Math.min(1, dt * 14); }); if (at >= 0) on(at, dt, at !== was); was = at; }); return tops;
}

/** Throwing things at monsters who pop up and want to be hit: pies, pillows, snowballs. The child stands at `from` and looks at the wall of holes. */
export interface ThrowOpts { id: string; title: string; icon: string; from: XYZ; /** the way the child looks */ face: number; holes: XYZ[]; /** how high they pop up */ rise?: number; size?: number; eye: XYZ; look: XYZ; fov?: number; ball: Kit; splat: number[]; secs?: number; goal: number; yum: string[]; voice: VoiceStyle; start: XYZ; verb: string; down?: XYZ; /** something not to hit */ bad?: number }
export function throwing(H: Place, o: ThrowOpts) {
  const ring = H.group(...o.holes[0], o.face + PI); { const q = new Kit().add(new THREE.TorusGeometry(0.62, 0.07, 8, 36), YEL, 0, 0, 0).add(new THREE.TorusGeometry(0.34, 0.04, 6, 28), RED, 0, 0, 0); for (let i = 0; i < 4; i++) q.box(0.3, 0.06, 0.05, YEL, Math.cos(i * L) * 0.72, Math.sin(i * L) * 0.72, 0, { rz: i * L }); const m = H.part(ring, q, { emissive: 0xffffff, emissiveIntensity: 0.35, depthTest: false }); m.renderOrder = 20; m.castShadow = false; } ring.visible = false;
  const ball = H.group(0, -50, 0); H.part(ball, o.ball); const up = o.holes.map(() => ({ t: 0, k: 0, who: 0, hit: 0 })), rise = o.rise ?? 1.15, size = o.size ?? 0.85, side = [Math.cos(o.face), -Math.sin(o.face)], p = V();
  let left = 0, got = 0, fly: { a: THREE.Vector3; b: THREE.Vector3; t: number; hole: number } | null = null, next = 0, arm = 0, ax = 0, ay = 0; const cx = o.holes.reduce((s, h) => s + h[0], 0) / o.holes.length, cy = o.holes.reduce((s, h) => s + h[1], 0) / o.holes.length + rise * 0.6, cz = o.holes.reduce((s, h) => s + h[2], 0) / o.holes.length, along = (h: XYZ) => (h[0] - cx) * -side[0] + (h[2] - cz) * -side[1], wide = Math.max(...o.holes.map((h) => Math.abs(along(h)))) + 0.7, tall = Math.max(...o.holes.map((h) => Math.abs(h[1] + rise * 0.6 - cy))) + 0.5;
  H.crew.push((r, t) => up.forEach((u, i) => { if (u.k <= 0.02 && !u.hit) return; const h = o.holes[i], w = u.hit > 0 ? Math.sin(t * 30) * 0.12 : Math.sin(t * 5 + i) * 0.06; r.stand(u.who, p.set(h[0], h[1] - (1 - ease(u.k)) * 1.9, h[2]), o.face + PI, w, u.hit > 0 ? 0.12 : 0, size, u.hit > 0); }));
  const over = () => { const n = got, win = n >= o.goal; H.stop(); H.award(o.id, n, Math.min(8, Math.floor(n / 2)), win, win ? `${n} hits! ${o.title} star!` : `${n} hits! Get ${o.goal} to win!`, o.icon); };
  const go = () => {
    left = o.secs ?? 30; got = 0; fly = null; next = 0.4; ax = ay = 0; up.forEach((u) => { u.t = u.k = u.hit = 0; }); ring.visible = true;
    H.play({ how: ['Move the ring with the arrow keys, throw with Space', 'Move the ring with the stick, throw with ✕'], verb: 'Stop', shot: () => ({ eye: H.at(...o.eye), at: H.at(...o.look), fov: o.fov ?? 50 }),
      step: (dt, t, h) => {
        H.hold(...o.from, o.face); left -= dt; H.tag(`${o.icon} ${got}   ⏱ ${Math.max(0, Math.ceil(left))}`); ax = clamp(ax + h.x * dt * 6.4, -wide, wide); ay = clamp(ay + h.y * dt * 5, -tall, tall);
        // the ring pulls a little towards a monster close to it
        let near = -1, bd = 1.15; up.forEach((u, i) => { if (u.k < 0.4 || u.hit) return; const q = o.holes[i], d = Math.hypot(along(q) - ax, q[1] + rise * 0.6 - cy - ay); if (d < bd) { bd = d; near = i; } }); if (near >= 0 && Math.abs(h.x) + Math.abs(h.y) < 0.5) { const q = o.holes[near]; ax += (along(q) - ax) * Math.min(1, dt * 5); ay += (q[1] + rise * 0.6 - cy - ay) * Math.min(1, dt * 5); }
        const f = [Math.sin(o.face), Math.cos(o.face)]; ring.position.set(cx - side[0] * ax - f[0] * 0.75, cy + ay, cz - side[1] * ax - f[1] * 0.75); ring.scale.setScalar((near >= 0 ? 1.12 : 1) + Math.sin(t * 6) * 0.04);
        next -= dt; if (next <= 0 && left > 1) { const free = up.map((_, i) => i).filter((i) => !up[i].t && !up[i].hit); if (free.length) { const i = pick(free); up[i] = { t: rnd(1.7, 2.6), k: 0, who: (Math.random() * 6) | 0, hit: 0 }; } next = rnd(0.35, 0.8) * (left < 10 ? 0.7 : 1); }
        for (const u of up) { if (u.hit > 0) { u.hit -= dt; u.k = Math.min(1, u.hit * 3); if (u.hit <= 0) { u.hit = 0; u.k = 0; u.t = 0; } } else if (u.t > 0) { u.t -= dt; u.k = clamp(u.k + dt * (u.t < 0.3 ? -4 : 5), 0, 1); if (u.t <= 0) u.t = u.k = 0; } }
        arm = Math.max(0, arm - dt * 3); H.kid.act = { emo: 'happy', throwArm: arm > 0 ? -2.6 + (1 - arm) * 2.4 : -1.2 };
        if (h.tap && !fly) { arm = 1; fly = { a: V(o.from[0] + f[0] * 0.5, o.from[1] + 1.5, o.from[2] + f[1] * 0.5), b: ring.position.clone().add(V(f[0] * 0.6, 0, f[1] * 0.6)), t: 0, hole: near }; }
        if (fly) { fly.t += dt / 0.34; const u = Math.min(1, fly.t); ball.position.lerpVectors(fly.a, fly.b, u); ball.position.y += Math.sin(u * PI) * 1.1; ball.rotation.set(t * 7, o.face, 0); if (u >= 1) { const b = fly.b; H.puff(b.x, b.y, b.z, 26, o.splat, 4, 0.15, -7); const i = fly.hole; fly = null; ball.position.y = -50; if (i >= 0 && up[i].k > 0.25 && !up[i].hit) { up[i].hit = 0.9; got++; if (Math.random() < 0.45) say(pick(o.yum), monsterVoice(300 + up[i].who, 1)); } } }
        if (left <= 0) over();
      }, end: () => { ring.visible = false; ball.position.y = -50; fly = null; up.forEach((u) => { u.t = u.k = u.hit = 0; }); H.put(...(o.down ?? o.start), o.face); } });
    say(pick(['Ready? Throw!', 'Here they come!', 'Get ready! Go!']), o.voice);
  };
  H.use({ p: o.start, name: o.title, verb: o.verb, go }); return { go, up };
}

/** Hold the button, let go in the green: `n` tries, each worth 0..1; used for burps, growls, hammers */
export function powerBar(H: Place, x: number, y: number, z: number, ry = 0) {
  const g = H.group(x, y, z, ry); H.part(g, new Kit().add(rbox(4.6, 0.8, 0.12, 0.1), WHITE, 0, 0, -0.08).add(rbox(4.4, 0.6, 0.12, 0.08), INK, 0, 0, -0.04)); const lit = new Kit(); for (let i = 0; i < 20; i++) { const u = (i + 0.5) / 20; lit.box(0.19, 0.44, 0.06, u > 0.74 && u < 0.93 ? 0x4fe06a : u >= 0.93 ? 0xff4d4d : new THREE.Color(0x3a6fd0).lerp(new THREE.Color(0xffd23f), u / 0.74).getHex(), -2.1 + u * 4.2, 0, 0.04); } H.part(g, lit, { emissive: 0xffffff, emissiveIntensity: 0.12 }); const arrow = H.group(-2.1, 0.62, 0.1, 0, g); H.part(arrow, new Kit().cone(0.24, 0.42, RED, 0, 0, 0, { rx: PI }, 4)); g.visible = false;
  let v = 0, dir = 1, held = false;
  return { g, get v() { return v; }, show(on: boolean) { g.visible = on; v = 0; dir = 1; held = false; }, /** gives how good it was once the button is let go: 1 = in the green */ step(dt: number, push: boolean, speed = 0.75): number | null { if (push) { held = true; v += dir * dt * speed; if (v > 1) { v = 1; dir = -1; } if (v < 0) { v = 0; dir = 1; } } arrow.position.x = -2.1 + v * 4.2; if (!push && held) { held = false; const s = v > 0.74 && v < 0.93 ? 1 : v >= 0.93 ? 0.6 : (v / 0.74) * 0.85; v = 0; dir = 1; return s; } return null; } };
}
export type { Room, Kit as KitT };
