// What the weather does to the world: rain makes everything that faces the sky dark and shiny,
// snow settles on it in patches that grow until the ground is white, and the sun takes both away
// again. One small piece of shader, added to the materials the world is already drawn with, so
// it costs no extra drawing at all.
import * as THREE from 'three';

/** 0 dry .. 1 soaked, and 0 bare .. 1 deep snow */
export const sky = { wet: { value: 0 }, snow: { value: 0 } };
/** The desert stays dry and hot whatever the weather does (x0, x1, z0, z1). */
export const DRY = { x0: -260, x1: 320, z0: -1160, z1: -330 };
export const isDry = (x: number, z: number) => x > DRY.x0 && x < DRY.x1 && z > DRY.z0 && z < DRY.z1;

const HEAD = `uniform float uWet; uniform float uSnow;
float gfxHash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float gfxNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gfxHash(i),gfxHash(i+vec2(1,0)),f.x),mix(gfxHash(i+vec2(0,1)),gfxHash(i+vec2(1,1)),f.x),f.y); }
`;
const BODY = `#include <normal_fragment_maps>
if (uWet + uSnow > 0.004) {
  mat3 gv = mat3(viewMatrix);
  vec3 gN = normal * gv, gP = cameraPosition - vViewPosition * gv;
  float gUp = smoothstep(0.35, 0.8, gN.y);
  gUp *= step(gP.x, 3000.0) * (1.0 - step(${DRY.x0}.0, gP.x) * step(gP.x, ${DRY.x1}.0) * step(gP.z, ${DRY.z1}.0) * step(${DRY.z0}.0, gP.z));
  float gA = gfxNoise(gP.xz * 0.23), gB = gfxNoise(gP.xz * 1.7);
  float gW = uWet * gUp;
  diffuseColor.rgb *= 1.0 - 0.42 * gW;
  roughnessFactor = mix(roughnessFactor, 0.36 + 0.25 * smoothstep(0.35, 0.7, gA), gW * 0.9);
  float gS = smoothstep(0.0, 0.22, uSnow * 1.35 - (gA * 0.65 + gB * 0.35)) * gUp;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.63, 0.70, 0.81) * (0.93 + 0.07 * gB), gS);
  roughnessFactor = mix(roughnessFactor, 0.85, gS);
}
`;
const done = new WeakSet<THREE.Material>();
/** Let the weather lie on everything in the scene, except on what hangs under `skip` (monsters, cars, the child). */
export function weatherAll(scene: THREE.Object3D, skip: Set<THREE.Object3D>) {
  const visit = (o: THREE.Object3D) => {
    if (skip.has(o)) return;
    const m = (o as THREE.Mesh).material;
    if (m) for (const x of Array.isArray(m) ? m : [m]) patch(x);
    for (const c of o.children) visit(c);
  };
  visit(scene);
}
function patch(m: THREE.Material) {
  const s = m as THREE.MeshStandardMaterial;
  if (!s.isMeshStandardMaterial || s.transparent || done.has(m)) return;
  done.add(m);
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.uniforms.uWet = sky.wet; sh.uniforms.uSnow = sky.snow;
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <normal_fragment_maps>', BODY)
      // the sun shines on wet ground, but never as a blinding white patch
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(mix(40.0, 0.3, min(1.0, uWet * 3.0))));');
  };
  m.customProgramCacheKey = () => key + '|weather';
  m.needsUpdate = true;
}
