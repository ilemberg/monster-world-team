// The Ball Park on the free grass right behind the last houses in the east of the city: where everything stands
// (numbers only). A path comes in from the city, the four games lie round a small square with a fountain of balls.
/** what people walk on, and the grass around */ export const FLOOR = -0.22, LAND = -0.3;
export const PARK = { x0: 238, x1: 334, z0: 28, z1: 142 };
/** the middle, half as long and half as wide (the long way is always from west to east) */
export const SOCCER = { x: 262, z: 57, l: 19, w: 11.5 }, DODGE = { x: 312, z: 57, l: 11.5, w: 7 }, PONG = { x: 312, z: 116, l: 7, w: 4.6 };
/** two lanes side by side; the ball rolls north, from `z0` to the pins at `z1` */
export const LANES = { x: 262, z0: 128, z1: 106, gap: 5.4, half: 1.5 };
export const SQUARE = { x: 288, z: 88 };
/** nothing may grow, lie or walk here */
export const FIELDS: [number, number, number, number][] = [[SOCCER.x - 24, SOCCER.z - 19, SOCCER.x + 24, SOCCER.z + 16], [DODGE.x - 16, DODGE.z - 14, DODGE.x + 16, DODGE.z + 12], [PONG.x - 11, PONG.z - 11, PONG.x + 11, PONG.z + 9], [LANES.x - 9, LANES.z1 - 7, LANES.x + 9, LANES.z0 + 8]];
export const inBalls = (x: number, z: number) => x > PARK.x0 - 2 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1 && (FIELDS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) || Math.abs(z - SQUARE.z) < 3.4 && x < SQUARE.x + 26 || Math.abs(x - SQUARE.x) < 3 && z > 62 && z < 118 || Math.hypot(x - SQUARE.x, z - SQUARE.z) < 9);
