// How far the loading is: the bar on the loading screen (index.html). Building the world keeps the
// browser busy, so every step first lets the screen draw, and the bar then glides on by itself to
// where the next step will be done: it never stands still.
/** each step and how long it takes, compared to the others (measured) */
const STEPS: Record<string, number> = { start: 2, textures: 2, city: 23, walls: 11, props: 7, fronts: 4, cars: 9, wild: 14, airport: 22, weather: 2, extras: 2, desert: 4, rides: 11, ski: 5, park: 18, halls: 5, space: 4, giants: 3, dragons: 7, robots: 12, library: 7, race: 22, dino: 9, giantisle: 10, see: 3, night: 1, lots: 7, beach: 6, playstore: 5, robomore: 6, dinomore: 6, court: 2, aqua: 3, zoo: 3, horses: 3, tales: 5, ground: 18, programs: 70, send: 50 };
const names = Object.keys(STEPS), all = Object.values(STEPS).reduce((a, b) => a + b, 0);
const from = (i: number) => names.slice(0, i).reduce((a, n) => a + STEPS[n], 0) / all;
const test = () => !!(window as any).__noLoop;
let t0 = performance.now(), last = '', speed = 0;
const times: Record<string, number> = {};
const bar = (k: number, ms: number) => (window as any).__bar?.(k, ms);

/** The next step begins. `k`: how far this step is already (for steps that come in many small parts). */
export async function step(name: string, k = 0) {
  const now = performance.now(), i = names.indexOf(name), a = from(i), b = from(i + 1);
  if (name !== last) { if (last) times[last] = Math.round(now - t0); last = name; t0 = now; }
  if (a > 0.02) speed = now / a; // how long all of it takes on this computer
  if (test()) return;
  bar(a + (b - a) * (k ? k : 0.92), k ? 200 : (b - a) * speed);
  // let the screen draw (a tab in the background never does, so don't wait for it for long)
  if (!k) await new Promise<void>((r) => { let done = false; const go = () => { if (!done) { done = true; setTimeout(r, 0); } }; requestAnimationFrame(go); setTimeout(go, 60); });
}
let go = () => {}; /** done when the game is on the screen: what needs the graphics card for itself (a stage of its own) waits for this */ export const onScreen = new Promise<void>((r) => { go = r; });
/** Everything is ready: open the monster's mouth. */
export function loaded() { go(); times[last] = Math.round(performance.now() - t0); (window as any).__times = times; bar(1, 150); }
