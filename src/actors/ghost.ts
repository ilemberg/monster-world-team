// Boo, the helper ghost. Whenever there is somewhere to go (a mission, a place picked on the map, one of
// his own ideas) he flies ahead with his flag, along the same way as the arrows on the ground
// (world/guide.ts), and waits when the child falls behind: on foot, in a car, a boat or a plane.
// Now and then he has an idea, says it out loud and leads there. He goes when he is sent away,
// when nobody follows him, and at the end of the way. He never does anything for the child.
import * as THREE from 'three';
import { say, voiceLoud } from '../audio/voice';
import type { Sparkles } from '../fx/sparkles';
import { medal } from '../world/missions/spooks';
import { decoMat } from '../world/year/deco';
import { Mold } from '../world/year/shapes';
import type { By, Guide } from '../world/guide';

export interface Idea { text: string; how: string; at: (() => THREE.Vector3) | null; /** the mission: Boo says it again and again, until the child is on the way */ again?: boolean }
const VOICE = { pitch: 1.6, rate: 1.0, who: 'boo' };
const COME = ['Follow me!', 'This way! Follow me!', 'I know the way! Follow me!'], WAIT = ['Over here!', 'This way!', 'Come on! I wait for you!'];
/** the name of his own ideas on the way there */ export const BOO_GOAL = '👻';

/** what he has to know in every frame */
export interface Around {
  /** the child, or what they drive or fly */ kid: THREE.Vector3; facing: number; /** 1, or more while they are a giant */ size: number; /** how high they sit on an animal */ saddle: number;
  /** out on foot with nothing going on: he may come with an idea */ free: boolean; /** in a vehicle: he only calls out, no card in the way */ riding: boolean;
  /** he may be seen: no game, no film, no card */ show: boolean; by: By; guide: Guide; camera: THREE.PerspectiveCamera;
  /** how far one can see this way, null: all of it */ clear: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => number | null;
  /** what could be suggested right now */ ideas: () => Idea[];
}

/** A flag on a stick, like the guides in a big city carry: he can be seen in the snow and at night. */
const flag = () => new Mold().cyl(0.026, 0.026, 1.25, 0xfff3cf, 0, 0.42, 0, { g: 0.4 }).ball(0.05, 0xffd23f, 0, 1.02, 0, { g: 0.8 }).slab([[0, 0.34], [0.78, 0.06], [0, -0.22]], 0.04, 0xff3d8b, 0.02, 0.74, 0, { g: 0.75 }).geo();
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function bubble() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, sizeAttenuation: false, fog: false /* far off in the snow the card turned into a gray box */ }));
  s.scale.set(0.42, 0.1575, 1); s.renderOrder = 20; s.visible = false;
  const draw = (text: string, foot = '') => {
    const x = c.getContext('2d')!; x.clearRect(0, 0, 1024, 384);
    x.font = '600 52px Fredoka, system-ui'; const words = text.split(' '); const lines: string[] = []; let cur = '';
    for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (x.measureText(tst).width > 900) { lines.push(cur); cur = w; } else cur = tst; }
    lines.push(cur);
    const h = 40 + lines.length * 62 + (foot ? 30 : 0);
    x.fillStyle = '#fffbef'; x.strokeStyle = '#b9a6ff'; x.lineWidth = 8;
    x.beginPath(); x.roundRect(20, 192 - h / 2, 984, h, 44); x.fill(); x.stroke();
    x.fillStyle = '#23305a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, 512, 192 - (lines.length - 1) * 31 + i * 62 - (foot ? 14 : 0)));
    if (foot) { x.fillStyle = '#7a6bc4'; x.font = '600 34px Fredoka, system-ui'; x.fillText(foot, 512, 192 + h / 2 - 22); }
    t.needsUpdate = true;
  };
  return { s, draw };
}

export class Ghost {
  readonly g = new THREE.Group();
  private body: THREE.Group;
  private bub = bubble();
  private pos = new THREE.Vector3();
  private t = 0;
  private wait = 8;             // seconds until the next idea
  private idea: Idea | null = null;
  private ideaT = 0;
  private last = '';
  /** how far the place was when he last said it, and how often he did */ private far = 1e9; private times = 0;
  private sayT = 0;
  /** 0 = gone, 1 = here */
  private vis = 0;
  private leaving = 0;
  /** set by the game while the child is indoors */
  hidden = false;
  /** a story is about Boo himself: the helper does not come */ away = false;
  /** Boo can be turned off (B); the next time the game is opened he is back */
  on = true;
  /** the younger child keeps him: he leads until he is turned off in the backpack */ stay: () => boolean = () => false;
  toggle() { this.on = !this.on; if (!this.on) this.dismiss(); else { this.wait = 4; this.gone = ''; this.quiet = 0; } return this.on; }
  /** another child, or something new to tell: he comes soon */ soon(secs = 8) { this.wait = Math.min(this.wait, secs); this.last = ''; }
  /** words for the hands: the keys, or the buttons of the pad in use */ words: (s: string, aloud: boolean) => string = (s) => s;
  /** a line at the bottom, for when he can not float beside the child */ line: (s: string) => void = () => {};

  constructor(scene: THREE.Scene, private sp: Sparkles | null) {
    this.body = new THREE.Group(); this.g.add(this.body);
    const m = new THREE.MeshPhysicalMaterial({ color: 0xb4aecb /* not white: in the sun his face was lost in the glare */, roughness: 0.35, transparent: true, opacity: 0.88, emissive: 0xb9a6ff, emissiveIntensity: 0.35, sheen: 0.3 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), m); head.position.y = 0.25; this.body.add(head);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 24, 3, true), m); skirt.position.y = -0.02; this.body.add(skirt);
    // the wavy hem
    const hem = skirt.geometry.attributes.position;
    for (let i = 0; i < hem.count; i++) { const y = hem.getY(i); if (y < -0.2) { const a = Math.atan2(hem.getZ(i), hem.getX(i)); hem.setY(i, y - 0.08 * (1 + Math.sin(a * 6))); } }
    // a dark line round him while he leads: in the snow a pale ghost can not be seen
    { const o = new THREE.MeshBasicMaterial({ color: 0x5a45c8, side: THREE.BackSide }); for (const [q, k] of [[head, 1.09], [skirt, 1.09]] as const) { const l = new THREE.Mesh(q.geometry, o); l.position.copy(q.position); l.scale.set(k, k, k); l.userData.noCollide = true; this.body.add(l); this.lines.push(l); } }
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x23305a });
    for (const x of [-0.14, 0.14]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), eyeM); e.scale.set(1, 1.4, 0.6); e.position.set(x, 0.32, 0.38); this.body.add(e); }
    const blushM = new THREE.MeshBasicMaterial({ color: 0xff9ec4, transparent: true, opacity: 0.7 });
    for (const x of [-0.26, 0.26]) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), blushM); b.position.set(x, 0.2, 0.39); b.rotation.y = x * 0.9; this.body.add(b); }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI), eyeM); mouth.rotation.z = Math.PI; mouth.position.set(0, 0.17, 0.41); this.body.add(mouth);
    for (const sd of [-1, 1]) { const arm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m); arm.scale.set(1.4, 0.7, 0.7); arm.position.set(sd * 0.47, 0.05, 0.05); this.body.add(arm); this.arms.push(arm); }
    this.g.add(this.bub.s); this.bub.s.position.y = 1.6;
    scene.add(this.g);
    this.flag = new THREE.Mesh(flag(), decoMat()); this.flag.position.set(0.56, 0.06, 0.1); this.flag.userData.noCollide = true; this.body.add(this.flag);
  }
  private arms: THREE.Mesh[] = []; private lines: THREE.Mesh[] = []; private flag: THREE.Mesh;
  /** Is Boo here, saying something? */
  get active() { return !!this.idea || this.sayT > 0 && this.vis > 0; }
  /** he is ahead, showing the way */ get leads() { return !!this.key && this.vis > 0; }
  /** The child said no thanks (Esc): bye right away, and for two minutes he only comes when he is called. */
  dismiss() { if (!this.idea && !this.key) return; this.gone = this.key; this.goneT = 1e9; this.quiet = 120; this.wait = Math.max(this.wait, 120); this.key = ''; this.endT = 0; this.drop = true; this.done('Okay! Bye!', 0.8); }
  /** only the card goes away, he stays and leads on (his own idea is over then) */
  hush() { if (!this.idea && this.sayT <= 0) return; if (this.key.endsWith(BOO_GOAL)) { this.key = ''; this.drop = true; } this.done('Okay!', 0.8); }
  /** a place was picked: he is there again, also when he was turned off or sent away */ back() { this.on = true; this.gone = ''; this.quiet = 0; }
  /** what to do at the lift, the plane, the door on the way: said now, and again while the child stands there */ private task = ''; private taskT = 0; private taskN = 0;
  tell(text: string) { this.task = text; this.taskN = 0; this.speakTask(); }
  private speakTask() { this.taskT = 8 * 2 ** this.taskN++; if (this.on) say(this.words(this.task, true), this.away ? {} : VOICE); }
  /** the mission button: he shows the way at once */ call() { this.quiet = 0; this.gone = ''; this.soon(1.5); }
  /** gone without a word */ vanish() { this.idea = null; this.key = ''; this.endT = this.leaving = this.sayT = 0; this.bub.s.visible = false; }
  /** since mission 10 he wears his medal: first class helper ghost */ private badge: THREE.Mesh | null = null;
  honour(on: boolean) { if (on && !this.badge) { this.badge = new THREE.Mesh(medal().geo(), decoMat()); this.badge.scale.setScalar(0.34); this.badge.position.set(0.17, 0.0, 0.5); this.badge.rotation.x = -0.1; this.body.add(this.badge); } if (this.badge) this.badge.visible = on; }
  moveTo(parent: THREE.Object3D) { parent.add(this.g); this.vis = 0; }

  /** Talk now. With a place to go to the card stays short: he flies there himself. */
  suggest(idea: Idea) {
    const lead = !!idea.at; this.idea = idea; this.ideaT = 0; this.last = idea.text; this.gone = ''; this.quiet = 0;
    this.bub.draw(this.words(lead ? `${idea.text} Follow me!` : `${idea.text} ${idea.how}`.trim(), false), this.words('Esc: no thanks', false)); this.bub.s.visible = true;
    say(this.words(`${idea.text} ${idea.how}`.trim().replace(/[Ff]ollow the arrows?/g, 'follow me'), true), VOICE);
    this.sayT = 9; this.leaving = 0;
    this.poof();
  }
  private poof() { if (this.vis > 0.05 || this.idea) this.sp?.burst(this.pos.clone(), 14, [0xb9a6ff, 0xffffff, 0xffe14d], 1.2, 0.09, 0.4); }

  // ---------- showing the way ----------
  /** where he leads to now ('' = nowhere), where to he does not lead for a while, and how long */ private key = ''; private gone = ''; private goneT = 0; private quiet = 0;
  /** the end of the way, and how long he still waits there */ private end = new THREE.Vector3(); private endT = 0;
  /** how far ahead he is, how fast the child goes, for how long they stand, or do not come nearer */ private reach = 6; private v = 0; private still = 0; private lost = 0; private mark = -1; private lookT = 0; private bored = 0;
  private spot = new THREE.Vector3(); private want = new THREE.Vector3(); private was = new THREE.Vector3(); private dir = new THREE.Vector3(); private n = 0; private seen = true; private aside = false; private turn = 0; private drop = false; private called = 0; private told = '';

  /** The spot where he should be to show the way, or null. */
  private lead(dt: number, a: Around): boolean {
    const g = a.guide, d = g.dest, key = d ? `${g.why} ${d.name}` : '', picked = g.why === 'pick';
    this.goneT -= dt; this.quiet -= dt; if (this.gone && this.goneT <= 0) this.gone = '';
    if (!this.on || this.away || !a.show || a.by === 'ride' || a.by === 'in') { this.endT = 0; if (!d || !this.on || this.away) this.key = ''; return false; }
    if (key !== this.key && !(key && (key === this.gone || this.quiet > 0 && !picked && !this.idea))) {
      // the way is over: he waits right there. Or it goes on somewhere else
      if (!key && this.key && Math.hypot(this.end.x - a.kid.x, this.end.z - a.kid.z) < 20 * a.size) this.endT = 7;
      if (key && !this.key) this.reach = 4; this.key = key; this.mark = -1; this.lost = this.lookT = this.still = this.bored = this.called = 0; this.seen = true;
      if (key) { this.endT = 0; if (picked && key !== this.told && !this.idea && voiceLoud() < 1) say(COME[(Math.random() * COME.length) | 0], VOICE); this.told = key; }
    }
    if (!this.key || this.key !== key) return false;
    const foot = a.by === 'foot', air = a.by === 'air', far = foot ? Math.min(13, 6.5 + this.v * 0.5) * a.size + a.saddle * 2 : air ? Math.min(48, 24 + this.v * 0.4) : Math.min(40, 13 + this.v * 0.6);
    this.reach += Math.max((foot ? -16 : -30) * dt, Math.min((foot ? 10 : 24) * dt, (this.seen ? far : (foot ? 1.6 : 8) * a.size) - this.reach));
    const left = g.front(this.reach, a.kid, a.by, this.spot); this.near = left === -2; if (this.near) return true; if (left < 0) return false; this.end.copy(g.end);
    const w = this.want.copy(this.spot), over = left < this.reach + 1; w.y += foot ? (over ? 2.9 : 1.75) * a.size : air ? 1.5 : 3.6; if (foot) w.y = Math.max(w.y, a.kid.y + 0.9 * a.size) + a.saddle;
    // round a corner he comes nearer, until the child sees him and can walk straight to him (looked at now and then)
    if (!air && this.n++ % 3 === 0) { const high = 0.8 * a.size, c = this.eye.copy(a.kid); c.y += foot ? 0.3 * a.size : 1.2; this.seen = this.open(a, a.camera.position, w, 1.5) && this.open(a, c, this.to.set(this.spot.x, this.spot.y + (foot ? high : 1.4), this.spot.z), 0.6); }
    // behind the camera nobody sees him: he waits at the side of the picture where one has to turn
    this.inView(a, w); this.lower(a, w, this.spot.y);
    // does anybody follow? He looks every ten seconds whether it is any nearer
    if (this.mark < 0 || left > this.mark + 60) this.mark = left; this.lookT += dt; if (this.lookT > 10) { this.lookT = 0; if (left < this.mark - 4) this.bored = 0; else this.bored += 10; this.mark = left; }
    this.still = this.v < 0.8 ? this.still + dt : 0; if (this.still === 0) this.called = 0;
    if (foot && a.free && !this.idea && this.called < 2 && this.still > [8, 24][this.called] && left > 6 && voiceLoud() < 1) { this.called++; say(WAIT[(Math.random() * WAIT.length) | 0], VOICE); }
    if (this.bored >= 40 && !this.idea && !this.stay()) { this.gone = this.key; this.goneT = 90; this.key = ''; this.drop = true; this.done('Bye bye!'); return false; }
    return true;
  }
  private f = new THREE.Vector3(); private eye = new THREE.Vector3(); private to = new THREE.Vector3();
  private open(a: Around, from: THREE.Vector3, to: THREE.Vector3, near: number) { const v = this.dir.copy(to).sub(from), l = v.length(); if (l < 0.5) return true; const h = a.clear(from, v.divideScalar(l), l); return h === null || h > l - near; }
  private side = 0; private near = false;
  private inView(a: Around, w: THREE.Vector3) {
    const c = a.camera, f = c.getWorldDirection(this.f), l = Math.hypot(f.x, f.z); this.aside = false; if (l < 0.15) return; const fx = f.x / l, fz = f.z / l, x = w.x - c.position.x, z = w.z - c.position.z;
    const ang = Math.atan2(x * fz - z * fx, x * fx + z * fz), lim = Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) * 0.62; const kx = w.x - a.kid.x, kz = w.z - a.kid.z, turn = Math.atan2(kx * fz - kz * fx, kx * fx + kz * fz); if (Math.abs(ang) <= lim && Math.abs(turn) < 1.5) { this.side = 0; return; } this.aside = true;
    // straight behind, left and right are the same: he stays on the side he took, so the child goes round once and not to and fro
    if (!this.side || Math.abs(turn) < 1.2) this.side = Math.sign(turn) || 1;
    const k = Math.hypot(a.kid.x - c.position.x, a.kid.z - c.position.z), t = this.side * lim, r = Math.max(k * 0.6, 2.6, Math.min(k + 5 * a.size, x * fx + z * fz)) / Math.cos(t), // the way back: he comes nearer to the camera, and the child turns round
      s = Math.sin(t), o = Math.cos(t);
    w.x = c.position.x + (fx * o + fz * s) * r; w.z = c.position.z + (fz * o - fx * s) * r; w.y = Math.max(w.y, a.kid.y + (k < 4 ? 0.9 : 1.6) * a.size);
    // with the camera close behind the child (a steep hill) he would be right on top of them: a few steps to that side
    if (Math.hypot(w.x - a.kid.x, w.z - a.kid.z) < 2.6 * a.size) { const u = 2.5 * a.size * this.side, b = 0.6 * a.size; w.x = a.kid.x + fz * u - fx * b; w.z = a.kid.z - fx * u - fz * b; }
  }

  /** uphill he would be over the top of the picture, so he flies lower */
  private lower(a: Around, w: THREE.Vector3, ground: number) {
    const c = a.camera, f = c.getWorldDirection(this.f), x = w.x - c.position.x, y = w.y - c.position.y, z = w.z - c.position.z, l = Math.hypot(f.x, f.z); if (l < 0.5) return;
    // (over a plane and over the head of a rider he has to be higher, or they hide him)
    const flat = (x * f.x + z * f.z) / l, pitch = Math.atan2(f.y, l), T = Math.tan(c.fov * Math.PI / 360), top = Math.tan(pitch + Math.atan((a.saddle ? 0.78 : 0.6) * T)), low = Math.tan(pitch + Math.atan((a.saddle ? 0.72 : a.by === 'air' ? 0.5 : -0.4) * T)); if (flat < 0.6) return;
    if (y > flat * top) { const m = c.position.y + flat * top, floor = ground + 0.7 * a.size; if (m < floor && !this.aside) this.seen = false; w.y = Math.max(floor, m); } else if (y < flat * low) w.y = c.position.y + flat * low;
  }

  /** Each frame. */
  update(dt: number, a: Around) {
    this.t += dt; const kid = a.kid, moved = Math.hypot(kid.x - this.was.x, kid.z - this.was.z), jump = moved > 30, dx = kid.x - this.was.x, dy = kid.y - this.was.y, dz = kid.z - this.was.z; this.was.copy(kid);
    if (dt > 0 && !jump) this.v += (moved / dt - this.v) * Math.min(1, dt * 4);
    // by the child's shoulder: here he pops up and talks
    const size = a.size, home = this.dir.set(kid.x + (Math.cos(a.facing) * 1.1 - Math.sin(a.facing) * 0.4) * size, kid.y + (a.by === 'foot' ? 2.1 : 3.4) * size, kid.z - (Math.sin(a.facing) * 1.1 + Math.cos(a.facing) * 0.4) * size), hx = home.x, hy = home.y, hz = home.z;
    if (this.task) { const l = a.guide.leg; if (!l || Math.hypot(l.p.x - kid.x, l.p.z - kid.z) > 22 || a.by === 'ride') this.task = ''; else if (this.v < 0.8 && a.show && this.taskN < 4 && (this.taskT -= dt) <= 0 && voiceLoud() < 1) this.speakTask(); }
    const leading = this.lead(dt, a); if (this.drop) { this.drop = false; if (a.guide.dest?.name === BOO_GOAL) a.guide.clear('hint'); }
    let out = leading;
    if (this.idea) {
      this.ideaT += dt; out = leading && this.ideaT > 3; const at = this.idea.at?.(); if (at && !a.guide.dest) a.guide.go({ name: BOO_GOAL, icon: BOO_GOAL, p: at, r: 4 }, 'hint');
      if (!a.free) { this.idea = null; this.sayT = 0; } else if (this.ideaT > 9) { if (leading) this.idea = null; else this.done('Bye bye!'); }
    } else if (a.free && this.on && !this.away && !(leading && !this.key.startsWith('mission'))) {
      if ((this.wait -= dt) <= 0) {
        const list = a.ideas().filter((i) => i.again || i.text !== this.last), i = list[(Math.random() * list.length) | 0];
        this.wait = this.later(i);
        if (i && !this.going(i, kid)) this.suggest(i);
      }
    } else if (a.riding && this.on && !this.away && !(leading && !this.key.startsWith('mission')) && (this.wait -= dt) <= 0) {
      const i = a.ideas().find((q) => q.again); this.wait = this.later(i);
      if (i && !this.going(i, kid)) { this.last = i.text; this.gone = ''; this.quiet = 0; this.line(i.text); say(this.words(i.text, true), VOICE); }
    }
    if (this.sayT > 0) this.sayT -= dt; if (this.leaving > 0) { this.leaving -= dt; if (this.leaving <= 0) this.poof(); }
    // at the end of the way he waits over the place until the child is there
    const w = this.want; let joy = 0;
    if (!leading && this.endT > 0) { this.endT -= dt; w.copy(this.end); w.y += 2.6 * size; out = true; if (Math.hypot(this.end.x - kid.x, this.end.z - kid.z) < 3.4 * size) { this.endT = Math.min(this.endT, 1.3); joy = 1; } if (this.endT <= 0) this.poof(); }
    const here = !this.hidden && a.show && (!!this.idea || leading || this.endT > 0 || this.leaving > 0);
    if (!out || leading && this.near) w.set(hx, hy, hz); // (the way is not known yet: he waits beside the child)
    if (this.leaving > 0 && !this.idea && !leading) w.copy(this.pos);
    if (this.vis <= 0 && here || jump) this.pos.set(hx, hy, hz);
    this.vis = Math.max(0, Math.min(1, this.vis + (here ? dt * 3 : -dt * 2.5))); if (!a.show || this.hidden) this.vis = 0;
    this.g.visible = this.vis > 0.01; this.bub.s.visible = this.g.visible && here && (this.sayT > 0 || this.leaving > 0) && a.free; if (!this.g.visible) return;
    // he flies: in a vehicle he goes along with it, on foot the child has to come
    if (!jump && a.by !== 'foot') { this.pos.x += dx * 0.94; this.pos.y += dy * 0.94; this.pos.z += dz * 0.94; }
    const p = this.pos, d = p.distanceTo(w), sp = Math.min(d * 3.2, Math.max(7, this.v * 1.5 + 6) * size, d / (dt || 1)), k = d > 0.001 ? sp * dt / d : 0, ex = w.x - p.x, ez = w.z - p.z; p.x += ex * k; p.y += (w.y - p.y) * k; p.z += ez * k;
    // (on the way there he is nearer than his spot: not over the edge of the picture either)
    if (leading && !this.aside && !this.near) this.lower(a, p, Math.min(this.spot.y, kid.y));
    const cam = a.camera.position, big = Math.max(size > 1 ? size * 0.6 : 1, Math.min(a.by === 'foot' ? 5 * size : a.by === 'air' ? 10 : 3.4, p.distanceTo(cam) / (a.by === 'air' ? 10 : 11))), waits = out && sp < 2.2;
    this.g.position.set(p.x, p.y + Math.sin(this.t * 2.2) * 0.12 * big, p.z); this.g.scale.setScalar(big); this.bub.s.scale.set(0.42 / big, 0.1575 / big, 1); this.body.scale.setScalar(0.2 + this.vis * 0.8);
    // forward while he flies, back to the child while he waits, or where one has to turn to
    const face = out && !waits && !this.aside ? Math.atan2(ex, ez) : out && this.aside && Math.sin(this.t * 1.3) > -0.2 ? Math.atan2(this.spot.x - p.x, this.spot.z - p.z) : Math.atan2(cam.x - p.x, cam.z - p.z);
    this.turn = joy ? this.turn + dt * 9 : turnTo(this.turn, face, Math.min(1, dt * 7)); this.body.rotation.set(out && !waits ? Math.min(0.4, sp * 0.03) : 0, this.turn, Math.sin(this.t * 1.7) * 0.1);
    // the flag waves, and he waves with it
    this.flag.visible = out; for (const l of this.lines) l.visible = out; const wave = waits ? Math.sin(this.t * 7) * 0.5 : Math.sin(this.t * 3) * 0.12; this.flag.rotation.z = -0.15 + wave; this.arms[1].position.y = 0.05 + (waits ? 0.12 + Math.sin(this.t * 7) * 0.08 : 0); this.arms[0].position.y = 0.05 + (waits ? Math.max(0, Math.sin(this.t * 5)) * 0.2 : 0);
    if (out && sp > 1.5 && Math.random() < dt * 14) this.sp?.burst(this.g.position.clone(), 1, [0xb9a6ff, 0xffffff, 0xffe14d], 0.3, 0.06 * big, -0.4);
  }
  /** the same thing again comes later every time */
  private later(i?: Idea) { this.times = i && i.text === this.last ? Math.min(3, this.times + 1) : 1; return (60 + Math.random() * 40) * this.times; }
  /** he said it before, and the child is there or on the way: no need to say it again */
  private going(i: Idea, kid: THREE.Vector3) {
    const at = i.at?.(), d = at ? Math.hypot(at.x - kid.x, at.z - kid.z) : 1e9, was = this.far; this.far = d;
    return i.text === this.last && !!at && (d < 25 || d < was - 25);
  }
  private done(bye: string, t = 1.8) {
    this.idea = null; this.sayT = 0; this.leaving = t; this.bub.draw(bye); say(bye, VOICE);
  }
}
