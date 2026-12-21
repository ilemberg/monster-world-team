// Rain showers that come and go (R starts or stops one). While it rains the sky dims,
// streets get shiny, puddles fill up with rings of ripples, and the street monsters walk
// about under umbrellas. Stepping in a puddle splashes; jumping into one makes a big
// splash that soaks the monsters nearby. A rainbow comes out after a shower.
import * as THREE from 'three';
import type { Walker } from '../actors/crowd';

const UMB = [0xff5d9e, 0xffc928, 0x3d8bff, 0x7bdc6a, 0xb388ff, 0xff8a3c];

export class Weather {
  /** 0 = dry, 1 = pouring */
  rain = 0;
  private want = 0;
  private timer = 150 + Math.random() * 90;   // until the next shower starts (or stops)
  private puddles: { p: THREE.Vector3; r: number; m: THREE.Mesh }[] = [];
  private puddleM: THREE.MeshStandardMaterial;
  private rings!: THREE.InstancedMesh;
  private built = false;
  private ringS: { p: THREE.Vector3; t: number; r: number }[] = [];
  private umbrellas = new Map<Walker, THREE.Group>();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); private v = new THREE.Vector3(); private s = new THREE.Vector3();
  /** a rainbow after the rain (main shows it) */
  onRainbow: (() => void) | null = null;

  constructor(private scene: THREE.Scene, private S: any, private groundAt: (x: number, z: number) => number | null, crowd: Walker[]) {
    // soft edges: a round fade baked into a little texture
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.65, '#ddd'); gr.addColorStop(1, '#000');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const soft = new THREE.CanvasTexture(c);
    this.puddleM = new THREE.MeshStandardMaterial({ color: 0xb8c8de, roughness: 0.02, metalness: 0.92, alphaMap: soft, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, envMapIntensity: 1.2 });
    this.makeRings(); this.makeUmbrellas(crowd);
  }
  /** puddles: on the plaza, the walking half of the ring and the boulevard (after physics is ready, to find the ground) */
  private makePuddles() {
    const scene = this.scene, groundAt = this.groundAt;
    const spots: [number, number][] = [];
    let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, r = 5.5 + R() * 9; spots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let i = 0; i < 10; i++) { const a = R() * Math.PI, r = 16.5 + R() * 5; spots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let i = 0; i < 14; i++) spots.push([(R() - 0.5) * 7, 26 + R() * 100]);
    if (groundAt(0, 10) == null) return; // physics not ready yet: try again next frame
    this.built = true;
    for (const [x, z] of spots) {
      const y = groundAt(x, z); if (y == null) continue;
      const r = 0.6 + R() * 0.9;
      const shape = new THREE.Shape();
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, rr = r * (0.75 + R() * 0.35); k ? shape.lineTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr) : shape.moveTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr); }
      const geo = new THREE.ShapeGeometry(shape, 4), uv = geo.attributes.uv, ps = geo.attributes.position;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.5 + ps.getX(k) / (r * 2.9), 0.5 + ps.getY(k) / (r * 2.3));
      const m = new THREE.Mesh(geo, this.puddleM);
      m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 6; m.position.set(x, y + 0.015, z); m.receiveShadow = true; m.renderOrder = 1;
      scene.add(m);
      this.puddles.push({ p: new THREE.Vector3(x, y, z), r: r * 1.1, m });
    }
  }
  private makeRings() {
    const scene = this.scene;
    // ripple rings where drops land
    const ringG = new THREE.RingGeometry(0.8, 1, 24);
    this.rings = new THREE.InstancedMesh(ringG, new THREE.MeshBasicMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.35, depthWrite: false }), 160);
    this.rings.frustumCulled = false; this.rings.renderOrder = 2; scene.add(this.rings);
    for (let i = 0; i < 160; i++) { this.ringS.push({ p: new THREE.Vector3(), t: Math.random(), r: 0.2 }); this.rings.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); }
  }
  private makeUmbrellas(crowd: Walker[]) {
    // an umbrella for every street monster (one material per colour, shared)
    const tops = UMB.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, side: THREE.DoubleSide }));
    const stickM = new THREE.MeshStandardMaterial({ color: 0x333344 }), tipM = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const topG = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), stickG = new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), tipG = new THREE.SphereGeometry(0.05, 8, 6);
    crowd.forEach((w, i) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(topG, tops[i % UMB.length]);
      top.scale.set(0.95, 0.45, 0.95); top.castShadow = false; g.add(top);
      const stick = new THREE.Mesh(stickG, stickM);
      stick.position.y = -0.1; g.add(stick);
      const tip = new THREE.Mesh(tipG, tipM); tip.position.y = 0.47; g.add(tip);
      g.position.set(0.25, w.m.top + 0.75, 0); g.visible = false;
      w.m.g.add(g);
      this.umbrellas.set(w, g);
    });
  }

  /**
   * Show everything rain uses for a moment so the graphics card can get ready for it
   * at load, instead of stalling the first time a shower starts. Returns a function that puts it back.
   */
  warm() {
    const S = this.S, tmp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.puddleM);
    this.scene.add(tmp);
    const list: THREE.Object3D[] = [S.rain, this.rings, ...this.umbrellas.values()];
    const was = list.map((o) => o.visible), op = [S.rainMat.opacity, this.puddleM.opacity];
    list.forEach((o) => { o.visible = true; }); S.rainMat.opacity = 0.01; this.puddleM.opacity = 0.01; tmp.position.y = -3;
    return () => { list.forEach((o, i) => { o.visible = was[i]; }); S.rainMat.opacity = op[0]; this.puddleM.opacity = op[1]; this.scene.remove(tmp); tmp.geometry.dispose(); };
  }

  /** Start or stop a shower now. */
  toggle() { this.want = this.want > 0.5 ? 0 : 1; this.timer = this.want ? 100 + Math.random() * 40 : 180 + Math.random() * 120; }

  /** The nearest puddle (for the ghost's ideas). */
  nearestPuddle(x: number, z: number) { let b: THREE.Vector3 | null = null, bd = Infinity; for (const p of this.puddles) { const d = Math.hypot(p.p.x - x, p.p.z - z); if (d < bd) { bd = d; b = p.p; } } return b; }
  /** Is this spot in a puddle (that has water in it)? */
  puddleAt(x: number, z: number) {
    if (this.rain < 0.25) return null;
    for (const p of this.puddles) if (Math.hypot(p.p.x - x, p.p.z - z) < p.r) return p.p;
    return null;
  }

  update(dt: number, wt: number, around: THREE.Vector3, indoors: boolean) {
    if (!this.built) this.makePuddles();
    this.timer -= dt;
    if (this.timer <= 0) this.toggle();
    const was = this.rain;
    this.rain += Math.sign(this.want - this.rain) * Math.min(Math.abs(this.want - this.rain), dt / 6);
    if (was > 0.5 && this.rain <= 0.5) this.onRainbow?.();
    const r = this.rain, S = this.S;
    // the sky and the streets
    S.dir.intensity *= 1 - 0.6 * r;
    S.hemi.intensity *= 1 - 0.25 * r;
    this.scene.fog!.color.lerp(new THREE.Color(0x8c97a8), 0.55 * r);
    (this.scene.fog as THREE.FogExp2).density = 0.0015 * (1 + 0.9 * r);
    S.setWet(Math.min(1, r * 1.4));
    // drops: streaks falling around the camera's target
    S.rainMat.opacity = 0.75 * r; S.rain.visible = r > 0.01 && !indoors;
    if (S.rain.visible) {
      const p = S.rain.geometry.attributes.position.array as Float32Array;
      S.rainSeed.forEach((s: number[], i: number) => {
        const x = around.x + (s[0] - 0.5) * 60, z = around.z + (s[2] - 0.5) * 60;
        const y = around.y + 26 - ((s[1] * 28 + wt * 24 * s[3]) % 28);
        p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + 0.16; p[i * 6 + 4] = y - 1.1; p[i * 6 + 5] = z;
      });
      S.rain.geometry.attributes.position.needsUpdate = true;
    }
    // puddles fill up; rings of ripples where drops land
    this.puddleM.opacity = Math.min(0.85, r * 1.3);
    let k = 0;
    for (const rs of this.ringS) {
      rs.t += dt * 1.6;
      if (rs.t >= 1) {
        rs.t = 0;
        const pd = this.puddles[(Math.random() * this.puddles.length) | 0];
        if (pd && r > 0.2 && Math.random() < r) { const a = Math.random() * 6.28, d = Math.random() * pd.r * 0.8; rs.p.set(pd.p.x + Math.cos(a) * d, pd.p.y + 0.03, pd.p.z + Math.sin(a) * d); rs.r = 0.12 + Math.random() * 0.15; }
        else rs.r = 0;
      }
      const sc = rs.r * (0.3 + rs.t * 1.6);
      this.m4.compose(this.v.copy(rs.p), this.q, this.s.set(sc, sc, sc * (1 - rs.t)));
      this.rings.setMatrixAt(k++, rs.r ? this.m4 : this.m4.makeScale(0, 0, 0));
    }
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.visible = r > 0.05;
    // umbrellas open over the monsters
    for (const [w, g] of this.umbrellas) {
      const open = Math.max(0, Math.min(1, (r - 0.15) * 3));
      g.visible = open > 0.02 && !w.duel;
      g.scale.set(open, 0.4 + 0.6 * open, open);
      g.rotation.z = Math.sin(wt * 2 + w.ph) * 0.08 - 0.12;
    }
  }
}
