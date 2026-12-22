// The superheroes from HERO HQ: how each one looks (look.ts puts it on), what it costs, and what it
// can do. The powers themselves are in world/stores/heroPowers.ts.
export type HeroId = 'zip' | 'cat' | 'goo' | 'ice' | 'fire' | 'stink' | 'bow' | 'nova';
export interface Hero { id: HeroId; name: string; icon: string; price: number; color: number; dark: number; hello: string; /** what it can do, for the card */ power: string; /** which buttons */ how: [string, string] }
export const HEROES: Hero[] = [
  { id: 'stink', name: 'Captain Stinky', icon: '💨', price: 50, color: 0xb5c84a, dark: 0x6a7a24, hello: 'I smell victory!', power: 'Toots so big that you FLY!', how: ['Press F to toot yourself into the sky. Again in the air: even higher!', 'Press △ to toot yourself into the sky. Again in the air: even higher!'] },
  { id: 'zip', name: 'Zip Zap', icon: '⚡', price: 60, color: 0xffd23f, dark: 0x2456d6, hello: 'Too slow! I was here yesterday!', power: 'Runs as fast as lightning!', how: ['You are super fast! Hold F to run like LIGHTNING', 'You are super fast! Hold △ to run like LIGHTNING'] },
  { id: 'cat', name: 'Night Cat', icon: '🐾', price: 60, color: 0x7a4fd0, dark: 0x2a2140, hello: 'Meow means NO, bad guys!', power: 'Jumps and leaps like a cat!', how: ['Jump super high with Space. Press F for a giant cat leap', 'Jump super high with ✕. Press △ for a giant cat leap'] },
  { id: 'goo', name: 'Super Goo', icon: '🟢', price: 70, color: 0x5fcf3a, dark: 0x2f7a2a, hello: 'It is time to get sticky!', power: 'Shoots bouncy slime balls!', how: ['Hold F to shoot slime balls. Monsters go boing!', 'Hold △ to shoot slime balls. Monsters go boing!'] },
  { id: 'ice', name: 'Doctor Snow', icon: '❄️', price: 70, color: 0x9fe0ff, dark: 0x3f7fd0, hello: 'Chill out!', power: 'Freezes monsters in ice cubes!', how: ['Hold F to blow snow. Monsters turn into ice cubes!', 'Hold △ to blow snow. Monsters turn into ice cubes!'] },
  { id: 'fire', name: 'Hot Shot', icon: '🔥', price: 80, color: 0xff6a1f, dark: 0xb8201f, hello: 'This is getting hot!', power: 'Shoots big flames!', how: ['Hold F to shoot flames. They tickle!', 'Hold △ to shoot flames. They tickle!'] },
  { id: 'bow', name: 'Super Unicorn', icon: '🦄', price: 90, color: 0xff8ad0, dark: 0x9b5cff, hello: 'I sneeze glitter!', power: 'Leaves a rainbow and floats down softly!', how: ['Run to make a rainbow. Hold Space to float, F for rainbow power', 'Run to make a rainbow. Hold ✕ to float, △ for rainbow power'] },
  { id: 'nova', name: 'Star Nova', icon: '🌟', price: 120, color: 0x7a3df0, dark: 0x2a1a6a, hello: 'Up, up and hooray!', power: 'FLIES all over the world!', how: ['Hold Space to fly up, hold Shift to fly FAST, F makes stars', 'Hold ✕ to fly up, hold R2 to fly FAST, △ makes stars'] },
];
export const heroOf = (suit?: string | null) => (suit?.startsWith('hero-') ? HEROES.find((h) => h.id === suit.slice(5)) ?? null : null);
/** the three wheels of the hero name machine */
export const NAMES: { icon: string; name: string }[][] = [
  [['🦸', 'Captain'], ['💪', 'Mighty'], ['✨', 'The Amazing'], ['👑', 'Queen'], ['🎩', 'Mister'], ['🚀', 'Super']],
  [['🟣', 'Purple'], ['🧦', 'Stinky'], ['🐻', 'Fuzzy'], ['⚡', 'Turbo'], ['🥇', 'Golden'], ['😴', 'Sleepy']],
  [['🥒', 'Pickle'], ['🍌', 'Banana'], ['🐯', 'Tiger'], ['🥔', 'Potato'], ['☄️', 'Comet'], ['🧀', 'Cheese']],
].map((l) => l.map(([icon, name]) => ({ icon, name })));
