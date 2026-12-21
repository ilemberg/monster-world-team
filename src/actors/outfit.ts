// Things to buy with coins and wear: hats, glasses, shirt, shoe and backpack colours.
import * as THREE from 'three';

export type Slot = 'hat' | 'glasses' | 'shirt' | 'pants' | 'shoes' | 'pack' | 'hair' | 'style' | 'skin' | 'eyes' | 'food';
/** price 0 = free for everyone from the start (the closet shows them all) */
export interface ShopItem { id: string; slot: Slot; name: string; price: number; icon: string; color?: number }
export const SLOT_NAME: Record<Slot, string> = { hat: 'Hats', glasses: 'Glasses', shirt: 'Shirts', pants: 'Pants', shoes: 'Shoes', pack: 'Backpacks', hair: 'Hair colour', style: 'Hair style', skin: 'Skin', eyes: 'Eyes', food: 'Pet food' };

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
  // free from the start: the basics of how you look
  ...([['Light', 0xffe0c4], ['Peach', 0xffd3b0], ['Tan', 0xe0a878], ['Brown', 0xb07848], ['Deep brown', 0x7a4a2a], ['Dark', 0x5a3420]] as const).map(([n, c], i): ShopItem => ({ id: `skin-${i}`, slot: 'skin', name: n, price: 0, icon: '✋', color: c })),
  ...([['Brown', 0x5a3a22], ['Black', 0x1e1a1a], ['Blond', 0xe8c46a], ['Red', 0xb8452a], ['Light brown', 0x8a5a32]] as const).map(([n, c], i): ShopItem => ({ id: `hair-${i}`, slot: 'hair', name: `${n} hair`, price: 0, icon: '💇', color: c })),
  { id: 'style-swoop', slot: 'style', name: 'Swoop', price: 0, icon: '〰️' }, { id: 'style-spiky', slot: 'style', name: 'Spiky', price: 0, icon: '⚡' },
  ...([['Brown', 0x6b4a2a], ['Blue', 0x2f7fd6], ['Green', 0x3c9a4a], ['Hazel', 0x9a7a3a]] as const).map(([n, c], i): ShopItem => ({ id: `eyes-${i}`, slot: 'eyes', name: `${n} eyes`, price: 0, icon: '👁️', color: c })),
  { id: 'shirt-blue', slot: 'shirt', name: 'Blue shirt', price: 0, icon: '👕', color: 0x2f9bff }, { id: 'shirt-white', slot: 'shirt', name: 'White shirt', price: 0, icon: '👕', color: 0xf4f4f4 },
  { id: 'pants-navy', slot: 'pants', name: 'Navy pants', price: 0, icon: '👖', color: 0x39457f }, { id: 'pants-grey', slot: 'pants', name: 'Grey pants', price: 0, icon: '👖', color: 0x7a7f8a },
  { id: 'shoes-red', slot: 'shoes', name: 'Red shoes', price: 0, icon: '👟', color: 0xff5a4d }, { id: 'pack-yellow', slot: 'pack', name: 'Yellow backpack', price: 0, icon: '🎒', color: 0xffc928 },
  // more to buy
  { id: 'pants-red', slot: 'pants', name: 'Red pants', price: 10, icon: '👖', color: 0xd9363e }, { id: 'pants-green', slot: 'pants', name: 'Green pants', price: 10, icon: '👖', color: 0x2f9e44 },
  { id: 'pants-purple', slot: 'pants', name: 'Purple pants', price: 12, icon: '👖', color: 0x7a5cff }, { id: 'pants-gold', slot: 'pants', name: 'Gold pants', price: 30, icon: '👖', color: 0xffc21a },
  { id: 'shirt-black', slot: 'shirt', name: 'Black shirt', price: 12, icon: '👕', color: 0x2a2a33 }, { id: 'shirt-orange', slot: 'shirt', name: 'Orange shirt', price: 10, icon: '👕', color: 0xff8a1f },
  { id: 'shoes-pink', slot: 'shoes', name: 'Pink shoes', price: 10, icon: '👟', color: 0xff7ac8 }, { id: 'shoes-black', slot: 'shoes', name: 'Black shoes', price: 10, icon: '👟', color: 0x222228 },
  { id: 'pack-green', slot: 'pack', name: 'Green backpack', price: 10, icon: '🎒', color: 0x3ccf6e }, { id: 'pack-gold', slot: 'pack', name: 'Gold backpack', price: 35, icon: '🎒', color: 0xffc21a },
  { id: 'hair-blue', slot: 'hair', name: 'Blue hair', price: 20, icon: '💇', color: 0x3d8bff }, { id: 'hair-pink', slot: 'hair', name: 'Pink hair', price: 20, icon: '💇', color: 0xff7ac8 },
  { id: 'hair-green', slot: 'hair', name: 'Green hair', price: 20, icon: '💇', color: 0x3ccf6e }, { id: 'hair-rainbow', slot: 'hair', name: 'Purple hair', price: 25, icon: '💇', color: 0x9b5cff },
  { id: 'eyes-gold', slot: 'eyes', name: 'Gold eyes', price: 15, icon: '👁️', color: 0xffb000 }, { id: 'eyes-purple', slot: 'eyes', name: 'Purple eyes', price: 15, icon: '👁️', color: 0x8a4cff },
  { id: 'beanie', slot: 'hat', name: 'Beanie', price: 12, icon: '🧶' }, { id: 'cowboy', slot: 'hat', name: 'Cowboy hat', price: 30, icon: '🤠' },
  { id: 'pirate', slot: 'hat', name: 'Pirate hat', price: 35, icon: '🏴‍☠️' }, { id: 'flowers', slot: 'hat', name: 'Flower crown', price: 25, icon: '🌸' },
  { id: 'headphones', slot: 'hat', name: 'Headphones', price: 30, icon: '🎧' }, { id: 'horns', slot: 'hat', name: 'Monster horns', price: 40, icon: '😈' },
  { id: 'halo', slot: 'hat', name: 'Glowing halo', price: 45, icon: '😇' }, { id: 'astro', slot: 'hat', name: 'Space helmet', price: 80, icon: '🧑‍🚀' },
  { id: 'round', slot: 'glasses', name: 'Round glasses', price: 15, icon: '👓' }, { id: 'hearts', slot: 'glasses', name: 'Heart glasses', price: 25, icon: '💖' },
  { id: 'goggles', slot: 'glasses', name: 'Swim goggles', price: 18, icon: '🥽' },
];
/** What a kid wears before choosing anything (the free basics). */
export const DEFAULT_WEAR: Partial<Record<Slot, string>> = { skin: 'skin-1', hair: 'hair-0', style: 'style-swoop', eyes: 'eyes-0', shirt: 'shirt-blue', pants: 'pants-navy', shoes: 'shoes-red', pack: 'pack-yellow' };
export const isFree = (id: string) => (CATALOG.find((i) => i.id === id)?.price ?? 1) === 0;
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
    case 'beanie': {
      const bm = M(0x2ec4b6, { roughness: 0.9 });
      const cap = add(new THREE.SphereGeometry(0.49, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bm, 0, 0.1, 0); cap.rotation.x = -0.25;
      add(new THREE.TorusGeometry(0.44, 0.07, 8, 28), M(0xffffff, { roughness: 0.9 }), 0, 0.14, 0.05).rotation.x = Math.PI / 2 - 0.25;
      add(new THREE.SphereGeometry(0.11, 12, 10), M(0xff5d73, { roughness: 1 }), 0, 0.6, -0.12);
      break;
    }
    case 'cowboy': {
      const cm = M(0x9c6b3e, { roughness: 0.8 });
      const brim = add(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 32), cm, 0, 0.34, 0); brim.scale.z = 0.85;
      add(new THREE.CylinderGeometry(0.33, 0.38, 0.4, 24), cm, 0, 0.55, -0.02);
      add(new THREE.CylinderGeometry(0.385, 0.385, 0.07, 24), M(0x5e3a1c), 0, 0.4, -0.02);
      break;
    }
    case 'pirate': {
      const pm = M(0x1e1a1a, { roughness: 0.7 });
      const h = add(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 3), pm, 0, 0.5, 0); h.rotation.y = Math.PI / 2; h.scale.set(1, 1, 0.55);
      add(new THREE.SphereGeometry(0.07, 10, 8), M(0xffffff), 0, 0.55, 0.3);
      break;
    }
    case 'flowers': {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(new THREE.SphereGeometry(0.09, 10, 8), M([0xff6b9d, 0xfff06a, 0xc59bff, 0x7fd8ff][i % 4], { roughness: 0.6 }), Math.sin(a) * 0.4, 0.33, Math.cos(a) * 0.38); }
      add(new THREE.TorusGeometry(0.4, 0.03, 6, 28), M(0x3fb56a), 0, 0.32, 0).rotation.x = Math.PI / 2;
      break;
    }
    case 'headphones': {
      const hm = M(0x23202c, { roughness: 0.4 });
      add(new THREE.TorusGeometry(0.47, 0.04, 8, 28, Math.PI), hm, 0, 0.0, 0);
      for (const sd of [-1, 1]) { const e = add(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20), M(0xff3b6b, { roughness: 0.4 }), 0.47 * sd, 0, 0); e.rotation.z = Math.PI / 2; }
      break;
    }
    case 'horns': {
      for (const sd of [-1, 1]) { const h = add(new THREE.ConeGeometry(0.08, 0.36, 12), M(0xff4d4d, { roughness: 0.4 }), 0.26 * sd, 0.5, 0); h.rotation.z = -0.4 * sd; }
      break;
    }
    case 'halo': {
      add(new THREE.TorusGeometry(0.3, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe14d).multiplyScalar(2), toneMapped: false }), 0, 0.72, 0).rotation.x = Math.PI / 2;
      break;
    }
    case 'astro': {
      add(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.28 }), 0, 0.02, 0);
      add(new THREE.TorusGeometry(0.5, 0.07, 8, 28), M(0xffffff, { roughness: 0.5 }), 0, -0.42, 0).rotation.x = Math.PI / 2;
      break;
    }
    case 'round': case 'hearts': case 'goggles': {
      const fm = M(id === 'goggles' ? 0x2ec4b6 : id === 'hearts' ? 0xff3b6b : 0x5e3a1c, { roughness: 0.3 });
      for (const sd of [-1, 1]) {
        if (id === 'hearts') { const hs = new THREE.Shape(); hs.moveTo(0, -0.08); hs.bezierCurveTo(0.12, 0.02, 0.06, 0.12, 0, 0.05); hs.bezierCurveTo(-0.06, 0.12, -0.12, 0.02, 0, -0.08); const l = add(new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: false }), fm, 0.17 * sd, 0.03, 0.43); l.scale.setScalar(1.3); }
        else { const r = add(new THREE.TorusGeometry(0.1, 0.022, 8, 20), fm, 0.17 * sd, 0.03, 0.44); if (id === 'goggles') { r.scale.setScalar(1.15); add(new THREE.CircleGeometry(0.1, 16), M(0x9fe8ff, { roughness: 0.05, transparent: true, opacity: 0.5 }), 0.17 * sd, 0.03, 0.445); } }
        add(new THREE.BoxGeometry(0.02, 0.02, 0.4), id === 'goggles' ? fm : M(0x222222), 0.42 * sd, 0.05, 0.22);
      }
      if (id === 'goggles') add(new THREE.TorusGeometry(0.47, 0.03, 6, 28), fm, 0, 0.04, 0).rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.12, 0.025, 0.025), fm, 0, 0.06, 0.45);
      break;
    }
    default: return null;
  }
  return g;
}
