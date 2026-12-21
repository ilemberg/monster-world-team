// The world map: a small round map in the corner that turns with the camera, and a big map
// (Tab or the pad's Select) to look around, zoom, and pick a place to go. The pictures are
// taken once at load by a camera looking straight down on the whole world.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { WU } from '../world/v2/water.js';

export interface Place { name: string; icon: string; p: THREE.Vector3; group: string }

type Pic = { c: HTMLCanvasElement; x0: number; z0: number; x1: number; z1: number };
const WORLD = { x0: -1400, x1: 1600, z0: -1000, z1: 1400 };
const CITY = { x0: -262, x1: 262, z0: -262, z1: 262 };
const MINI = 210; // css px across

export class WorldMap {
  dest: { name: string; icon: string; p: THREE.Vector3 } | null = null;
  open = false;
  /** called when the child gets there */
  onArrive: (name: string) => void = () => {};
  private pics: Pic[] = [];
  private mini: HTMLCanvasElement;
  private wrap: HTMLDivElement;
  /** hide the small map (during games and screens) */
  set hideMini(h: boolean) { this.wrap.style.display = h ? 'none' : 'block'; }
  private big: HTMLDivElement;
  private bigC: HTMLCanvasElement;
  private list: HTMLDivElement;
  private side!: HTMLDivElement;
  private hover: Place | null = null; // the only place that shows its name
  private items: { el: HTMLButtonElement; place: Place }[] = [];
  private sel = 0;
  private view = { x: 0, z: 0, s: 1 }; // big map: centre and px per metre
  private me = { x: 0, z: 0, f: 0, yaw: 0 };
  private drag: { x: number; y: number; moved: number } | null = null;
  private navT = 0;
  private beam: THREE.Group;
  private arrow: THREE.Mesh;
  private t = 0;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private places: Place[], private hideWhileBaking: THREE.Object3D[], private groundY: (x: number, z: number) => number) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    // ---------- the small map ----------
    const wrap = this.wrap = document.createElement('div');
    wrap.style.cssText = `position:fixed;right:16px;top:16px;width:${MINI}px;z-index:5;pointer-events:auto;cursor:pointer;font-family:Fredoka,system-ui,sans-serif;text-align:center`;
    this.mini = document.createElement('canvas');
    this.mini.width = this.mini.height = MINI * dpr;
    this.mini.style.cssText = `width:${MINI}px;height:${MINI}px;border-radius:50%;box-shadow:0 4px 14px rgba(0,0,0,.35);display:block`;
    wrap.append(this.mini);
    wrap.addEventListener('click', () => this.toggle());
    document.body.appendChild(wrap);
    // ---------- the big map ----------
    this.big = document.createElement('div');
    this.big.style.cssText = 'position:fixed;inset:0;z-index:20;display:none;background:#123;font-family:Fredoka,system-ui,sans-serif';
    this.bigC = document.createElement('canvas');
    this.bigC.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab';
    const side = document.createElement('div');
    side.style.cssText = 'position:absolute;left:16px;top:80px;bottom:16px;width:260px;overflow-y:auto;background:rgba(27,27,47,.86);border-radius:18px;padding:12px;color:#fff;box-sizing:border-box';
    side.style.display = 'none'; // the list of places only opens from the ☰ button
    this.list = document.createElement('div');
    side.appendChild(this.list);
    const close = document.createElement('button');
    close.textContent = '✖'; close.setAttribute('aria-label', 'Close the map');
    close.style.cssText = 'position:absolute;right:16px;top:16px;font:600 20px Fredoka,system-ui;padding:8px 18px;border-radius:14px;border:0;background:#ffc928;color:#1b1b2f;cursor:pointer';
    close.addEventListener('click', () => this.toggle(false));
    const clear = document.createElement('button');
    clear.textContent = '🚫'; clear.setAttribute('aria-label', 'No destination');
    clear.style.cssText = 'position:absolute;right:88px;top:16px;font:600 20px Fredoka,system-ui;padding:8px 18px;border-radius:14px;border:0;background:#fff;color:#1b1b2f;cursor:pointer';
    clear.addEventListener('click', () => { this.dest = null; this.renderList(); });
    const menu = document.createElement('button');
    menu.textContent = '☰'; menu.setAttribute('aria-label', 'List of places');
    menu.style.cssText = 'position:absolute;left:16px;top:16px;font:600 24px Fredoka,system-ui;padding:8px 18px;border-radius:14px;border:0;background:#fff;color:#1b1b2f;cursor:pointer';
    menu.addEventListener('click', () => { side.style.display = side.style.display === 'none' ? 'block' : 'none'; });
    this.side = side;
    this.big.append(this.bigC, side, menu, close, clear);
    document.body.appendChild(this.big);
    this.renderList();
    // drag to move, wheel to zoom, click to set a destination
    this.bigC.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, y: e.clientY, moved: 0 }; this.bigC.setPointerCapture(e.pointerId); this.bigC.style.cursor = 'grabbing'; });
    this.bigC.addEventListener('pointermove', (e) => {
      if (!this.drag) { this.hover = this.placeNear(e.clientX, e.clientY); return; }
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.drag.x = e.clientX; this.drag.y = e.clientY; this.view.x -= dx / this.view.s; this.view.z -= dy / this.view.s;
    });
    this.bigC.addEventListener('pointerup', (e) => {
      const d = this.drag; this.drag = null; this.bigC.style.cursor = 'grab';
      if (d && d.moved < 6) this.clickAt(e.clientX, e.clientY);
    });
    this.bigC.addEventListener('wheel', (e) => {
      e.preventDefault(); e.stopPropagation();
      const k = e.deltaY > 0 ? 1 / 1.25 : 1.25, w = this.toWorld(e.clientX, e.clientY);
      this.view.s = Math.max(0.18, Math.min(8, this.view.s * k));
      const after = this.toWorld(e.clientX, e.clientY); this.view.x += w.x - after.x; this.view.z += w.z - after.z;
    }, { passive: false });

    // ---------- the destination in the world: a tall glowing beam and an arrow at your feet ----------
    this.beam = new THREE.Group();
    const glow = (c: number, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 160, 20, 1, true), glow(0xffd23f, 0.35)); b1.position.y = 80; this.beam.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 160, 12, 1, true), glow(0xffffff, 0.5)); b2.position.y = 80; this.beam.add(b2);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), glow(0xffd23f, 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; ring.name = 'ring'; this.beam.add(ring);
    this.beam.visible = false; scene.add(this.beam);
    const sh = new THREE.Shape();
    sh.moveTo(0, 1.1); sh.lineTo(0.75, 0.2); sh.lineTo(0.28, 0.2); sh.lineTo(0.28, -0.9); sh.lineTo(-0.28, -0.9); sh.lineTo(-0.28, 0.2); sh.lineTo(-0.75, 0.2); sh.closePath();
    const ag = new THREE.ShapeGeometry(sh); ag.rotateX(-Math.PI / 2);
    this.arrow = new THREE.Mesh(ag, glow(0xffd23f, 0.85)); this.arrow.visible = false; this.arrow.renderOrder = 6; scene.add(this.arrow);
  }

  /** Take the pictures from straight above. */
  bake(dark = 0) {
    const r = this.renderer, scene = this.scene;
    const hidden = this.hideWhileBaking.filter((o) => o.visible); for (const o of hidden) o.visible = false;
    const fog = scene.fog; scene.fog = null; const fd = WU.fogDensity.value; WU.fogDensity.value = 0;
    const oldTarget = r.getRenderTarget(), oldShadow = r.shadowMap.autoUpdate;
    const shoot = (a: { x0: number; x1: number; z0: number; z1: number }, W: number): Pic => {
      const w = a.x1 - a.x0, h = a.z1 - a.z0, H = Math.round(W * h / w);
      const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 3000);
      cam.up.set(0, 0, -1); cam.position.set((a.x0 + a.x1) / 2, 1500, (a.z0 + a.z1) / 2); cam.lookAt((a.x0 + a.x1) / 2, 0, (a.z0 + a.z1) / 2); cam.updateMatrixWorld();
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
      r.setRenderTarget(rt); r.clear(); r.render(scene, cam);
      const px = new Uint16Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); rt.dispose();
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d')!, img = ctx.createImageData(W, H), d = img.data;
      // tone map (filmic) and to screen colours, flipping rows
      const ex = 1.05 + dark * 1.6, lut = new Uint8ClampedArray(4096);
      for (let i = 0; i < 4096; i++) { const x = (i / 4095) * 8 * ex, t = Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)), s = Math.min(1, t); lut[i] = 255 * (s <= 0.0031308 ? s * 12.92 : 1.055 * Math.pow(s, 1 / 2.4) - 0.055); }
      const half = THREE.DataUtils.fromHalfFloat;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const si = ((H - 1 - y) * W + x) * 4, di = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) d[di + k] = lut[Math.max(0, Math.min(4095, Math.round((half(px[si + k]) / 8) * 4095)))];
        d[di + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return { c, ...a };
    };
    try { this.pics = [shoot(WORLD, 1600), shoot(CITY, 1024)]; }
    finally {
      r.setRenderTarget(oldTarget); r.shadowMap.autoUpdate = oldShadow;
      scene.fog = fog; WU.fogDensity.value = fd; for (const o of hidden) o.visible = true;
    }
  }

  toggle(on = !this.open) {
    this.open = on;
    this.big.style.display = on ? 'block' : 'none';
    if (on) { this.hover = null; this.side.style.display = 'none'; this.view.x = this.me.x; this.view.z = this.me.z; this.view.s = Math.abs(this.me.x) < 300 && Math.abs(this.me.z) < 300 ? 1.6 : 0.5; this.sel = Math.max(0, this.items.findIndex((i) => this.dest && i.place.name === this.dest.name)); this.renderList(); }
  }

  go(place: { name: string; icon: string; p: THREE.Vector3 }) {
    this.dest = { name: place.name, icon: place.icon, p: place.p.clone() };
    this.dest.p.y = this.groundY(place.p.x, place.p.z);
    this.renderList();
  }

  private renderList() {
    this.list.innerHTML = ''; this.items = [];
    let group = '';
    for (const pl of this.places) {
      if (pl.group !== group) { group = pl.group; const h = document.createElement('div'); h.textContent = group; h.style.cssText = 'font-size:13px;text-transform:uppercase;letter-spacing:1px;opacity:.6;margin:12px 6px 4px'; this.list.appendChild(h); }
      const b = document.createElement('button');
      const on = this.dest?.name === pl.name;
      b.textContent = `${pl.icon}  ${pl.name}`;
      b.style.cssText = `display:block;width:100%;text-align:left;font:600 17px Fredoka,system-ui;padding:7px 10px;margin:2px 0;border-radius:12px;border:2px solid ${on ? '#ffc928' : 'transparent'};background:${on ? 'rgba(255,201,40,.25)' : 'rgba(255,255,255,.08)'};color:#fff;cursor:pointer`;
      b.addEventListener('click', () => { this.go(pl); this.toggle(false); });
      b.addEventListener('mouseenter', () => { this.view.x = pl.p.x; this.view.z = pl.p.z; });
      this.list.appendChild(b); this.items.push({ el: b, place: pl });
    }
    this.highlight();
  }
  private highlight() { this.items.forEach((it, i) => { it.el.style.outline = i === this.sel ? '3px solid #7fd3ff' : 'none'; }); }

  /** The pad drives the big map: stick up and down picks a place, the action button goes there. */
  nav(a: { moveY: number; action: boolean; lookX: number; lookY: number }, dt: number) {
    this.navT -= dt;
    if (Math.abs(a.moveY) > 0.5 && this.navT <= 0 && this.items.length) {
      this.sel = (this.sel + (a.moveY > 0 ? -1 : 1) + this.items.length) % this.items.length; this.navT = 0.22;
      const it = this.items[this.sel]; this.hover = it.place; this.highlight(); it.el.scrollIntoView({ block: 'nearest' }); this.view.x = it.place.p.x; this.view.z = it.place.p.z;
    }
    if (a.action && this.items[this.sel]) { this.go(this.items[this.sel].place); this.toggle(false); }
  }

  private toWorld(cx: number, cy: number) { return { x: this.view.x + (cx - innerWidth / 2) / this.view.s, z: this.view.z + (cy - innerHeight / 2) / this.view.s }; }
  private placeNear(cx: number, cy: number): Place | null {
    const w = this.toWorld(cx, cy);
    let best: Place | null = null, bd = 18;
    for (const pl of this.places) { if (pl.group === 'Shops' && this.view.s < 2) continue; const d = Math.hypot((pl.p.x - w.x) * this.view.s, (pl.p.z - w.z) * this.view.s); if (d < bd) { bd = d; best = pl; } }
    return best;
  }
  private clickAt(cx: number, cy: number) {
    // a place's icon close by wins; otherwise drop a pin right there
    const w = this.toWorld(cx, cy), best = this.placeNear(cx, cy);
    this.go(best ?? { name: 'My pin', icon: '📍', p: new THREE.Vector3(w.x, 0, w.z) });
  }

  private drawPics(ctx: CanvasRenderingContext2D, ox: number, oz: number, s: number) {
    for (const p of this.pics) ctx.drawImage(p.c, (p.x0 - ox) * s, (p.z0 - oz) * s, (p.x1 - p.x0) * s, (p.z1 - p.z0) * s);
  }
  private kidArrow(ctx: CanvasRenderingContext2D, size: number) {
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.72, size * 0.75); ctx.lineTo(0, size * 0.38); ctx.lineTo(-size * 0.72, size * 0.75); ctx.closePath();
    ctx.fillStyle = '#ff4fa3'; ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.28; ctx.stroke(); ctx.fill();
  }

  /**
   * Each frame. at: where the child is (or their car, boat, plane; the door of the building they're in),
   * facing: which way they face, yaw: the camera's turn (the small map turns so up is where the camera looks).
   */
  update(dt: number, at: THREE.Vector3, facing: number, yaw: number, showWorld: boolean, kidPos: THREE.Vector3) {
    this.t += dt;
    this.me = { x: at.x, z: at.z, f: facing, yaw };
    // arrived?
    const dst = this.dest;
    if (dst && Math.hypot(dst.p.x - at.x, dst.p.z - at.z) < (dst.name === 'My pin' ? 8 : 12)) { const n = dst.name; this.dest = null; this.renderList(); this.onArrive(n); }
    this.drawMini();
    if (this.open) this.drawBig();
    // the beam over the place and the arrow by the child's feet
    const d = this.dest;
    this.beam.visible = !!d && showWorld;
    this.arrow.visible = !!d && showWorld && Math.hypot(d.p.x - kidPos.x, d.p.z - kidPos.z) > 14;
    if (d) {
      this.beam.position.copy(d.p);
      const ring = this.beam.getObjectByName('ring')!; const k = 1 + (this.t * 0.8 % 1) * 0.6; ring.scale.set(k, k, k);
      const a = Math.atan2(d.p.x - kidPos.x, d.p.z - kidPos.z), bob = Math.sin(this.t * 4) * 0.25;
      this.arrow.position.set(kidPos.x + Math.sin(a) * (2.4 + bob), kidPos.y + 0.12, kidPos.z + Math.cos(a) * (2.4 + bob));
      this.arrow.rotation.y = a + Math.PI;
    }
  }

  private drawMini() {
    const c = this.mini, ctx = c.getContext('2d')!, W = c.width, R = W / 2, dpr = W / MINI;
    const inCity = Math.abs(this.me.x) < 240 && Math.abs(this.me.z) < 240;
    const s = (inCity ? 1.25 : 0.42) * dpr;
    ctx.save();
    ctx.clearRect(0, 0, W, W);
    ctx.beginPath(); ctx.arc(R, R, R - 2 * dpr, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#2b7fb8'; ctx.fillRect(0, 0, W, W);
    ctx.translate(R, R); ctx.rotate(this.me.yaw);
    this.drawPics(ctx, this.me.x, this.me.z, s);
    // places
    for (const pl of this.places) {
      const x = (pl.p.x - this.me.x) * s, y = (pl.p.z - this.me.z) * s;
      if (x * x + y * y > R * R * 0.8 || pl.group === 'Shops') continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-this.me.yaw); ctx.font = `${15 * dpr}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pl.icon, 0, 0); ctx.restore();
    }
    // the way to go
    const d = this.dest;
    if (d) {
      let x = (d.p.x - this.me.x) * s, y = (d.p.z - this.me.z) * s; const len = Math.hypot(x, y), max = R - 16 * dpr;
      if (len > max) { x *= max / len; y *= max / len; }
      ctx.setLineDash([7 * dpr, 6 * dpr]); ctx.lineDashOffset = -this.t * 20 * dpr; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4 * dpr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-this.me.yaw);
      ctx.beginPath(); ctx.arc(0, 0, 11 * dpr, 0, Math.PI * 2); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 3 * dpr; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = `${13 * dpr}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.icon, 0, 1 * dpr); ctx.restore();
    }
    // you
    ctx.rotate(Math.PI - this.me.f);
    this.kidArrow(ctx, 11 * dpr);
    ctx.restore();
    // ring, and a red dot for north
    ctx.beginPath(); ctx.arc(R, R, R - 3 * dpr, 0, Math.PI * 2); ctx.lineWidth = 5 * dpr; ctx.strokeStyle = '#fff'; ctx.stroke();
    const nx = R + Math.sin(this.me.yaw) * (R - 15 * dpr), ny = R - Math.cos(this.me.yaw) * (R - 15 * dpr);
    ctx.beginPath(); ctx.arc(nx, ny, 6 * dpr, 0, Math.PI * 2); ctx.fillStyle = '#e94b5a'; ctx.fill();
  }

  private drawBig() {
    const c = this.bigC, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const ctx = c.getContext('2d')!, s = this.view.s * dpr;
    ctx.fillStyle = '#2b7fb8'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2);
    ctx.imageSmoothingEnabled = true;
    this.drawPics(ctx, this.view.x, this.view.z, s);
    const P = (x: number, z: number) => [(x - this.view.x) * s, (z - this.view.z) * s];
    // the way to go
    const d = this.dest;
    if (d) {
      const [ax, ay] = P(this.me.x, this.me.z), [bx, by] = P(d.p.x, d.p.z);
      ctx.setLineDash([10 * dpr, 8 * dpr]); ctx.lineDashOffset = -this.t * 30 * dpr; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5 * dpr; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    }
    // icons only (shops when zoomed in); a name shows just for the place under the mouse or picked with the pad
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // big places first; a name that would sit on top of another is left out
    const taken: number[][] = [];
    const order = [...this.places].sort((a, b) => (a.group === 'Shops' ? 1 : 0) - (b.group === 'Shops' ? 1 : 0));
    for (const pl of order) {
      if (pl.group === 'Shops' && this.view.s < 2) continue;
      { const [x, y] = P(pl.p.x, pl.p.z), w = 28 * dpr, h = 26 * dpr;
        if (taken.some((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - y) < h)) continue;
        taken.push([x, y, w]); }
      const [x, y] = P(pl.p.x, pl.p.z); if (x < -W / 2 - 50 || x > W / 2 + 50 || y < -H / 2 - 50 || y > H / 2 + 50) continue;
      const big = pl.group !== 'Shops', fs = (big ? 17 : 13) * dpr;
      ctx.font = `${big ? 24 * dpr : 16 * dpr}px system-ui`; ctx.fillText(pl.icon, x, y);
      if (pl !== this.hover) continue;
      ctx.font = `600 ${fs}px Fredoka, system-ui`;
      const tw = ctx.measureText(pl.name).width;
      ctx.fillStyle = 'rgba(27,27,47,.75)'; ctx.beginPath(); ctx.roundRect(x - tw / 2 - 7 * dpr, y + 14 * dpr, tw + 14 * dpr, fs + 8 * dpr, 9 * dpr); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(pl.name, x, y + 14 * dpr + (fs + 8 * dpr) / 2 + 1); ctx.fillStyle = '#000';
    }
    if (d) { const [x, y] = P(d.p.x, d.p.z); ctx.font = `${34 * dpr}px system-ui`; ctx.fillText('🚩', x + 8 * dpr, y - 16 * dpr - Math.abs(Math.sin(this.t * 3)) * 6 * dpr); }
    // you, with a pulsing ring so you always find yourself
    const [mx, my] = P(this.me.x, this.me.z);
    ctx.beginPath(); ctx.arc(mx, my, (18 + (this.t * 1.2 % 1) * 16) * dpr, 0, Math.PI * 2); ctx.strokeStyle = `rgba(255,79,163,${0.9 - (this.t * 1.2 % 1) * 0.9})`; ctx.lineWidth = 4 * dpr; ctx.stroke();
    ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI - this.me.f); this.kidArrow(ctx, 14 * dpr); ctx.restore();
    ctx.restore();
    // compass
    ctx.fillStyle = '#e94b5a'; ctx.beginPath(); ctx.arc(W - 50 * dpr, H - 50 * dpr, 22 * dpr, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${20 * dpr}px system-ui`; ctx.fillText('▲', W - 50 * dpr, H - 51 * dpr);
  }
}
