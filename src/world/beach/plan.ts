// Where everything on the beach front stands: five beach houses in a row, the big octopus hotel with
// its pool garden, the sleepy shell hotel, and the boardwalk in front of them all. North of the sand,
// both sides of the dock (x 40). The sea is to the south (+z).
export const LAND = -0.27;
/** the boardwalk: x from, x to, its two edges, height */
export const WALK = { x0: -82, x1: 140, z0: 389.2, z1: 393.4, y: 0.08 };
/** the middle of each house */
export const HOUSE_Z = 378.6, HOUSES = { surf: -72, flip: -52, castle: -32, jelly: -12, mine: 8 } as const;
export type HouseId = keyof typeof HOUSES;
/** the hotel: the middle, how far the wings reach, front and back wall, the roof the child walks on */
export const HOTEL = { x: 82, half: 27, z0: 342, z1: 355, wing: 20.4, tower: 31, mid: 8.5 };
/** the pool garden's deck and the pool (an oval round an island) */
export const DECK = { x0: 54, x1: 110, z0: 355, z1: 386.6, y: 0.75 };
export const POOL = { x: 82, z: 373.2, rx: 19, rz: 9.6, ix: 9.2, iz: 3.6, y: 0.62, floor: -0.2 };
/** the shell hotel: middle and size */
export const SHELL = { x: 128, z: 376, r: 8.4 };
/** where the big sandcastle gets built */
export const PLOT = { x: -32, z: 399.5, r: 4.2 };
/** is this spot built on? (no trees, grass and the like) */
export const onFront = (x: number, z: number, pad = 0) => x > WALK.x0 - pad && x < WALK.x1 + pad && z > WALK.z0 - pad && z < WALK.z1 + pad || x > -80 - pad && x < 16 + pad && z > 371 - pad && z < 391 + pad || x > HOTEL.x - HOTEL.half - pad && x < SHELL.x + 10 + pad && z > HOTEL.z0 - pad && z < 391 + pad;
