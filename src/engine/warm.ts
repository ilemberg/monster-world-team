// Gets the graphics card ready while the loading screen is up, so nothing stalls later. A new kind
// of material means a new program for the graphics card, and on Windows building one takes long
// enough to freeze the picture; the same goes for sending a new shape or picture over. So: every
// program the world needs is built while loading (all at once, on the browser's helper threads),
// everything in the world is drawn once on a tiny picture, and no program is ever thrown away.
import * as THREE from 'three';

type Renderer = THREE.WebGLRenderer;
const pause = () => new Promise<void>((r) => setTimeout(r, 0));
/** a tiny picture like the one the game draws on: programs differ by what they draw to */
let tiny: THREE.WebGLRenderTarget | null = null;
const target = () => (tiny ??= new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }));

/** From now on programs stay: a room that is taken down and built again finds them ready. */
export function keepPrograms(renderer: Renderer) {
  const list = renderer.info.programs as any[];
  for (const p of list) p.usedTimes++;
  list.push = function (...p: any[]) { for (const q of p) q.usedTimes++; return Array.prototype.push.apply(this, p); };
}
const waiting = (renderer: Renderer) => (renderer.info.programs as any[]).filter((p) => !p.isReady()).length;

/** The biggest pieces of a scene that hold no lamp (three.js would count a lamp twice). */
function pieces(o: THREE.Object3D, out: THREE.Object3D[]) {
  let lamp = false; o.traverse((c) => { if ((c as THREE.Light).isLight) lamp = true; });
  if (!lamp) out.push(o); else for (const c of o.children) pieces(c, out);
  return out;
}

/** Build every program a scene needs, off the main thread. `on`: how far it is, 0 to 1. */
export async function buildPrograms(renderer: Renderer, scene: THREE.Scene, camera: THREE.Camera, on: (k: number) => void = () => {}) {
  const list = pieces(scene, []); let t = performance.now();
  const start = () => { renderer.setRenderTarget(target()); }, stop = (was: THREE.WebGLRenderTarget | null) => renderer.setRenderTarget(was);
  let was = renderer.getRenderTarget(); start();
  for (let i = 0; i < list.length; i++) {
    renderer.compile(list[i], camera, scene);
    if (performance.now() - t > 40) { stop(was); on((i / list.length) * 0.4); await pause(); was = renderer.getRenderTarget(); start(); t = performance.now(); }
  }
  stop(was);
  const most = Math.max(1, waiting(renderer)), end = performance.now() + 60000;
  for (let n; (n = waiting(renderer)) && performance.now() < end;) { on(0.4 + 0.6 * (1 - n / most)); await new Promise<void>((r) => setTimeout(r, 20)); }
  on(1);
}

const sizeOf = (o: any, seen: Set<any>) => {
  let b = 0; const g = o.geometry as THREE.BufferGeometry | undefined;
  if (g && !seen.has(g)) { seen.add(g); for (const a of Object.values(g.attributes) as any[]) b += a.array?.byteLength ?? a.data?.array.byteLength ?? 0; b += g.index?.array.byteLength ?? 0; }
  if (o.isInstancedMesh) b += o.instanceMatrix.array.byteLength;
  for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const v of [...Object.values(m ?? {}), ...Object.values(m?.uniforms ?? {}).map((u: any) => u?.value)] as any[]) if (v?.isTexture && v.image && !seen.has(v.source)) { seen.add(v.source); b += (v.image.width || 0) * (v.image.height || 0) * 5; }
  return b;
};

/** Draw everything in a scene once, also what is hidden or far away, a few MB at a time. */
export async function sendAll(renderer: Renderer, scene: THREE.Scene, camera: THREE.Camera, on: (k: number) => void = () => {}, slice = 24e6) {
  const all: { o: THREE.Object3D; vis: boolean; cull: boolean; mask: number }[] = [], things: { o: THREE.Object3D; b: number }[] = [], seen = new Set<any>();
  const visit = (o: THREE.Object3D, shown: boolean) => {
    const s = shown && o.visible, l = (o as THREE.Light).isLight; all.push({ o, vis: o.visible, cull: o.frustumCulled, mask: o.layers.mask });
    if ((o as THREE.Mesh).geometry || (o as any).isSprite) things.push({ o, b: sizeOf(o, seen) });
    for (const c of o.children) visit(c, s); // a lamp that is off stays off: the number of lamps is part of every program
    if (l) o.userData.lit = s;
  };
  visit(scene, true);
  const wake = () => { for (const { o } of all) { const l = (o as THREE.Light).isLight; o.visible = l ? o.userData.lit : true; o.frustumCulled = false; if (!l) o.layers.mask = 0; } };
  const sleep = () => { for (const q of all) { q.o.visible = q.vis; q.o.frustumCulled = q.cull; q.o.layers.mask = q.mask; } };
  const shadow = renderer.shadowMap, auto = shadow.autoUpdate, need = shadow.needsUpdate, bit = 1;
  let i = 0;
  while (i < things.length) {
    const was = renderer.getRenderTarget(); wake();
    let b = 0, n = 0; while (i < things.length && (n === 0 || b + things[i].b < slice) && (slice === Infinity || n < 1500)) { b += things[i].b; things[i].o.layers.mask = bit; i++; n++; }
    renderer.setRenderTarget(target()); shadow.autoUpdate = false; shadow.needsUpdate = true; renderer.render(scene, camera); renderer.setRenderTarget(was);
    shadow.autoUpdate = auto; shadow.needsUpdate = need; sleep(); on(i / things.length); await pause();
  }
  for (const { o } of all) delete o.userData.lit;
}

/** A room is gone: give back what its own `dispose` does not know of, above all the big shadow pictures of its lamps (16 MB each). */
export function letGo(scene: THREE.Scene) {
  scene.traverse((o) => { if ((o as THREE.Light).isLight) (o as THREE.Light).dispose(); else if ((o as THREE.InstancedMesh).isInstancedMesh && !o.userData.keep) (o as THREE.InstancedMesh).dispose(); });
}
