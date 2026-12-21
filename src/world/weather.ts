// Rain showers that come and go (R starts or stops one). While it rains the sky dims,
// streets get shiny, puddles fill up with rings of ripples, and the street monsters walk
// about under umbrellas. Stepping in a puddle splashes; jumping into one makes a big
// splash that soaks the monsters nearby. A rainbow comes out after a shower. Showers take
// turns: rain, snow, thunderstorm. Rain soaks the ground and snow piles up on it, both make it
// slippery, and the sun dries and melts them away (groundFx.ts draws it). In the mountains it
// always snows, in the desert never.
import * as THREE from 'three';
import type { Walker } from '../actors/crowd';
import { Kit } from './kit';
import { sky, isDry } from './groundFx';
import { snowAt, inWild } from './terrain';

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
  /** is this shower a thunderstorm? or snow, all over the city? */
  storm = false;
  snowy = false;
  private turn = 2;
  /** how soaked the ground is, and how much snow lies on it (0..1); they fade in the sun */
  get wet() { return sky.wet.value; }
  get snow() { return sky.snow.value; }
  private piles!: THREE.InstancedMesh; private pileAt = ''; private pileS: THREE.Vector4[] = [];
  private boltIn = 3; private flash = 0; private boomIn = -1;
  private bolts: THREE.Mesh[] = [];
  private flakes: THREE.Points; private flakeS: number[][] = [];
  /** a clap of thunder (main shakes the camera and makes the monsters jump) */
  onThunder: (() => void) | null = null;
  /** a rainbow after the rain (main shows it) */
  onRainbow: (() => void) | null = null;

  constructor(private scene: THREE.Scene, private S: any, private groundAt: (x: number, z: number) => number | null, crowd: Walker[]) {
    // soft edges: a round fade baked into a little texture
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.65, '#ddd'); gr.addColorStop(1, '#000');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const soft = new THREE.CanvasTexture(c);
    this.puddleM = new THREE.MeshStandardMaterial({ color: 0xb8c8de, roughness: 0.02, metalness: 0.92, alphaMap: soft, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, envMapIntensity: 1.2 });
    this.makeRings(); this.makeUmbrellas(crowd); this.makeBolts(); this.flakes = this.makeSnow(); this.makePiles();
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
  /** Three jagged bolts, shown one at a time, far off in the sky. */
  private makeBolts() {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 3), toneMapped: false, fog: false });
    for (let b = 0; b < 3; b++) {
      const k = new Kit(); let x = 0, y = 95;
      const seg = (x0: number, y0: number, x1: number, y1: number, w: number) => { const l = Math.hypot(x1 - x0, y1 - y0); k.box(w, l + w * 0.6, w, 0xffffff, (x0 + x1) / 2, (y0 + y1) / 2, 0, { rz: Math.atan2(-(x1 - x0), y1 - y0) }); };
      while (y > 0) { const nx = x + (Math.random() - 0.5) * 20, ny = y - 8 - Math.random() * 7; seg(x, y, nx, ny, 0.5 + y / 110); if (Math.random() < 0.35) { const bx = nx + (Math.random() - 0.5) * 34; seg(nx, ny, bx, ny - 14, 0.4); seg(bx, ny - 14, bx + (Math.random() - 0.5) * 14, ny - 26, 0.28); } x = nx; y = ny; }
      const m = k.mesh(this.scene); (m.material as THREE.Material).dispose(); (m as THREE.Mesh).material = mat; m.scale.set(1.4, 1.9, 1.4); m.castShadow = m.receiveShadow = false; m.visible = false; m.frustumCulled = false; this.bolts.push(m);
    }
  }
  /** Heaps of snow along the sidewalks near the child: they grow while it snows and shrink in the sun. */
  private makePiles() {
    const g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
    this.piles = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xb9c7dc, roughness: 0.85 }), 150);
    this.piles.count = 0; this.piles.visible = false; this.piles.receiveShadow = true; this.piles.frustumCulled = false; this.scene.add(this.piles);
  }
  private pilesNear(x: number, z: number) {
    const key = Math.round(x / 14) + ',' + Math.round(z / 14); if (key !== this.pileAt) {
      this.pileAt = key; this.pileS = [];
      const h = (a: number, b: number, c: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
      const cx = Math.round(x / 6), cz = Math.round(z / 6);
      for (let i = cx - 9; i <= cx + 9; i++) for (let j = cz - 9; j <= cz + 9; j++) {
        if (h(i, j, 1) > 0.34 || this.pileS.length >= 150) continue;
        const px = i * 6 + (h(i, j, 2) - 0.5) * 5, pz = j * 6 + (h(i, j, 3) - 0.5) * 5, d = (v: number) => Math.abs(v - Math.round(v / 44) * 44);
        if (Math.abs(px) > 232 || Math.abs(pz) > 232 || d(px) < 6 || d(pz) < 6 || Math.hypot(px, pz) < 5) continue; // never in the road
        const y = this.groundAt(px, pz); if (y == null || y > 1.2 || y < -0.4) continue;
        this.pileS.push(new THREE.Vector4(px, y - 0.03, pz, 0.45 + h(i, j, 4) * 0.8));
      }
    }
    const k = this.snow; let n = 0; this.piles.visible = k > 0.25;
    if (!this.piles.visible) return;
    for (const s of this.pileS) { const g = s.w * Math.min(1, (k - 0.25) * 1.6); this.piles.setMatrixAt(n++, this.m4.makeScale(g * 1.5, g * 0.55, g * 1.2).setPosition(s.x, s.y, s.z)); }
    this.piles.count = n; this.piles.instanceMatrix.needsUpdate = true;
  }
  /** How slippery the ground is at a spot: 0 dry .. 1. */
  slipAt(x: number, z: number) {
    if (isDry(x, z)) return 0;
    return Math.max(this.wet * 0.72, this.snow * 0.85, inWild(x, z) && snowAt(x, z) > 0.6 ? 0.4 : 0);
  }
  private makeSnow() {
    const n = 1400, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) this.flakeS.push([Math.random(), Math.random(), Math.random(), 0.7 + Math.random() * 0.6]);
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, gr = x.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#fffc'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.17, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff })); p.frustumCulled = false; p.visible = false; this.scene.add(p); return p;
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
    const list: THREE.Object3D[] = [S.rain, this.rings, this.flakes, this.piles, ...this.bolts, ...this.umbrellas.values()];
    const was = list.map((o) => o.visible), op = [S.rainMat.opacity, this.puddleM.opacity];
    list.forEach((o) => { o.visible = true; }); S.rainMat.opacity = 0.01; this.puddleM.opacity = 0.01; tmp.position.y = -3;
    return () => { list.forEach((o, i) => { o.visible = was[i]; }); S.rainMat.opacity = op[0]; this.puddleM.opacity = op[1]; this.scene.remove(tmp); tmp.geometry.dispose(); };
  }

  /** Start or stop a shower now. */
  toggle() { this.want = this.want > 0.5 ? 0 : 1; if (this.want) { this.turn = (this.turn + 1) % 3; this.snowy = this.turn === 1; this.storm = this.turn === 2; this.boltIn = 7; } this.timer = this.want ? 100 + Math.random() * 40 : 180 + Math.random() * 120; }

  /** The nearest puddle (for the ghost's ideas). */
  nearestPuddle(x: number, z: number) { let b: THREE.Vector3 | null = null, bd = Infinity; for (const p of this.puddles) { const d = Math.hypot(p.p.x - x, p.p.z - z); if (d < bd) { bd = d; b = p.p; } } return b; }
  /** Is this spot in a puddle (that has water in it)? */
  puddleAt(x: number, z: number) {
    if (this.wet < 0.35 || this.snow > 0.5) return null;
    for (const p of this.puddles) if (Math.hypot(p.p.x - x, p.p.z - z) < p.r) return p.p;
    return null;
  }

  update(dt: number, wt: number, around: THREE.Vector3, indoors: boolean, cold = 0, look = 0) {
    if (!this.built) this.makePuddles();
    this.timer -= dt;
    if (this.timer <= 0) this.toggle();
    const was = this.rain;
    this.rain += Math.sign(this.want - this.rain) * Math.min(Math.abs(this.want - this.rain), dt / 6);
    if (was > 0.5 && this.rain <= 0.5 && !this.snowy) this.onRainbow?.();
    const r = this.rain, S = this.S, dry = isDry(around.x, around.z);
    if (dry) cold = 0; else if (this.snowy) cold = Math.max(cold, Math.min(1, r * 3 + (this.want ? 1 : 0)));
    // the ground: rain soaks it, snow piles up; the sun dries and melts (slower at night)
    const sun = (1 - r) * (S.skyK && S.skyK.night > 0.5 ? 0.45 : 1), up = (v: number) => Math.max(0, Math.min(1, v));
    if (this.snowy && this.want) sky.snow.value = up(sky.snow.value + (r * dt) / 45);
    else { const melt = Math.min(sky.snow.value, dt * (r > 0.3 ? 1 / 25 : sun / 75)); sky.snow.value -= melt; sky.wet.value = up(sky.wet.value + melt * 1.6); }
    sky.wet.value = up(sky.wet.value + (r > 0.15 && !this.snowy ? (r * dt) / 9 : -(sun * dt) / (sky.snow.value > 0.05 ? 400 : 55)));
    this.pilesNear(around.x, around.z);
    // the sky and the streets
    S.dir.intensity *= 1 - (this.storm ? 0.85 : 0.6) * r;
    S.hemi.intensity *= 1 - (this.storm ? 0.45 : 0.25) * r;
    this.scene.fog!.color.lerp(new THREE.Color(this.storm ? 0x5d6680 : 0x8c97a8), 0.55 * r);
    (this.scene.fog as THREE.FogExp2).density = 0.0015 * (1 + 0.9 * r);
    S.setWet(Math.min(1, this.wet * 1.2) * (1 - 0.7 * this.snow));
    // drops: streaks falling around the camera's target
    S.rainMat.opacity = 0.75 * r * (1 - cold); S.rain.visible = !dry && r > 0.01 && cold < 0.95 && !indoors;
    if (S.rain.visible) {
      const p = S.rain.geometry.attributes.position.array as Float32Array;
      S.rainSeed.forEach((s: number[], i: number) => {
        const x = around.x + (s[0] - 0.5) * 60, z = around.z + (s[2] - 0.5) * 60;
        const y = around.y + 26 - ((s[1] * 28 + wt * 24 * s[3]) % 28);
        p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + 0.16; p[i * 6 + 4] = y - 1.1; p[i * 6 + 5] = z;
      });
      S.rain.geometry.attributes.position.needsUpdate = true;
    }
    // up in the mountains it snows: a little all the time, a lot when it would be raining
    const snow = indoors ? 0 : cold * (0.45 + 0.55 * r);
    this.flakes.visible = snow > 0.02;
    if (this.flakes.visible) {
      (this.flakes.material as THREE.PointsMaterial).opacity = Math.min(1, snow * 1.6);
      const p = this.flakes.geometry.attributes.position.array as Float32Array, n = Math.floor(this.flakeS.length * Math.min(1, snow + 0.1));
      this.flakes.geometry.setDrawRange(0, n);
      const wrap = (v: number, c: number, size: number) => c + ((((v - c) / size + 0.5) % 1 + 1) % 1 - 0.5) * size; // flakes stay put in the world while you walk through them
      for (let i = 0; i < n; i++) { const s = this.flakeS[i]; p[i * 3] = wrap(s[0] * 44 + Math.sin(wt * 0.9 * s[3] + i) * 1.2 + wt * 0.8, around.x, 44); p[i * 3 + 1] = wrap(s[1] * 24 - wt * 2.1 * s[3], around.y + 5, 24); p[i * 3 + 2] = wrap(s[2] * 44 + Math.cos(wt * 0.7 * s[3] + i) * 1.2, around.z, 44); }
      this.flakes.geometry.attributes.position.needsUpdate = true;
    }
    // thunderstorm: a bolt somewhere in view and one soft flash, then the boom a moment later
    if (this.storm && r > 0.75 && !indoors) {
      this.boltIn -= dt;
      if (this.boltIn <= 0) {
        this.boltIn = 7 + Math.random() * 8; this.flash = 1; this.boomIn = 0.9;
        const a = look + (Math.random() - 0.5) * 0.9, d = 130 + Math.random() * 60, b = this.bolts[(Math.random() * 3) | 0];
        b.position.set(around.x + Math.sin(a) * d, around.y - 4, around.z + Math.cos(a) * d); b.rotation.y = a; b.visible = true;
      }
    }
    if (this.boomIn > 0) { this.boomIn -= dt; if (this.boomIn <= 0) this.onThunder?.(); }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 2.2); const f = this.flash * this.flash; S.hemi.intensity *= 1 + 0.9 * f; this.scene.fog!.color.lerp(new THREE.Color(0xc9d4ff), 0.35 * f); if (this.flash < 0.25) this.bolts.forEach((b) => { b.visible = false; }); }
    // puddles fill up; rings of ripples where drops land
    this.puddleM.opacity = Math.min(0.85, this.wet * 1.1) * (1 - Math.min(1, this.snow * 1.6));
    let k = 0;
    for (const rs of this.ringS) {
      rs.t += dt * 1.6;
      if (rs.t >= 1) {
        rs.t = 0;
        if (r > 0.2 && !this.snowy && !dry && Math.random() < 0.6 * r) { // drops landing on the ground round the child
          const x = around.x + (Math.random() - 0.5) * 22, z = around.z + (Math.random() - 0.5) * 22, y = this.groundAt(x, z);
          if (y != null) { rs.p.set(x, y + 0.03, z); rs.r = 0.07 + Math.random() * 0.1; continue; }
        }
        const pd = this.puddles[(Math.random() * this.puddles.length) | 0];
        if (pd && r > 0.2 && Math.random() < r) { const a = Math.random() * 6.28, d = Math.random() * pd.r * 0.8; rs.p.set(pd.p.x + Math.cos(a) * d, pd.p.y + 0.03, pd.p.z + Math.sin(a) * d); rs.r = 0.12 + Math.random() * 0.15; }
        else rs.r = 0;
      }
      const sc = rs.r * (0.3 + rs.t * 1.6);
      this.m4.compose(this.v.copy(rs.p), this.q, this.s.set(sc, sc, sc * (1 - rs.t)));
      this.rings.setMatrixAt(k++, rs.r ? this.m4 : this.m4.makeScale(0, 0, 0));
    }
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.visible = r > 0.05 && !this.snowy;
    // umbrellas open over the monsters
    for (const [w, g] of this.umbrellas) {
      const open = this.snowy ? 0 : Math.max(0, Math.min(1, (r - 0.15) * 3));
      g.visible = open > 0.02 && !w.duel;
      g.scale.set(open, 0.4 + 0.6 * open, open);
      g.rotation.z = Math.sin(wt * 2 + w.ph) * 0.08 - 0.12;
    }
  }
}
