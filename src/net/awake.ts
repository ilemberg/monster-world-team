// A window that nobody can see draws nothing, and the browser does not ask it for pictures any more: the whole game in
// there stands still. That is bad when the friend plays a game with this child, because one of the two browsers works
// that game out (net/table.ts). So while the window is covered or in the back, and somebody else sits at the same table,
// the game goes on without pictures: a clock in a worker (the browser never slows those down) gives the beat.
const TICK = 33;
export function keepGoing(/** is there somebody who waits for this browser? */ needed: () => boolean, /** the game goes on by `dt` seconds, without a picture */ step: (dt: number) => void) {
  let worker: Worker | null = null, last = 0;
  const beat = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (document.hidden && needed()) step(dt); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { worker?.postMessage(0); return; }
    if (!worker) { worker = new Worker(new URL('./tick.ts', import.meta.url), { type: 'module' }); worker.onmessage = beat; } last = performance.now(); worker.postMessage(TICK);
  });
}
