// The poker table: the two children and two monsters, five cards each. Everybody sees only their own cards (each child
// has an own screen). The chips are play chips of this table and never turn into coins. Nobody is ever out of the game:
// for the right answer to a question there are new ones.
import * as THREE from 'three';
import { sfx } from '../../audio/sfx';
import { say } from '../../audio/voice';
import { act, deal, fresh, gone, handOf, HANDS, need, RANK, rank, STEP, suit, SUIT, sure, swap, SWAPS, useless, wish, MOST, type Act, type Hand, type Poker } from './cards';
import { REACH, SPOTS, TOP } from './place';
import type { Button } from './bar';
import { shine } from '../park/ride';
import { DIR, Host, Spot, V, pick, type Tools } from './spot';

const CW = 0.235, CH = 0.33, COLS = 14, PX = 128, PY = 180, FACE = ['', '', '', '', '', '', '', '', '', '🦊', '👸', '🤴', '⭐'];
/** all 52 cards and the back in one picture */
function atlas() {
  const c = document.createElement('canvas'); c.width = COLS * PX; c.height = 4 * PY; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle';
  const card = (cx: number, cy: number, fill: string) => { x.fillStyle = '#d8d2c4'; x.fillRect(cx * PX, cy * PY, PX, PY); x.fillStyle = fill; x.beginPath(); x.roundRect(cx * PX + 4, cy * PY + 4, PX - 8, PY - 8, 12); x.fill(); };
  for (let i = 0; i < 52; i++) { const r = rank(i), s = suit(i), ox = r * PX, oy = s * PY; card(r, s, '#fffdf6'); x.fillStyle = s % 2 ? '#23284a' : '#e02f45'; x.font = '700 74px Fredoka, system-ui, sans-serif'; x.fillText(RANK[r], ox + (r === 8 ? 50 : 40), oy + 50); x.font = '52px "Segoe UI Symbol", "DejaVu Sans", sans-serif'; x.fillText(SUIT[s], ox + 98, oy + 48); x.font = FACE[r] ? '64px "Segoe UI Emoji", "Noto Color Emoji", serif' : '92px "Segoe UI Symbol", "DejaVu Sans", sans-serif'; x.fillText(FACE[r] || SUIT[s], ox + 64, oy + 126); }
  card(13, 0, '#6b4bd8'); x.strokeStyle = '#ffd35c'; x.lineWidth = 6; x.beginPath(); x.roundRect(13 * PX + 14, 14, PX - 28, PY - 28, 10); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(13 * PX + 64, 90, 32, 0, 7); x.fill(); x.fillStyle = '#23284a'; x.beginPath(); x.arc(13 * PX + 64, 94, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(13 * PX + 70, 87, 5, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
interface Card { c: number; p: THREE.Vector3; q: THREE.Quaternion; tp: THREE.Vector3; tq: THREE.Quaternion; wait: number }
/** twenty cards in one shape, front and back */
class Cards {
  readonly list: Card[] = []; private g = new THREE.BufferGeometry(); private pos = new Float32Array(20 * 8 * 3); private nor = new Float32Array(20 * 8 * 3); private uv = new Float32Array(20 * 8 * 2); private v = V(); still = false;
  constructor(parent: THREE.Object3D) {
    for (let i = 0; i < 20; i++) this.list.push({ c: -1, p: V(0, TOP, 0), q: new THREE.Quaternion(), tp: V(0, TOP, 0), tq: new THREE.Quaternion(), wait: 0 }); const idx: number[] = []; for (let i = 0; i < 40; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); this.g.setIndex(idx); const m = new THREE.Mesh(this.g, new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.5 })); m.frustumCulled = false; m.castShadow = true; m.userData.noCollide = true; parent.add(shine(m, 0.45));
  }
  write() {
    let o = 0, u = 0; const { v } = this; for (const k of this.list) for (const f of [1, -1]) {
      const s = k.c < 0 ? 0 : 0.5, col = f > 0 && k.c >= 0 ? rank(k.c) : 13, row = f > 0 && k.c >= 0 ? suit(k.c) : 0; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * f * CW * s, b * CH * s, f * 0.0012).applyQuaternion(k.q).add(k.p); this.pos[o] = v.x; this.pos[o + 1] = v.y; this.pos[o + 2] = v.z; v.set(0, 0, f).applyQuaternion(k.q); this.nor[o] = v.x; this.nor[o + 1] = v.y; this.nor[o + 2] = v.z; o += 3; this.uv[u++] = (col + (a + 1) / 2) / COLS; this.uv[u++] = 1 - (row + (1 - b) / 2) / 4; }
    }
    for (const n of ['position', 'normal', 'uv']) this.g.attributes[n].needsUpdate = true;
  }
}
/** stacks of chips: blue = 10, red = 5, white = 1 */
class Chips {
  private m: THREE.InstancedMesh; private n = 0; private m4 = new THREE.Matrix4(); private col = new THREE.Color();
  constructor(parent: THREE.Object3D) { const g = new THREE.CylinderGeometry(0.056, 0.056, 0.02, 18), c = new Float32Array(g.attributes.position.count * 3).fill(1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.round(((Math.atan2(p.getZ(i), p.getX(i)) + 4 * Math.PI) / (Math.PI * 2)) * 18) % 3 === 0 && Math.hypot(p.getX(i), p.getZ(i)) > 0.01) c.set([0.45, 0.45, 0.5], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), 260); this.m.setColorAt(0, this.col.setHex(0xffffff)); this.m.count = 0; this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.m.userData.noCollide = true; parent.add(this.m); }
  begin() { this.n = 0; }
  one(x: number, y: number, z: number, c: number) { if (this.n >= 260) return; this.m.setMatrixAt(this.n, this.m4.makeTranslation(x, y, z)); this.m.setColorAt(this.n++, this.col.setHex(c)); }
  /** `n` chips at x, z, one stack beside the other along dx, dz */
  stack(n: number, x: number, z: number, dx: number, dz: number) { let k = 0; for (const [v, c] of [[10, 0x3d8bff], [5, 0xff4d5e], [1, 0xffffff]]) { let m = Math.floor(n / v); n -= m * v; while (m > 0) { const h = Math.min(m, 9); for (let i = 0; i < h; i++) this.one(x + dx * k * 0.125, TOP + 0.016 + i * 0.021, z + dz * k * 0.125, c); m -= h; k++; } } }
  end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor!.needsUpdate = true; }
}
/** where each of the four sits: which way from the middle */
const WAY = [V(1, 0, 0), V(-1, 0, 0), V(0, 0, -1), V(0, 0, 1)], yawOf = (i: number) => Math.atan2(WAY[i].x, WAY[i].z);
const TALK: Record<Act, string[]> = { stay: ['I stay!', 'Okay, I am in!', 'Hmm. I stay.'], more: ['More chips!', 'Ha! I put in more!', 'Let us make it exciting!'], fold: ['No no, I am out.', 'My cards are yucky. I am out!', 'I give up this time!'] };

export class PokerTable extends Spot<Poker> {
  private cards: Cards; private chips: Chips; private out = new Set<number>(); private at0 = 0; private r = -1; private ph = ''; private heard = 0; private hand: Hand | null = null; private handKey = ''; private think = 0; private due = 0; private shown = 0; private fly: { a: THREE.Vector3; b: THREE.Vector3; u: number; c: number }[] = []; private pot = 0; private spoke = ''; private dirty = true; private lastSeat = -9; private clock = 0; private wasTurn = false; private gave = false;
  private readonly bold = [0, 0, 0.15, 0.7]; /** the card under the mouse */ private over = -1;
  constructor(T: Tools) {
    super(T, 'poker', SPOTS.poker, REACH.poker, 'Play cards', 'poker', 'cards'); const c = this.c, d = REACH.poker + 0.3;
    this.hosts.push(new Host('Blabby', { color: 0x49c96d, shape: 'egg', eyes: 3, top: 'tuft', acc: 'cap', accColor: 0xe8434f }, 63, V(c.x, c.y + 0.1, c.z - d), 0, 0.72), new Host('Stoneface', { color: 0x5aa0c8, shape: 'bean', eyes: 2, top: 'fin', acc: 'bowtie' }, 88, V(c.x, c.y + 0.1, c.z + d), Math.PI, 0.7)); this.cards = new Cards(this.group); this.chips = new Chips(this.group);
  }
  fresh() { return fresh(); }

  // ---------- the host ----------
  protected came(i: number, back: boolean) { const s = this.s; if (!back || s.chips[i] < 1) s.chips[i] = 40; s.ready[i] = true; s.in[i] = false; s.done[i] = true; s.cards[i] = []; if (s.ph !== 'show' && !s.seats[1 - i]) { deal(s); } this.due = this.clock + 1.2; }
  protected left(i: number) { gone(this.s, i); }
  protected asked(i: number, d: unknown) {
    const s = this.s, q = d as { r: number; act?: Act; swap?: number[]; chips?: number; ready?: boolean }; if (q.r !== s.r) return; let ok = false;
    if (q.act) ok = act(s, i, q.act); if (q.swap) ok = swap(s, i, q.swap); if (s.ph === 'show') { if (q.chips) { s.chips[i] += Math.min(20, q.chips); ok = true; } if (q.ready && s.chips[i] > 2) s.ready[i] = ok = true; } if (ok) { this.think = 0; this.send(); }
  }
  protected work(dt: number) {
    const s = this.s; this.clock += dt; if (!s.seats.some(Boolean)) return;
    if (s.ph === 'show') { if (s.seats.every((q, i) => !q || s.ready[i] && s.chips[i] > 2) && this.clock > this.due) { deal(s); this.think = -1.6; this.send(); } return; }
    this.due = this.clock + 1; this.think += dt; const i = s.ph === 'swap' ? s.done.findIndex((d, k) => !d && this.absent(k)) : s.turn; if (i < 0 || !this.absent(i) || this.think < (i > 1 ? 1.1 : 6)) return; this.think = 0; // whoever closed the window just stays in
    if (s.ph === 'swap') swap(s, i, i > 1 ? useless(s.cards[i]) : []); else act(s, i, i > 1 ? wish(s, i, this.bold[i]) : 'stay'); this.send();
  }
  private absent(i: number) { return i > 1 || !!this.T.team.friends.get(this.s.seats[i] ?? '')?.asleep; }

  // ---------- the child ----------
  private get turn() { const s = this.s, i = this.me; return i >= 0 && s.ph !== 'swap' && s.ph !== 'show' && s.turn === i; } private get swapping() { const s = this.s, i = this.me; return i >= 0 && s.ph === 'swap' && s.in[i] && !s.done[i]; }
  private get list(): Button[] | null {
    const s = this.s, i = this.me; if (i < 0) return null; if (this.swapping) return [{ id: 'swap', text: this.out.size ? `🔄 Swap ${this.out.size}` : '👍 Keep all' }];
    if (this.turn) { const n = need(s, i), can = s.raises < MOST && s.chips[i] > n; return [{ id: 'stay', text: n ? `👍 Stay: ${n}` : '👍 Stay' }, ...(can ? [{ id: 'more', text: `🔥 More: ${Math.min(s.chips[i], n + STEP[s.ph])}` }] : []), ...(n ? [{ id: 'fold', text: '🙈 Out' }] : [])]; }
    if (s.ph === 'show' && s.r && this.t > this.shown && !s.ready[i]) return s.chips[i] > 2 ? [{ id: 'next', text: '🃏 Next cards' }, { id: 'up', text: '👋 Stand up' }] : [{ id: 'chips', text: '🎁 Get new chips' }, { id: 'up', text: '👋 Stand up' }]; return null;
  }
  private choose(id: string) {
    const s = this.s; if (id === 'up') this.stand(); else if (id === 'swap') { this.ask({ r: s.r, swap: [...this.out] }); this.out.clear(); } else if (id === 'next') this.ask({ r: s.r, ready: true }); else if (id === 'chips') void this.more(); else this.ask({ r: s.r, act: id as Act });
  }
  private async more() { if (this.busy) return; this.busy = true; try { const r = this.s.r, ok = await this.T.S.T.ask('New chips', '🎁', 'Answer right and get 20 chips!'); if (ok === null || !this.on || r !== this.s.r) return; sfx('till'); this.ask({ r, chips: ok ? 20 : 10 }); this.ask({ r, ready: true }); } finally { this.busy = false; } }
  protected steer(x: number, y: number) {
    this.over = -1; if (this.swapping) { if (y < 0) this.at0 = 5; else if (y > 0 && this.at0 > 4) this.at0 = 2; if (x) this.at0 = Math.max(0, Math.min(5, this.at0 + x)); return; } if (x && this.T.bar.on) { this.T.bar.move(x); this.tell(); }
  }
  /** a child who is learning to read hears what the button says */ private tell() { const b = this.T.bar.now; if (!b || this.T.track() !== 'reading' || b.id === this.spoke) return; this.spoke = b.id; void say({ stay: 'Stay in.', more: 'Put in more!', fold: 'I am out.', next: 'Next cards.', up: 'Stand up.', chips: 'Get new chips.' }[b.id] ?? ''); }
  protected point() {
    if (!this.swapping) { this.over = -1; return; } const p = V(), m = this.pointer; let best = -1, d = 0.12; for (let k = 0; k < 5; k++) { p.copy(this.cards.list[this.me * 5 + k].p).add(this.c).project(this.T.camera); const e = Math.hypot((p.x - m.x) * 1.4, (p.y - m.y) * 0.7); if (e < d) { d = e; best = k; } } this.over = best; if (best >= 0) this.at0 = best;
  }
  protected press() {
    if (this.swapping && (this.byMouse ? this.over >= 0 : this.at0 < 5)) { const k = this.at0; if (this.out.has(k)) this.out.delete(k); else if (this.out.size < SWAPS) this.out.add(k); else { sfx('blop', { vol: 0.5 }); return; } sfx('click'); return; } if (!this.byMouse) this.T.bar.press();
  }
  protected help() {
    if (this.busy) return; this.busy = true; const ex = [[12, 24, 36, 7, 3], [5, 18, 36, 7, 1], [5, 18, 36, 49, 1], [5, 18, 31, 7, 1], [2, 16, 30, 5, 6], [0, 3, 6, 8, 11], [5, 18, 31, 7, 20], [5, 18, 31, 44, 1], [8, 9, 10, 11, 12]], html = `<div style="display:grid;grid-template-columns:auto auto;gap:3px 20px;font-size:21px;font-weight:700;text-align:left;align-items:center">${ex.map((c, k) => { const u = handOf(c); return `<span>${HANDS[k]}</span><span>${c.map((q, i) => `<b style="display:inline-block;min-width:46px;margin:1px 2px;padding:1px 3px;border-radius:7px;background:${u.use[i] && k ? '#fff2b8' : '#f1f1f6'};color:${suit(q) % 2 ? '#23284a' : '#e02f45'};text-align:center">${RANK[rank(q)]}${SUIT[suit(q)]}</b>`).join('')}</span>`; }).reverse().slice(0, 8).join('')}</div>`;
    void this.T.S.T.ui.story('', html, [{ text: 'OK' }], 'The best cards are at the top. The same number two times is a pair. Three of the same are even better!', 'help').finally(() => { this.busy = false; });
  }
  protected up() { this.out.clear(); this.hand = null; this.handKey = ''; }
  protected words(): [string | null, string | null] {
    const s = this.s, i = this.me, line = `You ${s.chips[i]} · In the middle ${s.ph === 'show' ? 0 : s.pot}`; if (!s.r) return [null, null];
    if (s.ph === 'show') { const w = s.win; if (!w) return [null, line]; const h = !w.quiet && handOf(s.cards[w.who[0]]), mine = w.who.includes(i); return [`${mine ? '🏆 You win' : `🏆 ${w.who.map((k) => this.nameOf(k)).join(' and ')} ${w.who.length > 1 ? 'win' : 'wins'}`} ${w.sum}!${h ? `<br><small>${h.name}</small>` : ''}`, s.ready[i] && s.seats[1 - i] && !s.ready[1 - i] ? `${this.nameOf(1 - i)} 🤔` : `You ${s.chips[i]}`]; }
    if (!s.in[i]) return ['🙈 You are out this time', line]; const h = this.hand; return [`${h?.name ?? ''}${this.swapping ? '<br><small>Swap up to 3 cards</small>' : ''}`, this.turn || this.swapping ? line : `${s.ph === 'swap' ? '🔄' : this.nameOf(s.turn)} 🤔 · ${line}`];
  }
  private nameOf(i: number) { return i < 0 ? '' : i > 1 ? this.hosts[i - 2].name : this.s.who[i]; }

  // ---------- every frame ----------
  protected barAt() { return this.s.ph === 'show' ? 2.5 : 31; }
  protected view(_i: number, eye: THREE.Vector3, at: THREE.Vector3) { const d = DIR[this.me]; eye.set(d * 2.05, 2.5, 0); at.set(d * 0.12, 0.92, 0); return 52; }
  /** where a card belongs */
  private place(i: number, k: number, up: boolean, me: number, o: Card) {
    const w = WAY[i], y = yawOf(i), r = V(Math.cos(y), 0, -Math.sin(y)), e = this.euler; if (!up) { // standing in front of whoever holds it, looking at them
      const u = k - 2, mine = i === me, big = mine ? 1 : 0.82, lift = mine && this.out.has(k) ? 0.09 : mine && this.hand?.use[k] && this.hand.k && this.s.ph !== 'swap' ? 0.03 : 0; o.tp.copy(w).multiplyScalar(1.17 - Math.abs(u) * 0.012).addScaledVector(r, u * CW * 1.06 * big); o.tp.y = TOP + 0.16 + lift + (mine && this.swapping && this.at0 === k ? 0.05 : 0); e.set(-0.42, y, 0, 'YXZ'); o.tq.setFromEuler(e); return; }
    const v = me >= 0 ? me : 0, vy = yawOf(v), rr = V(Math.cos(vy), 0, -Math.sin(vy)), c = i === v ? V().copy(w).multiplyScalar(0.95) : i < 2 ? V().copy(w).multiplyScalar(0.92) : V().copy(w).multiplyScalar(0.84); o.tp.copy(c).addScaledVector(rr, (k - 2) * (i > 1 ? 0.2 : CW * 1.04)); o.tp.y = TOP + 0.03 + k * 0.003; e.set(-Math.PI / 2 + 0.25, vy, 0, 'YXZ'); o.tq.setFromEuler(e); if (this.s.win?.who.includes(i)) o.tp.y += 0.05; // open on the table, so that the child who looks can read it
  }
  private euler = new THREE.Euler();
  protected show(dt: number) {
    const s = this.s, me = this.me, L = this.cards.list, open = s.ph === 'show' && !!s.win && !s.win.quiet;
    if (s.r !== this.r) { this.r = s.r; this.out.clear(); this.pot = s.pot; this.gave = false; this.spoke = ''; if (s.r) { sfx('swish', { at: this.c }); for (let n = 0; n < 20; n++) { const o = L[n]; o.c = -1; o.p.set(0.5, TOP + 0.05, 0.5); o.q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); o.wait = (n % 5) * 0.12 + ((n / 5) | 0) * 0.04; } } }
    if (s.ph !== this.ph) { this.ph = s.ph; if (s.ph === 'show' && s.win) this.end(); if (this.swapping) { this.out = new Set(useless(s.cards[me])); this.at0 = 5; if (me >= 0) { if (this.T.track() === 'reading') void say('Now you can swap some cards!'); sfx('ding', { vol: 0.45 }); } } }
    // my own cards, by name
    const key = me >= 0 && s.cards[me].length ? s.cards[me].join() : ''; if (key !== this.handKey) { this.handKey = key; this.hand = key ? handOf(s.cards[me]) : null; if (this.hand && s.ph !== 'show') { const h = this.hand; setTimeout(() => { if (this.on && this.handKey === key && (this.T.track() === 'reading' || h.k > 2)) void say(h.say); }, 1100); if (h.k > 2) sfx('sparkle'); } } if (me !== this.lastSeat) { this.lastSeat = me; this.dirty = true; }
    // what somebody just did
    if (s.last.n !== this.heard) { const l = s.last, was = this.heard; this.heard = l.n; if (l.n > was && l.s >= 0 && (this.on || this.near)) { if (l.pay && l.a !== 'swap') this.toss(l.s, null, l.pay); if (l.s > 1 && this.on) { const h = this.hosts[l.s - 2]; if (l.a !== 'swap') h.say(pick(TALK[l.a])); else if (Math.random() < 0.4) h.say(l.pay ? `${l.pay} new ${l.pay > 1 ? 'cards' : 'card'} for me!` : 'I keep mine. He he!'); if (l.a === 'fold') h.sad = 1.5; } } this.think = Math.min(this.think, 0); }
    if (this.turn && !this.wasTurn) { sfx('ding', { vol: 0.45 }); this.T.bar.at = 0; this.spoke = ''; if (this.T.track() === 'reading' && s.r < 4) void say(need(s, me) ? 'Your turn! Do you stay in?' : 'Your turn!'); } this.wasTurn = this.turn;
    // the cards glide to their places
    const q = 1 - Math.exp(-9 * dt); let move = false; for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
      const o = L[i * 5 + k], c = s.cards[i][k], has = c !== undefined && s.in[i]; if (o.wait > 0) { o.wait -= dt; move = true; if (o.wait <= 0) sfx('tap', { at: this.c, vol: 0.18, rate: 1.5 }); continue; }
      const face = has ? c : -1; if (o.c !== face) { if (o.c >= 0 && face >= 0) { o.p.set(0.5, TOP + 0.05, 0.5); } o.c = face; move = true; } if (!has) continue; this.place(i, k, open, me, o); if (o.p.distanceToSquared(o.tp) > 1e-7 || o.q.angleTo(o.tq) > 1e-3) { o.p.lerp(o.tp, q); o.q.slerp(o.tq, q); move = true; }
    }
    if ((move || this.dirty) && this.near) { this.cards.write(); this.dirty = false; }
    // chips: everybody's stacks on their right, the ones in the middle, the ones that fly
    if (this.near) { const C = this.chips; C.begin(); for (let i = 0; i < 4; i++) { if (i < 2 && !s.seats[i]) continue; const w = WAY[i], y = yawOf(i), r = V(Math.cos(y), 0, -Math.sin(y)); C.stack(Math.max(0, s.chips[i] - (this.fly.length && s.win?.who.includes(i) ? s.win.sum : 0)), w.x * 0.94 + r.x * 0.78, w.z * 0.94 + r.z * 0.78, -w.x, -w.z); } if (s.ph !== 'show' || this.fly.length && !s.win) C.stack(this.pot, -0.12, 0.02, 1, 0); for (const f of this.fly) { f.u += dt / 0.5; if (f.u < 0) { C.one(f.a.x, f.a.y, f.a.z, f.c); continue; } const k = Math.min(1, f.u); C.one(f.a.x + (f.b.x - f.a.x) * k, f.a.y + Math.sin(k * Math.PI) * 0.3, f.a.z + (f.b.z - f.a.z) * k, f.c); } const n = this.fly.length; this.fly = this.fly.filter((f) => f.u < 1); if (n && !this.fly.length) { this.pot = s.pot; sfx('coin', { at: this.c, vol: 0.4 }); } if (!this.fly.length) this.pot = s.pot; C.end(); }
    if (me >= 0) { const list = this.busy ? null : this.list; this.T.bar.show(list, (id) => this.choose(id), !this.swapping || this.at0 > 4 || this.byMouse && this.over < 0); if (list && s.ph === 'show' && !this.gave && s.chips[me] < 3) { this.gave = true; void say('No chips left? Answer a question and get new ones!'); } }
  }
  /** chips fly from somebody to the middle, or back */
  private toss(i: number, to: number | null, n: number) { const w = WAY[i], a = V(w.x * 0.95, TOP + 0.05, w.z * 0.95), b = to === null ? V(0, TOP + 0.05, 0) : V(WAY[to].x * 0.95, TOP + 0.05, WAY[to].z * 0.95); for (let k = 0; k < Math.min(8, n); k++) this.fly.push({ a: to === null ? a : V(0, TOP + 0.05, 0), b, u: -k * 0.12, c: [0xffffff, 0xff4d5e, 0x3d8bff][k % 3] }); }
  private end() {
    const s = this.s, w = s.win!, me = this.me; this.shown = this.t + (w.quiet ? 1.2 : 2.6); for (const i of w.who) this.toss(i, i, w.sum); if (me >= 0 && w.who.includes(me)) { sfx('win'); const p = this.c; this.T.S.T.sp.burst(V(p.x, p.y + 1.6, p.z), 60, undefined, 3, 0.08, -2); } for (const i of [2, 3]) { const h = this.hosts[i - 2]; if (w.who.includes(i)) h.joy = 2.5; else if (s.in[i]) h.sad = 2; }
    if (me < 0) return; const i = w.who[0], n = this.nameOf(i), h = handOf(s.cards[i]), t = i > 1 ? this.hosts[i - 2] : null; if (t) t.say(w.quiet ? 'Ha! All for me!' : `I win! ${h.say}`, 1); else if (!w.quiet) void say(`${n} wins! ${h.say}`); else this.hosts[0].say(`${n} gets it all!`, 1); if (me >= 0 && s.r > 2) { const L = this.T.S.T.learner(), f = L && (L.p.found ??= []); if (f && !f.includes('desk:poker')) { f.push('desk:poker'); L!.save(); } }
  }
  protected folk(dt: number, kid: THREE.Vector3) {
    const s = this.s, one = s.seats.some(Boolean), near = !one && Math.hypot(kid.x - this.c.x, kid.z - this.c.z) < 9; this.hosts.forEach((h, k) => { const i = k + 2, v = s.cards[i].length && s.in[i] && s.ph !== 'show' ? sure(s.cards[i]) : 0.5; h.mood = !one || s.ph === 'show' ? null : k === 1 ? 'neutral' : v > 0.6 ? 'laugh' : v < 0.25 ? 'sad' : 'think'; /* Blabby's face tells everything, Stoneface's nothing */ h.look = near ? kid : s.turn >= 0 && s.turn < 2 ? V(this.c.x + DIR[s.turn] * REACH.poker, this.c.y + 1.3, this.c.z) : V(this.c.x, this.c.y + 0.9, this.c.z); h.update(dt, h.home, h.ry, near && !k); });
  }
  /** tests */ get test() { return { list: this.list, choose: (id: string) => this.choose(id), out: this.out, hand: this.hand, turn: this.turn, swapping: this.swapping, more: () => void this.more() }; }
}
