// The words the parts of mission 8 (The weather is broken) are written with: the weather as the story
// needs it, how Rumble looms over everything, lightning, the weather children who walk along, and the
// two instruments one reads the weather from: a thermometer and a bar graph.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import { Mold, pick, PI, rand, TAU, V, type Actor, type Stage } from '../tales/stage';
import { brolly, type Flap } from './weatherkids';
import type { Saga } from './saga';

export type Fall = 'rain' | 'snow' | 'storm';
export const KIDS = ['flurry', 'drip', 'sol', 'whoosh'] as const; export type KidId = (typeof KIDS)[number];
export const yell = (text: string) => void say(text, { who: 'kid' });
export const loud = (S: Stage, text: string) => S.k.title(text);
export const plain = (t: string) => t.replace(/<[^>]*>/g, ' ');
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { ss };

/** what falls from the sky now, how much snow lies, and which month it looks like (null: the real one) */
export function sky(M: Saga, fall: number, kind: Fall = 'rain', lies = 0, month: number | null = null) { const w = M.T.weather.story ??= { fall: 0, kind: 'rain', lies: 0 }; w.fall = fall; w.kind = kind; w.lies = lies; M.T.year.show(month); }
/** Flap flies along; he opens when it rains or snows */
export const flap = (S: Stage, M: Saga): Flap => brolly(S, M, () => (M.T.weather.story?.fall ? M.T.weather.rain : 0));

/** the weather children who are friends already walk along: beside the child, then in a row behind */
export function gang(S: Stage, who: readonly KidId[]) { who.forEach((id, i) => { const a = S.a(id), p = S.kid; if (!a.show || a.fly || Math.hypot(a.at.x - p.x, a.at.z - p.z) > 30) { a.put(p.x + (i % 2 ? 1.8 : -1.8), p.z - 1.2); a.far = true; } a.fly = false; a.show = 1; a.pose = {}; a.scale = a.base; if (i < 2) { a.side = i ? 1.8 : -1.8; a.chain = null; } else { a.side = null; a.chain = i - 1; } }); return who.map((id) => S.a(id)); }
/** they stand still here, in a half circle, and look at the child */
export function stand(S: Stage, who: readonly KidId[], c: THREE.Vector3, yaw: number, r = 3, gap = 0.55) { return who.map((id, i) => { const a = yaw + (i - (who.length - 1) / 2) * gap, q = S.a(id); q.side = q.chain = null; q.put(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r); q.show = 1; q.look = 'kid'; q.pose = {}; return q; }); }

/** a jagged flash from here to there */
export function bolts(S: Stage) {
  const l = Array.from({ length: 5 }, (_, b) => { const q = new Mold(); let x = 0, y = 1; const n = 7; for (let i = 0; i < n; i++) { const nx = i === n - 1 ? 0 : rand(-0.11, 0.11), ny = 1 - (i + 1) / n, d = Math.hypot(nx - x, y - ny), w = 0.05 - i * 0.004; q.box(w, d * 1.12, w, 0xfff0a0, (x + nx) / 2, (y + ny) / 2, 0, { rz: Math.atan2(-(nx - x), ny - y) + PI, g: 2.4 }); if (i === 2 + (b % 3)) q.box(w * 0.6, 0.2, w * 0.6, 0xfff0a0, nx + 0.07, ny - 0.06, 0, { rz: 0.9, g: 2 }); x = nx; y = ny; } const m = S.mesh(q); m.visible = false; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return { m, t: 0 }; }); const up = V(0, 1, 0), d = V();
  S.every((dt) => { for (const b of l) if (b.t > 0) { b.t -= dt; b.m.visible = b.t > 0 && Math.sin(b.t * 70) > -0.5; } });
  return (a: THREE.Vector3, z: THREE.Vector3, secs = 0.35, thick = 1) => { const b = l.find((q) => q.t <= 0) ?? l[0]; d.subVectors(a, z); const len = d.length(); b.m.position.copy(z); b.m.quaternion.setFromUnitVectors(up, d.normalize()); b.m.rotateY(rand(0, TAU)); const w = Math.max(3, Math.min(9, len * 0.16)) * thick; b.m.scale.set(w, len, w); b.t = secs; };
}
/** thunder: the picture shakes, everybody near jumps */
export function thunder(S: Stage, k = 1) { S.k.cam.kick(0.16 * k, 0.7 * k); S.k.startle(S.kid, 30); }

/** Rumble floats here, this big. `grow` changes the size over some seconds. */
export function rumble(S: Stage, at: THREE.Vector3, size: number) {
  const r = S.a('rumble'); r.side = r.chain = null; r.path = []; r.range = 2000; r.scale = size; r.put(at.x, at.z, undefined, at.y); const eye = S.kid.clone(); r.look = eye; S.every(() => { eye.copy(S.kid); }); r.show = 1; r.up = 1; r.pose = { emo: 'angry' }; r.voice = { who: 'rumble' }; let from = size, to = size, t = 1, T = 1; S.every((dt) => { if (t >= T) return; t += dt; const u = Math.min(1, t / T), e = u < 1 ? 1 - (1 - u) ** 3 * Math.cos(u * 9) : 1; r.scale = from + (to - from) * e; });
  return { a: r, grow(s: number, secs = 1.4) { from = r.scale; to = s; t = 0; T = secs; }, get size() { return r.scale; } };
}
export type Rum = ReturnType<typeof rumble>;
/** he says it so loudly that the ground shakes */
export const roar = async (S: Stage, R: Rum, text: string, zap = true) => { if (zap) R.a.pose.zap = 1; thunder(S, 0.8); await S.say(R.a, text); delete R.a.pose.zap; };

/** a bar graph for a card: names (a picture and a word), numbers, and lines every `step` */
export function bars(rows: [string, string, number][], step: number, top: number, unit: string, w = 470) {
  const H = 210, L = 58, B = 62, W = w, x0 = L, y = (v: number) => 14 + (H - 14) * (1 - v / top), bw = (W - L - 12) / rows.length; let s = `<svg viewBox="0 0 ${W} ${H + B}" width="${W}" style="display:block;margin:6px auto;max-width:86vw" font-family="Fredoka, system-ui, sans-serif">`;
  for (let v = 0; v <= top; v += step) s += `<line x1="${x0}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#d9deea' : '#5a6478'}" stroke-width="${v ? 1.5 : 3}"/><text x="${x0 - 9}" y="${y(v)}" text-anchor="end" dominant-baseline="central" font-size="17" font-weight="600" fill="#4a5468">${v}</text>`;
  rows.forEach(([e, n, v], i) => { const cx = x0 + bw * (i + 0.5), b = Math.min(58, bw * 0.62), r = Math.min(8, H - y(v)); s += v ? `<path d="M${cx - b / 2} ${H} V${y(v) + r} Q${cx - b / 2} ${y(v)} ${cx - b / 2 + r} ${y(v)} H${cx + b / 2 - r} Q${cx + b / 2} ${y(v)} ${cx + b / 2} ${y(v) + r} V${H} Z" fill="#3f8fe8"/>` : ''; s += `<text x="${cx}" y="${H + 24}" text-anchor="middle" font-size="26">${e}</text><text x="${cx}" y="${H + 50}" text-anchor="middle" font-size="17" font-weight="600" fill="#23305a">${n}</text>`; });
  return s + `<text x="16" y="${(H + 14) / 2}" font-size="15" font-weight="600" fill="#4a5468" text-anchor="middle" transform="rotate(-90 16 ${(H + 14) / 2})">${unit}</text></svg>`;
}
/** a thermometer as tall as a door and a half: from 0 to 100 degrees, a number every 20, a line every 5 */
export function thermo(S: Stage, at: THREE.Vector3, yaw: number, words: [string, number, string][] | null) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = yaw; S.group.add(g); S.after(() => g.removeFromParent()); const Y0 = 1.0, HI = 3.3, y = (v: number) => Y0 + (v / 100) * HI, q = new Mold();
  q.box(1.9, 4.5, 0.2, 0xe9dfc8, 0.1, 2.75, -0.16).cyl(0.95, 0.95, 0.2, 0xe9dfc8, 0.1, 5.0, -0.16, { rx: PI / 2, seg: 26 }).box(2.0, 0.3, 0.7, 0x7a5cff, 0.1, 0.15, -0.1).tor(1.0, 0.09, 0x7a5cff, 0.1, 5.0, -0.1, { arc: PI, n: 24 }); for (const s of [-1, 1]) q.box(0.12, 4.7, 0.26, 0x7a5cff, 0.1 + s * 0.96, 2.7, -0.14); // eyes on top: it looks as hot or cold as it is
  for (const s of [-1, 1]) q.ball(0.2, 0xffffff, 0.1 + s * 0.27, 5.12, 0.02, { seg: 14, g: 0.2 }).ball(0.1, 0x1b1430, 0.1 + s * 0.24, 5.1, 0.17, { seg: 10 }); q.tor(0.16, 0.03, 0x5a1430, 0.1, 4.86, 0.0, { arc: PI, rz: PI, n: 12 });
  q.cyl(0.17, 0.17, HI + 0.2, 0xcfdcf0, -0.18, Y0 + HI / 2 + 0.1, 0.0, { seg: 16 }).ball(0.17, 0xcfdcf0, -0.18, Y0 + HI + 0.2, 0, { seg: 14 }).ball(0.36, 0xe8263c, -0.18, 0.86, 0.02, { seg: 20, g: 0.35 }); for (let v = 0; v <= 100; v += 5) { const w = v % 20 ? (v % 10 ? 0.16 : 0.26) : 0.36; q.box(w, v % 20 ? 0.025 : 0.045, 0.03, 0x23305a, 0.06 + w / 2, y(v), 0.0); } q.box(0.9, 0.03, 0.03, 0x3f8fe8, 0.2, y(32), 0.01, { g: 0.4 }).box(0.09, 0.09, 0.03, 0x3f8fe8, 0.86, y(32), 0.01, { rz: PI / 4, g: 0.4 }); S.mesh(q, 0, 0, 0, 0, g);
  for (let v = 0; v <= 100; v += 20) S.label(String(v), 0.62, 0.34, null, '#23305a', g, 0.74, y(v), 0.02); const red = S.mesh(new Mold().cyl(0.105, 0.105, 1, 0xe8263c, 0, 0.5, 0, { seg: 14, g: 0.5 }), -0.18, 0.95, 0.09, 0, g); for (const [w, v, c] of words ?? []) S.label(w, 1.35, 0.56, c, '#ffffff', g, -1.75, y(v), 0.05);
  let v = 60; const T = { v, at: V(at.x, at.y, at.z), set(n: number) { v = T.v = Math.max(0, Math.min(100, n)); red.scale.y = Math.max(0.05, y(v) - 0.95); }, /** a place before it: right, up, near */ p: (a: number, b: number, c: number) => V(at.x + a * Math.cos(yaw) + c * Math.sin(yaw), at.y + b, at.z - a * Math.sin(yaw) + c * Math.cos(yaw)) }; T.set(60); return T;
}
/** a kind word: what the child says to somebody who is sad. A mean one feeds Rumble. */
export async function kind(S: Stage, who: string, text: string, good: string, bad: [string, string], hint: string, mean?: () => void) {
  let first = true; for (;;) { const l = [good, ...bad], o = [0, 1, 2].sort(() => Math.random() - 0.5); S.quizNow = o.indexOf(0); const i = await S.tell(who, text, o.map((k) => `💬 ${l[k]}`)); S.quizNow = null; yell(plain(l[o[i]])); await S.wait(0.6 + l[o[i]].length * 0.055); if (o[i] === 0) { S.score(first); const a = S.a(who); a.pose = { cheer: 1 }; a.feel('laugh', 3); S.k.sp.burst(V(a.at.x, a.at.y + 2, a.at.z), 36, [0xff5d8f, 0xff9ecb, 0xffd6e6], 3, 0.15, -1.2); await S.wait(1.2); a.pose = {}; return first; } first = false; const a = S.a(who); a.pose = { emo: 'sad' }; mean?.(); await S.say(who, hint); a.pose = {}; }
}
export const YES = () => pick(['Yes!', 'Right!', 'You got it!', 'Super!']);
