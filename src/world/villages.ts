// Where monsters live out in nature: a frog village on stilts at a jungle lake with a waterfall
// and a river you can ride a log down, a mushroom village at a meadow pond, an igloo village
// round a steaming hot spring in the mountains, and a tent village at the desert oasis.
// Knock on doors, fish, bounce on lily pads, roast marshmallows, shake the coconut palms.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { staticBox } from '../engine/physics';
import { Kit, signTex } from './kit';
import { LAKES, RIVER_LINE, RIVER_HALF, lake, heightAt, wildWater } from './terrain';
import type { Usable } from './interiors';
import type { FunTools } from './cityFun';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
type Style = 'stilt' | 'shroom' | 'igloo' | 'tent';
export interface VillageTools extends FunTools { sit: (p: THREE.Vector3, facing: number, name: string) => void }
type Job = 'fish' | 'dance' | 'swim' | 'wave' | 'nap';
interface Folk { m: any; p: THREE.Vector3; ry: number; job: Job; ph: number; name: string; line: number; talk: number; v: Village; u: Usable }
interface Hut { p: THREE.Vector3; ry: number; door: THREE.Group; open: number; t: number; gift: boolean; line: number; v: Village; u: Usable }
interface Village { id: string; name: string; x: number; z: number; r: number; y: number; style: Style; huts: Hut[]; folk: Folk[]; fire: THREE.Vector3; host: any; g: THREE.Group }
interface Lily { x: number; z: number; y: number; m: THREE.Object3D; t: number }

const PAL = [0xff5ca8, 0xffc928, 0x5cffb0, 0x5ce1e6, 0xb388ff, 0xff8a3c];
const LINES: Record<Style, string[]> = {
  stilt: ['Ribbit! I mean, hello!', 'We jump on lily pads before breakfast.', 'The river goes all the way to Splash Lake. Ride the log!', 'I once caught a fish as big as my nose.', 'Our houses have wet feet!'],
  shroom: ['Welcome to Mushroom Meadow!', 'My house smells like soup. I like it.', 'Shh. The pond is listening.', 'The ducks here tell very long stories.', 'Rain makes our houses grow!'],
  igloo: ['Brrr! Hop in the hot spring!', 'I sleep in ten socks.', 'My igloo melted once. I drank it.', 'Hot water, cold nose. Perfect!', 'Do you have a snowball? I collect them.'],
  tent: ['Welcome to the oasis, friend!', 'Shake a palm. Watch your head!', 'We dance when the moon comes up.', 'Sand in my toes, sand in my soup!', 'The water here is the sweetest in the desert.'],
};
const KNOCK = ['Who is it? Oh, it is YOU! Hooray!', 'Shh, the baby is sleeping. BOO! Just kidding!', 'I am in the bath! Come back when I am dry!', 'Pizza? No? Then a hug!', 'Knock knock! No wait, that is your job.', 'I was just thinking about you! And cheese.'];
const CATCH: { icon: string; name: string; coins: number; color: number }[] = [
  { icon: '🐟', name: 'a silly fish', coins: 1, color: 0xff8a3c }, { icon: '🥾', name: 'an old boot', coins: 0, color: 0x8a5a33 }, { icon: '🐠', name: 'a rainbow fish', coins: 2, color: 0x5ce1e6 },
  { icon: '🦆', name: 'a rubber duck', coins: 1, color: 0xffd23f }, { icon: '🐡', name: 'a grumpy puffer', coins: 2, color: 0xb388ff }, { icon: '👑', name: 'a lost crown', coins: 5, color: 0xffc928 }, { icon: '🧦', name: 'a stinky sock', coins: 0, color: 0xff5ca8 },
];
const NAMES = ['Glop', 'Mimi', 'Puddle', 'Bo', 'Fizz', 'Tumble', 'Nibs', 'Wally', 'Dot', 'Mossy', 'Pim', 'Sprout', 'Chilly', 'Tuk', 'Sandy', 'Zuzu'];

export class Villages {
  group = new THREE.Group();
  list: Village[] = [];
  /** riding the log down the river */
  riding = false;
  private uT = { value: 0 };
  private lilies: Lily[] = [];
  private logG = new THREE.Group(); private logAt = 0; private logV = 0; private curve: THREE.CatmullRomCurve3; private logLen: number;
  private fishing: { t: number; bite: number; v: Village; at: THREE.Vector3; from: THREE.Vector3 } | null = null;
  private bob: THREE.Group; private rod: THREE.Group; private prize: THREE.Mesh; private prizeT = 0; private prizeFrom = new THREE.Vector3();
  private piers: { v: Village; end: THREE.Vector3; out: THREE.Vector3; u: Usable }[] = [];
  private palms: { p: THREE.Vector3; g: THREE.Group; t: number; nut: THREE.Mesh; ny: number; full: boolean; u: Usable }[] = [];
  private fires: { m: THREE.Mesh; p: THREE.Vector3; u: Usable }[] = []; private roast = 0; private roastAt = new THREE.Vector3(); private stick: THREE.Group;
  private steam: THREE.Mesh[] = []; private springU: Usable; private logU: Usable; private pullU: Usable;
  private steamAt = lake('hot');

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: VillageTools) {
    scene.add(this.group); this.group.name = 'villages';
    this.water();
    const c = new THREE.CatmullRomCurve3(RIVER_LINE.filter((_, i) => i % 3 === 0 && i > 3).map((p) => new THREE.Vector3(p.x, p.y, p.z)), false, 'centripetal'); this.curve = c; this.logLen = c.getLength();
    this.build('frog', 'Lily Lake', 'stilt', [5.75, 1.15, 2.2, 3.7, 4.9], { color: 0x6fcf5a, shape: 'round' });
    this.build('meadow', 'Mushroom Meadow', 'shroom', [0.3, 1.4, 2.6, 3.7, 5.2], { color: 0xffa8c8, shape: 'round', fur: true });
    this.build('hot', 'Snowball Village', 'igloo', [0.2, 1.3, 2.7, 3.9, 5.3], { color: 0xdfe9ff, shape: 'round', fur: true });
    this.build('oasis', 'Oasis', 'tent', [0.6, 1.7, 2.9, 4.0, 5.4], { color: 0xffb74d, shape: 'round' });
    // lily pads to bounce on
    const f = lake('frog'), md = lake('meadow');
    for (const [l, n, r0] of [[f, 9, 9], [md, 6, 7]] as const) for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, r = r0 + ((i * 5.3) % (l.r * 0.5)); this.lily(l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, l.y, 1.5 + (i % 3) * 0.35); }
    // the log
    { const q = new Kit(); q.cyl(0.62, 0.62, 3.4, 0x8a5a33, 0, 0.1, 0, { rx: Math.PI / 2 }, 14).cyl(0.52, 0.52, 3.44, 0xe0b27a, 0, 0.1, 0, { rx: Math.PI / 2 }, 14).box(0.7, 0.1, 0.9, 0xff5ca8, 0, 0.72, -0.2).cyl(0.08, 0.1, 0.7, 0x6a4326, 0.4, 0.7, 1.1, { rz: -0.5 }, 7).ball(0.24, 0x4fbf4a, 0.62, 1.05, 1.1);
      for (const s of [-1, 1]) q.ball(0.2, 0xffffff, s * 0.26, 0.55, 1.62).ball(0.1, 0x15121f, s * 0.26, 0.57, 1.78); q.mesh(this.logG); this.group.add(this.logG); this.parkLog(); }
    this.logU = { p: new THREE.Vector3(), reach: 4.2, verb: () => 'Ride the log down the river', use: () => this.rideLog() };
    // fishing things, a marshmallow on a stick
    this.rod = new THREE.Group(); new Kit().cyl(0.02, 0.045, 3, 0xb07a4a, 0, 1.1, 1.1, { rx: 0.9 }, 7).cyl(0.07, 0.07, 0.3, 0xff5ca8, 0, 0.35, 0.18, { rx: 0.9 }, 8).mesh(this.rod); this.rod.visible = false; this.group.add(this.rod);
    this.bob = new THREE.Group(); new Kit().ball(0.17, 0xff4d6d, 0, 0.05, 0).ball(0.172, 0xffffff, 0, 0.0, 0, { sy: 0.7 }).cyl(0.02, 0.02, 0.3, 0xffffff, 0, 0.25, 0, {}, 5).mesh(this.bob); this.bob.visible = false; this.group.add(this.bob);
    this.prize = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10).scale(0.7, 0.8, 1.3), new THREE.MeshStandardMaterial({ roughness: 0.3 })); this.prize.visible = false; const pg = new THREE.Group(); pg.add(this.prize); this.group.add(pg);
    this.stick = new THREE.Group(); new Kit().cyl(0.02, 0.025, 1.4, 0x8a5a33, 0, 0, 0.7, { rx: Math.PI / 2 }, 6).cyl(0.11, 0.11, 0.2, 0xfff3e0, 0, 0, 1.4, { rx: Math.PI / 2 }, 10).mesh(this.stick); this.stick.visible = false; this.group.add(this.stick);
    this.pullU = { p: new THREE.Vector3(), reach: 9, verb: () => (this.fishing && this.fishing.bite < 0 ? 'PULL!' : 'Reel in'), use: () => this.pull() };
    // the hot spring's steam
    const h = lake('hot'), sm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 1, depthWrite: false }), sg = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(sg, sm); this.group.add(m); this.steam.push(m); }
    this.springU = { p: new THREE.Vector3(h.x, h.y + 2.2, h.z), reach: h.r + 1.6, verb: () => 'Sit in the hot spring', use: () => { const P = this.k.player.position, a = Math.atan2(P.x - h.x, P.z - h.z), r = h.r - 1.9; this.k.fx.splash(P, h.y, 0.8); say('Ahhh. So warm!', monsterVoice(71, 0.5)); this.k.sit(new THREE.Vector3(h.x + Math.sin(a) * r, h.y - 0.35, h.z + Math.cos(a) * r), a + Math.PI, 'hot spring'); } };
  }

  // ---------- water ----------
  private water() {
    const m = new THREE.MeshStandardMaterial({ color: 0x2f9fc4, roughness: 0.32, transparent: true, opacity: 0.8 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = this.uT;
      sh.vertexShader = 'attribute vec2 aFlow; varying vec3 vF; varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = vec3(uv, aFlow.x); vW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = `uniform float uT; varying vec3 vF; varying vec3 vW;
        float wv(vec2 p, float s) { return sin(p.x * 1.7 + s) * sin(p.y * 1.3 - s * 0.8) + 0.6 * sin(p.x * 3.1 - p.y * 2.3 + s * 1.7) + 0.4 * sin(p.y * 4.7 + p.x * 1.1 - s * 2.1); }
        ` + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 q = vF.z > 0.01 ? vec2(vF.x * 2.2, vF.y - uT * (2.0 + vF.z * 9.0)) : vW.xz * 0.8; float e = 0.12, h0 = wv(q, uT), hx = wv(q + vec2(e, 0.0), uT), hz = wv(q + vec2(0.0, e), uT);
            normal = normalize(normal + (viewMatrix * vec4(-(hx - h0), 0.0, -(hz - h0), 0.0)).xyz * 0.3); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(0.92));\n#include <opaque_fragment>')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { float fall = smoothstep(0.3, 0.8, vF.z); vec2 q = vec2(vF.x * 3.0, vF.y * 0.8 - uT * (2.0 + vF.z * 9.0)); float st = wv(q * vec2(2.2, 0.7), 0.0);
            float side = vF.z > 0.01 ? smoothstep(0.82, 1.0, abs(vF.x)) : smoothstep(0.9, 1.0, vF.x);
            float foam = max(fall * smoothstep(-0.7, 0.9, st), side * smoothstep(0.1, 0.8, wv(vW.xz * 1.6, uT * 1.3)) * 0.6);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.78, 0.85), foam); diffuseColor.a = mix(diffuseColor.a, 0.95, max(foam, fall)); }`);
    };
    for (const l of LAKES) {
      const n = 44, rings = 3, pos: number[] = [0, 0, 0], uv: number[] = [0, 0], idx: number[] = [];
      for (let r = 1; r <= rings; r++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, d = ((l.r + 1.4) * r) / rings; pos.push(Math.cos(a) * d, 0, Math.sin(a) * d); uv.push(r / rings, 0); }
      for (let i = 0; i < n; i++) idx.push(0, 1 + ((i + 1) % n), 1 + i);
      for (let r = 1; r < rings; r++) for (let i = 0; i < n; i++) { const a = 1 + (r - 1) * n + i, b = 1 + (r - 1) * n + ((i + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
      this.sheet(pos, uv, new Array(uv.length).fill(0), idx, m, 3).position.set(l.x, l.y, l.z);
    }
    { // the river ribbon
      const L = RIVER_LINE, pos: number[] = [], uv: number[] = [], fl: number[] = [], idx: number[] = []; let s = 0;
      L.forEach((p, i) => {
        const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, drop = Math.min(1, Math.abs(b.y - a.y) / d); s += d / 2;
        for (const q of [-1, 0, 1]) { pos.push(p.x - (dz / d) * q * (RIVER_HALF + 0.7), p.y - 0.05, p.z + (dx / d) * q * (RIVER_HALF + 0.7)); uv.push(q, s); fl.push(0.1 + drop, 0); }
        if (i) for (const q of [0, 1]) { const o = (i - 1) * 3 + q; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); }
      });
      this.sheet(pos, uv, fl, idx, m, 2);
    }
  }
  private sheet(pos: number[], uv: number[], flow: number[], idx: number[], m: THREE.Material, order: number) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx); g.computeVertexNormals();
    { const nn = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); }
    (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = order; o.userData.noCollide = true; this.group.add(o); return o;
  }

  // ---------- villages ----------
  private build(id: string, name: string, style: Style, at: number[], spec: any) {
    const l = lake(id), g = new THREE.Group(); this.group.add(g); const k = new Kit();
    const v: Village = { id, name, x: l.x, z: l.z, r: l.r, y: l.y, style, huts: [], folk: [], fire: new THREE.Vector3(), host: null, g };
    const R1 = l.r + (style === 'igloo' ? 12.5 : 11.5);
    at.forEach((a, i) => {
      const x = l.x + Math.cos(a) * R1, z = l.z + Math.sin(a) * R1, y = heightAt(x, z), ry = Math.atan2(l.x - x, l.z - z);
      k.origin(x, y, z, ry); const df = this.hut(k, style, i);
      const door = new THREE.Group(); door.position.set(x, y, z); door.rotation.y = ry; g.add(door);
      const hinge = new THREE.Group(); hinge.position.set(-0.7, df.y, df.z); door.add(hinge);
      new Kit().box(1.4, 2.0, 0.1, [0xff5ca8, 0x5ce1e6, 0xffc928, 0xb388ff, 0x5cffb0][i % 5], 0.7, 1.0, 0).ball(0.08, 0xffe14d, 1.2, 1.0, 0.09).mesh(hinge);
      staticBox(this.RAPIER, this.world, x, y + 1.6, z, 2.3, 1.8, 2.3);
      const fw = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), h: Hut = { p: new THREE.Vector3(x, y + df.y, z).addScaledVector(fw, df.z), ry, door: hinge, open: 0, t: 0, gift: true, line: i, v, u: { p: new THREE.Vector3(x, y + df.y + 3, z).addScaledVector(fw, df.z), reach: 2.7, verb: () => 'Knock on the door', use: () => this.knock(h) } };
      v.huts.push(h);
    });
    // campfire on the free side, with logs to sit on
    const fa = (at[1] + at[2]) / 2, fr = l.r + 8, fx = l.x + Math.cos(fa) * fr, fz = l.z + Math.sin(fa) * fr, fy = heightAt(fx, fz); v.fire.set(fx, fy, fz);
    k.origin(fx, fy, fz); for (let i = 0; i < 9; i++) k.ball(0.26, 0x8b8799, Math.cos(i * 0.7) * 0.95, 0.1, Math.sin(i * 0.7) * 0.95); for (let i = 0; i < 4; i++) k.cyl(0.1, 0.12, 1.4, 0x6a4326, 0, 0.3, 0, { rz: 1.1, ry: i * 0.8 }, 7);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; k.cyl(0.34, 0.34, 2.1, 0x8a5a33, Math.cos(a) * 2.9, 0.3, Math.sin(a) * 2.9, { rx: Math.PI / 2, ry: 0, rz: 0 }, 10); }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 9).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 })); flame.position.set(fx, fy + 0.2, fz); g.add(flame);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.9, 8).translate(0, 0.45, 0), new THREE.MeshBasicMaterial({ color: 0xffd75a })); flame.add(inner);
    this.fires.push({ m: flame, p: v.fire, u: { p: v.fire.clone().add(new THREE.Vector3(0, 2.6, 0)), reach: 3.2, verb: () => 'Roast a marshmallow', use: () => this.toast(v) } });
    // a little pier for fishing (not in the hot spring)
    if (style !== 'igloo') {
      const a = (at[3] + at[4]) / 2, c = Math.cos(a), s = Math.sin(a), len = 7, mx = l.x + c * (l.r - len / 2 + 1.5), mz = l.z + s * (l.r - len / 2 + 1.5), ry = Math.atan2(-c, -s), wy = l.y + 0.45;
      k.origin(mx, 0, mz, ry); for (let i = 0; i < 9; i++) k.box(2.2, 0.12, 0.72, i % 2 ? 0xb07a4a : 0xa06c3e, 0, wy, -len / 2 + 0.4 + i * 0.78); for (const q of [-1, 1]) for (const zz of [-2.6, 0.4, 3.2]) k.cyl(0.12, 0.14, l.deep + 1.6, 0x7a5236, q * 1.05, wy - l.deep / 2 + 0.2, zz, {}, 8);
      const b = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.fixed().setTranslation(mx, wy - 0.05, mz).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)))); this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(1.1, 0.12, len / 2), b);
      const end = new THREE.Vector3(mx - c * (len / 2 - 0.7), wy + 0.06, mz - s * (len / 2 - 0.7)), out = new THREE.Vector3(-c, 0, -s);
      const u: Usable = { p: end.clone().add(new THREE.Vector3(0, 2.3, 0)), reach: 2.2, verb: () => 'Go fishing', use: () => this.cast(v, end, out) }; this.piers.push({ v, end, out, u });
    }
    this.scenery(k, v, style, at);
    const m = k.mesh(g, { roughness: 0.8 }); m.userData.noCollide = true;
    // the sign where you come in
    { const a = at[0] - 0.55, x = l.x + Math.cos(a) * (l.r + 15), z = l.z + Math.sin(a) * (l.r + 15), y = heightAt(x, z), s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); g.add(s);
      const q = new Kit(); for (const e of [-1, 1]) q.cyl(0.12, 0.15, 3.2, 0x7a5236, e * 2.1, 1.6, 0); q.box(4.8, 1.2, 0.16, 0x8a5a33, 0, 2.8, 0); q.mesh(s); for (const e of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.0), new THREE.MeshStandardMaterial({ map: signTex(name.toUpperCase(), '#5e3a1c', '#ffe9a8', 512, 116) })); p.position.set(0, 2.8, e * 0.09); p.rotation.y = e > 0 ? 0 : Math.PI; s.add(p); } }
    // the monsters who live here
    const mk = (i: number) => { const col = new THREE.Color(spec.color).offsetHSL(((i * 0.37) % 0.24) - 0.12, 0, ((i * 0.13) % 0.12) - 0.05).getHex(); return makeMonster({ ...spec, color: col, eyes: (i % 3) + 1, horns: i % 2 ? 'nub' : undefined }); };
    const jobs: Job[] = style === 'igloo' ? ['swim', 'dance', 'wave', 'nap'] : ['swim', 'fish', 'dance', 'wave'];
    jobs.forEach((job, i) => {
      const mm = mk(i + at.length * this.list.length); mm.g.scale.setScalar(0.62); g.add(mm.g);
      const p = new THREE.Vector3(); let ry = 0;
      if (job === 'swim') { const a = at[0] + 0.7, r = l.r * (style === 'igloo' ? 0.45 : 0.62); p.set(l.x + Math.cos(a) * r, l.y - 0.45, l.z + Math.sin(a) * r); ry = a; const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.26, 10, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: PAL[(this.list.length * 2) % 6], roughness: 0.4 })); ring.position.y = 1.05; mm.g.add(ring); }
      else if (job === 'fish') { const a = (at[3] + at[4]) / 2 + 0.55; p.set(l.x + Math.cos(a) * (l.r + 1.8), 0, l.z + Math.sin(a) * (l.r + 1.8)); ry = Math.atan2(l.x - p.x, l.z - p.z); const rod = this.rodOf(); mm.g.add(rod); }
      else if (job === 'dance') { p.set(fx + Math.cos(fa) * 3.6, 0, fz + Math.sin(fa) * 3.6); ry = Math.atan2(fx - p.x, fz - p.z); }
      else { const h = v.huts[job === 'nap' ? 4 : 3]; p.set(h.p.x + Math.cos(h.ry) * 2.4 + Math.sin(h.ry) * 1.6, 0, h.p.z - Math.sin(h.ry) * 2.4 + Math.cos(h.ry) * 1.6); ry = h.ry; }
      if (job !== 'swim') p.y = heightAt(p.x, p.z);
      mm.g.position.copy(p); mm.g.rotation.y = ry;
      const fo: Folk = { m: mm, p, ry, job, ph: i * 1.7, name: NAMES[(this.list.length * 4 + i) % 16], line: i, talk: 0, v, u: { p: p.clone().add(new THREE.Vector3(0, 2.1, 0)), reach: 2.3, verb: () => 'Say hi', use: () => this.hi(fo) } }; fo.u.name = fo.name; v.folk.push(fo);
    });
    v.host = mk(9); v.host.g.scale.setScalar(0.55); v.host.g.visible = false; g.add(v.host.g);
    this.list.push(v);
  }
  private rodOf() { const o = new THREE.Group(); new Kit().cyl(0.02, 0.05, 3.6, 0xb07a4a, 0.75, 1.5, 1.5, { rx: 1.0 }, 6).cyl(0.012, 0.012, 2.8, 0xffffff, 0.75, 1.1, 3.0, {}, 4).mesh(o); return o; }

  /** One little house, front towards +z. Returns where its door is. */
  private hut(k: Kit, style: Style, i: number): { y: number; z: number } {
    const c = PAL[i % 6], wood = 0x9a6a3c, dark = 0x5e3a1c;
    const eyes = (y: number, z: number, r = 0.3) => { for (const s of [-1, 1]) k.ball(r, 0xffffff, s * 1.25, y, z).ball(r * 0.5, 0x15121f, s * 1.25, y, z + r * 0.75); };
    if (style === 'stilt') {
      for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) k.cyl(0.16, 0.2, 1.4, dark, x, 0.2, z, {}, 8);
      k.box(4.8, 0.2, 5.6, wood, 0, 0.45, 0.4); k.cyl(1.95, 2.1, 2.6, [0xd9b27a, 0xe3c08a, 0xcaa066][i % 3], 0, 1.85, 0, {}, 18);
      for (let q = 0; q < 14; q++) { const a = (q / 14) * 6.283; k.cone(0.75, 2.6, q % 2 ? 0x4fbf4a : 0x3a9e48, Math.cos(a) * 1.5, 3.7, Math.sin(a) * 1.5, { rx: Math.sin(a) * 0.62, rz: -Math.cos(a) * 0.62, sx: 1, sz: 0.5 }, 5); } k.cone(1.3, 1.6, 0x5fd05a, 0, 4.7, 0, {}, 12); k.ball(0.3, c, 0, 5.6, 0);
      k.box(1.7, 2.15, 0.2, dark, 0, 1.6, 1.95); eyes(2.5, 1.75); for (let q = 0; q < 3; q++) k.box(1.6, 0.14, 0.4, wood, 0, 0.38 - q * 0.15, 3.3 + q * 0.38);
      return { y: 0.55, z: 2.08 };
    }
    if (style === 'shroom') {
      k.cyl(1.7, 2.05, 2.9, 0xfff0d8, 0, 1.4, 0, {}, 20); k.add(new THREE.SphereGeometry(3.3, 26, 12, 0, 6.2832, 0, Math.PI / 2), [0xff4d6d, 0xff8a3c, 0xb388ff, 0x36c5d8, 0xff5ca8][i % 5], 0, 2.6, 0, { sy: 0.78 }); k.cyl(3.25, 1.7, 0.35, 0xffe0c0, 0, 2.5, 0, {}, 26);
      for (let q = 0; q < 9; q++) { const a = q * 0.75, e = 0.35 + (q % 3) * 0.33; k.ball(0.42, 0xffffff, Math.cos(a) * 3.2 * Math.cos(e), 2.6 + Math.sin(e) * 2.55, Math.sin(a) * 3.2 * Math.cos(e), { sy: 0.7 }); }
      k.box(1.66, 2.1, 0.2, dark, 0, 1.05, 1.86); k.cyl(0.22, 0.26, 1.3, 0xd8b58a, 1.6, 5.0, -0.8, {}, 10); eyes(1.75, 1.45, 0.27); return { y: 0.02, z: 2.0 };
    }
    if (style === 'igloo') {
      const s1 = 0xc6d5ea, s2 = 0xb3c6e2; k.add(new THREE.SphereGeometry(2.6, 24, 12, 0, 6.2832, 0, Math.PI / 2), s1, 0, 0, 0); for (let r = 0; r < 4; r++) k.add(new THREE.TorusGeometry(2.6 * Math.cos(0.3 * r + 0.12), 0.05, 5, 30), s2, 0, 2.6 * Math.sin(0.3 * r + 0.12), 0, { rx: Math.PI / 2 });
      k.cyl(1.25, 1.25, 1.9, s2, 0, 0.75, 2.5, { rx: Math.PI / 2 }, 18).cyl(1.02, 1.02, 0.1, 0x31456e, 0, 0.8, 3.44, { rx: Math.PI / 2 }, 18); eyes(2.0, 2.2, 0.28); k.cyl(0.06, 0.06, 1.4, 0x7a5236, 0, 3.1, 0, {}, 6).box(0.8, 0.45, 0.04, c, 0.42, 3.55, 0); return { y: 0, z: 3.5 };
    }
    const a1 = [0xff5ca8, 0x36c5d8, 0xff8a3c, 0xb388ff, 0x5cc96a][i % 5];
    for (let q = 0; q < 12; q++) { const g = new THREE.CylinderGeometry(2.4, 2.75, 2.1, 1, 1, true, (q / 12) * 6.2832, 6.2832 / 12); k.add(g, q % 2 ? 0xfff3dc : a1, 0, 1.05, 0); k.add(new THREE.ConeGeometry(3.0, 2.3, 1, 1, true, (q / 12) * 6.2832, 6.2832 / 12), q % 2 ? a1 : 0xfff3dc, 0, 3.2, 0); }
    k.ball(0.28, 0xffd23f, 0, 4.5, 0).cyl(0.05, 0.05, 1.2, dark, 0, 4.9, 0, {}, 6).box(0.8, 0.45, 0.04, a1, 0.42, 5.3, 0).box(1.6, 2.1, 0.2, dark, 0, 1.03, 2.52); eyes(1.6, 2.4, 0.27); return { y: 0, z: 2.66 };
  }

  private scenery(k: Kit, v: Village, style: Style, at: number[]) {
    const ring = (n: number, r0: number, r1: number, f: (x: number, y: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) { const a = i * 2.399 + v.x, r = r0 + ((i * 7.3) % (r1 - r0)), x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (Math.hypot(x - v.fire.x, z - v.fire.z) < 4.5 || (r > v.r + 7 && v.huts.some((h) => Math.hypot(h.p.x - x, h.p.z - z) < 5))) continue; k.origin(x, heightAt(x, z), z, a * 3); f(x, heightAt(x, z), z, i); } };
    void at;
    if (style !== 'igloo') ring(26, v.r - 0.6, v.r + 2.2, (_x, _y, _z, i) => { for (let q = 0; q < 4; q++) k.cyl(0.03, 0.05, 1.5 + (q % 3) * 0.4, 0x5fae4a, Math.cos(q * 1.7) * 0.3, 0.7, Math.sin(q * 1.7) * 0.3, { rz: (q - 1.5) * 0.08 }, 5); if (i % 2) k.cyl(0.09, 0.09, 0.45, 0x8a5a33, 0.3, 1.6, 0, {}, 7); });
    if (style === 'stilt') ring(16, v.r + 4, v.r + 20, (_x, _y, _z, i) => { const c = PAL[i % 6]; k.cyl(0.05, 0.07, 1.3, 0x4fae4a, 0, 0.65, 0, {}, 6); for (let q = 0; q < 6; q++) k.ball(0.28, c, Math.cos(q * 1.05) * 0.36, 1.35, Math.sin(q * 1.05) * 0.36, { sy: 0.4 }); k.ball(0.2, 0xffe14d, 0, 1.42, 0); });
    if (style === 'shroom') ring(22, v.r + 3, v.r + 19, (_x, _y, _z, i) => { const s = 0.4 + (i % 4) * 0.22; k.cyl(0.18 * s, 0.26 * s, 1.1 * s, 0xfff0d8, 0, 0.5 * s, 0, {}, 9).add(new THREE.SphereGeometry(0.7 * s, 12, 6, 0, 6.2832, 0, Math.PI / 2), PAL[i % 6], 0, 1.0 * s, 0); });
    if (style === 'igloo') {
      ring(9, v.r + 4, v.r + 21, (x, y, z, i) => { if (i % 3 === 0) { k.ball(0.7, 0xc3cfe4, 0, 0.55, 0).ball(0.5, 0xc3cfe4, 0, 1.45, 0).ball(0.34, 0xc3cfe4, 0, 2.1, 0).cone(0.07, 0.4, 0xff8a1f, 0, 2.1, 0.42, { rx: Math.PI / 2 }).cyl(0.3, 0.3, 0.35, PAL[i % 6], 0, 2.5, 0, {}, 12); for (const s of [-1, 1]) k.ball(0.05, 0x15121f, s * 0.13, 2.2, 0.31); } else { k.cyl(0.22, 0.3, 1.4, 0x5e3a1c, 0, 0.7, 0, {}, 8); for (let q = 0; q < 4; q++) k.cone(1.9 - q * 0.4, 1.7, 0x2a8a72, 0, 2 + q, 0).cone(1.3 - q * 0.27, 0.7, 0xc3cfe4, 0, 2.55 + q, 0); staticBox(this.RAPIER, this.world, x, y + 1.5, z, 0.3, 1.5, 0.3); } });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = v.r + 0.7, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; k.origin(x, heightAt(x, z), z, i); k.ball(0.75, i % 2 ? 0x8b8799 : 0xa09cb0, 0, 0.05, 0, { sy: 0.6 }); }
    }
    if (style === 'tent') {
      for (let i = 0; i < 7; i++) { const a = 0.15 + i * 0.93, r = v.r + 4.2, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (Math.hypot(x - v.fire.x, z - v.fire.z) < 4) continue; this.palm(x, z, i, v); }
      ring(14, v.r + 12, v.r + 21, (_x, _y, _z, i) => { k.cyl(0.3, 0.34, 1.6, 0x4a9e58, 0, 0.8, 0, {}, 10).ball(0.3, 0x4a9e58, 0, 1.6, 0).ball(0.14, PAL[i % 6], 0, 1.92, 0); if (i % 2) k.cyl(0.15, 0.15, 0.6, 0x4a9e58, 0.45, 0.9, 0, { rz: 1.2 }, 8).cyl(0.15, 0.15, 0.5, 0x4a9e58, 0.68, 1.2, 0, {}, 8); });
    }
    k.origin(0, 0, 0);
  }
  private palm(x: number, z: number, i: number, v: Village) {
    const g = new THREE.Group(), y = heightAt(x, z), q = new Kit(); g.position.set(x, y - 0.1, z); g.rotation.y = i * 2.1; v.g.add(g);
    for (let s = 0; s < 6; s++) q.cyl(0.24 - s * 0.018, 0.28 - s * 0.018, 1.12, s % 2 ? 0xa87f52 : 0x97704a, s * s * 0.045, 0.5 + s * 1.05, 0, { rz: -s * 0.08 }, 8);
    for (let l = 0; l < 8; l++) { const a = l * 0.785; for (let s = 0; s < 4; s++) q.box(0.95, 0.06, 0.85 - s * 0.17, s % 2 ? 0x4fbf4a : 0x44ad42, 1.4 + Math.cos(a) * (0.5 + s * 0.78), 6.5 + 0.25 - s * s * 0.17, Math.sin(a) * (0.5 + s * 0.78), { ry: -a, rz: -0.12 - s * 0.26 }); }
    q.mesh(g); const nut = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.8 })); nut.position.set(1.4, 6.0, 0.35); nut.castShadow = true; g.add(nut);
    staticBox(this.RAPIER, this.world, x, y + 2, z, 0.28, 2, 0.28);
    const o = { p: new THREE.Vector3(x, y, z), g, t: 0, nut, ny: 0, full: true, u: { p: new THREE.Vector3(x, y + 2.8, z), reach: 2.2, verb: () => 'Shake the palm', use: () => { o.t = 1.2; if (o.full) { o.full = false; o.ny = 0.01; } else say('No more coconuts today!', monsterVoice(12, 0.6)); } } as Usable }; this.palms.push(o);
  }
  private lily(x: number, z: number, y: number, r: number) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = x; this.group.add(g); const q = new Kit();
    q.add(new THREE.CylinderGeometry(r, r * 0.92, 0.12, 26, 1, false, 0.25, 5.8), 0x4fbf5a, 0, 0.05, 0).add(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.02, 24, 1, false, 0.25, 5.8), 0x6fd672, 0, 0.12, 0); for (let i = 0; i < 6; i++) q.ball(0.22, 0xff9ecb, Math.cos(i * 1.05) * 0.25 - r * 0.55, 0.28, Math.sin(i * 1.05) * 0.25, { sy: 0.7 }); q.ball(0.15, 0xffe14d, -r * 0.55, 0.36, 0); q.mesh(g);
    this.world.createCollider(this.RAPIER.ColliderDesc.cylinder(0.08, r * 0.9).setTranslation(x, y + 0.04, z)); this.lilies.push({ x, z, y, m: g, t: 0 }); (g.userData as any).r = r;
  }

  // ---------- doing things ----------
  private pay(n: number, text: string) { const l = this.k.learner(); if (l && n) { l.addCoins(n); this.k.onCoins(); } this.k.ui.toast(text, 2.6); }
  private knock(h: Hut) {
    if (h.t > 0) return; h.t = 5.5; const H = h.v.host; H.g.visible = true; H.g.position.copy(h.p).add(new THREE.Vector3(-Math.sin(h.ry) * 0.9, 0, -Math.cos(h.ry) * 0.9)); H.g.rotation.y = h.ry;
    for (const o of h.v.huts) if (o !== h) o.t = Math.min(o.t, 0.01);
    const line = KNOCK[h.line++ % KNOCK.length]; setTimeout(() => say(line, monsterVoice(h.line * 7 + 3, 0.6)), 500); this.k.sp.burst(h.p.clone().add(new THREE.Vector3(0, 1.4, 0)), 14, undefined, 2, 0.09, -2);
    if (h.gift) { h.gift = false; setTimeout(() => { this.pay(2, '🎁 A present for you! +2 coins'); this.k.sp.burst(h.p.clone().add(new THREE.Vector3(0, 1.6, 0)), 30, [0xffd23f, 0xffffff], 3, 0.12, -3); }, 1800); }
  }
  private hi(f: Folk) { f.talk = 2.6; const L = LINES[f.v.style], line = L[f.line++ % L.length]; say(line, monsterVoice(f.m.seed, 0.62)); this.k.ui.toast(`${f.name}: ${line}`, 3.2); }
  private toast(v: Village) { if (this.roast > 0) return; this.roast = 4; this.roastAt.copy(v.fire); this.k.player.facing = Math.atan2(v.fire.x - this.k.player.position.x, v.fire.z - this.k.player.position.z); }
  private cast(v: Village, end: THREE.Vector3, out: THREE.Vector3) {
    const P = this.k.player; if (Math.hypot(P.position.x - end.x, P.position.z - end.z) > 0.5) P.teleport(end.x, end.y + 0.05, end.z, Math.atan2(out.x, out.z)); else P.facing = Math.atan2(out.x, out.z);
    this.fishing = { t: 0, bite: 2 + Math.random() * 3, v, at: end.clone().addScaledVector(out, 4.6).setY(v.y), from: end.clone() }; this.k.fx.splash(this.fishing.at, v.y, 0.5);
  }
  private pull() {
    const f = this.fishing; if (!f) return; this.fishing = null; this.rod.visible = this.bob.visible = false; this.k.fx.splash(f.at, f.v.y, 1);
    if (f.bite > 0) { this.k.ui.toast('Too early! Wait for the splash.', 2); return; }
    const c = CATCH[(Math.random() * CATCH.length) | 0]; (this.prize.material as THREE.MeshStandardMaterial).color.set(c.color); this.prize.visible = true; this.prizeT = 1.1; this.prizeFrom.copy(f.at);
    setTimeout(() => { this.pay(c.coins, `${c.icon} You caught ${c.name}!${c.coins ? ` +${c.coins} coin${c.coins > 1 ? 's' : ''}` : ''}`); say(`You caught ${c.name}!`, monsterVoice(40, 0.6)); this.k.sp.burst(this.k.player.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 26, undefined, 3, 0.1, -3); }, 900);
  }
  private parkLog() { this.logAt = 0.115; this.logV = 0; const p = this.curve.getPointAt(this.logAt), d = this.curve.getTangentAt(this.logAt); this.logG.position.set(p.x, p.y, p.z); this.logG.rotation.y = Math.atan2(d.x, d.z); }
  private rideLog() { this.riding = true; this.logV = 2; const P = this.k.player; P.setSolid(false); say('Hold on tight! Wheee!', monsterVoice(71, 0.5)); }
  /** Step off the log (or it reached the end): onto the bank. */
  private offLog() {
    this.riding = false; const P = this.k.player, d = this.curve.getTangentAt(this.logAt), p = this.logG.position; P.seat = null; P.setSolid(true);
    for (const w of [6.5, 8, 10, 13]) for (const s of [1, -1]) { const x = p.x + d.z * w * s, z = p.z - d.x * w * s; if (wildWater(x, z) == null) { P.teleport(x, heightAt(x, z) + 0.1, z); this.away = 20; return; } }
    P.teleport(p.x, p.y + 0.5, p.z); this.away = 20;
  }
  private away = 0;
  private offU: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Hop off', use: () => this.offLog() };

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.riding) { this.offU.p.copy(p).add(new THREE.Vector3(0, 2.2, 0)); return { u: this.offU, d: 0 }; }
    if (this.fishing) { this.pullU.p.copy(p).add(new THREE.Vector3(0, 2.3, 0)); return { u: this.pullU, d: 0 }; }
    let b: { u: Usable; d: number } | null = null; const con = (u: Usable, x: number, z: number, y: number) => { const d = Math.hypot(x - p.x, z - p.z); if (d < u.reach && Math.abs(y - p.y) < 2.5 && (!b || d < b.d)) b = { u, d }; };
    { const g = this.logG.position; this.logU.p.copy(g).add(new THREE.Vector3(0, 2.3, 0)); if (this.away <= 0) { this.logU.reach = 7.5; con(this.logU, g.x, g.z, g.y); } }
    for (const v of this.list) {
      if (Math.hypot(v.x - p.x, v.z - p.z) > v.r + 34) continue;
      for (const h of v.huts) if (h.t <= 0) con(h.u, h.p.x, h.p.z, h.p.y);
      for (const f of v.folk) con(f.u, f.p.x, f.p.z, f.p.y);
    }
    for (const q of this.piers) con(q.u, q.end.x, q.end.z, q.end.y);
    for (const q of this.palms) con(q.u, q.p.x, q.p.z, q.p.y);
    if (this.roast <= 0) for (const f of this.fires) con(f.u, f.p.x, f.p.z, f.p.y);
    if (!b) con(this.springU, this.steamAt.x, this.steamAt.z, this.steamAt.y);
    return b;
  }

  /** The log carries the child: called every physics step while riding. */
  step(dt: number) {
    if (!this.riding) return; const P = this.k.player, c = this.curve, d0 = c.getTangentAt(this.logAt), want = 6 + Math.max(0, -d0.y) * 30; this.logV += (want - this.logV) * Math.min(1, dt * 1.5);
    this.logAt = Math.min(0.985, this.logAt + (this.logV * dt) / this.logLen); const p = c.getPointAt(this.logAt), d = c.getTangentAt(this.logAt), ry = Math.atan2(d.x, d.z);
    this.logG.position.set(p.x, p.y + Math.sin(this.uT.value * 3) * 0.06, p.z); this.logG.rotation.set(Math.asin(-d.y) * 0.8, ry, Math.sin(this.uT.value * 2.2) * 0.1, 'YXZ'); P.seat = { x: p.x, y: this.logG.position.y + 0.85, z: p.z, facing: ry };
    if (Math.random() < dt * 9) this.k.fx.splash(new THREE.Vector3(p.x + d.x * 1.8, p.y, p.z + d.z * 1.8), p.y, 0.35 + this.logV / 30);
    if (this.logAt >= 0.985) { this.pay(1, '🌊 You rode the whole river! +1 coin'); this.offLog(); }
  }

  update(dt: number, kid: THREE.Vector3, out: boolean, jump: boolean) {
    this.uT.value += dt; const t = this.uT.value, { sp, fx, player: P } = this.k;
    if (this.away > 0 && !this.riding) { this.away -= dt; if (this.away <= 0) this.parkLog(); }
    for (const l of this.lilies) if (l.t > 0) { l.t = Math.max(0, l.t - dt); l.m.position.y = l.y - Math.sin(l.t * 16) * l.t * 0.4; }
    if (out && P.grounded) for (const l of this.lilies) if (Math.abs(kid.y - l.y) < 0.5 && Math.hypot(l.x - kid.x, l.z - kid.z) < (l.m.userData as any).r) { P.bounce(13); l.t = 0.6; fx.splash(new THREE.Vector3(l.x, l.y, l.z), l.y, 0.8); sp.burst(kid.clone(), 10, [0x6fd672, 0xff9ecb, 0xffffff], 2.5, 0.08, -3); }
    // the waterfall's mist
    { const w = RIVER_LINE[14]; if (Math.hypot(w.x - kid.x, w.z - kid.z) < 120 && Math.random() < dt * 14) fx.splash(new THREE.Vector3(-747 + Math.random() * 5 - 2, 11, 568 + Math.random() * 6 - 3), 11, 0.9); }
    if (Math.hypot(this.steamAt.x - kid.x, this.steamAt.z - kid.z) < 140) this.steam.forEach((m, i) => { const u = (t * 0.16 + i / 9) % 1, a = i * 2.4; m.position.set(this.steamAt.x + Math.cos(a) * 4.5 + Math.sin(t * 0.7 + i) * 0.5, this.steamAt.y + 0.3 + u * 5, this.steamAt.z + Math.sin(a) * 4.5); m.scale.setScalar(Math.sin(u * 3.14) * 1.7 + 0.01); });
    for (const v of this.list) {
      const far = Math.hypot(v.x - kid.x, v.z - kid.z); v.g.visible = far < 420; if (far > v.r + 100) continue;
      for (const f of v.folk) {
        f.talk = Math.max(0, f.talk - dt); const near = Math.hypot(f.p.x - kid.x, f.p.z - kid.z) < 7, g = f.m.g;
        const face = (near && f.job !== 'fish') || f.talk > 0 ? Math.atan2(kid.x - f.p.x, kid.z - f.p.z) : f.ry + (f.job === 'dance' ? Math.sin(t * 1.3 + f.ph) * 0.9 : 0); let dy = face - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * Math.min(1, dt * 4);
        if (f.job === 'swim') { const a = t * 0.16 + f.ph, r = v.r * (v.style === 'igloo' ? 0.45 : 0.6); if (f.talk <= 0 && !near) { f.p.x = v.x + Math.cos(f.v.huts[0].line + a) * r; f.p.z = v.z + Math.sin(f.v.huts[0].line + a) * r; } g.position.set(f.p.x, v.y - 0.62 + Math.sin(t * 2 + f.ph) * 0.07, f.p.z); f.u.p.set(f.p.x, v.y + 1.8, f.p.z); f.u.reach = 5; }
        poseMonster(f.m, t + f.ph, { talk: f.talk > 0 ? 1 : 0, wave: near && f.job !== 'nap' ? 0.8 : 0, cheer: f.job === 'dance' ? 0.6 + Math.sin(t * 4 + f.ph) * 0.4 : 0, hop: f.job === 'dance' ? Math.abs(Math.sin(t * 5 + f.ph)) * 0.25 : 0, eyesClosed: f.job === 'nap' && f.talk <= 0, emo: 'happy', tilt: f.job === 'nap' ? 0.14 : 0 });
      }
      for (const h of v.huts) {
        const was = h.t; h.t = Math.max(0, h.t - dt); h.open += ((h.t > 0.8 ? 1 : 0) - h.open) * Math.min(1, dt * 6); h.door.rotation.y = -h.open * 1.9;
        if (h.t > 0) { const H = v.host, u = Math.min(1, (5.5 - h.t) * 1.6, h.t * 1.4); H.g.position.set(h.p.x + Math.sin(h.ry) * (-1.0 + u * 1.5), h.p.y, h.p.z + Math.cos(h.ry) * (-1.0 + u * 1.5)); poseMonster(H, t, { wave: 1, talk: h.t > 2.5 ? 1 : 0, emo: 'happy' }); } else if (was > 0) v.host.g.visible = v.huts.some((o) => o.t > 0);
      }
    }
    for (const f of this.fires) if (Math.abs(f.p.x - kid.x) + Math.abs(f.p.z - kid.z) < 180) { f.m.scale.set(1 + Math.sin(t * 13) * 0.1, 1 + Math.sin(t * 17 + 1) * 0.18, 1 + Math.cos(t * 11) * 0.1); if (Math.random() < dt * 5) sp.burst(f.p.clone().add(new THREE.Vector3(0, 1.3, 0)), 1, [0xffb347, 0xff7a3d], 0.6, 0.07, 1.2); }
    for (const q of this.palms) {
      if (q.t > 0) { q.t -= dt; q.g.rotation.z = Math.sin(q.t * 28) * 0.05 * q.t; }
      if (q.ny > 0) { q.ny += dt; const y = 6 - 9 * q.ny * q.ny; q.nut.position.y = Math.max(0.3, y); if (y < 0.3) { q.ny = 0; const w = q.nut.getWorldPosition(new THREE.Vector3()); fx.dust(w, 0.6, 0xe6c283); sp.burst(w, 24, [0xffd23f, 0xffffff], 3, 0.1, -3); this.pay(1, '🥥 Bonk! A coconut! +1 coin'); setTimeout(() => { q.nut.position.y = 6; q.full = true; }, 25000); } }
    }
    if (this.roast > 0) {
      const was = this.roast; this.roast -= dt; const a = Math.atan2(this.roastAt.x - kid.x, this.roastAt.z - kid.z); this.stick.visible = this.roast > 0.6; this.stick.position.set(kid.x + Math.sin(a) * 0.4, kid.y + 1.0, kid.z + Math.cos(a) * 0.4); this.stick.rotation.set(-0.1 + Math.sin(t * 3) * 0.06, a, 0, 'YXZ');
      if (was > 0.6 && this.roast <= 0.6) { say('Yum! Gooey!', monsterVoice(71, 0.5)); this.k.ui.toast('Yum! A gooey marshmallow!', 2); sp.burst(kid.clone().add(new THREE.Vector3(0, 1.4, 0)), 20, [0xffffff, 0xffe0c0, 0xff9ecb], 2, 0.1, -1); }
      if (Math.hypot(this.roastAt.x - kid.x, this.roastAt.z - kid.z) > 5) { this.roast = 0; this.stick.visible = false; }
    }
    const f = this.fishing;
    if (f) {
      f.t += dt; if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) { f.bite = -0.001; fx.splash(f.at, f.v.y, 1); say('Pull!', monsterVoice(40, 0.6)); } } else { f.bite -= dt; if (Math.random() < dt * 6) fx.splash(f.at, f.v.y, 0.5); if (f.bite < -2.2) { f.bite = 1.5 + Math.random() * 2.5; this.k.ui.toast('It got away! Wait for the next one.', 2); } }
      const biting = f.bite < 0; this.rod.visible = this.bob.visible = true; this.rod.position.set(f.from.x + Math.cos(P.facing) * -0.35, kid.y + 0.5, f.from.z + Math.sin(P.facing) * 0.35); this.rod.rotation.y = P.facing; this.bob.position.set(f.at.x, f.v.y + (biting ? -0.2 + Math.sin(t * 22) * 0.12 : Math.sin(t * 2.4) * 0.04), f.at.z);
      if (!out || jump || Math.hypot(kid.x - f.from.x, kid.z - f.from.z) > 1) { this.fishing = null; this.rod.visible = this.bob.visible = false; }
    }
    if (this.prizeT > 0) { this.prizeT -= dt; const u = 1 - Math.max(0, this.prizeT) / 1.1; this.prize.position.lerpVectors(this.prizeFrom, kid, u); this.prize.position.y += Math.sin(u * 3.14) * 3 + u * 1.5; this.prize.rotation.set(u * 9, u * 5, 0); if (this.prizeT <= 0) this.prize.visible = false; }
  }
}
