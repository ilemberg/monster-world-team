// Small things the missions share: night that comes at once, clocks to read, shadows to guess.
import * as THREE from 'three';
import { Mold, PI, TAU, V, type Stage } from '../tales/stage';
import type { Saga } from './saga';

/** The sun goes down (or comes up) in a few seconds. */
export async function makeNight(S: Stage, day = false) {
  const ok = () => (day ? S.k.night() < 0.05 : S.k.night() >= 0.93); let t = 0, s = 0; await S.wait(0.05);
  // the family's clock must not pull the sun back while it turns, and it stays like this for this act
  // (12 minutes at most, for a child who does something else)
  S.k.stay(true); S.after(() => S.k.stay(false)); S.every((dt) => { s += dt; if (s > 720 && s - dt <= 720) S.k.stay(false); });
  const go = S.every((dt) => { t += dt; if (!ok()) S.k.skip(dt * 95); }); await S.until(() => ok() || t > 14); go();
}
/** a picture that belongs to one sign and goes away with it */
export function sign(w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, W = 256, glow = true) {
  const c = document.createElement('canvas'), H = Math.round((W * h) / w); c.width = W; c.height = H; draw(c.getContext('2d')!, W, H); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, toneMapped: !glow }); m.userData.own = true; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.userData.noCollide = true; return q;
}
const hand = (x: CanvasRenderingContext2D, a: number, l: number, w: number, c: string) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); };
/** a clock on a round sign, `r` metres big */
export const clockSign = (h: number, m: number, r: number) => sign(r * 2, r * 2, (x) => {
  x.fillStyle = '#fffbe6'; x.beginPath(); x.arc(128, 128, 120, 0, TAU); x.fill(); x.lineWidth = 12; x.strokeStyle = '#ff8a3c'; x.stroke(); x.fillStyle = '#23305a'; x.font = '700 34px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; x.fillText(String(i), 128 + Math.sin(a) * 88, 130 - Math.cos(a) * 88); } for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, b = i % 5 ? 108 : 104; x.lineWidth = i % 5 ? 2 : 5; x.strokeStyle = '#23305a'; x.beginPath(); x.moveTo(128 + Math.sin(a) * b, 128 - Math.cos(a) * b); x.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.stroke(); }
  hand(x, ((h % 12) + m / 60) / 12 * TAU, 48, 13, '#d6336c'); hand(x, (m / 60) * TAU, 78, 8, '#23305a'); x.fillStyle = '#23305a'; x.beginPath(); x.arc(128, 128, 10, 0, TAU); x.fill(); });
/** the same clock for a card */
export function clockCard(h: number, m: number, size = 190) {
  const a = ((h % 12) + m / 60) / 12 * TAU, b = (m / 60) * TAU, p = (q: number, r: number) => `${(60 + Math.sin(q) * r).toFixed(1)}" y="${(60 - Math.cos(q) * r).toFixed(1)}`, e = (q: number, r: number) => `x2="${(60 + Math.sin(q) * r).toFixed(1)}" y2="${(60 - Math.cos(q) * r).toFixed(1)}"`;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" style="display:block;margin:2px auto"><circle cx="60" cy="60" r="55" fill="#fffbe6" stroke="#ff8a3c" stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => `<text x="${p(((i + 1) / 12) * TAU, 42)}" font-size="13" font-weight="700" fill="#23305a" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`).join('')}<line x1="60" y1="60" ${e(a, 22)} stroke="#d6336c" stroke-width="6" stroke-linecap="round"/><line x1="60" y1="60" ${e(b, 35)} stroke="#23305a" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="60" r="4.5" fill="#23305a"/></svg>`;
}
export const time = (mins: number) => { const t = ((mins % 720) + 720) % 720, h = Math.floor(t / 60); return `${h || 12}:${String(t % 60).padStart(2, '0')}`; };
/** The shadow of a picture: only its outline, dark on a sheet. */
export const shadow = (pic: string, w: number) => sign(w, w, (x, W) => { x.font = `${W * 0.78}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pic, W / 2, W / 2 + W * 0.04); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1a1433'; x.fillRect(0, 0, W, W); }, 256);
/** The picture itself, standing by itself. */
export const picture = (pic: string, w: number) => sign(w, w, (x, W) => { x.font = `${W * 0.78}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pic, W / 2, W / 2 + W * 0.04); }, 256);
/** `o` always turns to the camera */
export const facing = (S: Stage, o: THREE.Object3D) => S.every(() => { const c = S.k.cam.camera.position; o.rotation.y = Math.atan2(c.x - o.position.x, c.z - o.position.z); });
/** halfway between two places, `up` metres high in the middle */
export const hopTo = (a: THREE.Vector3, b: THREE.Vector3, up: number, u: number) => V(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + Math.sin(u * PI) * up, a.z + (b.z - a.z) * u);

/** Snoop's flying lamp: it floats beside the child's head and shines on everything round them (not while riding). */
export function flyLamp(S: Stage, M: Saga, from?: THREE.Vector3) {
  const y0 = 2.35, side = 0.95, body = new Mold().ball(0.17, 0xfff0a8, 0, 0, 0, { g: 1.8, seg: 14 }).cyl(0.13, 0.19, 0.07, 0x7a5236, 0, 0.19, 0, { seg: 12 }).cyl(0.17, 0.13, 0.06, 0x7a5236, 0, -0.19, 0, { seg: 12 }).tor(0.07, 0.018, 0xffc928, 0, 0.28, 0, { n: 12 }), wing = () => new Mold().ball(0.2, 0xbfeaff, 0.2, 0.04, 0, { sy: 0.18, sz: 0.62, g: 0.6, seg: 10 }); for (let i = 0; i < 4; i++) body.cyl(0.014, 0.014, 0.36, 0x7a5236, Math.sin(i * PI / 2 + 0.78) * 0.17, 0, Math.cos(i * PI / 2 + 0.78) * 0.17, { seg: 4 });
  const g = new THREE.Group(); S.group.add(g); S.mesh(body, 0, 0, 0, 0, g); const l = S.mesh(wing(), 0.1, 0.05, 0, 0, g), r = S.mesh(wing(), -0.1, 0.05, 0, 0, g), kid = S.k.player, at = from ? V(from.x, from.y + 2, from.z) : V(S.kid.x, S.kid.y + y0, S.kid.z), to = V(); r.rotation.y = PI; S.after(() => { g.removeFromParent(); M.T.light(null); });
  S.every((dt) => {
    const on = (S.k.how() === 'foot' || S.k.held()) && !kid.seat && S.k.night() > 0.25, f = kid.facing; g.visible = on; M.T.light(on ? at : null); if (!on) return; to.set(S.kid.x + Math.cos(f) * side - Math.sin(f) * 0.15, S.kid.y + y0 + Math.sin(S.t * 2.3) * 0.13, S.kid.z - Math.sin(f) * side - Math.cos(f) * 0.15);
    if (at.distanceTo(to) > 14) at.copy(to); else at.lerp(to, Math.min(1, dt * 5)); g.position.copy(at); g.rotation.y = f; l.rotation.z = Math.sin(S.t * 26) * 0.5; r.rotation.z = Math.sin(S.t * 26) * 0.5;
  });
}
