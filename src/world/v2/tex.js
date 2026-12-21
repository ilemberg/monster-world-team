import * as THREE from 'three';
import { rng } from './core.js';

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (o.rep) t.repeat.set(o.rep[0], o.rep[1]);
  return t;
}
export function rep(t, x, y) { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; }
// tileable fbm noise, values 0..1
export function fbm(size, base = 4, oct = 4, seed = 1) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o, R = rng(seed * 131 + o * 17), g = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) g[i] = R();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, x0 = Math.floor(fx), y0 = Math.floor(fy);
      let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      const a = g[y0 * n + x0], b = g[y0 * n + x1], c = g[y1 * n + x0], d = g[y1 * n + x1];
      out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
function pix(arr, size, f) {
  return canvas(size, size, x => {
    const im = x.createImageData(size, size);
    for (let i = 0; i < arr.length; i++) { const c = f(arr[i], i); im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
  });
}
function rrect(x, a, b, w, h, r, fill) { x.fillStyle = fill; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }
// rows of rounded stones: returns colour + bump canvases
function stones(size, rows, seed, o = {}) {
  const R = rng(seed), rh = size / rows, gap = o.gap ?? 5, base = o.base || [226, 205, 170], vary = o.vary ?? 22;
  const col = canvas(size, size, x => { x.fillStyle = o.grout || '#8a7868'; x.fillRect(0, 0, size, size); });
  const bump = canvas(size, size, x => { x.fillStyle = '#1c1c1c'; x.fillRect(0, 0, size, size); });
  const cx = col.getContext('2d'), bx = bump.getContext('2d');
  for (let r = 0; r < rows; r++) {
    let x = o.uniform ? -(r % 2) * rh * o.uniform / 2 : -R() * rh;
    while (x < size) {
      const w = o.uniform ? rh * o.uniform : rh * (0.9 + R() * 0.9), d = (R() - 0.5) * vary * 2, g = 150 + R() * 90 | 0;
      const fill = `rgb(${base[0] + d | 0},${base[1] + d | 0},${base[2] + d * 0.8 | 0})`;
      for (const ox of [0, -size, size]) {
        rrect(cx, x + ox + gap / 2, r * rh + gap / 2, w - gap, rh - gap, o.round ?? 10, fill);
        rrect(bx, x + ox + gap / 2, r * rh + gap / 2, w - gap, rh - gap, o.round ?? 10, `rgb(${g},${g},${g})`);
      }
      x += w;
    }
  }
  return { col, bump };
}
function normalFrom(h, size, k) {
  return pix(h, size, (v, i) => {
    const x = i % size, y = (i / size) | 0;
    const dx = (h[y * size + (x + 1) % size] - h[y * size + (x + size - 1) % size]) * k, dy = (h[((y + 1) % size) * size + x] - h[((y + size - 1) % size) * size + x]) * k;
    const l = Math.hypot(dx, dy, 1);
    return [(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255];
  });
}

export const T = {};
export function buildTextures() {
  const n1 = fbm(256, 4, 5, 3), n2 = fbm(512, 6, 5, 7), n3 = fbm(256, 16, 3, 11), n4 = fbm(256, 3, 4, 19);
  const g8 = v => { const g = v * 255; return [g, g, g]; };
  T.noise = tex(pix(n1, 256, g8), { srgb: false });
  T.fine = tex(pix(n3, 256, g8), { srgb: false });
  T.skinBump = tex(pix(n3, 256, v => g8(0.5 + (v - 0.5) * 1.6)), { srgb: false, rep: [5, 3] });
  T.grass = tex(pix(n2, 512, (v, i) => { const w = n2[(i * 7 + 5003) % n2.length]; const a = Math.min(1, Math.max(0, (v - 0.3) * 2.2)); return [86 + 62 * a + 30 * w, 178 + 44 * a, 76 + 34 * a - 20 * w]; }));
  T.grassBump = tex(pix(n3, 256, g8), { srgb: false });
  T.snowBump = tex(pix(n4, 256, g8), { srgb: false });
  T.rock = tex(pix(n1, 256, (v, i) => { const g = 120 + (v - 0.5) * 230 + (n3[i] - 0.5) * 60; return [g, g, g * 1.04]; }));
  T.rockBump = tex(pix(n1, 256, (v, i) => g8(Math.min(1, Math.max(0, 0.5 + (v - 0.5) * 2.2 + (n3[i] - 0.5) * 0.5)))), { srgb: false });
  T.asphalt = tex(pix(n3, 256, (v, i) => { const g = 62 + v * 36 + (n1[i] - 0.5) * 26; return [g, g * 1.02, g * 1.1]; }));
  T.waterN = tex(normalFrom(fbm(256, 5, 4, 23), 256, 34), { srgb: false });
  T.plaster = tex(pix(n1, 256, (v, i) => g8(0.72 + (v - 0.5) * 0.5 + (n3[i] - 0.5) * 0.22)), { srgb: false });
  const cb = stones(512, 8, 5, { base: [233, 214, 182], grout: '#9a8672' });
  T.cobble = tex(cb.col); T.cobbleBump = tex(cb.bump, { srgb: false });
  const cb2 = stones(512, 8, 9, { base: [205, 196, 206], grout: '#7d7890', vary: 16 });
  T.cobble2 = tex(cb2.col); T.cobble2Bump = tex(cb2.bump, { srgb: false });
  const bk = stones(512, 16, 6, { base: [232, 228, 222], grout: '#b9b2a8', uniform: 2.2, round: 3, gap: 4, vary: 12 });
  T.brick = tex(bk.col); T.brickBump = tex(bk.bump, { srgb: false });
  const st = stones(512, 6, 8, { base: [224, 226, 236], grout: '#8f93a8', uniform: 1.7, round: 8, gap: 6, vary: 12 });
  T.stone = tex(st.col); T.stoneBump = tex(st.bump, { srgb: false });
  // scalloped shingles (also monster scales), greyscale so the material colour tints them
  const sh = (bump) => canvas(256, 256, x => {
    x.fillStyle = bump ? '#333' : '#8d8d8d'; x.fillRect(0, 0, 256, 256);
    const rows = 8, rh = 32, w = 42.67;
    for (let r = rows; r >= -1; r--) for (let i = -1; i < 7; i++) {
      const cx = (i + (r & 1) * 0.5) * w + w / 2, cy = r * rh;
      const g = x.createLinearGradient(0, cy, 0, cy + rh * 1.2); g.addColorStop(0, bump ? '#444' : '#b9b9b9'); g.addColorStop(1, '#ffffff');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, w * 0.56, 0, Math.PI); x.fill();
      x.strokeStyle = bump ? '#111' : 'rgba(40,40,60,.55)'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, w * 0.56, 0, Math.PI); x.stroke();
    }
  });
  T.shingle = tex(sh(false)); T.shingleBump = tex(sh(true), { srgb: false });
  const R = rng(41);
  T.wood = tex(canvas(256, 256, x => {
    for (let p = 0; p < 4; p++) {
      const b = 190 + R() * 50 | 0; x.fillStyle = `rgb(${b},${b * 0.94 | 0},${b * 0.86 | 0})`; x.fillRect(0, p * 64, 256, 64);
      for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(90,60,30,${0.05 + R() * 0.16})`; x.lineWidth = 1 + R() * 2; const y = p * 64 + R() * 64; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + R() * 8 - 4, 170, y + R() * 8 - 4, 256, y); x.stroke(); }
      x.fillStyle = 'rgba(60,35,15,.55)'; x.fillRect(0, p * 64, 256, 3);
    }
  }));
  T.fur = tex(canvas(256, 256, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3400; i++) {
      const px = R() * 256, py = R() * 256, r = 1.6 + R() * 2.6;
      for (const ox of [0, 256, -256]) for (const oy of [0, 256, -256]) {
        const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(px + ox, py + oy, r, 0, 7); x.fill();
      }
    }
  }), { srgb: false, rep: [7, 4.5] });
  T.mosaic = tex(canvas(512, 64, x => {
    const cs = ['#ff5d73', '#ffd23f', '#2ec4b6', '#7a5cff', '#ff9f1c', '#4d9bff', '#ffffff'];
    x.fillStyle = '#2b3a78'; x.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 32; i++) {
      x.fillStyle = cs[i % cs.length]; x.beginPath(); x.moveTo(i * 16 + 8, 6); x.lineTo(i * 16 + 15, 32); x.lineTo(i * 16 + 8, 58); x.lineTo(i * 16 + 1, 32); x.fill();
      x.fillStyle = cs[(i + 3) % cs.length]; x.beginPath(); x.arc(i * 16, 8, 4, 0, 7); x.arc(i * 16, 56, 4, 0, 7); x.fill();
    }
  }));
  T.soft = tex(canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
}
// tower facade: colour map + emissive map of lit windows
export function facade(seed, cols, rows, o = {}) {
  const R = rng(seed), W = 256, H = 512, cw = W / cols, rh = H / rows;
  const lit = ['#ffd98a', '#ffe9b8', '#9fe8ff', '#ffb0e0', '#fff2c9'];
  const col = canvas(W, H, x => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const g = x.createLinearGradient(0, r * rh, 0, (r + 1) * rh); g.addColorStop(0, '#3c5f9e'); g.addColorStop(1, '#7fb6e6');
      x.fillStyle = g; x.beginPath(); x.roundRect(c * cw + cw * 0.18, r * rh + rh * 0.2, cw * 0.64, rh * 0.6, o.round ? cw * 0.3 : 3); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(c * cw + cw * 0.22, r * rh + rh * 0.24, cw * 0.2, rh * 0.5);
    }
    for (let r = 0; r < rows; r++) { x.fillStyle = 'rgba(0,0,30,.10)'; x.fillRect(0, r * rh, W, 3); }
  });
  const em = canvas(W, H, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (R() < 0.42) continue;
      x.fillStyle = lit[(R() * lit.length) | 0]; x.globalAlpha = 0.55 + R() * 0.45;
      x.beginPath(); x.roundRect(c * cw + cw * 0.18, r * rh + rh * 0.2, cw * 0.64, rh * 0.6, o.round ? cw * 0.3 : 3); x.fill();
    }
  });
  return { map: tex(col), emissiveMap: tex(em) };
}
