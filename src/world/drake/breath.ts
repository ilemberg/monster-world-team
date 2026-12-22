// What dragons breathe: soft glowing puffs that fly out of the mouth, all in one draw call. Every
// dragon has its own kind: fire, ice stars, bubbles, lightning, rainbow or golden royal fire.
// It is warm and pretty, and it never hurts anybody.
import * as THREE from 'three';

export type BreathKind = 'fire' | 'ice' | 'bubbles' | 'bolt' | 'rainbow' | 'royal' | 'stink';
/** colours from the mouth outwards */
const RAMP: Record<BreathKind, number[]> = { fire: [0xfff6c2, 0xffc23a, 0xff6a1f, 0xb8321a], ice: [0xffffff, 0xb8f1ff, 0x5cc6ff, 0x4a6cf0], bubbles: [0xffffff, 0xffc2ec, 0x8ff0e4, 0xb9a4ff], bolt: [0xffffff, 0xfff27a, 0xc98bff, 0x6a4dff], rainbow: [0xff5a5a, 0xffc83a, 0x5fe07a, 0x5a9bff], royal: [0xffffff, 0xffe27a, 0xff9ad8, 0x9a5cff], stink: [0xf0ffb0, 0xb8e04a, 0x7ab83a, 0x4f7a2a] };
const N = 420;
interface Puff { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; size: number; kind: BreathKind; hue: number; seed: number }

export class Breath {
  readonly mesh: THREE.Points; private list: Puff[] = []; private pos = new Float32Array(N * 3); private col = new Float32Array(N * 4); private par = new Float32Array(N * 3); private geo = new THREE.BufferGeometry();
  private c = new THREE.Color(); private d = new THREE.Color(); private mat: THREE.ShaderMaterial;
  constructor(parent: THREE.Object3D) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('par', new THREE.BufferAttribute(this.par, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 900 } },
      vertexShader: 'attribute vec4 col; attribute vec3 par; varying vec4 vC; varying float vR; varying float vA; uniform float uH; void main(){ vC=col; vR=par.y; vA=par.z; vec4 m=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*m; gl_PointSize=min(420.0, par.x*uH*projectionMatrix[1][1]*0.5/max(0.6,-m.z)); }',
      // round and soft; bubbles are a ring with a shine, ice is a little star
      fragmentShader: `varying vec4 vC; varying float vR; varying float vA; void main(){ vec2 q=gl_PointCoord*2.0-1.0; float r=length(q); if(r>1.0) discard; float a;
        if(vR<0.5){ a=pow(1.0-r,1.4); gl_FragColor=vec4(vC.rgb*a*vC.a*1.25, a*vC.a*0.45); }
        else if(vR<1.5){ a=smoothstep(1.0,0.9,r)*(0.10+0.75*smoothstep(0.62,0.95,r)); float s=smoothstep(0.24,0.08,length(q-vec2(-0.38,-0.42))); gl_FragColor=vec4(vC.rgb*a+vec3(s), max(a,s))*vC.a; }
        else { float an=atan(q.y,q.x)+vA, k=abs(cos(an*3.0)); a=smoothstep(1.0,0.0,r/(0.18+0.82*pow(k,14.0)))+0.35*pow(1.0-r,2.0); gl_FragColor=vec4(vC.rgb*a*vC.a*0.8, a*vC.a*0.5); } }` });
    this.mesh = new THREE.Points(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; parent.add(this.mesh);
  }
  /** Breathe from here in this direction for one frame. `k` is the dragon's size. */
  blow(from: THREE.Vector3, dir: THREE.Vector3, kind: BreathKind, dt: number, k = 1, carry?: THREE.Vector3) {
    const n = Math.min(9, Math.max(1, Math.round((kind === 'bubbles' ? 45 : 150) * dt + Math.random() * 0.6)));
    for (let i = 0; i < n && this.list.length < N; i++) {
      const w = kind === 'bubbles' ? 0.3 : 0.16, sp = (kind === 'bubbles' ? 7 : 17) * (0.75 + Math.random() * 0.5) * Math.sqrt(k), v = new THREE.Vector3(dir.x + (Math.random() - 0.5) * w * 2, dir.y + (Math.random() - 0.5) * w * 2, dir.z + (Math.random() - 0.5) * w * 2).multiplyScalar(sp); if (carry) v.add(carry);
      this.list.push({ p: from.clone().addScaledVector(v, Math.random() * dt), v, t: 0, life: kind === 'bubbles' ? 1.4 + Math.random() * 1.6 : 0.55 + Math.random() * 0.45, size: (kind === 'bubbles' ? 0.35 + Math.random() * 0.5 : kind === 'ice' ? 0.6 : 0.75) * k, kind, hue: Math.random(), seed: Math.random() });
    }
  }
  /** A little cloud of it, going up (a burp, a sneeze, a torch catching light). */
  burst(at: THREE.Vector3, kind: BreathKind, n = 24, k = 1) {
    for (let i = 0; i < n && this.list.length < N; i++) { const a = Math.random() * 6.283, s = 1 + Math.random() * 3; this.list.push({ p: at.clone(), v: new THREE.Vector3(Math.cos(a) * s, 1.5 + Math.random() * 4, Math.sin(a) * s).multiplyScalar(k), t: 0, life: 0.6 + Math.random() * 0.7, size: 0.8 * k, kind, hue: Math.random(), seed: Math.random() }); }
  }
  update(dt: number, height: number) {
    let n = 0; this.mat.uniforms.uH.value = height;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const q = this.list[i]; q.t += dt; if (q.t > q.life) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); continue; }
      const u = q.t / q.life, bub = q.kind === 'bubbles'; q.v.multiplyScalar(Math.exp(-(bub ? 1.6 : 2.4) * dt)); q.v.y += (bub ? 1.1 : 3.2) * dt; q.p.addScaledVector(q.v, dt); if (bub) q.p.x += Math.sin(q.t * 5 + q.seed * 9) * dt * 0.5;
      const r = RAMP[q.kind], f = (q.kind === 'rainbow' ? (q.hue + u * 0.35) % 1 : bub ? q.hue : u) * (r.length - 1), a = Math.floor(f); this.c.set(r[Math.min(r.length - 1, a)]).lerp(this.d.set(r[Math.min(r.length - 1, a + 1)]), f - a);
      this.pos.set([q.p.x, q.p.y, q.p.z], n * 3); this.col.set([this.c.r, this.c.g, this.c.b, bub ? Math.min(1, (1 - u) * 5) : Math.min(1, u * 8) * (1 - u)], n * 4);
      this.par.set([q.size * (bub ? 0.7 + u * 0.5 : 0.5 + u * 1.9) * (q.kind === 'bolt' ? 0.6 + 0.5 * Math.random() : 1), bub ? 1 : q.kind === 'ice' || q.kind === 'bolt' ? 2 : 0, q.seed * 6.3 + q.t * 3], n * 3); n++;
    }
    this.mesh.visible = n > 0; this.geo.setDrawRange(0, n); if (n) for (const k of ['position', 'col', 'par']) this.geo.attributes[k].needsUpdate = true;
  }
}
