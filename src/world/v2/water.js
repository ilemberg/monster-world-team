import * as THREE from 'three';
import { T } from './tex.js';

// uniforms shared by every water surface; main updates them once per frame
export const WU = {
  uTime: { value: 0 }, uSky: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() }, uLight: { value: new THREE.Color(1, 1, 1) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.002 },
  // GAME: a mirror picture of the world for the water nearest the camera (see monsterCity.ts)
  tRefl: { value: null }, uTexMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uReflY: { value: -1.25 },
};
const VS = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const FOG = 'float fd=length(cameraPosition-vW); c=mix(c,fogColor,1.0-exp(-fogDensity*fogDensity*fd*fd));';

export function waterMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...WU, tN: { value: T.waterN }, uDeep: { value: new THREE.Color(o.deep ?? 0x0f6fb8) }, uShallow: { value: new THREE.Color(o.shallow ?? 0x35c6e8) },
      uvScale: { value: new THREE.Vector2(...(o.uvScale || [1, 1])) }, uFlow: { value: new THREE.Vector2(...(o.flow || [0, 0.25])) }, uBump: { value: o.bump ?? 0.5 },
      uFoam: { value: o.foam ?? 0.0 }, uGlow: { value: new THREE.Color(o.glow ?? 0x000000) }, uGlowAmt: { value: 0 }, uWorldUv: { value: o.worldUv ? 1 : 0 }, uIce: { value: 0 }, uAlpha: { value: o.alpha ?? 1 },
    },
    transparent: o.alpha != null,
    vertexShader: VS,
    fragmentShader: `uniform float uIce; uniform float uAlpha; uniform sampler2D tN; uniform sampler2D tRefl; uniform mat4 uTexMat; uniform float uReflOn,uReflY; uniform float uTime,uBump,uFoam,fogDensity,uGlowAmt,uWorldUv; uniform vec2 uvScale,uFlow; uniform vec3 uSky,uHorizon,uSunDir,uSunCol,uLight,fogColor,uDeep,uShallow,uGlow; varying vec2 vUv; varying vec3 vW;
    vec3 nrm(vec2 uv){ return texture2D(tN,uv).xyz*2.0-1.0; }
    void main(){ vec2 uv=mix(vUv,vW.xz,uWorldUv)*uvScale;
      // three layers of ripples moving different ways: big slow swells, medium waves, fine chop
      vec3 a=nrm(uv+uTime*uFlow); vec3 b=nrm(uv*1.9+vec2(0.37,0.11)+uTime*uFlow*1.7+vec2(uTime*0.02,0.0)); vec3 f=nrm(uv*4.3+vec2(0.71,0.29)-uTime*uFlow.yx*2.3+vec2(0.0,uTime*0.05));
      vec3 Vd=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
      float gz=mix(0.3,1.0,smoothstep(0.03,0.45,Vd.y)); float far=1.0-smoothstep(25.0,140.0,dist);
      vec2 slope=((a.xy+b.xy)*uBump+f.xy*uBump*0.25*far)*gz; vec3 N=normalize(vec3(slope.x,1.0,slope.y));
      // Fresnel: looking straight down you see into the water; at a low angle it is a mirror
      float fr=0.02+0.98*pow(1.0-max(dot(N,Vd),0.0),5.0); fr=clamp(0.12+fr*1.3,0.0,1.0);
      vec3 R=reflect(-Vd,N);
      vec3 sky=mix(uHorizon,uSky,pow(max(R.y,0.0),0.5));
      // the real mirror picture of the city where there is one, wobbled by the ripples
      float useR=uReflOn*(1.0-step(0.35,abs(vW.y-uReflY)));
      if(useR>0.5){ vec4 rc=uTexMat*vec4(vW,1.0); vec2 ruv=rc.xy/rc.w+N.xz*0.045*gz; vec3 rl=texture2D(tRefl,clamp(ruv,0.002,0.998)).rgb; sky=mix(sky,rl,0.92); }
      float spec=pow(max(dot(R,uSunDir),0.0),600.0)*2.5+pow(max(dot(R,uSunDir),0.0),80.0)*0.25;
      // colour of the water itself: deep blue-green, lighter where waves face the light
      float m=clamp((a.x+b.y)*0.55*gz+0.42,0.0,1.0); vec3 base=mix(uDeep,uShallow,m*0.7)*uLight;
      float sss=pow(max(dot(-Vd,uSunDir),0.0)*0.5+0.5,3.0)*max(slope.x+slope.y,0.0)*1.5; base+=uShallow*sss*0.12*uLight;
      float caust=smoothstep(0.55,0.95,abs(a.x*b.y)*6.0); base+=uShallow*caust*0.12*gz*uLight*(1.0-fr);
      vec3 c=mix(base,sky*(0.85+0.15*uLight),fr)+uSunCol*spec*1.8+uGlow*uGlowAmt*(0.6+0.4*m);
      float e=min(vUv.x,1.0-vUv.x); float foam=smoothstep(uFoam,0.0,e+a.x*0.02+f.y*0.015)*step(0.0001,uFoam); float fn=texture2D(tN,uv*3.0+uTime*0.05).z; c=mix(c,vec3(0.95)*uLight,foam*(0.45+0.4*fn));
      // GAME: in winter the river freezes over (year/year.ts): pale ice with frost and white cracks, open again at the sea
      float ice=uIce*(1.0-smoothstep(300.0,326.0,vW.z)); if(ice>0.01){ float n0=texture2D(tN,vW.xz*0.05).x,n1=texture2D(tN,vW.zx*0.021+0.3).y,n2=texture2D(tN,vW.xz*0.31).x; float crack=max(1.0-smoothstep(0.0,0.018,abs(n0-0.5)),0.7*(1.0-smoothstep(0.0,0.014,abs(n1-0.52))));
        vec3 ic=mix(vec3(0.30,0.52,0.66),vec3(0.62,0.76,0.86),smoothstep(0.35,0.68,n1*0.6+n2*0.4)); ic=mix(ic,vec3(0.92),crack*0.55); float fi=0.1+0.5*pow(1.0-max(Vd.y,0.0),4.0); vec3 Ri=reflect(-Vd,vec3(0.0,1.0,0.0)); vec3 si=mix(uHorizon,uSky,pow(max(Ri.y,0.0),0.5)); if(useR>0.5){ vec4 rc=uTexMat*vec4(vW,1.0); si=texture2D(tRefl,clamp(rc.xy/rc.w+(n2-0.5)*0.02,0.002,0.998)).rgb; }
        c=mix(c,mix(ic*uLight,si,fi)+uSunCol*pow(max(dot(Ri,uSunDir),0.0),300.0)*0.8,ice); }
      ${FOG} gl_FragColor=vec4(c,mix(uAlpha,1.0,clamp(fr*1.2,0.0,1.0))); }`,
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
