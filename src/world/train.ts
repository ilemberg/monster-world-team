// The sky train: an elevated loop on pillars. Two stations on the plaza circle (west and
// east) and one a little way out, at the park end of the boulevard. The train runs all
// the time and stops at every station; a glass lift at each station takes the child up
// to the platform. Monsters ride along in the seats. Later the line will reach new parts
// of the world.
import * as THREE from 'three';
import { fuse } from './fuse';
import { thin, SOFT } from '../engine/thin';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { TrainState } from '../net/railway';
import { WILD_OUT, MOUNTAIN_STATION, MOUNTAIN_SIDE, JUNGLE_STATION, JUNGLE_SIDE, DESERT_STATION, DESERT_SIDE, heightAt, FUN_SIDE, FUN_STATION } from './terrain';

export const TRACK_Y = 7.2;                // top of the beam
const FLOOR = 0.45;                          // the car's floor above the beam
const CAR_LEN = 9, CAR_W = 2.7, CAR_H = 3.0, GAP = 0.8, NCARS = 2;
const VMAX = 14, VWILD = 24, ACC = 2.6, DWELL = 7, /** with the child on board every stop is longer: plenty of time to get off */ DWELL_KID = 16;
const CLEAR = 6.5; // the beam's top above the ground out in the wild
const PLAT_OFF = CAR_W / 2 + 0.15 + 1.25;   // platform centre, from the track centre
const LIFT_OFF = CAR_W / 2 + 0.15 + 2.5 + 1.0;

export interface Station { name: string; ground: number; s: number; p: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; lift: THREE.Vector3; cabin: THREE.Mesh; top: number; deckSpot: THREE.Vector3; bridgeSpot: THREE.Vector3 }
export interface Rider { m: any; car: number; seat: number; ph: number; name: string; talkT: number; seed: number }
const RIDER_NAMES = ['Bibble', 'Zorp', 'Mimsy', 'Grumbo', 'Tikka', 'Wobblo', 'Fizz', 'Noodle', 'Pip'];

/**
 * The loop, in travel order: up the east side of the boulevard, round the plaza, down the
 * west side, out west along the park street, north to the party desert, then the wild lands (mountains, then jungle),
 * and back in along the other side of the same street.
 */
function loopPoints() {
  const P: [number, number][] = [[2.4, 110], [2.4, 88], [2.4, 70], [2.4, 40]];
  for (const a of [70, 30, 0, -45, -90, -135, -180, -210, -250]) { const r = (a * Math.PI) / 180; P.push([Math.cos(r) * 25, Math.sin(r) * 25]); }
  P.push([-2.4, 40], [-2.4, 70], [-2.4, 100], [-2.4, 118], [-4.45, 127.55], [-9.4, 129.6], [-40, 129.6], [-120, 129.6], [-200, 129.6], [-240, 129.6]);
  P.push(...WILD_OUT);
  P.push([-240, 134.4], [-150, 134.4], [-60, 134.4], [-20, 134.4], [-9.6, 134.4], [-1.11, 130.89], [2.4, 122.4]);
  return P.map(([x, z]) => new THREE.Vector3(x, 0, z));
}

function label(text: string) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#23305a'; x.beginPath(); x.roundRect(4, 4, 504, 120, 30); x.fill();
  x.fillStyle = '#ffc928'; x.beginPath(); x.arc(64, 64, 34, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#23305a'; x.font = '700 44px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🚝', 64, 66);
  x.fillStyle = '#fff'; x.font = '700 58px Fredoka, system-ui'; x.fillText(text, 300, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Train {
  readonly group = new THREE.Group();
  readonly stations: Station[] = [];
  /** the blue stripe under the beam: it glows at night */
  readonly trim = new THREE.MeshStandardMaterial({ color: 0x3d8bff, roughness: 0.45 });
  readonly cars: THREE.Group[] = [];
  /** seat spots in car space: x, y (seat surface), z, and facing (0 = forward) */
  readonly seats: [number, number, number][] = [];
  readonly riders: Rider[] = [];
  private roofs: THREE.Object3D[][] = [];
  /** Take the first car's roof off so the camera can look in from above (while the child walks about inside). */
  openRoof(on: boolean) { for (const o of this.roofs[0]) o.visible = !on; }
  private len = 0;
  /** the posts that hold up the line; a car squeezes past them (k = seconds since) */
  private pillars: { m: THREE.Mesh; k: number }[] = [];
  /** A car drives through here: any pillar in the way goes thin like rubber for a moment. */
  push(p: THREE.Vector3) { for (const q of this.pillars) if ((q.m.position.x - p.x) ** 2 + (q.m.position.z - p.z) ** 2 < 6.5) q.k = Math.min(q.k, 0.08); }
  private samples: { p: THREE.Vector3; h: number }[] = [];
  private step = 0.5;
  /** where the front of the train is along the loop (metres) */
  s = 0;
  speed = 0;
  /** stopped at this station (doors open when doors = 1) */
  at: Station | null = null;
  doors = 0;
  /** keep the doors open (the child is getting on or off) */
  hold = false;
  /** the child on board wants to get off here: the doors stay open */
  wait = false;
  /** the child drives: how hard they push (-1 brakes .. 1 goes), and full speed */
  driver: { go: number; fast: boolean } | null = null;
  private dwell = 0;
  // ---------- the friend's browser runs the train (net/railway.ts) ----------
  /** what it said last; null = this browser runs it */ remote: TrainState | null = null; /** the family's clock now */ clock = 0;
  /** what the friend wants, while we run it */ readonly guest = { hold: false, wait: false, on: false };
  /** the stop our child wants to go straight to, -1 = none */ wish = -1;
  /** tells the one who runs the train to come here; false = that is us */ asks: (st: Station) => boolean = () => false;
  state(t: number): TrainState { const n = (st: Station | null) => (st ? this.stations.indexOf(st) : -1); return { s: Math.round(this.s * 100) / 100, v: Math.round(this.speed * 100) / 100, at: n(this.at), doors: this.doors > 0.5 ? 1 : 0, next: this.next, dwell: this.dwell, called: n(this.called), t: Math.round(t) }; }
  /** from now on this browser runs it, from where it is */
  takeOver() { const r = this.remote!; this.remote = null; this.next = r.next; this.dwell = Math.max(2, r.dwell); this.called = this.stations[r.called] ?? null; if (!this.at && r.at >= 0) this.next = r.at; }
  private follow(dt: number) {
    const r = this.remote!, st = this.stations[r.at] ?? null; this.called = this.stations[r.called] ?? null; this.next = r.next;
    if (st && this.at === st) { this.doors = Math.max(0, Math.min(1, this.doors + (r.doors ? dt : -dt) / 0.9)); return; }
    this.at = null; this.doors = 0; const next = this.stations[r.next], room = this.wrap(next.s - r.s), goal = st ? st.s : r.s + Math.min(r.v * Math.max(0, Math.min(1500, this.clock - r.t)) / 1000, room > 0 && room < 200 && r.v < 30 ? room : 1e9); let e = this.wrap(goal - this.s); if (e > this.len / 2) e -= this.len;
    if (Math.abs(e) > 60) { this.s = this.wrap(goal); this.speed = r.v; } else { this.speed = Math.max(0, r.v + e * 1.6); this.s = this.wrap(this.s + (r.v + e * 1.6) * dt); }
    if (st && Math.abs(e) < 0.06) { this.s = st.s; this.speed = 0; this.at = st; }
  }
  private next = 0;
  private doorPanels: { m: THREE.Mesh; dir: number; side: number }[][] = [];
  private t = 0;

  constructor(scene: THREE.Scene, RAPIER: R, world: InstanceType<R['World']>) {
    scene.add(this.group);
    const curve = new THREE.CatmullRomCurve3(loopPoints(), true, 'centripetal');
    this.len = curve.getLength();
    const n = Math.ceil(this.len / this.step);
    this.step = this.len / n;
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = curve.getPointAt(u % 1), tg = curve.getTangentAt(u % 1);
      this.samples.push({ p, h: Math.atan2(tg.x, tg.z) });
    }
    // height: 7.2 m over the city; out in the wild it follows the ground, smoothed so the ride is gentle
    const N = this.samples.length, want = this.samples.map((q) => Math.max(TRACK_Y, heightAt(q.p.x, q.p.z) + CLEAR));
    let y = want.slice();
    const wrap = (i: number) => ((i % N) + N) % N;
    const maxOver = (arr: number[], r: number) => arr.map((_, i) => { let m = -1e9; for (let k = -r; k <= r; k++) m = Math.max(m, arr[wrap(i + k)]); return m; });
    const blur = (arr: number[], r: number) => arr.map((_, i) => { let s2 = 0; for (let k = -r; k <= r; k++) s2 += arr[wrap(i + k)]; return s2 / (2 * r + 1); });
    y = maxOver(y, 40);
    for (let k = 0; k < 3; k++) y = blur(y, 50);
    y = y.map((v, i) => Math.max(v, want[i] - 1.5));
    for (let k = 0; k < 2; k++) y = blur(y, 20);
    this.samples.forEach((q, i) => { q.p.y = Math.abs(q.p.x) < 232 && Math.abs(q.p.z) < 232 && y[i] < TRACK_Y + 0.05 ? TRACK_Y : y[i]; });
    this.buildTrack(RAPIER, world);
    // stations: two on the plaza circle, one out at the park
    this.addStation('Plaza West', new THREE.Vector3(-23.5, 0, 8.55), new THREE.Vector3(0, 0, 0), RAPIER, world);
    this.addStation('Plaza East', new THREE.Vector3(23.5, 0, 8.55), new THREE.Vector3(0, 0, 0), RAPIER, world);
    this.addStation('Park', new THREE.Vector3(-2.4, 0, 100), new THREE.Vector3(-30, 0, 100), RAPIER, world);
    this.addStation('Party Desert', DESERT_STATION, DESERT_SIDE, RAPIER, world);
    this.addStation('Fun Park', FUN_STATION, FUN_SIDE, RAPIER, world);
    this.addStation('Mountains', MOUNTAIN_STATION, MOUNTAIN_SIDE, RAPIER, world);
    this.addStation('Jungle', JUNGLE_STATION, JUNGLE_SIDE, RAPIER, world);
    this.stations.sort((a, b) => a.s - b.s);
    for (let k = 0; k < NCARS; k++) this.cars.push(this.buildCar(k));
    this.addRiders();
    // start stopped at the first plaza station
    const st = this.stations.find((x) => x.name === 'Plaza West')!;
    this.s = st.s; this.at = st; this.doors = 1; this.dwell = 4; this.next = (this.stations.indexOf(st) + 1) % this.stations.length;
    this.place();
  }

  // ---------- the loop ----------
  private wrap(s: number) { return ((s % this.len) + this.len) % this.len; }
  /** A point and heading on the loop. */
  at_(s: number, out = new THREE.Vector3()) {
    const f = this.wrap(s) / this.step, i = Math.floor(f), u = f - i;
    const a = this.samples[i], b = this.samples[Math.min(this.samples.length - 1, i + 1)];
    out.lerpVectors(a.p, b.p, u);
    let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    return { p: out, h: a.h + dh * u };
  }
  private nearestS(x: number, z: number) {
    let best = 0, bd = Infinity;
    this.samples.forEach((q, i) => { const d = (q.p.x - x) ** 2 + (q.p.z - z) ** 2; if (d < bd) { bd = d; best = i * this.step; } });
    return best;
  }

  private buildTrack(RAPIER: R, world: InstanceType<R['World']>) {
    const beamM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.6 });
    const trimM = this.trim;
    // the beam: a box tube along the loop, with a blue stripe on each side
    const tube = (w: number, d0: number, d1: number, m: THREE.Material) => {
      const pos: number[] = [], idx: number[] = [];
      const n = this.samples.length;
      for (const q of this.samples) {
        const rx = Math.cos(q.h), rz = -Math.sin(q.h);
        for (const [sx, d] of [[-1, d0], [1, d0], [1, d1], [-1, d1]] as const) pos.push(q.p.x + rx * sx * w, q.p.y + d, q.p.z + rz * sx * w);
      }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
        const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = a + 4, d = b + 4;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m2 = new THREE.Mesh(g, m); m2.castShadow = true; m2.receiveShadow = true; this.group.add(m2);
    };
    tube(0.55, -0.95, 0, beamM);
    tube(0.57, -0.55, -0.35, trimM);
    // pillars never stand in a road: where the track runs over a street, the pillar steps out onto
    // the sidewalk and holds the track up with an arm; over a crossing there is no pillar at all
    const hw = (k: number) => (k === 0 ? 5 : 4) + 1.4;
    const street = (v: number) => { const k = Math.round(v / 44); return Math.abs(k) <= 5 ? { c: k * 44, w: hw(k), d: v - k * 44 } : null; };
    const inCity = (x: number, z: number) => Math.abs(x) < 234 && Math.abs(z) < 234;
    const ring = (x: number, z: number) => z < 0 && Math.hypot(x, z) < 23.5;
    const colG = new THREE.CylinderGeometry(0.42, 0.55, 1, 16), capG = new THREE.BoxGeometry(1.5, 0.5, 1.5), armG = new THREE.BoxGeometry(1, 0.55, 0.9);
    for (let s = 0; s < this.len; s += 13) {
      const { p, h } = this.at_(s);
      if (ring(p.x, p.z)) continue;
      let bx = p.x, bz = p.z;
      if (inCity(p.x, p.z)) {
        const sx = street(p.x), sz = street(p.z);
        const onX = sx && Math.abs(sx.d) < sx.w, onZ = sz && Math.abs(sz.d) < sz.w;
        if (onX && onZ) continue; // a crossing
        if (onX) bx = sx!.c + Math.sign(sx!.d || 1) * (sx!.w + 0.6);
        if (onZ) bz = sz!.c + Math.sign(sz!.d || 1) * (sz!.w + 0.6);
        if (ring(bx, bz)) continue;
        const nx = street(bx), nz = street(bz);
        if ((nx && Math.abs(nx.d) < nx.w) || (nz && Math.abs(nz.d) < nz.w)) continue; // moved into another street
      }
      const gy = heightAt(bx, bz) - 0.5, top = p.y - 0.9, ph = top - gy;
      if (ph < 1) continue;
      const col = new THREE.Mesh(colG, beamM); col.scale.y = ph; col.position.set(bx, gy + ph / 2, bz); col.castShadow = true; this.group.add(col); this.pillars.push({ m: col, k: 9 });
      const cap = new THREE.Mesh(capG, trimM); cap.position.set(p.x, p.y - 1.05, p.z); cap.rotation.y = h; this.group.add(cap);
      const off = Math.hypot(bx - p.x, bz - p.z);
      if (off > 0.3) { const arm = new THREE.Mesh(armG, beamM); arm.scale.x = off + 1; arm.position.set((bx + p.x) / 2, p.y - 1.05, (bz + p.z) / 2); arm.rotation.y = -Math.atan2(bz - p.z, bx - p.x); arm.castShadow = true; this.group.add(arm); }
      thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(ph / 2, 0.5).setTranslation(bx, gy + ph / 2, bz).setCollisionGroups(SOFT)).handle);
    }
  }

  private addStation(name: string, near: THREE.Vector3, inside: THREE.Vector3, RAPIER: R, world: InstanceType<R['World']>) {
    const s = this.nearestS(near.x, near.z);
    const { p, h } = this.at_(s, new THREE.Vector3());
    const t = new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
    const n = new THREE.Vector3(t.z, 0, -t.x);
    if (n.dot(inside.clone().sub(p)) < 0) n.multiplyScalar(-1);
    // the station stands on the ground under the track (0 in the city, the hillside in the wild)
    const gy = heightAt(p.x + n.x * LIFT_OFF, p.z + n.z * LIFT_OFF);
    const g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = Math.atan2(n.x, n.z); this.group.add(g);
    // in g: +z points away from the track (toward the lift), x runs along the track
    const top = p.y + FLOOR - gy; // in the station's own space (its floor is the ground)
    const deckM = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.7 });
    const edgeM = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.5 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0xff7aa8, roughness: 0.5 });
    const canopyM = new THREE.MeshStandardMaterial({ color: 0xff9ec4, roughness: 1, envMapIntensity: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }); // matt and faint: the camera looks through it
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfeaff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
    const box = (w: number, hh: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const pz = PLAT_OFF;
    box(11, 0.4, 2.5, deckM, 0, top - 0.2, pz);
    box(11, 0.06, 0.3, edgeM, 0, top + 0.01, pz - 1.1);           // the yellow line by the edge
    box(11, 0.06, 0.05, roofM, 0, top + 1.0, pz + 1.22);             // a rail at the back
    box(11, 1.0, 0.04, glassM, 0, top + 0.5, pz + 1.22);
    for (const x of [-5.3, 5.3]) box(0.12, 3.2, 0.12, deckM, x, top + 1.6, pz + 1.0);
    box(11.6, 0.12, 3.0, canopyM, 0, top + 3.25, pz - 0.1).castShadow = false;
    box(0.5, top - 0.4, 0.5, deckM, -4, (top - 0.4) / 2, pz + 0.6);
    box(0.5, top - 0.4, 0.5, deckM, 4, (top - 0.4) / 2, pz + 0.6);
    // the name, on both faces of a sign under the roof
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: label(name), side: THREE.DoubleSide }));
    sign.position.set(0, top + 2.7, pz - 0.4); g.add(sign);
    // the glass lift: a tube from the ground, with a cabin floor that rides up and down
    const lz = LIFT_OFF;
    const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, top + 2.6, 28, 1, true, 0.5, Math.PI * 2 - 1.0), glassM);
    tubeM.position.set(0, (top + 2.6) / 2, lz); tubeM.rotation.y = Math.PI; g.add(tubeM);
    const ring = (y: number) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 32), edgeM); r.rotation.x = Math.PI / 2; r.position.set(0, y, lz); g.add(r); };
    ring(0.05); ring(top); ring(top + 2.6);
    const lidM = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 28), roofM); lidM.position.set(0, top + 2.7, lz); g.add(lidM);
    box(1.3, 0.4, 1.4, deckM, 0, top - 0.2, (pz + lz) / 2 + 0.45); // a little bridge from the lift to the platform
    const cabin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 28), edgeM); cabin.position.set(0, 0.08, lz); g.add(cabin);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({ map: label(name), side: THREE.DoubleSide }));
    ground.position.set(0, 3.4, lz + 1.05); g.add(ground);
    fuse(g, [cabin]);
    g.updateMatrixWorld(true);
    const lift = new THREE.Vector3(0, 0, lz).applyMatrix4(g.matrixWorld); lift.y = gy;
    // the lift's glass is solid from outside (its door faces away from the track)
    const back = new THREE.Vector3(0, 0, lz - 0.9).applyMatrix4(g.matrixWorld);
    world.createCollider(RAPIER.ColliderDesc.cylinder(1.3, 0.3).setTranslation(back.x, gy + 1.3, back.z).setCollisionGroups(SOFT));
    for (const x of [-4, 4]) { const q = new THREE.Vector3(x, 0, pz + 0.6).applyMatrix4(g.matrixWorld); world.createCollider(RAPIER.ColliderDesc.cylinder(top / 2, 0.3).setTranslation(q.x, gy + top / 2, q.z).setCollisionGroups(SOFT)); }
    // you can walk about on the platform: a floor, glass walls round it, an invisible fence on the track side
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, g.rotation.y, 0));
    const solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => {
      const c = new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(c.x, c.y, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
    };
    solid(5.5, 0.2, 1.25, 0, top - 0.2, pz);
    solid(0.65, 0.2, (lz - 1.0 - (pz + 1.25)) / 2 + 0.05, 0, top - 0.2, (pz + 1.25 + lz - 1.0) / 2);
    solid(5.5, 0.8, 0.05, 0, top + 0.8, pz - 1.3);
    solid(2.4, 0.6, 0.05, -3.1, top + 0.6, pz + 1.22); solid(2.4, 0.6, 0.05, 3.1, top + 0.6, pz + 1.22);
    for (const x of [-5.5, 5.5]) solid(0.05, 0.6, 1.25, x, top + 0.6, pz);
    for (const x of [-0.7, 0.7]) solid(0.05, 0.6, (lz - 1.0 - (pz + 1.25)) / 2, x, top + 0.6, (pz + 1.25 + lz - 1.0) / 2);
    solid(0.7, 0.8, 0.05, 0, top + 0.8, lz - 1.0); // the lift's door, shut unless you ride it
    const deckSpot = new THREE.Vector3(0, top, pz + 0.3).applyMatrix4(g.matrixWorld);
    const bridgeSpot = new THREE.Vector3(0, top, lz - 1.5).applyMatrix4(g.matrixWorld);
    this.stations.push({ name, ground: gy, s, p: p.clone(), n, t, lift, cabin, top: top + gy, deckSpot, bridgeSpot });
  }

  // ---------- the cars ----------
  private buildCar(k: number) {
    const g = new THREE.Group(); this.group.add(g);
    const bodyM = new THREE.MeshPhysicalMaterial({ color: k ? 0x7fd8ff : 0xff9ecb, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const whiteM = new THREE.MeshStandardMaterial({ color: 0xfffbef, roughness: 0.5 });
    const floorM = new THREE.MeshStandardMaterial({ color: 0x8a7fd0, roughness: 0.8 });
    const seatM = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.6 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0xcff0ff, roughness: 0.15, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.15 });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const L = CAR_LEN, W = CAR_W, H = CAR_H, f = FLOOR;
    // the skirt that hugs the beam, the floor, the roof
    box(W - 0.2, 0.5, L - 0.6, bodyM, 0, 0.05, 0);
    box(1.2, 0.7, L - 1.0, bodyM, 0, -0.35, 0);
    box(W, 0.1, L, floorM, 0, f, 0);
    // a glass dome roof, so you can see the sky and the buildings going by (and the camera can see in)
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, L, 24, 1, false, Math.PI / 2, Math.PI), glassM);
    roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.42); roof.position.set(0, f + H - 0.55, 0); g.add(roof);
    const roofParts: THREE.Object3D[] = [roof]; this.roofs.push(roofParts);
    for (let z = -L / 2 + 0.1; z <= L / 2; z += L / 6) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(W / 2, 0.06, 6, 20, Math.PI), whiteM);
      rib.scale.set(1, 0.42, 1); rib.position.set(0, f + H - 0.55, z); g.add(rib); roofParts.push(rib);
    }
    // sides: a low panel, a window band, posts; a doorway in the middle of each side
    for (const sd of [-1, 1]) {
      const x = sd * (W / 2 - 0.05);
      for (const [z0, z1] of [[-L / 2, -0.8], [0.8, L / 2]]) {
        const zl = z1 - z0, zm = (z0 + z1) / 2;
        box(0.1, 0.95, zl, bodyM, x, f + 0.5, zm);
        box(0.08, 1.45, zl, glassM, x, f + 1.7, zm);
        box(0.12, 0.3, zl, bodyM, x, f + 2.55, zm);
        for (let zz = z0 + 0.06; zz <= z1; zz += zl / 3) box(0.14, 1.5, 0.12, whiteM, x, f + 1.7, zz);
      }
      box(0.12, 0.3, 1.6, bodyM, x, f + 2.55, 0); // over the door
    }
    // the two ends: the front one is a big round nose on the first car
    for (const e of [-1, 1]) {
      box(W, 0.95, 0.1, bodyM, 0, f + 0.5, e * (L / 2 - 0.05));
      box(W - 0.1, 1.45, 0.08, glassM, 0, f + 1.7, e * (L / 2 - 0.05));
      box(W, 0.3, 0.12, bodyM, 0, f + 2.55, e * (L / 2 - 0.05));
    }
    if (k === 0) {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), bodyM);
      nose.scale.set(W / 2, 1.3, 1.3); nose.rotation.x = Math.PI / 2; nose.position.set(0, f + 1.0, L / 2); g.add(nose);
      const eyeM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), pupM = new THREE.MeshStandardMaterial({ color: 0x1b1b2f, roughness: 0.2 });
      for (const sx of [-0.55, 0.55]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), eyeM); e.position.set(sx, f + 1.65, L / 2 + 0.75); g.add(e);
        const pp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), pupM); pp.position.set(sx, f + 1.65, L / 2 + 1.03); g.add(pp);
      }
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24, Math.PI), pupM); smile.rotation.z = Math.PI; smile.position.set(0, f + 1.0, L / 2 + 1.08); g.add(smile);
    }
    // forward-facing seats in pairs on each side of the aisle, two rows either side of the doors
    for (const z of [-3.1, -1.75, 1.75, 3.1]) for (const sx of [-0.72, 0.72]) {
      box(0.95, 0.12, 0.6, seatM, sx, f + 0.45, z);
      box(0.95, 0.7, 0.12, seatM, sx, f + 0.8, z - 0.3);
      box(0.12, 0.45, 0.5, whiteM, sx, f + 0.22, z);
      if (k === 0) this.seats.push([sx, f + 0.52, z]);
    }
    // grab poles by the doors, glowing lights in the roof
    for (const z of [-0.9, 0.9]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, H - 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.8, roughness: 0.25 })); pl.position.set(0, f + (H - 0.6) / 2, z); g.add(pl); }
    // sliding doors: two panels each side
    const panels: { m: THREE.Mesh; dir: number; side: number }[] = [];
    for (const sd of [-1, 1]) for (const dir of [-1, 1]) {
      const d = box(0.07, 2.4, 0.8, glassM, sd * (W / 2 - 0.02), f + 1.25, dir * 0.4);
      const frame = box(0.09, 2.4, 0.08, whiteM, 0, 0, dir * 0.38, d); frame.position.set(0, 0, dir * 0.38);
      panels.push({ m: d, dir, side: sd });
    }
    this.doorPanels.push(panels);
    fuse(g, [...roofParts, ...panels.map((q) => q.m)]);
    return g;
  }

  /** A rider is talking to the child: turn round, talk and laugh for a few seconds. */
  talk(r: Rider, secs = 3.5) { r.talkT = secs; }
  /** Car-space floor point to world space. */
  carToWorld(car: number, x: number, z: number, out = new THREE.Vector3()) { return out.set(x, FLOOR + 0.05, z).applyMatrix4(this.cars[car].matrixWorld); }
  private addRiders() {
    const cols = [0xff7a59, 0xb388ff, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab, 0xa3e635, 0xff5ca8, 0x7fd8ff];
    const shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['horns', 'antenna', 'ears', 'tuft', 'fin', 'spikes', 'floppy', 'stalks'];
    // car 0 keeps a free seat by each door for the child; car 1 is fuller
    const spots: [number, number][] = [[0, 0], [0, 1], [0, 5], [0, 6], [0, 7], [1, 0], [1, 3], [1, 4], [1, 7]];
    spots.forEach(([car, seat], i) => {
      const m = makeMonster({ color: cols[i % cols.length], shape: shapes[i % 6], eyes: 1 + (i % 3), top: tops[(i * 3 + 1) % 8], size: 0.62 });
      this.group.add(m.g);
      this.riders.push({ m, car, seat, ph: i * 1.7, name: RIDER_NAMES[i % RIDER_NAMES.length], talkT: 0, seed: i * 7 + 3 });
    });
  }

  /** A seat (0-7) in a car, in the world: position of the seat surface and the way it faces. */
  seatWorld(car: number, seat: number, out = new THREE.Vector3()) {
    const [x, y, z] = this.seats[seat];
    const g = this.cars[car];
    out.set(x, y, z).applyMatrix4(g.matrixWorld);
    return { p: out, facing: g.rotation.y };
  }
  /** The seat the child takes: the free one nearest the platform side door. */
  kidSeat(st: Station, taken: (seat: number) => boolean = () => false) {
    const k = this.kidSide(st); return taken(k) ? 5 - k : k;
  }
  private kidSide(st: Station) {
    const g = this.cars[0], right = new THREE.Vector3(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y));
    return st.n.dot(right) > 0 ? 3 : 2; // seats 2/3 are the row just behind the door (left / right)
  }
  /** Points for walking in: on the platform by the door, just inside the door. */
  doorSpots(st: Station) {
    const g = this.cars[0], c = g.position;
    const top = st.top;
    const out = new THREE.Vector3(c.x, top, c.z).addScaledVector(st.n, PLAT_OFF - 0.55);
    const inn = new THREE.Vector3(c.x, top, c.z).addScaledVector(st.n, 0.1);
    return { out, inn };
  }
  /** Lift points: at the bottom outside its door, inside at the bottom, at the top, and on the platform. */
  liftSpots(st: Station) {
    const L = st.lift, n = st.n;
    return {
      front: L.clone().addScaledVector(n, 1.7),
      inside: L.clone(),
      top: new THREE.Vector3(L.x, st.top, L.z),
      deck: new THREE.Vector3(L.x, st.top, L.z).addScaledVector(n, -(LIFT_OFF - PLAT_OFF) - 0.2),
    };
  }
  /** Raise or lower a lift's cabin floor (feet height). */
  setCabin(st: Station, y: number) { st.cabin.position.y = y - st.ground + 0.02 - 0.06; }

  get running() { return !this.at; }
  /** a station that called the train: it skips the other stops and hurries there */
  called: Station | null = null;
  call(st: Station) {
    if (this.at === st || this.asks(st)) return;
    this.called = st; this.come = st;
    this.next = this.stations.indexOf(st);
    if (this.at && !this.hold) this.dwell = Math.min(this.dwell, 1.2); // close the doors and go
    // far away? it comes round the last bend at once, so it is here in a few seconds
    if (this.wrap(st.s - this.s) > 130 && !this.kid && !this.guest.on) { // (never with a child on board)
      this.at = null; this.doors = 0; this.s = this.wrap(st.s - 120); this.speed = 34; this.place(); }
  }

  /** somebody at this stop called it: it goes there first */ private come: Station | null = null;
  /** straight on to this stop, past the others (somebody on board wants to go there) */
  express(st: Station) { this.wish = this.stations.indexOf(st); if (this.remote || this.come) return; if (this.at || this.called === st) { if (this.at) this.next = this.stations.indexOf(st); return; } this.called = st; this.next = this.stations.indexOf(st); }

  /** Each frame: drive the train along the loop, stop at stations, open the doors, pose the riders. */
  update(dt: number) {
    this.t += dt;
    for (const q of this.pillars) if (q.k < 1.5) { q.k += dt; const w = q.k >= 1.5 ? 1 : 1 - 0.85 * Math.min(1, q.k * 9) * Math.exp(-q.k * 2.5) * (0.6 + 0.4 * Math.cos(q.k * 12)); q.m.scale.x = q.m.scale.z = w; }
    if (this.remote) { this.follow(dt); this.place(); return; }
    if (this.at) {
      this.dwell -= dt;
      const D = this.driver, stay = this.hold || this.guest.hold || (D ? D.go < 0.2 && !D.fast : this.wait || this.guest.wait), closing = this.dwell <= 1.2 && !stay;
      this.doors = Math.max(0, Math.min(1, this.doors + (closing ? -dt : dt) / 0.9));
      if (this.dwell <= 0 && !stay && this.doors === 0) this.at = null; // `next` already points past this station
      if (stay) this.dwell = Math.max(this.dwell, 2);
    } else {
      const st = this.stations[this.next];
      const d = this.wrap(st.s - this.s), D = this.driver;
      if (D) { // let go near a station and it rolls in and stops by itself; keep going and it runs through
        const wild = Math.max(Math.abs(this.at_(this.s).p.x), Math.abs(this.at_(this.s).p.z)) > 236, go = D.fast ? 1 : D.go, pull = go < 0.2 && d < 60 && d > 0.02 && this.speed * this.speed < 28 * d + 6;
        const want = pull ? Math.min(Math.max(this.speed, 3), Math.sqrt(2 * 9 * d) + 0.4) : go > 0 ? go * (D.fast ? (wild ? 70 : 34) : wild ? 38 : 20) : 0;
        this.speed += want > this.speed ? Math.min(want - this.speed, 9 * dt) : Math.max(want - this.speed, -(pull ? 40 : go < -0.2 ? 16 : go > 0 ? 6 : 3.5) * dt);
        const move = this.speed * dt; this.called = this.come = null;
        if (pull && d - move < 0.05) { this.s = st.s; this.speed = 0; this.at = st; this.dwell = DWELL_KID; this.next = (this.next + 1) % this.stations.length; }
        else { this.s = this.wrap(this.s + move); if (move >= d) this.next = (this.next + 1) % this.stations.length; }
        this.place(); return;
      }
      const rush = this.called === st, acc = rush ? ACC * 3 : ACC;
      const vmax = rush ? (d > 260 && Math.max(Math.abs(this.at_(this.s).p.x), Math.abs(this.at_(this.s).p.z)) > 236 ? 62 : 45) : Math.max(Math.abs(this.at_(this.s).p.x), Math.abs(this.at_(this.s).p.z)) > 236 ? VWILD : VMAX;
      const want = Math.min(vmax, Math.sqrt(2 * acc * Math.max(0, d)) + 0.4);
      this.speed = Math.min(want, this.speed + acc * dt);
      const move = Math.min(d, this.speed * dt);
      this.s = this.wrap(this.s + move);
      if (d - move < 0.02) { if (this.called === st) this.called = null; if (this.come === st) this.come = null; this.s = st.s; this.speed = 0; this.at = st; this.dwell = this.kid || this.guest.on ? DWELL_KID : DWELL; this.next = (this.next + 1) % this.stations.length; }
    }
    this.place();
  }

  private kid: THREE.Vector3 | null = null;
  /** Where the child is (so talking riders look at them). */
  setKid(p: THREE.Vector3 | null) { this.kid = p; }

  private place() {
    // car 0's middle sits at s; car 1 follows behind
    for (let k = 0; k < NCARS; k++) {
      const sc = this.s - k * (CAR_LEN + GAP);
      const a = this.at_(sc - CAR_LEN * 0.4), b = this.at_(sc + CAR_LEN * 0.4);
      const g = this.cars[k];
      g.position.copy(a.p).lerp(b.p, 0.5);
      g.rotation.set(-Math.atan2(b.p.y - a.p.y, Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z)), Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z), 0, 'YXZ');
      g.updateMatrixWorld(true);
      // doors: open only on the platform side
      const right = new THREE.Vector3(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y));
      const side = this.at ? Math.sign(this.at.n.dot(right)) : 0;
      for (const d of this.doorPanels[k]) d.m.position.z = d.dir * (0.4 + (d.side === side ? this.doors * 0.78 : 0));
    }
    for (const r of this.riders) {
      const { p, facing } = this.seatWorld(r.car, r.seat, new THREE.Vector3());
      r.m.g.position.set(p.x, p.y - 0.28, p.z);
      // look out of the window now and then, wave when the doors open
      const look = Math.sin(this.t * 0.3 + r.ph) * 1.1;
      r.m.g.rotation.y = facing + look * 0.35;
      if (r.talkT > 0) {
        r.talkT -= 1 / 60;
        if (this.kid) { let d = Math.atan2(this.kid.x - p.x, this.kid.z - p.z) - facing; d = Math.atan2(Math.sin(d), Math.cos(d)); r.m.g.rotation.y = facing + Math.max(-1.3, Math.min(1.3, d)); }
        poseMonster(r.m, this.t + r.ph * 10, { emo: r.talkT < 1.2 ? 'laugh' : 'happy', talk: r.talkT > 1.2 ? 1 : 0, hop: r.talkT < 1.2 ? Math.abs(Math.sin(this.t * 9)) * 0.15 : 0, waveR: r.talkT > 2.5 ? 1 : 0 });
        continue;
      }
      poseMonster(r.m, this.t + r.ph * 10, { emo: this.at && this.doors > 0.5 ? 'happy' : Math.sin(this.t * 0.2 + r.ph) > 0.6 ? 'wow' : 'happy', waveR: this.at && this.doors > 0.5 ? Math.max(0, Math.sin(this.t * 3 + r.ph)) : 0 });
    }
  }

  /** The middle of the first car and the way the train is going (for the camera while riding). */
  view() { const g = this.cars[0]; return { p: g.position, h: g.rotation.y }; }
}
