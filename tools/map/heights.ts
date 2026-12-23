// How high the ground and the water are at every dot of the map (see README.md). Use: node heights.mjs <folder>
import { heightAt, wildWater } from '../../src/world/terrain';
import { seaFloor } from '../../src/world/ocean';
import { writeFileSync } from 'fs';
const D = process.argv[2], W = 1900, H = 1069, XS = [[-2080, 0], [-1400, 180], [-262, 545], [262, 1135], [520, 1335], [1920, 1900]], ZS = [[-1000, 0], [-262, 168], [262, 596], [560, 714], [1644, 1069]];
const un = (p: number, t: number[][]) => { let i = 0; while (i < t.length - 2 && p > t[i + 1][1]) i++; return t[i][0] + (t[i + 1][0] - t[i][0]) * (p - t[i][1]) / (t[i + 1][1] - t[i][1]); };
const h = new Float32Array(W * H), w = new Float32Array(W * H).fill(-999);
for (let j = 0; j < H; j++) { const z = un(j + 0.5, ZS); for (let i = 0; i < W; i++) { const x = un(i + 0.5, XS), k = j * W + i, s = seaFloor(x, z); h[k] = s ?? heightAt(x, z); if (s != null) w[k] = -1.25; else { const q = wildWater(x, z); if (q != null) w[k] = q; } } }
writeFileSync(D + '/h.f32', Buffer.from(h.buffer)); writeFileSync(D + '/w.f32', Buffer.from(w.buffer));
