/** Colliders of thin things (tree trunks, pillars, posts) that the camera looks past instead of zooming in front of. */
export const thin = new Set<number>();

// Who bumps into what. Street furniture (lamps, posts, pillars, trees, benches) is in the "soft"
// group: solid for someone on foot, but cars drive straight through it and it bends out of the way.
/** give this to a soft thing's collider */
export const SOFT = 0x0002ffff;
/** the groups a car asks about: everything except soft things */
export const CAR_HITS = 0xfffffffd;

/** Colliders the child cannot climb (the mission's locked gates). */
export const noClimb = new Set<number>();
