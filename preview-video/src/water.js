import * as THREE from 'three';
import { T } from './tex.js';

// uniforms shared by every water surface; main updates them once per frame
export const WU = {
  uTime: { value: 0 }, uSky: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() }, uLight: { value: new THREE.Color(1, 1, 1) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.002 },
};
const VS = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const FOG = 'float fd=length(cameraPosition-vW); c=mix(c,fogColor,1.0-exp(-fogDensity*fogDensity*fd*fd));';

export function waterMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...WU, tN: { value: T.waterN }, uDeep: { value: new THREE.Color(o.deep ?? 0x0f6fb8) }, uShallow: { value: new THREE.Color(o.shallow ?? 0x35c6e8) },
      uvScale: { value: new THREE.Vector2(...(o.uvScale || [1, 1])) }, uFlow: { value: new THREE.Vector2(...(o.flow || [0, 0.25])) }, uBump: { value: o.bump ?? 0.5 },
      uFoam: { value: o.foam ?? 0.0 }, uGlow: { value: new THREE.Color(o.glow ?? 0x000000) }, uGlowAmt: { value: 0 }, uWorldUv: { value: o.worldUv ? 1 : 0 },
    },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tN; uniform float uTime,uBump,uFoam,fogDensity,uGlowAmt,uWorldUv; uniform vec2 uvScale,uFlow; uniform vec3 uSky,uHorizon,uSunDir,uSunCol,uLight,fogColor,uDeep,uShallow,uGlow; varying vec2 vUv; varying vec3 vW;
    void main(){ vec2 uv=mix(vUv,vW.xz,uWorldUv)*uvScale;
      vec3 a=texture2D(tN,uv+uTime*uFlow).xyz*2.0-1.0; vec3 b=texture2D(tN,uv*1.9+vec2(0.37,0.11)+uTime*uFlow*1.7+vec2(uTime*0.02,0.0)).xyz*2.0-1.0;
      vec3 Vd=normalize(cameraPosition-vW); float gz=mix(0.3,1.0,smoothstep(0.03,0.45,Vd.y)); vec3 N=normalize(vec3((a.x+b.x)*uBump*gz,1.0,(a.y+b.y)*uBump*gz));
      float fr=pow(1.0-max(dot(N,Vd),0.0),4.0)*0.62+0.04; vec3 R=reflect(-Vd,N);
      vec3 sky=mix(mix(uHorizon,uSky,pow(max(R.y,0.0),0.5)),uShallow*uLight,0.3); float spec=pow(max(dot(R,uSunDir),0.0),160.0);
      float m=clamp((a.x+b.y)*0.55*gz+0.42,0.0,1.0); vec3 base=mix(uDeep,uShallow,m)*uLight;
      float caust=smoothstep(0.55,0.95,abs(a.x*b.y)*6.0); base+=uShallow*caust*0.16*gz*uLight;
      vec3 c=mix(base,sky,fr)+uSunCol*spec*2.5+uGlow*uGlowAmt*(0.6+0.4*m);
      float e=min(vUv.x,1.0-vUv.x); float foam=smoothstep(uFoam,0.0,e+a.x*0.02)*step(0.0001,uFoam); c=mix(c,vec3(1.0)*uLight,foam*0.75);
      ${FOG} gl_FragColor=vec4(c,1.0); }`,
  });
}
// falling water: streaks scroll down the v axis
export function fallMat(o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...WU, tN: { value: T.noise }, uCol: { value: new THREE.Color(o.color ?? 0x7fd6ff) }, uSpeed: { value: o.speed ?? 1.3 }, uRep: { value: new THREE.Vector2(...(o.rep || [6, 1.2])) }, uAlpha: { value: o.alpha ?? 0.9 }, uEdge: { value: o.edge ?? 0.12 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tN; uniform float uTime,uSpeed,uAlpha,uEdge,fogDensity; uniform vec2 uRep; uniform vec3 uCol,uLight,fogColor; varying vec2 vUv; varying vec3 vW;
    void main(){ vec2 uv=vUv*uRep; float n=texture2D(tN,vec2(uv.x,uv.y*0.35+uTime*uSpeed*0.35)).r; float n2=texture2D(tN,vec2(uv.x*2.3+0.4,uv.y*0.7+uTime*uSpeed*0.6)).r;
      float s=smoothstep(0.35,0.8,n*0.6+n2*0.55); vec3 c=mix(uCol,vec3(1.0),s)*uLight*1.05;
      float al=uAlpha*(0.55+0.45*s)*smoothstep(0.0,uEdge,vUv.x)*smoothstep(1.0,1.0-uEdge,vUv.x)*smoothstep(1.0,0.93,vUv.y);
      ${FOG} gl_FragColor=vec4(c,al); }`,
  });
}
