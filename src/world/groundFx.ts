// What the weather does to the world: rain makes everything that faces the sky dark and shiny,
// snow settles on it in patches that grow until the ground is white, and the sun takes both away
// again. One small piece of shader, added to the materials the world is already drawn with, so
// it costs no extra drawing at all.
import * as THREE from 'three';

/** 0 dry .. 1 soaked, and 0 bare .. 1 deep snow */
export const sky = { wet: { value: 0 }, snow: { value: 0 } };
/** The year going round (year/year.ts sets these): how much spring, autumn and winter there is in the leaves, and how deep the winter's snow lies on the main land. */
export const year = { season: { value: new THREE.Vector3() }, winter: { value: 0 } };
/** Winter snow lies north of the beach, but not in Dragon Land above the clouds. */
export const winterHere = (x: number, z: number) => z < 312 && x < 1500 && !isDry(x, z) && !(x > 490 && z < -390);
/** The desert stays dry and hot whatever the weather does (x0, x1, z0, z1). */
export const DRY = { x0: -260, x1: 320, z0: -1160, z1: -330 };
/** Coloured light from glowing things near the child at night: 10 of them, each x y z reach + r g b, and one ball that holds them all (see nightGlow.ts). */
export const LAMPS = 10;
export const glow = { k: { value: 0 }, at: { value: new Float32Array(LAMPS * 8) }, all: { value: new THREE.Vector4(0, 0, 0, 1) } };
/** The light of a rocket's fire on everything around it: x y z, and how strong (0 = off, costs nothing). */
export const blaze = { value: new THREE.Vector4(0, 0, 0, 0) };
export const isDry = (x: number, z: number) => x > DRY.x0 && x < DRY.x1 && z > DRY.z0 && z < DRY.z1;

const HEAD = `uniform float uPlant; uniform vec3 uSeason; uniform float uWinter; uniform float uWet; uniform float uSnow; uniform float uGlowK; uniform vec4 uGlow[${LAMPS * 2}]; uniform vec4 uGlowAll; uniform vec4 uBlaze;
float gfxHash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float gfxNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gfxHash(i),gfxHash(i+vec2(1,0)),f.x),mix(gfxHash(i+vec2(0,1)),gfxHash(i+vec2(1,1)),f.x),f.y); }
`;
// leaves (2) and grass (1) change with the season: only what is green in them does, and every tree a little differently
const WEATHER = 'if (uWet + uSnow + uWinter > 0.004) {';
const BODY = `#include <normal_fragment_maps>
if (uPlant > 0.5 && uSeason.x + uSeason.y + uSeason.z > 0.01) {
  vec3 sP = cameraPosition - vViewPosition * mat3(viewMatrix), k0 = diffuseColor.rgb, k1 = k0;
  float gr = smoothstep(0.02, 0.2, (k0.g - max(k0.r, k0.b)) / (k0.g + 0.01)), lum = k0.g, n1 = gfxNoise(sP.xz * 0.13), n2 = gfxNoise(sP.xz * 1.3 + sP.y * 0.9);
  if (uPlant > 1.5) {
    vec3 fall = mix(vec3(0.56, 0.035, 0.02), vec3(0.83, 0.2, 0.015), smoothstep(0.22, 0.45, n1)); fall = mix(fall, vec3(0.88, 0.5, 0.04), smoothstep(0.5, 0.72, n1 + (n2 - 0.5) * 0.25));
    k1 = mix(k1, fall * (0.55 + lum * 1.5) * (0.85 + 0.3 * n2), uSeason.y);
    float bloom = smoothstep(0.4, 0.55, n1) * smoothstep(0.12, 0.5, n2 + n1 * 0.3); vec3 fresh = k0 * vec3(1.5, 1.2, 0.75), pink = mix(vec3(0.94, 0.2, 0.4), vec3(0.95, 0.66, 0.76), smoothstep(0.55, 0.8, gfxNoise(sP.zx * 0.09 + 7.0)));
    k1 = mix(k1, mix(fresh, pink * (0.6 + lum * 0.9), bloom), uSeason.x);
    k1 = mix(k1, mix(k0, vec3(0.3, 0.37, 0.4) * (0.7 + lum), 0.62), uSeason.z);
  } else {
    k1 = mix(k1, mix(k0, vec3(0.42, 0.27, 0.06) * (0.55 + lum * 1.2), 0.35 + 0.4 * n1), uSeason.y);
    k1 = mix(k1, k0 * vec3(1.35, 1.15, 0.8), uSeason.x);
    k1 = mix(k1, mix(k0, vec3(0.27, 0.27, 0.17) * (0.6 + lum), 0.55), uSeason.z);
  }
  diffuseColor.rgb = mix(k0, k1, gr);
}
if (uWet + uSnow + uWinter > 0.004) {
  mat3 gv = mat3(viewMatrix);
  vec3 gN = normal * gv, gP = cameraPosition - vViewPosition * gv;
  float gUp = smoothstep(0.35, 0.8, gN.y);
  gUp *= step(gP.x, 3000.0) * (1.0 - step(${DRY.x0}.0, gP.x) * step(gP.x, ${DRY.x1}.0) * step(gP.z, ${DRY.z1}.0) * step(${DRY.z0}.0, gP.z));
  float gSn = max(uSnow, uWinter * (1.0 - smoothstep(300.0, 330.0, gP.z)) * (1.0 - step(490.0, gP.x) * step(gP.z, -390.0)) * step(gP.x, 1500.0));
  gSn *= mix(1.0, smoothstep(-1.3, -1.0, gP.y), step(gP.x, -1432.0)); // not on the floor of Scream Bay
  float gA = gfxNoise(gP.xz * 0.23), gB = gfxNoise(gP.xz * 1.7);
  float gW = uWet * gUp;
  diffuseColor.rgb *= 1.0 - 0.42 * gW;
  roughnessFactor = mix(roughnessFactor, 0.36 + 0.25 * smoothstep(0.35, 0.7, gA), gW * 0.9);
  float gS = smoothstep(0.0, 0.22, gSn * 1.35 - (gA * 0.65 + gB * 0.35)) * gUp;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.63, 0.70, 0.81) * (0.93 + 0.07 * gB), gS);
  roughnessFactor = mix(roughnessFactor, 0.85, gS);
}
`;
// the glow falls on whatever the thing stands by: more on what faces it, softly fading out
const LIGHTS = `#include <lights_fragment_end>
reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(mix(40.0, 0.3, min(1.0, uWet * 3.0))));
vec3 lP = cameraPosition - vViewPosition * mat3(viewMatrix);
if (uGlowK > 0.01 && distance(lP, uGlowAll.xyz) < uGlowAll.w) {
  vec3 lN = normal * mat3(viewMatrix), lS = vec3(0.0);
  for (int i = 0; i < ${LAMPS}; i++) { vec4 a = uGlow[i * 2]; vec3 d = a.xyz - lP; float q = dot(d, d) / (a.w * a.w); if (q < 1.0) { float f = 1.0 - q; lS += uGlow[i * 2 + 1].rgb * f * f * (0.45 + 0.55 * max(0.0, dot(lN, d) * inversesqrt(dot(d, d) + 0.01))); } }
  reflectedLight.indirectDiffuse += (diffuseColor.rgb * 0.8 + 0.06) * lS * uGlowK;
}
if (uBlaze.w > 0.01) { vec3 bD = uBlaze.xyz - lP; float bQ = dot(bD, bD); reflectedLight.indirectDiffuse += (diffuseColor.rgb * 0.85 + 0.04) * vec3(1.0, 0.46, 0.15) * uBlaze.w * (0.2 + 0.8 * max(0.0, dot(normal * mat3(viewMatrix), bD) * inversesqrt(bQ + 0.01))) / (1.0 + bQ / 420.0); }`;
// The ground close up (material.userData.ground): 1 = grass, earth and rock by their colour, 2 = sand,
// 3 = a road, 4 = paving stones. Soft patches from anywhere; grain, small stones, ripples, cracks and
// joints near the camera only. It is all sums, so it costs no picture and no extra drawing.
const GROUND = `
{
  mat3 oV = mat3(viewMatrix); vec3 oP = cameraPosition - vViewPosition * oV; vec2 oQ = oP.xz; float oD = length(vViewPosition), oN = 1.0 - smoothstep(14.0, 42.0, oD), oU = smoothstep(0.55, 0.85, (normal * oV).y);
  vec3 oC = diffuseColor.rgb; float oB = gfxSoft(oQ * 0.09) * 0.6 + gfxSoft(oQ * 0.37) * 0.4, oG = smoothstep(0.0, 0.12, (oC.g - max(oC.r, oC.b)) / (oC.g + 0.01)), oE = step(uGround, 1.5) * (1.0 - oG) * smoothstep(-0.02, 0.1, oC.r - oC.b);
  float sand = step(1.5, uGround) * step(uGround, 2.5) * (1.0 - oG), road = step(2.5, uGround) * step(uGround, 3.5), tile = step(3.5, uGround);
  oC *= mix(1.0, 0.8 + 0.4 * oB, uGround < 1.5 ? 0.8 : 0.42);
  oC = mix(oC, oC * vec3(1.16, 1.02, 0.7), oG * smoothstep(0.52, 0.75, gfxSoft(oQ * 0.21 + 31.0)) * 0.5);
  if (oN > 0.01) {
    vec2 oT = vec2(0.0); float oF = gfxSoft(oQ * 7.0), oH = gfxSoft(oQ * 23.0);
    oC *= mix(1.0, 0.8 + 0.22 * oF + 0.18 * oH, oN * (0.55 + 0.45 * road));
    // small stones: one in some squares of a grid, each with a light and a dark side
    float oK = oE * 0.2 + sand * 0.05 + road * 0.05;
    if (oK > 0.0) for (int k = 0; k < 2; k++) {
      vec2 q = oQ * (k == 0 ? 2.3 : 5.9) + float(k) * 17.0, c = floor(q), r = vec2(gfxCell(c), gfxCell(c + 41.0)); if (gfxCell(c + 83.0) > oK * (0.5 + oB)) continue;
      float z = (0.08 + 0.2 * r.x * r.x) * (1.0 - 0.4 * road); vec2 o = (fract(q) - 0.5 - (r - 0.5) * (1.0 - 2.0 * z)) * vec2(1.0, 0.8 + 0.5 * r.y); float w = length(o) / z, s = (1.0 - smoothstep(0.8, 1.0, w)) * oN * oU;
      oC = mix(oC, mix(oC * 0.7, vec3(0.3, 0.28, 0.25) + oC * 0.5, r.y), s * 0.8); oC *= 1.0 - 0.35 * oN * oU * (1.0 - smoothstep(1.0, 1.5, w)) * step(1.0, w); oT += o / z * w * s * 0.75;
    }
    // wind has drawn soft waves in the sand
    if (sand > 0.0) { float a = dot(oQ, vec2(0.86, 0.5)) * 9.0 + gfxSoft(oQ * 0.5) * 9.0, m = smoothstep(0.35, 0.65, gfxSoft(oQ * 0.13 + 5.0)) * sand * oN; oT += vec2(0.86, 0.5) * cos(a) * 0.22 * m; oC *= 1.0 + 0.05 * sin(a) * m; }
    if (road > 0.0) { float m = smoothstep(0.5, 0.62, gfxSoft(oQ * 0.17 + 3.0)), l = abs(gfxSoft(oQ * 0.75) + 0.35 * gfxSoft(oQ * 2.9) - 0.67); oC *= 1.0 - 0.55 * m * oN * (1.0 - smoothstep(0.006, 0.02, l)); }
    if (tile > 0.0) { vec2 q = oQ / vec2(1.1, 0.72); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 e = abs(fract(q) - 0.5) * vec2(1.1, 0.72), j = smoothstep(vec2(0.522, 0.332), vec2(0.545, 0.355), e); float t = gfxCell(floor(q)); oC *= mix(1.0, (0.88 + 0.22 * t) * (1.0 - 0.32 * max(j.x, j.y)), oN * oU); }
    normal = normalize(normal + oV * vec3(oT.x, 0.0, oT.y) * oU);
  }
  diffuseColor.rgb = oC;
}
`, GROUND_HEAD = `uniform float uGround;
float gfxCell(vec2 c){ return gfxHash(mod(c, 251.0) + 0.5); }
float gfxSoft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gfxCell(i),gfxCell(i+vec2(1,0)),f.x),mix(gfxCell(i+vec2(0,1)),gfxCell(i+vec2(1,1)),f.x),f.y); }
`;
const NONE = { value: 0 }, PLANT = [NONE, { value: 1 }, { value: 2 }];
const done = new WeakSet<THREE.Material>();
/** Let the weather lie on everything in the scene, except on what hangs under `skip` (monsters, cars, the child): that only gets the night glow. */
export function weatherAll(scene: THREE.Object3D, skip: Set<THREE.Object3D>) {
  const visit = (o: THREE.Object3D, dry: boolean) => {
    if (!dry && skip.has(o)) return;
    const m = (o as THREE.Mesh).material;
    if (m) for (const x of Array.isArray(m) ? m : [m]) patch(x, dry);
    for (const c of o.children) visit(c, dry);
  };
  visit(scene, false); for (const o of skip) visit(o, true);
}
function patch(m: THREE.Material, dry: boolean) {
  const s = m as THREE.MeshStandardMaterial;
  if (!s.isMeshStandardMaterial || s.transparent || done.has(m)) return;
  done.add(m); if (m.userData.water) dry = true; // snow melts on water, and rain does not make it wetter
  const land = m.userData.ground as number | undefined, was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.uniforms.uWet = dry ? NONE : sky.wet; sh.uniforms.uSnow = dry ? NONE : sky.snow; sh.uniforms.uPlant = PLANT[m.userData.plant ?? 0]; sh.uniforms.uSeason = year.season; sh.uniforms.uWinter = dry ? NONE : year.winter; sh.uniforms.uGlowK = glow.k; sh.uniforms.uGlow = glow.at; sh.uniforms.uGlowAll = glow.all; sh.uniforms.uBlaze = blaze;
    if (land) sh.uniforms.uGround = { value: land };
    sh.fragmentShader = HEAD + (land ? GROUND_HEAD : '') + sh.fragmentShader.replace('#include <normal_fragment_maps>', land ? BODY.replace(WEATHER, GROUND + WEATHER) : BODY)
      // the sun shines on wet ground, but never as a blinding white patch
      .replace('#include <lights_fragment_end>', LIGHTS);
  };
  m.customProgramCacheKey = () => key + (land ? '|ground' : '') + '|weather';
  m.needsUpdate = true;
}
