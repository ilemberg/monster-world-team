// Making a car your own (the car shop): paint and patterns, wheels, things on the roof, lights
// underneath, a trail behind it, its own horn, and wings. A look is a few words that are kept in the
// profile; `buildLook` turns it into a car. Patterns are drawn by the paint's own shader from the
// shape of the car, so every kind of car can have every pattern.
import * as THREE from 'three';
import { Kit } from './kit';
import { INK, litM, makeStyle, trimM, type CarParts, type CarStyle } from './carModel';

const PI = Math.PI;
export type LookSlot = 'paint' | 'pattern' | 'wheels' | 'top' | 'glow' | 'trail' | 'horn' | 'wings';
export interface CarLook { style: CarStyle; acc: number; paint?: string; pattern?: string; wheels?: string; top?: string; glow?: string; trail?: string; horn?: string; wings?: string }
export interface LookItem { id: string; name: string; price: number; /** a colour or a little picture for the button */ c?: number; icon?: string }
const I = (id: string, name: string, price: number, icon: string): LookItem => ({ id, name, price, icon }), C = (id: string, name: string, c: number, price = 0): LookItem => ({ id, name, price, c });
export const LOOKS: { slot: LookSlot; name: string; icon: string; items: LookItem[] }[] = [
  { slot: 'paint', name: 'Paint', icon: '🎨', items: [
    C('red', 'Cherry red', 0xf0394a), C('orange', 'Orange', 0xff8a1f), C('yellow', 'Banana', 0xffcf24), C('lime', 'Slime', 0x9be12f), C('green', 'Frog', 0x2fae5a), C('teal', 'Sea', 0x18b5a6), C('sky', 'Sky', 0x45b8ff), C('blue', 'Blue', 0x2f62f0), C('purple', 'Grape', 0x8a4fff), C('pink', 'Bubble gum', 0xff6fb5), C('white', 'Snow', 0xf4f4f4), C('black', 'Night', 0x23232e),
    C('gold', 'Real gold', 0xe8ac2c, 40), C('chrome', 'Mirror', 0xd6dee8, 40), C('neon', 'Glow in the dark', 0x4dff8a, 30), C('glitter', 'Glitter', 0xff5ec4, 30) ] },
  { slot: 'pattern', name: 'Pattern', icon: '🦓', items: [ I('', 'Plain', 0, '⬜'), I('stripes', 'Racing stripes', 0, '🏁'), I('dots', 'Dots', 0, '🔵'), I('flames', 'Flames', 15, '🔥'), I('stars', 'Stars', 10, '⭐'), I('zebra', 'Zebra', 10, '🦓'), I('hearts', 'Hearts', 10, '💖'), I('checker', 'Checkers', 10, '♟️'), I('scales', 'Dragon scales', 20, '🐉'), I('bolt', 'Lightning', 15, '⚡'), I('rainbow', 'Rainbow', 25, '🌈'), I('galaxy', 'Galaxy', 30, '🌌') ] },
  { slot: 'wheels', name: 'Wheels', icon: '🛞', items: [ I('', 'Normal', 0, '🛞'), I('star', 'Stars', 5, '⭐'), I('flower', 'Flowers', 10, '🌼'), I('candy', 'Candy', 10, '🍭'), I('gold', 'Gold', 20, '🪙'), I('eyes', 'Googly eyes', 15, '👀'), I('glow', 'Glowing rings', 25, '💡'), I('big', 'BIG wheels', 25, '🚜') ] },
  { slot: 'top', name: 'On top', icon: '👑', items: [ I('', 'Nothing', 0, '⬜'), I('horns', 'Horns', 0, '😈'), I('ears', 'Cat ears', 0, '🐱'), I('bow', 'A big bow', 5, '🎀'), I('spikes', 'Dino spikes', 10, '🦖'), I('fin', 'Shark fin', 10, '🦈'), I('unicorn', 'Unicorn horn', 15, '🦄'), I('duck', 'Rubber duck', 10, '🦆'), I('propeller', 'Propeller', 15, '🚁'), I('crown', 'Crown', 25, '👑'), I('icecream', 'Ice cream', 15, '🍦'), I('rocket', 'Rockets', 30, '🚀'), I('disco', 'Disco ball', 30, '🪩') ] },
  { slot: 'glow', name: 'Light under it', icon: '💡', items: [ I('', 'Off', 0, '⬜'), C('pink', 'Pink', 0xff3fa0, 10), C('blue', 'Blue', 0x2f8dff, 10), C('green', 'Green', 0x2dff72, 10), C('purple', 'Purple', 0xa04dff, 10), C('gold', 'Gold', 0xffb52e, 10), I('rainbow', 'Rainbow', 25, '🌈') ] },
  { slot: 'trail', name: 'Trail', icon: '✨', items: [ I('', 'Nothing', 0, '⬜'), I('bubbles', 'Bubbles', 10, '🫧'), I('hearts', 'Hearts', 10, '💖'), I('stars', 'Stars', 10, '⭐'), I('flowers', 'Flowers', 10, '🌸'), I('slime', 'Slime', 10, '🟢'), I('rainbow', 'Rainbow', 25, '🌈') ] },
  { slot: 'horn', name: 'Horn', icon: '📣', items: [ I('', 'HONK!', 0, '📣'), I('moo', 'MOOO!', 0, '🐮'), I('quack', 'QUACK!', 5, '🦆'), I('roar', 'ROAR!', 10, '🦁'), I('beep', 'BEEP BOOP!', 10, '🤖'), I('toot', 'PFFFT!', 5, '💨'), I('lala', 'LA LA LA!', 10, '🎵'), I('yeehaw', 'YEE-HAW!', 10, '🤠') ] },
  { slot: 'wings', name: 'Wings', icon: '🪽', items: [ I('', 'No wings', 0, '⬜'), I('wings', 'Wings that really fly', 50, '🪽') ] },
];
export const HORNS: Record<string, [string, string]> = { '': ['HONK!', ''], moo: ['MOOO!', 'Moooooo!'], quack: ['QUACK!', 'Quack quack!'], roar: ['ROAR!', 'Rooaaar!'], beep: ['BEEP BOOP!', 'Beep boop beep!'], toot: ['PFFFT!', 'Pffffft! Excuse me!'], lala: ['LA LA LA!', 'La la la laaa!'], yeehaw: ['YEE-HAW!', 'Yee haw!'] };
export const itemOf = (slot: LookSlot, id: string) => LOOKS.find((s) => s.slot === slot)!.items.find((i) => i.id === id);
/** what the shop keeps in `owned` */
export const keyOf = (slot: LookSlot, id: string) => `car:${slot}:${id}`;

// ---------- paint ----------
const PATTERNS = ['', 'stripes', 'dots', 'flames', 'stars', 'zebra', 'hearts', 'checker', 'scales', 'bolt', 'rainbow', 'galaxy'];
/** the colour in a car's shape that the paint takes the place of */
const MAIN: Partial<Record<CarStyle, number>> = { fire: 0xd8262f, ambulance: 0xf6f4ee, truck: 0xff9a1f, bus: 0x7a4fe0 };
const SECOND: Record<string, [number, number]> = { stripes: [0xffffff, 0xffffff], dots: [0xffffff, 0xffe14d], flames: [0xff7a1a, 0xffd21f], stars: [0xffe14d, 0xffffff], zebra: [0x1b1b24, 0x1b1b24], hearts: [0xff3d7a, 0xffffff], checker: [0x1b1b24, 0x1b1b24], scales: [0xffffff, 0x000000], bolt: [0xffe14d, 0xffffff], rainbow: [0xffffff, 0xffffff], galaxy: [0xb06bff, 0x40c8ff] };
const GLSL = /* glsl */ `
uniform vec3 uMain, uA, uB, uC; uniform int uPat; uniform float uGlit, uHalf; varying vec3 vCarP;
float cAA(float d) { float w = fwidth(d) + 1e-4; return smoothstep(-w, w, d); }
float cH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + 1.), f.x), f.y); }
float cStar(vec2 p, float r) { const vec2 k1 = vec2(.809017, -.587785), k2 = vec2(-.809017, -.587785); p.x = abs(p.x); p -= 2. * max(dot(k1, p), 0.) * k1; p -= 2. * max(dot(k2, p), 0.) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = .45 * vec2(-k1.y, k1.x) - vec2(0., 1.); float h = clamp(dot(p, ba) / dot(ba, ba), 0., r); return -length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
float cHeart(vec2 p) { p.x = abs(p.x); p.y += .5; if (p.y + p.x > 1.) return .3536 - length(p - vec2(.25, .75)); vec2 a = p - vec2(0., 1.), b = p - .5 * max(p.x + p.y, 0.); return -sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
vec3 carPaint() {
  vec3 p = vCarP; float side = abs(p.x), up = p.y + max(0., uHalf - side); vec2 q = vec2(p.z, up); vec3 c = uA;
  if (uPat == 1) { float d = min(.34 - side, side - .1); c = mix(c, uB, cAA(d)); }
  else if (uPat == 2) { vec2 g = q / .62; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fract(g) - .5; c = mix(c, cH(i) > .5 ? uB : uC, cAA(.3 - length(f))); }
  else if (uPat == 3) { float w = up * 3.4, t = abs(fract(w) - .5) * 2., t2 = abs(fract(w + .4) - .5) * 2., n = cN(vec2(p.z * 1.6, w)) * .5; float a = p.z - .75 + (1. - t) * 1.35 * (.7 + .6 * cH(vec2(floor(w), 1.))) + n * .5, b = p.z - 1.35 + (1. - t2) * 1. + n * .4; c = mix(c, uB, cAA(a)); c = mix(c, uC, cAA(b)); }
  else if (uPat == 4) { vec2 g = q / .78; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fract(g) - .5; float an = cH(i) * 1.2 - .6; f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f; c = mix(c, cH(i + 3.) > .3 ? uB : uC, cAA(cStar(f, .4))); }
  else if (uPat == 5) { float s = sin(p.z * 7.5 + sin(up * 4.) * 1.3 + cN(q * 2.) * 2.6); c = mix(c, uB, cAA(s - .15)); }
  else if (uPat == 6) { vec2 g = q / .74; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = (fract(g) - .5) * 1.7; c = mix(c, cH(i) > .4 ? uB : uC, cAA(cHeart(f))); }
  else if (uPat == 7) { vec2 g = q / .42; vec2 f = abs(fract(g * .5) - .5) - .25; c = mix(c, uB, cAA(f.x * f.y * 4.)); }
  else if (uPat == 8) { vec2 g = q * vec2(3.4, 4.6); float r = floor(g.y); g.x += .5 * mod(r, 2.); vec2 f = fract(g) - vec2(.5, 1.); float d = length(f * vec2(1., .85)); c *= .62 + .55 * smoothstep(.95, .1, d); c = mix(c, uA * .35, cAA(.07 - abs(d - .55)) * step(f.y, 0.)); }
  else if (uPat == 9) { float y = .92 + (abs(fract(p.z * .8) - .5) * 2. - .5) * .42; float d = .11 + .05 * sin(p.z * 9.) - abs(up - y); c = mix(c, uB, cAA(d)); c = mix(c, uC, cAA(d - .07)); }
  else if (uPat == 10) { float h = fract((p.z + up * .5) * .24); c = clamp(abs(fract(h + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.); c = mix(c * c * .92 + .03, vec3(1.), .06); }
  else if (uPat == 11) { float n = cN(q * 1.6) * .6 + cN(q * 3.7 + 4.) * .4; c = mix(vec3(.018, .012, .07), uB * .55, smoothstep(.45, .85, n)); c = mix(c, uC * .8, smoothstep(.62, .95, cN(q * 2.3 + 9.))); vec2 g = q * 7.; vec2 i = floor(g), f = fract(g) - .5; float s = cH(i); c += step(.78, s) * smoothstep(.16 * s, 0., length(f - (vec2(cH(i + 2.), cH(i + 5.)) - .5) * .5)) * 1.6; }
  if (uGlit > .5) { vec2 g = q * 34.; float s = cH(floor(g) + floor(p.x * 20.)); c *= .8 + .35 * s; c += step(.93, s) * .9; }
  return c;
}
`;
/** The paint of one car: any colour with any pattern. */
export function paintOf(look: CarLook): THREE.MeshPhysicalMaterial {
  const id = look.paint ?? 'red', it = itemOf('paint', id) ?? itemOf('paint', 'red')!, base = new THREE.Color(it.c), pat = look.pattern ?? '', [b, c] = SECOND[pat] ?? [0xffffff, 0xffffff];
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.4 });
  if (id === 'gold') { m.metalness = 0.85; m.roughness = 0.28; } if (id === 'chrome') { m.metalness = 0.95; m.roughness = 0.12; } if (id === 'glitter') m.metalness = 0.35;
  m.emissive.set(0xffffff); m.emissiveIntensity = id === 'neon' ? 0.55 : pat === 'galaxy' ? 0.35 : 0;
  const second = new THREE.Color(b), third = new THREE.Color(c); if ((id === 'black' && (pat === 'zebra' || pat === 'checker')) || (id === 'white' && (pat === 'stripes' || pat === 'dots'))) second.set(id === 'black' ? 0xffffff : 0xff4d5e); if (id === 'yellow' && (pat === 'stars' || pat === 'bolt')) second.set(0xff4d5e); if (id === 'pink' && pat === 'hearts') second.set(0xffffff);
  const u = { uMain: { value: new THREE.Color(MAIN[look.style] ?? 0xffffff) }, uA: { value: base }, uB: { value: second }, uC: { value: third }, uPat: { value: PATTERNS.indexOf(pat) }, uGlit: { value: id === 'glitter' ? 1 : 0 }, uHalf: { value: MAIN[look.style] ? 1.2 : 0.92 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vCarP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCarP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', GLSL + 'void main() {').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, carPaint(), 1. - smoothstep(.05, .16, distance(vColor.rgb, uMain)));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'car-paint'; return m;
}

// ---------- wheels ----------
type Wh = { l: THREE.BufferGeometry; r: THREE.BufferGeometry; rear: THREE.BufferGeometry };
const wheelKinds = new Map<string, Wh>();
function wheelsOf(kind: string): Wh {
  const was = wheelKinds.get(kind); if (was) return was;
  const RUB = 0x24242c, one = (k: Kit, x: number, s: number) => {
    k.add(new THREE.TorusGeometry(0.29, 0.125, 10, 24), kind === 'glow' ? 0x101014 : RUB, x, 0, 0, { ry: PI / 2, sz: 1.25 }); const q = x + s * 0.13, D = (r: number, c: number, o = 0, w = 0.06) => k.cyl(r, r, w, c, q + s * o, 0, 0, { rz: PI / 2 }, 22);
    D(0.27, kind === 'gold' ? 0xb8801a : kind === 'glow' ? 0x14121e : 0x3b3e4a, -0.12, 0.2);
    if (kind === 'star') { D(0.24, 0x3b3e4a); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.box(0.05, 0.24, 0.09, 0xffd23f, q + s * 0.03, Math.cos(a) * 0.12, Math.sin(a) * 0.12, { rx: a }).cone(0.07, 0.12, 0xffd23f, q + s * 0.03, Math.cos(a) * 0.24, Math.sin(a) * 0.24, { rx: a }, 4); } D(0.1, 0xffb000, 0.03); }
    if (kind === 'flower') { D(0.25, 0x4fae5a); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.ball(0.085, i % 2 ? 0xff8fc7 : 0xffffff, q + s * 0.03, Math.cos(a) * 0.15, Math.sin(a) * 0.15, { sx: 0.5 }); } k.ball(0.09, 0xffc928, q + s * 0.05, 0, 0, { sx: 0.6 }); }
    if (kind === 'candy') { D(0.25, 0xffffff); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.box(0.02, 0.23, 0.08, 0xff3d5e, q + s * 0.035, Math.cos(a) * 0.13, Math.sin(a) * 0.13, { rx: a + 0.5 }); } k.ball(0.06, 0xff3d5e, q + s * 0.03, 0, 0); }
    if (kind === 'gold') { D(0.25, 0xf0b83a, -0.01); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.box(0.05, 0.2, 0.04, 0xffe08a, q + s * 0.03, Math.cos(a) * 0.12, Math.sin(a) * 0.12, { rx: a }); } k.ball(0.075, 0xff3d5e, q + s * 0.04, 0, 0); }
    if (kind === 'eyes') { D(0.27, 0xf6f4ee, 0.0, 0.08); k.ball(0.27, 0xf6f4ee, q, 0, 0, { sx: 0.35 }).ball(0.13, INK, q + s * 0.07, 0.09, 0.05, { sx: 0.4 }).ball(0.04, 0xffffff, q + s * 0.12, 0.14, 0.09, { sx: 0.4 }); }
    if (kind === 'glow') { k.add(new THREE.TorusGeometry(0.225, 0.035, 8, 26), 0x35f0ff, q + s * 0.02, 0, 0, { ry: PI / 2 }).add(new THREE.TorusGeometry(0.1, 0.025, 8, 20), 0xff4fd8, q + s * 0.02, 0, 0, { ry: PI / 2 }); for (let i = 0; i < 3; i++) k.box(0.03, 0.4, 0.03, 0xb06bff, q + s * 0.02, 0, 0, { rx: (i / 3) * PI }); }
    if (kind === 'big') { for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; k.box(0.3, 0.06, 0.07, RUB, x, Math.cos(a) * 0.41, Math.sin(a) * 0.41, { rx: a }); } D(0.24, 0xffc928); D(0.12, 0xff5d73, 0.03); }
  };
  const L = new Kit(), R = new Kit(), B = new Kit(); one(L, 0, 1); one(R, 0, -1); one(B, 0.86, 1); one(B, -0.86, -1); B.cyl(0.05, 0.05, 1.6, INK, 0, 0, 0, { rz: PI / 2 }, 8);
  const w = { l: L.geo(), r: R.geo(), rear: B.geo() }; wheelKinds.set(kind, w); return w;
}

// ---------- things on the roof ----------
const topKinds = new Map<string, { still: THREE.BufferGeometry | null; spin: THREE.BufferGeometry | null }>();
function topOf(kind: string) {
  const was = topKinds.get(kind); if (was) return was; const k = new Kit(), q = new Kit(); let spins = false;
  if (kind === 'horns') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = s * (0.8 - i * 0.24); k.cyl(Math.max(0.02, 0.13 - i * 0.022), 0.15 - i * 0.022, 0.15, i % 2 ? 0xe8505e : 0xc93545, s * (0.42 + [0, 0.12, 0.21, 0.26, 0.28, 0.26][i]), 0.06 + i * 0.105, 0, { rz: -a }, 12); }
  if (kind === 'ears') for (const s of [-1, 1]) k.cone(0.26, 0.5, 0x3b3448, s * 0.48, 0.24, 0, { rz: -s * 0.2, sz: 0.5 }, 4).cone(0.15, 0.34, 0xff9ec4, s * 0.48, 0.2, 0.07, { rz: -s * 0.2, sz: 0.4 }, 4);
  if (kind === 'bow') { for (const s of [-1, 1]) k.ball(0.36, 0xff4f9a, s * 0.4, 0.34, 0, { sx: 1.1, sy: 0.85, sz: 0.45, rz: s * 0.35 }).ball(0.16, 0xd42f78, s * 0.42, 0.34, 0.1, { sx: 1, sy: 0.8, sz: 0.5 }).box(0.16, 0.5, 0.06, 0xff4f9a, s * 0.2, 0.05, -0.2, { rz: s * 0.5, rx: 0.6 }); k.ball(0.16, 0xff7ab4, 0, 0.32, 0.06); }
  if (kind === 'spikes') for (let i = 0; i < 7; i++) k.cone(0.17, 0.52 - Math.abs(i - 3) * 0.08, i % 2 ? 0xffc928 : 0x35c06a, 0, 0.22 - Math.abs(i - 3) * 0.03, 0.75 - i * 0.27, { sx: 0.45, rx: -0.2 }, 10);
  if (kind === 'fin') { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.55, 0); s.quadraticCurveTo(0.2, 0.35, -0.42, 0.95); s.quadraticCurveTo(-0.28, 0.4, -0.5, 0); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }), 0x7d93a8, 0.05, 0, 0, { ry: -PI / 2 }); }
  if (kind === 'unicorn') { for (let i = 0; i < 9; i++) k.cyl(0.125 - (i + 1) * 0.0125, 0.135 - i * 0.0125, 0.13, [0xffb3dd, 0xfff0b0, 0xb3e6ff][i % 3], 0, 0.1 + i * 0.12, 0.35 + i * 0.035, { rx: 0.28 }, 12); for (const s of [-1, 1]) k.cone(0.12, 0.3, 0xffffff, s * 0.42, 0.14, 0.1, { rz: -s * 0.25 }, 8); for (let i = 0; i < 6; i++) k.ball(0.17, [0xff8fc7, 0xb388ff, 0x7fd8ff][i % 3], 0, 0.12, 0.05 - i * 0.2, { sy: 1.2 }); }
  if (kind === 'duck') k.ball(0.42, 0xffd21f, 0, 0.3, -0.05, { sz: 1.25, sy: 0.8 }).ball(0.29, 0xffd21f, 0, 0.78, 0.3).cone(0.16, 0.3, 0xffd21f, 0, 0.5, -0.62, { rx: -0.9 }).box(0.24, 0.07, 0.24, 0xff8a1f, 0, 0.72, 0.62, { rx: 0.1 }).ball(0.05, INK, 0.13, 0.88, 0.53).ball(0.05, INK, -0.13, 0.88, 0.53).ball(0.24, 0xf0b400, 0.38, 0.36, -0.1, { sx: 0.35, sz: 1.3 }).ball(0.24, 0xf0b400, -0.38, 0.36, -0.1, { sx: 0.35, sz: 1.3 });
  if (kind === 'propeller') { spins = true; k.add(new THREE.SphereGeometry(0.34, 18, 8, 0, PI * 2, 0, PI / 2), 0xff5d73, 0, 0, 0).add(new THREE.SphereGeometry(0.345, 18, 8, 0, PI / 2, 0, PI / 2), 0xffd23f, 0, 0, 0).add(new THREE.SphereGeometry(0.345, 18, 8, PI, PI / 2, 0, PI / 2), 0x3d8bff, 0, 0, 0).cyl(0.03, 0.03, 0.3, 0x5b6070, 0, 0.45, 0); for (const a of [0, PI / 2]) q.box(1.7, 0.03, 0.2, a ? 0xffd23f : 0xff5d73, 0, 0.6, 0, { ry: a, rx: 0.1 }); q.ball(0.08, 0xffffff, 0, 0.62, 0); }
  if (kind === 'crown') { k.cyl(0.46, 0.42, 0.24, 0xf2b52e, 0, 0.12, 0, {}, 24).cyl(0.38, 0.38, 0.26, 0xc22f4a, 0, 0.14, 0, {}, 20); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.cone(0.12, 0.34, 0xf2b52e, Math.sin(a) * 0.42, 0.4, Math.cos(a) * 0.42, {}, 4).ball(0.06, 0xffe9a0, Math.sin(a) * 0.42, 0.6, Math.cos(a) * 0.42).ball(0.055, [0x3dbeff, 0xff5d73, 0x4fd06a][i % 3], Math.sin(a) * 0.45, 0.13, Math.cos(a) * 0.45); } }
  if (kind === 'icecream') k.cone(0.36, 1.0, 0xe0a558, 0, 0.45, -0.5, { rx: -PI / 2 - 0.3 }, 14).ball(0.4, 0xff9ec8, 0, 0.62, 0.02).ball(0.34, 0xfff3dc, 0, 0.66, 0.44).ball(0.27, 0x9be0c0, 0, 0.72, 0.8).ball(0.1, 0xe0263e, 0, 0.98, 0.86).box(0.05, 0.3, 0.05, 0xff5d73, 0.2, 1.0, 0.1, { rz: 0.4 }).box(0.05, 0.3, 0.05, 0x3d8bff, -0.2, 0.98, 0.4, { rz: -0.5 });
  if (kind === 'rocket') for (const s of [-1, 1]) { k.cyl(0.19, 0.19, 1.1, 0xf2f2f2, s * 0.42, 0.24, -0.1, { rx: PI / 2 }, 16).cone(0.19, 0.4, 0xff4d5e, s * 0.42, 0.24, 0.65, { rx: PI / 2 }, 16).cyl(0.13, 0.2, 0.2, 0x5b6070, s * 0.42, 0.24, -0.74, { rx: PI / 2 }, 14).box(0.05, 0.3, 0.34, 0xff4d5e, s * 0.42, 0.5, -0.45).box(0.3, 0.05, 0.34, 0xff4d5e, s * 0.62, 0.24, -0.45); k.cyl(0.195, 0.195, 0.12, 0x3d8bff, s * 0.42, 0.24, 0.2, { rx: PI / 2 }, 16); }
  if (kind === 'disco') { spins = true; k.cyl(0.05, 0.1, 0.24, 0x5b6070, 0, 0.1, 0); const g = new THREE.IcosahedronGeometry(0.4, 3).toNonIndexed(), P = g.attributes.position; for (let i = 0; i < P.count; i += 3) { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute((P.array as Float32Array).slice(i * 3, i * 3 + 9), 3)); t.computeVertexNormals(); q.add(t, [0xf4f8ff, 0xb9c6e0, 0xff9ede, 0x9fe6ff, 0xfff0a8, 0xd8e0f0][(i / 3 * 7) % 6], 0, 0.58, 0); } }
  const o = { still: kind ? k.geo() : null, spin: spins ? q.geo() : null }; topKinds.set(kind, o); return o;
}

// ---------- the light underneath ----------
let glowTex: THREE.Texture | null = null;
function glowPlane(half: { x: number; z: number }, c: THREE.Color) {
  if (!glowTex) { const v = document.createElement('canvas'); v.width = v.height = 128; const x = v.getContext('2d')!, g = x.createRadialGradient(64, 64, 8, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(v); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(half.x * 2 + 2.2, half.z * 2 + 1.8).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5 })); m.position.y = 0.1; m.renderOrder = 2; return m;
}

/** Every car the child made its own, for the parts that keep moving. */
const lively = new Set<THREE.Group>();
/** Build a car that looks like this. */
export function buildLook(look: CarLook): THREE.Group { const g = makeStyle(look.style, look.acc); dressCar(g, look); return g; }
/** Put a look on a car (also over an older one). */
export function dressCar(g: THREE.Group, look: CarLook) {
  const P = g.userData.car as CarParts; for (const o of (g.userData.worn as THREE.Object3D[]) ?? []) g.remove(o); const worn: THREE.Object3D[] = g.userData.worn = []; g.userData.look = look;
  g.userData.paint ??= P.body.material; P.body.material = look.paint || look.pattern ? paintOf({ ...look, paint: look.paint ?? (MAIN[look.style] === 0xf6f4ee ? 'white' : 'red') }) : g.userData.paint;
  // wheels, and the car stands higher on the big ones
  const all = [...P.front, P.rear]; g.userData.wheel ??= { g: all.map((w) => w.geometry), y: all.map((w) => w.position.y), s: all.map((w) => w.scale.clone()), r: P.wheelR, up: 0 }; const W = g.userData.wheel, w = look.wheels ? wheelsOf(look.wheels) : null, big = look.wheels === 'big' ? 1.42 : 1, up = (big - 1) * W.r * 0.95;
  all.forEach((m, i) => { m.geometry = w ? [w.l, w.r, w.rear][i] : W.g[i]; m.material = look.wheels === 'glow' ? litM : trimM; m.scale.copy(W.s[i]).multiply(new THREE.Vector3(i < 2 && big > 1 ? 1.35 : 1, big, big)); m.position.y = W.y[i] * big; });
  P.wheelR = W.r * big; const lift = up - W.up; W.up = up; if (lift) { for (const o of g.children) if (!all.includes(o as THREE.Mesh)) o.position.y += lift; P.roof += lift; P.sit = [P.sit[0], P.sit[1] + lift, P.sit[2]]; P.screen.y += lift; }
  const put = (o: THREE.Object3D) => { g.add(o); worn.push(o); return o; }, mesh = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(q, m); o.castShadow = true; return o; };
  const tz = P.half.z > 2.6 ? P.sit[2] - 0.1 : -0.45, ty = P.style === 'bus' ? 3.2 : P.roof - (P.siren ? 0.1 : 0.02);
  if (look.top) { const t = topOf(look.top); if (t.still) put(mesh(t.still, trimM)).position.set(0, ty, tz); if (t.spin) { const o = put(mesh(t.spin, trimM)); o.position.set(0, ty, tz); g.userData.spin = o; } else g.userData.spin = null; } else g.userData.spin = null;
  if (look.glow) { const c = new THREE.Color(itemOf('glow', look.glow)?.c ?? 0xffffff), m = put(glowPlane(P.half, c)) as THREE.Mesh; g.userData.under = look.glow === 'rainbow' ? m : null; } else g.userData.under = null;
  if (g.userData.spin || g.userData.under) lively.add(g); else lively.delete(g);
}
export const forget = (g: THREE.Group) => { lively.delete(g); };
let lt = 0;
/** propellers and disco balls turn, rainbow lights change */
export function updateLooks(dt: number) { lt += dt; for (const g of lively) { const s = g.userData.spin as THREE.Object3D | null, u = g.userData.under as THREE.Mesh | null; if (s) s.rotation.y += dt * ((g.userData.look as CarLook).top === 'disco' ? 1.6 : 9); if (u) (u.material as THREE.MeshBasicMaterial).color.setHSL((lt * 0.25) % 1, 1, 0.55); } }

// ---------- trails ----------
const N = 90, COLORS: Record<string, number[]> = { bubbles: [0xbdeaff, 0xd9c8ff, 0xffffff], hearts: [0xff3d7a, 0xff8fc7], stars: [0xffe14d, 0xffffff], flowers: [0xff9ed2, 0xffffff, 0xffd23f], slime: [0x86e02f, 0x4fc42a] };
/** Little hearts, stars, bubbles or flowers that a car leaves behind, and the rainbow road. */
export class Trails {
  private m: Record<string, THREE.InstancedMesh> = {}; private bits: { p: THREE.Vector3; v: THREE.Vector3; t: number; r: number }[] = []; private i = 0; private kind = ''; private wait = 0;
  private road: THREE.Mesh; private pts: { x: number; y: number; z: number; h: number }[] = []; private fade = 0; private static M = 60;
  constructor(scene: THREE.Scene) {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), S = (f: (s: THREE.Shape) => void) => { const s = new THREE.Shape(); f(s); return new THREE.ShapeGeometry(s, 8); };
    const G: Record<string, THREE.BufferGeometry> = {
      hearts: S((s) => { s.moveTo(0, -0.2); s.bezierCurveTo(-0.1, -0.09, -0.23, -0.01, -0.21, 0.08); s.bezierCurveTo(-0.19, 0.19, -0.04, 0.19, 0, 0.08); s.bezierCurveTo(0.04, 0.19, 0.19, 0.19, 0.21, 0.08); s.bezierCurveTo(0.23, -0.01, 0.1, -0.09, 0, -0.2); }),
      stars: S((s) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, r = i % 2 ? 0.09 : 0.22; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } }),
      flowers: S((s) => { for (let i = 0; i <= 40; i++) { const a = (i / 40) * PI * 2, r = 0.12 + 0.09 * Math.abs(Math.cos(a * 2.5)); if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } }),
      slime: new THREE.SphereGeometry(0.17, 10, 7), bubbles: new THREE.SphereGeometry(0.17, 12, 9),
    };
    const bub = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, depthWrite: false });
    for (const k of Object.keys(G)) { const o = new THREE.InstancedMesh(G[k], k === 'bubbles' ? bub : mat, N); o.count = 0; o.frustumCulled = false; o.userData.noCollide = true; const c = new THREE.Color(); for (let i = 0; i < N; i++) o.setColorAt(i, c.set(COLORS[k][i % COLORS[k].length])); scene.add(o); this.m[k] = o; }
    for (let i = 0; i < N; i++) this.bits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, r: 0 });
    // the rainbow road: a ribbon of seven colours
    const M = Trails.M, g = new THREE.BufferGeometry(), idx: number[] = [], col: number[] = [], c = new THREE.Color(); for (let i = 0; i < M; i++) for (let j = 0; j < 14; j++) { c.setHSL((Math.floor(j / 2) / 7) * 0.83, 0.95, 0.55); col.push(c.r, c.g, c.b, Math.pow(1 - i / (M - 1), 0.7) * 0.9); if (i < M - 1 && j % 2 === 0) { const a = i * 14 + j; idx.push(a, a + 1, a + 14, a + 1, a + 15, a + 14); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 14 * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); this.road = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.road.frustumCulled = false; this.road.visible = false; this.road.userData.noCollide = true; scene.add(this.road);
  }
  /** drawn once at load, under the ground, together with the car paint */
  warm(at: THREE.Vector3) {
    const m4 = new THREE.Matrix4().setPosition(at.x, at.y - 4, at.z), all = Object.values(this.m), b = new THREE.BoxGeometry(0.1, 0.1, 0.1).toNonIndexed(); b.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.attributes.position.count * 3).fill(1), 3));
    for (const o of all) { o.setMatrixAt(0, m4); o.count = 1; o.instanceMatrix.needsUpdate = true; } const parent = all[0].parent!, box = new THREE.Mesh(b, paintOf({ style: 'bug', acc: 0, paint: 'red' })); box.position.copy(at).y -= 4; box.frustumCulled = false; parent.add(box); this.road.visible = true;
    return () => { for (const o of all) o.count = 0; parent.remove(box); this.road.visible = false; };
  }
  /** `at`: the back of the car being driven, or null */
  update(dt: number, kind: string, at: THREE.Vector3 | null, h: number, speed: number) {
    const on = !!at && !!kind && Math.abs(speed) > 5; if (on && kind !== this.kind && kind !== 'rainbow') { this.kind = kind; for (const b of this.bits) b.t = 0; }
    this.wait -= dt;
    if (on && kind !== 'rainbow' && this.wait <= 0) { this.wait = 0.045; for (const s of [-1, 1]) { const b = this.bits[this.i++ % N], w = s * (0.3 + Math.random() * 0.6); b.p.set(at!.x + Math.cos(h) * w, at!.y + 0.3 + Math.random() * 0.5, at!.z - Math.sin(h) * w); b.v.set((Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 1.6); b.t = 1.7; b.r = Math.random() * 6; } }
    const live = this.bits.some((b) => b.t > 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    for (const k of Object.keys(this.m)) { const o = this.m[k], mine = k === this.kind && live; if (!mine) { if (o.count) o.count = 0; continue; }
      this.bits.forEach((b, i) => { b.t -= dt; const s = b.t > 0 ? Math.min(1, (1.7 - b.t) * 6, b.t * 1.6) : 0; if (b.t > 0) { b.v.y -= (k === 'slime' ? 5 : 0.7) * dt; b.v.multiplyScalar(1 - dt * 0.8); b.p.addScaledVector(b.v, dt); } o.setMatrixAt(i, m4.compose(b.p, q.setFromEuler(e.set(0, h + Math.sin(lt * 2 + b.r) * 0.9, Math.sin(lt * 3 + b.r) * 0.5)), sc.setScalar(Math.max(0.0001, s * (0.8 + (i % 4) * 0.2))))); }); o.count = N; o.instanceMatrix.needsUpdate = true; }
    // the rainbow follows the car like a road
    const r = on && kind === 'rainbow'; this.fade = r ? 1 : Math.max(0, this.fade - dt * 0.7);
    if (r) { const l = this.pts[0]; if (!l || Math.hypot(l.x - at!.x, l.y - at!.y, l.z - at!.z) > 0.7) { if (l && Math.hypot(l.x - at!.x, l.z - at!.z) > 14) this.pts.length = 0; this.pts.unshift({ x: at!.x, y: at!.y + 0.12, z: at!.z, h }); if (this.pts.length > Trails.M) this.pts.pop(); } } else if (!this.fade) this.pts.length = 0;
    this.road.visible = this.pts.length > 2 && this.fade > 0; if (this.road.visible) { (this.road.material as THREE.MeshBasicMaterial).opacity = this.fade; const P = this.road.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < Trails.M; i++) { const p = i === 0 && at ? { x: at.x, y: at.y + 0.12, z: at.z, h } : this.pts[Math.min(i, this.pts.length - 1)], cx = Math.cos(p.h), sx = Math.sin(p.h); for (let j = 0; j < 14; j++) { const w = (Math.floor((j + 1) / 2) / 7 - 0.5) * 1.7; P.setXYZ(i * 14 + j, p.x + cx * w, p.y, p.z - sx * w); } } P.needsUpdate = true; }
  }
}
