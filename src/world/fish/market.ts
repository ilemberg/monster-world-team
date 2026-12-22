// The fish market: Pelly buys what is in the child's bucket. The fish hop onto the big scale one by
// one, the coins fly, and a quick question about the sale earns a tip. There is one stall at the end of
// the dock, across from Grandpa Gill, and one on the beach where the dock starts.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { Kit } from '../kit';
import { FISH, fishById, fishGeometry, fishPic, worth, type FishKind } from './kinds';
import { monsterVoice, say } from '../../audio/voice';
import type { R } from '../../engine/physics';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Player } from '../../actors/player';
import type { Sparkles } from '../../fx/sparkles';
import type { Usable } from '../interiors';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(l: T[]) => l[(Math.random() * l.length) | 0];
const CREAM = 0xfff3dc, WOOD = 0xb07a4a, SEA = 0x2f8fd8, ICE = 0xd8f1ff, GOLD = 0xffc928, INK = 0x15121f;
/** x, height, z, facing */
type Place = [number, number, number, number];
interface Stall { g: THREE.Group; m: any; p: THREE.Vector3; pan: THREE.Group; hand: THREE.Mesh; hi: number; talk: number; joy: number; u: Usable }
interface Hop { k: FishKind; len: number; n: number }
export interface MarketTools { RAPIER: R; world: InstanceType<R['World']>; ui: LearnUi; sp: Sparkles; player: Player; learner: () => Learner | null; onCoins: () => void }

export class FishMarket {
  readonly group = new THREE.Group(); readonly stalls: Stall[] = [];
  private t = 0; private hops: Hop[] = []; private hop = 0; private hopT = 0; private at: Stall | null = null; private fish: THREE.Mesh[] = []; private sum = 0; private paid = 0; private done: (() => void) | null = null; private weigh = 0; private weighV = 0;
  busy = false;

  constructor(scene: THREE.Object3D, private k: MarketTools, places: Place[]) {
    scene.add(this.group); this.group.name = 'fish market';
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    places.forEach(([x, y, z, ry], i) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.group.add(g);
      const k = new Kit();
      // the counter full of ice, with fish on it who are only resting
      k.box(3.6, 0.95, 0.9, WOOD, 0, 0.475, 0.7).box(3.8, 0.1, 1.1, CREAM, 0, 0.98, 0.7).box(2.2, 0.14, 0.86, ICE, -0.7, 1.06, 0.72);
      for (let q = 0; q < 22; q++) k.box(0.16, 0.12, 0.14, q % 3 ? ICE : 0xffffff, -1.7 + (q % 11) * 0.2, 1.13, 0.52 + (q > 10 ? 0.36 : 0) + (q % 2) * 0.07, { ry: q * 1.3, rx: q * 0.7 });
      for (let q = 0; q < 7; q++) k.box(0.27, 0.86, 0.02, q % 2 ? SEA : CREAM, -1.62 + q * 0.54, 0.47, 1.16);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(0.07, 0.07, 3.0, WOOD, sx * 1.75, 1.5, sz * 1.0);
      for (let q = 0; q < 9; q++) k.box(0.44, 0.08, 2.9, q % 2 ? CREAM : SEA, -1.76 + q * 0.44, 3.12, 0.05, { rx: 0.16 }).cyl(0.22, 0.22, 0.08, q % 2 ? CREAM : SEA, -1.76 + q * 0.44, 2.88, 1.47, { rx: PI / 2 });
      k.box(3.6, 2.0, 0.08, WOOD, 0, 1.0, -1.0); for (const yy of [1.35, 1.95]) k.box(3.3, 0.06, 0.4, CREAM, 0, yy, -0.8);
      for (let q = 0; q < 8; q++) k.cyl(0.13, 0.11, 0.26, [0xff8a3c, 0x58c46a, 0xff5ca8, 0xffc928][q % 4], -1.35 + (q % 4) * 0.42 + (q > 3 ? 0.9 : 0), q > 3 ? 2.11 : 1.51, -0.78, {}, 12);
      // the sign on the roof: a fish and a coin, no words
      k.ball(0.62, 0xff7a3c, -0.55, 4.0, 0.3, { sz: 0.42, sy: 0.72 }).add(new THREE.ConeGeometry(0.42, 0.7, 3).rotateZ(-PI / 2).scale(1, 1, 0.3), 0xff7a3c, 0.2, 4.0, 0.3).ball(0.14, 0xffffff, -0.88, 4.1, 0.54).ball(0.075, INK, -0.91, 4.1, 0.65).add(new THREE.TorusGeometry(0.12, 0.03, 6, 12, PI).rotateZ(PI), 0x7a1f3d, -1.0, 3.92, 0.52);
      k.cyl(0.46, 0.46, 0.14, GOLD, 1.05, 4.0, 0.3, { rx: PI / 2 }, 26).add(new THREE.TorusGeometry(0.38, 0.05, 6, 26), 0xffe88a, 1.05, 4.0, 0.38).ball(0.07, INK, 0.92, 4.06, 0.38, { sz: 0.4 }).ball(0.07, INK, 1.18, 4.06, 0.38, { sz: 0.4 }).add(new THREE.TorusGeometry(0.14, 0.03, 6, 12, PI).rotateZ(PI), INK, 1.05, 3.95, 0.39);
      for (const s of [-0.55, 1.05]) k.cyl(0.05, 0.05, 0.6, WOOD, s, 3.4, 0.2);
      // the scale: a foot, a big round face with numbers' marks, and a pan that sinks
      k.cyl(0.3, 0.38, 0.16, 0xe0304a, 1.2, 1.1, 0.7, {}, 20).cyl(0.09, 0.09, 1.0, 0xe0304a, 1.2, 1.6, 0.45, {}, 10).cyl(0.5, 0.5, 0.14, 0xe0304a, 1.2, 2.3, 0.45, { rx: PI / 2 }, 30).cyl(0.43, 0.43, 0.03, 0xffffff, 1.2, 2.3, 0.53, { rx: PI / 2 }, 30);
      for (let q = 0; q < 9; q++) { const a = -2.2 + q * 0.55; k.box(0.03, q % 2 ? 0.06 : 0.11, 0.02, q > 6 ? 0xe0304a : INK, 1.2 + Math.sin(a) * 0.35, 2.3 + Math.cos(a) * 0.35, 0.55, { rz: -a }); }
      k.mesh(g, { roughness: 0.6 });
      const ice = [['sock', -1.5, 0.3], ['gum', -1.05, -0.4], ['pancake', -0.5, 0.2], ['banana', 0, -0.3]] as const; for (const [id, fx, a] of ice) { const f = fishById(id); if (!f) continue; const m = new THREE.Mesh(fishGeometry(f), mat); m.position.set(fx, 1.24, 0.78); m.rotation.set(0, a, PI / 2 - 0.15); m.scale.setScalar(0.5); g.add(m); }
      const pan = new THREE.Group(); pan.position.set(1.2, 1.36, 0.78); g.add(pan); { const q = new Kit(); q.cyl(0.46, 0.3, 0.12, 0xc9d4e2, 0, 0, 0, {}, 24).cyl(0.42, 0.42, 0.02, 0xf2f6fb, 0, 0.065, 0, {}, 24).cyl(0.05, 0.05, 0.2, 0x8a97ab, 0, -0.12, 0); q.mesh(pan, { roughness: 0.25, metalness: 0.4 }); }
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.02).translate(0, 0.13, 0), new THREE.MeshStandardMaterial({ color: 0xe0304a, roughness: 0.4 })); hand.position.set(1.2, 2.3, 0.57); g.add(hand);
      const m = makeMonster(i ? { color: 0xffa7c4, belly: 0xfff0f4, shape: 'drop', eyes: 2, top: 'tuft', acc: 'apron', accColor: 0x2ec4b6, teeth: 'gap', size: 1 } : { color: 0xf4f0e6, belly: 0xffffff, shape: 'pear', eyes: 2, top: 'tuft', acc: 'apron', accColor: 0xff7a3c, teeth: 'gap', size: 1 }); m.g.position.set(-0.35, 0.28, -0.15); g.add(m.g);
      // the beak with a pouch, which wobbles when it talks
      { const q = new Kit(); q.ball(0.3, 0xff9a2e, 0, 0.06, 0.32, { sx: 0.85, sy: 0.34, sz: 1.7 }).ball(0.27, 0xffc45a, 0, -0.1, 0.28, { sx: 0.8, sy: 0.75, sz: 1.35 }); const b = q.mesh(m.g, { roughness: 0.5 }); b.name = 'beak'; b.position.set(0, m.top * 0.5, 0.5); }
      const p = V(x + Math.sin(ry) * 1.9, y, z + Math.cos(ry) * 1.9), st: Stall = { g, m, p, pan, hand, hi: 0, talk: 0, joy: 0, u: null as unknown as Usable };
      st.u = { p: p.clone().add(V(0, 2.5, 0)), reach: 2.8, name: 'fish market', verb: () => (this.bucket.length ? 'Sell your fish' : 'Talk to Pelly'), use: () => { void this.open(st); } }; this.stalls.push(st);
      const rot = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry); this.k.world.createCollider(this.k.RAPIER.ColliderDesc.cuboid(1.9, 1.6, 1.1).setTranslation(x, y + 1.6, z).setRotation(rot)); g.traverse((o) => { o.userData.noCollide = true; const q = o as THREE.Mesh; if (q.isMesh) { q.castShadow = q.receiveShadow = true; } });
    });
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(fishGeometry(FISH[0]), mat); m.visible = false; m.castShadow = true; m.userData.noCollide = true; this.group.add(m); this.fish.push(m); }
  }

  private get L() { return this.k.learner(); }
  private get bucket() { return this.L?.p.bucket ?? []; }
  get worth() { return this.bucket.reduce((a, [id, len]) => a + (fishById(id) ? worth(fishById(id)!, len) : 0), 0); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (!this.L || this.busy) return null; for (const s of this.stalls) { const d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (d < s.u.reach && Math.abs(s.p.y - p.y) < 2) return { u: s.u, d }; } return null; }
  private says(s: Stall, t: string) { s.talk = 0.8 + t.length * 0.06; say(t, monsterVoice(71 + this.stalls.indexOf(s) * 9, 0.9)); }

  // ---------- selling ----------
  private async open(s: Stall) {
    const L = this.L, ui = this.k.ui; if (!L || this.busy) return; const list = [...this.bucket];
    if (!list.length) { const t = pick(['No fish yet? Throw your line right over there, and put the fish in your bucket. I pay with real coins!', 'Your bucket is empty! Catch a long one. Long fish cost more!', 'My beak is empty, and so is your bucket. Go fishing, and come back!']); this.says(s, t); ui.toast(`🪣 ${t}`, 5); return; }
    this.busy = true;
    try {
      const total = this.worth, kinds = new Map<string, number[]>(); for (const [id, len] of list) { const f = fishById(id); if (f) kinds.set(id, [...(kinds.get(id) ?? []), worth(f, len)]); } const add = (l: number[]) => l.reduce((a, b) => a + b, 0);
      const row = [...kinds].sort((a, b) => add(b[1]) - add(a[1])).slice(0, 8).map(([id, q]) => `<div style="text-align:center;font-weight:700;font-size:19px">${fishPic(id, 92)}<div>🪙 ${q.length > 3 ? add(q) : q.join(' + ')}</div></div>`).join('');
      const t = `${list.length === 1 ? 'What a fine fish!' : `Ooh, ${list.length} fish!`} I will pay you ${total} coins!`; this.says(s, t);
      const i = await ui.story('', `<div style="display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:center;max-width:470px;margin:0 auto 6px">${row}</div><p style="font-size:28px;font-weight:700;margin:6px 0">${t}</p>`, [{ text: `Sell them all! +${total} 🪙` }, { text: 'Pick the ones to sell' }, { text: 'Not now' }]);
      let sold = i === 0 ? list : []; if (i === 1) sold = await this.choose(); if (!sold.length) return;
      await this.sell(s, sold); await this.tip(s, sold);
    } finally { this.busy = false; }
  }
  /** One tap sells one fish; the others stay in the bucket. */
  private async choose() {
    const l = [...this.bucket], out: [string, number][] = [];
    await this.k.ui.pickGrid('🪣 Tap a fish to sell it', () => null, () => l.map(([id, len]) => { const f = fishById(id)!; return { icon: fishPic(id, 92), name: `🪙 ${worth(f, len)}`, note: f.odd ? undefined : `${len} in`, on: out.includes(l[0]) }; }), (i) => { out.push(...l.splice(i, 1)); return l.length ? undefined : false; }, 6); return out;
  }
  private sell(s: Stall, list: [string, number][]) {
    const L = this.L!, b = (L.p.bucket ??= []); for (const q of list) { const i = b.findIndex((w) => w[0] === q[0] && w[1] === q[1]); if (i >= 0) b.splice(i, 1); }
    // no more than eight hops: a full bucket jumps in bunches
    const per = Math.ceil(list.length / 8), hops: Hop[] = []; for (let i = 0; i < list.length; i += per) { const g = list.slice(i, i + per), f = fishById(g[0][0])!; hops.push({ k: f, len: g[0][1], n: g.reduce((a, [id, len]) => a + worth(fishById(id)!, len), 0) }); }
    this.sum = list.reduce((a, [id, len]) => a + worth(fishById(id)!, len), 0); L.addCoins(this.sum); L.p.sold = (L.p.sold ?? 0) + list.length; L.save(); this.paid = 0;
    this.hops = hops; this.hop = 0; this.hopT = 0; this.at = s; s.joy = hops.length * 0.42 + 2.4; return new Promise<void>((r) => { this.done = r; });
  }
  /** What did the fish cost? A right answer earns a tip. */
  private async tip(s: Stall, sold: [string, number][]) {
    const L = this.L; if (!L) return; const ui = this.k.ui, f = sold.map(([id, len]) => ({ f: fishById(id)!, c: worth(fishById(id)!, len) })).filter((q) => !q.f.odd); if (!f.length) return;
    let html = '', speak = '', right = '', wrong: string[] = [], tell = ''; const big = (t: string) => `<p style="font-size:26px;font-weight:700;margin:4px 0 10px">${t}</p>`, c = (n: number) => `${n} coins`;
    if (L.track === 'reading') {
      const q = pick(f).f, odd = FISH.filter((w) => w !== q && !w.odd).sort(() => Math.random() - 0.5);
      if (L.p.level >= 3 && Math.random() < 0.5) { speak = 'Read. Which one is true?'; right = q.fact; wrong = odd.map((w) => w.fact); tell = q.fact; } else { speak = 'I must write its name on the sign. Which word is right?'; right = q.name; wrong = [...odd.filter((w) => w.name[0] === q.name[0]), ...odd].map((w) => w.name); tell = `This is the ${q.name}.`; }
      html = fishPic(q.id, 210) + big(speak);
    } else {
      const lv = L.p.level, n = 3 + ((Math.random() * 6) | 0), a = pick(f), e = f.length > 1 ? pick(f.filter((w) => w !== a)) : null, note = [20, 50, 100].find((v) => v > this.sum), kind = note && Math.random() < 0.4 ? 'change' : e && Math.random() < 0.45 ? 'sum' : 'times';
      if (kind === 'change') { const r = note! - this.sum; speak = `Your fish cost ${this.sum} coins. I pay with a ${note} coin bill. How much do you give me back?`; right = c(r); wrong = [r + 10, r - 1, r + 2, this.sum].filter((v) => v > 0).map(c); tell = `${note} take away ${this.sum} is ${r}.`; html = `<div style="font-size:54px">💵 ➡️ 🐟</div>` + big(speak); }
      else if (kind === 'sum') { const r = a.c + e!.c; speak = a.f === e!.f ? `One ${a.f.name} is ${a.c} coins and the other one is ${e!.c} coins. How much are both?` : `The ${a.f.name} is ${a.c} coins. The ${e!.f.name} is ${e!.c} coins. How much are both?`; right = c(r); wrong = [r + 1, r - 2, r + 10, Math.abs(a.c - e!.c)].filter((v) => v > 0).map(c); tell = `${a.c} and ${e!.c} make ${r}.`; html = `<div style="display:flex;justify-content:center;gap:16px;align-items:center;font-size:40px;font-weight:700">${fishPic(a.f.id, 130)}+${fishPic(e!.f.id, 130)}</div>` + big(speak); }
      else if (lv >= 3 && Math.random() < 0.4) { const r = a.c * n; speak = `Somebody pays me ${r} coins for ${n} fish like this one. How much is one fish?`; right = c(a.c); wrong = [a.c + 1, a.c + 2, Math.max(1, a.c - 1), n].map(c); tell = `${r} shared by ${n} is ${a.c}.`; html = fishPic(a.f.id, 170) + big(speak); }
      else { const r = a.c * n; speak = `One ${a.f.name} is ${a.c} coins. How much are ${n} of them?`; right = c(r); wrong = [r + a.c, r - a.c, a.c + n, r + 1].filter((v) => v > 0).map(c); tell = `${n} times ${a.c} is ${r}.`; html = `<div style="display:flex;justify-content:center;flex-wrap:wrap;max-width:460px;margin:0 auto">${Array.from({ length: n }, () => fishPic(a.f.id, 84)).join('')}</div>` + big(speak); }
    }
    const opts = [right, ...[...new Set(wrong)].filter((w) => w !== right).slice(0, 2)].sort(() => Math.random() - 0.5), tip = Math.max(2, Math.round(this.sum * 0.25)); s.talk = 2;
    const i = await ui.story('', html, opts.map((text) => ({ text })), speak);
    if (opts[i] === right) { L.addCoins(tip); L.save(); this.k.onCoins(); s.joy = 2.5; ui.toast(`✅ ${tell} Here is a tip: +${tip} coins!`, 3.4); this.k.sp.burst(this.k.player.position.add(V(0, 1.6, 0)), 50, [0xffd23f, 0xffea8a, 0xffffff], 5, 0.12, -4); this.says(s, 'You are a smart fisher! Come back soon!'); } else { ui.toast(`🙂 ${tell}`, 3.8); this.says(s, tell); }
  }

  // ---------- every frame ----------
  update(dt: number, kid: THREE.Vector3, hidden = false) {
    this.t += dt; if (hidden && !this.at) { this.group.visible = false; return; }
    this.group.visible = true; for (const s of this.stalls) { const d = Math.hypot(s.p.x - kid.x, s.p.z - kid.z); s.g.visible = d < 150; if (d > 60) continue; s.hi -= dt; s.talk -= dt; s.joy -= dt;
      if (d < 6.5 && s.hi <= 0 && !this.k.ui.open && !this.busy) { s.hi = 75; this.says(s, this.bucket.length ? pick(['I smell fish in your bucket! I will buy them!', 'Sell your fish here! I pay with coins!']) : pick(['Fish! Fresh and funny fish!', 'I buy fish! Long ones, round ones, silly ones!'])); }
      const talk = s.talk > 0 ? 0.5 + Math.sin(this.t * 12) * 0.5 : 0; poseMonster(s.m, this.t + s.p.z, { emo: s.joy > 0 ? 'laugh' : 'happy', talk, cheer: s.joy > 0 ? 1 : 0, waveR: d < 14 && s.joy <= 0 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0, hop: Math.abs(Math.sin(this.t * (s.joy > 0 ? 7 : 2.2))) * (s.joy > 0 ? 0.14 : 0.04), lookAt: d < 16 ? [kid.x, kid.y + 1.3, kid.z] : undefined }); const b = s.m.g.getObjectByName('beak'); if (b) { b.rotation.x = talk * 0.16; b.scale.y = 1 + talk * 0.35; }
      const w = s === this.at ? this.weigh : 0; s.hand.rotation.z = 2.2 - Math.min(4.4, w * 4.4) + Math.sin(this.t * 2 + s.p.x) * 0.02; s.pan.position.y = 1.36 - Math.min(0.13, w * 0.13);
    }
    const s = this.at; if (!s) return; this.hopT += dt; const from = this.k.player.position.add(V(0, 0.7, 0)), pan = s.g.localToWorld(V(1.2, 1.55, 0.78)), n = this.hops.length, STEP = 0.42;
    while (this.hop < n && this.hopT > (this.hop + 1) * STEP + 0.35) { const h = this.hops[this.hop++]; this.paid += h.n; this.weighV += 1.6; this.k.sp.burst(pan, 16, [0xffd23f, 0xffea8a, 0xffffff], 4, 0.1, -5); this.k.onCoins(); this.k.ui.toast(`🪙 ${this.paid}`, 1.2); }
    const want = Math.min(0.95, this.paid / 60); this.weighV += ((want - this.weigh) * 60 - this.weighV * 7) * dt; this.weigh = Math.max(0, this.weigh + this.weighV * dt);
    this.fish.forEach((m, i) => {
      // each mesh carries every sixth hop: from the bucket, on the pan for a moment, then into the beak
      let j = -1; for (let q = i; q < n; q += this.fish.length) if (this.hopT > q * STEP) j = q; const u = this.hopT - j * STEP; if (j < 0 || u > 2.1) { m.visible = false; return; } const h = this.hops[j]; m.visible = true; m.geometry = fishGeometry(h.k);
      const size = Math.min(0.95, 0.45 + h.len * 0.009), a = Math.min(1, u / 0.72), e = Math.max(0, Math.min(1, (u - 1.55) / 0.5)), pile = V(0, 0.08 * (j % 4), 0), mouth = s.g.localToWorld(V(-0.35, 0.28 + s.m.top * 0.5, 0.7)); m.position.lerpVectors(from, pan.clone().add(pile), a); m.position.y += Math.sin(a * PI) * 1.5; if (e > 0) { m.position.lerpVectors(pan.clone().add(pile), mouth, e); m.position.y += Math.sin(e * PI) * 0.7; }
      m.rotation.set(a < 1 ? a * 9 : Math.sin(this.t * 14 + j) * 0.12 + e * 6, s.g.rotation.y + PI / 2 + j, a < 1 ? 0 : 0.2, 'YXZ'); m.scale.setScalar(size * (1 - e * 0.8));
    });
    if (this.hopT > n * STEP + 2.2) { this.at = null; this.weigh = 0; this.weighV = 0; for (const m of this.fish) m.visible = false; const d = this.done; this.done = null; d?.(); }
  }
}
