// A big board on two poles: the name of the game, a score with the sum behind it, or a table with names.
import * as THREE from 'three';
import type { Kit } from '../kit';

export type Shown = { text: string } | { a: number; b: number; ai: string; bi: string; sum?: string; goal: number } | { rows: { name: string; cells: string[]; sum: string; turn?: boolean; /** the other team */ red?: boolean }[] };
export class Board {
  private c = document.createElement('canvas'); private tx: THREE.CanvasTexture; private last = '';
  constructor(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, w = 8.4, /** which way it looks (0 = south) */ ry = 0) {
    this.c.width = 1024; this.c.height = 288; this.tx = new THREE.CanvasTexture(this.c); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8; const h = (w * 288) / 1024, C = Math.cos(ry), S = Math.sin(ry), X = (a: number, b: number) => x + a * C + b * S, Z = (a: number, b: number) => z - a * S + b * C;
    for (const s of [-1, 1]) k.cyl(0.13, 0.16, y + h / 2 + 0.3, 0x2b3350, X(s * w * 0.42, -0.4), (y + h / 2) / 2 - 0.15, Z(s * w * 0.42, -0.4)); k.box(w + 0.3, h + 0.2, 0.26, 0x2b2350, X(0, -0.15), y, Z(0, -0.15), { ry }).box(w + 0.6, 0.16, 0.4, 0xffc83d, X(0, -0.1), y + h / 2 + 0.12, Z(0, -0.1), { ry }).box(w + 0.6, 0.16, 0.4, 0xffc83d, X(0, -0.1), y - h / 2 - 0.12, Z(0, -0.1), { ry });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tx, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.noCollide = true; g.add(m);
  }
  show(b: Shown) {
    const key = JSON.stringify(b); if (key === this.last) return; this.last = key; const c = this.c, x = c.getContext('2d')!, w = c.width, h = c.height; x.fillStyle = '#1b2140'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const T = (s: string, cx: number, cy: number, px: number, col: string, max = 0) => { x.fillStyle = col; do { x.font = `700 ${px}px Fredoka, system-ui, sans-serif`; px -= 4; } while (max && x.measureText(s).width > max && px > 20); x.fillText(s, cx, cy); };
    if ('text' in b) T(b.text, w / 2, h / 2 + 6, 124, '#ffe14d', w - 60);
    else if ('rows' in b) b.rows.forEach((r, i) => { const y = h * (i ? 0.74 : 0.27), n = r.cells.length; if (r.turn) { x.fillStyle = '#33407a'; x.beginPath(); x.roundRect(10, y - 64, w - 20, 128, 28); x.fill(); } T(r.name, 132, y + 6, 92, r.red ? '#ff8a94' : '#8fc4ff', 236); r.cells.forEach((s, j) => { const cx = 262 + (j + 0.5) * (590 / n); x.strokeStyle = '#4a558c'; x.lineWidth = 4; x.strokeRect(262 + j * (590 / n) + 4, y - 50, 590 / n - 8, 100); T(s, cx, y + 6, 92, '#ffffff', 590 / n - 14); }); T(r.sum, 938, y + 6, 104, '#ffe14d', 150); });
    else { for (const s of [0, 1]) { x.fillStyle = s ? '#e8434f' : '#2f7fe0'; x.beginPath(); x.roundRect(s ? w - 384 : 20, 24, 364, h - 48, 34); x.fill(); T(String(s ? b.b : b.a), s ? w - 250 : 250, h / 2 + 10, 200, '#ffffff', 220); T(s ? b.bi : b.ai, s ? w - 80 : 80, h / 2 + 8, 92, '#ffffff', 110); } if (b.sum) { const [l, r] = b.sum.split(' = '); T(l, w / 2, h * 0.36, 62, '#ffe14d', 210); T('= ' + r, w / 2, h * 0.68, 70, '#ffe14d', 210); } else { T(b.goal ? '⭐' : '', w / 2, h * 0.38, 90, '#fff'); if (b.goal) T(`to ${b.goal}`, w / 2, h * 0.74, 48, '#8f9bd0'); } }
    this.tx.needsUpdate = true;
  }
}
