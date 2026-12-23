// Boo, the helper ghost. Floats by the child and now and then suggests something to do
// (the train, a shop, a game with a monster, a drive...), says it out loud and floats
// over to show the way, leaving a sparkly trail, and tells how to do it (which button).
// It only pops in to suggest something, then says bye and vanishes. It never does
// anything for the child.
import * as THREE from 'three';
import { say } from '../audio/voice';
import type { Sparkles } from '../fx/sparkles';
import { medal } from '../world/missions/spooks';
import { decoMat } from '../world/year/deco';

export interface Idea { text: string; how: string; at: (() => THREE.Vector3) | null; /** the mission: Boo says it again and again, until the child is on the way */ again?: boolean }
const VOICE = { pitch: 1.6, rate: 1.0, who: 'boo' };

function bubble() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, sizeAttenuation: false }));
  s.scale.set(0.42, 0.1575, 1); s.renderOrder = 20; s.visible = false;
  const draw = (text: string, foot = '') => {
    const x = c.getContext('2d')!; x.clearRect(0, 0, 1024, 384);
    x.font = '600 52px Fredoka, system-ui'; const words = text.split(' '); const lines: string[] = []; let cur = '';
    for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (x.measureText(tst).width > 900) { lines.push(cur); cur = w; } else cur = tst; }
    lines.push(cur);
    const h = 40 + lines.length * 62 + (foot ? 30 : 0);
    x.fillStyle = '#fffbef'; x.strokeStyle = '#b9a6ff'; x.lineWidth = 8;
    x.beginPath(); x.roundRect(20, 192 - h / 2, 984, h, 44); x.fill(); x.stroke();
    x.fillStyle = '#23305a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, 512, 192 - (lines.length - 1) * 31 + i * 62 - (foot ? 14 : 0)));
    if (foot) { x.fillStyle = '#7a6bc4'; x.font = '600 34px Fredoka, system-ui'; x.fillText(foot, 512, 192 + h / 2 - 22); }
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
  private wait = 8;             // seconds until the next idea
  private idea: Idea | null = null;
  private ideaT = 0;
  private last = '';
  /** how far the place was when he last said it, and how often he did */ private far = 1e9; private times = 0;
  private sayT = 0;
  /** 0 = gone, 1 = here */
  private vis = 0;
  private leaving = 0;
  /** set by the game while the child is indoors */
  hidden = false;
  /** a story is about Boo himself: the helper does not come */ away = false;
  /** Boo can be turned off (B); the next time the game is opened he is back */
  on = true;
  toggle() { this.on = !this.on; if (!this.on) this.dismiss(); else this.wait = 4; return this.on; }
  /** another child, or something new to tell: he comes soon */ soon(secs = 8) { this.wait = Math.min(this.wait, secs); this.last = ''; }
  /** words for the hands: the keys, or the buttons of the pad in use */ words: (s: string, aloud: boolean) => string = (s) => s;
  /** a line at the bottom, for when he can not float beside the child */ line: (s: string) => void = () => {};

  constructor(scene: THREE.Scene, private sp: Sparkles | null) {
    this.body = new THREE.Group(); this.g.add(this.body);
    const m = new THREE.MeshPhysicalMaterial({ color: 0xb4aecb /* not white: in the sun his face was lost in the glare */, roughness: 0.35, transparent: true, opacity: 0.88, emissive: 0xb9a6ff, emissiveIntensity: 0.35, sheen: 0.3 });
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
    this.g.add(this.bub.s); this.bub.s.position.y = 1.6;
    scene.add(this.g);
    // the way to go: a glowing arrow on the ground by the child, and one bobbing over the place
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.9); sh.lineTo(0.6, 0.15); sh.lineTo(0.22, 0.15); sh.lineTo(0.22, -0.7); sh.lineTo(-0.22, -0.7); sh.lineTo(-0.22, 0.15); sh.lineTo(-0.6, 0.15); sh.closePath();
    const am = new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const ag = new THREE.ShapeGeometry(sh); ag.scale(1.5, 1.5, 1);
    this.arrow = new THREE.Mesh(ag, am); this.arrow.renderOrder = 15; this.arrow.visible = false;
    const ring = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xb9a6ff, side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0.9, toneMapped: false }));
    ring.scale.setScalar(1.25); ring.position.z = -0.01; this.arrow.add(ring);
    this.marker = new THREE.Mesh(ag, am.clone()); this.marker.scale.setScalar(1.6); this.marker.renderOrder = 15; this.marker.visible = false;
    scene.add(this.arrow, this.marker);
  }
  private arrow: THREE.Mesh;
  private marker: THREE.Mesh;
  /** Is Boo here, suggesting something? */
  get active() { return !!this.idea; }
  /** The child said no thanks (Esc): bye right away. */
  dismiss() { if (this.idea) this.done('Okay! Bye!'); }
  /** since mission 10 he wears his medal: first class helper ghost */ private badge: THREE.Mesh | null = null;
  honour(on: boolean) { if (on && !this.badge) { this.badge = new THREE.Mesh(medal().geo(), decoMat()); this.badge.scale.setScalar(0.34); this.badge.position.set(0.17, 0.0, 0.5); this.badge.rotation.x = -0.1; this.body.add(this.badge); } if (this.badge) this.badge.visible = on; }
  moveTo(parent: THREE.Object3D) { parent.add(this.g, this.arrow, this.marker); }

  /** Talk now (and float over if the idea has a place). */
  suggest(idea: Idea) {
    this.idea = idea; this.ideaT = 0; this.last = idea.text; const t = `${idea.text} ${idea.how}`.trim();
    this.bub.draw(this.words(t, false), this.words('Esc: no thanks', false)); this.bub.s.visible = true;
    say(this.words(t, true), VOICE);
    this.sayT = 9; this.leaving = 0;
    this.poof();
  }
  private poof() { if (this.vis > 0.05 || this.idea) this.sp?.burst(this.pos.clone(), 14, [0xb9a6ff, 0xffffff, 0xffe14d], 1.2, 0.09, 0.4); }

  /**
   * Each frame. `free` = the child is out walking about (no game, no screen, not riding),
   * `ideas` lists what could be suggested right now. `riding` = the child drives or rides something:
   * then he only calls about the mission, nothing floats in front of the car.
   */
  update(dt: number, kid: THREE.Vector3, kidFacing: number, free: boolean, ideas: () => Idea[], riding = false) {
    this.t += dt;
    // where to float: by the child's shoulder, or over the thing it is showing
    const home = new THREE.Vector3(kid.x + Math.cos(kidFacing) * 1.1 - Math.sin(kidFacing) * 0.4, kid.y + 2.1, kid.z - Math.sin(kidFacing) * 1.1 - Math.cos(kidFacing) * 0.4);
    let want = home;
    this.arrow.visible = this.marker.visible = false;
    if (this.idea) {
      this.ideaT += dt;
      const at = this.idea.at?.();
      // first tell the child, right by them, then lead the way
      if (at && this.ideaT > 4.5) {
        const d = Math.hypot(at.x - kid.x, at.z - kid.z);
        // lead the way: stay a few metres ahead of the child toward the place
        const k = Math.min(1, 6 / Math.max(6, d));
        want = new THREE.Vector3(kid.x + (at.x - kid.x) * (1 - k * 0.5), Math.max(kid.y, at.y) + 2.3, kid.z + (at.z - kid.z) * (1 - k * 0.5));
        if (d < 6) want = new THREE.Vector3(at.x, at.y + 2.6, at.z);
        // arrows: flat on the ground ahead of the child pointing there, and one over the place
        if (!this.hidden && d > 3.2) {
          const a = Math.atan2(at.x - kid.x, at.z - kid.z), pulse = 1 + Math.sin(this.t * 6) * 0.08;
          this.arrow.visible = true;
          this.arrow.position.set(kid.x + Math.sin(a) * 1.7, kid.y + 0.12, kid.z + Math.cos(a) * 1.7);
          this.arrow.rotation.set(-Math.PI / 2, 0, 0); this.arrow.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), a + Math.PI);
          this.arrow.scale.setScalar(pulse);
          if (d < 60) {
            this.marker.visible = true;
            this.marker.position.set(at.x, at.y + 4.2 + Math.sin(this.t * 3) * 0.35, at.z);
            this.marker.rotation.set(0, this.t * 2, Math.PI);
          }
        }
        if (d < 3.2 && this.ideaT > 4) this.done('Have fun! Bye!');
        if (Math.random() < dt * 14) this.sp?.burst(this.pos.clone().add(new THREE.Vector3(0, -0.3, 0)), 1, [0xb9a6ff, 0xffffff, 0xffe14d], 0.3, 0.06, -0.4);
      }
      if (!at && this.ideaT > 9) this.done('');
      if (this.ideaT > 28) this.done('Bye bye!');
      if (!free) this.done('');
    } else if (free && this.on && !this.away) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.pos.copy(home);
        const list = ideas().filter((i) => i.again || i.text !== this.last), i = list[(Math.random() * list.length) | 0];
        this.wait = this.later(i);
        if (i && !this.going(i, kid)) this.suggest(i);
      }
    } else if (riding && this.on && !this.away && (this.wait -= dt) <= 0) {
      const i = ideas().find((q) => q.again); this.wait = this.later(i);
      if (i && !this.going(i, kid)) { this.last = i.text; this.line(i.text); say(this.words(i.text, true), VOICE); }
    }
    if (this.sayT > 0) { this.sayT -= dt; if (this.sayT <= 0 && !this.idea) this.bub.s.visible = false; }
    // only here while suggesting: pop in, then wave bye and fade away
    if (this.leaving > 0) { this.leaving -= dt; if (this.leaving <= 0) { this.poof(); this.bub.s.visible = false; } }
    const here = !this.hidden && (!!this.idea || this.leaving > 0);
    this.vis = Math.max(0, Math.min(1, this.vis + (here ? dt * 3 : -dt * 2.5)));
    this.g.visible = this.vis > 0.01;
    this.body.scale.setScalar(0.2 + this.vis * 0.8);
    // float there, bobbing, never too fast
    const d = want.clone().sub(this.pos), dist = d.length();
    if (dist > 40) this.pos.copy(want);
    else this.pos.addScaledVector(d, Math.min(1, dt * (this.idea ? 1.6 : 3)));
    this.g.position.copy(this.pos); this.g.position.y += Math.sin(this.t * 2.2) * 0.12;
    this.body.rotation.y = Math.atan2(kid.x - this.pos.x, kid.z - this.pos.z);
    this.body.rotation.z = Math.sin(this.t * 1.7) * 0.1;
  }
  /** the same thing again comes later every time */
  private later(i?: Idea) { this.times = i && i.text === this.last ? Math.min(3, this.times + 1) : 1; return (60 + Math.random() * 40) * this.times; }
  /** he said it before, and the child is there or on the way: no need to say it again */
  private going(i: Idea, kid: THREE.Vector3) {
    const at = i.at?.(), d = at ? Math.hypot(at.x - kid.x, at.z - kid.z) : 1e9, was = this.far; this.far = d;
    return i.text === this.last && !!at && (d < 25 || d < was - 25);
  }
  private done(bye: string) {
    this.idea = null;
    if (bye) { this.bub.draw(bye); this.bub.s.visible = true; say(bye, VOICE); this.leaving = 1.8; }
    else { this.leaving = 0.01; }
    this.sayT = 0;
  }
}
