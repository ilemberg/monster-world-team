// The children's shirts for a ball game, over whatever is worn: number 1 and number 2, blue or red.
import * as THREE from 'three';
import { TEAM_COL } from '../court/ballers';

export class Vests {
  private g: THREE.Group[] = []; private m: THREE.MeshStandardMaterial[][] = [];
  constructor(private home: THREE.Object3D) {
    for (const n of [0, 1]) {
      this.m.push(TEAM_COL.map((col) => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.fillRect(0, 6, 512, 6); x.fillRect(0, 116, 512, 6); x.font = '700 92px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of [128, 384]) x.fillText(String(n + 1), q, 68);
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide });
      }));
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.283, 0.3, 0.46, 26, 1, true), this.m[n][0]); v.rotation.y = -Math.PI / 2; v.scale.set(0.86, 1, 1); v.position.y = 0.32; v.userData.noCollide = true; const h = new THREE.Group(); h.add(v); h.visible = false; home.add(h); this.g.push(h);
    }
  }
  /** child number `i` (0 or 1) wears one; no figure = nobody does */
  put(i: number, kid: { torso: THREE.Object3D } | null | undefined, team: 0 | 1) { const v = this.g[i]; if (!v) return; if (!kid) { v.visible = false; return; } if (v.parent !== kid.torso) kid.torso.add(v); v.visible = true; (v.children[0] as THREE.Mesh).material = this.m[i][team]; }
  off() { for (const v of this.g) { v.visible = false; if (v.parent !== this.home) this.home.add(v); } }
}
