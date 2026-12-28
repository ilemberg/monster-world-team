// Everything the child can look like and wear: skin, hair, eyes, face paint, clothes, hats, capes,
// wings and whole costumes. Some are free from the start, the rest cost coins. `look.ts` puts them on.
import * as THREE from 'three';
import { HEROES } from './heroes';
import { GOODS, goodHat } from './goods';
import { RANKS, rankHat } from './ranks';

export type Slot = 'body' | 'tall' | 'suit' | 'hat' | 'glasses' | 'style' | 'hair' | 'face' | 'eyes' | 'skin' | 'shirt' | 'print' | 'legs' | 'pants' | 'shoes' | 'pack' | 'back' | 'food';
/** price 0 = free for everyone from the start */
export interface ShopItem { id: string; slot: Slot; name: string; price: number; icon: string; color?: number; /** only sold in this one place (hero: HERO HQ, air: the airport shop, see goods.ts) */ shop?: string }
export const SLOT_NAME: Record<Slot, string> = { body: 'Me', tall: 'How tall', suit: 'Costumes', hat: 'Hats', glasses: 'Glasses', style: 'Hair', hair: 'Hair color', face: 'Face paint', eyes: 'Eyes', skin: 'Skin', shirt: 'Shirt', print: 'Shirt picture', legs: 'Pants or skirt', pants: 'Pants color', shoes: 'Shoes', pack: 'Backpack', back: 'Capes and wings', food: 'Pet food' };
export const SLOT_ICON: Record<Slot, string> = { body: '🧒', tall: '📏', suit: '🦖', hat: '🎩', glasses: '🕶️', style: '💇', hair: '🎨', face: '🎭', eyes: '👁️', skin: '✋', shirt: '👕', print: '⭐', legs: '🩳', pants: '👖', shoes: '👟', pack: '🎒', back: '🦋', food: '🍪' };
/** the slots that are just a colour, and the ones that can be empty */
export const COLOR_SLOTS: Slot[] = ['hair', 'eyes', 'skin', 'shirt', 'pants', 'shoes', 'pack'];
export const EMPTY_SLOTS: Slot[] = ['suit', 'hat', 'glasses', 'face', 'back'];
const colors = (slot: Slot, icon: string, word: string, list: [string, string, number, number][]): ShopItem[] => list.map(([id, n, color, price]) => ({ id: `${slot}-${id}`, slot, name: word ? `${n} ${word}` : n, price, icon, color }));

export const CATALOG: ShopItem[] = [
  // who the child is: only a look, never faster, slower or stronger
  { id: 'body-girl', slot: 'body', name: 'Girl', price: 0, icon: '👧' }, { id: 'body-boy', slot: 'body', name: 'Boy', price: 0, icon: '👦' },
  ...['Small', 'A bit small', 'Middle', 'A bit tall', 'Tall'].map((name, i): ShopItem => ({ id: `tall-${i + 1}`, slot: 'tall', name, price: 0, icon: '📏' })),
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
  { id: 'pants-navy', slot: 'pants', name: 'Navy pants', price: 0, icon: '👖', color: 0x39457f }, { id: 'pants-grey', slot: 'pants', name: 'Gray pants', price: 0, icon: '👖', color: 0x7a7f8a },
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
  { id: 'miner', slot: 'hat', name: 'Miner helmet', price: 50, icon: '⛑️' },
  { id: 'halo', slot: 'hat', name: 'Glowing halo', price: 45, icon: '😇' }, { id: 'astro', slot: 'hat', name: 'Space helmet', price: 80, icon: '🧑‍🚀' },
  // from the deep sea
  { id: 'pearls', slot: 'hat', name: 'Pearl crown', price: 60, icon: '🦪' }, { id: 'coil', slot: 'hat', name: 'Snake on your head', price: 45, icon: '🐍' }, { id: 'octopus', slot: 'hat', name: 'Octopus on your head', price: 45, icon: '🐙' }, { id: 'shell', slot: 'hat', name: 'Shell hat', price: 30, icon: '🐚' }, { id: 'fisher', slot: 'hat', name: 'Fishing hat', price: 35, icon: '🎣' },
  { id: 'round', slot: 'glasses', name: 'Round glasses', price: 15, icon: '👓' }, { id: 'hearts', slot: 'glasses', name: 'Heart glasses', price: 25, icon: '💖' },
  { id: 'goggles', slot: 'glasses', name: 'Swim goggles', price: 18, icon: '🥽' },
  // a second big wardrobe: hair styles, face paint, shirt pictures, skirts, capes, wings, costumes
  { id: 'style-long', slot: 'style', name: 'Long', price: 0, icon: '💁' }, { id: 'style-bob', slot: 'style', name: 'Bob', price: 0, icon: '👧' }, { id: 'style-pony', slot: 'style', name: 'Ponytail', price: 0, icon: '🐴' }, { id: 'style-pigtails', slot: 'style', name: 'Pigtails', price: 0, icon: '🎀' },
  { id: 'style-curly', slot: 'style', name: 'Curly', price: 0, icon: '🌀' }, { id: 'style-bald', slot: 'style', name: 'No hair', price: 0, icon: '🥚' }, { id: 'style-braids', slot: 'style', name: 'Braids', price: 12, icon: '🪢' }, { id: 'style-buns', slot: 'style', name: 'Space buns', price: 15, icon: '👽' },
  { id: 'style-flat', slot: 'style', name: 'Flat top', price: 15, icon: '📏' }, { id: 'style-mohawk', slot: 'style', name: 'Mohawk', price: 20, icon: '🐓' }, { id: 'style-rainbow', slot: 'style', name: 'Rainbow curls', price: 35, icon: '🌈' }, { id: 'style-flame', slot: 'style', name: 'Fire hair', price: 45, icon: '🔥' },
  { id: 'face-freckles', slot: 'face', name: 'Freckles', price: 0, icon: '🍓' }, { id: 'face-hearts', slot: 'face', name: 'Heart cheeks', price: 0, icon: '💗' }, { id: 'face-star', slot: 'face', name: 'Star', price: 0, icon: '⭐' }, { id: 'face-cat', slot: 'face', name: 'Cat', price: 12, icon: '🐱' },
  { id: 'face-tiger', slot: 'face', name: 'Tiger', price: 15, icon: '🐯' }, { id: 'face-butterfly', slot: 'face', name: 'Butterfly', price: 15, icon: '🦋' }, { id: 'face-hero', slot: 'face', name: 'Hero mask', price: 15, icon: '🦸' }, { id: 'face-rainbow', slot: 'face', name: 'Rainbow', price: 12, icon: '🌈' },
  { id: 'face-clown', slot: 'face', name: 'Clown', price: 15, icon: '🤡' }, { id: 'face-monster', slot: 'face', name: 'Monster', price: 15, icon: '👹' }, { id: 'face-fangs', slot: 'face', name: 'Fangs', price: 15, icon: '🧛' }, { id: 'face-moustache', slot: 'face', name: 'Moustache', price: 10, icon: '🥸' }, { id: 'face-beard', slot: 'face', name: 'Big beard', price: 20, icon: '🧔' },
  { id: 'print-stripes', slot: 'print', name: 'Stripes', price: 0, icon: '🦓' }, { id: 'print-plain', slot: 'print', name: 'Plain', price: 0, icon: '⬜' }, { id: 'print-star', slot: 'print', name: 'Big star', price: 0, icon: '⭐' }, { id: 'print-dots', slot: 'print', name: 'Dots', price: 0, icon: '⚪' }, { id: 'print-heart', slot: 'print', name: 'Heart', price: 0, icon: '❤️' },
  { id: 'print-bolt', slot: 'print', name: 'Lightning', price: 8, icon: '⚡' }, { id: 'print-number', slot: 'print', name: 'Number', price: 8, icon: '8️⃣' }, { id: 'print-monster', slot: 'print', name: 'Monster', price: 12, icon: '👾' }, { id: 'print-dino', slot: 'print', name: 'Dino', price: 12, icon: '🦕' }, { id: 'print-checks', slot: 'print', name: 'Checks', price: 8, icon: '🏁' },
  { id: 'print-camo', slot: 'print', name: 'Camo', price: 10, icon: '🌿' }, { id: 'print-rainbow', slot: 'print', name: 'Rainbow', price: 15, icon: '🌈' }, { id: 'print-galaxy', slot: 'print', name: 'Galaxy', price: 20, icon: '🌌' }, { id: 'print-bones', slot: 'print', name: 'Bones', price: 15, icon: '🦴' },
  { id: 'legs-long', slot: 'legs', name: 'Long pants', price: 0, icon: '👖' }, { id: 'legs-shorts', slot: 'legs', name: 'Shorts', price: 0, icon: '🩳' }, { id: 'legs-skirt', slot: 'legs', name: 'Skirt', price: 0, icon: '👗' }, { id: 'legs-tutu', slot: 'legs', name: 'Tutu', price: 20, icon: '🩰' }, { id: 'legs-gown', slot: 'legs', name: 'Long gown', price: 25, icon: '👸' },
  { id: 'back-cape', slot: 'back', name: 'Hero cape', price: 25, icon: '🦸' }, { id: 'back-rainbow', slot: 'back', name: 'Rainbow cape', price: 35, icon: '🌈' }, { id: 'back-star', slot: 'back', name: 'Starry cape', price: 35, icon: '🌟' }, { id: 'back-fox', slot: 'back', name: 'Fox tail', price: 20, icon: '🦊' }, { id: 'back-dino', slot: 'back', name: 'Dino tail', price: 25, icon: '🦕' },
  { id: 'back-fairy', slot: 'back', name: 'Fairy wings', price: 40, icon: '🧚' }, { id: 'back-angel', slot: 'back', name: 'Feather wings', price: 45, icon: '🪽' }, { id: 'back-dragon', slot: 'back', name: 'Dragon wings', price: 55, icon: '🐉' },
  { id: 'suit-dino', slot: 'suit', name: 'Dinosaur', price: 50, icon: '🦖' }, { id: 'suit-hero', slot: 'suit', name: 'Superhero', price: 50, icon: '🦸' }, { id: 'suit-royal', slot: 'suit', name: 'Princess', price: 50, icon: '👸' }, { id: 'suit-ninja', slot: 'suit', name: 'Ninja', price: 55, icon: '🥷' }, { id: 'suit-shark', slot: 'suit', name: 'Shark', price: 60, icon: '🦈' },
  { id: 'suit-robot', slot: 'suit', name: 'Robot', price: 70, icon: '🤖' }, { id: 'suit-astro', slot: 'suit', name: 'Astronaut', price: 80, icon: '🧑‍🚀' }, { id: 'suit-pirate', slot: 'suit', name: 'Pirate', price: 55, icon: '🏴‍☠️' }, { id: 'suit-bee', slot: 'suit', name: 'Bumblebee', price: 55, icon: '🐝' }, { id: 'suit-gold', slot: 'suit', name: 'King of gold', price: 150, icon: '🤴' },
  ...GOODS,
  ...RANKS,
  { id: 'suit-cave', slot: 'suit', name: 'Cave kid', price: 60, icon: '🍖', shop: 'cave' }, { id: 'suit-rex', slot: 'suit', name: 'King T. rex', price: 150, icon: '👑', shop: 'dino' }, { id: 'suit-fish', slot: 'suit', name: 'Silly fish', price: 90, icon: '🐠', shop: 'sea' }, { id: 'suit-giant', slot: 'suit', name: 'Giant\'s sweater', price: 150, icon: '🧶', shop: 'giants' }, { id: 'suit-yeti', slot: 'suit', name: 'Yeti', price: 120, icon: '❄️', shop: 'cave' },
  // HERO HQ
  ...HEROES.map((h): ShopItem => ({ id: `hero-${h.id}`, slot: 'suit', name: h.name, price: h.price, icon: h.icon, shop: 'hero' })),
  ...([['paper', 'Toilet paper cape', 12, '🧻'], ['goo', 'Slime cape', 25, '🟢'], ['zip', 'Lightning cape', 30, '⚡'], ['fire', 'Flame cape', 30, '🔥'], ['ice', 'Snow cape', 30, '❄️'], ['bat', 'Bat cape', 35, '🦇']] as const).map(([id, name, price, icon]): ShopItem => ({ id: `cape-${id}`, slot: 'back', name, price, icon, shop: 'hero' })),
  ...([['2456d6', 'Blue mask', '🔵'], ['1c1c2a', 'Black mask', '⚫'], ['2f9e44', 'Green mask', '🟢'], ['e0a92e', 'Gold mask', '🟡'], ['ff5ca8', 'Pink mask', '🩷'], ['8a4cff', 'Purple mask', '🟣']] as const).map(([c, name, icon]): ShopItem => ({ id: `mask-${c}`, slot: 'face', name, price: 12, icon, shop: 'hero' })),
  ...colors('skin', '✋', '', [['green', 'Monster green', 0x7ec850, 20], ['blue', 'Monster blue', 0x5aa9e6, 20], ['purple', 'Monster purple', 0xa98be8, 20], ['pink', 'Monster pink', 0xff9ec4, 20], ['silver', 'Robot silver', 0xaab2c0, 40], ['gold', 'Gold', 0xe0a92e, 60]]),
  ...colors('hair', '💇', 'hair', [['white', 'White', 0xd8d4cc, 0], ['orange', 'Orange', 0xe87a2a, 0], ['darkbrown', 'Dark brown', 0x3a2416, 0], ['teal', 'Teal', 0x22b8a0, 20], ['red', 'Bright red', 0xe0303a, 20], ['silver', 'Silver', 0x9aa4b4, 20]]),
  ...colors('eyes', '👁️', 'eyes', [['grey', 'Gray', 0x7a8896, 0], ['black', 'Black', 0x1e1a1a, 0], ['pink', 'Pink', 0xff5ca8, 15], ['ice', 'Ice blue', 0x7fe0ff, 15], ['red', 'Red', 0xe0303a, 15], ['lime', 'Lime', 0x9be15d, 15]]),
  ...colors('shirt', '👕', 'shirt', [['teal', 'Teal', 0x1fb8a8, 0], ['yellow', 'Yellow', 0xffd23f, 0], ['navy', 'Navy', 0x2a3a78, 10], ['lime', 'Lime', 0x9be15d, 10], ['brown', 'Brown', 0x8a5a32, 10], ['sky', 'Sky blue', 0x8fd8ff, 10], ['silver', 'Silver', 0xaab2c0, 25]]),
  ...colors('pants', '👖', 'pants', [['black', 'Black', 0x2a2a33, 0], ['brown', 'Brown', 0x7a5236, 0], ['blue', 'Blue', 0x3d8bff, 10], ['pink', 'Pink', 0xff7ac8, 10], ['yellow', 'Yellow', 0xffd23f, 10], ['teal', 'Teal', 0x1fb8a8, 10], ['white', 'White', 0xd8d4cc, 10], ['orange', 'Orange', 0xff8a1f, 10]]),
  ...colors('shoes', '👟', 'shoes', [['white', 'White', 0xd8d4cc, 0], ['purple', 'Purple', 0x9b5cff, 10], ['orange', 'Orange', 0xff8a1f, 10], ['yellow', 'Yellow', 0xffd23f, 10], ['silver', 'Silver', 0xaab2c0, 25]]),
  ...colors('pack', '🎒', 'backpack', [['blue', 'Blue', 0x3d8bff, 0], ['pink', 'Pink', 0xff7ac8, 10], ['orange', 'Orange', 0xff8a1f, 10], ['black', 'Black', 0x2a2a33, 10], ['teal', 'Teal', 0x1fb8a8, 10], ['silver', 'Silver', 0xaab2c0, 30]]),
];
/** What a kid wears before choosing anything (the free basics). */
export const DEFAULT_WEAR: Partial<Record<Slot, string>> = { skin: 'skin-1', hair: 'hair-0', style: 'style-swoop', eyes: 'eyes-0', shirt: 'shirt-blue', print: 'print-stripes', legs: 'legs-long', pants: 'pants-navy', shoes: 'shoes-red', pack: 'pack-yellow' };
/** how big the five heights are drawn; what the child bumps into stays the same for all of them */
export const TALL: Record<string, number> = { 'tall-1': 0.84, 'tall-2': 0.92, 'tall-3': 1, 'tall-4': 1.08, 'tall-5': 1.16 };
const FIRST_HAIR: Record<string, string> = { 'body-girl': 'style-long', 'body-boy': 'style-swoop' };
/** The same clothes on a girl or a boy. Hair that nobody has chosen yet changes along. */
export function asBody<W extends Partial<Record<Slot, string>>>(wear: W, body: string): W {
  const first = !wear.style || Object.entries(FIRST_HAIR).some(([b, s]) => s === wear.style && b === (wear.body ?? 'body-boy'));
  return { ...wear, body, ...(first ? { style: FIRST_HAIR[body] } : {}) };
}
/** Hair and pants or skirt out of the free ones, for a girl or a boy. */
const FIRST_STYLES: Record<string, string[]> = { 'body-girl': ['style-long', 'style-bob', 'style-pony', 'style-pigtails', 'style-curly'], 'body-boy': ['style-swoop', 'style-spiky', 'style-curly'] };
const FIRST_LEGS: Record<string, string[]> = { 'body-girl': ['legs-long', 'legs-shorts', 'legs-skirt'], 'body-boy': ['legs-long', 'legs-shorts'] };
const oneOf = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
export const firstCut = (body: string) => ({ style: oneOf(FIRST_STYLES[body]), legs: oneOf(FIRST_LEGS[body]) });
/** nothing was ever changed: still exactly what everybody starts with */
export const isNew = (wear: Partial<Record<Slot, string>>) => Object.entries(wear).every(([s, id]) => DEFAULT_WEAR[s as Slot] === id);
/** A new player starts in random clothes (ilya, 2026-12-28), all of them free ones. Girl or boy, height and skin stay as they are. */
export function randomWear<W extends Partial<Record<Slot, string>>>(wear: W): W {
  const o: Partial<Record<Slot, string>> = {}; for (const s of ['hair', 'eyes', 'shirt', 'print', 'pants', 'shoes', 'pack'] as Slot[]) o[s] = oneOf(CATALOG.filter((i) => i.slot === s && !i.price && !i.shop)).id;
  return { ...wear, ...o };
}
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
    case 'miner': {
      const ym = M(0xffc21a, { roughness: 0.4 });
      add(new THREE.SphereGeometry(0.52, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), ym, 0, 0.12, 0).rotation.x = -0.18;
      const brim = add(new THREE.CylinderGeometry(0.6, 0.62, 0.05, 30), ym, 0, 0.14, 0.05); brim.rotation.x = -0.18; brim.scale.z = 1.12;
      add(new THREE.BoxGeometry(0.1, 0.06, 0.9), M(0xe09a10), 0, 0.62, -0.06).rotation.x = -0.18;
      add(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 18), M(0x4a4a5a), 0, 0.42, 0.44).rotation.x = Math.PI / 2 - 0.2;
      add(new THREE.CircleGeometry(0.13, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0b0).multiplyScalar(1.7), toneMapped: false }), 0, 0.435, 0.52).rotation.x = -0.2;
      break;
    }
    case 'fisher': {
      const gm = M(0x8fae6a, { roughness: 0.95 }), dm = M(0x5f7d45, { roughness: 0.95 });
      add(new THREE.CylinderGeometry(0.36, 0.45, 0.36, 26), gm, 0, 0.34, -0.03).rotation.x = -0.12; add(new THREE.CylinderGeometry(0.455, 0.46, 0.08, 26), dm, 0, 0.2, 0).rotation.x = -0.12;
      const br = add(new THREE.CylinderGeometry(0.45, 0.72, 0.14, 30, 1, true), M(0x8fae6a, { roughness: 0.95, side: THREE.DoubleSide }), 0, 0.12, 0.02); br.rotation.x = -0.12;
      const lure = (a: number, c: number) => { const x = Math.sin(a) * 0.47, z = Math.cos(a) * 0.47; add(new THREE.SphereGeometry(0.055, 10, 8), M(c, { roughness: 0.3 }), x, 0.26, z).scale.set(1, 1.5, 0.7); add(new THREE.ConeGeometry(0.035, 0.1, 6), M(0xffffff), x, 0.165, z); };
      lure(0.35, 0xff4d5e); lure(-0.3, 0xffc928); lure(1.2, 0x4aa8ff); lure(-1.15, 0xff5ca8);
      const ff = add(new THREE.SphereGeometry(0.1, 14, 10), M(0xff8a3c, { roughness: 0.35 }), 0.02, 0.36, 0.42); ff.scale.set(1.5, 0.9, 0.5); add(new THREE.ConeGeometry(0.08, 0.13, 8), M(0xffc928), -0.17, 0.36, 0.4).rotation.z = -Math.PI / 2; add(new THREE.SphereGeometry(0.025, 8, 6), M(0x14101c), 0.09, 0.385, 0.465);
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
      // a wide hat with both brims turned up, gold along the edge, a skull in front
      const pm = M(0x1a1620, { roughness: 0.75 }), gold = M(0xe0a92e, { metalness: 0.6, roughness: 0.35 }), bone = M(0xe8e2d4);
      const brim = (k: number, d: number) => { const q = new THREE.Shape(); q.moveTo(-0.72 * k, 0.02); q.quadraticCurveTo(-0.5 * k, 0.2, -0.34 * k, 0.42 * k); q.quadraticCurveTo(0, 0.68 * k, 0.34 * k, 0.42 * k); q.quadraticCurveTo(0.5 * k, 0.2, 0.72 * k, 0.02); q.quadraticCurveTo(0, -0.2, -0.72 * k, 0.02); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false, curveSegments: 18 }); };
      for (const s of [-1, 1]) { const a = add(brim(1, 0.05), pm, 0, 0.36, s > 0 ? 0.3 : -0.42), b = add(brim(1.05, 0.03), gold, 0, 0.355, s > 0 ? 0.29 : -0.4); a.rotation.x = b.rotation.x = s * 0.16; }
      const dome = add(new THREE.SphereGeometry(0.47, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), pm, 0, 0.28, -0.04); dome.scale.set(1.08, 0.95, 0.92);
      const sk = add(new THREE.SphereGeometry(0.1, 16, 12), bone, 0, 0.64, 0.4); sk.scale.z = 0.5; add(new THREE.BoxGeometry(0.1, 0.07, 0.07), bone, 0, 0.55, 0.39);
      for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.026, 8, 6), pm, s * 0.038, 0.64, 0.45); const b = add(new THREE.CapsuleGeometry(0.02, 0.3, 4, 8), bone, 0, 0.5, 0.385); b.rotation.z = s * 1.15; }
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
    case 'pearls': {
      const pm = M(0xfff4fa, { roughness: 0.12, metalness: 0.25 }), gm = M(0x58e0c8, { roughness: 0.25, metalness: 0.6 });
      add(new THREE.TorusGeometry(0.36, 0.035, 8, 30), gm, 0, 0.36, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, up = i % 2 ? 0.07 : 0, r = i === 0 ? 0.1 : 0.062; add(new THREE.SphereGeometry(r, 14, 10), i === 0 ? M(0xff9ae0, { roughness: 0.1, metalness: 0.3 }) : pm, Math.sin(a) * 0.36, 0.43 + up + (i === 0 ? 0.08 : 0), Math.cos(a) * 0.36); }
      break;
    }
    case 'coil': {
      const sm = M(0x3ed0a0, { roughness: 0.35 }), ym = M(0xffe25a, { roughness: 0.4 });
      for (let i = 0; i < 46; i++) { const u = i / 45, a = u * Math.PI * 5.2, r = 0.4 - u * 0.27; add(new THREE.SphereGeometry(0.045 + Math.min(1, u * 4) * 0.05, 9, 7), i % 5 === 0 ? ym : sm, Math.sin(a) * r, 0.36 + u * 0.24, Math.cos(a) * r); }
      const hd = add(new THREE.SphereGeometry(0.15, 16, 12), sm, 0, 0.8, 0.1); hd.scale.set(1, 0.85, 1.2); add(new THREE.CylinderGeometry(0.08, 0.09, 0.2, 12), sm, 0, 0.68, 0.03);
      for (const sd of [-1, 1]) { add(new THREE.SphereGeometry(0.055, 10, 8), M(0xffffff, { roughness: 0.2 }), 0.075 * sd, 0.87, 0.2); add(new THREE.SphereGeometry(0.03, 8, 6), M(0x14101c, { roughness: 0.2 }), 0.078 * sd, 0.875, 0.245); }
      add(new THREE.BoxGeometry(0.03, 0.012, 0.14), M(0xff4d6d), 0, 0.77, 0.33);
      break;
    }
    case 'octopus': {
      const om = M(0xff6ab0, { roughness: 0.35 }), lm = M(0xff9acb, { roughness: 0.4 });
      add(new THREE.SphereGeometry(0.27, 20, 14), om, 0, 0.6, 0).scale.y = 1.1;
      for (const sd of [-1, 1]) { add(new THREE.SphereGeometry(0.075, 12, 9), M(0xffffff, { roughness: 0.2 }), 0.1 * sd, 0.66, 0.22); add(new THREE.SphereGeometry(0.04, 8, 6), M(0x14101c, { roughness: 0.2 }), 0.105 * sd, 0.665, 0.28); }
      const sm = add(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), M(0x8a2a5a), 0, 0.575, 0.265); sm.rotation.z = Math.PI;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; for (let j = 0; j < 6; j++) add(new THREE.SphereGeometry(0.072 - j * 0.007, 8, 6), j % 2 ? lm : om, Math.sin(a) * (0.2 + j * 0.062), 0.44 - j * j * 0.011 + (j === 5 ? 0.04 : 0), Math.cos(a) * (0.2 + j * 0.06)); }
      break;
    }
    case 'shell': {
      const a0 = M(0xffb0c8, { roughness: 0.3 }), a1 = M(0xfff0e0, { roughness: 0.3 });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.33, r = add(new THREE.ConeGeometry(0.085, 0.62, 10), i % 2 ? a1 : a0, Math.sin(a) * 0.27, 0.42 + Math.cos(a) * 0.27, 0); r.rotation.z = Math.PI - a; r.scale.z = 0.75; add(new THREE.SphereGeometry(0.083, 10, 8), i % 2 ? a1 : a0, Math.sin(a) * 0.57, 0.42 + Math.cos(a) * 0.57, 0).scale.z = 0.75; }
      add(new THREE.SphereGeometry(0.09, 14, 10), M(0xffffff, { roughness: 0.1, metalness: 0.3 }), 0, 0.42, 0.07);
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
    default: return goodHat(id) ?? rankHat(id);
  }
  return g;
}
