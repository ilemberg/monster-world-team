// Dresses the child: builds the little person from what it wears (outfit.ts has the list). Hair
// styles, face paint, shirt pictures, skirts, capes, wings, tails and whole costumes are made here.
import * as THREE from 'three';
import { Kit } from '../world/kit';
import { GOOD_COVERS, GOOD_TOPS, goodBack } from './goods';
import { RANK_TOPS, rankBack } from './ranks';
import { accessory, CATALOG, item, type Slot } from './outfit';
import { BOTS, PAINT, botGeos, wearBot, type BotId } from './botSuit';
// @ts-ignore preview code is plain JS
import { makeKid } from '../world/v2/actors.js';
// @ts-ignore preview code is plain JS
import { G as SHARED } from '../world/v2/core.js';

export type Wear = Partial<Record<Slot, string>>;
export const BASE_LOOK = { shirt: 0x2f9bff, pants: 0x39457f, hair: 0x5a3a22, pack: 0xffc928 };
const PI = Math.PI, INK = 0x23263a, GOLD = 0xe0a92e;
/** a costume: its own colours and parts, over whatever else the child wears */
interface Suit { arms?: number; hands?: number; shirt: number; pants: number; shoes: number; pack?: number; print?: string; legs?: string; hat?: string; hood?: string; back?: string; face?: string; glasses?: string; /** a robot suit from Robot Island (botSuit.ts) */ bot?: BotId }
const SUITS: Record<string, Suit> = {
  'suit-dino': { arms: 0x4fb84a, hands: 0x7ed05a, shirt: 0x4fb84a, pants: 0x4fb84a, shoes: 0x2f7f3a, pack: 0x7ed05a, print: 'belly', hood: 'dino', back: 'back-dino' },
  'suit-hero': { arms: 0x2456d6, hands: 0xd9263a, shirt: 0x2456d6, pants: 0xd9263a, shoes: 0xffc928, pack: 0xd9263a, print: 'print-bolt', face: 'face-hero', back: 'back-cape' },
  'suit-royal': { shirt: 0xff8ac8, pants: 0xff8ac8, shoes: 0xe0a92e, pack: 0xffc8e4, print: 'print-heart', legs: 'legs-gown', hood: 'tiara' },
  'suit-ninja': { arms: 0x10121f, hands: 0x2a2f48, shirt: 0x10121f, pants: 0x10121f, shoes: 0x1c2036, pack: 0x8a1530, print: 'belt', hood: 'ninja' },
  'suit-shark': { arms: 0x6f8fae, hands: 0x5a7a9a, shirt: 0x6f8fae, pants: 0x6f8fae, shoes: 0x4a6684, pack: 0x5a7a9a, print: 'belly', hood: 'shark', back: 'tail-shark' },
  'suit-robot': { arms: 0x8a94a6, hands: 0xff8a3c, shirt: 0xaab2c0, pants: 0x8a94a6, shoes: 0x5a6478, pack: 0x5ce1e6, print: 'panel', hood: 'robot' },
  'suit-astro': { arms: 0xc8ccd6, hands: 0xff8a3c, shirt: 0xc8ccd6, pants: 0xc8ccd6, shoes: 0xff8a3c, pack: 0xff8a3c, print: 'panel', hat: 'astro' },
  'suit-pirate': { arms: 0xd4d0c6, shirt: 0xd4d0c6, pants: 0x7a1d2e, shoes: 0x2a2028, pack: 0x7a5236, print: 'print-stripes', hat: 'pirate', hood: 'patch' },
  'suit-bee': { arms: 0x2a2440, shirt: 0xffc928, pants: 0x2a2440, shoes: 0x2a2440, pack: 0xffc928, print: 'bee', hood: 'bee', back: 'back-fairy' },
  // from the mountain caves (world/caves)
  'suit-cave': { shirt: 0xc98a45, pants: 0xc98a45, shoes: 0x7a5236, pack: 0x7a5236, print: 'cave', legs: 'legs-shorts', hat: 'cave-bone' },
  'suit-rex': { arms: 0x8a3f4a, hands: 0xe0c08a, shirt: 0x8a3f4a, pants: 0x8a3f4a, shoes: 0x4a1f38, pack: 0xe0c08a, print: 'belly', hood: 'rex', back: 'back-rex' },
  'suit-yeti': { arms: 0xdce8f2, hands: 0x8fb8d8, shirt: 0xdce8f2, pants: 0xdce8f2, shoes: 0x8fb8d8, pack: 0x8fb8d8, print: 'yeti', hood: 'yeti' },
  // out in space (space.ts), not for sale
  space: { arms: 0xd4dae6, hands: 0xff8a3c, shirt: 0xd4dae6, pants: 0xc8d0de, shoes: 0xe2e6ee, pack: 0xff8a3c, print: 'panel', hood: 'helmet', back: 'none' },
  // the robot suits: only from the robots themselves (world/isles/bots.ts)
  ...Object.fromEntries(BOTS.map((id) => [`bot-${id}`, { arms: PAINT[id].d, hands: PAINT[id].d, shirt: PAINT[id].d, pants: PAINT[id].d, shoes: PAINT[id].d, print: 'print-none', hood: 'bot', back: 'none', bot: id } as Suit])),
  // the superheroes (heroes.ts)
  'hero-zip': { arms: 0x2456d6, hands: 0xffd23f, shirt: 0xffd23f, pants: 0x2456d6, shoes: 0xffd23f, pack: 0x2456d6, print: 'em-zip', face: 'mask-2456d6', hood: 'cowl-zip', back: 'cape-zip' },
  'hero-fire': { arms: 0xb8201f, hands: 0xffb02e, shirt: 0xe8481f, pants: 0xb8201f, shoes: 0xffb02e, pack: 0xb8201f, print: 'em-fire', face: 'mask-7a1010', hood: 'cowl-fire', back: 'cape-fire' },
  'hero-ice': { arms: 0x7fc8f0, hands: 0x3f7fd0, shirt: 0xcdeefb, pants: 0x3f7fd0, shoes: 0xd8ecf6, pack: 0x3f7fd0, print: 'em-ice', face: 'mask-3f7fd0', hood: 'cowl-ice', back: 'cape-ice' },
  'hero-cat': { arms: 0x2a2140, hands: 0x7a4fd0, shirt: 0x33284e, pants: 0x2a2140, shoes: 0x7a4fd0, pack: 0x7a4fd0, print: 'em-cat', face: 'mask-7a4fd0', hood: 'cowl-cat', back: 'cape-bat' },
  'hero-goo': { arms: 0x5fcf3a, hands: 0x2f7a2a, shirt: 0x5fcf3a, pants: 0x2f7a2a, shoes: 0x5fcf3a, pack: 0x2f7a2a, print: 'em-goo', face: 'mask-2f7a2a', hood: 'cowl-goo', back: 'cape-goo' },
  'hero-stink': { arms: 0x9ab03a, hands: 0xe8d9a0, shirt: 0x9ab03a, pants: 0x6b5a34, shoes: 0x4a3c22, pack: 0x6b5a34, print: 'em-stink', face: 'mask-6b5a34', hood: 'cowl-stink', back: 'cape-paper' },
  'hero-bow': { arms: 0xf0c4e4, hands: 0x9b5cff, shirt: 0xe8e0f0, pants: 0xff8ad0, shoes: 0x9b5cff, pack: 0xff8ad0, print: 'em-bow', face: 'mask-9b5cff', hood: 'cowl-bow', back: 'back-rainbow' },
  'hero-nova': { arms: 0x5a2ac8, hands: 0xffd23f, shirt: 0x5a2ac8, pants: 0x2a1a6a, shoes: 0xffd23f, pack: 0x2a1a6a, print: 'em-nova', face: 'mask-2a1a6a', hood: 'cowl-nova', back: 'back-star' },
  // presents for level 50 and level 100 (ranks.ts)
  'suit-captain': { arms: 0x24388a, hands: 0xe8ecf4, shirt: 0x24388a, pants: 0x1a2660, shoes: 0xe0a92e, pack: 0xe0a92e, print: 'captain', hat: 'air-pilot', back: 'back-star' },
  'suit-legend': { arms: 0xe8b030, hands: 0xf4f0ff, shirt: 0xf4f0ff, pants: 0xe8b030, shoes: 0xff4d8d, pack: 0xe8b030, print: 'legend', hat: 'rank-crystal', back: 'cape-legend' },
  'suit-gold': { arms: 0xb8203a, shirt: 0xe0a92e, pants: 0xb8203a, shoes: 0xe0a92e, pack: 0xb8203a, print: 'royal', hat: 'crown', back: 'cape-gold' },
};
/** hats that cover the top of the head, so tall hair must stay down */
const COVERS = ['cap', 'propeller', 'wizard', 'beanie', 'cowboy', 'pirate', 'astro', 'miner', 'fisher', ...GOOD_COVERS, ...RANK_TOPS], FULL = ['dino', 'shark', 'robot', 'ninja', 'bot', 'cowl-zip', 'cowl-fire', 'cowl-ice', 'cowl-cat', 'cowl-goo', 'cowl-stink', 'cowl-bow', 'cowl-nova', 'yeti', 'rex'], TOP = ['crown', 'party', 'halo', 'tophat', 'pearls', 'coil', 'octopus', 'shell', ...GOOD_TOPS];

// ---------- shirts ----------
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** The picture on the shirt. The front of the chest is a quarter of the way along; 1 px is about 3 mm. */
function shirtMap(print: string, color: number): THREE.CanvasTexture | undefined {
  if (print === 'print-stripes') return undefined;
  const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 340, x = c.getContext('2d')!, base = new THREE.Color(color), mix = (to: number, k: number) => '#' + base.clone().lerp(new THREE.Color(to), k).getHexString(), lum = base.r * 0.3 + base.g * 0.6 + base.b * 0.1, pop = lum > 0.42 ? '#2a3358' : '#ffffff';
  x.fillStyle = hex(color); x.fillRect(0, 0, W, H); const fx = 128, fy = 150;
  const star = (cx: number, cy: number, r: number, f: string) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - PI / 2, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); };
  const text = (t: string, s: number, f: string, cy = fy) => { x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = f; x.fillText(t, fx, cy); };
  switch (print) {
    case 'print-star': star(fx, fy, 50, '#ffd23f'); break;
    case 'print-dots': for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) { x.fillStyle = pop; x.beginPath(); x.arc(i * 36.6 + (j % 2) * 18, j * 38 + 14, 8, 0, 7); x.fill(); } break;
    case 'print-heart': x.fillStyle = lum > 0.2 && base.r > base.g * 1.5 ? '#ffffff' : '#ff4d6d'; x.beginPath(); x.moveTo(fx, fy + 40); x.bezierCurveTo(fx - 80, fy - 14, fx - 34, fy - 58, fx, fy - 20); x.bezierCurveTo(fx + 34, fy - 58, fx + 80, fy - 14, fx, fy + 40); x.fill(); break;
    case 'print-bolt': x.fillStyle = '#ffd23f'; x.strokeStyle = '#8a4a00'; x.lineWidth = 5; x.beginPath(); for (const [a, b] of [[10, -56], [-34, 8], [-4, 8], [-14, 56], [34, -14], [4, -14]]) x.lineTo(fx + a, fy + b); x.closePath(); x.stroke(); x.fill(); break;
    case 'print-number': text('8', 104, pop); break;
    case 'print-monster': x.fillStyle = '#9be15d'; x.beginPath(); x.ellipse(fx, fy, 42, 46, 0, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(fx + s * 20, fy - 38); x.lineTo(fx + s * 40, fy - 64); x.lineTo(fx + s * 38, fy - 24); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(fx, fy - 8, 20, 0, 7); x.fill(); x.fillStyle = '#23263a'; x.beginPath(); x.arc(fx, fy - 6, 10, 0, 7); x.fill(); x.fillRect(fx - 20, fy + 20, 40, 10); x.fillStyle = '#fff'; for (const s of [-12, 4]) x.fillRect(fx + s, fy + 20, 7, 7); break;
    case 'print-dino': x.fillStyle = pop === '#ffffff' ? '#ffe14d' : '#2f9e44'; x.beginPath(); x.ellipse(fx - 4, fy + 14, 40, 24, 0, 0, 7); x.fill(); x.fillRect(fx + 18, fy - 40, 17, 50); x.beginPath(); x.ellipse(fx + 34, fy - 42, 22, 13, 0, 0, 7); x.fill(); for (const s of [-26, -6, 14]) x.fillRect(fx + s, fy + 24, 12, 26); x.beginPath(); x.moveTo(fx - 34, fy + 2); x.lineTo(fx - 78, fy + 26); x.lineTo(fx - 32, fy + 28); x.fill(); x.fillStyle = '#23263a'; x.beginPath(); x.arc(fx + 40, fy - 46, 4, 0, 7); x.fill(); break;
    case 'print-checks': for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) if ((i + j) % 2) { x.fillStyle = mix(lum > 0.4 ? 0x000000 : 0xffffff, 0.42); x.fillRect(i * 36.6, j * 38, 36.6, 38); } break;
    case 'print-camo': for (let i = 0; i < 90; i++) { x.fillStyle = [mix(0x000000, 0.35), mix(0x000000, 0.6), mix(0xffffff, 0.3)][i % 3]; x.beginPath(); x.ellipse((i * 97) % W, (i * 53) % H, 18 + (i * 7) % 22, 9 + (i * 5) % 12, i, 0, 7); x.fill(); } break;
    case 'print-rainbow': ['#ff4d4d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((q, i) => { x.fillStyle = q; x.fillRect(0, 70 + i * 26, W, 26); }); break;
    case 'print-galaxy': { const g = x.createLinearGradient(0, 0, W, H); [['#1a1147', 0], ['#5a2a9a', 0.35], ['#c23a9a', 0.55], ['#2a3a9a', 0.75], ['#1a1147', 1]].forEach(([q, k]) => g.addColorStop(k as number, q as string)); x.fillStyle = g; x.fillRect(0, 0, W, H); for (let i = 0; i < 130; i++) { x.fillStyle = i % 5 ? '#ffffff' : '#ffe14d'; const r = 1 + (i % 3); x.fillRect((i * 151) % W, (i * 83) % H, r, r); } star(fx + 26, fy - 30, 14, '#ffe14d'); x.strokeStyle = '#ffb86b'; x.lineWidth = 6; x.fillStyle = '#ff8a3c'; x.beginPath(); x.arc(fx - 14, fy + 14, 24, 0, 7); x.fill(); x.beginPath(); x.ellipse(fx - 14, fy + 14, 42, 11, -0.4, 0, 7); x.stroke(); break; }
    case 'print-bones': x.fillStyle = '#23263a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e8e4d8'; x.lineCap = 'round'; x.lineWidth = 10; x.beginPath(); x.moveTo(fx, fy - 52); x.lineTo(fx, fy + 62); x.stroke(); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(fx + s * 6, fy - 40 + i * 24); x.quadraticCurveTo(fx + s * 48, fy - 44 + i * 24, fx + s * (50 - i * 5), fy - 18 + i * 24); x.stroke(); } break;
    case 'belly': x.fillStyle = mix(0xfff2d0, 0.72); x.beginPath(); x.ellipse(fx, 185, 62, 105, 0, 0, 7); x.fill(); x.strokeStyle = mix(0x000000, 0.12); x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(fx - 46, 120 + i * 32); x.lineTo(fx + 46, 120 + i * 32); x.stroke(); } break;
    case 'belt': x.fillStyle = '#b8203a'; x.fillRect(0, 226, W, 26); x.fillRect(fx + 10, 226, 14, 74); x.fillRect(fx - 12, 226, 14, 60); x.strokeStyle = '#5a6080'; x.lineWidth = 9; x.beginPath(); x.moveTo(fx - 60, 40); x.lineTo(fx + 26, 222); x.moveTo(fx + 60, 40); x.lineTo(fx - 8, 176); x.stroke(); break;
    case 'panel': x.fillStyle = '#3a4258'; x.fillRect(fx - 48, fy - 34, 96, 74); ['#ff5d5d', '#ffd23f', '#4fd06a', '#5ce1ff', '#ff7ab8', '#b388ff'].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.arc(fx - 30 + (i % 3) * 30, fy - 14 + Math.floor(i / 3) * 32, 10, 0, 7); x.fill(); }); x.strokeStyle = mix(0x000000, 0.35); x.lineWidth = 4; x.strokeRect(fx - 74, fy - 62, 148, 132); break;
    case 'bee': x.fillStyle = '#2a2440'; for (let i = 0; i < 4; i++) x.fillRect(0, 70 + i * 62, W, 31); break;
    case 'em-zip': case 'em-fire': case 'em-ice': case 'em-cat': case 'em-goo': case 'em-stink': case 'em-bow': case 'em-nova': emblem(x, print.slice(3), fx, fy, W, H); break;
    case 'cave': for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { x.fillStyle = (i + j) % 3 ? '#5a3418' : '#7a4a22'; x.beginPath(); x.ellipse(i * 57 + (j % 2) * 28 + (i * 7) % 13, j * 50 + 22 + (i * 11) % 17, 15 + (i * 5 + j) % 9, 11 + (i + j * 3) % 6, i + j, 0, 7); x.fill(); } x.fillStyle = '#e8d8b0'; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(i * 20, 0); x.lineTo(i * 20 + 20, 0); x.lineTo(i * 20 + 10, 26); x.fill(); } break;
    case 'yeti': x.strokeStyle = '#b8cede'; x.lineWidth = 5; x.lineCap = 'round'; for (let j = 0; j < 9; j++) for (let i = 0; i < 18; i++) { const a = i * 29 + (j % 2) * 14, b = j * 40 + 8; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 4, b + 13, a + 11, b + 20); x.stroke(); } x.fillStyle = '#a8cbe2'; x.beginPath(); x.ellipse(fx, 190, 56, 84, 0, 0, 7); x.fill(); break;
    case 'captain': for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(fx + s * 20, 84 + i * 40, 7, 0, 7); x.fill(); } x.fillStyle = '#ffd23f'; x.fillRect(0, 262, W, 24); star(fx + 44, 108, 20, '#ffffff'); for (const s of [-1, 1]) { x.fillStyle = '#ffd23f'; x.fillRect(fx + s * 66 - 22, 26, 44, 12); } break;
    case 'legend': { const g = x.createLinearGradient(fx - 70, 0, fx + 70, 0); ['#ff4d6d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((c, i) => g.addColorStop(i / 5, c)); x.fillStyle = g; x.fillRect(0, 226, W, 34); x.fillRect(fx - 60, fy - 60, 120, 120); star(fx, fy, 56, '#ffffff'); star(fx, fy, 36, '#ffd23f'); break; }
    case 'royal': x.fillStyle = '#b8203a'; x.fillRect(fx - 26, 0, 52, H); x.fillStyle = '#ffe9a8'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(fx, 70 + i * 42, 8, 0, 7); x.fill(); } break;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
}

/** a hero's sign on a round badge, and the hero belt */
const EM: Record<string, [string, string, string]> = { zip: ['#2456d6', '#ffffff', '#ffd23f'], fire: ['#ffd23f', '#7a1010', '#ff5a1f'], ice: ['#ffffff', '#3f7fd0', '#3f9ff0'], cat: ['#7a4fd0', '#1a1428', '#ffffff'], goo: ['#2f7a2a', '#d8ffb0', '#9bff5a'], stink: ['#6b5a34', '#e8d9a0', '#d6f07a'], bow: ['#ffffff', '#9b5cff', '#ff5ca8'], nova: ['#ffd23f', '#2a1a6a', '#5a2ac8'] };
export function emblem(x: CanvasRenderingContext2D, id: string, cx: number, cy: number, W = 0, H = 0, r = 56) {
  const [bg, rim, ink] = EM[id], k = r / 56, dot = (a: number, b: number, q: number, f = ink) => { x.fillStyle = f; x.beginPath(); x.arc(cx + a * k, cy + b * k, q * k, 0, 7); x.fill(); }, poly = (p: number[][], f = ink) => { x.fillStyle = f; x.beginPath(); for (const [a, b] of p) x.lineTo(cx + a * k, cy + b * k); x.fill(); };
  if (W) { x.fillStyle = rim; x.fillRect(0, H - 52, W, 26); x.fillStyle = ink; x.fillRect(cx - 24, H - 58, 48, 38); }
  dot(0, 0, 56, rim); dot(0, 0, 49, bg);
  if (id === 'zip') poly([[12, -44], [-26, 6], [-3, 6], [-12, 44], [26, -10], [4, -10]]);
  else if (id === 'fire') { const fl = (s: number, f: string) => { x.fillStyle = f; x.beginPath(); x.moveTo(cx, cy + 36 * k); x.bezierCurveTo(cx - 44 * s * k, cy + 34 * k, cx - 30 * s * k, cy - 8 * k, cx - 12 * s * k, cy - (12 * s) * k); x.bezierCurveTo(cx - 12 * s * k, cy + 2 * k, cx - 2 * k, cy - 20 * s * k, cx + 4 * k, cy - 44 * s * k); x.bezierCurveTo(cx + 14 * s * k, cy - 18 * k, cx + 48 * s * k, cy + 30 * k, cx, cy + 36 * k); x.fill(); }; fl(1, ink); fl(0.5, '#fff2b0'); }
  else if (id === 'ice') { x.strokeStyle = ink; x.lineWidth = 7 * k; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), s = Math.sin(a), l = (u: number, v: number) => x.lineTo(cx + (c * u - s * v) * k, cy + (s * u + c * v) * k); x.beginPath(); l(0, 0); l(38, 0); x.stroke(); x.beginPath(); l(34, -12); l(23, 0); l(34, 12); x.stroke(); } }
  else if (id === 'cat') { x.fillStyle = ink; x.beginPath(); x.ellipse(cx, cy + 14 * k, 21 * k, 17 * k, 0, 0, 7); x.fill(); for (const [a, b] of [[-26, -6], [-9, -22], [9, -22], [26, -6]]) dot(a, b, 9); }
  else if (id === 'goo') { poly([[0, -42], [-22, 2], [22, 2]]); dot(0, 12, 24); dot(-8, 8, 8, '#ffffff'); dot(9, 8, 8, '#ffffff'); dot(-8, 9, 4, '#1c3a18'); dot(9, 9, 4, '#1c3a18'); }
  else if (id === 'stink') { for (const [a, b, q] of [[-18, 8, 17], [4, 12, 19], [20, 4, 14], [-4, -8, 18]]) dot(a, b, q); x.strokeStyle = ink; x.lineWidth = 5 * k; for (const a of [-16, 2, 20]) { x.beginPath(); x.moveTo(cx + a * k, cy - 22 * k); x.quadraticCurveTo(cx + (a + 9) * k, cy - 30 * k, cx + a * k, cy - 38 * k); x.stroke(); } }
  else if (id === 'bow') ['#ff4d4d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 6.5 * k; x.beginPath(); x.arc(cx, cy + 20 * k, (42 - i * 6) * k, PI, PI * 2); x.stroke(); });
  else { x.fillStyle = ink; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - PI / 2, q = (i % 2 ? 18 : 42) * k; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); }
}

// ---------- hair ----------
/** Hair on top of (or in place of) the short cap. `low`: under a hat, only what hangs down. */
function hairPiece(style: string, color: number, low: boolean): { m: THREE.Mesh | null; cap: boolean; tufts: boolean } {
  const k = new Kit(); let cap = true, tufts = true, n = 0; const ball = (r: number, x: number, y: number, z: number, o = {}, c = color) => { n++; k.ball(r, c, x, y, z, o); };
  const curls = (cols: number[]) => { for (let i = 0; i < 64; i++) { const y = 1 - (i / 63) * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.35 && y < 0.62 || z > -0.1 && y < -0.1 || (low && y > 0.1)) continue; ball(0.15 + (i % 3) * 0.015, x * 0.5, y * 0.52 + 0.02, z * 0.48 - 0.03, {}, cols[i % cols.length]); } tufts = false; };
  switch (style) {
    case 'style-long': ball(0.5, 0, -0.16, -0.18, { sy: 0.92, sz: 0.66 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ball(0.13 - i * 0.012, s * (0.43 + i * 0.012), -0.08 - i * 0.14, 0.02 - i * 0.015, { sz: 0.9 }); break;
    case 'style-bob': ball(0.53, 0, -0.08, -0.1, { sy: 0.8, sz: 0.84 }); for (const s of [-1, 1]) ball(0.15, s * 0.45, -0.28, 0.06, { sy: 1.25 }); break;
    case 'style-pony': ball(0.09, 0, 0.3, -0.45, {}, 0xff5ca8); for (let i = 0; i < 7; i++) ball(0.16 - Math.abs(i - 2) * 0.018, Math.sin(i) * 0.02, 0.3 - i * 0.13, -0.55 - Math.sin(i * 0.5) * 0.1, { sy: 1.2 }); break;
    case 'style-pigtails': for (const s of [-1, 1]) { ball(0.085, s * 0.47, 0.12, -0.08, {}, 0xff5ca8); for (let i = 0; i < 6; i++) ball(0.14 - Math.abs(i - 1.5) * 0.017, s * (0.58 + Math.sin(i * 0.6) * 0.07), 0.08 - i * 0.12, -0.08, { sy: 1.2 }); } break;
    case 'style-braids': for (const s of [-1, 1]) for (let i = 0; i < 8; i++) ball(i === 7 ? 0.05 : 0.085, s * (0.46 + (i % 2) * 0.03), -0.02 - i * 0.115, 0.02, { sx: 1.1 }, i === 6 ? 0x5ce1e6 : color); break;
    case 'style-buns': if (!low) for (const s of [-1, 1]) { ball(0.2, s * 0.3, 0.46, -0.1); k.add(new THREE.TorusGeometry(0.15, 0.035, 8, 20), 0xff5ca8, s * 0.24, 0.36, -0.08, { rx: PI / 2, rz: s * 0.5 }); } break;
    case 'style-flat': if (!low) { n++; k.cyl(0.42, 0.4, 0.34, color, 0, 0.42, -0.03, {}, 24); tufts = false; } break;
    case 'style-mohawk': cap = low; tufts = false; if (!low) for (let i = 0; i < 9; i++) { const a = -0.55 + i * 0.29; n++; k.cone(0.12, 0.42 - Math.abs(i - 3) * 0.02, color, 0, Math.cos(a) * 0.56, -Math.sin(a) * 0.54 + 0.02, { rx: -a, sx: 0.55 }, 10); } break;
    case 'style-curly': curls([color]); break;
    case 'style-rainbow': curls([0xff4d4d, 0xff9a3c, 0xffe14d, 0x4fd06a, 0x3d8bff, 0x9b5cff]); break;
    case 'style-flame': tufts = false; if (!low) for (let i = 0; i < 26; i++) { const y = 1 - (i / 25) * 1.05, r = Math.sqrt(1 - y * y), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.45 && y < 0.6) continue; n++; k.cone(0.13, 0.42 + (i % 3) * 0.1, [0xff5a1f, 0xff8a1f, 0xffc928][i % 3], x * 0.42, y * 0.46 + 0.14, z * 0.4 - 0.05, { rx: z * 0.7 - 0.2, rz: -x * 0.7 }, 8); } break;
    case 'style-bald': cap = tufts = false; break;
  }
  if (!n) return { m: null, cap, tufts };
  const m = new THREE.Mesh(k.geo(), style === 'style-flame' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0xff6a1f, emissiveIntensity: 0.55 }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })); m.castShadow = true; return { m, cap, tufts };
}

// ---------- faces ----------
/** Face paint: a picture just over the skin. x: 0 is the middle, y: 0 is eye height, both in cm-like units (eyes sit at 76). */
function facePiece(id: string, hair: number): THREE.Object3D | null {
  const g = new THREE.Group(), k = new Kit(); let solid = 0;
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d')!; x.translate(256, 161); let paint = true;
  const dot = (a: number, b: number, r: number, f: string, ry = r) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, r, ry, 0, 0, 7); x.fill(); };
  const tri = (p: number[], f: string) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.fill(); };
  const heart = (a: number, b: number, s: number, f: string) => { x.fillStyle = f; x.beginPath(); x.moveTo(a, b + s); x.bezierCurveTo(a - s * 1.9, b - s * 0.3, a - s * 0.8, b - s * 1.4, a, b - s * 0.5); x.bezierCurveTo(a + s * 0.8, b - s * 1.4, a + s * 1.9, b - s * 0.3, a, b + s); x.fill(); };
  const maskC = id.startsWith('mask-') ? '#' + id.slice(5) : '#d9263a'; if (id.startsWith('mask-')) id = 'face-hero';
  switch (id) {
    case 'face-freckles': for (const s of [-1, 1]) for (const [a, b] of [[88, 62], [108, 54], [126, 66], [100, 78], [120, 82], [140, 56]]) dot(s * a, b, 5, '#9a5a30cc'); for (const a of [-14, 0, 14]) dot(a, 30 + Math.abs(a) * 0.3, 4, '#9a5a30cc'); break;
    case 'face-hearts': for (const s of [-1, 1]) heart(s * 118, 70, 19, '#ff3b6b'); break;
    case 'face-star': { const st = (cx: number, r: number, f: string) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - PI / 2, q = i % 2 ? r * 0.48 : r; x.lineTo(cx + Math.cos(a) * q, Math.sin(a) * q + 2); } x.fill(); }; st(76, 92, '#23305a'); st(76, 80, '#ffd23f'); break; }
    case 'face-cat': tri([-15, 26, 15, 26, 0, 46], '#ff7ab8'); x.strokeStyle = '#23263a'; x.lineWidth = 7; x.lineCap = 'round'; for (const s of [-1, 1]) for (const b of [-1, 0, 1]) { x.beginPath(); x.moveTo(s * 72, 62 + b * 14); x.lineTo(s * 168, 58 + b * 30); x.stroke(); } for (const s of [-1, 1]) tri([s * 40, -70, s * 120, -108, s * 128, -58], '#23263a'); break;
    case 'face-tiger': dot(0, 40, 235, '#ff8a1fdd', 215); dot(0, 92, 74, '#fff6e6', 52); for (const s of [-1, 1]) { dot(s * 78, -46, 40, '#fff6e6', 26); for (const [b, l] of [[0, 78], [44, 92], [88, 80], [128, 56]]) tri([s * 214, b - 14, s * (214 - l), b + 6, s * 214, b + 16], '#23263a'); tri([s * 14, -140, s * 34, -140, s * 26, -74], '#23263a'); tri([s * 60, -140, s * 80, -140, s * 64, -88], '#23263a'); } tri([-9, -140, 9, -140, 0, -60], '#23263a'); tri([-16, 28, 16, 28, 0, 50], '#ff5c8a'); break;
    case 'face-butterfly': for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.fillStyle = '#23305a'; x.beginPath(); x.moveTo(12, 10); x.bezierCurveTo(30, -150, 210, -130, 176, -14); x.bezierCurveTo(200, 80, 80, 130, 12, 20); x.fill(); x.fillStyle = '#ff7ac8'; x.beginPath(); x.moveTo(22, 2); x.bezierCurveTo(40, -128, 192, -112, 160, -18); x.bezierCurveTo(120, -2, 60, 4, 22, 2); x.fill(); x.fillStyle = '#5ce1ff'; x.beginPath(); x.moveTo(24, 16); x.bezierCurveTo(70, 14, 130, 8, 162, 4); x.bezierCurveTo(172, 66, 76, 106, 24, 16); x.fill(); dot(134, -62, 15, '#ffe14d'); dot(120, 44, 10, '#ffe14d'); x.restore(); } dot(0, 4, 9, '#23305a', 48); break;
    case 'face-hero': x.fillStyle = maskC; x.beginPath(); x.moveTo(0, -30); x.bezierCurveTo(60, -84, 170, -76, 236, -52); x.lineTo(236, 22); x.bezierCurveTo(150, 80, 50, 66, 0, 26); x.bezierCurveTo(-50, 66, -150, 80, -236, 22); x.lineTo(-236, -52); x.bezierCurveTo(-170, -76, -60, -84, 0, -30); x.fill(); x.lineWidth = 7; x.strokeStyle = maskC === '#d9263a' ? '#7a0f1e' : 'rgba(0,0,0,.45)'; x.stroke(); break;
    case 'face-rainbow': for (const s of [-1, 1]) ['#ff4d4d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((q, i) => { x.strokeStyle = q; x.lineWidth = 9; x.beginPath(); x.arc(s * 130, 96, 64 - i * 9, PI, PI * 2); x.stroke(); }); break;
    case 'face-clown': dot(0, 108, 84, '#fff6ee', 48); for (const s of [-1, 1]) { dot(s * 76, -8, 50, '#fff6ee', 74); dot(s * 128, 66, 24, '#ff5d73'); tri([s * 62, -76, s * 90, -76, s * 76, -112], '#3d8bff'); } x.strokeStyle = '#ff3b4e'; x.lineWidth = 12; x.beginPath(); x.arc(0, 84, 62, 0.35, PI - 0.35); x.stroke(); solid++; k.ball(0.1, 0xff3b3b, 0, -0.05, 0.47); break;
    case 'face-monster': dot(0, 40, 240, '#6cc24add', 220); for (const [a, b, r] of [[-150, -60, 20], [140, 100, 24], [-120, 110, 16], [40, -110, 18], [160, -40, 13]]) dot(a, b, r, '#4a9a34'); x.strokeStyle = '#23263a'; x.lineWidth = 6; x.beginPath(); x.moveTo(90, -120); x.lineTo(150, -70); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(94 + i * 15, -100 + i * 8 - 14); x.lineTo(84 + i * 15, -100 + i * 13 + 14); x.stroke(); } for (const s of [-1, 1]) { solid++; k.cone(0.026, 0.08, 0xe8e4d8, s * 0.07, -0.17, 0.41, {}, 8); } break;
    case 'face-fangs': paint = false; for (const s of [-1, 1]) { solid++; k.cone(0.024, 0.09, 0xe8e4d8, s * 0.055, -0.235, 0.415, { rx: PI + 0.1 }, 8); } break;
    case 'face-moustache': paint = false; for (const s of [-1, 1]) { solid++; k.ball(0.1, hair, s * 0.075, -0.13, 0.42, { sy: 0.5, sz: 0.5, rz: -s * 0.25 }).ball(0.06, hair, s * 0.18, -0.12, 0.39, { sy: 0.5, sz: 0.5, rz: s * 0.3 }).ball(0.032, hair, s * 0.235, -0.08, 0.37); } break;
    case 'face-beard': paint = false; for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.5, w = 0.4 - j * 0.045; if (j === 0 && Math.abs(i - 4) < 3) continue; solid++; k.ball(0.095, hair, Math.sin(a) * w, -0.2 - j * 0.1, Math.cos(a) * w * 0.95 + 0.0); } for (const s of [-1, 1]) k.ball(0.1, hair, s * 0.08, -0.125, 0.415, { sy: 0.45, sz: 0.5, rz: -s * 0.2 }); break;
    default: return null;
  }
  if (paint) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30, PI / 2 - 1.31, 2.62, 0.7, 1.92), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 })); m.scale.set(0.464, 0.472, 0.446); m.renderOrder = 1; g.add(m); }
  if (solid) k.mesh(g, { roughness: 0.5 }); return g;
}

// ---------- hoods and headpieces that belong to costumes ----------
function hoodPiece(id: string): THREE.Object3D {
  const g = new THREE.Group(), k = new Kit(), open = (c: number, r = 0.53) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 30, 22, PI * 0.5 + 0.86, PI * 2 - 1.72, 0, PI * 0.86), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide })); m.castShadow = true; g.add(m); const t = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 8, PI * 0.5 - 0.9, 1.8, 0, 1.06), m.material); t.castShadow = true; g.add(t); };
  switch (id) {
    case 'dino': open(0x4fb84a); for (let i = 0; i < 6; i++) { const a = -0.35 + i * 0.4; k.cone(0.1, 0.24, 0xffc928, 0, Math.cos(a) * 0.6, -Math.sin(a) * 0.6, { rx: -a, sx: 0.5 }, 4); } for (const s of [-1, 1]) k.ball(0.12, 0x4fb84a, s * 0.24, 0.47, 0.24).ball(0.085, 0xffffff, s * 0.25, 0.5, 0.31).ball(0.045, INK, s * 0.255, 0.51, 0.385); for (let i = 0; i < 7; i++) k.cone(0.045, 0.1, 0xe8e4d8, -0.3 + i * 0.1, 0.3 + Math.cos((i - 3) * 0.4) * 0.05, 0.45 - Math.abs(i - 3) * 0.035, { rx: PI }, 6); break;
    case 'rex': open(0x8a3f4a); for (const s of [-1, 1]) k.ball(0.13, 0x8a3f4a, s * 0.25, 0.47, 0.22).ball(0.09, 0xffc21f, s * 0.26, 0.5, 0.29).ball(0.045, INK, s * 0.265, 0.51, 0.37).box(0.24, 0.06, 0.12, 0x4a1f38, s * 0.24, 0.6, 0.3, { rz: -s * 0.4, rx: 0.3 }); for (let i = 0; i < 9; i++) k.cone(i % 2 ? 0.05 : 0.065, i % 2 ? 0.12 : 0.18, 0xe8e4d8, -0.34 + i * 0.085, 0.3 + Math.cos((i - 4) * 0.34) * 0.05, 0.47 - Math.abs(i - 4) * 0.032, { rx: PI }, 6); for (let i = 1; i < 6; i++) { const a = 0.3 + i * 0.4; k.cone(0.09, 0.2, 0x2f2436, 0, Math.cos(a) * 0.58, -Math.sin(a) * 0.58, { rx: -a, sx: 0.5 }, 4); } k.cyl(0.25, 0.22, 0.12, GOLD, 0, 0.63, -0.02, {}, 22); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.cone(0.06, 0.17, GOLD, Math.sin(a) * 0.23, 0.77, Math.cos(a) * 0.23 - 0.02, {}, 7).ball(0.035, [0xff4d6e, 0x5ce1ff, 0x7bff5c][i % 3], Math.sin(a) * 0.25, 0.64, Math.cos(a) * 0.25 - 0.02); } break;
    case 'shark': open(0x6f8fae); k.cone(0.2, 0.5, 0x5a7a9a, 0, 0.66, -0.12, { sx: 0.3, rx: -0.35 }, 14); for (const s of [-1, 1]) k.ball(0.07, INK, s * 0.36, 0.36, 0.26).ball(0.02, 0xffffff, s * 0.37, 0.39, 0.32); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5; k.cone(0.05, 0.12, 0xe8e4d8, Math.sin(a) * 0.44, 0.29, Math.cos(a) * 0.44, { rx: PI }, 4); } break;
    case 'ninja': open(INK, 0.5); k.add(new THREE.SphereGeometry(0.505, 26, 10, PI / 2 - 1.3, 2.6, PI * 0.56, PI * 0.36), INK).add(new THREE.TorusGeometry(0.475, 0.055, 8, 30), 0xb8203a, 0, 0.2, 0, { rx: PI / 2 + 0.1 }); for (const s of [0, 1]) k.box(0.1, 0.34, 0.03, 0xb8203a, -0.05 + s * 0.12, 0.05, -0.54, { rx: 0.35, rz: s ? 0.25 : -0.2 }); break;
    case 'robot': { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 }), q = new Kit(); q.box(1.02, 0.18, 0.98, 0x8a94a6, 0, 0.5, 0).box(0.12, 0.95, 0.98, 0x8a94a6, -0.5, 0.02, 0).box(0.12, 0.95, 0.98, 0x8a94a6, 0.5, 0.02, 0).box(1.02, 0.95, 0.12, 0x8a94a6, 0, 0.02, -0.46).box(1.02, 0.14, 0.12, 0x6a7488, 0, -0.4, 0.44); for (const s of [-1, 1]) q.cyl(0.13, 0.13, 0.12, 0xff8a3c, s * 0.6, 0.05, 0, { rz: PI / 2 }, 18); q.cyl(0.02, 0.02, 0.26, 0x5a6478, 0, 0.7, 0); const o = new THREE.Mesh(q.geo(), m); o.castShadow = true; g.add(o); const L = new Kit(); L.ball(0.075, 0xff3b4e, 0, 0.86, 0).ball(0.04, 0x5ce1ff, -0.36, 0.52, 0.5).ball(0.04, 0x9be15d, -0.24, 0.52, 0.5).ball(0.04, 0xffe14d, -0.12, 0.52, 0.5); g.add(new THREE.Mesh(L.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); return g; }
    case 'tiara': { const q = new Kit(); q.add(new THREE.TorusGeometry(0.4, 0.028, 8, 30, PI), GOLD, 0, 0.33, 0.12, { rx: PI / 2 + 0.25 }); for (let i = -2; i <= 2; i++) q.cone(0.05, 0.2 - Math.abs(i) * 0.035, GOLD, i * 0.13, 0.42 - Math.abs(i) * 0.03, 0.42 - Math.abs(i) * 0.05, {}, 8).ball(0.035, [0xff5ca8, 0x5ce1ff][Math.abs(i) % 2], i * 0.13, 0.54 - Math.abs(i) * 0.05, 0.42 - Math.abs(i) * 0.05); q.mesh(g, { metalness: 0.6, roughness: 0.3 }); return g; }
    case 'helmet': { const m = new THREE.Mesh(new THREE.SphereGeometry(0.72, 26, 20), new THREE.MeshStandardMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })), r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 10, 30).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xff8a3c, roughness: 0.5 })); m.renderOrder = 2; r.position.y = -0.46; g.add(m, r); return g; }
    case 'patch': k.cyl(0.1, 0.1, 0.03, INK, 0.17, 0.03, 0.445, { rx: PI / 2, rz: 0 }, 18).add(new THREE.TorusGeometry(0.462, 0.014, 6, 36), INK, 0, 0.07, 0, { rx: PI / 2 + 0.1, ry: 0.18 }); break;
    case 'cowl-zip': open(0x2456d6); for (const s of [-1, 1]) k.cone(0.12, 0.5, 0xffd23f, s * 0.56, 0.42, -0.08, { rz: -s * 0.75, sx: 0.35 }, 4).cone(0.1, 0.34, 0xffd23f, s * 0.6, 0.12, -0.12, { rz: -s * 1.15, sx: 0.35 }, 4); k.cone(0.12, 0.4, 0xffd23f, 0, 0.6, 0.12, { rx: -0.5, sx: 0.4 }, 4); break;
    case 'cowl-fire': { open(0xd9342a); const q = new Kit(); for (let i = 0; i < 24; i++) { const y = 1 - (i / 23) * 0.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.55) continue; q.cone(0.12, 0.4 + (i % 3) * 0.12, [0xff5a1f, 0xff8a1f, 0xffd23f][i % 3], x * 0.44, y * 0.48 + 0.16, z * 0.42 - 0.06, { rx: z * 0.6 - 0.25, rz: -x * 0.6 }, 8); } const m = new THREE.Mesh(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0xff6a1f, emissiveIntensity: 0.6 })); m.castShadow = true; g.add(m); return g; }
    case 'cowl-ice': { open(0x9fd8f4); const q = new Kit(); for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475, h = 0.52 - Math.abs(i - 4) * 0.055; q.cone(0.085, h, i % 2 ? 0xe8fbff : 0x7fd4ff, Math.sin(a) * 0.45, 0.42 + h * 0.36, Math.cos(a) * 0.4 - 0.02, { rx: Math.cos(a) * 0.3, rz: -Math.sin(a) * 0.35 }, 5); } const m = new THREE.Mesh(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, emissive: 0x5cc6ff, emissiveIntensity: 0.25, flatShading: true })); m.castShadow = true; g.add(m); return g; }
    case 'cowl-cat': open(0x2a2140); for (const s of [-1, 1]) k.cone(0.17, 0.4, 0x2a2140, s * 0.31, 0.6, -0.02, { rz: -s * 0.3, sz: 0.6 }, 4).cone(0.1, 0.27, 0xff8ad0, s * 0.31, 0.57, 0.06, { rz: -s * 0.3, sz: 0.5 }, 4); break;
    case 'cowl-goo': open(0x5fcf3a); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.7; k.ball(0.075, 0x7fe85a, Math.sin(a) * 0.47, 0.33 - (i % 3) * 0.07, Math.cos(a) * 0.47, { sy: 1.5 + (i % 2) * 0.7 }); } for (const [x, y, z, r] of [[0.22, 0.5, 0.1, 0.13], [-0.2, 0.52, -0.1, 0.15], [0.05, 0.42, -0.36, 0.14]]) k.ball(r, 0x7fe85a, x, y, z); k.cyl(0.05, 0.08, 0.3, 0x5fcf3a, 0, 0.66, 0.05, {}, 10).ball(0.16, 0xffffff, 0, 0.88, 0.07).ball(0.09, 0x2f7a2a, 0, 0.89, 0.18).ball(0.045, INK, 0, 0.89, 0.25); break;
    case 'cowl-stink': open(0x8a9a3a); k.cyl(0.14, 0.27, 0.22, 0xd9463a, 0, 0.6, -0.02, {}, 22).cyl(0.05, 0.05, 0.62, 0xc98a4a, 0, 0.98, -0.02, {}, 10).ball(0.06, 0xc98a4a, 0, 1.3, -0.02).add(new THREE.TorusGeometry(0.27, 0.035, 8, 26), 0xb8302a, 0, 0.5, -0.02, { rx: PI / 2 }); break;
    case 'cowl-bow': { open(0xe8e0f0); for (let i = 0; i < 8; i++) { const a = -0.25 + i * 0.34; k.ball(0.14, [0xff4d4d, 0xff9a3c, 0xffe14d, 0x4fd06a, 0x3d8bff, 0x9b5cff][i % 6], 0, Math.cos(a) * 0.55, -Math.sin(a) * 0.55, { sx: 0.8 }); } for (const s of [-1, 1]) k.cone(0.1, 0.26, 0xe8e0f0, s * 0.36, 0.54, 0, { rz: -s * 0.45, sz: 0.6 }, 10).cone(0.055, 0.17, 0xff8ad0, s * 0.36, 0.53, 0.045, { rz: -s * 0.45, sz: 0.5 }, 10); for (let i = 0; i < 7; i++) k.cyl(0.075 - i * 0.011, 0.086 - i * 0.011, 0.085, i % 2 ? 0xffe9a8 : GOLD, 0, 0.56 + i * 0.075, 0.33 + i * 0.03, { rx: 0.36 }, 12); break; }
    case 'cowl-nova': { open(0x5a2ac8); const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, q = i % 2 ? 0.08 : 0.19; i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const e = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); k.add(e, 0xffd23f, 0, 0.46, 0.42, { rx: -0.45 }); for (const s of [-1, 1]) k.add(e.clone().scale(0.75, 0.75, 1), 0xffd23f, s * 0.53, 0.16, 0.0, { ry: s * PI / 2 }); const h = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 40), new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc93a, emissiveIntensity: 0.9, roughness: 0.4 })); h.position.y = 0.78; h.rotation.x = PI / 2 - 0.25; g.add(h); break; }
    case 'yeti': open(0xdce8f2); for (let i = 0; i < 74; i++) { const y = 1 - (i / 73) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.42 && y < 0.62) continue; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.5, z).normalize())); k.cone(0.085, 0.26, i % 3 ? 0xdce8f2 : 0xb8cede, x * 0.55, y * 0.55, z * 0.55, { rx: e.x, ry: e.y, rz: e.z }, 5); } for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.ball(0.105 - i * 0.017, 0x8fa8c0, s * (0.47 + Math.sin(i * 0.55) * 0.2), 0.36 + i * 0.075, -0.02, {}); k.cone(0.035, 0.13, 0xfffdf0, s * 0.15, -0.3, 0.44, { rx: -0.15 }, 8); } break;
    case 'bee': for (const s of [-1, 1]) { k.cyl(0.018, 0.022, 0.36, INK, s * 0.2, 0.6, 0.06, { rz: -s * 0.42 }, 8).ball(0.08, 0xffc928, s * 0.28, 0.78, 0.06); } k.add(new THREE.TorusGeometry(0.47, 0.03, 8, 28, PI), INK, 0, 0.02, 0); break;
  }
  k.mesh(g, { roughness: 0.6 }); return g;
}

// ---------- capes, wings, tails (on the back, the backpack stays visible) ----------
function backPiece(id: string): { g: THREE.Object3D; hips?: boolean } | null {
  const g = new THREE.Group(), moving = (o: THREE.Object3D, m: THREE.Mesh, f: (t: number) => void) => { m.onBeforeRender = () => f(performance.now() / 1000); g.add(o); };
  const cape = (draw: (x: CanvasRenderingContext2D) => void, trim: number) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.75 });
    const part = (y0: number, y1: number, w0: number, w1: number, v0: number, v1: number, z1: number) => { const n = 14, P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= 4; j++) for (let i = 0; i <= n; i++) { const k = j / 4, u = i / n, w = w0 + (w1 - w0) * k, a = (u - 0.5) * 2; P.push(a * w, y0 + (y1 - y0) * k, z1 * k + Math.cos(a * 1.35) * -0.1 + Math.sin(u * PI * 5) * 0.03 * (0.4 + k)); U.push(u, 1 - (v0 + (v1 - v0) * k)); if (j < 4 && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); const m = new THREE.Mesh(b, mat); m.castShadow = true; return m; };
    const top = part(0, -0.58, 0.3, 0.47, 0, 0.5, -0.02); top.position.set(0, 0.64, -0.12); g.add(top); const flap = new THREE.Group(); flap.position.set(0, 0.06, -0.14); const low = part(0, -0.72, 0.47, 0.6, 0.5, 1, -0.1); flap.add(low); moving(flap, low, (q) => { flap.rotation.x = 0.16 + Math.sin(q * 2.6) * 0.09; flap.rotation.z = Math.sin(q * 1.7) * 0.03; });
    const k = new Kit(); k.add(new THREE.TorusGeometry(0.17, 0.045, 8, 22), trim, 0, 0.66, 0, { rx: PI / 2 }).ball(0.06, GOLD, 0, 0.62, 0.17); k.mesh(g);
  };
  const wings = (make: (s: number) => THREE.Mesh[], at: [number, number, number], speed: number, amp: number, base = 0.35) => { for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * at[0], at[1], at[2]); const ms = make(s); ms.forEach((m) => { m.castShadow = true; p.add(m); }); moving(p, ms[0], (t) => { p.rotation.y = s * (base + Math.sin(t * speed) * amp); }); } };
  const flat = (pts: [number, number][], s: number, mat: THREE.Material, z = 0) => { const sh = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? sh.lineTo(a * s, b) : sh.moveTo(a * s, b))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), mat); m.position.z = z; return m; };
  const oval = (rx: number, ry: number, x: number, y: number, rz: number, s: number, mat: THREE.Material, z = 0) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 26), mat); m.scale.set(rx, ry, 1); m.position.set(x * s, y, z); m.rotation.z = rz * s; return m; };
  switch (id) {
    case 'back-cape': cape((x) => { x.fillStyle = '#d9263a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ffd23f'; x.beginPath(); for (const [a, b] of [[70, 50], [46, 82], [62, 82], [54, 112], [84, 72], [66, 72]]) x.lineTo(a, b); x.fill(); }, 0xd9263a); break;
    case 'cape-zip': cape((x) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2456d6'; x.beginPath(); for (const [a, b] of [[76, 34], [38, 78], [60, 78], [48, 120], [92, 66], [68, 66]]) x.lineTo(a, b); x.fill(); }, 0x2456d6); break;
    case 'cape-fire': cape((x) => { x.fillStyle = '#b8201f'; x.fillRect(0, 0, 128, 128); for (const [c, h] of [['#ff6a1f', 78], ['#ffd23f', 44]] as const) { x.fillStyle = c; x.beginPath(); x.moveTo(0, 128); for (let i = 0; i <= 8; i++) { x.lineTo(i * 16, 128 - h * (i % 2 ? 1 : 0.42)); } x.lineTo(128, 128); x.fill(); } }, 0xb8201f); break;
    case 'cape-ice': cape((x) => { const q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#dff4fb'); q.addColorStop(1, '#4a9ae0'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 3; for (const [a, b, r] of [[34, 40, 13], [92, 58, 16], [44, 92, 17], [100, 104, 12]]) for (let i = 0; i < 3; i++) { const w = i * PI / 3; x.beginPath(); x.moveTo(a - Math.cos(w) * r, b - Math.sin(w) * r); x.lineTo(a + Math.cos(w) * r, b + Math.sin(w) * r); x.stroke(); } }, 0x9fd8f4); break;
    case 'cape-goo': cape((x) => { x.fillStyle = '#2f7a2a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#7fe85a'; x.fillRect(0, 0, 128, 40); for (let i = 0; i < 7; i++) { const h = [70, 48, 96, 60, 84, 46, 74][i]; x.beginPath(); x.roundRect(i * 18.3 + 1, 20, 15, h, 8); x.fill(); } }, 0x5fcf3a); break;
    case 'cape-paper': cape((x) => { x.fillStyle = '#e6e2d8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#b8b2a2'; x.lineWidth = 2; x.setLineDash([5, 5]); for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(128, i * 32); x.stroke(); } x.setLineDash([]); x.fillStyle = '#d0cabb'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 5, 0, 7); x.fill(); } }, 0xd8d2c2); break;
    case 'cape-bat': cape((x) => { x.fillStyle = '#241b38'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#7a4fd0'; x.beginPath(); x.moveTo(64, 62); for (const [a, b] of [[52, 50], [50, 62], [16, 44], [26, 82], [44, 78], [64, 104], [84, 78], [102, 82], [112, 44], [78, 62], [76, 50]]) x.lineTo(a, b); x.fill(); }, 0x7a4fd0); break;
    case 'back-rainbow': cape((x) => ['#ff4d4d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 21.4, 0, 22, 128); }), 0x9b5cff); break;
    case 'back-star': cape((x) => { x.fillStyle = '#23246a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 40; i++) { x.fillStyle = i % 4 ? '#ffffff' : '#ffe14d'; const r = 1.2 + (i % 4); x.beginPath(); x.arc((i * 37) % 128, (i * 53) % 128, r, 0, 7); x.fill(); } }, 0x23246a); break;
    case 'cape-gold': cape((x) => { x.fillStyle = '#b8203a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#f2ead8'; x.fillRect(0, 108, 128, 20); x.fillRect(0, 0, 9, 128); x.fillRect(119, 0, 9, 128); x.fillStyle = '#23263a'; for (let i = 0; i < 9; i++) x.fillRect(6 + i * 14, 114, 4, 9); }, 0xd8d0c0); break;
    case 'back-fairy': { const a = new THREE.MeshStandardMaterial({ color: 0xffb0e0, emissive: 0xff7ac8, emissiveIntensity: 0.25, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.2 }), b = a.clone(); b.color.set(0x9fe8ff); b.emissive.set(0x3fb8ff); wings((s) => [oval(0.36, 0.56, 0.42, 0.36, -0.75, s, a), oval(0.26, 0.4, 0.34, -0.26, -2.2, s, b), oval(0.12, 0.2, 0.5, 0.46, -0.75, s, b, 0.012), oval(0.08, 0.13, 0.4, -0.32, -2.2, s, a, 0.012)], [0.16, 0.42, -0.24], 7, 0.32); break; }
    case 'back-angel': wings((s) => { const k = new Kit(); for (let i = 0; i < 9; i++) { const u = i / 8, a = 1.15 - u * 2.1; k.ball(0.24 + 0.1 * Math.sin(u * PI), 0xd4d0c6, s * (0.2 + Math.cos(a) * 0.42), 0.12 + Math.sin(a) * 0.5, -0.02 * i, { sx: 1, sy: 0.24, sz: 0.2, rz: s * (a - 0.15) }); if (i < 6) k.ball(0.16, 0xe6e2d8, s * (0.16 + Math.cos(a) * 0.2), 0.16 + Math.sin(a) * 0.3, 0.03, { sy: 0.3, sz: 0.25, rz: s * a }); } const m = new THREE.Mesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); return [m]; }, [0.16, 0.44, -0.24], 3.4, 0.3); break;
    case 'back-dragon': { const a = new THREE.MeshStandardMaterial({ color: 0x3f9a4a, roughness: 0.6, side: THREE.DoubleSide }), b = new THREE.MeshStandardMaterial({ color: 0xff8a3c, roughness: 0.7, side: THREE.DoubleSide }); wings((s) => [flat([[0, 0], [0.18, 0.55], [0.4, 0.78], [1.1, 0.62], [0.98, 0.3], [0.86, 0.02], [0.68, 0.2], [0.56, -0.16], [0.36, 0.06], [0.2, -0.24]], s, b), flat([[0, 0], [0.14, 0.56], [0.4, 0.84], [1.14, 0.64], [0.42, 0.72], [0.2, 0.5], [0.08, 0]], s, a, 0.015), flat([[0.38, 0.76], [0.44, 0.76], [0.9, 0.04], [0.84, 0.04]], s, a, 0.015), flat([[0.34, 0.76], [0.4, 0.76], [0.59, -0.14], [0.53, -0.14]], s, a, 0.015)], [0.14, 0.36, -0.24], 3, 0.36, 0.3); break; }
    case 'back-fox': case 'back-dino': case 'back-rex': case 'tail-shark': {
      const p = new THREE.Group(), k = new Kit(); p.position.set(0, 0.02, -0.16);
      if (id === 'back-fox') for (let i = 0; i < 9; i++) { const u = i / 8; k.ball(0.07 + Math.sin(u * PI * 0.85) * 0.13, u > 0.75 ? 0xe8e2d4 : 0xe87a2a, 0, -0.06 + Math.sin(u * 2.6) * 0.1 - u * 0.1 + u * u * 0.34, -0.06 - u * 0.72); }
      else if (id === 'back-rex') for (let i = 0; i < 10; i++) { const u = i / 9, z = -0.02 - u * 1.1, y = -0.06 - u * 0.4 + u * u * 0.34; k.ball(0.23 * (1 - u * 0.84), i % 2 ? 0x6a2f40 : 0x8a3f4a, 0, y, z, { sz: 1.3 }); if (i < 9 && i % 2 === 0) k.cone(0.09 * (1 - u * 0.6), 0.18 * (1 - u * 0.5), 0x2f2436, 0, y + 0.25 * (1 - u * 0.75), z, { rx: -0.3, sx: 0.5 }, 4); }
      else if (id === 'back-dino') for (let i = 0; i < 9; i++) { const u = i / 8, z = -0.02 - u * 0.95, y = -0.08 - u * 0.42 + u * u * 0.3; k.ball(0.2 * (1 - u * 0.82), 0x4fb84a, 0, y, z, { sz: 1.3 }); if (i < 8) k.cone(0.09 * (1 - u * 0.6), 0.2 * (1 - u * 0.5), 0xffc928, 0, y + 0.22 * (1 - u * 0.75), z, { rx: -0.3, sx: 0.5 }, 4); }
      else { for (let i = 0; i < 6; i++) { const u = i / 5; k.ball(0.18 * (1 - u * 0.7), 0x6f8fae, 0, -0.1 - u * 0.1, -0.05 - u * 0.5, { sz: 1.3 }); } for (const s of [-1, 1]) k.cone(0.13, 0.46, 0x5a7a9a, 0, -0.2 + s * 0.2, -0.68, { rx: s > 0 ? -0.6 : PI + 0.6, sx: 0.3 }, 12); }
      const m = k.mesh(p, { roughness: 0.85 }); moving(p, m, (t) => { p.rotation.y = Math.sin(t * 3.2) * 0.3; }); return { g, hips: true };
    }
    case 'rank-comet': cape((x) => { const q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#1a2a7a'); q.addColorStop(1, '#5a2ac0'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); for (const [c, w] of [['#ff7a3c', 26], ['#ffc83a', 16], ['#ffffff', 6]] as const) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(100, 34); x.quadraticCurveTo(70, 60, 40, 92); x.stroke(); } x.fillStyle = '#fff6c8'; x.beginPath(); x.arc(40, 92, 15, 0, 7); x.fill(); for (let i = 0; i < 26; i++) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc((i * 41) % 128, (i * 67) % 128, 1 + (i % 2), 0, 7); x.fill(); } }, 0xffc83a); break;
    case 'cape-legend': cape((x) => { const q = x.createLinearGradient(0, 0, 128, 128); ['#ff4d6d', '#ff9a3c', '#ffe14d', '#4fd06a', '#3d8bff', '#9b5cff'].forEach((c, i) => q.addColorStop(i / 5, c)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ffffff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - PI / 2, r = i % 2 ? 15 : 34; x.lineTo(64 + Math.cos(a) * r, 78 + Math.sin(a) * r); } x.fill(); }, 0xffe14d); break;
    default: return goodBack(id) ?? rankBack(id);
  }
  return { g };
}

/** Skirts hang from the hips over bare (or legging) legs. */
function skirtPiece(kind: string, color: number, back: number): THREE.Object3D | null {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide }), cone = (r0: number, r1: number, h: number, y: number, m: THREE.Material = mat) => { const c = new THREE.CylinderGeometry(r0, r1, h, 36, 3, true), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + Math.sin(a * 9) * 0.07 * k; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f * 0.92); } c.computeVertexNormals(); const o = new THREE.Mesh(c, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  if (kind === 'legs-skirt') cone(0.26, 0.45, 0.42, 0.84);
  else if (kind === 'legs-tutu') { const li = mat.clone(); li.color.lerp(new THREE.Color(0xffffff), 0.35); li.transparent = true; li.opacity = 0.85; cone(0.25, 0.62, 0.16, 0.93, li); cone(0.26, 0.58, 0.24, 0.88); cone(0.27, 0.5, 0.3, 0.84, li); }
  else if (kind === 'legs-gown') { cone(0.26, 0.62, 0.88, 0.6); const tr = new THREE.MeshStandardMaterial({ color: back, roughness: 0.4, metalness: 0.5 }); const t = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.025, 8, 40), tr); t.rotation.x = PI / 2; t.scale.y = 0.92; t.position.y = 0.17; g.add(t); const b = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 8, 30), tr); b.rotation.x = PI / 2; b.scale.y = 0.86; b.position.y = 1.02; g.add(b); }
  else return null;
  return g;
}

/** The whole child, dressed. */
export function dressKid(wear: Wear) {
  const col = (slot: Slot) => item(wear[slot])?.color, S = wear.suit ? SUITS[wear.suit] : undefined;
  const hat = S ? S.hat ?? (S.hood && S.hood !== 'patch' ? undefined : wear.hat) : wear.hat, full = !!S?.hood && FULL.includes(S.hood), low = full || (!!hat && COVERS.includes(hat));
  const hairC = col('hair') ?? BASE_LOOK.hair, style = wear.style ?? 'style-swoop', hair = hairPiece(style, hairC, low), legs = S ? S.legs ?? 'legs-long' : wear.legs ?? 'legs-long';
  const shirt = S?.shirt ?? col('shirt') ?? BASE_LOOK.shirt, pants = S?.pants ?? col('pants') ?? BASE_LOOK.pants, map = shirtMap(S?.print ?? wear.print ?? 'print-stripes', shirt);
  const kid = makeKid({ ...BASE_LOOK, shirt, pants, hair: hairC, skin: col('skin'), eyes: col('eyes'), hairTuft: style === 'style-spiky' && !low, shoes: S?.shoes ?? col('shoes') ?? 0xff5a4d, pack: S?.pack ?? col('pack') ?? BASE_LOOK.pack, shirtMap: map, bare: legs !== 'legs-long', cap: hair.cap && (!full || S?.hood === 'robot' || S?.hood === 'bot'), tufts: hair.tufts && !full && S?.hood !== 'tiara', tip: !low && !S?.hood && !(hat && TOP.includes(hat)), arms: S?.arms, hands: S?.hands });
  if (hair.m && !full) kid.head.add(hair.m);
  const face = S?.face ?? wear.face, f = face && facePiece(face, hairC); if (f) kid.head.add(f);
  for (const id of [hat, S?.glasses ?? wear.glasses]) { const a = id && accessory(id); if (a) kid.head.add(a); }
  if (S?.bot) { wearBot(kid, S.bot); const far = S.bot === 'jet' ? -0.68 : S.bot === 'bubble' ? -0.84 : 0; kid.pack.position.z = far || -0.52; kid.pack.scale.setScalar(far ? 0.84 : 0.94); } /* the child's own backpack stays on, over the suit */ else if (S?.hood) kid.head.add(hoodPiece(S.hood));
  const back = S?.back ?? wear.back, b = back && backPiece(back); if (b) (b.hips ? kid.inner : kid.torso).add(b.g); if (b && b.hips) b.g.position.y = 0.95;
  const sk = skirtPiece(legs, pants, S ? S.shoes : 0xffe14d); if (sk) kid.inner.add(sk);
  return kid;
}
const shared = new Set<unknown>(Object.values(SHARED));
/** Hand back what an old child took on the graphics card (the shapes everybody shares stay). */
export function undress(kid: { g: THREE.Object3D }) { kid.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (!shared.has(m.geometry) && !botGeos.has(m.geometry)) m.geometry.dispose(); const t = (m.material as THREE.MeshStandardMaterial).map; if (t && (t as any).isCanvasTexture) t.dispose(); }); }
/** One small hidden piece of every kind of cloth in `kids` (the kinds differ in what the graphics card has to do for them). */
export function clothKinds(kids: Iterable<{ g: THREE.Object3D }>, done = new Set<string>(), out = new THREE.Group()) {
  out.visible = false;
  for (const kid of kids) kid.g.traverse((o) => {
    const m = o as THREE.Mesh, q = m.material as THREE.MeshPhysicalMaterial; if (!m.isMesh || Array.isArray(q)) return;
    const id = [q.type, q.transparent, q.side, q.flatShading, !!q.map, q.vertexColors, q.alphaTest > 0, q.clearcoat > 0, q.sheen > 0, q.depthWrite, m.castShadow, m.receiveShadow, q.customProgramCacheKey().length, ...Object.keys(m.geometry.attributes)].join(); if (done.has(id)) return; done.add(id);
    const c = new THREE.Mesh(m.geometry.clone(), q.clone()); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.userData.noCollide = true; if (c.material.map) c.material.map = blank; out.add(c);
  });
  return out;
}
const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true; blank.userData.keep = true;
/** Everything there is to wear, for the loading screen: a new costume must never be the first of its kind while playing. */
export function wardrobe() {
  const kids = function* () { for (const i of CATALOG) if (['suit', 'back', 'face', 'hat', 'style', 'legs', 'glasses'].includes(i.slot)) { const k = dressKid({ [i.slot]: i.id } as Wear); yield k; undress(k); } };
  return clothKinds(kids());
}
