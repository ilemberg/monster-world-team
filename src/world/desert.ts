// The party desert, north of the city: golden dunes, cactuses, and in the middle a party that
// never stops. A dance floor that lights up in time with the music, a DJ who plays any
// ilzworld song you pick, a band whose instruments you can borrow, fireworks all the time, and
// a stall with balloons, light-up sticks and confetti. The band makes no sounds of its own: the music is the band.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { SOFT, thin } from '../engine/thin';
import { Kit, signTex } from './kit';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { FollowCam } from '../engine/camera';
import { Fireworks } from '../fx/fireworks';
import { songName, type Music } from '../audio/music';
import { say, monsterVoice } from '../audio/voice';
import { DESERT, PARTY, PARTY_ROAD, desertMesh, heightAt, slopeAt, inDesert } from './terrain';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
// @ts-ignore preview code is plain JS
import { T as TX } from './v2/tex.js';
const T = TX as Record<string, THREE.Texture | undefined>;

type World = InstanceType<R['World']>;
export interface DesertTools { ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; cam: FollowCam; music: Music; learner: () => Learner | null; onCoins: () => void }
type Inst = 'guitar' | 'bass' | 'trumpet' | 'drums' | 'keys';
interface Member { kind: Inst; name: string; m: any; g: THREE.Group; tool: THREE.Object3D; p: THREE.Vector3; aside: THREE.Vector3; u: Usable; out: number }

const NEON = [0xff4fa3, 0xffc928, 0x35d6ff, 0x7bff5c, 0xb06bff, 0xff7a3c];
const FLOOR = 12, TILE = 1.5; // the dance floor: 12 x 12 tiles
const GY = heightAt(PARTY.x, PARTY.z);
const C = { x: PARTY.x, z: PARTY.z };
/** the middle of the dance floor, the band's stage, the DJ's booth, the party stall */
const DANCE = new THREE.Vector3(C.x, GY, C.z - 6), STAGE = new THREE.Vector3(C.x, GY, C.z - 30), DJ = new THREE.Vector3(C.x - 21, GY, C.z - 6), SHOP = new THREE.Vector3(C.x + 21, GY, C.z + 4);
const STAGE_H = 1.0;
const GOODS = [
  { id: 'balloons', icon: '🎈', name: 'Balloons', price: 4 },
  { id: 'stick', icon: '🌟', name: 'Light-up sticks', price: 4 },
  { id: 'confetti', icon: '🎉', name: '10 confetti', price: 3 },
] as const;
const VERB: Record<Inst, string> = { guitar: 'Play the guitar', bass: 'Play the bass', trumpet: 'Play the trumpet', drums: 'Play the drums', keys: 'Play the piano' };
const pick = <T2,>(a: T2[]) => a[(Math.random() * a.length) | 0];

export class Desert {
  group = new THREE.Group();
  readonly gate = new THREE.Vector3(PARTY_ROAD.x, 0, PARTY_ROAD.z1 + 4);
  /** where to stand for each thing (for the map) */ readonly spots = { dj: DJ.clone().add(new THREE.Vector3(4.6, 0, 0)), band: STAGE.clone().add(new THREE.Vector3(0, 0, 8)), stall: SHOP.clone().add(new THREE.Vector3(-3.4, 0, 0)), floor: DANCE.clone() };
  /** the instrument the child has borrowed */
  playing: Member | null = null;
  dancing = false;
  /** a mission: nobody laughs and nobody dances here any more */ sad = false;
  private band: Member[] = [];
  private dancers: { m: any; p: THREE.Vector3; ph: number; k: number }[] = [];
  private dj: any; private seller: any;
  private tiles: THREE.InstancedMesh; private crowd: THREE.InstancedMesh[] = []; private beams: THREE.InstancedMesh; private beamAt: THREE.Vector3[] = [];
  private speakers: THREE.InstancedMesh; private speakerAt: [number, number, number, number, number][] = [];
  private ball: THREE.Mesh; private cactus: { g: THREE.Group; ph: number }[] = [];
  private bulbs: THREE.Mesh[] = []; private screen: THREE.ShaderMaterial;
  private works: Fireworks; private workT = 2;
  private uB = { value: 0 }; private uP = { value: 0 }; private uS = { value: 0 };
  private t = 0; private beatN = -1; private noteT = 0; private cheerT = 6; private hiT = 0; private danceT = 0;
  private goods = new THREE.Group(); private balloons = new THREE.Group(); private sticks: THREE.Group[] = []; private stickM: THREE.MeshBasicMaterial;
  private uDance: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Dance', use: () => this.dance(true) };
  private uDj: Usable = { p: DJ.clone().add(new THREE.Vector3(2.6, 3.6, 0)), reach: 3.6, verb: () => 'Pick a song', use: () => { void this.pickSong(); } };
  private uShop: Usable = { p: SHOP.clone().add(new THREE.Vector3(-1.4, 2.6, 0)), reach: 3, verb: () => 'Get party things', use: () => { void this.shop(); } };
  private uBack: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Give it back', use: () => this.giveBack() };
  private uStop: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Stop dancing', use: () => this.dance(false) };
  private act = { emo: 'laugh', cheer: 0, hop: 0, spin: 0 };
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();

  constructor(private scene: THREE.Scene, RAPIER: R, world: World, private k: DesertTools) {
    scene.add(this.group); this.group.name = 'desert';
    const solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number, ry = 0) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }));
    const post = (r: number, h: number, x: number, y: number, z: number) => thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z).setCollisionGroups(SOFT)).handle);
    // ---------- the sand ----------
    const d = desertMesh(T.snowBump ?? null); this.group.add(d.mesh); world.createCollider(RAPIER.ColliderDesc.trimesh(d.verts, d.idx)!);
    this.nature(RAPIER, world, post);

    // ---------- everything that stands still, in one mesh ----------
    const K = new Kit(), glow = new Kit(), wood = 0x9a6238, cream = 0xe9d9bb, dark = 0x2a2740;
    // the road from the city, with lights along it, and the big gate
    const roadL = PARTY_ROAD.z0 - PARTY_ROAD.z1, roadM = new THREE.Mesh(new THREE.PlaneGeometry(7, roadL), new THREE.MeshStandardMaterial({ color: 0x6b6675, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    roadM.material.userData.ground = 3; roadM.rotation.x = -Math.PI / 2; roadM.position.set(PARTY_ROAD.x, GY + 0.04, (PARTY_ROAD.z0 + PARTY_ROAD.z1) / 2); roadM.receiveShadow = true; this.group.add(roadM);
    for (let i = 0; i < 24; i++) { const z = PARTY_ROAD.z0 - 8 - i * (roadL - 14) / 23; K.box(0.3, 0.03, 3, 0xffe0a0, PARTY_ROAD.x, GY + 0.05, z); if (i % 2) for (const s of [-1, 1]) { const x = PARTY_ROAD.x + s * 4.8; K.cyl(0.07, 0.1, 2.6, dark, x, GY + 1.3, z); glow.ball(0.24, NEON[(i >> 1) % 6], x, GY + 2.75, z); post(0.14, 2.6, x, GY, z); } }
    { const z = PARTY_ROAD.z1, x = PARTY_ROAD.x; for (const s of [-1, 1]) { K.cyl(0.55, 0.75, 7.5, 0xff4fa3, x + s * 6, GY + 3.75, z, {}, 16); for (let q = 0; q < 5; q++) K.cyl(0.7 - q * 0.03, 0.72 - q * 0.03, 0.35, 0xffc928, x + s * 6, GY + 1 + q * 1.5, z, {}, 16); K.ball(0.9, 0xffc928, x + s * 6, GY + 8, z); solid(0.7, 4, 0.7, x + s * 6, GY + 4, z); }
      K.add(new THREE.TorusGeometry(6, 0.5, 12, 40, Math.PI), 0x35d6ff, x, GY + 7.2, z); for (let q = 1; q < 14; q++) { const a = (q / 14) * Math.PI; glow.ball(0.26, NEON[q % 6], x + Math.cos(a) * 6, GY + 7.2 + Math.sin(a) * 6, z + 0.5).ball(0.26, NEON[q % 6], x + Math.cos(a) * 6, GY + 7.2 + Math.sin(a) * 6, z - 0.5); }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.2), new THREE.MeshBasicMaterial({ map: signTex('PARTY DESERT', '#3b1d5e', '#ffe14d', 1024, 205), side: THREE.FrontSide })); sg.position.set(x, GY + 8.6, z + 0.56); this.group.add(sg); const s2 = sg.clone(); s2.rotation.y = Math.PI; s2.position.z = z - 0.56; this.group.add(s2); K.box(11.4, 2.6, 0.9, 0xffc928, x, GY + 8.6, z); }
    // the dance floor's rim
    const F = FLOOR * TILE; K.box(F + 1.2, 0.16, F + 1.2, dark, DANCE.x, GY + 0.06, DANCE.z); solid(F / 2 + 0.6, 0.1, F / 2 + 0.6, DANCE.x, GY + 0.08, DANCE.z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = DANCE.x + sx * (F / 2 + 1.3), z = DANCE.z + sz * (F / 2 + 1.3); K.cyl(0.18, 0.24, 9, dark, x, GY + 4.5, z); glow.ball(0.4, NEON[(sx + sz * 2 + 6) % 6], x, GY + 9.2, z); post(0.3, 9, x, GY, z); }
    // strings of lights between the four masts, and out to the stage
    const strings: [THREE.Vector3, THREE.Vector3][] = []; const mast = (sx: number, sz: number) => new THREE.Vector3(DANCE.x + sx * (F / 2 + 1.3), GY + 9, DANCE.z + sz * (F / 2 + 1.3));
    strings.push([mast(-1, -1), mast(1, 1)], [mast(1, -1), mast(-1, 1)], [mast(-1, -1), mast(-1, 1)], [mast(1, -1), mast(1, 1)], [mast(-1, 1), mast(1, 1)]);
    let bn = 0; for (const [a, b] of strings) for (let i = 1; i < 15; i++) { const u = i / 15, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 1.4; glow.ball(0.13, NEON[bn++ % 6], p.x, p.y, p.z); K.box(0.03, 0.03, a.distanceTo(b) / 14, dark, p.x, p.y + 0.12, p.z, { ry: Math.atan2(b.x - a.x, b.z - a.z) }); }
    // the band's stage: a floor, steps, a roof on towers, speakers, a big screen behind
    { const { x, z } = STAGE; K.box(20, STAGE_H, 9, 0x4a2f6b, x, GY + STAGE_H / 2, z).box(20.4, 0.14, 9.4, 0xffc928, x, GY + STAGE_H - 0.06, z); solid(10.1, STAGE_H / 2, 4.6, x, GY + STAGE_H / 2, z);
      for (let q = 0; q < 3; q++) { K.box(4, 0.33 * (3 - q), 0.5, 0xff4fa3, x, GY + 0.165 * (3 - q), z + 4.9 + q * 0.5); solid(2, 0.165 * (3 - q), 0.25, x, GY + 0.165 * (3 - q), z + 4.9 + q * 0.5); }
      for (const s of [-1, 1]) for (const q of [-1, 1]) { const px = x + s * 9.6, pz = z + q * 4.1; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cyl(0.06, 0.06, 9, 0xb9c1cf, px + a * 0.28, GY + 4.5, pz + b * 0.28, {}, 6); for (let y = 0; y < 9; y++) K.box(0.62, 0.06, 0.62, 0xb9c1cf, px, GY + 0.6 + y, pz); solid(0.35, 4.5, 0.35, px, GY + 4.5, pz); }
      K.box(21.5, 0.5, 10.4, 0xff4fa3, x, GY + 9.2, z); for (let q = 0; q < 12; q++) K.cone(0.7, 1.1, q % 2 ? 0xffc928 : 0x35d6ff, x - 9.9 + q * 1.8, GY + 8.5, z + 5.1, { rx: Math.PI }, 4); for (let q = 0; q < 16; q++) glow.ball(0.2, NEON[q % 6], x - 10 + q * 1.333, GY + 9.55, z + 5.25);
      K.box(17.5, 7, 0.3, dark, x, GY + STAGE_H + 3.6, z - 4.3); solid(8.7, 3.6, 0.2, x, GY + STAGE_H + 3.6, z - 4.3);
      for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const y = GY + 1.05 + q * 2.05; K.box(2.3, 2, 1.8, dark, x + s * 12.4, y, z + 2.5); this.speakerAt.push([x + s * 12.4, y - 0.25, z + 3.42, 0.72, 0], [x + s * 12.4, y + 0.65, z + 3.42, 0.28, 0]); } for (const s of [-1, 1]) solid(1.2, 3.1, 0.95, x + s * 12.4, GY + 3.1, z + 2.5); }
    this.screen = new THREE.ShaderMaterial({ uniforms: { uB: this.uB, uP: this.uP, uS: this.uS }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float uB,uP,uS; varying vec2 vU; vec3 pal(float t){ return 0.55+0.45*cos(6.283*(t+vec3(0.0,0.33,0.67))); }
      void main(){ vec2 p=vec2((vU.x-0.5)*2.45,vU.y-0.5); vec3 c=vec3(0.03,0.01,0.08);
        float i=floor(vU.x*28.0), h=0.12+0.75*abs(sin(i*1.7+uB*1.57)*sin(i*0.9-uB*0.8))*(0.45+0.55*uP); vec2 g=fract(vec2(vU.x*28.0,vU.y*16.0)); float cell=step(0.12,g.x)*step(0.16,g.y); c+=pal(i/28.0+uB*0.05)*cell*step(vU.y,h*0.62)*0.75;
        float r=length(p-vec2(0.0,0.12)), a=atan(p.y-0.12,p.x); float ring=smoothstep(0.03,0.0,abs(r-0.24-0.05*uP)); c+=pal(a/6.283+uB*0.1)*ring*1.2;
        vec2 e1=p-vec2(-0.09,0.17), e2=p-vec2(0.09,0.17); float eye=smoothstep(0.045,0.035,min(length(e1),length(e2))); float m=smoothstep(0.02,0.008,abs(length(p-vec2(0.0,mix(0.11,-0.08,uS)))-0.12))*mix(step(p.y,0.08),step(-0.03,p.y),uS); c+=vec3(1.0,0.95,0.5)*(eye+m);
        gl_FragColor=vec4(c,1.0); }` });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(16.8, 6.4), this.screen); scr.position.set(STAGE.x, GY + STAGE_H + 3.6, STAGE.z - 4.12); this.group.add(scr);
    // the DJ's booth, facing the floor
    { const { x, z } = DJ; K.box(5, 0.8, 7, 0x4a2f6b, x - 0.6, GY + 0.4, z).box(1.3, 1.25, 5.4, dark, x + 1.2, GY + 1.4, z).box(1.7, 0.12, 5.8, 0xffc928, x + 1.2, GY + 2.06, z); solid(2.5, 0.4, 3.5, x - 0.6, GY + 0.4, z); solid(0.75, 1.1, 2.9, x + 1.2, GY + 1.1, z);
      for (const s of [-1, 1]) { K.cyl(0.62, 0.62, 0.1, 0x14142c, x + 1.2, GY + 2.17, z + s * 1.6, {}, 24).cyl(0.2, 0.2, 0.12, s > 0 ? 0xff4fa3 : 0x35d6ff, x + 1.2, GY + 2.18, z + s * 1.6, {}, 16).box(0.06, 0.05, 0.6, 0xd6d9e2, x + 1.6, GY + 2.25, z + s * 1.6 - 0.3, { ry: 0.5 }); for (let q = 0; q < 3; q++) K.box(2, 1.7, 1.7, dark, x - 0.8, GY + 0.85 + 0.8 * 0 + q * 1.75, z + s * 5); solid(1, 2.7, 0.9, x - 0.8, GY + 2.7, z + s * 5); for (let q = 0; q < 3; q++) this.speakerAt.push([x + 0.22, GY + 0.85 + q * 1.75, z + s * 5, 0.62, Math.PI / 2]); }
      for (let q = 0; q < 8; q++) glow.box(0.1, 0.08, 0.1, NEON[q % 6], x + 1.35, GY + 2.15, z - 0.5 + q * 0.14).box(0.06, 0.2 + (q % 3) * 0.12, 0.4, NEON[q % 6], x + 1.88, GY + 1.25, z - 2.3 + q * 0.66);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.5), new THREE.MeshBasicMaterial({ map: signTex('ILZWORLD', '#120a2e', '#35d6ff', 1024, 208), side: THREE.DoubleSide })); sg.position.set(x - 0.6, GY + 6.3, z); sg.rotation.y = Math.PI / 2; this.group.add(sg); K.box(0.2, 1.8, 7.8, 0xff4fa3, x - 0.75, GY + 6.3, z); for (const s of [-1, 1]) K.cyl(0.09, 0.09, 6.4, 0xb9c1cf, x - 0.75, GY + 3.2, z + s * 3.6); }
    // the party stall
    { const { x, z } = SHOP; K.origin(x, GY, z, -Math.PI / 2); K.box(4.4, 1.0, 0.8, wood, 0, 0.5, 0.9).box(4.6, 0.1, 1.0, cream, 0, 1.05, 0.9); for (let q = 0; q < 8; q++) K.box(0.29, 0.86, 0.02, NEON[q % 6], -1.93 + q * 0.55, 0.5, 1.31); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cyl(0.07, 0.07, 3, wood, sx * 2.2, 1.5, sz * 1.1); for (let q = 0; q < 10; q++) K.box(0.47, 0.08, 3.2, q % 2 ? cream : 0xff4fa3, -2.12 + q * 0.47, 3.1, 0.1, { rx: 0.14 }); K.box(4.4, 2, 0.08, wood, 0, 1, -1.1);
      for (let q = 0; q < 9; q++) K.ball(0.32, NEON[q % 6], -1.8 + q * 0.45, 4.0 + (q % 3) * 0.42, -0.8, { sy: 1.2 }).cyl(0.012, 0.012, 1.2, 0xffffff, -1.8 + q * 0.45, 3.4, -0.8, {}, 4); for (let q = 0; q < 7; q++) glow.origin(x, GY, z, -Math.PI / 2).cyl(0.045, 0.045, 0.7, NEON[q % 6], -1.7 + q * 0.13, 1.45, 0.95, { rz: (q - 3) * 0.08 }); for (let q = 0; q < 12; q++) K.cone(0.16, 0.34, NEON[(q * 5) % 6], 0.3 + (q % 6) * 0.28, 1.27, 0.8 + Math.floor(q / 6) * 0.3, { rx: 0.2 }); K.origin(0, 0, 0); glow.origin(0, 0, 0); solid(2.3, 1.4, 1.2, x, GY + 1.4, z, -Math.PI / 2); }
    // tents, bean bags and flags round the edge
    const tent = (x: number, z: number, c1: number, c2: number) => { for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2; K.add(new THREE.ConeGeometry(3.6, 2.6, 3, 1, false, a, Math.PI / 5), q % 2 ? c1 : c2, x, GY + 3.9, z); K.add(new THREE.CylinderGeometry(3.3, 3.3, 2.7, 3, 1, true, a, Math.PI / 5), q % 2 ? c2 : c1, x, GY + 1.35, z); } K.ball(0.3, 0xffc928, x, GY + 5.3, z); world.createCollider(RAPIER.ColliderDesc.cylinder(2, 3.3).setTranslation(x, GY + 2, z)); };
    tent(C.x + 30, C.z - 20, 0xff4fa3, cream); tent(C.x + 36, C.z - 8, 0x35b6e8, cream); tent(C.x - 34, C.z - 24, 0xffb020, cream); tent(C.x + 30, C.z + 24, 0x7a5cff, cream); tent(C.x - 28, C.z + 28, 0x4fcf6a, cream);
    for (let q = 0; q < 14; q++) { const a = q * 2.4, r = 19 + (q % 4) * 3, x = C.x + Math.cos(a) * r, z = C.z + 8 + Math.sin(a) * r * 0.7; if (Math.abs(x - C.x) < 6 || Math.hypot(x - DJ.x, z - DJ.z) < 8 || Math.hypot(x - SHOP.x, z - SHOP.z) < 6 || Math.hypot(x - DANCE.x, z - DANCE.z) < 15) continue; K.ball(0.85, NEON[q % 6], x, GY + 0.4, z, { sy: 0.62 }).ball(0.5, NEON[q % 6], x + 0.3, GY + 0.85, z + 0.3, { sy: 0.8 }); }
    for (let q = 0; q < 16; q++) { const a = (q / 16) * Math.PI * 2 + 0.2, x = C.x + Math.cos(a) * 46, z = C.z + Math.sin(a) * 46; if (Math.abs(x - C.x) < 7 || /* Bongo's drums */ q === 7) continue; K.cyl(0.07, 0.09, 5, cream, x, GY + 2.5, z).box(1.7, 1, 0.05, NEON[q % 6], x + 0.9, GY + 4.4, z); post(0.12, 5, x, GY, z); }
    const town = K.mesh(this.group); town.name = 'party town';
    const lamps = new THREE.Mesh(glow.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); (lamps.material as THREE.MeshBasicMaterial).color.setScalar(1.25); this.group.add(lamps); this.bulbs.push(lamps);

    // ---------- things that move with the beat ----------
    this.tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.94, 0.06, TILE * 0.94), new THREE.MeshBasicMaterial({ toneMapped: false }), FLOOR * FLOOR); this.tiles.frustumCulled = false; this.group.add(this.tiles);
    for (let i = 0; i < FLOOR * FLOOR; i++) { this.tiles.setMatrixAt(i, this.m4.makeTranslation(DANCE.x + ((i % FLOOR) - FLOOR / 2 + 0.5) * TILE, GY + 0.16, DANCE.z + (Math.floor(i / FLOOR) - FLOOR / 2 + 0.5) * TILE)); this.tiles.setColorAt(i, this.c.set(0x333355)); }
    this.speakers = new THREE.InstancedMesh(new Kit().cyl(1, 0.8, 0.12, 0x8a90a8, 0, 0, 0, { rx: Math.PI / 2 }, 24).cyl(0.82, 0.55, 0.14, 0x3a3a52, 0, 0, 0.02, { rx: Math.PI / 2 }, 24).ball(0.32, 0xff4fa3, 0, 0, 0.06, { sz: 0.5 }).geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), this.speakerAt.length); this.speakers.frustumCulled = false; this.group.add(this.speakers);
    this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 3), new THREE.MeshStandardMaterial({ color: 0xe8ecff, metalness: 1, roughness: 0.12, flatShading: true })); this.ball.position.set(DANCE.x, GY + 7, DANCE.z); this.ball.castShadow = true; this.group.add(this.ball);
    // beams of light from the stage roof and the masts
    { const g = new THREE.CylinderGeometry(0.12, 1.5, 26, 14, 1, true).translate(0, -13, 0), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = 1 - Math.min(1, -g.attributes.position.getY(i) / 26); col.fill(u * u * 0.8, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      for (let q = 0; q < 6; q++) this.beamAt.push(new THREE.Vector3(STAGE.x - 9 + q * 3.6, GY + 8.9, STAGE.z + 5)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.beamAt.push(mast(sx, sz));
      this.beams = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), this.beamAt.length); this.beams.frustumCulled = false; this.beams.renderOrder = 4; this.beamAt.forEach((_, i) => this.beams.setColorAt(i, this.c.set(NEON[i % 6]))); this.group.add(this.beams); }
    this.works = new Fireworks(scene);
    this.makeCrowd(); this.makeBand();

    // the DJ, the seller and the dancers (at the back and sides of the floor, never between the camera and the child)
    this.dj = makeMonster({ color: 0x6b4dff, shape: 'pear', eyes: 3, top: 'antenna', teeth: 'grin', size: 1.05 }); this.dj.g.position.set(DJ.x - 0.7, GY + 0.8, DJ.z); this.dj.g.rotation.y = Math.PI / 2; this.group.add(this.dj.g);
    new Kit().add(new THREE.TorusGeometry(0.86, 0.09, 8, 24, Math.PI), 0x14142c, 0, 0, 0).ball(0.3, 0xff4fa3, 0.86, -0.05, 0, { sx: 0.6 }).ball(0.3, 0xff4fa3, -0.86, -0.05, 0, { sx: 0.6 }).mesh(this.dj.inner).position.y = (this.dj.eyeY ?? 1.2) + 0.05;
    this.seller = makeMonster({ color: 0xff9422, shape: 'round', eyes: 1, top: 'tuft', acc: 'bowtie', teeth: 'grin', size: 0.95 }); this.seller.g.position.set(SHOP.x + 0.2, GY + 0.1, SHOP.z); this.seller.g.rotation.y = -Math.PI / 2; this.group.add(this.seller.g);
    const COL = [0xff5ca8, 0x4dd6ff, 0xffd23f, 0x7bdc6a, 0xff7a3c, 0xb388ff], SH = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], TP = ['ears', 'horns', 'floppy', 'antenna', 'fin', 'spikes'];
    for (let i = 0; i < 6; i++) { const m = makeMonster({ color: COL[i], shape: SH[i], eyes: 1 + (i % 3), top: TP[i], acc: i % 2 ? 'cap' : 'bowtie', teeth: 'grin', pattern: i % 2 ? 'spots' : 'stripes', size: 0.85 + (i % 3) * 0.12 }), a = Math.PI * (0.95 + (i / 5) * 1.1), p = new THREE.Vector3(DANCE.x + Math.cos(a) * 6.4, GY + 0.19, DANCE.z - 0.5 + Math.sin(a) * 6); m.g.position.copy(p); this.group.add(m.g); this.dancers.push({ m, p, ph: i * 1.3, k: i }); }

    // what the child carries from the stall
    { const b = new Kit(); [[-0.12, 0, 0, 0xff4fa3], [0.2, 0.24, -0.1, 0xffc928], [-0.3, 0.32, -0.18, 0x35c8ff], [0.02, 0.5, -0.2, 0x7bdc6a]].forEach(([x, y, z, c]) => b.ball(0.2, c, x, y + 1.15, z, { sy: 1.2 }).cyl(0.006, 0.006, 1.15 + y, 0xffffff, x / 2, (1.15 + y) / 2, z / 2, { rz: -x / (1.15 + y), rx: z / (1.15 + y) }, 4)); b.mesh(this.balloons, { roughness: 0.2 }); this.balloons.position.set(0.62, 0.95, -0.25); this.goods.add(this.balloons); }
    this.stickM = new THREE.MeshBasicMaterial({ color: 0x7bff5c, toneMapped: false }); const sg = new THREE.CapsuleGeometry(0.035, 0.5, 4, 8).translate(0, 0.28, 0);
    for (let i = 0; i < 2; i++) { const g = new THREE.Group(); const o = new THREE.Mesh(sg, this.stickM); g.add(o); g.position.set(0, -0.3, 0.04); g.rotation.x = Math.PI / 2 - 0.2; this.sticks.push(g); }
  }

  // ---------- building ----------
  private nature(RAPIER: R, world: World, post: (r: number, h: number, x: number, y: number, z: number) => void) {
    let sd = 4242; const rnd = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const ok = (x: number, z: number) => inDesert(x, z) && Math.hypot(x - C.x, z - C.z) > 58 && !(z > PARTY_ROAD.z1 && Math.abs(x - PARTY_ROAD.x) < 12) && Math.hypot(x - 150, z + 322) > 84 && slopeAt(x, z) < 0.3 && !(x < -95 && z > -660 && Math.abs(this.trackX(z) - x) < 16);
    const green = 0x4f9a4a, dk = 0x3a7f3f, pink = 0xff6fae;
    const tall = new Kit().cyl(0.42, 0.5, 4, green, 0, 2, 0, {}, 10).ball(0.42, green, 0, 4, 0).cyl(0.24, 0.26, 1.1, green, 0.75, 2, 0, { rz: Math.PI / 2 }, 8).cyl(0.24, 0.24, 1.4, green, 1.2, 2.7, 0, {}, 8).ball(0.24, green, 1.2, 3.4, 0).ball(0.26, green, 1.2, 2, 0).cyl(0.22, 0.24, 0.9, green, -0.7, 2.6, 0, { rz: Math.PI / 2 }, 8).cyl(0.22, 0.22, 1, green, -1.05, 3.1, 0, {}, 8).ball(0.22, green, -1.05, 3.6, 0).ball(0.24, green, -1.05, 2.6, 0).ball(0.2, pink, 0, 4.45, 0).ball(0.14, 0xffe14d, 1.2, 3.65, 0);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; tall.box(0.05, 3.9, 0.05, dk, Math.cos(a) * 0.45, 2, Math.sin(a) * 0.45); }
    const round = new Kit().ball(0.8, green, 0, 0.6, 0, { sy: 0.9 }).ball(0.42, green, 0.7, 0.4, 0.2).ball(0.22, pink, 0, 1.35, 0).ball(0.12, 0xffe14d, 0, 1.52, 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; round.add(new THREE.TorusGeometry(0.78, 0.03, 4, 14, Math.PI), dk, 0, 0.6, 0, { ry: a }); }
    const flat = new Kit().ball(0.62, green, 0, 0.7, 0, { sz: 0.35, sy: 1.15 }).ball(0.45, green, 0.42, 1.55, 0, { sz: 0.35, sy: 1.15, rz: -0.5 }).ball(0.4, green, -0.4, 1.5, 0.02, { sz: 0.35, sy: 1.15, rz: 0.5 }).ball(0.12, 0xff5d73, 0.62, 2.05, 0).ball(0.12, 0xff5d73, -0.6, 1.98, 0).ball(0.12, 0xff5d73, 0.1, 1.5, 0);
    const rocks = new Kit().add(new THREE.DodecahedronGeometry(1, 0), 0xb5673d, 0, 0.4, 0, { sy: 0.7 }).add(new THREE.DodecahedronGeometry(0.6, 0), 0xc97b4a, 1, 0.2, 0.3).add(new THREE.DodecahedronGeometry(0.4, 0), 0x9c5430, -0.8, 0.15, 0.6);
    const bones = new Kit().add(new THREE.TorusGeometry(1.3, 0.11, 6, 16, Math.PI), 0xf3ead6, 0, 0, 0).add(new THREE.TorusGeometry(1.15, 0.1, 6, 16, Math.PI), 0xf3ead6, 0, 0, 0.8).add(new THREE.TorusGeometry(0.95, 0.09, 6, 16, Math.PI), 0xf3ead6, 0, 0, 1.6).ball(0.6, 0xf3ead6, 0, 0.35, -1.3, { sz: 1.3, sy: 0.8 }).ball(0.13, 0x3a2a2a, 0.25, 0.55, -1.85).ball(0.13, 0x3a2a2a, -0.25, 0.55, -1.85);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    for (const [kit, n, r, h, s0, s1] of [[tall, 70, 0.6, 4, 0.8, 1.7], [round, 60, 0.8, 1.3, 0.6, 1.3], [flat, 60, 0, 0, 0.8, 1.6], [rocks, 50, 0, 0, 0.6, 2.2], [bones, 5, 0, 0, 1.2, 2]] as [Kit, number, number, number, number, number][]) {
      const im = new THREE.InstancedMesh(kit.geo(), mat, n); im.castShadow = im.receiveShadow = true; let c = 0;
      for (let i = 0; i < n * 6 && c < n; i++) { const x = DESERT.x0 + 20 + rnd() * (DESERT.x1 - DESERT.x0 - 40), z = DESERT.z0 + 30 + rnd() * (DESERT.z1 - DESERT.z0 - 45); if (!ok(x, z)) continue; const s = s0 + rnd() * (s1 - s0), y = heightAt(x, z) - 0.08; im.setMatrixAt(c++, this.m4.compose(this.v.set(x, y, z), this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28), this.s.setScalar(s))); if (r) post(r * s, h * s, x, y, z); }
      im.count = c; im.computeBoundingSphere(); this.group.add(im);
    }
    // striped buttes and an arch of red rock round the far side
    const B = new Kit(), band = [0xa8512f, 0xc96f3f, 0xb55a34, 0xdd8d55, 0xa24a2b, 0xcf7a48];
    for (const [x, z, r, h] of [[-190, -760, 26, 60], [-120, -900, 34, 84], [10, -940, 40, 70], [120, -900, 30, 96], [185, -780, 28, 62], [190, -560, 20, 46], [70, -760, 15, 36], [-70, -800, 12, 30]]) {
      const y0 = heightAt(x, z) - 4; for (let q = 0; q < 6; q++) { const g = new THREE.CylinderGeometry(r * (1 - q * 0.05) * (q === 5 ? 0.92 : 1), r * (1.06 - q * 0.05), h / 6, 14, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), w = 1 + Math.sin(a * 3 + x) * 0.09 + Math.sin(a * 7 + z) * 0.04; P.setX(i, P.getX(i) * w); P.setZ(i, P.getZ(i) * w); } g.computeVertexNormals(); B.add(g, band[(q + ((r * 7) | 0)) % 6], x, y0 + h / 12 + (q * h) / 6, z); }
      world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y0 + h / 2, z));
    }
    { const x = 95, z = -600, y = heightAt(x, z); B.add(new THREE.TorusGeometry(13, 3.4, 8, 18, Math.PI), 0xc96f3f, x, y - 1, z, { sz: 1.3 }).add(new THREE.TorusGeometry(13, 3.5, 8, 18, Math.PI * 0.4), 0xa8512f, x, y - 1, z, { sz: 1.25 }); for (const s of [-1, 1]) world.createCollider(RAPIER.ColliderDesc.cylinder(7, 3.4).setTranslation(x + s * 13, y + 5, z)); }
    const bm = B.mesh(this.group, { flatShading: true, roughness: 0.95 }); bm.castShadow = true;
    // three big cactuses in sunglasses who dance at the edge of the party
    for (const [x, z, s] of [[C.x - 15, C.z + 22, 1.5], [C.x + 15, C.z + 21, 1.3], [C.x + 27, C.z - 30, 1.9]]) {
      const g = new THREE.Group(); g.position.set(x, GY, z); g.scale.setScalar(s); const k = new Kit().cyl(0.55, 0.62, 2.6, green, 0, 1.3, 0, {}, 12).ball(0.55, green, 0, 2.6, 0).cyl(0.2, 0.22, 0.7, green, 0.75, 1.4, 0, { rz: 1.2 }, 8).cyl(0.2, 0.2, 0.9, green, 1.1, 1.95, 0, { rz: -0.15 }, 8).ball(0.2, green, 1.17, 2.4, 0).cyl(0.2, 0.22, 0.7, green, -0.75, 1.7, 0, { rz: -1.2 }, 8).cyl(0.2, 0.2, 0.8, green, -1.1, 2.2, 0, { rz: 0.15 }, 8).ball(0.2, green, -1.16, 2.6, 0).ball(0.25, pink, 0.15, 3.15, 0);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.box(0.05, 2.5, 0.05, dk, Math.cos(a) * 0.58, 1.35, Math.sin(a) * 0.58); }
      for (const q of [-1, 1]) k.cyl(0.25, 0.25, 0.08, 0x14142c, q * 0.27, 2.35, 0.52, { rx: Math.PI / 2 }, 16).add(new THREE.TorusGeometry(0.25, 0.035, 6, 18), 0xff4fa3, q * 0.27, 2.35, 0.56); k.box(0.14, 0.05, 0.05, 0xff4fa3, 0, 2.38, 0.57).add(new THREE.TorusGeometry(0.26, 0.05, 6, 16, Math.PI), 0x14142c, 0, 1.85, 0.6, { rz: Math.PI }); k.mesh(g); this.group.add(g); this.cactus.push({ g, ph: x }); post(0.7 * s, 2.8 * s, x, GY, z);
    }
  }
  private trackX(z: number) { return z > -420 ? -176 - (z + 420) * 0.75 : -124; }

  /** the crowd: simple dancing monsters, all moved by the graphics card */
  private makeCrowd() {
    let sd = 99; const rnd = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const spots: [number, number, number][] = [];
    for (let i = 0; i < 400 && spots.length < 72; i++) { const a = rnd() * Math.PI * 2, r = 11.5 + rnd() * 17, x = DANCE.x + Math.cos(a) * r, z = DANCE.z + Math.sin(a) * r * 0.95; if (Math.abs(x - C.x) < 3.2 && z > DANCE.z) continue; if (Math.max(Math.abs(x - DANCE.x), Math.abs(z - DANCE.z)) < 10.6 || z < STAGE.z + 7.5 || Math.hypot(x - DJ.x, z - DJ.z) < 7.5 || Math.hypot(x - SHOP.x, z - SHOP.z) < 5.5 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.5) || this.cactus.some((q) => Math.hypot(q.g.position.x - x, q.g.position.z - z) < 2.4)) continue; spots.push([x, z, z < DANCE.z - 6 ? Math.atan2(STAGE.x - x, STAGE.z - z) : Math.atan2(DANCE.x - x, DANCE.z - z)]); }
    const shapes = [{ sx: 1, sy: 1.1, horn: 0 }, { sx: 0.8, sy: 1.35, horn: 1 }, { sx: 1.15, sy: 0.9, horn: 2 }];
    shapes.forEach((sh, si) => {
      const mine = spots.filter((_, i) => i % 3 === si), w = 0.55 * sh.sx, h = 0.62 * sh.sy, cy = h + 0.18;
      const body = new Kit().ball(1, 0xffffff, 0, cy, 0, { sx: w, sy: h, sz: w * 0.92 });
      for (const s of [-1, 1]) { body.cyl(0.075, 0.09, 0.62, 0xffffff, s * (w + 0.12), cy + 0.42, 0.05, { rz: -s * 0.55 }, 7).ball(0.11, 0xffffff, s * (w + 0.28), cy + 0.7, 0.05).ball(0.17, 0xffffff, s * w * 0.5, 0.12, 0.1, { sy: 0.7, sz: 1.3 }); if (sh.horn === 0) body.ball(0.17, 0xffffff, s * w * 0.62, cy + h * 0.93, 0); if (sh.horn === 2) body.cyl(0.03, 0.03, 0.4, 0xffffff, s * 0.2, cy + h + 0.15, 0, { rz: -s * 0.3 }, 5).ball(0.09, 0xffffff, s * 0.27, cy + h + 0.36, 0); }
      const face = new Kit(), ey = cy + h * 0.3, ez = w * 0.8; if (sh.horn === 1) { face.ball(0.24, 0xffffff, 0, ey, ez).ball(0.12, 0x14142c, 0, ey, ez + 0.17); for (const s of [-1, 1]) face.cone(0.1, 0.3, 0xfff0c8, s * 0.28, cy + h * 0.98, 0, { rz: -s * 0.4 }, 8); } else for (const s of [-1, 1]) face.ball(0.16, 0xffffff, s * 0.19, ey, ez).ball(0.08, 0x14142c, s * 0.18, ey, ez + 0.12);
      face.ball(0.17, 0x7a1f3d, 0, cy - h * 0.05, w * 0.86, { sy: 0.7, sz: 0.4 }).box(0.16, 0.05, 0.03, 0xffffff, 0, cy + 0.035, w * 0.86 + 0.06);
      const make = (g: THREE.BufferGeometry, shadow: boolean) => {
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
        mat.onBeforeCompile = (s) => { s.uniforms.uB = this.uB; s.uniforms.uArm = { value: w + 0.05 }; s.vertexShader = 'uniform float uB, uArm;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          { float ph = instanceMatrix[3][0] * 1.3 + instanceMatrix[3][2] * 0.7, b = uB + 0.12 * sin(ph), hp = abs(sin(b * 3.14159)), y = position.y; float sq = 1.0 - 0.14 * (1.0 - hp);
            transformed.y *= sq; transformed.xz *= 1.0 + 0.1 * (1.0 - hp); transformed.y += hp * (0.12 + 0.22 * fract(ph * 3.7)); float w = sin(b * 1.5708 + ph) * 0.22 * y; transformed.x += w; float tw = sin(b * 0.7854 + ph * 2.0) * 0.5; transformed.xz = mat2(cos(tw), -sin(tw), sin(tw), cos(tw)) * transformed.xz; if (abs(position.x) > uArm) transformed.y += 0.16 * sin(b * 3.14159 + sign(position.x) * 1.2); }`); };
        mat.customProgramCacheKey = () => 'partycrowd';
        const im = new THREE.InstancedMesh(g, mat, mine.length); im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; this.group.add(im); this.crowd.push(im);
        mine.forEach(([x, z, ry], i) => im.setMatrixAt(i, this.m4.compose(this.v.set(x, GY, z), this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), this.s.setScalar(0.85 + ((i * 37) % 10) / 22)))); return im;
      };
      const b = make(body.geo(), true); mine.forEach((_, i) => b.setColorAt(i, this.c.setHSL(((i * 0.618 + si * 0.21) % 1), 0.9, 0.42))); make(face.geo(), false);
    });
  }

  private tool(kind: Inst): THREE.Object3D {
    const g = new THREE.Group(), k = new Kit(), gold = 0xe8b030, dark = 0x2a2740;
    if (kind === 'guitar' || kind === 'bass') {
      const c = kind === 'guitar' ? 0xff3d5e : 0x35b6e8, L = kind === 'guitar' ? 0.95 : 1.2;
      k.ball(0.27, c, 0, 0, 0, { sz: 0.26 }).ball(0.2, c, 0.25, 0.02, 0, { sz: 0.3 }).cone(0.12, 0.3, c, 0.36, 0.2, 0, { rz: -0.8, sz: 0.5 }).cone(0.12, 0.3, c, 0.36, -0.17, 0, { rz: -2.3, sz: 0.5 }).ball(0.13, 0xfff3dc, 0.06, -0.02, 0.06, { sz: 0.2 }).box(L, 0.08, 0.05, 0x8a5226, 0.3 + L / 2, 0.02, 0.04).box(0.24, 0.15, 0.05, c, 0.4 + L, 0.03, 0.04).box(0.05, 0.16, 0.05, dark, -0.12, 0, 0.09); for (let q = 0; q < 4; q++) k.box(L + 0.35, 0.006, 0.006, 0xffffff, 0.15 + L / 2, -0.015 + q * 0.022, 0.085).ball(0.025, gold, 0.34 + L + q * 0.05, 0.12, 0.04);
    } else if (kind === 'trumpet') k.cyl(0.035, 0.035, 0.62, gold, 0, 0, 0.3, { rx: Math.PI / 2 }).cyl(0.2, 0.04, 0.26, gold, 0, 0, 0.72, { rx: Math.PI / 2 }, 18).add(new THREE.TorusGeometry(0.1, 0.03, 6, 16), gold, 0, -0.11, 0.28, { ry: Math.PI / 2, sz: 1.6 }).cyl(0.05, 0.03, 0.07, gold, 0, 0, -0.03, { rx: Math.PI / 2 }).cyl(0.03, 0.03, 0.2, 0xfff3dc, 0, 0.07, 0.2).cyl(0.03, 0.03, 0.2, 0xfff3dc, 0, 0.07, 0.28).cyl(0.03, 0.03, 0.2, 0xfff3dc, 0, 0.07, 0.36);
    else if (kind === 'drums') { k.cyl(0.62, 0.62, 0.55, 0xff4fa3, 0, 0.62, 0.35, { rx: Math.PI / 2 }, 24).cyl(0.56, 0.56, 0.57, 0xfff3dc, 0, 0.62, 0.35, { rx: Math.PI / 2 }, 24).ball(0.1, 0x14142c, 0.18, 0.72, 0.63, { sz: 0.3 }).ball(0.1, 0x14142c, -0.18, 0.72, 0.63, { sz: 0.3 }).add(new THREE.TorusGeometry(0.24, 0.04, 6, 14, Math.PI), 0x14142c, 0, 0.55, 0.64, { rz: Math.PI }); for (const s of [-1, 1]) k.cyl(0.28, 0.28, 0.3, s > 0 ? 0x35c8ff : 0xffc928, s * 0.36, 1.28, 0.3, { rx: -0.35 }, 18).cyl(0.25, 0.25, 0.31, 0xfff3dc, s * 0.36, 1.285, 0.3, { rx: -0.35 }, 18).cyl(0.34, 0.34, 0.42, 0x7bdc6a, s * 0.95, 0.72, 0.1, {}, 18).cyl(0.31, 0.31, 0.44, 0xfff3dc, s * 0.95, 0.72, 0.1, {}, 18).cyl(0.03, 0.03, 1.7, 0xb9c1cf, s * 1.15, 0.85, 0.55).cyl(0.42, 0.42, 0.03, gold, s * 1.15, 1.72, 0.55, { rz: s * 0.2 }, 20); }
    else { k.box(1.9, 0.16, 0.5, 0xb06bff, 0, 1.0, 0.45).box(1.75, 0.05, 0.34, 0xffffff, 0, 1.1, 0.38); for (let q = 0; q < 14; q++) { if (q % 7 !== 2 && q % 7 !== 6) k.box(0.07, 0.05, 0.2, 0x14142c, -0.76 + q * 0.125, 1.14, 0.45); k.box(0.012, 0.056, 0.34, 0x8a8aa0, -0.82 + q * 0.125, 1.1, 0.38); } for (const s of [-1, 1]) k.box(0.08, 1.3, 0.08, dark, s * 0.6, 0.5, 0.45, { rz: s * 0.5 }); k.box(0.5, 0.06, 0.08, 0xffc928, 0.55, 1.1, 0.62); }
    k.mesh(g, { roughness: 0.35 }); return g;
  }
  private makeBand() {
    const y = GY + STAGE_H + 0.03, spec: [Inst, string, number, number, any][] = [
      ['drums', 'Boom', 0, -2.4, { color: 0xff7a3c, shape: 'squat', eyes: 2, top: 'spikes', pattern: 'stripes', teeth: 'grin', size: 0.95 }],
      ['guitar', 'Twang', -3.4, 1.4, { color: 0x7bdc6a, shape: 'egg', eyes: 1, top: 'tuft', fur: true, teeth: 'one', size: 1 }],
      ['bass', 'Rumble', 3.4, 1.4, { color: 0x3d8bff, shape: 'pear', eyes: 3, top: 'horns', teeth: 'under', size: 1.12 }],
      ['trumpet', 'Toot', -6.6, -0.4, { color: 0xffd23f, shape: 'drop', eyes: 2, top: 'fin', pattern: 'spots', size: 0.9 }],
      ['keys', 'Plink', 6.6, -0.6, { color: 0xff8fd0, shape: 'round', eyes: 2, top: 'floppy', acc: 'bowtie', size: 0.95 }],
    ];
    for (const [kind, name, x, z, s] of spec) {
      const m = makeMonster(s), g = m.g as THREE.Group, p = new THREE.Vector3(STAGE.x + x, y, STAGE.z + z); g.position.copy(p); this.group.add(g);
      const tool = this.tool(kind); if (kind === 'drums' || kind === 'keys') { tool.position.set(p.x, y, p.z + 0.75); this.group.add(tool); } else this.hang(tool, m, kind);
      const me: Member = { kind, name, m, g, tool, p, aside: p.clone().add(new THREE.Vector3(x > 0 ? 1.9 : x < 0 ? -1.9 : 2.7, 0, kind === 'drums' ? -0.4 : -1.2)), out: 0, u: { p: p.clone().add(new THREE.Vector3(0, 2.7, 0.3)), reach: 2.5, verb: () => VERB[kind], use: () => this.borrow(me) } };
      this.band.push(me);
    }
  }
  private hang(tool: THREE.Object3D, m: any, kind: Inst) { m.inner.add(tool); if (kind === 'trumpet') { tool.position.set(0, m.mouthY ?? 1, 0.72); tool.rotation.set(-0.12, 0, 0); tool.scale.setScalar(1.25); } else { tool.position.set(-0.12, 0.72, 0.92); tool.rotation.set(0, -0.12, 0.42); tool.scale.setScalar(1.25); } }

  // ---------- what the child does ----------
  private get beat() { return this.uB.value; }
  private borrow(b: Member) {
    if (this.playing) return; const p = this.k.player; this.dance(false); this.playing = b;
    if (b.kind === 'drums' || b.kind === 'keys') { p.setSolid(false); p.carry = { x: b.p.x, y: b.p.y + (b.kind === 'drums' ? 0.12 : 0), z: b.p.z + (b.kind === 'keys' ? 0.25 : 0), facing: 0 }; }
    else { p.mesh.add(b.tool); b.tool.scale.setScalar(0.8); }
    p.arms = (kid, t) => this.playArms(b.kind, kid, t);
    this.k.sp.burst(p.position.add(new THREE.Vector3(0, 1.4, 0)), 26, NEON, 3, 0.1, 0); say(pick([`Here, take my ${b.kind === 'keys' ? 'piano' : b.kind}! You play!`, 'You are in the band now! Rock on!', 'Show them how it is done!']), monsterVoice(b.m.seed * 2, 0.9));
  }
  giveBack() {
    const b = this.playing; if (!b) return; const p = this.k.player; this.playing = null; p.arms = null; if (p.act === this.act) p.act = null;
    if (b.kind === 'drums' || b.kind === 'keys') { const c = p.carry; p.carry = null; p.setSolid(true); if (c) p.teleport(b.p.x + (b.kind === 'drums' ? -1.8 : 0), b.p.y + 0.03, b.p.z - (b.kind === 'keys' ? 0.9 : 0), 0); } else this.hang(b.tool, b.m, b.kind);
    say(pick(['That was amazing!', 'Wow! You are a star!', 'Encore! Encore!']), monsterVoice(b.m.seed * 2, 0.9));
  }
  private playArms(kind: Inst, kid: any, _t: number) {
    const b = this.beat, st = Math.sin(b * Math.PI * 2), A = kid.arms, E = kid.elbows; // arms[0] is the child's right
    if (kind === 'drums') { for (let i = 0; i < 2; i++) { const h = Math.max(0, Math.sin(b * Math.PI * 2 + i * Math.PI)); A[i].rotation.set(-0.75 - h * 0.9, 0, (i ? 1 : -1) * 0.25); E[i].rotation.set(-0.7 - h * 0.4, 0, 0); } }
    else if (kind === 'keys') { for (let i = 0; i < 2; i++) { const h = Math.max(0, Math.sin(b * Math.PI * 2 + i * Math.PI)); A[i].rotation.set(-0.72 - h * 0.18, 0, (i ? 1 : -1) * (0.1 + 0.25 * Math.sin(b * 1.2 + i))); E[i].rotation.set(-0.75, 0, 0); } }
    else if (kind === 'trumpet') { const up = 0.25 * Math.sin(b * Math.PI / 4); for (let i = 0; i < 2; i++) { A[i].rotation.set(-1.25 - up, 0, (i ? -1 : 1) * 0.35); E[i].rotation.set(-0.85 + (i ? 0 : st * 0.08), 0, 0); } const q = this.playing!.tool; q.position.set(0, 1.78, 0.42); q.rotation.set(-0.1 - up, 0, 0); q.scale.setScalar(0.9); }
    else { A[0].rotation.set(-0.72 + st * 0.22, 0, 0.32); E[0].rotation.set(-0.95, 0, 0.5); A[1].rotation.set(-0.95, 0, 0.42); E[1].rotation.set(-0.7 + 0.2 * Math.sin(b * 1.57), 0, 0); const q = this.playing!.tool; q.position.set(-0.08, 1.16, 0.36); q.rotation.set(0, -0.1, 0.38); q.scale.setScalar(0.85); }
    kid.head.rotation.x += 0.16 * Math.abs(Math.sin(b * Math.PI));
  }
  private dance(on: boolean) { if (on === this.dancing) return; this.dancing = on; this.danceT = 0; const p = this.k.player; if (on) { p.act = this.act; say(pick(['Yeah! Dance party!', 'Woo! Show me your moves!', 'Everybody dance!']), monsterVoice(12, 0.9)); } else if (p.act === this.act) p.act = null; }
  private async pickSong() {
    const m = this.k.music, songs = m.songs; if (!songs.length) return;
    await this.k.ui.pickGrid('🎧 Pick a song', () => null, () => songs.map((f, i) => ({ icon: ['🎵', '💿', '🎶', '⭐', '🔥', '💜'][i % 6], name: songName(f), on: f === m.now })), (i) => { m.play(songs[i]); }, 6);
    say(pick(['Great song! Turn it up!', 'Ooh, I love this one!', 'Everybody jump!']), monsterVoice(77, 1.05));
  }
  private get have() { const L = this.k.learner(); if (!L) return { balloons: false, stick: false, confetti: 0 }; return (L.p.party ??= { balloons: false, stick: false, confetti: 0 }); }
  private async shop() {
    const L = this.k.learner(); if (!L) return;
    await this.k.ui.pickGrid('🎉 Party stall', () => L.p.coins, () => GOODS.map((g) => { const own = g.id !== 'confetti' && this.have[g.id as 'balloons' | 'stick']; return { icon: g.icon, name: g.name, note: own ? 'You have it ✔' : `🪙 ${g.price}${g.id === 'confetti' && this.have.confetti ? ` · have ${this.have.confetti}` : ''}`, on: !!own, poor: !own && L.p.coins < g.price }; }), (i) => {
      const g = GOODS[i], h = this.have;
      if (g.id !== 'confetti' && h[g.id]) { h[g.id] = false; L.save(); return g.id === 'balloons' ? 'Bye bye, balloons! They fly away.' : 'You put the sticks away.'; }
      if (L.p.coins < g.price) return `You need ${g.price - L.p.coins} more coins. Win games with monsters!`;
      L.addCoins(-g.price); this.k.onCoins();
      if (g.id === 'confetti') { h.confetti += 10; L.save(); return 'Confetti! Jump to throw it!'; }
      h[g.id] = true; L.save(); return g.id === 'balloons' ? 'Balloons! They come along with you.' : 'Light-up sticks, one for each hand!';
    }, 3);
  }
  /** the child jumped: throw confetti, if they have any */
  jumped() {
    if (this.dancing) this.dance(false);
    const L = this.k.learner(), h = this.have; if (!L || h.confetti <= 0) return; h.confetti--; L.save();
    const p = this.k.player.position.add(new THREE.Vector3(0, 2.1, 0)); this.k.sp.burst(p, 70, NEON, 6, 0.12, -4); if (!h.confetti) this.k.ui.toast('That was the last of your confetti!', 2.2);
  }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    const me = this.k.player.mesh.position;
    if (this.playing) { this.uBack.p.copy(me).setY(me.y + 2.7); return { u: this.uBack, d: -9 }; }
    if (Math.hypot(p.x - C.x, p.z - C.z) > 60) return null;
    if (this.dancing) { this.uStop.p.copy(me).setY(me.y + 2.7); return { u: this.uStop, d: -9 }; }
    let b: { u: Usable; d: number } | null = null; const see = (u: Usable, x: number, z: number) => { const d = Math.hypot(x - p.x, z - p.z); if (d < u.reach && (!b || d < b.d)) b = { u, d }; };
    see(this.uDj, DJ.x + 2.9, DJ.z); see(this.uShop, SHOP.x - 2.2, SHOP.z); if (p.y > GY + 0.6) for (const m of this.band) see(m.u, m.p.x, m.p.z);
    if (!b && Math.max(Math.abs(p.x - DANCE.x), Math.abs(p.z - DANCE.z)) < F2) { this.uDance.p.copy(me).setY(me.y + 2.7); return { u: this.uDance, d: 3 }; }
    return b;
  }

  // ---------- each frame ----------
  /** `at`: the child or what they ride. `free`: on foot with nothing else going on. `night` 0..1. */
  update(dt: number, at: THREE.Vector3, free: boolean, moving: boolean, inRoom: boolean, night: number) {
    this.t += dt; const p = this.k.player, d = inRoom ? 1e5 : Math.hypot(at.x - C.x, at.z - C.z);
    this.k.music.party = Math.max(0, Math.min(1, 1 - (d - 30) / 110));
    // things from the stall come along everywhere on foot
    if (this.goods.parent !== p.mesh) p.mesh.add(this.goods); const h = this.have, foot = free || this.dancing;
    this.balloons.visible = h.balloons && (foot || inRoom); this.balloons.rotation.set(Math.sin(this.t * 1.7) * 0.06 + Math.min(0.5, Math.hypot(p.vel.x, p.vel.z) * 0.05) * -1, 0, Math.sin(this.t * 1.3) * 0.08);
    this.sticks.forEach((s, i) => { const hand = p.kid.elbows[i]; if (s.parent !== hand) hand.add(s); s.visible = h.stick && (foot || inRoom) && !this.playing && !p.holding; }); if (h.stick) this.stickM.color.setHSL((this.t * 0.12) % 1, 1, 0.6);
    const show = d < 620; this.group.visible = d < 1500; this.works.update(dt, show); const vis = d < 420;
    this.beams.visible = vis; for (const c of this.crowd) c.visible = d < 210; for (const m of [this.dj, this.seller, ...this.dancers.map((x) => x.m), ...this.band.map((x) => x.m)]) m.g.visible = d < 130;
    if (this.playing && (inRoom || d > 90)) this.giveBack(); if (this.dancing && (d > 60 || moving)) this.dance(false);
    if (!show) return;
    this.uS.value = this.sad ? 1 : 0; const joy = this.sad ? 'sad' : 'laugh', b = this.uB.value = this.sad ? 0 : this.k.music.beat(this.t), pulse = this.uP.value = this.sad ? 0.1 : Math.exp(-(b % 1) * 3.2), n = Math.floor(b), tick = n !== this.beatN; this.beatN = n;
    // fireworks, more of them at night
    this.workT -= dt; if (this.workT <= 0 && !this.sad) { this.workT = (night > 0.4 ? 1.6 : 3.2) * (0.6 + Math.random()); const a = Math.random() * 6.28; this.works.launch(new THREE.Vector3(C.x + Math.cos(a) * 45, GY, C.z - 45 + Math.sin(a) * 28), 40 + Math.random() * 26); }
    if (!vis) return;
    if (tick && d < 260) { for (let i = 0; i < FLOOR * FLOOR; i++) { const x = i % FLOOR, z = Math.floor(i / FLOOR), mode = (n >> 4) % 4, r = Math.hypot(x - 5.5, z - 5.5) | 0; const on = mode === 0 ? (x + z + n) % 2 === 0 : mode === 1 ? (r + 100 - n % 100) % 3 === 0 : mode === 2 ? (x + n) % 4 < 2 : ((x * 7 + z * 13 + n * 5) % 5) < 2; this.tiles.setColorAt(i, this.c.set(NEON[(mode === 1 ? r + n : mode === 2 ? z + n : x * 3 + z * 5 + n) % 6]).multiplyScalar(on ? 1.15 : 0.22)); } this.tiles.instanceColor!.needsUpdate = true; }
    this.speakerAt.forEach(([x, y, z, r, ry], i) => this.speakers.setMatrixAt(i, this.m4.compose(this.v.set(x, y, z), this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), this.s.set(r * (1 + pulse * 0.1), r * (1 + pulse * 0.1), r * (1 + pulse))))); this.speakers.instanceMatrix.needsUpdate = true;
    this.ball.rotation.y = this.t * 0.6; (this.bulbs[0].material as THREE.MeshBasicMaterial).color.setScalar(0.95 + pulse * 0.6);
    (this.beams.material as THREE.MeshBasicMaterial).opacity = 0.05 + night * 0.5; const e = new THREE.Euler(); this.beamAt.forEach((q, i) => { const s = b * 0.39 + i * 0.9; this.beams.setMatrixAt(i, this.m4.compose(q, this.q.setFromEuler(e.set(i < 6 ? -0.75 + Math.sin(s) * 0.45 : Math.sin(s) * 0.7, 0, Math.sin(s * 1.3 + i) * 0.7)), this.s.setScalar(1))); }); this.beams.instanceMatrix.needsUpdate = true;
    for (const c of this.cactus) { c.g.rotation.z = Math.sin(b * Math.PI / 2 + c.ph) * 0.14; c.g.rotation.y = Math.sin(b * 0.4 + c.ph) * 0.5; c.g.position.y = GY + Math.abs(Math.sin(b * Math.PI)) * 0.12; }
    if (d > 130) return;
    // the DJ, the seller, the dancers and the band
    const hop = Math.abs(Math.sin(b * Math.PI)), look = (g: THREE.Object3D, r = 14): [number, number, number] | undefined => Math.hypot(g.position.x - at.x, g.position.z - at.z) < r ? [at.x, at.y + 1.3, at.z] : undefined;
    poseMonster(this.dj, this.t, { emo: joy, waveL: (n >> 2) % 4 === 3 ? 1 : 0, hop: hop * 0.12, tilt: Math.sin(b * Math.PI / 2) * 0.1, lookAt: look(this.dj.g) }); if ((n >> 2) % 4 !== 3) this.dj.arms[0].rotation.x = -1.1 + Math.sin(b * Math.PI) * 0.15; this.dj.arms[1].rotation.x = -1.1 - Math.sin(b * Math.PI * 2) * 0.15;
    poseMonster(this.seller, this.t, { emo: 'happy', waveR: look(this.seller.g) ? 0.6 : 0, hop: hop * 0.08, lookAt: look(this.seller.g) });
    for (const q of this.dancers) {
      const mv = this.dancing ? this.move(b) : ((n >> 3) + q.k) % 4, near = Math.hypot(q.p.x - at.x, q.p.z - at.z); let x = q.p.x, z = q.p.z; if (near < 1.5) { x += (q.p.x - at.x) * 0.5; z += (q.p.z - at.z) * 0.5; } q.m.g.position.x += (x - q.m.g.position.x) * Math.min(1, dt * 6); q.m.g.position.z += (z - q.m.g.position.z) * Math.min(1, dt * 6);
      q.m.g.rotation.y = this.dancing ? Math.atan2(at.x - q.p.x, at.z - q.p.z) + (mv === 1 ? b * Math.PI : 0) : mv === 1 ? b * Math.PI + q.ph : q.ph + Math.sin(b * 0.4 + q.ph);
      poseMonster(q.m, this.t, { emo: joy, hop: hop * (mv === 2 ? 0.7 : 0.18), cheer: !this.sad && (mv === 2 || mv === 3) ? 1 : 0, waveL: mv === 0 && !this.sad ? (n % 2 ? 1 : 0) : 0, waveR: mv === 0 && !this.sad ? (n % 2 ? 0 : 1) : 0, tilt: Math.sin(b * Math.PI / 2 * (mv === 3 ? 2 : 1)) * 0.22, twist: mv === 0 ? Math.sin(b * Math.PI) * 0.4 : 0 });
    }
    for (const m of this.band) {
      const away = this.playing === m; m.out += ((away ? 1 : 0) - m.out) * Math.min(1, dt * 4); m.g.position.lerpVectors(m.p, m.aside, m.out);
      poseMonster(m.m, this.t + m.p.x, { emo: joy, hop: hop * (away ? 0.35 : 0.1), cheer: away ? 1 : 0, tilt: Math.sin(b * Math.PI / 2 + m.p.x) * 0.12, lookAt: look(m.g, 9) }); if (away) continue;
      const A = m.m.arms, s2 = Math.sin(b * Math.PI * 2); if (m.kind === 'guitar' || m.kind === 'bass') { A[0].rotation.set(-0.9 + s2 * 0.3, 0, -0.1); A[1].rotation.set(-1.0, 0, 0.7 + Math.sin(b * 1.57) * 0.15); } else if (m.kind === 'trumpet') { A[0].rotation.set(-1.35, 0, 0.1); A[1].rotation.set(-1.35, 0, -0.1); } else for (let i = 0; i < 2; i++) A[i].rotation.set(-1.0 - Math.max(0, Math.sin(b * Math.PI * 2 + i * Math.PI)) * (m.kind === 'drums' ? 0.8 : 0.25), 0, (i ? 1 : -1) * 0.25);
    }
    // notes float up from the band (and from the child)
    this.noteT -= dt; if (this.noteT <= 0 && d < 80 && !this.sad) { this.noteT = 0.35; const m = pick(this.band), src = this.playing ? p.mesh.position.clone().add(new THREE.Vector3(0, 1.9, 0)) : m.g.position.clone().add(new THREE.Vector3(0, 2.2, 0.6)); this.k.sp.burst(src, this.playing ? 4 : 2, NEON, 1.2, 0.13, 1.5); }
    if (this.playing) { const c = p.carry; if (c && moving) this.giveBack(); this.cheerT -= dt; if (this.cheerT <= 0) { this.cheerT = 9; this.k.sp.rain(p.mesh.position.clone(), 60, 4); say(pick(['Woo hoo! Go go go!', 'You rock!', 'More! More!', 'Best band ever!']), monsterVoice((Math.random() * 40) | 0, 0.8)); } }
    // every now and then the whole floor gets a rain of confetti
    if (tick && n % 64 === 0 && n > 0) this.k.sp.rain(DANCE.clone(), 150, 9);
    if (this.dancing) {
      this.danceT += dt; const mv = this.move(b), a = this.act; p.act = a; a.hop = hop * (mv === 2 ? 0.75 : 0.16); a.cheer = mv === 2 || mv === 3 ? 1 : mv === 0 && n % 2 ? 0.7 : 0; a.spin = mv === 1 ? b * Math.PI : Math.sin(b * Math.PI / 2) * (mv === 3 ? 0.7 : 0.35);
      if (tick && n % 8 === 0) this.k.sp.burst(p.mesh.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 36, NEON, 4.5, 0.12, -2);
    }
    this.hiT -= dt; if (free && d < 45 && this.hiT <= 0 && !this.sad) { this.hiT = 45; say(pick(['Welcome to the party desert!', 'Yay! You came! Let\'s dance!', 'The party never stops here!']), monsterVoice(12, 0.9)); }
  }
  private move(b: number) { return Math.floor(b / 8) % 4; }
}
const F2 = FLOOR * TILE / 2;
