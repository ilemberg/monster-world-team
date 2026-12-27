// The plan of the bigger Robot Island: two more giant gears joined to the first one by moving-belt
// bridges. BOX CITY is a town of boxes to knock over with a nine metre robot, ROBO RUN is a gear with
// an obstacle course on it and over the sea. Needs no other module, so the sea floor can use it too.

/** the first gear (the same numbers as ROBO in isles/shape.ts) */
export const G1 = { x: 70, z: 1090, r: 118 };
export const BOX = { x: -85, z: 1250, r: 80, teeth: 7, tooth: 6, top: 2.5 };
export const RUN = { x: 200, z: 1255, r: 64, teeth: 6, tooth: 5, top: 2.5 };
export type Gear = typeof BOX;
/** how far out the coast is, seen from the middle of a gear */
export const coast = (g: Gear, a: number) => g.r + g.tooth * Math.max(-1, Math.min(1, Math.sin(a * g.teeth) * 2.2));

/** A bridge from the first gear to another one: the ends stand well on the land, the middle is a little higher. */
export interface Span { x0: number; z0: number; x1: number; z1: number; len: number; /** along */ dx: number; dz: number; yaw: number; half: number }
const coast1 = (a: number) => G1.r + 7.5 * Math.max(-1, Math.min(1, Math.sin(a * 10) * 2.2));
/** half as wide as a belt bridge */ export const SPAN_HALF = 7.5;
/** both ends lie on flat ground: that begins 15 m behind the coast for the middle, 21 m for the outer edges, also between two teeth */
const span = (g: Gear): Span => { const a = g.x - G1.x, b = g.z - G1.z, d = Math.hypot(a, b), w = Math.atan2(b, a), on = Math.min(98, coast1(w) - 23), off = Math.min(g.r - 20, coast(g, w + Math.PI) - 23), dx = a / d, dz = b / d, x0 = G1.x + dx * on, z0 = G1.z + dz * on, x1 = g.x - dx * off, z1 = g.z - dz * off; return { x0, z0, x1, z1, len: Math.hypot(x1 - x0, z1 - z0), dx, dz, yaw: Math.atan2(dx, dz), half: SPAN_HALF }; };
export const SPANS = [span(BOX), span(RUN)];
/** how high the bridge is over the plates, t metres from its start */
export const arch = (s: Span, t: number) => 0.12 + 2.6 * Math.sin(Math.PI * Math.max(0, Math.min(1, t / s.len)));
/** where somebody stands on a bridge: metres along, metres to the side (left is minus); null when not on it */
export function onSpan(s: Span, x: number, z: number) { const a = x - s.x0, b = z - s.z0, t = a * s.dx + b * s.dz, u = a * s.dz - b * s.dx; return t > -0.5 && t < s.len + 0.5 && Math.abs(u) < s.half + 0.4 ? { t, u } : null; }
/** keep the ends of the bridges free */
export const atSpan = (x: number, z: number, r: number) => SPANS.some((s) => { const a = x - s.x0, b = z - s.z0, t = a * s.dx + b * s.dz, u = a * s.dz - b * s.dx; return t > -16 - r && t < s.len + 14 + r && Math.abs(u) < s.half + 2 + r; });
/** the workshop on the first gear, and the station of the glass tube there: both keep free */
export const WORKSHOP = { x: 96, z: 1118, yaw: Math.atan2(70 - 96, 1096 - 1118) }, STATION = { x: 45, z: 1122, r: 9 };
/** the open square where Rusty lives (tales/four.ts) */ export const RUSTY = { x: 120, z: 1147, r: 13 };
/** the ring of the robot battles (world/duo/robots.ts) */ export const BATTLE = { x: 28, z: 1028, r: 25 };
export const keep = (x: number, z: number, r: number) => atSpan(x, z, r) || Math.hypot(x - BATTLE.x, z - BATTLE.z) < BATTLE.r + r || Math.hypot(x - WORKSHOP.x, z - WORKSHOP.z) < 10 + r || Math.hypot(x - STATION.x, z - STATION.z) < STATION.r + r || Math.hypot(x - RUSTY.x, z - RUSTY.z) < RUSTY.r + r;
