// Street windows that show the real room inside each building: beside every front door hang the left and
// the right half of a picture taken just inside that room (public/windows.webp, made by tools/map/windows.mjs;
// windowTiles.ts says which picture is where). All panes are one shape, drawn in one go. A small depth
// shift as you walk past makes it feel like looking into a room.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { homeKey } from './inside';
import { TILES } from './windowTiles';

/** the big picture: how many small ones side by side, and how large each one is */
export const TILE = { cols: 4, w: 512, h: 192 };

const vert = /* glsl */ `
attribute vec3 along; attribute vec3 aim; attribute vec4 rect; attribute float aspect;
varying vec2 vUv; varying vec3 vView; varying vec4 vRect; varying float vAspect;
void main() {
  vUv = uv; vRect = rect; vAspect = aspect;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 v = cameraPosition - wp.xyz;
  vView = vec3(dot(v, along), v.y, dot(v, aim));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const frag = /* glsl */ `
uniform sampler2D map; uniform float ready; uniform float night; uniform float power;
varying vec2 vUv; varying vec3 vView; varying vec4 vRect; varying float vAspect;
void main() {
  // look a little to the side as the viewer moves: the room seems to sit behind the glass
  vec2 off = vView.xy / max(vView.z, 0.6);
  vec2 uv = 0.5 + (vUv - 0.5) * vec2(0.86, 0.8) - off * vec2(0.05 / vAspect, 0.05);
  uv = clamp(uv, 0.0, 1.0);
  vec3 room = ready > 0.5 && vRect.z > vRect.x ? texture2D(map, mix(vRect.xy, vRect.zw, uv)).rgb : mix(vec3(0.16, 0.22, 0.34), vec3(0.42, 0.36, 0.34), vUv.y);
  room *= mix(mix(0.66, 1.25, night), 0.1, night * (1.0 - power));
  // glass: a cool sheen stronger at the top, a soft dark rim at the frame
  float sheen = (0.05 + 0.08 * vUv.y) * (1.0 - night * 0.8);
  float rim = smoothstep(0.0, 0.06, vUv.x) * smoothstep(0.0, 0.06, 1.0 - vUv.x) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.08, 1.0 - vUv.y);
  vec3 col = room * (0.55 + 0.45 * rim) + vec3(0.55, 0.7, 0.85) * sheen;
  gl_FragColor = vec4(col, 1.0);
}`;

export function buildWindows(scene: THREE.Scene, buildings: any[], renderer: THREE.WebGLRenderer) {
  const group = new THREE.Group(); scene.add(group);
  const frameM = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.6 });
  const sillM = new THREE.MeshStandardMaterial({ color: 0x5a4a6a, roughness: 0.7 });
  const frames: THREE.BufferGeometry[] = [], sills: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = [];
  /** every picture that is needed, and one building that has it (for the tool that takes them) */
  const shots = new Map<string, number>();
  const rows = Math.ceil(Object.keys(TILES).length / TILE.cols) || 1, HP = 0.5;
  buildings.forEach((b, i) => {
    const len = b.nx ? b.z1 - b.z0 : b.x1 - b.x0;
    if (len < 7.5 || b.own) return;
    const key = b.name === 'MONSTER FLATS' ? homeKey(b.n) : b.name, n = TILES[key]; if (!shots.has(key)) shots.set(key, i);
    const ww = Math.min(3.4, len / 2 - 2.0), hh = 2.1, off = 1.45 + ww / 2;
    const tx = Math.cos(b.ry), tz = -Math.sin(b.ry);
    for (const s of [-1, 1]) {
      const cx = b.door[0] + tx * off * s + b.nx * 0.08, cz = b.door[1] + tz * off * s + b.nz * 0.08;
      const pane = new THREE.PlaneGeometry(ww, hh).rotateY(b.ry).translate(cx, 2.0, cz), W = TILE.cols * TILE.w, H = rows * TILE.h, x = (n % TILE.cols) * TILE.w + (s < 0 ? 0 : TILE.w / 2), y = Math.floor(n / TILE.cols) * TILE.h;
      const each = (name: string, v: number[]) => pane.setAttribute(name, new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => v), v.length));
      each('along', [tx, 0, tz]); each('aim', [b.nx, 0, b.nz]); each('aspect', [ww / hh]); each('rect', n === undefined ? [0, 0, 0, 0] : [(x + HP) / W, 1 - (y + TILE.h - HP) / H, (x + TILE.w / 2 - HP) / W, 1 - (y + HP) / H]); panes.push(pane);
      // frame, cross bar and a sill
      const fr = new THREE.Matrix4().makeRotationY(b.ry).setPosition(cx, 2.0, cz);
      const bar = (w2: number, h2: number, x2: number, y2: number) => { frames.push(new THREE.BoxGeometry(w2, h2, 0.12).translate(x2, y2, 0.02).applyMatrix4(fr)); };
      bar(ww + 0.24, 0.14, 0, hh / 2 + 0.05); bar(ww + 0.24, 0.14, 0, -hh / 2 - 0.05); bar(0.14, hh, -ww / 2 - 0.05, 0); bar(0.14, hh, ww / 2 + 0.05, 0);
      sills.push(new THREE.BoxGeometry(ww + 0.5, 0.12, 0.35).translate(0, -hh / 2 - 0.16, 0.12).applyMatrix4(fr));
    }
  });
  const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { map: { value: null }, ready: { value: 0 }, night: { value: 0 }, power: { value: 1 } } });
  group.add(new THREE.Mesh(mergeGeometries(panes)!, m), new THREE.Mesh(mergeGeometries(frames)!, frameM), new THREE.Mesh(mergeGeometries(sills)!, sillM));

  /** hang the pictures up; ready once they are on the graphics card */
  const load = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY' }).loadAsync(`${import.meta.env.BASE_URL}windows.webp`).then((im) => {
    const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; renderer.initTexture(t); m.uniforms.map.value = t; m.uniforms.ready.value = 1;
  }).catch((e) => console.warn('no window pictures', e));
  return { load, shots, group, /** each frame */ update: (night: number, power = 1) => { m.uniforms.night.value = night; m.uniforms.power.value = power; } };
}
