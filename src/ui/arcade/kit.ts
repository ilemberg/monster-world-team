// What every arcade game shares: the size of its screen, the buttons it gets, and the little
// monsters it is drawn with. A game only knows this file, so it also runs on the cabinets' own
// screens in the game store, where `bot` plays it.
export const W = 640, H = 480, TAU = Math.PI * 2;

export interface Pad {
  /** the stick or arrow keys, -1..1, down is + */ x: number; y: number;
  /** the same, but only in the moment it is pushed: -1, 0 or 1 */ dx: number; dy: number;
  /** the button, pressed now / held down */ a: boolean; hold: boolean;
  /** the mouse, on the game's own screen; null when it was not clicked */ click: { x: number; y: number } | null;
  /** where the mouse is, once it moved */ mouse: { x: number; y: number } | null;
}
export const NO_PAD: Pad = { x: 0, y: 0, dx: 0, dy: 0, a: false, hold: false, click: null, mouse: null };
export interface Play {
  score: number; over: boolean; /** hearts left */ lives: number;
  step(dt: number, pad: Pad): void;
  draw(g: CanvasRenderingContext2D): void;
  /** one more life after "over" */ revive(): void;
  /** plays by itself on a cabinet's screen */ bot(): Partial<Pad>;
}
export interface Game {
  id: string; name: string; icon: string; color: string;
  /** scores for one, two and three stars */ goals: [number, number, number];
  /** what to do, in a few words */ how: string;
  /** what the button does, if there is one */ button?: string;
  make(easy: boolean): Play;
}

export const rnd = (a: number, b: number) => a + Math.random() * (b - a), pick = <T,>(l: readonly T[]) => l[(Math.random() * l.length) | 0], clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const COLORS = ['#ff5d73', '#ffc928', '#58d68d', '#4db8ff', '#b388ff', '#ff9b4a', '#2ed3c0', '#ff8fd0'];

/** A round monster: one, two or three eyes, looking somewhere. */
export function monster(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, o: { eyes?: number; look?: [number, number]; mouth?: number; top?: 'horns' | 'ears' | 'none'; scared?: boolean; squash?: number } = {}) {
  const { eyes = 2, look = [0, 0], mouth = 0.3, top = 'horns', scared = false, squash = 0 } = o;
  g.save(); g.translate(x, y); g.scale(1 + squash * 0.25, 1 - squash * 0.25);
  g.fillStyle = top === 'horns' ? '#fff0cf' : color;
  if (top !== 'none') for (const s of [-1, 1]) { g.beginPath(); if (top === 'horns') { g.moveTo(s * r * 0.35, -r * 0.8); g.lineTo(s * r * 0.8, -r * 1.35); g.lineTo(s * r * 0.8, -r * 0.5); } else g.arc(s * r * 0.65, -r * 0.8, r * 0.36, 0, TAU); g.fill(); }
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = '#ffffff44'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.55, r * 0.3, r * 0.16, -0.5, 0, TAU); g.fill();
  const er = eyes === 1 ? r * 0.42 : eyes === 2 ? r * 0.3 : r * 0.23;
  for (let i = 0; i < eyes; i++) { const ex = (i - (eyes - 1) / 2) * er * 2.15, ey = -r * 0.18; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill(); g.fillStyle = '#1b1533'; g.beginPath(); g.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.4, er * (scared ? 0.3 : 0.52), 0, TAU); g.fill(); }
  g.fillStyle = '#3a1030'; g.beginPath(); if (scared) { g.lineWidth = r * 0.12; g.strokeStyle = '#3a1030'; g.moveTo(-r * 0.4, r * 0.5); for (let i = 1; i < 5; i++) g.lineTo(-r * 0.4 + i * r * 0.2, r * (i % 2 ? 0.38 : 0.5)); g.stroke(); } else { g.ellipse(0, r * 0.42, r * 0.42, r * Math.max(0.05, mouth), 0, 0, Math.PI); g.fill(); }
  g.restore();
}
export function text(g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center') { g.font = `700 ${size}px Fredoka, system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); }
export function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
export function sky(g: CanvasRenderingContext2D, a: string, b: string) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); }

/** Bits that fly off when something pops, and the points that float up. */
export class Pops {
  private bits: { x: number; y: number; vx: number; vy: number; t: number; c: string; r: number }[] = []; private words: { x: number; y: number; t: number; s: string }[] = [];
  pop(x: number, y: number, c: string, n = 10, v = 160) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), q = rnd(0.3, 1) * v; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: rnd(0.3, 0.7), c, r: rnd(2, 5) }); } }
  say(x: number, y: number, s: string) { this.words.push({ x: clamp(x, 40, W - 40), y: Math.max(24, y), t: 0.9, s }); }
  step(dt: number) { for (const b of this.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; } for (const w of this.words) { w.t -= dt; w.y -= 40 * dt; } this.bits = this.bits.filter((b) => b.t > 0); this.words = this.words.filter((w) => w.t > 0); }
  draw(g: CanvasRenderingContext2D) { for (const b of this.bits) { g.globalAlpha = Math.min(1, b.t * 3); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); } for (const w of this.words) { g.globalAlpha = Math.min(1, w.t * 2); text(g, w.s, w.x, w.y, 24, '#fff6b0'); } g.globalAlpha = 1; }
}
