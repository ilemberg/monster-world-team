// Where the submarines wait, and where the sea floor falls away into the deep. In a file of its
// own because the sea floor needs it before anything else is there.
export const SUB_PIER = { x: 232, z0: 398, z1: 506, y: 0.55 };
/** the Deep Hole: its middle, how wide it is, and how low a sub has to go to get down to the bubble city */
export const HOLE = { x: 420, z: 760, r: 22, go: -40 };
/** how much lower the sea floor lies there */
export function holeAt(x: number, z: number) { const d = Math.hypot(x - HOLE.x, z - HOLE.z); if (d > 44) return 0; const t = Math.max(0, Math.min(1, (30 - d) / 19)), k = t * t * (3 - 2 * t); return -k * 34 + Math.exp(-(((d - 34) / 5) ** 2)) * 1.6; }
