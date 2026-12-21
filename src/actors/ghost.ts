// Boo, the helper ghost. Floats by the child and now and then suggests something to do
// (the train, a shop, a game with a monster, a drive...), says it out loud and floats
// over to show the way, leaving a sparkly trail. It never does anything for the child:
// ignore it and it drifts back after a while.
import * as THREE from 'three';
import { say } from '../audio/voice';
import type { Sparkles } from '../fx/sparkles';

export interface Idea { text: string; at: (() => THREE.Vector3) | null }
const VOICE = { pitch: 1.6, rate: 1.0 };

function bubble() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  s.scale.set(4.4, 1.1, 1); s.renderOrder = 20; s.visible = false;
  const draw = (text: string) => {
    const x = c.getContext('2d')!; x.clearRect(0, 0, 1024, 256);
    x.font = '600 52px Fredoka, system-ui'; const words = text.split(' '); const lines: string[] = []; let cur = '';
    for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (x.measureText(tst).width > 900) { lines.push(cur); cur = w; } else cur = tst; }
    lines.push(cur);
    const h = 40 + lines.length * 62;
    x.fillStyle = '#fffbef'; x.strokeStyle = '#b9a6ff'; x.lineWidth = 8;
    x.beginPath(); x.roundRect(20, 128 - h / 2, 984, h, 44); x.fill(); x.stroke();
    x.fillStyle = '#23305a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, 512, 128 - (lines.length - 1) * 31 + i * 62));
    t.needsUpdate = true;
  };
  return { s, draw };
}

export class Ghost {
  readonly g = new THREE.Group();
  private body: THREE.Group;
  private bub = bubble();
  private pos = new THREE.Vector3();
  private t = 0;
  private wait = 25;            // seconds until the next idea
  private idea: Idea | null = null;
  private ideaT = 0;
  private last = '';
  private sayT = 0;

  constructor(scene: THREE.Scene, private sp: Sparkles | null) {
    this.body = new THREE.Group(); this.g.add(this.body);
    const m = new THREE.MeshPhysicalMaterial({ color: 0xf4f0ff, roughness: 0.35, transparent: true, opacity: 0.85, emissive: 0xb9a6ff, emissiveIntensity: 0.35, sheen: 1 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), m); head.position.y = 0.25; this.body.add(head);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 24, 3, true), m); skirt.position.y = -0.02; this.body.add(skirt);
    // the wavy hem
    const hem = skirt.geometry.attributes.position;
    for (let i = 0; i < hem.count; i++) { const y = hem.getY(i); if (y < -0.2) { const a = Math.atan2(hem.getZ(i), hem.getX(i)); hem.setY(i, y - 0.08 * (1 + Math.sin(a * 6))); } }
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x23305a });
    for (const x of [-0.14, 0.14]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), eyeM); e.scale.set(1, 1.4, 0.6); e.position.set(x, 0.32, 0.38); this.body.add(e); }
    const blushM = new THREE.MeshBasicMaterial({ color: 0xff9ec4, transparent: true, opacity: 0.7 });
    for (const x of [-0.26, 0.26]) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), blushM); b.position.set(x, 0.2, 0.39); b.rotation.y = x * 0.9; this.body.add(b); }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI), eyeM); mouth.rotation.z = Math.PI; mouth.position.set(0, 0.17, 0.41); this.body.add(mouth);
    for (const sd of [-1, 1]) { const arm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m); arm.scale.set(1.4, 0.7, 0.7); arm.position.set(sd * 0.47, 0.05, 0.05); this.body.add(arm); }
    this.g.add(this.bub.s); this.bub.s.position.y = 1.35;
    scene.add(this.g);
  }
  moveTo(parent: THREE.Object3D) { parent.add(this.g); }

  /** Talk now (and float over if the idea has a place). */
  suggest(idea: Idea) {
    this.idea = idea; this.ideaT = 0; this.last = idea.text;
    this.bub.draw(idea.text); this.bub.s.visible = true;
    say(idea.text, VOICE);
    this.sayT = 6;
  }

  /**
   * Each frame. `free` = the child is out walking about (no game, no screen, not riding),
   * `ideas` lists what could be suggested right now.
   */
  update(dt: number, kid: THREE.Vector3, kidFacing: number, free: boolean, ideas: () => Idea[]) {
    this.t += dt;
    // where to float: by the child's shoulder, or over the thing it is showing
    const home = new THREE.Vector3(kid.x + Math.cos(kidFacing) * 1.1 - Math.sin(kidFacing) * 0.4, kid.y + 2.1, kid.z - Math.sin(kidFacing) * 1.1 - Math.cos(kidFacing) * 0.4);
    let want = home;
    if (this.idea) {
      this.ideaT += dt;
      const at = this.idea.at?.();
      if (at) {
        const d = Math.hypot(at.x - kid.x, at.z - kid.z);
        // lead the way: stay a few metres ahead of the child toward the place
        const k = Math.min(1, 6 / Math.max(6, d));
        want = new THREE.Vector3(kid.x + (at.x - kid.x) * (1 - k * 0.5), Math.max(kid.y, at.y) + 2.3, kid.z + (at.z - kid.z) * (1 - k * 0.5));
        if (d < 6) want = new THREE.Vector3(at.x, at.y + 2.6, at.z);
        if (d < 3.2) { this.done(); }
        if (Math.random() < dt * 14) this.sp?.burst(this.pos.clone().add(new THREE.Vector3(0, -0.3, 0)), 1, [0xb9a6ff, 0xffffff, 0xffe14d], 0.3, 0.06, -0.4);
      }
      if (this.ideaT > 28 || !free) this.done();
    } else if (free) {
      this.wait -= dt;
      if (this.wait <= 0) {
        const list = ideas().filter((i) => i.text !== this.last);
        if (list.length) this.suggest(list[(Math.random() * list.length) | 0]);
        this.wait = 60 + Math.random() * 40;
      }
    }
    if (this.sayT > 0) { this.sayT -= dt; if (this.sayT <= 0 && !this.idea) this.bub.s.visible = false; }
    // float there, bobbing, never too fast
    const d = want.clone().sub(this.pos), dist = d.length();
    if (dist > 40) this.pos.copy(want);
    else this.pos.addScaledVector(d, Math.min(1, dt * (this.idea ? 1.6 : 3)));
    this.g.position.copy(this.pos); this.g.position.y += Math.sin(this.t * 2.2) * 0.12;
    this.body.rotation.y = Math.atan2(kid.x - this.pos.x, kid.z - this.pos.z);
    this.body.rotation.z = Math.sin(this.t * 1.7) * 0.1;
  }
  private done() {
    this.idea = null;
    this.sayT = Math.min(this.sayT, 1.5);
  }
}
