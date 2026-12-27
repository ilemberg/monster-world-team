// Home Street, east of the city, south of the road to the space base: Logan's rocket and Caleb's tree house. Numbers only.
/** the ground out here */ export const LAND = -0.27;
export type HomeId = 'Logan' | 'Caleb';
/** the middle of each house; the doors look south, to the street */
export const HOMES: Record<HomeId, { x: number; z: number; name: string; icon: string }> = {
  Logan: { x: 258, z: 176, name: 'Logan’s rocket', icon: '🚀' }, Caleb: { x: 302, z: 176, name: 'Caleb’s tree house', icon: '🌳' },
};
export const IDS = Object.keys(HOMES) as HomeId[];
/** the way in from the road (`z0`) goes between the houses to the street in front of the doors */
export const STREET = { x: 280, z: 189.5, z0: 155.3, w: 5.5, r: 8 };
/** a room: how far the wall is from the middle, how high, half of the doorway's width */
export const ROOM = { r: 7.3, h: 5.6, door: 1.7, up: 0.5 };
/** where things can stand: angles from the door, going round */
export const SPOTS = [1.2, 1.98, 2.76, -2.76, -1.98, -1.2], SPOT_R = 5.15;
/** what everybody knows about a home (`team.put('card:<name>')`): colour outside, look inside, what stands on each spot */
export interface Card { p: number; r: number; s: (string | null)[] }
export const FIRST: Record<HomeId, Card> = { Logan: { p: 0, r: 0, s: ['sofa', null, 'bed', 'plant', null, 'swing'] }, Caleb: { p: 1, r: 1, s: ['swing', null, 'bed', 'plant', null, 'sofa'] } };
export const PAINTS: [string, string, number][] = [['🔵', 'Blue', 0x4aa3f0], ['🟢', 'Green', 0x5cc458], ['🔴', 'Red', 0xf05a54], ['🟡', 'Yellow', 0xffd24a], ['🟣', 'Purple', 0xa27bf2], ['🌸', 'Pink', 0xff8ac4]];
/** how the lift of the rocket goes, in seconds, and how high (meters) */
export const FLIGHT = { count: 3, up: 11, stay: 6, down: 11, high: 80 }, FLIGHT_S = FLIGHT.count + FLIGHT.up + FLIGHT.stay + FLIGHT.down;
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * k * (k * (k * 6 - 15) + 10); };
/** how high the rocket is, `t` seconds after the red button */
export const liftAt = (t: number) => (t <= FLIGHT.count || t >= FLIGHT_S ? 0 : FLIGHT.high * Math.min(ease((t - FLIGHT.count) / FLIGHT.up), ease((FLIGHT_S - t) / FLIGHT.down)));
/** how much the children float (0 to 1) */
export const floatAt = (t: number) => ease((t - FLIGHT.count - FLIGHT.up + 2) / 2) * ease((FLIGHT.count + FLIGHT.up + FLIGHT.stay + 2 - t) / 2);
