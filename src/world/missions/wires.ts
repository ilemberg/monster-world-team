// The wire game: a big board of tiles with pieces of wire on them. Turn the tiles until the power
// can run from the battery on the left to the lamp on the right. What the power reaches lights up.
// Two children have the same board, each with a cursor of their own: how far a tile is turned = where it began and
// every turn by either of them, so it does not matter who was first.
import * as THREE from 'three';
import { Mold, PI, V, type Stage } from '../tales/stage';
import { eye } from '../tales/rigs';
import { chances, kept, told } from './two';

const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0], OPEN = [[0, 2], [0, 1], [3, 0, 1]];
interface Tile { k: number; r: number; a: number; g: THREE.Group; off: THREE.Mesh; on: THREE.Mesh; live: boolean }
/** for tests: which tile to turn next (-1: none), and how the cursor gets there */
export const wiresNow = { tile: -1, cur: 0, n: 0 };

/** a way through the board that does not cross itself */
function way(n: number, { int, pick }: ReturnType<typeof chances>): number[] {
  for (;;) { const r0 = int(0, n - 1), l = [r0 * n], seen = new Set(l); for (let q = 0; q < 60; q++) { const i = l[l.length - 1], x = i % n, y = (i / n) | 0; if (x === n - 1 && l.length >= n + 2) return l; const o = [0, 1, 2, 3].filter((d) => { const a = x + DX[d], b = y + DY[d]; return a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a); }); if (!o.length) break; const d = pick(o), j = (y + DY[d]) * n + x + DX[d]; l.push(j); seen.add(j); } if (l[l.length - 1] % n === n - 1 && l.length >= n + 2) return l; }
}
const has = (t: Tile, s: number) => OPEN[t.k].some((o) => (o + t.r) % 4 === s);
/** Plays one board of `n` by `n` tiles that stands at `at` and looks along `yaw`; `no` = which board of this act. */
export async function wires(S: Stage, at: THREE.Vector3, yaw: number, n: number, no = 1) {
  const D = chances(S, `wires${no}.${n}`), { int, shuffle } = D, P = S.pair, id = `w${no}.${n}.`, far = kept(S), begun: number[] = [], own: number[] = [], lead = !S.mate || !!P?.lead;
  const G = new THREE.Group(); G.position.copy(at); G.rotation.y = yaw; S.group.add(G); S.after(() => G.removeFromParent()); const W = 1.06, H = n * W, y0 = 0.95, X = (i: number) => ((i % n) - (n - 1) / 2) * W, Y = (i: number) => y0 + W / 2 + ((i / n) | 0) * W;
  const path = way(n, D), side = (i: number, j: number) => [0, 1, 2, 3].find((d) => (i % n) + DX[d] === j % n && ((i / n) | 0) + DY[d] === ((j / n) | 0))!, first = path[0], last = path[path.length - 1];
  // the frame, the battery with its wire, and the lamp
  const f = new Mold(), C = 0x3b4a8a; f.box(H + 0.5, 0.25, 0.4, C, 0, y0 - 0.12, -0.1).box(H + 0.5, 0.25, 0.4, C, 0, y0 + H + 0.12, -0.1); for (const s of [-1, 1]) f.box(0.25, H + 0.5, 0.4, C, s * (H / 2 + 0.12), y0 + H / 2, -0.1).cyl(0.13, 0.16, y0, 0x28325e, s * (H / 2 - 0.2), y0 / 2, -0.1); f.box(H + 0.2, H + 0.2, 0.12, 0x1b2448, 0, y0 + H / 2, -0.2);
  const by = Y(first), ly = Y(last), L = H / 2 + 0.95; f.cyl(0.4, 0.4, 1.0, 0xff8a3c, -L, by, 0, { seg: 22 }).cyl(0.41, 0.41, 0.26, 0x2f3a5f, -L, by - 0.4, 0, { seg: 22 }).cyl(0.16, 0.16, 0.14, 0xcfd6e4, -L, by + 0.56, 0).box(0.75, 0.13, 0.13, 0xffe14d, -L + 0.62, by, 0.06, { g: 1 }); eye(f, -L - 0.13, by + 0.14, 0.36, 0.11, 0.03); eye(f, -L + 0.13, by + 0.14, 0.36, 0.11, 0.03); f.tor(0.13, 0.028, 0x5a1430, -L, by - 0.06, 0.39, { arc: PI, rz: PI, n: 12 }).cyl(0.22, 0.26, 0.3, 0x9aa5bd, L, ly - 0.42, 0, { seg: 18 }).box(0.6, 0.13, 0.13, 0x6b7690, L - 0.6, ly, 0.02).box(0.13, 0.4, 0.13, 0x6b7690, L - 0.32, ly - 0.2, 0.02); S.mesh(f, 0, 0, 0, 0, G);
  const lampOff = S.mesh(new Mold().ball(0.42, 0x8f9bb8, 0, 0, 0, { seg: 20 }), L, ly + 0.1, 0, 0, G), lampOn = S.mesh(new Mold().ball(0.46, 0xfff0a0, 0, 0, 0, { seg: 20, g: 1.5 }).tor(0.66, 0.05, 0xffe14d, 0, 0, 0, { g: 1.2, n: 26 }), L, ly + 0.1, 0, 0, G); lampOn.visible = false;
  const plate = (on: boolean, k: number) => { const q = new Mold(), c = on ? 0xffe14d : 0xa9b6da, g = on ? 1.1 : 0.42; q.box(0.98, 0.98, 0.1, on ? 0x4a4f9a : 0x323d6e, 0, 0, -0.05, { g: 0.2 }).box(0.9, 0.9, 0.04, on ? 0x5d63b8 : 0x3f4b80, 0, 0, 0.01, { g: 0.3 }); for (const s of OPEN[k]) q.box(s % 2 ? 0.52 : 0.17, s % 2 ? 0.17 : 0.52, 0.12, c, DX[s] * 0.25, DY[s] * 0.25, 0.08, { g }); q.ball(0.15, c, 0, 0, 0.09, { g, seg: 12 }); return q.geo(); };
  const offs = OPEN.map((_, k) => plate(false, k)), ons = OPEN.map((_, k) => plate(true, k)); S.after(() => [...offs, ...ons].forEach((q) => q.dispose()));
  const right = new Map<number, number>(), tiles: Tile[] = Array.from({ length: n * n }, (_, i) => {
    const q = path.indexOf(i); let k = int(0, 2), r = int(0, 3); if (q >= 0) { const a = q ? side(i, path[q - 1]) : 3, b = q < path.length - 1 ? side(i, path[q + 1]) : 1; k = (a + 2) % 4 === b ? 0 : 1; const ok = shuffle([0, 1, 2, 3]).find((v) => { const o = OPEN[k].map((s) => (s + v) % 4); return o.includes(a) && o.includes(b); })!; right.set(i, ok); do r = int(0, 3); while (k ? r === ok : r % 2 === ok % 2); }
    const g = new THREE.Group(); g.position.set(X(i), Y(i), 0); G.add(g); const t: Tile = { k, r, a: r, g, off: S.mesh(offs[k], 0, 0, 0, 0, g), on: S.mesh(ons[k], 0, 0, 0, 0, g), live: false }; return t; });
  for (const t of tiles) { begun.push(t.r); own.push(0); }
  const ring = (c: number, e: number) => S.mesh(new Mold().box(1.12 - e, 0.09, 0.12, c, 0, 0.53 - e / 2, 0.12, { g: 0.9 }).box(1.12 - e, 0.09, 0.12, c, 0, -0.53 + e / 2, 0.12, { g: 0.9 }).box(0.09, 1.12 - e, 0.12, c, 0.53 - e / 2, 0, 0.12, { g: 0.9 }).box(0.09, 1.12 - e, 0.12, c, -0.53 + e / 2, 0, 0.12, { g: 0.9 }), 0, 0, 0, 0, G), cur = ring(0xff5ca8, 0), pal = ring(0x5ce1ff, 0.2); pal.visible = false; let c2 = -1, busy = -9; /* the tile the friend is at, and when they last did something there */ P?.on(id + 'c', (i: number) => { if (i !== c2) busy = S.t; c2 = i; });
  let c = lead ? first : last, done = false, cool = 0, was = true, turns = 0;
  const ok = (i: number) => { const t = tiles[i], r = right.get(i)!; return t.k ? t.r === r : t.r % 2 === r % 2; };
  const flow = () => {
    for (const t of tiles) t.live = false; const todo: number[] = []; if (has(tiles[first], 3)) { tiles[first].live = true; todo.push(first); }
    while (todo.length) { const i = todo.pop()!, x = i % n, y = (i / n) | 0; for (let d = 0; d < 4; d++) { if (!has(tiles[i], d)) continue; const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; const j = b * n + a; if (!tiles[j].live && has(tiles[j], (d + 2) % 4)) { tiles[j].live = true; todo.push(j); } } }
    for (const t of tiles) { t.on.visible = t.live; t.off.visible = !t.live; } done = tiles[last].live && has(tiles[last], 1); const w = (lead ? path : [...path].reverse()).find((i) => !ok(i)); wiresNow.tile = done ? -1 : w ?? -1; wiresNow.n = n; wiresNow.cur = c;
  }; flow();
  const s = Math.sin(yaw), k = Math.cos(yaw), out = (a: number, b: number, h: number) => V(at.x + s * b + k * a, at.y + h, at.z + k * b - s * a), kid = S.k.player, stand = out(-H * 0.32 - (lead ? 0 : 1.15), 2.9, 0); let end = 0, tell = -1, tellT = 0;
  // what the friend has turned, and what to do when they are through already
  const hear = () => { let more = -1; tiles.forEach((t, i) => { const r = (begun[i] + own[i] + far(id + i)) % 4; if (r !== t.r) { t.r = r; more = i; busy = S.t; } }); if (P?.marked(`w${no}`) && !done) { for (const i of path) tiles[i].r = right.get(i)!; more = first; } if (more >= 0) { flow(); S.k.sp.burst(tiles[more].g.getWorldPosition(V()), 6, [0x5ce1ff, 0xffffff], 2.4, 0.1, -3); if (done) told(S, 'and you did it!'); } };
  await S.held({ how: 'wires', shot: () => ({ eye: out(0.4, 5.6 + n * 0.75, y0 + H * 0.62), at: out(0, 0, y0 + H * 0.46), fov: 46 }), off: () => { kid.carry = null; }, step: (dt, x, y, push) => {
    kid.carry = { x: stand.x, y: stand.y, z: stand.z, facing: yaw + PI + 0.18, vx: 0, vz: 0 }; cool -= dt; if (Math.hypot(x, y) < 0.3) cool = Math.min(cool, 0);
    if (!done) hear(); tellT -= dt; if (c !== tell || tellT < 0) { tell = c; tellT = 2; P?.tell(id + 'c', c); }
    if (!done) { if (cool <= 0 && Math.max(Math.abs(x), Math.abs(y)) > 0.45) { const a = (c % n) + (Math.abs(x) >= Math.abs(y) ? Math.sign(x) : 0), b = ((c / n) | 0) + (Math.abs(x) < Math.abs(y) ? Math.sign(y) : 0); let to = b * n + a, in_ = a >= 0 && b >= 0 && a < n && b < n; if (in_ && to === c2 && S.mate && S.t - busy < 4) { /* the friend works on this one: over it */ const e = a + Math.sign(a - (c % n)), g = b + Math.sign(b - ((c / n) | 0)); to = g * n + e; in_ = e >= 0 && g >= 0 && e < n && g < n; } if (in_) c = to; cool = 0.22; wiresNow.cur = c; } if (push && !was) { tiles[c].r = (tiles[c].r + 1) % 4; own[c]++; P?.add(id + c); turns++; flow(); const p = tiles[c].g.getWorldPosition(V()); S.k.sp.burst(p, tiles[c].live ? 12 : 4, tiles[c].live ? [0xffe14d, 0xffffff] : [0x9fb0d8], 2.4, 0.1, -3); } }
    was = push; for (const t of tiles) { let d = t.r - (t.a % 4); if (d < -0.001) d += 4; t.a += Math.min(d, dt * 9); if (Math.abs((t.a % 4) - t.r) < 0.001) t.a = t.r; t.g.rotation.z = (-t.a * PI) / 2; } cur.position.set(X(c), Y(c), 0.02); cur.scale.setScalar(1 + Math.sin(S.t * 6) * 0.025); cur.visible = !done; pal.visible = !done && c2 >= 0 && !!S.mate; if (pal.visible) pal.position.set(X(c2), Y(c2), 0.03);
    if (done) { if (!end) { P?.mark(`w${no}`); lampOn.visible = true; lampOff.visible = false; S.k.title('BZZZZZT!'); path.forEach((i, q) => { void S.wait(q * 0.07).then(() => S.k.sp.burst(tiles[i].g.getWorldPosition(V()), 14, [0xffe14d, 0xffffff, 0x8fd8ff], 3.4, 0.12, -2), () => {}); }); } end += dt; lampOn.scale.setScalar(1 + Math.sin(end * 14) * 0.08); } kid.act = { emo: done ? 'laugh' : 'happy', cheer: done ? 1 : 0 }; return end < 2.1; } });
  kid.act = null; S.score(turns <= path.length * 4); wiresNow.tile = -1; G.removeFromParent();
}
