import * as THREE from 'three';

// ---------- nothing stands between the camera and the child ----------
export const see = { uMe: { value: new THREE.Vector3() }, uSee: { value: 0 } };
/** things made of this fade out in a circle around the child when they are in the way */
export function clearView<T extends THREE.Material>(m: T): T {
  if (m.userData.see) return m; m.userData.see = true;
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r); Object.assign(sh.uniforms, see);
    sh.vertexShader = 'varying vec3 vSee;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vSee = mvPosition.xyz;`);
    sh.fragmentShader = 'varying vec3 vSee; uniform vec3 uMe; uniform float uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uSee > 0.5) { vec3 sm = (viewMatrix * vec4(uMe, 1.0)).xyz; float sl = length(sm), st = dot(vSee, sm / sl); if (st < sl - 1.0) { float sd = length(vSee - sm / sl * st) / max(0.35, st / sl); if (sd < 1.7 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.9, 1.7, sd)) discard; } }`);
  }; m.customProgramCacheKey = () => key + ':see'; return m;
}
