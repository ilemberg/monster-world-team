// One home: a round house the child walks into without a door (the outside disappears, see beach/house.ts), six
// spots for things, and the paint pots where its owner, and nobody else, changes it. What it looks like is a card
// that every browser has; what somebody does with a thing is told when it happens.
import * as THREE from 'three';
import { House, V, PI, TAU, INK, WHITE, pick, say, type Hold } from '../beach/house';
import type { Stage } from '../beach/houses';
import { sfx } from '../../audio/sfx';
import { shine } from '../park/ride';
import { thin } from '../../engine/thin';
import { Kit } from '../kit';
import { BRIGHT } from '../stores/playthings';
import { FIRST, HOMES, LAND, PAINTS, ROOM, SPOTS, SPOT_R, type Card, type HomeId } from './plan';
import { LOOKS, THINGS, thing, type Shape, type Thing } from './things';

/** somebody else who plays */
export interface Other { name: string; pos: THREE.Vector3; kid: any }
export interface HomeTools {
  S: Stage; shapes: Map<string, Shape>; walls: THREE.Texture[]; solidM: THREE.Material; litM: THREE.Material;
  now(): number; others(): Other[]; tell(home: HomeId, spot: number, a: number): void; put(home: HomeId, c: Card): void;
  take(key: string): boolean; leave(key: string): void;
}
interface Spot { x: number; z: number; ry: number; g: THREE.Group; still: THREE.Mesh; move: THREE.Mesh; lit: THREE.Mesh; ring: THREE.Mesh; body: any; what: Thing | null; /** seconds since somebody used it */ t: number; amp: number }
const HUES = { wall: 0xffffff, trim: WHITE, inner: WHITE, panel: WHITE, floor: 0xd9b080, floor2: 0xcfa472, deck: 0xc99a68 };

export abstract class Home extends House {
  /** how high it flies right now */ lift = 0; readonly spots: Spot[] = []; card: Card; /** the thing its owner carries to a spot */ holding: Thing | null = null;
  protected readonly paint: THREE.MeshStandardMaterial; private readonly wallM: THREE.MeshStandardMaterial; private readonly floorM: THREE.MeshStandardMaterial; private hold: { h: Hold; spot: Spot } | null = null; private guests = new Map<string, number>(); private box: THREE.Mesh; private wasIn = false; private busy = false;
  constructor(readonly owner: HomeId, readonly H0: HomeTools) {
    const p = HOMES[owner], S = H0.S; super(S.RAPIER, S.world, S.T, 'home-' + owner, p.name, p.x, ROOM.up, ROOM.r * 2, ROOM.r * 2, ROOM.h, HUES, S.riders, p.z); this.card = FIRST[owner];
    this.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }); shine({ material: this.paint } as never, 0.34);
    // the round wall, seen from inside only; the floor
    const { r, h, door } = ROOM, gap = door / r, wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true, gap, TAU - gap * 2), (this.wallM = new THREE.MeshStandardMaterial({ map: H0.walls[0], side: THREE.BackSide, roughness: 0.85 }))); shine(wall, 0.4); wall.position.y = h / 2; wall.receiveShadow = true; this.inn.add(wall);
    this.base.cyl(r + 0.2, r + 0.2, 0.3, 0x8a6a4a, 0, -0.16, 0, {}, 40); const floor = new THREE.Mesh(new THREE.CircleGeometry(r + 0.05, 48).rotateX(-PI / 2), (this.floorM = new THREE.MeshStandardMaterial({ roughness: 0.8 }))); shine(floor, 0.34); floor.position.y = 0.005; floor.receiveShadow = true; this.inn.add(floor);
    thin.delete(this.round(0, -0.35, 0, r + 0.15, 0.35).handle); this.solid(0, -0.35, r - 0.4, door + 0.6, 0.35, 0.9, 0, false);
    const n = 18, a0 = gap + 0.02, st = (TAU - a0 * 2) / n; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * st; this.hard(this.solid(Math.sin(a) * (r + 0.1), h / 2, Math.cos(a) * (r + 0.1), (r * st) / 2 + 0.05, h / 2, 0.16, a, false)); }
    this.solid(0, h + 0.2, 0, r * 0.72, 0.2, r * 0.72); this.solid(0, h + 0.2, 0, r * 0.72, 0.2, r * 0.72, PI / 4); this.solid(0, (h + 3.1) / 2, r, door + 0.2, (h - 3.1) / 2, 0.16);
    // six spots
    const ringG = new THREE.TorusGeometry(1.35, 0.07, 6, 36).rotateX(PI / 2), n3 = ringG.attributes.position.count, col = new Float32Array(n3 * 3); for (let i = 0; i < n3; i++) col.set([1, 0.78, 0.1], i * 3); ringG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    SPOTS.forEach((a, i) => {
      const x = Math.sin(a) * SPOT_R, z = Math.cos(a) * SPOT_R, ry = Math.atan2(-x, -z), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.inn.add(g);
      const mesh = (m: THREE.Material) => { const o = new THREE.Mesh(ringG, m); o.castShadow = o.receiveShadow = m === H0.solidM; o.visible = false; g.add(o); return o; }, still = mesh(H0.solidM), move = mesh(H0.solidM), lit = mesh(H0.litM), ring = mesh(H0.litM); ring.position.y = 0.06;
      const s: Spot = { x, z, ry, g, still, move, lit, ring, body: this.solid(x, 0.1, z, 0.5, 0.1, 0.5, ry), what: null, t: 99, amp: 0 }; s.body.setEnabled(false); this.spots.push(s);
      const inx = x * (1 - 1.75 / SPOT_R), inz = z * (1 - 1.75 / SPOT_R); this.use(inx, 2.5, inz, 1.75, () => (S.hold || this.busy || this.lift ? '' : this.holding ? `Put the ${this.holding.name.toLowerCase()} here` : s.what && !(s.what.id === 'disco' && s.t < 6) ? s.what.verb : ''), () => (this.holding ? this.place(i) : this.play(i)));
    });
    // the paint pots, right of the door
    const px = Math.sin(0.62) * 5.7, pz = Math.cos(0.62) * 5.7, k = this.k; k.cyl(0.75, 0.85, 0.8, 0xc99a68, px, 0.4, pz, {}, 20).cyl(0.85, 0.85, 0.1, WHITE, px, 0.83, pz, {}, 20); for (let i = 0; i < 4; i++) { const b = i * 1.57 + 0.4, x = px + Math.cos(b) * 0.42, z = pz + Math.sin(b) * 0.42; k.cyl(0.2, 0.18, 0.34, 0xc8ccd8, x, 1.05, z, {}, 14).cyl(0.17, 0.17, 0.03, BRIGHT[i], x, 1.22, z, {}, 14); } k.cyl(0.035, 0.035, 0.7, 0x8a5a33, px + 0.3, 1.5, pz + 0.2, { rz: -0.4 }, 6).box(0.2, 0.22, 0.07, BRIGHT[0], px + 0.45, 1.88, pz + 0.2, { rz: -0.4 }); this.round(px, 0.5, pz, 0.8, 0.5);
    this.use(px * 0.76, 2.6, pz * 0.76, 1.7, () => (!this.mine || S.hold || this.busy || this.lift ? '' : this.holding ? 'Put it away' : 'Change your home'), () => { if (this.holding) this.holding = null; else void this.change(); }, 'paint pots');
    // the doorbell, outside
    const bx = -(door + 1.2), bz = r + 2.4; this.base.cyl(0.07, 0.09, 1.9, 0x8a5a33, bx, 0.6, bz, {}, 8).add(new THREE.SphereGeometry(0.3, 16, 8, 0, TAU, 0, PI / 2), 0xffc93a, bx, 1.6, bz).cyl(0.34, 0.34, 0.06, 0xffc93a, bx, 1.6, bz, {}, 16).ball(0.09, INK, bx, 1.52, bz); this.use(bx, 2.3, bz, 1.5, () => (S.hold || this.lift ? '' : 'Ring the bell'), () => { this.ring(''); H0.tell(owner, -2, 0); }, 'doorbell');
    // what its owner carries to a spot
    this.box = new THREE.Mesh(new Kit().box(0.8, 0.7, 0.8, 0xd9a860, 0, 0, 0).box(0.84, 0.72, 0.16, 0xff7ab8, 0, 0, 0).box(0.16, 0.72, 0.84, 0xff7ab8, 0, 0, 0).geo(), H0.solidM); this.box.visible = false; this.inn.add(this.box);
  }
  private firm!: number[];
  /** a wall nobody slips through (what is `thin` when the game starts gives way, like a tree), and that still does not pull the camera in: it becomes thin a moment later */
  protected hard(c: { handle: number }) { thin.delete(c.handle); (this.firm ??= []).push(c.handle); return c; }
  override get floorY() { return LAND + this.up + (this.lift ?? 0); }
  /** the child who plays here owns it */ get mine() { return this.T.learner()?.p.name === this.owner; }
  override within(p: { x: number; y: number; z: number }, pad = 0) { return Math.hypot(p.x - this.x, p.z - this.z) < ROOM.r + pad && p.y > this.floorY - 0.6 && p.y < this.floorY + ROOM.h; }

  // ================= what it looks like =================
  /** a card came in (or was made here): only what really exists is taken over */
  apply(c: Card) {
    const seen = new Set<string>(), s = SPOTS.map((_, i) => { const id = thing(c?.s?.[i])?.id ?? null; if (!id || seen.has(id)) return null; seen.add(id); return id; }), ok = (n: unknown, m: number) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) < m ? (n as number) : 0);
    this.card = { p: ok(c?.p, PAINTS.length), r: ok(c?.r, LOOKS.length), s }; this.paint.color.set(PAINTS[this.card.p][2]); this.wallM.map = this.H0.walls[this.card.r]; this.floorM.color.set(LOOKS[this.card.r].floor);
    this.spots.forEach((q, i) => {
      const t = thing(s[i]); if (t === q.what) return; if (this.hold?.spot === q) { const h = this.hold.h; if (this.H0.S.hold === h) { this.H0.S.hold = null; h.off(); } } q.what = t; q.t = 99; q.amp = 0; const g = t && this.H0.shapes.get(t.id)!;
      for (const k of ['still', 'move', 'lit'] as const) { const o = q[k]; o.visible = !!g?.[k]; if (g?.[k]) o.geometry = g[k]!; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); } if (t?.pivot) q.move.position.set(...t.pivot);
      q.body.setEnabled(!!t && t.solid[1] > 0.05); if (t) { const [hx, hy, hz, back = 0] = t.solid; q.body.setHalfExtents({ x: hx, y: hy, z: hz }); q.body.setTranslationWrtParent({ x: q.x + Math.sin(q.ry) * back, y: hy, z: q.z + Math.cos(q.ry) * back }); }
    });
  }
  private save(c: Partial<Card>) { if (this.mine) this.H0.put(this.owner, { ...this.card, ...c }); }
  private has(t: Thing) { return !t.price || !!this.T.learner()?.p.found?.includes(`home:${t.id}`); }
  /** the paint pots: pick a thing, a colour or a look */
  private async change() {
    const { T } = this, L = T.learner(); if (!L || !this.mine || this.busy) return; this.busy = true;
    try {
      const it = await T.ui.bag([
        { icon: '🛋️', name: 'Things', items: THINGS.map((t) => ({ text: `${t.icon} ${t.name}${this.has(t) ? '' : ` 🪙 ${t.price}`}`, good: this.has(t), go: () => this.want(t) })) },
        { icon: '🎨', name: 'Outside', items: PAINTS.map(([icon, name], i) => ({ text: `${icon} ${name}`, good: i === this.card.p, go: async () => { this.save({ p: i }); this.done(`${name}! Go outside and look!`); } })) },
        { icon: '🖼️', name: 'Walls', items: LOOKS.map((l, i) => ({ text: `${l.icon} ${l.name}`, good: i === this.card.r, go: async () => { this.save({ r: i }); this.done(`${l.name} walls! So pretty!`); } })) },
      ], 'What do you want to change?', 'KeyE', T.pad()); if (it && this.mine) await it.go();
    } finally { this.busy = false; }
  }
  private done(text: string) { const p = this.T.player.position; this.T.sp.burst(V(p.x, p.y + 2, p.z), 50, BRIGHT, 5, 0.14, -3); sfx('shimmer'); this.T.ui.toast(`🎨 ${text}`, 3); say(text); }
  /** a new thing costs coins, and one right answer builds it */
  private async want(t: Thing) {
    const { T } = this, L = T.learner()!; if (!this.has(t)) {
      if (L.p.coins < t.price) { const s = `You need ${t.price - L.p.coins} more coins for the ${t.name.toLowerCase()}.`; T.ui.toast(`🪙 ${s}`, 4); say(s); return; }
      const ok = await T.ask(`Build the ${t.name.toLowerCase()}`, t.icon, 'One right answer builds it!'); if (T.learner() !== L || ok == null) return; if (!ok) { T.ui.toast('🔨 Almost! Try to build it again.', 3.5); say('Almost! Try to build it again.'); return; }
      T.pay(-t.price); (L.p.found ??= []).push(`home:${t.id}`); L.save(); sfx('win');
    }
    this.holding = t; const s = `Take the ${t.name.toLowerCase()} to a yellow ring.`; T.ui.toast(`${t.icon} ${s}`, 4.5); say(s);
  }
  private place(i: number) {
    const t = this.holding; this.holding = null; if (!t || !this.mine) return; const s = this.card.s.map((q) => (q === t.id ? null : q)); s[i] = t.id; this.save({ s }); const q = this.spots[i]; q.t = 99; this.T.sp.burst(this.w(q.x, 1.2, q.z), 60, BRIGHT, 5, 0.14, -4); sfx('hop'); say(pick(['Perfect!', 'That looks great!', 'I love my home!']), { pitch: 1.4, rate: 1.05 });
  }

  // ================= playing with the things =================
  private at(q: Spot, x: number, y: number, z: number) { const s = Math.sin(q.ry), c = Math.cos(q.ry); return this.w(q.x + x * c + z * s, y, q.z - x * s + z * c); }
  private keep(q: Spot, h: Hold) { this.hold = { h, spot: q }; this.H0.S.hold = h; this.T.player.setSolid(false); }
  /** back on the feet in front of it */
  private free(q: Spot) { const kid = this.T.player, p = this.at(q, 0, 0.05, 1.8); this.hold = null; kid.seat = null; kid.orient = null; kid.act = null; kid.setSolid(true); kid.teleport(p.x, p.y, p.z, q.ry); }
  /** the child here uses what stands on a spot */
  private play(i: number) {
    const q = this.spots[i], { T, H0 } = this, kid = T.player, id = q.what?.id; if (!id) return;
    if (id === 'bed') {
      const p = this.at(q, 0, 1.32, 0.15), o = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2 + 0.2, q.ry, 0, 'YXZ')); let t = 0; say(pick(['Ahh. So cozy.', 'Good night, sleep tight!', 'I am a sleepy monster.']), { pitch: 1.4, rate: 0.9 });
      this.keep(q, { verb: 'Get up', lift: 1.4, step: (dt) => { t += dt; kid.seat = { x: p.x, y: p.y, z: p.z, facing: q.ry }; kid.orient = o; kid.act = { emo: t > 2.5 ? 'sleep' : 'happy' }; return true; }, off: () => this.free(q) }); return;
    }
    if (id === 'sofa') {
      const key = (n: number) => `seat:home-${this.owner}-${i}:${n}`, me = kid.position, side = this.at(q, 1, 0, 0).distanceTo(me) < this.at(q, -1, 0, 0).distanceTo(me) ? 1 : 0, n = [side, 1 - side].find((s) => H0.take(key(s))); if (n == null) { T.ui.toast('🛋️ The sofa is full!', 2); return; } const p = this.at(q, n ? 0.62 : -0.62, 0.98, -0.1);
      this.keep(q, { verb: 'Stand up', step: () => { kid.seat = { x: p.x, y: p.y, z: p.z, facing: q.ry }; kid.act = { emo: 'happy' }; return true; }, off: () => { H0.leave(key(n)); this.free(q); } }); return;
    }
    if (id === 'swing') { say(pick(['Wheee! Higher!', 'Swing, swing, swing!']), { pitch: 1.4 }); this.keep(q, { verb: 'Get off', step: () => { const a = this.swing(q), p = this.at(q, 0, 3.3 - Math.cos(a) * 2.5, Math.sin(a) * 2.5); kid.seat = { x: p.x, y: p.y + 0.14, z: p.z, facing: q.ry, legsOut: a > 0 }; kid.act = { emo: Math.abs(a) > 0.4 ? 'laugh' : 'happy' }; return true; }, off: () => this.free(q) }); return; }
    if (id === 'trampoline') { const p = this.at(q, 0, 1.5, 0); kid.teleport(p.x, p.y, p.z, q.ry); return; }
    this.show(i, true); H0.tell(this.owner, i, 1);
  }
  private swing(q: Spot) { return Math.sin((this.H0.now() / 1000) * 2.05) * q.amp; }
  private acting = 0;
  private act(o: NonNullable<HomeTools['S']['T']['player']['act']>, s: number) { this.T.player.act = o; this.acting = s; }
  /** somebody used the thing on this spot: everybody sees and hears it; `me` = it was the child here */
  show(i: number, me: boolean) {
    const q = this.spots[i], id = q?.what?.id, { sp } = this.T; if (!id) return; q.t = 0; const top = this.at(q, 0, 2, 0);
    if (id === 'plant') { sfx('toot', { at: top, vol: 0.7, rate: 1.4 }); sp.burst(top, 26, [0x8fe05a, 0xff7ab8, 0xffffff], 3, 0.12, -2); if (me) say(pick(['Hee hee hee! That tickles!', 'Stop it! No, do it again!']), { pitch: 1.7, rate: 1.1 }); }
    if (id === 'teddy') { sfx('blip', { at: top, vol: 0.7 }); sp.burst(top, 34, [0xff5c8a, 0xff9ac0, 0xffffff], 3, 0.16, 1); if (me) { this.act({ emo: 'love', cheer: 0.8 }, 1.6); say(pick(['So soft!', 'Teddy hug!', 'I love you, teddy!']), { pitch: 1.4 }); } }
    if (id === 'fish') { sfx('bubble', { at: top }); if (me) say(pick(['Glub glub! Yummy!', 'Blub! More, please!']), { pitch: 1.6 }); }
    if (id === 'bubbles') sfx('bubble', { at: top });
    if (id === 'drums' && me) this.act({ emo: 'laugh', cheer: 0.5 }, 2.6);
    if (id === 'cannon') { sfx('boom', { at: top, vol: 0.5, rate: 1.5 }); sp.rain(this.w(0, 5, 0), 110, 4); sp.burst(this.at(q, 0, 2.2, 1), 50, BRIGHT, 8, 0.15, -5); if (me) { this.T.cam.kick(0.06, 0.25); this.act({ emo: 'laugh', cheer: 1 }, 1.6); } }
    if (id === 'train') sfx('whistle', { at: top, rate: 0.8 });
    if (id === 'disco' && me) { this.dance = 6; say(pick(['Boogie time!', 'Look at my moves!']), { pitch: 1.35 }); }
  }
  private dance = 0;
  /** somebody rings: `who` is empty when it was the child here */
  ring(who: string) { sfx('ding', { at: this.w(-3, 1.6, ROOM.r + 2.4), near: who && this.mine ? 400 : 12 }); this.T.sp.burst(this.w(-(ROOM.door + 1.2), 1.9, ROOM.r + 2.4), 12, [0xffd23f, 0xffffff], 2, 0.1, -1); if (who && this.mine) { this.T.ui.toast(`🔔 ${who} is at your door!`, 4); say(`Ding dong! ${who} is at your door!`); } }

  override update(dt: number, t: number, p: THREE.Vector3, night: number) {
    if (this.firm?.length) { for (const c of this.firm) thin.add(c); this.firm = []; } this.g.position.y = this.floorY; super.update(dt, t, p, night); const near = this.inn.visible, { T } = this, kid = T.player, others = near || this.mine ? this.H0.others() : [];
    if (this.in !== this.wasIn) { this.wasIn = this.in; if (this.in && !this.lift) T.title(HOMES[this.owner].name); if (!this.in) this.holding = null; } if (this.holding && !this.mine) this.holding = null;
    if (this.acting > 0 && (this.acting -= dt) <= 0) kid.act = null; if (this.dance > 0) { this.dance -= dt; const b = Math.abs(Math.sin(t * 6.4)); if (this.dance <= 0 || Math.hypot(kid.vel.x, kid.vel.z) > 1.5 || this.H0.S.hold) { this.dance = 0; kid.act = null; } else kid.act = { cheer: 0.5 + b * 0.5, emo: 'laugh', hop: b * 0.24, spin: this.dance > 2 && this.dance < 3 ? (3 - this.dance) * TAU : 0 }; }
    // somebody comes to see the owner
    if (this.mine) for (const o of others) { const on = this.within(o.pos), l = this.guests.get(o.name) ?? -1e9; if (on) { if (t - l > 45) { T.ui.toast(`🏠 ${o.name} is in your house!`, 3.5); sfx('doorOpen', { vol: 0.6 }); } this.guests.set(o.name, t); } }
    if (!near) return;
    this.box.visible = !!this.holding; if (this.holding) { const f = kid.facing; this.box.position.set(this.me.x + Math.sin(f) * 0.75, this.me.y + 1.0, this.me.z + Math.cos(f) * 0.75); this.box.rotation.y = f; }
    for (const q of this.spots) {
      q.t += dt; q.ring.visible = !!this.holding; if (q.ring.visible) q.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); const id = q.what?.id; if (!id) continue; const m = q.move, k = Math.max(0, 1 - q.t);
      if (id === 'plant') m.rotation.set(Math.sin(t * 1.3) * 0.07 + Math.sin(q.t * 26) * k * 0.25, 0, Math.sin(t * 1.7) * 0.1 + Math.sin(q.t * 31) * k * 0.35);
      else if (id === 'teddy') m.scale.set(1 + Math.sin(q.t * 12) * k * 0.12, 1 - Math.sin(q.t * 12) * k * 0.14, 1);
      else if (id === 'fish') { m.rotation.y += dt * (q.t < 4 ? 3.2 : 0.7); if (q.t < 4 && Math.random() < dt * 8) T.sp.burst(this.at(q, Math.random() - 0.5, 2.4, -0.3), 1, [0xffc93a, 0xc98a4a], 0.4, 0.09, -2); }
      else if (id === 'bubbles') { m.rotation.z += dt * (q.t < 7 ? 5 : 0.4); if (q.t < 7 && Math.random() < dt * 14) T.sp.burst(this.at(q, (Math.random() - 0.5) * 0.7, 1.5, 0.8), 1, [0xbfeaff, 0xffffff, 0xffd6f0], 1.6, 0.24, 1.1); }
      else if (id === 'drums') { m.rotation.x = Math.sin(q.t * 24) * Math.max(0, 1 - q.t / 2.6) * 0.03; const b = Math.floor(q.t / 0.2), was = Math.floor((q.t - dt) / 0.2); if (q.t < 2.6 && b !== was) sfx(['thump', 'pop', 'blop', 'pop'][b % 4], { at: this.at(q, 0, 1, 0), rate: [0.8, 1.3, 1, 1.6][b % 4] }); }
      else if (id === 'cannon') m.rotation.x = -k * 0.3;
      else if (id === 'train') { m.rotation.y = ((this.H0.now() / 1000) * -0.8) % TAU; if (q.t < 2 && Math.random() < dt * 14) { const a = -m.rotation.y; T.sp.burst(this.at(q, Math.cos(a) * 1.22, 0.7, Math.sin(a) * 1.22), 1, [0xffffff, 0xdfe6f2], 0.5, 0.2, 1); } }
      else if (id === 'disco') { m.rotation.y = t * 0.8; q.lit.rotation.y = Math.floor(t * (q.t < 6 ? 2 : 0.5)) * (PI / 2); }
      else if (id === 'swing') { const c = this.at(q, 0, 1, 0), on = this.hold?.spot === q || others.some((o) => Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 1.9 && Math.abs(o.pos.y - this.floorY) < 2); q.amp += ((on ? 0.72 : 0.05) - q.amp) * Math.min(1, dt * 0.6); m.rotation.x = -this.swing(q); }
      else if (id === 'trampoline') { const c = this.at(q, 0, 0, 0), y = this.me.y; if (!this.H0.S.hold && y > 0.3 && y < 1 && kid.vel.y <= 0.3 && Math.hypot(p.x - c.x, p.z - c.z) < 1.35) { q.t = 0; kid.bounce(11); } m.position.y = 0.6 - Math.abs(Math.sin(q.t * 7)) * k * 0.3; }
    }
  }
  /** called for everybody who sits in the picture, after the others were put in it */ after() { /* the rocket does something here */ }
}
