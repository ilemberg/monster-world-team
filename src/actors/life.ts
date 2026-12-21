// What the town's monsters do with their day: the props they carry (a broom, a newspaper,
// a phone, shopping bags, an ice cream, a balloon, a skateboard, a dog on a lead, a guitar,
// juggling balls, an easel, a ball to throw) and how each activity moves them.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
import type { Walker } from './crowd';

const M = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function box(w: number, h: number, d: number, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
function cyl(r0: number, r1: number, h: number, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 12), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
function ball(r: number, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }

function paperTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d')!;
  x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#222'; x.font = '700 16px serif'; x.fillText('MONSTER NEWS', 6, 18);
  x.fillStyle = '#999'; for (let i = 0; i < 7; i++) x.fillRect(6 + (i % 2) * 62, 28 + Math.floor(i / 2) * 16, 54, 4);
  x.fillStyle = '#7fb8ff'; x.fillRect(70, 26, 50, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let paperT: THREE.Texture | null = null;

/** Give a monster the things it needs for its activity (they hang off its own group, so they move and scale with it). */
export function dressFor(scene: THREE.Scene, w: Walker) {
  const m = w.m, g = new THREE.Group(), top = m.top as number, hand = top * 0.45;
  m.g.add(g); w.prop = g;
  const ud = g.userData;
  switch (w.act) {
    case 'broom': {
      const s = new THREE.Group(); s.position.set(0.55, hand, 0.25); g.add(s); ud.swing = s;
      cyl(0.03, 0.03, 1.5, M(0x9c6b3e), s, 0, -0.2, 0.25).rotation.x = 0.5;
      box(0.45, 0.2, 0.12, M(0xe8c15a), s, 0, -0.85, 0.62).rotation.x = 0.5;
      break;
    }
    case 'paper': {
      paperT ??= paperTex();
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), new THREE.MeshStandardMaterial({ map: paperT, side: THREE.DoubleSide, roughness: 0.9 }));
      pp.position.set(0, hand + 0.2, 0.55); pp.rotation.y = Math.PI; pp.visible = false; g.add(pp); ud.show = pp;
      break;
    }
    case 'phone': { const ph = box(0.1, 0.2, 0.03, M(0x23202c, { roughness: 0.3 }), g, 0.45, top * 0.7, 0.25); ph.visible = false; ud.show = ph; break; }
    case 'icecream': {
      const s = new THREE.Group(); s.position.set(0.5, hand + 0.1, 0.3); g.add(s); ud.lick = s;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 12), M(0xd99a4e)); cone.rotation.x = Math.PI; s.add(cone);
      ball(0.11, M(0xff9ecb, { roughness: 0.4 }), s, 0, 0.18, 0); ball(0.1, M(0xfff3c4, { roughness: 0.4 }), s, 0, 0.32, 0);
      break;
    }
    case 'bags': for (const sd of [-1, 1]) { const b = box(0.35, 0.4, 0.2, M(sd > 0 ? 0xff7a59 : 0x7fd8ff), g, sd * 0.62, hand - 0.25, 0); box(0.04, 0.25, 0.04, M(0x333333), b, 0, 0.3, 0); } break;
    case 'jog': { const hb = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), M(0xff3b6b)); hb.rotation.x = Math.PI / 2; hb.position.y = top * 0.82; hb.scale.set(1, 1, 0.6); g.add(hb); break; }
    case 'skate': {
      const bd = new THREE.Group(); g.add(bd); ud.board = bd;
      box(0.45, 0.06, 1.2, M(0x7a5cff), bd, 0, 0.12, 0);
      for (const z of [-0.4, 0.4]) for (const x of [-0.17, 0.17]) cyl(0.07, 0.07, 0.06, M(0xffe14d), bd, x, 0.05, z).rotation.z = Math.PI / 2;
      m.inner && (m.inner.position.y += 0.18);
      break;
    }
    case 'balloon': {
      const s = new THREE.Group(); s.position.set(0.5, hand, 0.1); g.add(s); ud.bob = s;
      const str = cyl(0.01, 0.01, 1.6, M(0xffffff), s, 0, 0.8, 0); void str;
      const b = ball(0.35, new THREE.MeshPhysicalMaterial({ color: [0xff4d6d, 0x3d8bff, 0xffd23f][w.ph % 3 | 0], roughness: 0.2, clearcoat: 1 }), s, 0, 1.85, 0); b.scale.y = 1.2;
      break;
    }
    case 'dog': {
      // a little monster pup on a lead
      const pup = makeMonster({ color: [0xffc44d, 0xb388ff, 0x9be15d][(w.ph * 3) % 3 | 0], shape: 'round', eyes: 2, top: 'ears', tail: 'fluff', fur: true, size: 0.42 });
      pup.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
      scene.add(pup.g);
      w.dog = { m: pup, pos: w.pos.clone(), yaw: 0 };
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), M(0xff3b6b)); scene.add(lead); ud.lead = lead;
      break;
    }
    case 'guitar': {
      const gt = new THREE.Group(); gt.position.set(0.1, hand, 0.5); gt.rotation.z = -0.9; g.add(gt); ud.strum = gt;
      const body = ball(0.3, M(0xc2552b, { roughness: 0.4 }), gt); body.scale.set(1, 1.2, 0.35);
      box(0.08, 0.9, 0.05, M(0x5e3a1c), gt, 0, 0.7, 0);
      break;
    }
    case 'juggle': { ud.balls = [0xff4d6d, 0xffd23f, 0x3d8bff].map((c) => ball(0.12, M(c, { roughness: 0.3 }), g)); break; }
    case 'paint': {
      const e = new THREE.Group(); e.position.set(0, 0, 1.1); g.add(e);
      for (const sx of [-0.4, 0.4]) cyl(0.03, 0.03, 1.8, M(0x9c6b3e), e, sx, 0.85, 0).rotation.x = -0.15;
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 64, 64);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const cv = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })); cv.position.set(0, 1.3, 0.06); cv.rotation.set(-0.15, Math.PI, 0); e.add(cv);
      box(0.95, 0.95, 0.04, M(0x8a5a2b), e, 0, 1.3, 0.1).rotation.x = -0.15;
      ud.canvas = { x, tx, t: 0 };
      const brush = cyl(0.02, 0.02, 0.35, M(0xffe14d), g, 0.45, hand + 0.2, 0.55); brush.rotation.x = 1.2; ud.brush = brush;
      break;
    }
    case 'catch': { if (!w.buddy || (w.buddy.prop?.userData.ball)) break; ud.ball = ball(0.16, M(0xff7a3d, { roughness: 0.5 }), scene); ud.ballT = 0; ud.owner = true; break; }
    case 'chat': case 'window': break;
  }
}

/** The pose for what the monster is doing right now. */
export function actPose(w: Walker, t: number, busy: boolean, kidDist: number): { hop: number; squash: number; lean: number; tilt: number; cheer: number; waveR: number; talk: number; emo?: string; look?: [number, number, number] } {
  const o = { hop: 0, squash: 0, lean: 0, tilt: 0, cheer: 0, waveR: 0, talk: 0, emo: undefined as string | undefined, look: undefined as [number, number, number] | undefined };
  const ph = w.ph, b = w.buddy;
  switch (w.act) {
    case 'broom': if (busy) { o.lean = 0.3; o.emo = 'happy'; } break;
    case 'paper': if (busy) { o.lean = -0.1; o.emo = 'think'; o.waveR = 0.5; } break;
    case 'phone': if (busy) { o.waveR = 0.9; o.talk = Math.abs(Math.sin(t * 12)) * 0.7; o.emo = Math.sin(t * 0.7 + ph) > 0 ? 'laugh' : 'happy'; } break;
    case 'window': if (busy) { o.emo = 'wow'; o.lean = 0.15; } break;
    case 'icecream': o.waveR = busy ? 0.6 + 0.3 * Math.max(0, Math.sin(t * 3)) : 0.4; if (busy) o.emo = 'happy'; break;
    case 'bags': if (busy) { o.squash = 0.12; o.emo = 'sad'; } break;
    case 'jog': o.emo = 'brave'; o.lean = 0.12; break;
    case 'skate': o.lean = 0.15; o.tilt = Math.sin(t * 1.3 + ph) * 0.1; o.emo = 'laugh'; o.hop = Math.max(0, Math.sin(t * 0.9 + ph) - 0.96) * 18; break;
    case 'dog': if (busy) { o.emo = 'laugh'; o.cheer = 0.5; } break;
    case 'balloon': o.waveR = 0.5; if (busy) { o.cheer = 1; o.emo = 'laugh'; } break;
    case 'chat': {
      // take turns: one talks with big gestures, the other listens and laughs
      const mine = Math.floor((t + (w.ph > (b?.ph ?? 0) ? 0 : 3)) / 3) % 2 === 0;
      if (mine) { o.talk = Math.abs(Math.sin(t * 11 + ph)) * 0.8; o.waveR = 0.5 + 0.4 * Math.sin(t * 4 + ph); o.emo = 'happy'; }
      else { o.emo = Math.sin(t * 0.5 + ph) > 0.3 ? 'laugh' : 'think'; o.hop = Math.abs(Math.sin(t * 8)) * (o.emo === 'laugh' ? 0.08 : 0); }
      if (b) o.look = [b.pos.x, b.pos.y + 1.2, b.pos.z];
      break;
    }
    case 'juggle': o.waveR = 0.5 + 0.5 * Math.abs(Math.sin(t * 6)); o.emo = 'happy'; o.hop = Math.abs(Math.sin(t * 3)) * 0.05; break;
    case 'guitar': o.hop = Math.abs(Math.sin(t * 6)) * 0.12; o.tilt = Math.sin(t * 3) * 0.12; o.emo = 'laugh'; o.talk = Math.abs(Math.sin(t * 6)) * 0.5; break;
    case 'paint': o.waveR = 0.6 + 0.3 * Math.sin(t * 5); o.emo = 'think'; o.lean = 0.05; break;
    case 'catch': o.cheer = 0; o.emo = 'happy'; if (b) o.look = [b.pos.x, b.pos.y + 1.2, b.pos.z]; break;
  }
  // a friendly wave when the child comes close
  if (kidDist < 5 && !busy && (w.act === 'chat' || w.act === 'paint' || w.act === 'guitar' || w.act === 'juggle') && Math.sin(t * 0.8 + ph) > 0.7) { o.waveR = 1; o.emo = 'happy'; }
  return o;
}

const tmp = new THREE.Vector3();
/** Move the props each frame. */
export function animateProp(w: Walker, t: number, busy: boolean, dt: number) {
  const g = w.prop; if (!g) return;
  const ud = g.userData, top = w.m.top as number;
  if (ud.swing) ud.swing.rotation.y = busy ? Math.sin(t * 6) * 0.6 : 0.2;
  if (ud.show) ud.show.visible = busy;
  if (ud.lick) ud.lick.position.y = top * 0.45 + 0.1 + (busy ? Math.max(0, Math.sin(t * 3)) * 0.35 : 0);
  if (ud.bob) { ud.bob.rotation.z = Math.sin(t * 1.4 + w.ph) * 0.12; ud.bob.rotation.x = Math.sin(t * 1.1) * 0.08; }
  if (ud.board) { ud.board.rotation.y = 0; ud.board.position.y = 0; }
  if (ud.strum) ud.strum.rotation.z = -0.9 + Math.sin(t * 12) * 0.05;
  if (ud.balls) (ud.balls as THREE.Mesh[]).forEach((b, i) => { const a = t * 4 + (i * Math.PI * 2) / 3; b.position.set(Math.cos(a) * 0.45, top * 0.95 + Math.abs(Math.sin(a)) * 0.9, 0.45); });
  if (ud.canvas) {
    const c = ud.canvas; c.t -= dt;
    if (c.t <= 0) { c.t = 0.4; const x = c.x as CanvasRenderingContext2D; x.fillStyle = `hsl(${(t * 40) % 360} 80% 60%)`; x.beginPath(); x.arc(8 + Math.random() * 48, 8 + Math.random() * 48, 3 + Math.random() * 6, 0, 7); x.fill(); c.tx.needsUpdate = true; if (Math.random() < 0.02) { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 64, 64); } }
    if (ud.brush) ud.brush.position.x = 0.45 + Math.sin(t * 5) * 0.12;
  }
  if (ud.ball && w.buddy) {
    // a slow lob back and forth between the two
    ud.ballT += dt; const T = 1.8, k = (ud.ballT % (T * 2)) / T, fromMe = k < 1, u = fromMe ? k : k - 1;
    const a = fromMe ? w : w.buddy, b = fromMe ? w.buddy : w;
    const ah = (a.m.top as number) * a.m.size * 0.7, bh = (b.m.top as number) * b.m.size * 0.7;
    (ud.ball as THREE.Mesh).position.set(a.pos.x + (b.pos.x - a.pos.x) * u, a.pos.y + ah + (bh - ah) * u + Math.sin(u * Math.PI) * 2.2, a.pos.z + (b.pos.z - a.pos.z) * u);
  }
  if (w.dog) {
    // the pup trots along behind (and does a spin when its owner stops)
    const d = w.dog, back = tmp.set(w.pos.x - Math.sin(w.yaw) * 1.5 + Math.cos(w.yaw) * 0.5, w.pos.y, w.pos.z - Math.cos(w.yaw) * 1.5 - Math.sin(w.yaw) * 0.5);
    const dd = back.distanceTo(d.pos);
    if (dd > 6) d.pos.copy(back); else d.pos.lerp(back, Math.min(1, dt * 4));
    const moving = dd > 0.15;
    d.yaw = busy ? d.yaw + dt * 5 : moving ? Math.atan2(back.x - d.pos.x, back.z - d.pos.z) || w.yaw : w.yaw;
    d.m.g.position.copy(d.pos); d.m.g.rotation.y = d.yaw;
    poseMonster(d.m, t + w.ph, { emo: 'laugh', hop: Math.abs(Math.sin(t * 10)) * (moving || busy ? 0.25 : 0.05), step: t * 10 });
    const lead = ud.lead as THREE.Mesh, hand = new THREE.Vector3(w.pos.x + Math.cos(w.yaw) * 0.5 * w.m.size, w.pos.y + top * w.m.size * 0.45, w.pos.z - Math.sin(w.yaw) * 0.5 * w.m.size), neck = d.pos.clone().add(new THREE.Vector3(0, 0.45, 0));
    lead.position.copy(hand).lerp(neck, 0.5); lead.scale.y = hand.distanceTo(neck); lead.lookAt(neck); lead.rotateX(Math.PI / 2);
  }
}
