// The games in the game store: a maze to munch through, bricks to burp at, a street and a river to
// hop over, a slime that grows, monsters from space, clouds to jump on, four in a row against a
// monster who gets smarter, and pairs to find (times tables for Logan, words for Caleb).
import { COLORS, H, NO_PAD, Pops, TAU, W, clamp, monster, pick, rnd, rounded, sky, text, type Game, type Pad, type Play } from './kit';

type Dir = [number, number];
const DIRS: Dir[] = [[1, 0], [0, 1], [-1, 0], [0, -1]], same = (a: Dir, b: Dir) => a[0] === b[0] && a[1] === b[1];
/** the way the stick points, or null */
const way = (p: Pad): Dir | null => (Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.4 ? null : Math.abs(p.x) > Math.abs(p.y) ? [Math.sign(p.x), 0] : [0, Math.sign(p.y)]);

// ---------- Munch Maze ----------
const MAZE = ['#################', '#o......#......o#', '#.##.##.#.##.##.#', '#...............#', '#.##.#.###.#.##.#', '#....#..#..#....#', '####.##.-.##.####', '#....#.....#....#', '#.##.#.###.#.##.#', '#...............#', '#.##.##.#.##.##.#', '#o......#......o#', '#################'];
const CELL = 36, MX = (W - 17 * CELL) / 2, MY = (H - 13 * CELL) / 2;
interface Mover { x: number; y: number; d: Dir; u: number; color: string; /** seconds until it wakes up */ nap?: number }
class Munch implements Play {
  score = 0; over = false; lives = 3; private t = 0; private dots: string[][] = []; private me!: Mover; private want: Dir = [-1, 0]; private foes: Mover[] = []; private power = 0; private level = 0; private safe = 0; private left = 0; private pops = new Pops();
  constructor(private easy: boolean) { this.next(); }
  private next() { this.level++; this.dots = MAZE.map((r) => [...r]); this.left = this.dots.flat().filter((c) => c === '.' || c === 'o').length; this.place(); }
  private place() { this.me = { x: 8, y: 9, d: [0, 0], u: 0, color: '#ffd23f' }; this.want = [-1, 0]; this.safe = 2; this.power = 0; this.foes = Array.from({ length: this.easy ? 2 : Math.min(4, 2 + this.level) }, (_, i) => ({ x: 7 + (i % 3), y: 7, d: [i % 2 ? 1 : -1, 0] as Dir, u: 0, nap: (this.easy ? 4 : 2.5) + i * 2.5, color: ['#ff5d73', '#4db8ff', '#ff8fd0', '#58d68d'][i] })); }
  private wall(x: number, y: number) { return MAZE[y]?.[x] === '#' || MAZE[y]?.[x] === undefined; }
  revive() { this.over = false; this.lives = 1; this.place(); }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.safe = Math.max(0, this.safe - dt); this.power = Math.max(0, this.power - dt); const w = way(pad); if (w) this.want = w; const me = this.me;
    if (this.safe > 1.3) return;
    if (me.u === 0 || same(this.want, [-me.d[0], -me.d[1]])) { if (me.u > 0) { me.x += me.d[0]; me.y += me.d[1]; me.u = 1 - me.u; me.d = this.want; } else if (!this.wall(me.x + this.want[0], me.y + this.want[1])) me.d = this.want; }
    const go = (m: Mover, v: number, choose: () => void) => { if (m.u === 0) choose(); if (!m.d[0] && !m.d[1]) return; if (m.u === 0 && this.wall(m.x + m.d[0], m.y + m.d[1])) return; m.u += v * dt; if (m.u >= 1) { m.x += m.d[0]; m.y += m.d[1]; m.u = 0; } };
    go(me, 5.6, () => {}); const c = this.dots[me.y][me.x];
    if (me.u < 0.5 && (c === '.' || c === 'o')) { this.dots[me.y][me.x] = ' '; this.left--; this.score += c === 'o' ? 30 : 10; if (c === 'o') { this.power = 7; this.pops.pop(MX + (me.x + 0.5) * CELL, MY + (me.y + 0.5) * CELL, '#ffb347', 14); } if (!this.left) { this.score += 200; this.pops.say(W / 2, H / 2, 'All eaten! +200'); this.next(); return; } }
    for (const f of this.foes) {
      if ((f.nap = Math.max(0, f.nap! - dt)) > 0) continue;
      go(f, (this.power ? 2.4 : this.easy ? 2.9 : 3.9 + this.level * 0.25), () => { const o = DIRS.filter((d) => !this.wall(f.x + d[0], f.y + d[1]) && !same(d, [-f.d[0], -f.d[1]])); if (!o.length) { f.d = [-f.d[0], -f.d[1]]; return; } const far = (d: Dir) => Math.hypot(f.x + d[0] - me.x, f.y + d[1] - me.y); o.sort((a, b) => far(a) - far(b)); f.d = this.power ? o[o.length - 1] : Math.random() < (this.easy ? 0.4 : 0.72) ? o[0] : pick(o); });
      const dx = f.x + f.d[0] * f.u - me.x - me.d[0] * me.u, dy = f.y + f.d[1] * f.u - me.y - me.d[1] * me.u;
      if (Math.hypot(dx, dy) < 0.65) { if (this.power) { this.score += 100; this.pops.pop(this.px(f), this.py(f), f.color, 16); this.pops.say(this.px(f), this.py(f), '+100'); f.x = 8; f.y = 7; f.u = 0; f.nap = 3; } else if (!this.safe) { this.pops.pop(this.px(me), this.py(me), '#ffd23f', 24); if (--this.lives <= 0) this.over = true; else this.place(); return; } }
    }
  }
  private px(m: Mover) { return MX + (m.x + m.d[0] * m.u + 0.5) * CELL; } private py(m: Mover) { return MY + (m.y + m.d[1] * m.u + 0.5) * CELL; }
  draw(g: CanvasRenderingContext2D) {
    g.fillStyle = '#17103a'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 17; x++) { const px = MX + x * CELL, py = MY + y * CELL, c = this.dots[y][x]; if (MAZE[y][x] === '#') { rounded(g, px + 1, py + 1, CELL - 2, CELL - 2, 9, '#5a3fd0'); rounded(g, px + 5, py + 4, CELL - 10, CELL - 13, 6, '#7a5cf0'); } else if (c === '.') { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(px + CELL / 2, py + CELL / 2, 4, 0, TAU); g.fill(); } else if (c === 'o') { const r = 10 + Math.sin(this.t * 6) * 1.5; g.fillStyle = '#d9914a'; g.beginPath(); g.arc(px + CELL / 2, py + CELL / 2, r, 0, TAU); g.fill(); g.fillStyle = '#5a3018'; for (const [a, b] of [[-3, -3], [4, 0], [-1, 5]]) { g.beginPath(); g.arc(px + CELL / 2 + a, py + CELL / 2 + b, 2, 0, TAU); g.fill(); } } }
    for (const f of this.foes) monster(g, this.px(f), this.py(f), 14, this.power ? (this.power < 2 && Math.sin(this.t * 14) > 0 ? '#ffffff' : '#5a78ff') : f.color, { eyes: 2, look: f.d, scared: this.power > 0, top: 'none' });
    if (!this.safe || Math.sin(this.t * 16) > -0.3) monster(g, this.px(this.me), this.py(this.me), 16, this.me.color, { eyes: 1, look: this.me.d, mouth: 0.15 + Math.abs(Math.sin(this.t * 12)) * 0.4 });
    this.pops.draw(g);
  }
  bot() { const me = this.me; if (me.u) return {}; const o = DIRS.filter((d) => !this.wall(me.x + d[0], me.y + d[1])); const hot = o.filter((d) => '.o'.includes(this.dots[me.y + d[1]][me.x + d[0]])), d = pick(hot.length ? hot : o); return { x: d[0], y: d[1] }; }
}

// ---------- Brick Burp ----------
interface Ball { x: number; y: number; vx: number; vy: number }
class Bricks implements Play {
  score = 0; over = false; lives = 3; private x = W / 2; private w: number; private balls: Ball[] = []; private held = true; private bricks: { x: number; y: number; c: number; hp: number }[] = []; private drops: { x: number; y: number; k: 'wide' | 'three' }[] = []; private wide = 0; private level = 0; private burp = 0; private t = 0; private pops = new Pops();
  constructor(private easy: boolean) { this.w = easy ? 130 : 100; this.next(); }
  private next() { this.level++; this.bricks = []; for (let r = 0; r < Math.min(6, 3 + this.level); r++) for (let c = 0; c < 10; c++) { if (this.level % 2 === 0 && (r + c) % 4 === 3) continue; this.bricks.push({ x: 35 + c * 58, y: 48 + r * 30, c: r % 8, hp: r === 0 && !this.easy ? 2 : 1 }); } this.serve(); }
  private serve() { this.held = true; this.balls = [{ x: this.x, y: 0, vx: 0, vy: 0 }]; this.drops = []; }
  private get v() { return (this.easy ? 250 : 320) + this.level * 22; } private get half() { return (this.w * (this.wide ? 1.6 : 1)) / 2; }
  revive() { this.over = false; this.lives = 1; this.serve(); }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.wide = Math.max(0, this.wide - dt); this.burp = Math.max(0, this.burp - dt * 3); this.x = clamp(pad.mouse ? pad.mouse.x : this.x + pad.x * 520 * dt, this.half + 6, W - this.half - 6);
    if (this.held) { this.balls[0].x = this.x; this.balls[0].y = H - 52; if (pad.a || pad.click) { this.held = false; this.burp = 1; this.balls[0].vx = rnd(-0.4, 0.4) * this.v; this.balls[0].vy = -this.v; } }
    else for (const b of this.balls) for (let n = 0; n < 3; n++) {
      b.x += b.vx * dt / 3; b.y += b.vy * dt / 3; if (b.x < 9 && b.vx < 0 || b.x > W - 9 && b.vx > 0) b.vx *= -1; if (b.y < 9 && b.vy < 0) b.vy *= -1;
      if (b.vy > 0 && b.y > H - 46 && b.y < H - 22 && Math.abs(b.x - this.x) < this.half + 8) { const k = clamp((b.x - this.x) / this.half, -1, 1) * 1.05; b.vx = Math.sin(k) * this.v; b.vy = -Math.cos(k) * this.v; this.burp = 1; }
      const q = this.bricks.find((r) => Math.abs(b.x - r.x - 26) < 35 && Math.abs(b.y - r.y - 12) < 21); if (q) { if (Math.abs(b.x - q.x - 26) / 35 > Math.abs(b.y - q.y - 12) / 21) b.vx = Math.abs(b.vx) * Math.sign(b.x - q.x - 26); else b.vy = Math.abs(b.vy) * Math.sign(b.y - q.y - 12); this.pops.pop(q.x + 26, q.y + 12, COLORS[q.c], 8); if (--q.hp <= 0) { this.bricks.splice(this.bricks.indexOf(q), 1); this.score += 10; if (Math.random() < 0.14) this.drops.push({ x: q.x + 26, y: q.y, k: pick(['wide', 'three'] as const) }); } }
    }
    for (const d of this.drops) { d.y += 130 * dt; if (d.y > H - 50 && d.y < H - 20 && Math.abs(d.x - this.x) < this.half + 14) { d.y = 999; this.score += 5; if (d.k === 'wide') { this.wide = 14; this.pops.say(this.x, H - 70, 'BIG mouth!'); } else { const b = this.balls[0]; if (b) for (const s of [-1, 1]) this.balls.push({ x: b.x, y: b.y, vx: Math.sin(s * 0.6) * this.v, vy: -Math.cos(0.6) * this.v }); this.pops.say(this.x, H - 70, '3 balls!'); } } } this.drops = this.drops.filter((d) => d.y < H + 20);
    this.balls = this.balls.filter((b) => b.y < H + 20); if (!this.balls.length) { if (--this.lives <= 0) this.over = true; else this.serve(); } if (!this.bricks.length) { this.score += 100; this.pops.say(W / 2, H / 2, 'All gone! +100'); this.next(); }
  }
  draw(g: CanvasRenderingContext2D) {
    sky(g, '#102a5c', '#3a1f6e'); for (const b of this.bricks) { rounded(g, b.x, b.y, 52, 24, 7, COLORS[b.c]); g.fillStyle = '#ffffff40'; g.fillRect(b.x + 5, b.y + 3, 42, 4); g.fillStyle = '#1b1533'; for (const s of [-1, 1]) { g.beginPath(); g.arc(b.x + 26 + s * 8, b.y + 13, b.hp > 1 ? 4.5 : 3, 0, TAU); g.fill(); } }
    for (const d of this.drops) { g.fillStyle = d.k === 'wide' ? '#ffc928' : '#58d68d'; g.beginPath(); g.arc(d.x, d.y, 14, 0, TAU); g.fill(); text(g, d.k === 'wide' ? '↔' : '3', d.x, d.y + 1, 19, '#1b1533'); }
    const h = this.half, y = H - 34, o = this.burp * 9; rounded(g, this.x - h, y - 10, h * 2, 26, 13, '#58d68d'); g.fillStyle = '#3a1030'; g.beginPath(); g.ellipse(this.x, y - 4, h * 0.55, 4 + o * 0.7, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(this.x + s * h * 0.72, y - 10, 9, 0, TAU); g.fill(); g.fillStyle = '#1b1533'; g.beginPath(); g.arc(this.x + s * h * 0.72, y - 13, 4.5, 0, TAU); g.fill(); }
    for (const b of this.balls) { g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, 9, 0, TAU); g.fill(); g.fillStyle = '#ff9ec4'; g.beginPath(); g.arc(b.x - 3, b.y - 3, 3, 0, TAU); g.fill(); } this.pops.draw(g);
  }
  bot() { const b = [...this.balls].sort((p, q) => q.y - p.y)[0]; return { x: b ? clamp((b.x + Math.sin(this.t * 3) * 30 - this.x) / 30, -1, 1) : 0, a: this.held }; }
}

// ---------- Hop Home ----------
const RH = 40, CW = 40;
interface Lane { y: number; v: number; kind: 'road' | 'river'; gap: number; len: number; c: string; at: number }
class Hop implements Play {
  score = 0; over = false; lives = 3; private x = 7.5; private y = 11; private best = 11; private lanes: Lane[] = []; private homes = [false, false, false, false, false]; private round = 0; private hop = 0; private face: Dir = [0, -1]; private pops = new Pops(); private safe = 0; private t = 0;
  constructor(private easy: boolean) { this.next(); }
  private next() {
    this.round++; this.homes = this.homes.map(() => false); const k = (this.easy ? 0.62 : 1) * (1 + this.round * 0.12), L = (y: number, kind: Lane['kind'], v: number, len: number, gap: number, c: string): Lane => ({ y, kind, v: v * k, len, gap: this.easy && kind === 'road' ? gap + 1.6 : gap, c, at: rnd(0, 9) });
    this.lanes = [L(1, 'river', 1.7, 4, 2.4, '#a8683a'), L(2, 'river', -1.3, 3, 2.6, '#58b04a'), L(3, 'river', 2.1, 5, 2.8, '#a8683a'), L(4, 'river', -1.6, 3.4, 2.2, '#58b04a'), L(6, 'road', -2.6, 1.6, 4.6, '#ff5d73'), L(7, 'road', 2.1, 1.6, 4.0, '#4db8ff'), L(8, 'road', -3.4, 1.6, 6.0, '#ffc928'), L(9, 'road', 1.8, 2.6, 5.0, '#b388ff')]; this.back();
  }
  private back() { this.x = 7.5; this.y = 11; this.best = 11; this.face = [0, -1]; this.safe = 0.6; }
  private things(l: Lane) { const p = l.len + l.gap, o = ((l.at % p) + p) % p, r: number[] = []; for (let x = o - p; x < 17; x += p) r.push(x); return r; }
  private oops(c: string) { if (this.safe) return; this.pops.pop(this.x * CW + CW / 2, this.y * RH + RH / 2, c, 22); if (--this.lives <= 0) this.over = true; else this.back(); }
  revive() { this.over = false; this.lives = 1; this.back(); }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.safe = Math.max(0, this.safe - dt); this.hop = Math.max(0, this.hop - dt * 6); for (const l of this.lanes) l.at += l.v * dt;
    if ((pad.dx || pad.dy) && this.hop < 0.5) { const d: Dir = pad.dy ? [0, pad.dy] : [pad.dx, 0]; this.face = d; this.x = clamp(this.x + d[0], 0, 15); this.y = clamp(this.y + d[1], 0, 11); this.hop = 1; if (this.y < this.best) { this.best = this.y; this.score += 10; } }
    if (this.y === 0) { const i = this.homes.findIndex((_, n) => Math.abs(this.x - (1.1 + n * 3.2)) < 1.0); if (i >= 0 && !this.homes[i]) { this.homes[i] = true; this.score += 50; this.pops.say(this.x * CW, 60, 'Home! +50'); this.pops.pop(this.x * CW + 20, 24, '#ffd23f', 18); if (this.homes.every(Boolean)) { this.score += 200; this.pops.say(W / 2, H / 2, 'Everyone is home! +200'); this.next(); } else this.back(); } else { this.y = 1; this.hop = 0.6; } return; }
    const l = this.lanes.find((q) => q.y === this.y); if (!l) return; const on = this.things(l).some((a) => (l.kind === 'river' ? this.x + 0.75 > a && this.x + 0.25 < a + l.len : this.x + 0.8 > a && this.x + 0.2 < a + l.len));
    if (l.kind === 'road') { if (on) this.oops('#58d68d'); } else if (on) { this.x += l.v * dt; if (this.x < -0.8 || this.x > 15.8) this.oops('#7fd8ff'); } else if (this.hop < 0.3) this.oops('#7fd8ff');
  }
  draw(g: CanvasRenderingContext2D) {
    g.fillStyle = '#3f9a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f7fd0'; g.fillRect(0, RH, W, RH * 4); g.fillStyle = '#ffffff22'; for (let i = 0; i < 26; i++) g.fillRect(((i * 97 + this.t * 20 * (i % 2 ? 1 : -1)) % (W + 60) + W + 60) % (W + 60) - 30, RH + 8 + (i % 8) * 20, 30, 3); g.fillStyle = '#4a4a5e'; g.fillRect(0, RH * 6, W, RH * 4); g.fillStyle = '#ffffff66'; for (let r = 7; r < 10; r++) for (let x = 0; x < W; x += 50) g.fillRect(x, r * RH - 2, 26, 3); g.fillStyle = '#8a6ad0'; for (const r of [5, 10, 11]) g.fillRect(0, r * RH, W, RH);
    this.homes.forEach((h, i) => { const x = (1.1 + i * 3.2) * CW; rounded(g, x - 10, 3, 60, 36, 10, '#ffd9a0'); g.fillStyle = '#c0503a'; g.beginPath(); g.moveTo(x - 16, 12); g.lineTo(x + 20, -14); g.lineTo(x + 56, 12); g.fill(); if (h) monster(g, x + 20, 24, 12, '#58d68d', { top: 'ears' }); else { g.fillStyle = '#6a3a28'; g.beginPath(); g.arc(x + 20, 38, 13, Math.PI, 0); g.fill(); } });
    for (const l of this.lanes) for (const a of this.things(l)) { const x = a * CW, y = l.y * RH; if (l.kind === 'river') { rounded(g, x, y + 5, l.len * CW, RH - 10, 14, l.c); g.fillStyle = '#ffffff30'; g.fillRect(x + 14, y + 12, l.len * CW - 28, 3); } else { rounded(g, x + 2, y + 5, l.len * CW - 4, RH - 12, 12, l.c); g.fillStyle = '#1b1533'; for (const q of [0.18, 0.82]) { g.beginPath(); g.arc(x + l.len * CW * q, y + RH - 6, 6, 0, TAU); g.fill(); } rounded(g, x + l.len * CW * (l.v > 0 ? 0.55 : 0.15), y + 9, l.len * CW * 0.3, 13, 5, '#d8f0ff'); } }
    if (!this.over) monster(g, this.x * CW + CW / 2, this.y * RH + RH / 2 - Math.sin(this.hop * Math.PI) * 12, 15, '#58d68d', { top: 'ears', look: this.face, squash: this.hop > 0.7 ? 0.5 : 0 }); this.pops.draw(g);
  }
  private wait = 0;
  bot() { if (this.t < this.wait) return {}; this.wait = this.t + rnd(0.25, 0.8); const l = this.lanes.find((q) => q.y === this.y - 1); if (l) { const on = this.things(l).some((a) => this.x + 1 > a - (l.kind === 'road' ? 1.4 : -0.6) && this.x < a + l.len + (l.kind === 'road' ? 1.4 : -0.8)); if (on !== (l.kind === 'river')) return Math.random() < 0.2 ? { dx: pick([-1, 1]) } : {}; } return { dy: -1 }; }
}

// ---------- Slime Snake ----------
const SN = 32, SX = 20, SY = 15, FOOD = ['🍎', '🍓', '🍌', '🧁', '🍪', '🍇', '🍕', '🥕'];
class Slime implements Play {
  score = 0; over = false; lives = 3; private body: [number, number][] = []; private d: Dir = [1, 0]; private turns: Dir[] = []; private grow = 0; private u = 0; private food: { x: number; y: number; s: string }[] = []; private t = 0; private pops = new Pops();
  constructor(private easy: boolean) { this.start(4); while (this.food.length < 3) this.feed(); }
  private start(n: number) { this.body = Array.from({ length: n }, (_, i) => [8 - i, 7]); this.d = [1, 0]; this.turns = []; this.grow = 0; this.u = -4; }
  private feed() { for (let i = 0; i < 60; i++) { const x = (rnd(1, SX - 1)) | 0, y = (rnd(1, SY - 1)) | 0; if (this.body.some((b) => b[0] === x && b[1] === y) || this.food.some((f) => f.x === x && f.y === y)) continue; this.food.push({ x, y, s: pick(FOOD) }); return; } }
  revive() { this.over = false; this.lives = 1; this.start(Math.min(8, this.body.length)); }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); const w: Dir | null = pad.dx ? [pad.dx, 0] : pad.dy ? [0, pad.dy] : null, last = this.turns.at(-1) ?? this.d; if (w && this.turns.length < 2 && !same(w, last) && !same(w, [-last[0], -last[1]])) this.turns.push(w);
    this.u += dt * Math.min(this.easy ? 8 : 12, (this.easy ? 5 : 7) + this.score * 0.01); if (this.u < 1) return; this.u -= 1; this.d = this.turns.shift() ?? this.d; const n: [number, number] = [(this.body[0][0] + this.d[0] + SX) % SX, (this.body[0][1] + this.d[1] + SY) % SY];
    if (this.body.slice(0, -1).some((b) => b[0] === n[0] && b[1] === n[1])) { for (const b of this.body) this.pops.pop(b[0] * SN + 16, b[1] * SN + 16, '#58d68d', 4); if (--this.lives <= 0) this.over = true; else this.start(Math.max(4, this.body.length >> 1)); return; }
    this.body.unshift(n); if (this.grow) this.grow--; else this.body.pop(); const f = this.food.findIndex((q) => q.x === n[0] && q.y === n[1]); if (f >= 0) { this.food.splice(f, 1); this.grow += 2; this.score += 10; this.pops.say(n[0] * SN + 16, n[1] * SN, '+10'); this.pops.pop(n[0] * SN + 16, n[1] * SN + 16, '#ffd23f', 8); this.feed(); }
  }
  draw(g: CanvasRenderingContext2D) {
    for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) { g.fillStyle = (x + y) % 2 ? '#c7ec9a' : '#b9e388'; g.fillRect(x * SN, y * SN, SN, SN); } for (const f of this.food) { g.font = '26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(f.s, f.x * SN + 16, f.y * SN + 18 + Math.sin(this.t * 4 + f.x) * 2); }
    for (let i = this.body.length - 1; i > 0; i--) { const [x, y] = this.body[i], [a, b] = this.body[i - 1]; g.fillStyle = i % 2 ? '#8a5cf0' : '#a884ff'; const r = 14 - (i > this.body.length - 4 ? (4 - (this.body.length - i)) * 2 : 0); if (Math.abs(a - x) + Math.abs(b - y) === 1) { g.beginPath(); g.arc((x + a) * SN / 2 + 16, (y + b) * SN / 2 + 16, r, 0, TAU); g.fill(); } g.beginPath(); g.arc(x * SN + 16, y * SN + 16, r, 0, TAU); g.fill(); }
    const [hx, hy] = this.body[0]; monster(g, hx * SN + 16, hy * SN + 16, 18, '#8a5cf0', { look: this.d, mouth: 0.2 + Math.abs(Math.sin(this.t * 6)) * 0.2 }); this.pops.draw(g);
  }
  bot() { const [x, y] = this.body[0], f = [...this.food].sort((a, b) => Math.abs(a.x - x) + Math.abs(a.y - y) - Math.abs(b.x - x) - Math.abs(b.y - y))[0], free = (d: Dir) => !this.body.some((b) => b[0] === (x + d[0] + SX) % SX && b[1] === (y + d[1] + SY) % SY), o = DIRS.filter((d) => !same(d, [-this.d[0], -this.d[1]]) && free(d)).sort((a, b) => Math.abs(f.x - x - a[0]) + Math.abs(f.y - y - a[1]) - Math.abs(f.x - x - b[0]) - Math.abs(f.y - y - b[1]))[0]; return o && !same(o, this.d) ? { dx: o[0], dy: o[1] } : {}; }
}

// ---------- Star Zapper ----------
class Zapper implements Play {
  score = 0; over = false; lives = 3; private x = W / 2; private foes: { x: number; y: number; hp: number; c: string; e: number; ph: number }[] = []; private shots: { x: number; y: number; vx: number }[] = []; private goo: { x: number; y: number }[] = []; private gifts: { x: number; y: number }[] = []; private cool = 0; private wave = 0; private dir = 1; private safe = 1; private three = 0; private t = 0; private pops = new Pops(); private stars = Array.from({ length: 60 }, () => ({ x: rnd(0, W), y: rnd(0, H), v: rnd(20, 90) }));
  constructor(private easy: boolean) { this.next(); }
  private next() { this.wave++; const boss = this.wave % 4 === 0; if (boss) this.foes = [{ x: W / 2, y: 90, hp: this.easy ? 14 : 24, c: '#ff5d73', e: 3, ph: 0 }]; else for (let r = 0; r < Math.min(4, 2 + (this.wave >> 1)); r++) for (let i = 0; i < 7; i++) this.foes.push({ x: 110 + i * 70, y: 54 + r * 46, hp: 1, c: COLORS[(r + this.wave) % 8], e: 1 + (r % 3), ph: i * 0.6 + r }); }
  revive() { this.over = false; this.lives = 1; this.safe = 2.5; this.goo = []; for (const f of this.foes) f.y = Math.max(50, f.y - 160); }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.safe = Math.max(0, this.safe - dt); this.cool -= dt; this.three = Math.max(0, this.three - dt); for (const s of this.stars) { s.y += s.v * dt; if (s.y > H) { s.y = 0; s.x = rnd(0, W); } }
    this.x = clamp(pad.mouse ? pad.mouse.x : this.x + pad.x * 400 * dt, 26, W - 26); if ((pad.hold || pad.a || pad.click) && this.cool <= 0) { this.cool = this.easy ? 0.26 : 0.34; for (const v of this.three ? [-90, 0, 90] : [0]) this.shots.push({ x: this.x, y: H - 62, vx: v }); }
    for (const s of this.shots) { s.y -= 520 * dt; s.x += s.vx * dt; } for (const q of this.goo) q.y += (this.easy ? 130 : 190) * dt; for (const q of this.gifts) q.y += 110 * dt;
    const boss = this.foes.length === 1 && this.foes[0].hp > 1, v = (this.easy ? 26 : 40) + this.wave * 5 + (boss ? 70 : (28 - this.foes.length) * 1.6); let turn = false; for (const f of this.foes) { f.x += this.dir * v * dt; if (f.x > W - 34 && this.dir > 0 || f.x < 34 && this.dir < 0) turn = true; } if (turn) { this.dir *= -1; for (const f of this.foes) f.y += boss ? 6 : this.easy ? 9 : 15; }
    if (this.foes.length && Math.random() < dt * (this.easy ? 0.45 : 0.9) * (boss ? 2 : 1)) { const f = pick(this.foes); this.goo.push({ x: f.x, y: f.y + 16 }); }
    for (const s of this.shots) { const f = this.foes.find((q) => Math.hypot(q.x - s.x, q.y - s.y) < (q.hp > 1 || boss ? 46 : 22)); if (!f) continue; s.y = -99; this.pops.pop(s.x, f.y, f.c, 7); if (--f.hp <= 0) { this.foes.splice(this.foes.indexOf(f), 1); const n = boss ? 200 : 10; this.score += n; this.pops.pop(f.x, f.y, f.c, boss ? 60 : 12, boss ? 320 : 160); if (boss) this.pops.say(f.x, f.y, '+200'); if (Math.random() < 0.09) this.gifts.push({ x: f.x, y: f.y }); } } this.shots = this.shots.filter((s) => s.y > -10);
    for (const q of this.gifts) if (Math.hypot(q.x - this.x, q.y - H + 40) < 34) { q.y = 999; this.three = 8; this.pops.say(this.x, H - 80, 'Triple zap!'); } this.gifts = this.gifts.filter((q) => q.y < H + 20);
    if (!this.safe && (this.goo.some((q) => Math.hypot(q.x - this.x, q.y - H + 40) < 24) || this.foes.some((f) => f.y > H - 90))) { this.pops.pop(this.x, H - 40, '#7fd8ff', 30); this.goo = []; for (const f of this.foes) f.y = Math.max(50, f.y - 120); this.safe = 2; if (--this.lives <= 0) this.over = true; } this.goo = this.goo.filter((q) => q.y < H + 20); if (!this.foes.length) this.next();
  }
  draw(g: CanvasRenderingContext2D) {
    sky(g, '#0a0a2a', '#2a1450'); g.fillStyle = '#fff'; for (const s of this.stars) { g.globalAlpha = s.v / 100; g.fillRect(s.x, s.y, 2.5, 2.5); } g.globalAlpha = 1; for (const s of this.shots) { rounded(g, s.x - 3, s.y - 10, 6, 20, 3, '#9ff5ff'); } for (const q of this.goo) { g.fillStyle = '#9be15d'; g.beginPath(); g.arc(q.x, q.y, 8, 0, TAU); g.fill(); g.beginPath(); g.moveTo(q.x - 6, q.y - 4); g.lineTo(q.x, q.y - 18); g.lineTo(q.x + 6, q.y - 4); g.fill(); } for (const q of this.gifts) { g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('🎁', q.x, q.y); }
    const boss = this.wave % 4 === 0; for (const f of this.foes) monster(g, f.x, f.y + Math.sin(this.t * 3 + f.ph) * 4, boss ? 44 : 18, f.c, { eyes: f.e, look: [clamp((this.x - f.x) / 200, -1, 1), 0.6], mouth: boss ? 0.4 : 0.2 });
    if (!this.safe || Math.sin(this.t * 18) > 0) { const x = this.x, y = H - 40; g.fillStyle = '#ff8a3c'; g.beginPath(); g.moveTo(x - 8, y + 16); g.lineTo(x, y + 30 + Math.sin(this.t * 40) * 6); g.lineTo(x + 8, y + 16); g.fill(); g.fillStyle = '#4db8ff'; g.beginPath(); g.moveTo(x - 28, y + 18); g.lineTo(x, y - 26); g.lineTo(x + 28, y + 18); g.fill(); g.fillStyle = '#e8f6ff'; g.beginPath(); g.ellipse(x, y, 11, 20, 0, 0, TAU); g.fill(); monster(g, x, y - 3, 8, '#ffd23f', { eyes: 1, top: 'none' }); } this.pops.draw(g);
  }
  bot() { const f = [...this.foes].sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0]; return { x: f ? clamp((f.x - this.x) / 30, -1, 1) : 0, hold: true }; }
}

// ---------- Cloud Jump ----------
class Clouds implements Play {
  score = 0; over = false; lives = 3; private x = W / 2; private y = 0; private vy = 0; private top = 0; private pads: { x: number; y: number; k: 'cloud' | 'spring' | 'thin' | 'move'; gone: number; ph: number }[] = []; private stars: { x: number; y: number }[] = []; private made = 0; private t = 0; private face = 1; private sq = 0; private pops = new Pops();
  constructor(private easy: boolean) { this.pads.push({ x: W / 2, y: -20, k: 'cloud', gone: 0, ph: 0 }); this.fill(); this.vy = 620; }
  private fill() { while (this.made < this.top + 700) { this.made += this.easy ? rnd(52, 78) : rnd(66, 104); const q = Math.random(), hard = Math.min(0.5, this.made / 9000); this.pads.push({ x: rnd(60, W - 60), y: this.made, k: q < 0.09 ? 'spring' : q < 0.09 + hard * 0.5 ? 'thin' : q < 0.09 + hard ? 'move' : 'cloud', gone: 0, ph: rnd(0, 6) }); if (Math.random() < 0.28) this.stars.push({ x: rnd(50, W - 50), y: this.made + 45 }); } }
  revive() { this.over = false; this.lives = 1; this.lift(); }
  private lift() { this.vy = 1050; this.y = this.top - 180; }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.sq = Math.max(0, this.sq - dt * 5); this.vy -= 1250 * dt; const was = this.y; this.y += this.vy * dt; const mx = pad.mouse ? clamp((pad.mouse.x - this.x) / 60, -1, 1) : pad.x; this.x += mx * 390 * dt; if (Math.abs(mx) > 0.2) this.face = Math.sign(mx); if (this.x < -20) this.x = W + 20; if (this.x > W + 20) this.x = -20;
    for (const p of this.pads) { if (p.k === 'move') p.x = W / 2 + Math.sin(this.t * 0.9 + p.ph) * 230; if (p.gone) { p.gone += dt; continue; } if (this.vy < 0 && was >= p.y + 18 && this.y < p.y + 20 && Math.abs(this.x - p.x) < 52) { this.vy = p.k === 'spring' ? 1080 : 690; this.sq = 1; if (p.k === 'thin') p.gone = 0.01; if (p.k === 'spring') this.pops.say(this.x, this.sy(this.y) - 30, 'BOING!'); } }
    for (const s of this.stars) if (Math.hypot(s.x - this.x, s.y - this.y) < 34) { s.y = -999; this.score += 20; this.pops.say(this.x, this.sy(this.y), '+20'); this.pops.pop(this.x, this.sy(this.y), '#ffd23f', 10); }
    if (this.y > this.top) { this.score += Math.floor(this.y / 10) - Math.floor(this.top / 10); this.top = this.y; this.fill(); } this.pads = this.pads.filter((p) => p.y > this.top - 420 && p.gone < 0.5); this.stars = this.stars.filter((s) => s.y > this.top - 420); if (this.y < this.top - 330) { if (--this.lives <= 0) this.over = true; else { this.lift(); this.pops.say(this.x, H - 60, 'Whoosh! Up you go!'); } }
  }
  private sy(y: number) { return H - 260 - (y - this.top); }
  draw(g: CanvasRenderingContext2D) {
    const k = Math.min(1, this.top / 6000), c = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; sky(g, c([90, 180, 255], [20, 12, 70]), c([200, 236, 255], [110, 60, 160]));
    if (k > 0.4) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 157) % W, (i * 83 + this.top * 0.1) % H, 2.5, 2.5); }
    for (const p of this.pads) { const y = this.sy(p.y) + (p.gone ? p.gone * 90 : 0); if (y > H + 30 || y < -30) continue; g.globalAlpha = p.gone ? Math.max(0, 1 - p.gone * 2) : p.k === 'thin' ? 0.65 : 1; g.fillStyle = p.k === 'move' ? '#ffd0ec' : p.k === 'thin' ? '#cfe0ff' : '#ffffff'; for (const [a, b, r] of [[-30, 3, 15], [-10, -4, 19], [14, -2, 18], [33, 4, 13]]) { g.beginPath(); g.arc(p.x + a, y + b, r, 0, TAU); g.fill(); } if (p.k === 'spring') { rounded(g, p.x - 15, y - 24, 30, 10, 5, '#ff5d73'); g.fillStyle = '#b388ff'; g.fillRect(p.x - 10, y - 15, 20, 10); } g.globalAlpha = 1; }
    g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; for (const s of this.stars) g.fillText('⭐', s.x, this.sy(s.y) + Math.sin(this.t * 4 + s.x) * 3); monster(g, this.x, this.sy(this.y) - 2, 21, '#ff9b4a', { eyes: 2, look: [this.face, this.vy > 0 ? -1 : 1], squash: this.sq * 0.7, mouth: this.vy > 0 ? 0.4 : 0.15 }); this.pops.draw(g);
  }
  bot() { const p = this.pads.filter((q) => !q.gone && q.y < this.y - 10 + (this.vy > 0 ? this.vy * this.vy / 2500 : 0)).sort((a, b) => b.y - a.y)[0]; return { x: p ? clamp((p.x - this.x) / 24, -1, 1) : 0 }; }
}

// ---------- Four in a Row ----------
class Four implements Play {
  score = 0; over = false; lives = 1; private b: number[][] = []; private at = 3; private mine = true; private drop: { c: number; r: number; y: number; who: number } | null = null; private think = 0; private line: [number, number][] | null = null; private end = 0; private mood = 0; private t = 0; private tie = false; private pops = new Pops();
  constructor(private easy: boolean) { this.clear(); }
  private clear() { this.b = Array.from({ length: 7 }, () => []); this.mine = this.score % 2 === 0; this.line = null; this.tie = false; this.end = 0; this.think = 0.8; }
  revive() { this.over = false; this.lives = 1; this.clear(); }
  private at4(b: number[][], who: number): [number, number][] | null { for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) for (const [x, y] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 0; while (n < 4 && b[c + x * n]?.[r + y * n] === who) n++; if (n === 4) return [0, 1, 2, 3].map((i) => [c + x * i, r + y * i] as [number, number]); } return null; }
  /** how good the board is for the monster, looking a few moves ahead */
  private look(b: number[][], who: number, deep: number): number { if (this.at4(b, 3 - who)) return -100 - deep; if (!deep) return 0; let best = -999; for (let c = 0; c < 7; c++) if (b[c].length < 6) { b[c].push(who); best = Math.max(best, -this.look(b, 3 - who, deep - 1)); b[c].pop(); } return best === -999 ? 0 : best; }
  private choose() { const smart = this.easy ? [0, 1, 2, 3][Math.min(3, this.score)] : [1, 2, 3, 4][Math.min(3, this.score)], o = [3, 2, 4, 1, 5, 0, 6].filter((c) => this.b[c].length < 6); if (!smart || Math.random() < (this.easy ? 0.3 : 0.12)) return pick(o); let best = -1e9, at = o[0]; for (const c of o) { this.b[c].push(2); const v = -this.look(this.b, 1, smart) - Math.abs(c - 3) * 0.1 + Math.random() * 0.25; this.b[c].pop(); if (v > best) { best = v; at = c; } } return at; }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); this.mood = Math.max(0, this.mood - dt); if (this.end > 0) { this.end -= dt; if (this.end <= 0) { if (this.line && this.b[this.line[0][0]][this.line[0][1]] === 2) { this.lives = 0; this.over = true; } else { if (this.line) this.score++; this.clear(); } } return; }
    const d = this.drop; if (d) { d.y += dt * 13; if (d.y >= 5 - d.r) { this.b[d.c].push(d.who); this.drop = null; this.line = this.at4(this.b, d.who); this.mine = d.who === 2; this.think = rnd(0.5, 1); if (this.line) { this.end = 2.2; this.mood = d.who === 2 ? 3 : 0; if (d.who === 1) this.pops.pop(W / 2, 120, '#ffd23f', 50, 300); } else if (this.b.every((c) => c.length === 6)) { this.end = 2; this.tie = true; } } return; }
    if (!this.mine) { this.think -= dt; if (this.think <= 0) { const c = this.choose(); this.drop = { c, r: this.b[c].length, y: -1, who: 2 }; } return; }
    if (pad.dx) this.at = clamp(this.at + pad.dx, 0, 6); if (pad.mouse) this.at = clamp(Math.floor((pad.mouse.x - 165) / 62), 0, 6); if ((pad.a || pad.click) && this.b[this.at].length < 6) this.drop = { c: this.at, r: this.b[this.at].length, y: -1, who: 1 };
  }
  draw(g: CanvasRenderingContext2D) {
    sky(g, '#ffe0b0', '#f0a870'); const X = 165, Y = 88, S = 62, cx = (c: number) => X + c * S + S / 2, chip = (x: number, y: number, who: number, glow = false) => { g.fillStyle = who === 1 ? '#ffc928' : '#ff4d6d'; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.fill(); g.fillStyle = who === 1 ? '#e8a818' : '#d8324f'; g.beginPath(); g.arc(x, y, 18, 0, TAU); g.fill(); g.fillStyle = '#1b1533'; if (who === 1) for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 6, y - 3, 3, 0, TAU); g.fill(); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 2, 8, 0, TAU); g.fill(); g.fillStyle = '#1b1533'; g.beginPath(); g.arc(x, y - 2, 4, 0, TAU); g.fill(); } if (glow) { g.strokeStyle = Math.sin(this.t * 12) > 0 ? '#fff' : '#ffe14d'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); } };
    if (this.mine && !this.drop && !this.end) { chip(cx(this.at), 54 + Math.sin(this.t * 5) * 4, 1); } if (this.drop) chip(cx(this.drop.c), Y + (this.drop.y + 0.5) * S, this.drop.who);
    g.fillStyle = '#3a6be0'; g.beginPath(); g.roundRect(X - 10, Y - 6, S * 7 + 20, S * 6 + 14, 18); for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { g.moveTo(cx(c) + 25, Y + (r + 0.5) * S); g.arc(cx(c), Y + (r + 0.5) * S, 25, 0, TAU, true); } g.fill('evenodd'); this.b.forEach((c, i) => c.forEach((w, r) => chip(cx(i), Y + (5.5 - r) * S, w, !!this.line?.some((q) => q[0] === i && q[1] === r))));
    monster(g, 78, 250, 52, '#ff4d6d', { eyes: 1, look: [1, this.mine ? 0.2 : Math.sin(this.t * 3)], mouth: this.mood ? 0.45 : this.line ? 0.05 : 0.2, squash: this.mood ? Math.abs(Math.sin(this.t * 10)) * 0.3 : 0 }); text(g, this.end ? (this.tie ? 'A tie! Again!' : this.mood ? 'Ha ha! I win!' : 'You win!') : this.mine ? '' : 'Hmm...', 80, 160, 22, '#5a2a20'); for (let i = 0; i < this.score; i++) text(g, '🏅', 40 + (i % 3) * 36, 340 + Math.floor(i / 3) * 36, 28); this.pops.draw(g);
  }
  bot() { return Math.random() < 0.02 ? { a: true, dx: pick([-1, 0, 1]) } : {}; }
}

// ---------- Monster Match ----------
const WORDS: [string, string][] = [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['pig', '🐷'], ['bus', '🚌'], ['hat', '🎩'], ['bed', '🛏️'], ['fish', '🐟'], ['frog', '🐸'], ['star', '⭐'], ['cake', '🎂'], ['moon', '🌙'], ['tree', '🌳'], ['duck', '🦆'], ['bee', '🐝'], ['book', '📖'], ['ship', '🚢'], ['snail', '🐌'], ['apple', '🍎'], ['crab', '🦀']];
class Match implements Play {
  score = 0; over = false; lives = 6; private cards: { s: string; k: number; up: number; open: boolean; done: boolean }[] = []; private cols = 4; private at = 0; private open: number[] = []; private wait = 0; private round = 0; private t = 0; private pops = new Pops();
  constructor(private easy: boolean) { this.next(); }
  private next() {
    this.round++; const n = Math.min(this.easy ? 6 : 8, (this.easy ? 3 : 4) + this.round - 1); this.cols = n <= 4 ? Math.ceil(n * 2 / 2) : 4; if (n === 3) this.cols = 3; this.lives = Math.min(9, this.lives + (this.round > 1 ? 3 : 0)); this.open = []; this.at = 0; const pairs: [string, string][] = [];
    if (this.easy) pairs.push(...[...WORDS].sort(() => Math.random() - 0.5).slice(0, n)); else { const seen = new Set<number>(); while (pairs.length < n) { const a = 2 + ((Math.random() * 8) | 0), b = 2 + ((Math.random() * 8) | 0); if (seen.has(a * b)) continue; seen.add(a * b); pairs.push([`${a} × ${b}`, String(a * b)]); } }
    this.cards = pairs.flatMap((p, k) => p.map((s) => ({ s, k, up: 1, open: false, done: false }))).sort(() => Math.random() - 0.5); this.wait = -(this.easy ? 2.6 : 3.2);
  }
  revive() { this.over = false; this.lives = 4; }
  private box(i: number) { const rows = Math.ceil(this.cards.length / this.cols), w = Math.min(140, 580 / this.cols), h = Math.min(130, 440 / rows); return { x: W / 2 + ((i % this.cols) - (this.cols - 1) / 2) * w, y: H / 2 + 6 + (Math.floor(i / this.cols) - (rows - 1) / 2) * h, w: w - 12, h: h - 12 }; }
  step(dt: number, pad: Pad) {
    this.t += dt; this.pops.step(dt); const peek = this.wait < 0; for (const c of this.cards) c.up += ((peek || c.open || c.done ? 1 : 0) - c.up) * Math.min(1, dt * 12); if (peek) { this.wait = Math.min(0, this.wait + dt); return; }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; const [a, b] = this.open.map((i) => this.cards[i]); this.open = []; if (!b) { this.next(); return; } a.open = b.open = false; if (this.lives <= 0) this.over = true; } return; }
    const n = this.cards.length; if (pad.dx) this.at = clamp(this.at + pad.dx, 0, n - 1); if (pad.dy) { const q = this.at + pad.dy * this.cols; if (q >= 0 && q < n) this.at = q; } const over = (m: { x: number; y: number } | null) => (m ? this.cards.findIndex((_, i) => { const b = this.box(i); return Math.abs(m.x - b.x) < b.w / 2 && Math.abs(m.y - b.y) < b.h / 2; }) : -1), hit = over(pad.click), hv = over(pad.mouse); if (hit >= 0) this.at = hit; else if (hv >= 0) this.at = hv;
    if ((pad.a || hit >= 0) && !this.cards[this.at].open && !this.cards[this.at].done) { this.cards[this.at].open = true; this.open.push(this.at); if (this.open.length === 2) { const [a, b] = this.open.map((i) => this.cards[i]); if (a.k === b.k) { a.done = b.done = true; this.score++; for (const i of this.open) { const q = this.box(i); this.pops.pop(q.x, q.y, pick(COLORS), 14); } this.open = []; if (this.cards.every((c) => c.done)) { this.wait = 1.1; this.pops.say(W / 2, H / 2, 'All the pairs!'); } } else { this.lives--; this.wait = 1.1; } } }
  }
  draw(g: CanvasRenderingContext2D) {
    sky(g, '#1f7f86', '#2a4a9a'); this.cards.forEach((c, i) => { const b = this.box(i), k = Math.abs(c.up * 2 - 1), face = c.up > 0.5; g.save(); g.translate(b.x, b.y); g.scale(Math.max(0.04, k), 1); if (i === this.at && this.wait === 0) rounded(g, -b.w / 2 - 6, -b.h / 2 - 6, b.w + 12, b.h + 12, 20, '#ffe14d'); rounded(g, -b.w / 2, -b.h / 2, b.w, b.h, 16, face ? (c.done ? '#d6f5d6' : '#fffbef') : COLORS[4]); if (face) { let s = c.s.length > 4 ? 30 : c.s.length > 2 ? 38 : 48; if (this.cards.length > 12) s *= 0.9; text(g, c.s, 0, 3, s, '#23305a'); } else monster(g, 0, 4, Math.min(b.w, b.h) * 0.28, '#8a5cf0', { eyes: 1 + (i % 3), look: [Math.sin(this.t + i), 0] }); g.restore(); }); this.pops.draw(g);
  }
  bot() { return Math.random() < 0.03 ? { a: true, dx: pick([-1, 1]), dy: pick([-1, 0, 1]) } : {}; }
}

export const GAMES: Game[] = [
  { id: 'munch', name: 'Munch Maze', icon: '🍪', color: '#7a5cf0', goals: [400, 1200, 2600], how: 'Eat all the dots. A cookie lets you eat them too!', make: (e) => new Munch(e) },
  { id: 'bricks', name: 'Brick Burp', icon: '🧱', color: '#3a8bff', goals: [200, 600, 1200], how: 'Burp the ball back up. Break every brick!', button: 'Burp', make: (e) => new Bricks(e) },
  { id: 'hop', name: 'Hop Home', icon: '🐸', color: '#3f9a4a', goals: [150, 450, 1000], how: 'Hop over the street. Ride the logs. Get home!', make: (e) => new Hop(e) },
  { id: 'slime', name: 'Slime Snack', icon: '🐍', color: '#9a5cf0', goals: [100, 250, 500], how: 'Eat to grow. Do not bite your tail!', make: (e) => new Slime(e) },
  { id: 'zap', name: 'Star Zapper', icon: '🚀', color: '#e0457a', goals: [300, 900, 1800], how: 'Zap the space monsters. Watch out for goo!', button: 'Zap', make: (e) => new Zapper(e) },
  { id: 'cloud', name: 'Cloud Jump', icon: '☁️', color: '#4aa8f0', goals: [300, 900, 2000], how: 'Lean left and right. Jump up and up!', make: (e) => new Clouds(e) },
  { id: 'four', name: 'Four in a Row', icon: '🔴', color: '#e8793a', goals: [1, 2, 4], how: 'Get 4 yellow in a row before the monster does.', button: 'Drop', make: (e) => new Four(e) },
  { id: 'match', name: 'Monster Match', icon: '🃏', color: '#1f9aa0', goals: [4, 10, 20], how: 'Look well! Then find the two that go together.', button: 'Turn', make: (e) => new Match(e) },
];
export const gameById = (id: string) => GAMES.find((g) => g.id === id)!;
export { NO_PAD };
