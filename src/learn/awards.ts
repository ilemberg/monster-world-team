// Levels 1 to 100, trophies and badges. Nothing here is counted by hand: how many stars a child has
// is worked out from everything the saved game already knows (right answers, missions, trophies, places
// and things found), so it is never counted twice, and two computers always agree. What is saved is
// only how far the child was already told about (`rank`, `badges`). `ui/awards.ts` shows it all.
import type { Profile } from './engine';
import { TALES } from '../world/tales/list';

export const TOP = 100;
/** the last step of the first two missions, and what a finished mission is saved as from the third on (`story`) */
const M1 = 7, M2 = 9; export const STORY_DONE = 99;
const starts = (p: Profile, ...pre: string[]) => { let n = 0; for (const f of p.found ?? []) for (const q of pre) if (f.startsWith(q)) { n++; break; } return n; };
const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0), size = (o?: object) => Object.keys(o ?? {}).length;
export const rights = (p: Profile) => Object.values(p.log ?? {}).reduce((a, d) => a + (d.right ?? 0), 0);
export const missionsDone = (p: Profile) => ((p.mission?.phase ?? 0) >= M1 ? 1 : 0) + ((p.mission2?.phase ?? 0) >= M2 ? 1 : 0) + Object.values(p.story ?? {}).filter((v) => v >= STORY_DONE).length;
const trophies = (p: Profile) => starts(p, 'trophy:'), places = (p: Profile) => starts(p, 'place:');

/** all the stars this child has earned */
export function starsOf(p: Profile): number {
  let s = rights(p) * 2;
  s += Math.min(p.mission?.phase ?? 0, M1) * 22 + Math.min(p.mission2?.phase ?? 0, M2) * 22; for (const v of Object.values(p.story ?? {})) s += v >= STORY_DONE ? 260 : v * 20;
  const t = trophies(p), l = places(p); s += t * 60 + l * 10 + ((p.found?.length ?? 0) - t - l) * 6;
  s += (p.spotted?.length ?? 0) * 4 + (p.treasure?.length ?? 0) * 8 + (p.plush?.length ?? 0) * 5 + (p.dragons?.length ?? 0) * 12 + (p.horses?.length ?? 0) * 12 + (p.bots?.length ?? 0) * 12 + (p.racers?.length ?? 0) * 15 + (p.garage?.length ?? 0) * 8;
  s += size(p.fish) * 6 + size(p.scores) * 8 + size(p.friends) * 12 + Math.min(60, sum(p.jobs)) * 6;
  for (const b of BADGES) s += tierOf(b, p) * 12;
  return s;
}
/** stars from the start of level n to the next: the first levels go by quickly */
const need = (n: number) => Math.round(12 + n * 1.7);
const AT: number[] = [0, 0]; for (let n = 1; n < TOP; n++) AT[n + 1] = AT[n] + need(n);
export function levelOf(stars: number) { let n = 1; while (n < TOP && stars >= AT[n + 1]) n++; return n; }
/** how far into its level, 0 to 1, and the stars still missing */
export function toNext(stars: number) { const n = levelOf(stars); return n >= TOP ? { k: 1, left: 0 } : { k: (stars - AT[n]) / (AT[n + 1] - AT[n]), left: AT[n + 1] - stars }; }

/** what a child is from this level on, and the present that comes with it (never sold in a shop) */
export const STATUS: { from: number; name: string; icon: string; color: string; gift?: string }[] = [
  { from: 1, name: 'Little Monster', icon: '🐣', color: '#8fd8ff' }, { from: 10, name: 'Explorer', icon: '🧭', color: '#7bdc6a', gift: 'rank-star' }, { from: 20, name: 'Adventurer', icon: '🎒', color: '#ffb347', gift: 'rank-comet' },
  { from: 30, name: 'Monster Pal', icon: '🤝', color: '#ff9ecb', gift: 'rank-laurel' }, { from: 40, name: 'Daredevil', icon: '🛹', color: '#ff7a5c', gift: 'rank-jets' }, { from: 50, name: 'Star Captain', icon: '⭐', color: '#5a8cff', gift: 'suit-captain' },
  { from: 60, name: 'Champion', icon: '🏆', color: '#ffc928', gift: 'rank-planets' }, { from: 70, name: 'Superstar', icon: '🌟', color: '#ff5ca8', gift: 'rank-phoenix' }, { from: 80, name: 'Wizard', icon: '🔮', color: '#9b5cff', gift: 'rank-crystal' },
  { from: 90, name: 'Grand Master', icon: '👑', color: '#e0a92e', gift: 'rank-galaxy' }, { from: 100, name: 'MONSTER LEGEND', icon: '🌈', color: '#ff4d6d', gift: 'suit-legend' },
];
export const statusOf = (level: number) => { let s = STATUS[0]; for (const q of STATUS) if (level >= q.from) s = q; return s; };
export const nextGift = (level: number) => STATUS.find((s) => s.from > level && s.gift) ?? null;
/** coins for reaching a level */
export const levelCoins = (n: number) => (n % 10 === 0 ? 25 : n % 5 === 0 ? 12 : 5);

export interface Badge { id: string; name: string; icon: string; /** what is counted, for "12 animals met" */ what: string; how: string; steps: [number, number, number, number]; count(p: Profile): number }
/** small treasures that lie about in the world */
const HIDDEN = /^(bolt:|page:|cave:[bc]\d|deep:(pearl|bud|egg)|under:(gem|star|berry)|dino:egg\d|aqua:shell|horse:shoe)/;
export const TIERS = [{ name: '', color: '#d9d4e4' }, { name: 'Bronze', color: '#c98a5a' }, { name: 'Silver', color: '#aeb9cc' }, { name: 'Gold', color: '#ffc928' }, { name: 'Rainbow', color: 'rainbow' }] as const;
export const BADGES: Badge[] = [
  { id: 'explorer', name: 'Explorer', icon: '🗺️', what: 'places found', how: 'Go to places you have never been to.', steps: [5, 14, 26, 38], count: places },
  { id: 'brain', name: 'Brain power', icon: '🧠', what: 'right answers', how: 'Answer questions right.', steps: [40, 200, 800, 2500], count: rights },
  { id: 'master', name: 'Know it all', icon: '🎓', what: 'things learned for good', how: 'Get the same thing right on different days.', steps: [5, 30, 90, 200], count: (p) => Object.values(p.items ?? {}).filter((i) => i.mastered || i.once).length },
  { id: 'hero', name: 'Hero', icon: '🦸', what: 'missions finished', how: 'Finish the big missions.', steps: [1, 3, 7, 12], count: missionsDone },
  { id: 'trophy', name: 'Adventurer', icon: '🏆', what: 'trophies', how: 'Help the monsters with a yellow star over their head.', steps: [2, 6, 11, TALES.length], count: trophies },
  { id: 'animals', name: 'Animal friend', icon: '🐾', what: 'animals met', how: 'Visit the zoo and look at animals with the binoculars.', steps: [6, 20, 40, 65], count: (p) => (p.spotted?.length ?? 0) + starts(p, 'zoo:', 'aqua:') + (p.dragons?.length ?? 0) + (p.horses?.length ?? 0) },
  { id: 'treasure', name: 'Treasure hunter', icon: '💎', what: 'treasures found', how: 'Look for chests, golden bolts, lost pages and pearls.', steps: [4, 15, 35, 60], count: (p) => (p.treasure?.length ?? 0) + (p.found ?? []).filter((f) => HIDDEN.test(f)).length },
  { id: 'secrets', name: 'Secret finder', icon: '🔦', what: 'secrets found', how: 'Go underground, into the caves, the deep sea, Dinosaur Island and Giants\' Island.', steps: [5, 18, 40, 70], count: (p) => starts(p, 'under:', 'cave:', 'deep:', 'dino:', 'giant:', 'beach:', 'nature:', 'wonders:') },
  { id: 'fish', name: 'Fisher', icon: '🎣', what: 'kinds of fish caught', how: 'Go fishing on the dock or from a boat.', steps: [3, 8, 14, 22], count: (p) => size(p.fish) },
  { id: 'books', name: 'Bookworm', icon: '📚', what: 'books read', how: 'Read books on Library Island and in the book store.', steps: [3, 10, 22, 40], count: (p) => starts(p, 'book:') },
  { id: 'helper', name: 'Town helper', icon: '🚒', what: 'jobs done', how: 'Do jobs at the fire station, the police and the hospital.', steps: [2, 8, 20, 45], count: (p) => sum(p.jobs) },
  { id: 'games', name: 'Game star', icon: '🎮', what: 'games played', how: 'Play the machines in the game store and win cuddly toys.', steps: [3, 7, 13, 20], count: (p) => size(p.scores) + (p.plush?.length ?? 0) },
  { id: 'party', name: 'Party monster', icon: '🎉', what: 'holidays celebrated', how: 'Play the holiday game by the fountain. Each month has its own!', steps: [1, 4, 8, 12], count: (p) => starts(p, 'fest:') },
  { id: 'style', name: 'Style star', icon: '👒', what: 'things to wear', how: 'Buy clothes, or win them.', steps: [6, 20, 45, 80], count: (p) => p.owned?.length ?? 0 },
  { id: 'wheels', name: 'Driver', icon: '🏎️', what: 'cars in your garage', how: 'Win cars with jobs, missions and races.', steps: [1, 4, 7, 12], count: (p) => (p.garage?.length ?? 0) + (p.racers?.length ?? 0) },
  { id: 'friends', name: 'Best friend', icon: '💛', what: 'friends and pets', how: 'Make friends on missions and with dragons, horses and robots.', steps: [2, 5, 10, 18], count: (p) => size(p.friends) + (p.pet ? 1 : 0) + (p.pet2 ? 1 : 0) + (p.pet3 ? 1 : 0) + (p.pets?.length ?? 0) + (p.dragons?.length ?? 0) + (p.horses?.length ?? 0) + (p.bots?.length ?? 0) },
];
export const tierOf = (b: Badge, p: Profile) => { const n = b.count(p); let t = 0; while (t < 4 && n >= b.steps[t]) t++; return t; };
