// Things to buy with coins and wear: hats, glasses, shirt, shoe and backpack colours.
import * as THREE from 'three';

export type Slot = 'hat' | 'glasses' | 'shirt' | 'shoes' | 'pack' | 'food';
export interface ShopItem { id: string; slot: Slot; name: string; price: number; icon: string; color?: number }

export const CATALOG: ShopItem[] = [
  { id: 'snack', slot: 'food', name: 'Pet snack', price: 3, icon: '🍪' },
  { id: 'party', slot: 'hat', name: 'Party hat', price: 15, icon: '🥳' },
  { id: 'cap', slot: 'hat', name: 'Red cap', price: 20, icon: '🧢' },
  { id: 'bunny', slot: 'hat', name: 'Bunny ears', price: 25, icon: '🐰' },
  { id: 'propeller', slot: 'hat', name: 'Propeller cap', price: 35, icon: '🚁' },
  { id: 'crown', slot: 'hat', name: 'Crown', price: 50, icon: '👑' },
  { id: 'wizard', slot: 'hat', name: 'Wizard hat', price: 60, icon: '🧙' },
  { id: 'shades', slot: 'glasses', name: 'Sunglasses', price: 20, icon: '🕶️' },
  { id: 'stars', slot: 'glasses', name: 'Star glasses', price: 30, icon: '⭐' },
  { id: 'shirt-red', slot: 'shirt', name: 'Red shirt', price: 10, icon: '👕', color: 0xff4d4d },
  { id: 'shirt-green', slot: 'shirt', name: 'Green shirt', price: 10, icon: '👕', color: 0x3ccf6e },
  { id: 'shirt-purple', slot: 'shirt', name: 'Purple shirt', price: 10, icon: '👕', color: 0x9b5cff },
  { id: 'shirt-pink', slot: 'shirt', name: 'Pink shirt', price: 10, icon: '👕', color: 0xff7ac8 },
  { id: 'shirt-gold', slot: 'shirt', name: 'Gold shirt', price: 30, icon: '👕', color: 0xffc21a },
  { id: 'shoes-blue', slot: 'shoes', name: 'Blue shoes', price: 10, icon: '👟', color: 0x3d8bff },
  { id: 'shoes-green', slot: 'shoes', name: 'Green shoes', price: 10, icon: '👟', color: 0x3ccf6e },
  { id: 'shoes-gold', slot: 'shoes', name: 'Gold shoes', price: 25, icon: '👟', color: 0xffc21a },
  { id: 'pack-red', slot: 'pack', name: 'Red backpack', price: 10, icon: '🎒', color: 0xff4d4d },
  { id: 'pack-purple', slot: 'pack', name: 'Purple backpack', price: 10, icon: '🎒', color: 0x9b5cff },
];
export const item = (id?: string) => CATALOG.find((i) => i.id === id);

const M = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
function star(r: number, d: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
}

/** A hat or glasses for the kid's head (head space: radius about 0.46, eyes at z 0.36). */
export function accessory(id: string): THREE.Object3D | null {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  switch (id) {
    case 'party': {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!;
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ff4d6d' : '#ffd23f'; x.fillRect(0, i * 8, 64, 8); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      add(new THREE.ConeGeometry(0.22, 0.55, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0.68, -0.02).rotation.z = 0.18;
      add(new THREE.SphereGeometry(0.07, 12, 8), M(0x3d8bff), -0.1, 0.96, -0.02);
      break;
    }
    case 'cap': case 'propeller': {
      const cm = M(id === 'cap' ? 0xff3b3b : 0x3d8bff);
      add(new THREE.SphereGeometry(0.47, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cm, 0, 0.12, 0).rotation.x = -0.15;
      const brim = add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), cm, 0, 0.16, 0.36); brim.scale.set(1.2, 1, 0.9);
      if (id === 'propeller') {
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), M(0xffd23f), 0, 0.66, -0.05);
        const prop = new THREE.Group(); prop.position.set(0, 0.76, -0.05); g.add(prop);
        for (const [s, col] of [[1, 0xff4d6d], [-1, 0x3ccf6e]] as const) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.1), M(col)); b.position.x = 0.21 * s; prop.add(b); }
        prop.onBeforeRender = () => { prop.rotation.y = performance.now() / 90; };
        (prop.children[0] as THREE.Mesh).onBeforeRender = () => { prop.rotation.y = performance.now() / 90; };
      }
      break;
    }
    case 'bunny': {
      const pm = M(0xffffff, { roughness: 0.8 }), im = M(0xffa3c4, { roughness: 0.8 });
      for (const s of [-1, 1]) {
        const ear = new THREE.Group(); ear.position.set(0.16 * s, 0.4, -0.05); ear.rotation.z = -0.18 * s; g.add(ear);
        const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), pm); o.scale.set(1, 3.2, 0.6); o.position.y = 0.3; o.castShadow = true; ear.add(o);
        const i = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), im); i.scale.set(1, 3.6, 0.4); i.position.set(0, 0.3, 0.04); ear.add(i);
      }
      break;
    }
    case 'crown': {
      const gm = M(0xffc21a, { metalness: 0.9, roughness: 0.25 });
      add(new THREE.CylinderGeometry(0.3, 0.28, 0.16, 24, 1, true), Object.assign(gm.clone(), { side: THREE.DoubleSide }), 0, 0.5, 0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(new THREE.ConeGeometry(0.06, 0.16, 8), gm, Math.sin(a) * 0.29, 0.64, Math.cos(a) * 0.29); }
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; add(new THREE.SphereGeometry(0.035, 10, 8), M([0xff3b3b, 0x3d8bff, 0x3ccf6e][i], { roughness: 0.1 }), Math.sin(a) * 0.3, 0.5, Math.cos(a) * 0.3); }
      break;
    }
    case 'wizard': {
      const wm = M(0x5b3cc4, { roughness: 0.7 });
      add(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 32), wm, 0, 0.36, 0);
      const cone = add(new THREE.ConeGeometry(0.34, 0.9, 24), wm, 0, 0.82, -0.04); cone.rotation.x = -0.12;
      const st = add(star(0.08, 0.02), M(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 0.6 }), 0, 0.72, 0.27); st.rotation.x = -0.25;
      break;
    }
    case 'shades': case 'stars': {
      const lm = id === 'shades' ? M(0x111122, { roughness: 0.1, metalness: 0.4 }) : M(0xff5fa8, { roughness: 0.3 });
      for (const s of [-1, 1]) {
        if (id === 'shades') { const l = add(new THREE.BoxGeometry(0.2, 0.13, 0.03), lm, 0.17 * s, 0.03, 0.44); l.rotation.y = 0.12 * s; }
        else { const l = add(star(0.13, 0.03), lm, 0.17 * s, 0.03, 0.43); l.rotation.y = 0.12 * s; }
        const arm = add(new THREE.BoxGeometry(0.02, 0.02, 0.4), M(0x222222), 0.42 * s, 0.05, 0.22); arm.rotation.y = 0;
      }
      add(new THREE.BoxGeometry(0.12, 0.025, 0.025), M(0x222222), 0, 0.06, 0.45);
      break;
    }
    default: return null;
  }
  return g;
}
