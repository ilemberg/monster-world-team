// Street windows that show the real room inside each building. One room of each kind is built
// for a moment far from the city (all while the game loads, so nothing stalls later), photographed from just inside the front, and
// the picture goes into the two windows beside the front door (left half, right half).
// A small depth shift as you walk past makes it feel like looking into a room.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildRoom, ROOM_ORIGIN } from './interiors';

type World = InstanceType<R['World']>;
const RW = 16, RD = 11;
const SNAP_W = 640, SNAP_H = 240;

const vert = /* glsl */ `
varying vec2 vUv; varying vec3 vView;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 v = cameraPosition - wp.xyz;
  vView = vec3(dot(v, normalize(modelMatrix[0].xyz)), dot(v, normalize(modelMatrix[1].xyz)), dot(v, normalize(modelMatrix[2].xyz)));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const frag = /* glsl */ `
uniform sampler2D map; uniform float ready; uniform vec2 range; uniform float night; uniform float aspect;
varying vec2 vUv; varying vec3 vView;
void main() {
  // look a little to the side as the viewer moves: the room seems to sit behind the glass
  vec2 off = vView.xy / max(vView.z, 0.6);
  vec2 uv = 0.5 + (vUv - 0.5) * vec2(0.86, 0.8) - off * vec2(0.05 / aspect, 0.05);
  uv = clamp(uv, 0.0, 1.0);
  vec3 room = ready > 0.5 ? texture2D(map, vec2(mix(range.x, range.y, uv.x), uv.y)).rgb : mix(vec3(0.16, 0.22, 0.34), vec3(0.42, 0.36, 0.34), vUv.y);
  room *= mix(0.8, 1.3, night);
  // glass: a cool sheen stronger at the top, a soft dark rim at the frame
  float sheen = (0.10 + 0.10 * vUv.y) * (1.0 - night * 0.8);
  float rim = smoothstep(0.0, 0.06, vUv.x) * smoothstep(0.0, 0.06, 1.0 - vUv.x) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.08, 1.0 - vUv.y);
  vec3 col = room * (0.55 + 0.45 * rim) + vec3(0.55, 0.7, 0.85) * sheen;
  gl_FragColor = vec4(col, 1.0);
}`;

interface Win { b: any; i: number; mats: THREE.ShaderMaterial[]; rt: THREE.WebGLRenderTarget | null; panes: THREE.Mesh[] }

export function buildWindows(scene: THREE.Scene, buildings: any[], renderer: THREE.WebGLRenderer, RAPIER: R, world: World) {
  const group = new THREE.Group(); scene.add(group);
  const frameM = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.6 });
  const sillM = new THREE.MeshStandardMaterial({ color: 0x5a4a6a, roughness: 0.7 });
  const wins: Win[] = [];
  const frames: THREE.BufferGeometry[] = [], sills: THREE.BufferGeometry[] = [];
  const snapCam = new THREE.PerspectiveCamera(60, SNAP_W / SNAP_H, 0.1, 60);
  buildings.forEach((b, i) => {
    const len = b.nx ? b.z1 - b.z0 : b.x1 - b.x0;
    if (len < 7.5 || b.own) return;
    const ww = Math.min(3.4, len / 2 - 2.0), hh = 2.1, off = 1.45 + ww / 2;
    const tx = Math.cos(b.ry), tz = -Math.sin(b.ry);
    const w: Win = { b, i, mats: [], rt: null, panes: [] };
    for (const s of [-1, 1]) {
      const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { map: { value: null }, ready: { value: 0 }, range: { value: new THREE.Vector2(s < 0 ? 0 : 0.5, s < 0 ? 0.5 : 1) }, night: { value: 0 }, aspect: { value: ww / hh } } });
      const cx = b.door[0] + tx * off * s + b.nx * 0.08, cz = b.door[1] + tz * off * s + b.nz * 0.08;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), m); pane.position.set(cx, 2.0, cz); pane.rotation.y = b.ry; group.add(pane); w.panes.push(pane);
      // frame, cross bar and a sill
      const fr = new THREE.Group(); fr.position.copy(pane.position); fr.rotation.y = b.ry; fr.updateMatrix();
      const bar = (w2: number, h2: number, x: number, y: number) => { frames.push(new THREE.BoxGeometry(w2, h2, 0.12).translate(x, y, 0.02).applyMatrix4(fr.matrix)); };
      bar(ww + 0.24, 0.14, 0, hh / 2 + 0.05); bar(ww + 0.24, 0.14, 0, -hh / 2 - 0.05); bar(0.14, hh, -ww / 2 - 0.05, 0); bar(0.14, hh, ww / 2 + 0.05, 0);
      sills.push(new THREE.BoxGeometry(ww + 0.5, 0.12, 0.35).translate(0, -hh / 2 - 0.16, 0.12).applyMatrix4(fr.matrix));
      w.mats.push(m);
    }
    wins.push(w);
  });
  group.add(new THREE.Mesh(mergeGeometries(frames)!, frameM), new THREE.Mesh(mergeGeometries(sills)!, sillM));

  /** Photograph one building's room into its windows. */
  function snap(w: Win, env: THREE.Texture | null) {
    let room;
    try { room = buildRoom(RAPIER, world, w.b, w.i, env); } catch (e) { console.error('ERR window room', e); return; }
    const O = ROOM_ORIGIN;
    snapCam.position.set(O.x, O.y + 1.75, O.z + RD / 2 + 0.4);
    snapCam.lookAt(O.x, O.y + 1.35, O.z - RD / 2);
    snapCam.fov = 2 * Math.atan(Math.tan(Math.atan((RW / 2) / (RD + 0.4)) * 0.92) / (SNAP_W / SNAP_H)) * 180 / Math.PI;
    snapCam.updateProjectionMatrix();
    const rt = new THREE.WebGLRenderTarget(SNAP_W, SNAP_H, { type: THREE.HalfFloatType, samples: 4 });
    rt.texture.generateMipmaps = false; rt.texture.minFilter = THREE.LinearFilter;
    const prev = renderer.getRenderTarget(), tm = renderer.toneMapping;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(room.scene, snapCam); renderer.setRenderTarget(prev);
    renderer.toneMapping = tm;
    room.dispose();
    w.rt = rt;
    for (const m of w.mats) { m.uniforms.map.value = rt.texture; m.uniforms.ready.value = 1; }
  }

  let shot = false;
  /** While the game loads: photograph one room of every kind and hang it in all the shops of that name. */
  function* photos(env: THREE.Texture | null) {
    shot = true; const byName = new Map<string, Win>(), names = new Set(wins.map((w) => w.b.name)).size;
    for (const w of wins) {
      const first = byName.get(w.b.name);
      if (!first) { byName.set(w.b.name, w); snap(w, env); yield byName.size / names; continue; }
      w.rt = first.rt; for (const m of w.mats) { m.uniforms.map.value = first.rt?.texture ?? null; m.uniforms.ready.value = first.rt ? 1 : 0; }
    }
  }
  /** Each frame. */
  function update(at: THREE.Vector3, env: THREE.Texture | null, night: number) {
    for (const w of wins) { const on = Math.hypot(w.b.door[0] - at.x, w.b.door[1] - at.z) < 130; for (const m of w.mats) m.uniforms.night.value = night; for (const p of w.panes) p.visible = on; }
    if (!shot && env) for (const _ of photos(env)) { /* all at once: only in tests, the loading screen has done it already */ }
  }
  return { update, photos, wins, group };
}
