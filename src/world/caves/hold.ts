// Small things the big places of the caves share.
import * as THREE from 'three';
import type { Usable } from '../interiors';
import { O, ease, type Under } from '../under/base';

/** Something in the caves that holds the child for a while (a boat, a flight, a slide). */
export interface Hold { readonly on: boolean; /** what the button does meanwhile */ readonly use: Usable | null; /** let the child go */ off(): void; steer?(x: number, y: number): void }

/** A short film: the camera glides from place to place, then goes back to the child. Esc ends it. */
export function film(U: Under, path: { eye: THREE.Vector3; at: THREE.Vector3 }[], secs: number, done?: () => void, fov = 62, aim?: (k: number, at: THREE.Vector3) => void) {
  const t0 = U.t, P = U.T.player, eye = new THREE.Vector3(), at = new THREE.Vector3(), E = new THREE.CatmullRomCurve3(path.map((p) => p.eye)), A = new THREE.CatmullRomCurve3(path.map((p) => p.at)), stay = P.position, own = !P.seat && !P.carry; if (own) P.carry = { x: stay.x, y: stay.y, z: stay.z, facing: P.facing };
  const shot = () => { const k = Math.min(1, (U.t - t0) / secs); if (k >= 1) end(); E.getPoint(ease(k), eye); A.getPoint(ease(k), at); aim?.(k, at); return { eye: eye.clone().add(O), at: at.clone().add(O), fov }; };
  const end = () => { if (U.film !== shot) return; U.film = null; U.skipFilm = () => {}; if (own) P.carry = null; done?.(); };
  U.film = shot; U.skipFilm = end;
}

/** The first time the child comes near a place, the camera shows it. */
export function reveal(U: Under, id: string, near: (me: THREE.Vector3) => boolean, path: () => { eye: THREE.Vector3; at: THREE.Vector3 }[], secs: number, start?: () => void, done?: () => void) {
  let seen = U.has('seen-' + id); U.steps.push((_dt, _t, me) => { if (seen || U.film || U.view || !near(me) || U.T.player.seat || U.T.player.carry || !(U.T.player as unknown as { grounded: boolean }).grounded) return; seen = true; U.find('seen-' + id); film(U, path(), secs, done); start?.(); });
}

/** Points that keep their size in the world on every screen: the material needs `uPx`. */
export const sized = (o: THREE.Points, u: { value: number }) => { o.onBeforeRender = (r, _s, cam) => { const t = r.getRenderTarget(); u.value = ((cam as THREE.PerspectiveCamera).projectionMatrix.elements[5] * (t ? t.height : r.domElement.height)) / 2; }; return o; };
/** A rainbow that can be drawn from one end to the other (`uK` 0 to 1). */
export function rainbow(r: number, k = 1, light = 0.34) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: k }, uR: { value: r }, uL: { value: light } }, vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vL; uniform float uK, uR, uL; vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); } void main() { float r = (length(vL.xy) - uR) / (uR * 0.13), a = atan(vL.y, vL.x) / 3.14159; gl_FragColor = vec4(hue(0.8 - r * 0.8) * smoothstep(0.0, 0.2, r) * smoothstep(1.0, 0.8, r) * smoothstep(0.0, 0.25, min(a, 1.0 - a)) * smoothstep(a - 0.05, a + 0.05, uK * 1.1) * uL, 1.0);\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Mesh(new THREE.RingGeometry(r, r * 1.13, 64, 1, 0, Math.PI), m); o.renderOrder = 7; o.userData.noCollide = true; return o;
}
